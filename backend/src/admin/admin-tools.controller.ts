import { Body, Controller, Delete, Get, Param, ParseIntPipe, Post, Query, Request, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtGuard } from '../auth/jwt.guard';
import { StaffGuard } from '../common/guards/staff.guard';
import { AdminToolsService } from './admin-tools.service';
import { AdminDigestService } from './admin-digest.service';

// Admin panel tools (admin.suqly.com). Staff only; announcements and payments are admin only.
@ApiTags('Admin panel')
@ApiBearerAuth()
@Controller('admin')
@UseGuards(JwtGuard, StaffGuard)
export class AdminToolsController {
  constructor(
    private tools: AdminToolsService,
    private digest: AdminDigestService,
  ) {}

  @Get('digest')
  @ApiOperation({ summary: 'WhatsApp message listing new ads (category, emirate, period 24h/3d/7d, limit 3-20)' })
  async getDigest(@Query() q: any) {
    return { success: true, data: await this.digest.build(q ?? {}) };
  }

  private actor(req: any) {
    return { id: Number(req.user.id), role: String(req.user.role) };
  }

  @Get('counts')
  @ApiOperation({ summary: 'Badge counts for the sidebar' })
  async counts() {
    return { success: true, data: await this.tools.counts() };
  }

  @Get('user-reports')
  @ApiOperation({ summary: 'People reported from chat, grouped by person' })
  async userReports(@Query() q: any) {
    return { success: true, ...(await this.tools.listUserReports(q ?? {})) };
  }

  @Post('user-reports/:userId/reviewed')
  async reviewUserReports(@Param('userId', ParseIntPipe) userId: number, @Body() body: any, @Request() req: any) {
    return { success: true, data: await this.tools.reviewUserReports(this.actor(req), userId, body?.note) };
  }

  @Get('appeals')
  async appeals(@Query() q: any) {
    return { success: true, ...(await this.tools.listAppeals(q)) };
  }

  @Post('appeals/:id/decide')
  async decideAppeal(@Param('id', ParseIntPipe) id: number, @Body() body: any, @Request() req: any) {
    return { success: true, data: await this.tools.decideAppeal(this.actor(req), id, body?.decision, body?.note) };
  }

  @Get('featured')
  async featured(@Query() q: any) {
    return { success: true, ...(await this.tools.listFeatured(q)) };
  }

  @Post('featured/:listingId')
  async feature(@Param('listingId', ParseIntPipe) listingId: number, @Body() body: any, @Request() req: any) {
    return { success: true, data: await this.tools.feature(this.actor(req), listingId, body?.days) };
  }

  @Delete('featured/:listingId')
  async unfeature(@Param('listingId', ParseIntPipe) listingId: number, @Request() req: any) {
    return { success: true, data: await this.tools.unfeature(this.actor(req), listingId) };
  }

  @Get('announcements')
  async announcements() {
    const [audience, history] = await Promise.all([this.tools.audience(), this.tools.announcements()]);
    return { success: true, data: { audience, history } };
  }

  @Post('announcements')
  @ApiOperation({ summary: 'Send an in-app notification to a group of users (admin only)' })
  async announce(@Body() body: any, @Request() req: any) {
    return { success: true, data: await this.tools.announce(this.actor(req), body) };
  }

  @Get('payments')
  async payments(@Query() q: any, @Request() req: any) {
    return { success: true, ...(await this.tools.payments(this.actor(req), q)) };
  }

  @Post('listings/bulk-status')
  async bulkStatus(@Body() body: any, @Request() req: any) {
    return { success: true, data: await this.tools.bulkListingStatus(this.actor(req), body?.ids, body?.status, body?.reason) };
  }
}
