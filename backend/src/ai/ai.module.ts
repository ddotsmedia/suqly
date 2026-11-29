import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AiUsage } from './ai-usage.entity';
import { AiDraftService } from './ai-draft.service';
import { JobAiService } from './job-ai.service';
import { JobAiController } from './job-ai.controller';
import { Listing } from '../listings/listing.entity';
import { JobApplication, JobCv, JobProfile } from '../applications/job.entities';

@Global()
@Module({
  imports: [TypeOrmModule.forFeature([AiUsage, Listing, JobProfile, JobCv, JobApplication])],
  providers: [AiDraftService, JobAiService],
  controllers: [JobAiController],
  exports: [AiDraftService],
})
export class AiModule {}
