import { Body, Controller, HttpCode, Post, Request } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { liveMetrics } from './live-metrics';

// Page-view beacon from the public site. Kept in memory for the admin Live page only.
@ApiExcludeController()
@Controller('live')
export class LiveController {
  @Post('pv')
  @HttpCode(204)
  pageView(@Body() body: { path?: unknown }, @Request() req: any) {
    liveMetrics.recordPageView(body?.path, req.ip, req.get?.('user-agent'));
  }
}
