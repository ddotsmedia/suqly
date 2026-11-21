import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

// "Wanted" posts: a buyer describes what they are looking for; sellers reply with one of their ads.
@Entity('wanted_posts')
@Index('idx_wanted_status_created', ['status', 'createdAt'])
export class WantedPost {
  @PrimaryGeneratedColumn()
  id: number;

  @Index('idx_wanted_user')
  @Column({ type: 'int' })
  userId: number;

  @Column({ type: 'varchar', length: 120 })
  title: string;

  @Column({ type: 'varchar', length: 1000, nullable: true })
  description: string | null;

  @Column({ type: 'varchar', length: 20 })
  category: string;

  @Column({ type: 'varchar', length: 30 })
  emirate: string;

  @Column({ type: 'int', nullable: true })
  budget: number | null;

  @Column({ type: 'varchar', length: 10, default: 'open' })
  status: 'open' | 'closed';

  @Column({ type: 'int', default: 0 })
  replies: number;

  @CreateDateColumn()
  createdAt: Date;

  @Column({ type: 'timestamp' })
  expiresAt: Date;
}

// Public questions on an ad, answered once by the seller for everyone to read.
@Entity('listing_questions')
export class ListingQuestion {
  @PrimaryGeneratedColumn()
  id: number;

  @Index('idx_question_listing')
  @Column({ type: 'int' })
  listingId: number;

  @Column({ type: 'int' })
  askerId: number;

  @Column({ type: 'varchar', length: 300 })
  question: string;

  @Column({ type: 'varchar', length: 500, nullable: true })
  answer: string | null;

  @Column({ type: 'timestamp', nullable: true })
  answeredAt: Date | null;

  @Column({ type: 'boolean', default: false })
  hidden: boolean;

  @CreateDateColumn()
  createdAt: Date;
}

// Who invited whom. A referral earns a free extra bump once the new member publishes an ad.
@Entity('referrals')
export class Referral {
  @PrimaryGeneratedColumn()
  id: number;

  @Index('idx_referral_referrer')
  @Column({ type: 'int' })
  referrerId: number;

  @Index('idx_referral_referred', { unique: true })
  @Column({ type: 'int' })
  referredId: number;

  @CreateDateColumn()
  createdAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  creditUsedAt: Date | null;
}
