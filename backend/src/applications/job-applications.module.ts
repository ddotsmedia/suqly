import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Listing } from '../listings/listing.entity';
import { Notification } from '../notifications/notification.entity';
import { JobApplication, JobCv, JobProfile } from './job.entities';
import { JobApplicationsController } from './job-applications.controller';
import { JobApplicationsService } from './job-applications.service';

@Module({
  imports: [TypeOrmModule.forFeature([JobProfile, JobCv, JobApplication, Listing, Notification])],
  providers: [JobApplicationsService],
  controllers: [JobApplicationsController],
})
export class JobApplicationsModule {}
