import { Column, CreateDateColumn, Entity, Index, PrimaryColumn, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';

export const VISA_STATUSES = ['own_visa', 'visit_visa', 'need_sponsorship', 'uae_national', 'other'] as const;
export const APPLICATION_STATUSES = ['submitted', 'viewed', 'shortlisted', 'interview', 'offer', 'rejected', 'withdrawn'] as const;
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

// A job seeker's reusable profile: filled once, sent with every application.
@Entity('job_profiles')
export class JobProfile {
  @PrimaryColumn({ type: 'bigint' })
  userId: number;

  @Column({ type: 'varchar', length: 80 })
  fullName: string;

  @Column({ type: 'varchar', length: 120, nullable: true })
  headline: string | null;

  @Column({ type: 'varchar', length: 30, nullable: true })
  emirate: string | null;

  @Column({ type: 'smallint', nullable: true })
  experienceYears: number | null;

  @Column({ type: 'varchar', length: 30, nullable: true })
  visaStatus: string | null;

  @Column({ type: 'varchar', length: 300, nullable: true })
  skills: string | null;

  @Column({ type: 'text', nullable: true })
  summary: string | null;

  // The current CV (job_cvs.id); applications keep the id of the CV sent with them.
  @Column({ type: 'bigint', nullable: true })
  cvId: number | null;

  @UpdateDateColumn()
  updatedAt: Date;
}

// CVs live in the database, not the public photo bucket: only the applicant and employers they
// applied to can download one, through the API.
@Entity('job_cvs')
@Index('idx_job_cvs_user', ['userId'])
export class JobCv {
  @PrimaryGeneratedColumn('increment')
  id: number;

  @Column({ type: 'bigint' })
  userId: number;

  @Column({ type: 'varchar', length: 120 })
  fileName: string;

  @Column({ type: 'int' })
  sizeBytes: number;

  @Column({ type: 'bytea', select: false })
  data: Buffer;

  @CreateDateColumn()
  createdAt: Date;
}

@Entity('job_applications')
@Index('uq_job_applications_listing_applicant', ['listingId', 'applicantId'], { unique: true })
@Index('idx_job_applications_employer', ['employerId', 'createdAt'])
@Index('idx_job_applications_applicant', ['applicantId', 'createdAt'])
export class JobApplication {
  @PrimaryGeneratedColumn('increment')
  id: number;

  @Column({ type: 'bigint' })
  listingId: number;

  @Column({ type: 'bigint' })
  applicantId: number;

  // The ad owner when the application was made.
  @Column({ type: 'bigint' })
  employerId: number;

  @Column({ type: 'varchar', length: 20, default: 'submitted' })
  status: ApplicationStatus;

  @Column({ type: 'text', nullable: true })
  coverNote: string | null;

  // What the employer sees: the profile as it was when the person applied.
  @Column({ type: 'jsonb' })
  profile: Record<string, unknown>;

  @Column({ type: 'bigint', nullable: true })
  cvId: number | null;

  // Answers to the ad's screening questions, as asked when the person applied.
  @Column({ type: 'jsonb', nullable: true })
  answers: { q: string; a: string }[] | null;

  // Interview set by the employer (stage "interview"): when, where, and the applicant's reply.
  @Column({ type: 'timestamptz', nullable: true })
  interviewAt: Date | null;

  @Column({ type: 'varchar', length: 200, nullable: true })
  interviewPlace: string | null;

  @Column({ type: 'varchar', length: 500, nullable: true })
  interviewNote: string | null;

  @Column({ type: 'varchar', length: 20, nullable: true })
  interviewReply: 'confirmed' | 'reschedule' | null;

  // The applicant's own tracker: a private note and a follow-up reminder date.
  @Column({ type: 'text', nullable: true })
  applicantNote: string | null;

  @Column({ type: 'date', nullable: true })
  followUpOn: string | null;

  // AI fit suggestion for the employer (0–100 and one line). Never shown to the applicant.
  @Column({ type: 'smallint', nullable: true })
  aiScore: number | null;

  @Column({ type: 'varchar', length: 200, nullable: true })
  aiReason: string | null;

  // The employer's private note on the applicant. Never shown to the applicant.
  @Column({ type: 'text', nullable: true })
  employerNote: string | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
