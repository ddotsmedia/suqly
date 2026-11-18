import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { MoreThan, Repository } from 'typeorm';
import { User } from './user.entity';
import { AuditLog } from '../subscriptions/subscription.entity';
import { isDeletedUser } from './account.service';

// Reports about a person (from chat), kept in the audit log as 'user.reported' so no new
// table is needed. They are separate from ad reports on purpose: upholding an ad report takes
// the ad down, which would be wrong when a seller reports a buyer through their own ad.
export const USER_REPORT_REASONS = {
  scam: 'Scam or asked for money up front',
  harassment: 'Rude, abusive or harassing',
  fake: 'Fake item or false description',
  no_show: 'Did not turn up / wasted my time',
  spam: 'Spam or advertising',
  other: 'Something else',
} as const;
export type UserReportReason = keyof typeof USER_REPORT_REASONS;
export const USER_REPORT_ACTION = 'user.reported';

@Injectable()
export class UserReportsService {
  constructor(
    @InjectRepository(User) private users: Repository<User>,
    @InjectRepository(AuditLog) private audit: Repository<AuditLog>,
  ) {}

  async report(reporterId: number, reportedId: number, body: { reason?: unknown; details?: unknown; listingId?: unknown }) {
    if (!Number.isInteger(reportedId) || reportedId <= 0) throw new BadRequestException('Unknown user');
    if (reporterId === reportedId) throw new BadRequestException("You can't report yourself.");
    const reason = String(body?.reason ?? '') as UserReportReason;
    if (!(reason in USER_REPORT_REASONS)) throw new BadRequestException('Choose a reason for the report.');
    const details = typeof body?.details === 'string' ? body.details.trim().slice(0, 1000) : '';
    if (reason === 'other' && details.length < 5) throw new BadRequestException('Tell us briefly what happened.');
    const listingId = Number(body?.listingId);

    const target = await this.users.findOne({ where: { id: reportedId }, select: ['id', 'username'] });
    if (!target || isDeletedUser(target)) throw new NotFoundException('This account no longer exists.');

    // One report per person per day is enough for the team to act; repeats are acknowledged quietly.
    const recent = await this.audit.findOne({
      where: { action: USER_REPORT_ACTION, userId: reporterId, recordId: reportedId, timestamp: MoreThan(new Date(Date.now() - 24 * 3600_000)) },
    });
    if (!recent) {
      await this.audit.save(
        this.audit.create({
          userId: reporterId,
          action: USER_REPORT_ACTION,
          tableName: 'users',
          recordId: reportedId,
          oldValues: null,
          newValues: { reason, details: details || null, listingId: Number.isInteger(listingId) && listingId > 0 ? listingId : null },
        }),
      );
    }
    return { success: true, message: 'Thanks. Our team will review this report. You can also block this person so they cannot message you.' };
  }
}
