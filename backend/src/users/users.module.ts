import { EmployerProfile } from '../applications/employer.entity';
import { TradeLicenceService } from '../listings/trade-licence.service';
import { UserReportsService } from './user-reports.service';
import { AuditLog } from '../subscriptions/subscription.entity';
import { SellerPerformanceService } from './seller-performance.service';
import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { JWT_OPTIONS } from '../auth/session';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BlocksModule } from '../blocks/blocks.module';
import { UsersService } from './users.service';
import { UsersController } from './users.controller';
import { SellersController } from './sellers.controller';
import { SellerStatsService } from './seller-stats.service';
import { ReviewsService } from '../reviews/reviews.service';
import { User } from './user.entity';
import { Listing } from '../listings/listing.entity';
import { Review } from '../reviews/review.entity';
import { Message } from '../messages/message.entity';
import { AccountService } from './account.service';
import { StoresService } from './stores.service';

@Module({
  imports: [TypeOrmModule.forFeature([User, Listing, Review, Message, AuditLog, EmployerProfile]), BlocksModule, JwtModule.register(JWT_OPTIONS())],
  controllers: [UsersController, SellersController],
  providers: [TradeLicenceService, UsersService, SellerStatsService, ReviewsService, AccountService, StoresService, SellerPerformanceService, UserReportsService],
  exports: [UsersService, SellerStatsService, AccountService],
})
export class UsersModule {}
