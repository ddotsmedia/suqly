import { Body, Controller, Get, Post, Query, Request, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtGuard } from '../auth/jwt.guard';
import { StaffGuard } from '../common/guards/staff.guard';
import { AdminInsightsService } from './admin-insights.service';

@ApiTags('Admin panel')
@ApiBearerAuth()
@Controller('admin')
@UseGuards(JwtGuard, StaffGuard)
export class AdminInsightsController {
  constructor(private svc: AdminInsightsService) {}

  private actor(req: any) {
    return { id: Number(req.user.id), role: String(req.user.role) };
  }

  @Get('insights')
  async insights() {
    return { success: true, data: await this.svc.insights() };
  }

  @Post('insights/nudge-unanswered')
  async nudgeUnanswered(@Body() body: any, @Request() req: any) {
    return { success: true, data: await this.svc.nudgeUnanswered(this.actor(req), body?.listingIds) };
  }

  @Get('cohorts')
  async cohorts(@Query('weeks') weeks?: string) {
    return { success: true, data: await this.svc.cohorts(weeks) };
  }

  @Get('pricing')
  async pricing(@Query('category') category?: string) {
    return { success: true, data: await this.svc.pricing(category) };
  }

  @Get('quality')
  async quality(@Query() q: any) {
    return { success: true, ...(await this.svc.quality(q)) };
  }

  @Post('quality/nudge')
  async nudge(@Body() body: any, @Request() req: any) {
    return { success: true, data: await this.svc.nudge(this.actor(req), body?.type, body?.ids) };
  }
}
