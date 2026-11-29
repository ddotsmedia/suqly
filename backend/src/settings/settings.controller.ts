import { Body, Controller, ForbiddenException, Get, Put, Request, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtGuard } from '../auth/jwt.guard';
import { StaffGuard } from '../common/guards/staff.guard';
import { SettingsService } from './settings.service';
import { StorageService } from '../storage/storage.service';
import { AiDraftService } from '../ai/ai-draft.service';

@ApiTags('Settings')
@Controller()
export class SettingsController {
  constructor(
    private readonly settings: SettingsService,
    private readonly storage: StorageService,
    private readonly ai: AiDraftService,
  ) {}

  // Features that depend on server setup, so the site only offers what works.
  @Get('settings/features')
  @ApiOperation({ summary: 'Which optional features are switched on (public)' })
  async features() {
    const { approveNewAds } = await this.settings.moderation();
    return { success: true, data: { video: this.storage.usingR2, videoMaxMb: 50, videoMaxSeconds: 60, aiDraft: this.ai.enabled, aiJobs: this.ai.enabled, adApproval: approveNewAds } };
  }

  @Get('admin/settings/moderation')
  @UseGuards(JwtGuard, StaffGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Whether new ads need approval before going live (staff)' })
  async getModeration() {
    return { success: true, data: await this.settings.moderation() };
  }

  @Put('admin/settings/moderation')
  @UseGuards(JwtGuard, StaffGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Switch ad approval on or off (admins only)' })
  async saveModeration(@Body() body: unknown, @Request() req: any) {
    if (req.user.role !== 'admin') throw new ForbiddenException('Only admins can change this setting');
    return { success: true, data: await this.settings.saveModeration(Number(req.user.id), body) };
  }

  @Get('settings/homepage')
  @ApiOperation({ summary: 'Homepage banner, hero text and visible sections (public)' })
  async homepage() {
    return { success: true, data: await this.settings.homepage() };
  }

  @Put('admin/settings/homepage')
  @UseGuards(JwtGuard, StaffGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Change the homepage (admins only)' })
  async saveHomepage(@Body() body: unknown, @Request() req: any) {
    if (req.user.role !== 'admin') throw new ForbiddenException('Only admins can change the homepage');
    return { success: true, data: await this.settings.saveHomepage(Number(req.user.id), body) };
  }
}
