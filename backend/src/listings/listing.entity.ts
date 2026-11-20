import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
  Index,
} from 'typeorm';
import { User } from '../users/user.entity';
import { ListingImage } from './listing-image.entity';
import { Message } from '../messages/message.entity';

@Entity('listings')
@Index('idx_user_id', ['userId'])
@Index('idx_category_emirate', ['category', 'emirate'])
@Index('idx_status', ['status'])
@Index('idx_published_at', ['publishedAt'])
export class Listing {
  @PrimaryGeneratedColumn('increment')
  id: number;

  @Column({ type: 'bigint' })
  userId: number;

  @Column({
    type: 'enum',
    enum: ['goods', 'property', 'motors', 'jobs', 'services', 'businesses'],
  })
  category: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  subcategory: string;

  @Column({ type: 'varchar', length: 255 })
  title: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({
    type: 'enum',
    enum: [
      'dubai',
      'abudhabi',
      'sharjah',
      'ajman',
      'umm_al_quwain',
      'ras_al_khaimah',
      'fujairah',
      'al_ain',
    ],
  })
  emirate: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  community: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  publicLocation: string;

  @Column({ type: 'decimal', precision: 12, scale: 2, nullable: true })
  price: number;

  @Column({ type: 'varchar', length: 3, default: 'AED' })
  currency: string;

  @Column({
    type: 'enum',
    // 'reserved' (added 16 Nov 2026, owner-approved): a buyer has agreed; the ad stays visible
    // with a Reserved badge so others can ask to be next, and can go back to active or to sold.
    enum: ['draft', 'pending_review', 'active', 'paused', 'on_hold', 'sold', 'expired', 'reserved'],
    default: 'draft',
  })
  status: string;

  @Column({ type: 'timestamp', nullable: true })
  publishedAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  expiresAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  lastConfirmedAt: Date;

  @Column({ type: 'integer', nullable: true })
  daysSinceConfirmed: number;

  @Column({ type: 'varchar', length: 255, unique: true, nullable: true })
  slug: string;

  @Column({ type: 'decimal', precision: 10, scale: 8, nullable: true })
  latitude: number;

  @Column({ type: 'decimal', precision: 11, scale: 8, nullable: true })
  longitude: number;

  @Column({ type: 'varchar', length: 500, nullable: true })
  addressGeo: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @Column({ type: 'integer', default: 0, name: 'refresh_count' })
  refreshCount: number;

  @Column({ type: 'integer', default: 0, name: 'view_count' })
  viewCount: number;

  @Column({ type: 'jsonb', default: '{}', nullable: true })
  attributes: Record<string, any>;

  // Optional short video (Cloudflare R2 URL). Added 20 Nov 2026 (owner-approved).
  @Column({ type: 'varchar', length: 500, nullable: true })
  videoUrl: string | null;

  @Column({ type: 'varchar', length: 50, default: 'not_specified', nullable: true })
  condition: string;

  getCoordinates() {
    return {
      lat: Number(this.latitude),
      lng: Number(this.longitude),
    };
  }

  @ManyToOne(() => User, (user) => user.listings, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;

  @OneToMany(() => ListingImage, (image) => image.listing, { eager: true })
  images: ListingImage[];

  @OneToMany(() => Message, (message) => message.listing)
  messages: Message[];
}
