import { AiModule } from './ai/ai.module';
import { TrafficModule } from './analytics/traffic.module';
import { CommunityModule } from './community/community.module';
import { GrowthModule } from './growth/growth.module';
import { WhatsAppModule } from './whatsapp/whatsapp.module';
import { SettingsModule } from './settings/settings.module';
import { StorageModule } from './storage/storage.module';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { ConfigModule, ConfigService } from '@nestjs/config';

import { AppController } from './app.controller';
import { AppService } from './app.service';

import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { ListingsModule } from './listings/listings.module';
import { MessagesModule } from './messages/messages.module';
import { ReviewsModule } from './reviews/reviews.module';
import { JobApplicationsModule } from './applications/job-applications.module';
import { BookingsModule } from './bookings/bookings.module';
import { ModerationModule } from './moderation/moderation.module';
import { NotificationsModule } from './notifications/notifications.module';
import { PaymentsModule } from './payments/payments.module';
import { AdminModule } from './admin/admin.module';
import { PayoutsModule } from './payouts/payouts.module';
import { SubscriptionsModule } from './subscriptions/subscriptions.module';

import { databaseConfig } from './config/database.config';

import { User } from './users/user.entity';
import { Listing } from './listings/listing.entity';
import { ListingImage } from './listings/listing-image.entity';
import { Message } from './messages/message.entity';
import { Review } from './reviews/review.entity';
import { ModerationQueue } from './moderation/moderation-queue.entity';
import { Transaction } from './payments/transaction.entity';
import { PushSubscription } from './notifications/push-subscription.entity';
import { Notification } from './notifications/notification.entity';
import { Payout, StripeConnectAccount } from './payouts/payout.entity';
import { SubscriptionTier, SellerSubscription, SavedSearch, AuditLog } from './subscriptions/subscription.entity';
import { JWT_SECRET } from './auth/session';

@Module({
  imports: [
    TrafficModule,
    AiModule,
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    TypeOrmModule.forRoot(databaseConfig),
    StorageModule,
    SettingsModule,
    CommunityModule,
    GrowthModule,
    WhatsAppModule,
    TypeOrmModule.forFeature([
      User,
      Listing,
      ListingImage,
      Message,
      Review,
      ModerationQueue,
      Transaction,
      PushSubscription,
      Notification,
      Payout,
      StripeConnectAccount,
      SubscriptionTier,
      SellerSubscription,
      SavedSearch,
      AuditLog,
    ]),
    JwtModule.register({
      secret: JWT_SECRET(),
      signOptions: { expiresIn: '7d' },
    }),
    PassportModule,
    AuthModule,
    UsersModule,
    ListingsModule,
    MessagesModule,
    ReviewsModule,
    JobApplicationsModule,
    BookingsModule,
    ModerationModule,
    NotificationsModule,
    PaymentsModule,
    AdminModule,
    PayoutsModule,
    SubscriptionsModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
