import { Column, CreateDateColumn, Entity, Index, PrimaryColumn, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';

// A tracking link shared in one WhatsApp group (or flyer, page…). No visitor details are stored.
@Entity('track_links')
export class TrackLink {
  @PrimaryGeneratedColumn()
  id: number;

  @Index('idx_track_links_code', { unique: true })
  @Column({ type: 'varchar', length: 30 })
  code: string;

  @Column({ type: 'varchar', length: 80 })
  name: string;

  // Page on Suqly the link opens, e.g. /jobs.
  @Column({ type: 'varchar', length: 200, default: '/' })
  path: string;

  @Column({ type: 'int', default: 0 })
  visits: number;

  @CreateDateColumn()
  createdAt: Date;
}

// One row per new member who arrived through a tracking link.
@Entity('track_signups')
@Index('idx_track_signups_link', ['linkId'])
export class TrackSignup {
  @PrimaryColumn({ type: 'int' })
  userId: number;

  @Column({ type: 'int' })
  linkId: number;

  @CreateDateColumn()
  createdAt: Date;
}

// A seller's "Leaving UAE" sale: one page with everything they are selling.
@Entity('moving_sales')
export class MovingSale {
  @PrimaryColumn({ type: 'int' })
  userId: number;

  // Last day of the sale (YYYY-MM-DD, Dubai time); the page closes after it.
  @Column({ type: 'varchar', length: 10 })
  leavingDate: string;

  @Column({ type: 'varchar', length: 300, nullable: true })
  note: string | null;

  // Optional price for everything together (AED).
  @Column({ type: 'int', nullable: true })
  takeAllPrice: number | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
