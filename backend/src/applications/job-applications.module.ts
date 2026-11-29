import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Listing } from '../listings/listing.entity';
import { Notification } from '../notifications/notification.entity';
import { JobApplication, JobCv, JobProfile } from './job.entities';
import { EmployerProfile } from './employer.entity';
import { AdminEmployersController, EmployersController } from './employers.controller';
import { EmployersService } from './employers.service';
import { JobInsightsController } from './job-insights.controller';
import { JobInsightsService } from './job-insights.service';
import { JobFollowUpsProcessor } from './job-followups.processor';
import { User } from '../users/user.entity';
import { AuditLog } from '../subscriptions/subscription.entity';
import { JobApplicationsController } from './job-applications.controller';
import { JobApplicationsService } from './job-applications.service';

@Module({
  imports: [TypeOrmModule.forFeature([JobProfile, JobCv, JobApplication, Listing, Notification, EmployerProfile, User, AuditLog])],
  providers: [JobApplicationsService, EmployersService, JobInsightsService, JobFollowUpsProcessor],
  controllers: [JobApplicationsController, EmployersController, AdminEmployersController, JobInsightsController],
})
export class JobApplicationsModule {}
