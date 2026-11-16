import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SavedSearchesService } from '../listings/saved-searches.service';
import { EmailService } from '../notifications/email.service';
import { Notification } from '../notifications/notification.entity';

// Daily job: for each saved search with alerts on (daily or weekly), find ads published since
// the last alert and tell the user in the app (always) and by email (when SendGrid is set up).
@Injectable()
export class SavedSearchesEmailProcessor {
  private readonly logger = new Logger(SavedSearchesEmailProcessor.name);

  constructor(
    private savedSearchesService: SavedSearchesService,
    private emailService: EmailService,
    @InjectRepository(Notification) private notifications: Repository<Notification>,
  ) {}

  @Cron('0 2 * * *')
  async processDailyEmailAlerts(): Promise<{ checked: number; alerted: number }> {
    let alerted = 0;
    const searches = await this.savedSearchesService.findDueForEmailAlert();
    this.logger.log(`Saved-search alerts: ${searches.length} searches due`);
    for (const search of searches) {
      try {
        const since = search.lastAlertSent ?? search.createdAt;
        const fresh = await this.savedSearchesService.newListingsFor(search, since);
        if (!fresh.length) continue;
        const title = `${fresh.length} new ad${fresh.length === 1 ? '' : 's'} for "${search.name}"`;
        const body = fresh.slice(0, 3).map((l) => l.title).join(' · ') + (fresh.length > 3 ? ` and ${fresh.length - 3} more` : '');
        await this.notifications.save(this.notifications.create({ userId: search.userId, title, body, topic: `saved-search:${search.id}` }));
        if (search.user?.email) await this.emailService.sendSavedSearchAlert(search.user.email, search.name, fresh.length, fresh.slice(0, 5));
        await this.savedSearchesService.markAlertSent(search.id);
        alerted++;
      } catch (error) {
        this.logger.error(`Saved search ${search.id}: ${(error as Error).message}`);
      }
    }
    return { checked: searches.length, alerted };
  }
}
