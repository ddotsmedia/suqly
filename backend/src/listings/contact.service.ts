import { ForbiddenException, HttpException, HttpStatus, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { MoreThan, Repository } from 'typeorm';
import { Listing } from './listing.entity';
import { ContactReveal } from './contact-reveal.entity';

export const CONTACT_REVEALS_PER_DAY = 30;
type Method = 'call' | 'whatsapp';

const siteBase = () => (process.env.FRONTEND_URL || 'https://suqly.com').replace(/\/+$/, '');

// Call / WhatsApp on ads. Only sellers who switched it on (with an SMS-verified phone) are
// reachable this way; the number is handed out one tap at a time to signed-in buyers.
@Injectable()
export class ContactService {
  constructor(
    @InjectRepository(Listing) private listings: Repository<Listing>,
    @InjectRepository(ContactReveal) private reveals: Repository<ContactReveal>,
  ) {}

  async reveal(listingId: number, viewerId: number, method: Method) {
    if (method !== 'call' && method !== 'whatsapp') throw new ForbiddenException('Unknown contact method');
    const listing = await this.listings.findOne({ where: { id: listingId }, relations: ['user'] });
    if (!listing || listing.status !== 'active') throw new NotFoundException('This ad is not available.');
    const seller = listing.user;
    const digits = String(seller?.phone ?? '').replace(/\D/g, '');
    if (!seller?.showPhoneContact || !seller.phoneVerified || digits.length < 8) {
      throw new ForbiddenException('This seller takes messages through Suqly chat only.');
    }

    if (seller.id !== viewerId) {
      const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
      const used = await this.reveals.count({ where: { viewerId, createdAt: MoreThan(since) } });
      if (used >= CONTACT_REVEALS_PER_DAY) {
        throw new HttpException('You have contacted many sellers today. Please use chat, or try again tomorrow.', HttpStatus.TOO_MANY_REQUESTS);
      }
      await this.reveals.save(this.reveals.create({ listingId, viewerId, method }));
    }

    const text = `Hi, I'm interested in your ad on Suqly: ${listing.title} ${siteBase()}/listings/${listing.id}`;
    return {
      phone: `+${digits}`,
      telUrl: `tel:+${digits}`,
      whatsappUrl: `https://wa.me/${digits}?text=${encodeURIComponent(text)}`,
    };
  }

  /** How many Call / WhatsApp taps an ad got. Owner only. */
  async stats(listingId: number, userId: number) {
    const listing = await this.listings.findOne({ where: { id: listingId }, relations: ['user'] });
    if (!listing) throw new NotFoundException('Listing not found');
    if (listing.user?.id !== userId) throw new ForbiddenException('Only the seller can see this.');
    const rows: Array<{ method: Method; n: string }> = await this.reveals
      .createQueryBuilder('r')
      .select('r.method', 'method')
      .addSelect('COUNT(*)', 'n')
      .where('r.listing_id = :listingId', { listingId })
      .groupBy('r.method')
      .getRawMany();
    const by = (m: Method) => Number(rows.find((r) => r.method === m)?.n ?? 0);
    return { call: by('call'), whatsapp: by('whatsapp') };
  }
}
