import { Controller, Get, Header } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { LandingCountsService } from './landing-counts.service';

@ApiTags('SEO')
@Controller('landing-counts')
export class LandingCountsController {
  constructor(private readonly landing: LandingCountsService) {}

  @Get()
  @Header('Cache-Control', 'public, max-age=600')
  @ApiOperation({ summary: 'Live-ad counts per car make × emirate and property purpose × emirate × type' })
  async get() {
    return { success: true, data: await this.landing.counts() };
  }
}
