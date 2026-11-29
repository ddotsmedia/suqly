import { Body, Controller, Get, Param, ParseIntPipe, Post, Put, Query, Request, Res, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { JwtGuard } from '../auth/jwt.guard';
import { StaffGuard } from '../common/guards/staff.guard';
import { EmployersService, LICENCE_MAX_BYTES } from './employers.service';

// Company profiles: employers submit a trade licence; staff verify it; verified
// companies get a badge on their job ads and a public page at /companies/:slug.
@ApiTags('Employers')
@Controller('employers')
export class EmployersController {
  constructor(private employers: EmployersService) {}

  @Get()
  @ApiOperation({ summary: 'Verified companies with live job counts' })
  async list() {
    return { success: true, data: await this.employers.companies() };
  }

  @Get('me')
  @UseGuards(JwtGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'My company profile and verification status' })
  async me(@Request() req: any) {
    return { success: true, data: await this.employers.mine(Number(req.user.id)) };
  }

  @Put('me')
  @UseGuards(JwtGuard)
  @ApiBearerAuth()
  @UseInterceptors(FileInterceptor('licence', { limits: { fileSize: LICENCE_MAX_BYTES, files: 1 } }))
  @ApiOperation({ summary: 'Save my company profile (multipart, optional licence file)' })
  async save(@Body() body: Record<string, unknown>, @UploadedFile() file: Express.Multer.File, @Request() req: any) {
    return { success: true, data: await this.employers.submit(Number(req.user.id), body ?? {}, file) };
  }

  @Get('by-user/:userId')
  @ApiOperation({ summary: 'Verified company for a user, if any' })
  async byUser(@Param('userId', ParseIntPipe) userId: number) {
    return { success: true, data: await this.employers.slugForUser(userId) };
  }

  @Get(':slug')
  @ApiOperation({ summary: 'Public company page with live jobs' })
  async company(@Param('slug') slug: string) {
    return { success: true, data: await this.employers.company(String(slug).slice(0, 140)) };
  }
}

@ApiTags('Admin panel')
@ApiBearerAuth()
@Controller('admin/employers')
@UseGuards(JwtGuard, StaffGuard)
export class AdminEmployersController {
  constructor(private employers: EmployersService) {}

  @Get()
  @ApiOperation({ summary: 'Employer verification queue' })
  async queue(@Query('status') status?: string) {
    return { success: true, data: await this.employers.queue(status) };
  }

  @Get(':id/licence')
  @ApiOperation({ summary: 'Download the trade licence copy' })
  async licence(@Param('id', ParseIntPipe) id: number, @Res() res: Response) {
    const f = await this.employers.licence(id);
    res.set({
      'Content-Type': f.mime,
      'Content-Disposition': `inline; filename="${f.fileName.replace(/"/g, '')}"`,
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    });
    res.send(f.data);
  }

  @Post(':id/approve')
  async approve(@Param('id', ParseIntPipe) id: number, @Request() req: any) {
    return { success: true, data: await this.employers.review({ id: Number(req.user.id) }, id, 'approved') };
  }

  @Post(':id/reject')
  async reject(@Param('id', ParseIntPipe) id: number, @Body() body: { note?: unknown }, @Request() req: any) {
    return { success: true, data: await this.employers.review({ id: Number(req.user.id) }, id, 'rejected', body?.note) };
  }
}
