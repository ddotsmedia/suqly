import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';

export const EMPLOYER_STATUSES = ['pending', 'approved', 'rejected'] as const;
export type EmployerStatus = (typeof EMPLOYER_STATUSES)[number];

// A company profile for an employer, with the trade licence staff check before
// the "Verified employer" badge and the public company page go live.
@Entity('employer_profiles')
@Index('uq_employer_profiles_user', ['userId'], { unique: true })
@Index('uq_employer_profiles_slug', ['slug'], { unique: true })
@Index('idx_employer_profiles_status', ['status', 'updatedAt'])
export class EmployerProfile {
  @PrimaryGeneratedColumn('increment')
  id: number;

  @Column({ type: 'bigint' })
  userId: number;

  @Column({ type: 'varchar', length: 140 })
  slug: string;

  @Column({ type: 'varchar', length: 120 })
  companyName: string;

  @Column({ type: 'varchar', length: 40 })
  licenceNumber: string;

  @Column({ type: 'varchar', length: 30, nullable: true })
  emirate: string | null;

  @Column({ type: 'text', nullable: true })
  about: string | null;

  @Column({ type: 'varchar', length: 200, nullable: true })
  website: string | null;

  // Trade licence copy (PDF, JPG or PNG). Only staff can download it.
  @Column({ type: 'bytea', nullable: true, select: false })
  licenceFile: Buffer | null;

  @Column({ type: 'varchar', length: 120, nullable: true })
  licenceFileName: string | null;

  @Column({ type: 'varchar', length: 40, nullable: true })
  licenceMime: string | null;

  @Column({ type: 'varchar', length: 20, default: 'pending' })
  status: EmployerStatus;

  @Column({ type: 'varchar', length: 300, nullable: true })
  reviewNote: string | null;

  @Column({ type: 'bigint', nullable: true })
  reviewedBy: number | null;

  @Column({ type: 'timestamp', nullable: true })
  reviewedAt: Date | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
