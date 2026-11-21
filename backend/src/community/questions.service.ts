import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { ListingQuestion } from './community.entities';
import { Listing } from '../listings/listing.entity';
import { User } from '../users/user.entity';
import { Notification } from '../notifications/notification.entity';
import { cleanText, publicTextProblem } from './text-rules';

export const OPEN_QUESTIONS_PER_ASKER = 3;

@Injectable()
export class QuestionsService {
  constructor(
    @InjectRepository(ListingQuestion) private questions: Repository<ListingQuestion>,
    @InjectRepository(Listing) private listings: Repository<Listing>,
    @InjectRepository(User) private users: Repository<User>,
    @InjectRepository(Notification) private notifications: Repository<Notification>,
  ) {}

  // Everyone sees answered questions; the seller also sees unanswered ones, and askers their own.
  async list(listingId: number, viewerId: number | null) {
    const listing = await this.listings.findOne({ where: { id: listingId }, select: ['id', 'userId'] });
    if (!listing) throw new NotFoundException('Listing not found');
    const isOwner = viewerId !== null && listing.userId === viewerId;
    const rows = await this.questions.find({ where: { listingId, hidden: false }, order: { createdAt: 'DESC' }, take: 100 });
    const visible = rows.filter((q) => q.answer || isOwner || q.askerId === viewerId);
    const askers = await this.users.find({ where: visible.map((q) => ({ id: q.askerId })), select: ['id', 'displayName', 'username'] });
    const name = new Map(askers.map((u) => [u.id, u.displayName || u.username || 'Member']));
    return {
      isOwner,
      data: visible.map((q) => ({ id: q.id, question: q.question, answer: q.answer, answeredAt: q.answeredAt, createdAt: q.createdAt, asker: name.get(q.askerId) ?? 'Member', mine: q.askerId === viewerId })),
      unanswered: isOwner ? rows.filter((q) => !q.answer).length : undefined,
    };
  }

  async ask(listingId: number, askerId: number, text: unknown) {
    const question = cleanText(text, 300);
    if (question.length < 5) throw new BadRequestException('Write your question in at least 5 characters.');
    const problem = publicTextProblem(question);
    if (problem) throw new BadRequestException(problem);
    const listing = await this.listings.findOne({ where: { id: listingId } });
    if (!listing || !['active', 'reserved'].includes(listing.status)) throw new BadRequestException('Questions can only be asked on live ads.');
    if (listing.userId === askerId) throw new BadRequestException('You cannot ask a question on your own ad.');
    const open = await this.questions.count({ where: { listingId, askerId, answer: IsNull(), hidden: false } });
    if (open >= OPEN_QUESTIONS_PER_ASKER) throw new BadRequestException('Wait for the seller to answer your questions, or message them directly.');
    const saved = await this.questions.save(this.questions.create({ listingId, askerId, question }));
    await this.notifications.save(
      this.notifications.create({ userId: listing.userId, title: 'New question on your ad', body: `"${question}" on "${listing.title}". Answer it once and every buyer sees it. /listings/${listing.id}`, topic: 'listing_question', isRead: false }),
    );
    return saved;
  }

  private async ownQuestion(id: number, ownerId: number) {
    const q = await this.questions.findOne({ where: { id } });
    if (!q) throw new NotFoundException('Question not found');
    const listing = await this.listings.findOne({ where: { id: q.listingId }, select: ['id', 'userId', 'title'] });
    if (!listing || listing.userId !== ownerId) throw new ForbiddenException('Only the seller can do this');
    return { q, listing };
  }

  async answer(id: number, ownerId: number, text: unknown) {
    const answer = cleanText(text, 500);
    if (answer.length < 1) throw new BadRequestException('Write an answer.');
    const problem = publicTextProblem(answer);
    if (problem) throw new BadRequestException(problem);
    const { q, listing } = await this.ownQuestion(id, ownerId);
    const first = !q.answer;
    q.answer = answer;
    q.answeredAt = new Date();
    await this.questions.save(q);
    if (first) {
      await this.notifications.save(
        this.notifications.create({ userId: q.askerId, title: 'The seller answered your question', body: `"${q.question}" on "${listing.title}". /listings/${listing.id}`, topic: 'listing_answer', isRead: false }),
      );
    }
    return q;
  }

  // The seller can remove a question (spam or rude); the asker can withdraw their own.
  async hide(id: number, userId: number) {
    const q = await this.questions.findOne({ where: { id } });
    if (!q) throw new NotFoundException('Question not found');
    if (q.askerId !== userId) await this.ownQuestion(id, userId);
    q.hidden = true;
    await this.questions.save(q);
    return { hidden: true };
  }
}
