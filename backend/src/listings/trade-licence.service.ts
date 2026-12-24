import { ForbiddenException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { EmployerProfile } from '../applications/employer.entity';
import { TRADE_LICENCE_REJECTED, TRADE_LICENCE_REQUIRED, needsTradeLicence } from './trade-licence';

export type LicenceStatus = 'none' | 'pending' | 'approved' | 'rejected';

// The trade licence lives on the business profile (employer_profiles), which staff review.
// Uploaded and waiting for review is enough to post; a rejected licence blocks posting.
@Injectable()
export class TradeLicenceService {
  constructor(@InjectRepository(EmployerProfile) private profiles: Repository<EmployerProfile>) {}

  async status(userId: number): Promise<LicenceStatus> {
    const p = await this.profiles.findOne({ where: { userId }, select: ['id', 'status', 'licenceFileName'] });
    if (!p || !p.licenceFileName) return 'none';
    return p.status;
  }

  /** Throws 403 when this seller needs a licence for this category and has no valid one on file. */
  async assertCanPost(user: { id: number; sellerType?: string | null }, category: string | null | undefined) {
    if (!needsTradeLicence(user.sellerType, category)) return;
    const s = await this.status(Number(user.id));
    if (s === 'none') throw new ForbiddenException(TRADE_LICENCE_REQUIRED);
    if (s === 'rejected') throw new ForbiddenException(TRADE_LICENCE_REJECTED);
  }
}
