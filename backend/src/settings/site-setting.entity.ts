import { Column, Entity, PrimaryColumn, UpdateDateColumn } from 'typeorm';

// Small editable site settings (homepage content etc.), one JSON value per key.
@Entity('site_settings')
export class SiteSetting {
  @PrimaryColumn({ type: 'varchar', length: 50 })
  key: string;

  @Column({ type: 'jsonb' })
  value: any;

  @Column({ type: 'int', nullable: true })
  updatedBy: number | null;

  @UpdateDateColumn()
  updatedAt: Date;
}
