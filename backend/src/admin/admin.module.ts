import { ListingsModule } from '../listings/listings.module';
import { AdminDigestService } from './admin-digest.service';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AdminService } from './admin.service';
import { AdminController } from './admin.controller';
import { AdminPanelController } from './admin-panel.controller';
import { AdminPanelService } from './admin-panel.service';
import { LiveController } from './live.controller';
import { AdminInsightsController } from './admin-insights.controller';
import { AdminInsightsService } from './admin-insights.service';
import { AdminAnalyticsService } from './admin-analytics.service';
import { AdminToolsController } from './admin-tools.controller';
import { AdminToolsService } from './admin-tools.service';
import { AdminUsersController } from './admin-users.controller';
import { AdminUsersService } from './admin-users.service';
import { UsersModule } from '../users/users.module';
import { FeaturedListing } from '../listings/featured-listing.entity';
import { Review } from '../reviews/review.entity';
import { Message } from '../messages/message.entity';
import { AuditLog } from '../subscriptions/subscription.entity';
import { User } from '../users/user.entity';
import { Listing } from '../listings/listing.entity';
import { Transaction } from '../payments/transaction.entity';
import { ModerationQueue } from '../moderation/moderation-queue.entity';
import { ModerationService } from '../moderation/moderation.service';
import { Notification } from '../notifications/notification.entity';
import { ListingImage } from '../listings/listing-image.entity';
import { AdminApprovalsController } from './admin-approvals.controller';
import { AdminApprovalsService } from './admin-approvals.service';

@Module({
  imports: [TypeOrmModule.forFeature([User, Listing, Transaction, ModerationQueue, Notification, Review, Message, AuditLog, FeaturedListing, ListingImage]), UsersModule, ListingsModule],
  controllers: [AdminApprovalsController, AdminController, AdminPanelController, AdminToolsController, AdminUsersController, AdminInsightsController, LiveController],
  providers: [AdminApprovalsService, AdminService, ModerationService, AdminPanelService, AdminAnalyticsService, AdminToolsService, AdminUsersService, AdminInsightsService, AdminDigestService],
})
export class AdminModule {}
