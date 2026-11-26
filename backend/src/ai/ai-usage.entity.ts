import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

// One row per paid AI call, so spending can be capped per month and per member.
// Added 26 Nov 2026 (owner-approved).
@Entity('ai_usage')
@Index('idx_ai_usage_created', ['createdAt'])
@Index('idx_ai_usage_user_created', ['userId', 'createdAt'])
export class AiUsage {
  @PrimaryGeneratedColumn('increment')
  id: number;

  @Column({ type: 'integer' })
  userId: number;

  @Column({ type: 'varchar', length: 40 })
  feature: string;

  @Column({ type: 'varchar', length: 60 })
  model: string;

  @Column({ type: 'integer', default: 0 })
  inputTokens: number;

  @Column({ type: 'integer', default: 0 })
  outputTokens: number;

  @Column({ type: 'numeric', precision: 10, scale: 6, default: 0 })
  costUsd: string;

  @Column({ type: 'boolean', default: true })
  ok: boolean;

  @CreateDateColumn()
  createdAt: Date;
}
