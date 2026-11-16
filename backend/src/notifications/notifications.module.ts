import { Module } from '@nestjs/common';
import { WebPushService } from './web-push.service';
import { WebPushController } from './web-push.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EmailService } from './email.service';
import { FirebaseService } from './firebase.service';
import { NotificationsController } from './push.controller';
import { PushSubscription } from './push-subscription.entity';
import { Notification } from './notification.entity';

@Module({
  imports: [TypeOrmModule.forFeature([PushSubscription, Notification])],
  controllers: [NotificationsController, WebPushController],
  providers: [EmailService, FirebaseService, WebPushService],
  exports: [EmailService, FirebaseService, WebPushService],
})
export class NotificationsModule {}
