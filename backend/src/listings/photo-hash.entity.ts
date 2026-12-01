import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

// A small fingerprint (64-bit difference hash) of every uploaded listing photo, used to spot the
// same photo appearing in different sellers' ads. Only the hash is stored, never the image.
@Entity('photo_hashes')
@Index('idx_photo_hashes_url', ['url'], { unique: true })
@Index('idx_photo_hashes_user', ['userId'])
export class PhotoHash {
  @PrimaryGeneratedColumn('increment')
  id: number;

  // fullUrl of the stored photo, as later attached to the listing.
  @Column({ type: 'varchar', length: 255 })
  url: string;

  @Column({ type: 'bigint' })
  userId: number;

  // 16 hex characters.
  @Column({ type: 'varchar', length: 16 })
  hash: string;

  @CreateDateColumn()
  createdAt: Date;
}
