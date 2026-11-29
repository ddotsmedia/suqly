import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Query, Request, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtGuard } from '../auth/jwt.guard';
import { StaffGuard } from '../common/guards/staff.guard';
import { AdminPanelService } from './admin-panel.service';
import { AdminAnalyticsService } from './admin-analytics.service';
import { TrafficService } from '../analytics/traffic.service';
import { AiDraftService } from '../ai/ai-draft.service';

// Admin panel API (admin.suqly.com). Staff only; role changes are admin only.
@ApiTags('Admin panel')
@ApiBearerAuth()
@Controller('admin')
@UseGuards(JwtGuard, StaffGuard)
export class AdminPanelController {
  constructor(private panel: AdminPanelService, private analyticsService: AdminAnalyticsService, private traffic: TrafficService, private ai: AiDraftService) {}

  private actor(req: any) {
    return { id: Number(req.user.id), role: String(req.user.role) };
  }

  @Get('me')
  @ApiOperation({ summary: 'Who is signed in to the admin panel' })
  me(@Request() req: any) {
    return { success: true, data: { id: req.user.id, email: req.user.email, role: req.user.role } };
  }

  @Get('overview')
  @ApiOperation({ summary: 'KPIs, 30-day series and breakdowns' })
  async overview() {
    return { success: true, data: await this.panel.overview() };
  }

  @Get('users')
  async users(@Query() q: any) {
    return { success: true, ...(await this.panel.listUsers(q)) };
  }

  @Get('users/:id')
  async user(@Param('id', ParseIntPipe) id: number) {
    return { success: true, data: await this.panel.userDetail(id) };
  }

  @Patch('users/:id/role')
  @ApiOperation({ summary: 'Change a user role (admin only)' })
  async setRole(@Param('id', ParseIntPipe) id: number, @Body() body: { role?: string }, @Request() req: any) {
    return { success: true, data: await this.panel.setRole(this.actor(req), id, String(body?.role ?? '')) };
  }

  @Get('listings')
  async listings(@Query() q: any) {
    return { success: true, ...(await this.panel.listListings(q)) };
  }

  @Patch('listings/:id/status')
  @ApiOperation({ summary: 'Set a listing status (active, paused, on_hold, expired, pending_review)' })
  async setListingStatus(@Param('id', ParseIntPipe) id: number, @Body() body: { status?: string; reason?: string }, @Request() req: any) {
    return { success: true, data: await this.panel.setListingStatus(this.actor(req), id, String(body?.status ?? ''), body?.reason) };
  }

  @Get('reports')
  async reports(@Query() q: any) {
    return { success: true, ...(await this.panel.listReports(q)) };
  }

  // Declared before reports/:id/resolve so "resolve" is not read as an id.
  @Post('reports/resolve')
  @ApiOperation({ summary: 'Resolve several reports at once (keep or remove)' })
  async resolveMany(@Body() body: { ids?: unknown; action?: string; reason?: string }, @Request() req: any) {
    return { success: true, data: await this.panel.resolveReports(this.actor(req), body?.ids, String(body?.action ?? ''), body?.reason) };
  }

  @Post('reports/:id/delete-ad')
  @ApiOperation({ summary: 'Permanently delete the reported ad (admins only; reason is sent to the seller)' })
  async deleteReportedAd(@Param('id', ParseIntPipe) id: number, @Body() body: { reason?: string }, @Request() req: any) {
    return { success: true, data: await this.panel.deleteReportedAd(this.actor(req), id, body?.reason) };
  }

  @Post('reports/:id/resolve')
  @ApiOperation({ summary: 'Resolve a report: keep (listing stays live) or remove (listing on hold)' })
  async resolve(@Param('id', ParseIntPipe) id: number, @Body() body: { action?: string; reason?: string }, @Request() req: any) {
    return { success: true, data: await this.panel.resolveReport(this.actor(req), id, String(body?.action ?? ''), body?.reason) };
  }

  @Get('reviews')
  async reviews(@Query() q: any) {
    return { success: true, ...(await this.panel.listReviews(q)) };
  }

  @Delete('reviews/:id')
  async deleteReview(@Param('id', ParseIntPipe) id: number, @Request() req: any) {
    return { success: true, data: await this.panel.deleteReview(this.actor(req), id) };
  }

  @Get('audit')
  async audit(@Query() q: any) {
    return { success: true, ...(await this.panel.auditLog(q)) };
  }

  @Get('dashboard')
  @ApiOperation({ summary: 'Everything the Overview page shows' })
  async dashboard() {
    const [data, system] = await Promise.all([this.analyticsService.dashboard(), this.panel.system()]);
    return { success: true, data: { ...data, system } };
  }

  @Get('live')
  @ApiOperation({ summary: 'Live traffic, today vs yesterday and the activity feed' })
  async live() {
    return { success: true, data: await this.analyticsService.live() };
  }

  @Get('ai-usage')
  @ApiOperation({ summary: "This month's AI spending against the cap" })
  async aiUsage() {
    const { monthlyCapUsd, perDay, model } = this.ai.settings;
    return { success: true, data: { enabled: this.ai.enabled, model, monthlyCapUsd, perDay, ...(await this.ai.monthSpend()) } };
  }

  @Get('traffic')
  @ApiOperation({ summary: 'Daily page views, visitors, top pages and most viewed ads (kept for about 13 months)' })
  async trafficHistory(@Query('days') days?: string) {
    return { success: true, data: await this.traffic.history(days) };
  }

  @Get('analytics')
  @ApiOperation({ summary: 'Analytics for the last 7, 30 or 90 days' })
  async analytics(@Query('days') days?: string) {
    return { success: true, data: await this.analyticsService.analytics(days) };
  }

  @Get('system')
  async system() {
    return { success: true, data: await this.panel.system() };
  }
}
