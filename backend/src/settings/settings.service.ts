import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SiteSetting } from './site-setting.entity';
import { AuditLog } from '../subscriptions/subscription.entity';
import { cleanHomepage, HomepageSettings } from './homepage-settings';

@Injectable()
export class SettingsService {
  private cache: { value: HomepageSettings; at: number } | null = null;

  constructor(
    @InjectRepository(SiteSetting) private settings: Repository<SiteSetting>,
    @InjectRepository(AuditLog) private audit: Repository<AuditLog>,
  ) {}

  async homepage(): Promise<HomepageSettings> {
    if (this.cache && Date.now() - this.cache.at < 30_000) return this.cache.value;
    const row = await this.settings.findOne({ where: { key: 'homepage' } });
    const value = cleanHomepage(row?.value);
    this.cache = { value, at: Date.now() };
    return value;
  }

  async saveHomepage(actorId: number, input: unknown): Promise<HomepageSettings> {
    const before = await this.homepage();
    const value = cleanHomepage(input);
    await this.settings.save({ key: 'homepage', value, updatedBy: actorId });
    await this.audit.save(this.audit.create({ userId: actorId, action: 'settings.homepage', tableName: 'site_settings', recordId: null, oldValues: before, newValues: value }));
    this.cache = { value, at: Date.now() };
    return value;
  }
}
