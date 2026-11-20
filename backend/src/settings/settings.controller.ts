import { Body, Controller, ForbiddenException, Get, Put, Request, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtGuard } from '../auth/jwt.guard';
import { StaffGuard } from '../common/guards/staff.guard';
import { SettingsService } from './settings.service';

@ApiTags('Settings')
@Controller()
export class SettingsController {
  constructor(private readonly settings: SettingsService) {}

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
