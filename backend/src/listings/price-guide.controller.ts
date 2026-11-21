import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PriceGuideService } from './price-guide.service';
import { Listing } from './listing.entity';
import { carValue } from './car-value';
import { soldPrices } from './sold-prices';

@ApiTags('Price guide')
@Controller('price-guide')
export class PriceGuideController {
  constructor(
    private readonly priceGuide: PriceGuideService,
    @InjectRepository(Listing) private readonly listings: Repository<Listing>,
  ) {}

  @Get('motors/value')
  @ApiOperation({ summary: "What's my car worth: asking-price range from similar ads (make, model, year, mileage)" })
  async carValue(@Query() query: Record<string, unknown>) {
    return { success: true, data: await carValue(this.listings, query) };
  }

  @Get('sold')
  @ApiOperation({ summary: 'Recently sold ads and their last asking prices (past 12 months)' })
  async sold(@Query() query: Record<string, unknown>) {
    return { success: true, data: await soldPrices(this.listings, query) };
  }

  @Get(':vertical')
  @ApiOperation({ summary: 'Asking-price statistics for motors or property from the last 12 months of ads' })
  async get(@Param('vertical') vertical: string, @Query() query: Record<string, unknown>) {
    return { success: true, data: await this.priceGuide.guide(vertical, query) };
  }
}
