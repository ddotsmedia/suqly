import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { JobInsightsService } from './job-insights.service';

@ApiTags('Jobs')
@Controller('job-insights')
export class JobInsightsController {
  constructor(private insights: JobInsightsService) {}

  @Get('salaries')
  @ApiOperation({ summary: 'Advertised monthly salaries by sector and emirate (last 12 months)' })
  async salaries() {
    return { success: true, data: await this.insights.salaries() };
  }
}
