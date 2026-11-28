import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';

export const BOOKING_SLOTS = ['morning', 'afternoon', 'evening'] as const;
export const BOOKING_STATUSES = ['requested', 'accepted', 'declined', 'cancelled', 'completed'] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

// A request to book a service ad for a day and part of the day. The provider accepts or declines.
@Entity('bookings')
@Index('idx_bookings_customer', ['customerId', 'createdAt'])
@Index('idx_bookings_provider', ['providerId', 'createdAt'])
@Index('idx_bookings_listing', ['listingId'])
export class Booking {
  @PrimaryGeneratedColumn('increment')
  id: number;

  @Column({ type: 'bigint' })
  listingId: number;

  @Column({ type: 'bigint' })
  customerId: number;

  // The ad owner when the booking was made.
  @Column({ type: 'bigint' })
  providerId: number;

  // Calendar day in Dubai time, YYYY-MM-DD.
  @Column({ type: 'date' })
  day: string;

  @Column({ type: 'varchar', length: 20 })
  slot: string;

  @Column({ type: 'varchar', length: 200, nullable: true })
  area: string | null;

  @Column({ type: 'text', nullable: true })
  note: string | null;

  @Column({ type: 'varchar', length: 20, default: 'requested' })
  status: BookingStatus;

  // The provider's reply, e.g. why they declined or what to prepare.
  @Column({ type: 'varchar', length: 500, nullable: true })
  providerNote: string | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
