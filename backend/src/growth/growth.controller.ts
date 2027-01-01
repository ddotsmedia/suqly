import { Body, Controller, Delete, Get, HttpCode, Param, ParseIntPipe, Post, Put, Request, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtGuard } from '../auth/jwt.guard';
import { StaffGuard } from '../common/guards/staff.guard';
import { MovingSalesService } from './moving-sales.service';
import { TrackLinksService } from './track-links.service';

@ApiTags('Growth')
@Controller()
export class GrowthController {
  constructor(
    private links: TrackLinksService,
    private sales: MovingSalesService,
  ) {}

  @Post('track/open')
  @HttpCode(200)
  @ApiOperation({ summary: 'A visitor opened a tracking link' })
  async open(@Body() body: { code?: unknown; count?: unknown }) {
    return { success: true, data: await this.links.open(String(body?.code ?? ''), body?.count === true) };
  }

  @Post('track/claim')
  @UseGuards(JwtGuard)
  @ApiBearerAuth()
  async claim(@Body() body: { code?: unknown }, @Request() req: any) {
    return { success: true, data: await this.links.claim(Number(req.user.id), body?.code) };
  }

  @Get('moving-sales')
  @ApiOperation({ summary: 'Current Leaving UAE sales' })
  async list() {
    return { success: true, data: await this.sales.list() };
  }

  // Declared before :userId so "mine" is not read as an id.
  @Get('moving-sales/mine')
  @UseGuards(JwtGuard)
  @ApiBearerAuth()
  async mine(@Request() req: any) {
    return { success: true, data: await this.sales.mine(Number(req.user.id)) };
  }

  @Put('moving-sales/mine')
  @UseGuards(JwtGuard)
  @ApiBearerAuth()
  async save(@Body() body: any, @Request() req: any) {
    return { success: true, data: await this.sales.save(Number(req.user.id), body ?? {}) };
  }

  @Delete('moving-sales/mine')
  @UseGuards(JwtGuard)
  @ApiBearerAuth()
  async remove(@Request() req: any) {
    return { success: true, data: await this.sales.remove(Number(req.user.id)) };
  }

  @Get('moving-sales/:userId')
  async get(@Param('userId', ParseIntPipe) userId: number) {
    return { success: true, data: await this.sales.get(userId) };
  }
}

// Staff manage the tracking links.
@ApiTags('Admin panel')
@ApiBearerAuth()
@Controller('admin/track-links')
@UseGuards(JwtGuard, StaffGuard)
export class AdminTrackLinksController {
  constructor(private links: TrackLinksService) {}

  @Get()
  async list() {
    return { success: true, data: await this.links.list() };
  }

  @Post()
  async create(@Body() body: any) {
    return { success: true, data: await this.links.create(body ?? {}) };
  }

  @Delete(':id')
  async remove(@Param('id', ParseIntPipe) id: number) {
    return { success: true, data: await this.links.remove(id) };
  }
}
