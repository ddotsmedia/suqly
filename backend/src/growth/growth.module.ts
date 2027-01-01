import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Listing } from '../listings/listing.entity';
import { User } from '../users/user.entity';
import { AdminTrackLinksController, GrowthController } from './growth.controller';
import { MovingSale, TrackLink, TrackSignup } from './growth.entities';
import { MovingSalesService } from './moving-sales.service';
import { TrackLinksService } from './track-links.service';

@Module({
  imports: [TypeOrmModule.forFeature([TrackLink, TrackSignup, MovingSale, Listing, User])],
  controllers: [GrowthController, AdminTrackLinksController],
  providers: [TrackLinksService, MovingSalesService],
})
export class GrowthModule {}
