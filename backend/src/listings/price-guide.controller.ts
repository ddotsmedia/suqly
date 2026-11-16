import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { PriceGuideService } from './price-guide.service';

@ApiTags('Price guide')
@Controller('price-guide')
export class PriceGuideController {
  constructor(private readonly priceGuide: PriceGuideService) {}

  @Get(':vertical')
  @ApiOperation({ summary: 'Asking-price statistics for motors or property from the last 12 months of ads' })
  async get(@Param('vertical') vertical: string, @Query() query: Record<string, unknown>) {
    return { success: true, data: await this.priceGuide.guide(vertical, query) };
  }
}
