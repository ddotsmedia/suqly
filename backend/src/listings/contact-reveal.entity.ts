import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

// One row each time a signed-in buyer taps Call or WhatsApp on an ad. Used for the buyer's daily
// limit (stops number harvesting) and to show the seller how many buyers tapped.
@Entity('contact_reveals')
@Index('idx_contact_reveals_viewer_time', ['viewerId', 'createdAt'])
@Index('idx_contact_reveals_listing', ['listingId'])
export class ContactReveal {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'integer', name: 'listing_id' })
  listingId: number;

  @Column({ type: 'integer', name: 'viewer_id' })
  viewerId: number;

  @Column({ type: 'varchar', length: 10 })
  method: 'call' | 'whatsapp';

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
