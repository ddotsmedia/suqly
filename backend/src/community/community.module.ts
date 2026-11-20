import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ListingQuestion, Referral, WantedPost } from './community.entities';
import { Listing } from '../listings/listing.entity';
import { User } from '../users/user.entity';
import { Notification } from '../notifications/notification.entity';
import { MessagesModule } from '../messages/messages.module';
import { BlocksModule } from '../blocks/blocks.module';
import { CommunityController } from './community.controller';
import { WantedService } from './wanted.service';
import { QuestionsService } from './questions.service';
import { ReferralsService } from './referrals.service';

@Module({
  imports: [TypeOrmModule.forFeature([WantedPost, ListingQuestion, Referral, Listing, User, Notification]), MessagesModule, BlocksModule],
  controllers: [CommunityController],
  providers: [WantedService, QuestionsService, ReferralsService],
})
export class CommunityModule {}
