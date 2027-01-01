import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
} from 'typeorm';
import { Exclude } from 'class-transformer';
import { Listing } from '../listings/listing.entity';
import { Message } from '../messages/message.entity';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('increment')
  id: number;

  // Built from the phone number or email at sign-up (user_<digits>), so it is as private as they are.
  @Exclude({ toPlainOnly: true })
  @Column({ type: 'varchar', length: 50, unique: true })
  username: string;

  // Private fields are stripped from every API response by the global ClassSerializerInterceptor.
  // Endpoints that show a user their own email/phone (e.g. GET /users/me) build a plain object instead.
  @Exclude({ toPlainOnly: true })
  @Column({ type: 'varchar', length: 100, unique: true })
  email: string;

  @Exclude({ toPlainOnly: true })
  @Column({ type: 'varchar', length: 20, nullable: true })
  phone: string;

  @Exclude({ toPlainOnly: true })
  @Column({ type: 'varchar', length: 255, name: 'password_hash' })
  passwordHash: string;

  @Column({
    type: 'enum',
    enum: ['admin', 'moderator', 'buyer', 'seller', 'merchant', 'staff'],
    default: 'buyer',
  })
  role: string;

  @Column({ type: 'boolean', default: false, name: 'email_verified' })
  emailVerified: boolean;

  @Exclude({ toPlainOnly: true })
  @Column({ type: 'varchar', length: 64, nullable: true, name: 'email_verification_token_hash' })
  emailVerificationTokenHash: string | null;

  @Exclude({ toPlainOnly: true })
  @Column({ type: 'timestamp', nullable: true, name: 'email_verification_expires_at' })
  emailVerificationExpiresAt: Date | null;

  @Column({ type: 'boolean', default: false, name: 'phone_verified' })
  phoneVerified: boolean;

  // Seller chose to show Call / WhatsApp buttons on their ads (needs a verified phone). The number
  // itself is never in listing responses: a signed-in buyer gets it from POST /listings/:id/contact.
  @Column({ type: 'boolean', default: false, name: 'show_phone_contact' })
  showPhoneContact: boolean;

  // 'individual', 'business' or 'employer'. Business sellers need a trade licence on file to post (see listings/trade-licence.ts).
  @Column({ type: 'varchar', length: 12, default: 'individual', name: 'seller_type' })
  sellerType: string;

  @Column({ type: 'boolean', default: false, name: 'id_verified' })
  idVerified: boolean;

  @Column({ type: 'varchar', length: 100, nullable: true, name: 'display_name' })
  displayName: string;

  @Column({ type: 'varchar', length: 255, nullable: true, name: 'avatar_url' })
  avatarUrl: string;

  @Column({ type: 'text', nullable: true })
  bio: string;

  @Column({ type: 'varchar', length: 5, default: 'en' })
  language: string;

  @Column({ type: 'numeric', precision: 3, scale: 1, nullable: true, name: 'seller_score' })
  sellerScore: number;

  @Column({ type: 'numeric', precision: 3, scale: 1, nullable: true, name: 'response_rate' })
  responseRate: number;

  @Column({ type: 'boolean', default: false, name: 'terms_accepted' })
  termsAccepted: boolean;

  // Two-step sign-in for staff (auth/totp.ts). The secret is encrypted; recovery codes are hashed.
  @Column({ type: 'boolean', default: false, name: 'mfa_enabled' })
  mfaEnabled: boolean;

  @Exclude({ toPlainOnly: true })
  @Column({ type: 'text', nullable: true, name: 'mfa_secret' })
  mfaSecret: string | null;

  @Exclude({ toPlainOnly: true })
  @Column({ type: 'jsonb', nullable: true, name: 'mfa_recovery' })
  mfaRecovery: string[] | null;

  // Last accepted code's time step, so a code cannot be replayed.
  @Exclude({ toPlainOnly: true })
  @Column({ type: 'integer', nullable: true, name: 'mfa_last_step' })
  mfaLastStep: number | null;

  // Google account id ("sub") once the person has used "Continue with Google" (auth/google.ts).
  @Exclude({ toPlainOnly: true })
  @Column({ type: 'varchar', length: 64, nullable: true, unique: true, name: 'google_sub' })
  googleSub: string | null;

  @Column({ type: 'boolean', default: false, name: 'privacy_accepted' })
  privacyAccepted: boolean;

  @Column({ type: 'text', nullable: true, name: 'seller_bio' })
  sellerBio: string;

  @Column({ type: 'integer', nullable: true, name: 'avg_response_time_minutes' })
  avgResponseTimeMinutes: number;

  // Suspended accounts cannot sign in or use existing sessions; set by staff from the admin panel.
  // Added 26 Nov 2026 (owner-approved).
  @Column({ type: 'timestamp', nullable: true, name: 'suspended_at' })
  suspendedAt: Date | null;

  @Column({ type: 'varchar', length: 300, nullable: true, name: 'suspension_reason' })
  suspensionReason: string | null;

  @Column({ type: 'varchar', length: 20, default: 'free', name: 'premium_tier' })
  premiumTier: string;

  @Column({ type: 'boolean', default: false, name: 'profile_verified' })
  profileVerified: boolean;

  // Trade licence checked by staff (employer_profiles). Shows "Verified employer" on job ads.
  @Column({ type: 'boolean', default: false, name: 'employer_verified' })
  employerVerified: boolean;

  @Column({ type: 'timestamp', nullable: true, name: 'featured_until' })
  featuredUntil: Date;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @OneToMany(() => Listing, (listing) => listing.user)
  listings: Listing[];

  @OneToMany(() => Message, (message) => message.sender)
  sentMessages: Message[];

  @OneToMany(() => Message, (message) => message.recipient)
  receivedMessages: Message[];
}
