import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { JobApplicationsService } from './job-applications.service';

// 9am UAE time: remind job seekers of the follow-ups they set on their applications.
@Injectable()
export class JobFollowUpsProcessor {
  private readonly log = new Logger(JobFollowUpsProcessor.name);
  constructor(private jobs: JobApplicationsService) {}

  @Cron('0 9 * * *', { timeZone: 'Asia/Dubai' })
  async run() {
    try {
      const n = await this.jobs.sendFollowUps();
      if (n) this.log.log(`Job follow-up reminders sent: ${n}`);
    } catch (e) {
      this.log.error(`Job follow-ups failed: ${(e as Error).message}`);
    }
  }
}
