import { Body, Controller, Delete, Get, Param, ParseIntPipe, Post, Put, Query, Request, Res, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { JwtGuard } from '../auth/jwt.guard';
import { CV_MAX_BYTES, JobApplicationsService } from './job-applications.service';

// Job seekers: a reusable profile + CV, and applications to job ads. Employers: the applicants.
@ApiTags('Job applications')
@ApiBearerAuth()
@Controller('job-applications')
@UseGuards(JwtGuard)
export class JobApplicationsController {
  constructor(private jobs: JobApplicationsService) {}

  private uid(req: any) {
    return Number(req.user.id);
  }

  @Get('profile')
  @ApiOperation({ summary: 'My job profile (null until created)' })
  async profile(@Request() req: any) {
    return { success: true, data: await this.jobs.getProfile(this.uid(req)) };
  }

  @Put('profile')
  @ApiOperation({ summary: 'Create or update my job profile' })
  async saveProfile(@Body() body: unknown, @Request() req: any) {
    return { success: true, data: await this.jobs.saveProfile(this.uid(req), body) };
  }

  @Post('profile/cv')
  @UseInterceptors(FileInterceptor('cv', { limits: { fileSize: CV_MAX_BYTES, files: 1 } }))
  @ApiOperation({ summary: 'Upload my CV (PDF, up to 2 MB)' })
  async uploadCv(@UploadedFile() file: Express.Multer.File, @Request() req: any) {
    return { success: true, data: await this.jobs.uploadCv(this.uid(req), file) };
  }

  @Delete('profile/cv')
  @ApiOperation({ summary: 'Remove my CV from my profile' })
  async removeCv(@Request() req: any) {
    return { success: true, data: await this.jobs.removeCv(this.uid(req)) };
  }

  @Get('cv/:id')
  @ApiOperation({ summary: 'Download a CV (its owner, or an employer it was sent to)' })
  async cv(@Param('id', ParseIntPipe) id: number, @Request() req: any, @Res() res: Response) {
    const { fileName, data } = await this.jobs.downloadCv(this.uid(req), id);
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${fileName.replace(/"/g, '')}"`,
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    });
    res.send(data);
  }

  @Post('apply/:listingId')
  @ApiOperation({ summary: 'Apply for a job ad with my profile' })
  async apply(@Param('listingId', ParseIntPipe) listingId: number, @Body() body: { coverNote?: unknown; answers?: unknown }, @Request() req: any) {
    return { success: true, data: await this.jobs.apply(this.uid(req), listingId, body?.coverNote, body?.answers) };
  }

  @Get('for/:listingId')
  @ApiOperation({ summary: 'My application for this job ad, if any' })
  async mineFor(@Param('listingId', ParseIntPipe) listingId: number, @Request() req: any) {
    return { success: true, data: await this.jobs.myApplicationFor(this.uid(req), listingId) };
  }

  @Get('sent')
  @ApiOperation({ summary: 'Jobs I applied for' })
  async sent(@Request() req: any) {
    return { success: true, data: await this.jobs.mine(this.uid(req)) };
  }

  @Post(':id/withdraw')
  @ApiOperation({ summary: 'Withdraw my application' })
  async withdraw(@Param('id', ParseIntPipe) id: number, @Request() req: any) {
    return { success: true, data: await this.jobs.withdraw(this.uid(req), id) };
  }

  @Get('received')
  @ApiOperation({ summary: 'Applicants to my job ads (optionally one ad)' })
  async received(@Query('listingId') listingId: string | undefined, @Request() req: any) {
    const id = Number(listingId);
    return { success: true, data: await this.jobs.received(this.uid(req), Number.isInteger(id) && id > 0 ? id : undefined) };
  }

  @Post(':id/status')
  @ApiOperation({ summary: 'Move an applicant to a stage: viewed, shortlisted, interview, offer or rejected (employer)' })
  async status(@Param('id', ParseIntPipe) id: number, @Body() body: { status?: unknown; message?: unknown }, @Request() req: any) {
    return { success: true, data: await this.jobs.setStatus(this.uid(req), id, body?.status, body?.message) };
  }

  @Post('bulk-status')
  @ApiOperation({ summary: 'Move several applicants to one stage (employer)' })
  async bulkStatus(@Body() body: { ids?: unknown; status?: unknown; message?: unknown }, @Request() req: any) {
    return { success: true, data: await this.jobs.bulkStatus(this.uid(req), body?.ids, body?.status, body?.message) };
  }

  @Post(':id/interview')
  @ApiOperation({ summary: 'Set the interview time and place (employer); tells the applicant' })
  async interview(@Param('id', ParseIntPipe) id: number, @Body() body: { at?: unknown; place?: unknown; note?: unknown }, @Request() req: any) {
    return { success: true, data: await this.jobs.scheduleInterview(this.uid(req), id, body ?? {}) };
  }

  @Post(':id/interview-reply')
  @ApiOperation({ summary: 'Confirm the interview or ask for another time (applicant)' })
  async interviewReply(@Param('id', ParseIntPipe) id: number, @Body() body: { reply?: unknown; note?: unknown }, @Request() req: any) {
    return { success: true, data: await this.jobs.replyInterview(this.uid(req), id, body?.reply, body?.note) };
  }

  @Get(':id/interview.ics')
  @ApiOperation({ summary: 'Interview as a calendar file (applicant or employer)' })
  async interviewIcs(@Param('id', ParseIntPipe) id: number, @Request() req: any, @Res() res: Response) {
    const ics = await this.jobs.interviewIcs(this.uid(req), id);
    res.set({ 'Content-Type': 'text/calendar; charset=utf-8', 'Content-Disposition': `attachment; filename="suqly-interview-${id}.ics"`, 'Cache-Control': 'private, no-store' });
    res.send(ics);
  }

  @Post(':id/my-note')
  @ApiOperation({ summary: 'My private note and follow-up date on an application (applicant)' })
  async myNote(@Param('id', ParseIntPipe) id: number, @Body() body: { note?: unknown; followUpOn?: unknown }, @Request() req: any) {
    return { success: true, data: await this.jobs.setMyNote(this.uid(req), id, body ?? {}) };
  }

  @Post(':id/note')
  @ApiOperation({ summary: 'Private employer note on an applicant' })
  async note(@Param('id', ParseIntPipe) id: number, @Body() body: { note?: unknown }, @Request() req: any) {
    return { success: true, data: await this.jobs.setNote(this.uid(req), id, body?.note) };
  }

  @Post('counts')
  @ApiOperation({ summary: 'Applicant counts for my job ads' })
  async counts(@Body() body: { listingIds?: unknown }, @Request() req: any) {
    const ids = Array.isArray(body?.listingIds) ? body.listingIds.map(Number).filter((n) => Number.isInteger(n) && n > 0).slice(0, 200) : [];
    return { success: true, data: await this.jobs.counts(this.uid(req), ids) };
  }
}
