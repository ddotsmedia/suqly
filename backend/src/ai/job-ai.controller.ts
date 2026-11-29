import { Body, Controller, Param, ParseIntPipe, Post, Request, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtGuard } from '../auth/jwt.guard';
import { JobAiService } from './job-ai.service';

@ApiTags('AI job tools')
@ApiBearerAuth()
@Controller('ai/jobs')
@UseGuards(JwtGuard)
export class JobAiController {
  constructor(private ai: JobAiService) {}

  private uid(req: any) {
    return Number(req.user.id);
  }

  @Post('write-ad')
  @ApiOperation({ summary: 'Employer: write a job ad (EN + AR) from a title and notes' })
  async writeAd(@Body() body: any, @Request() req: any) {
    return { success: true, data: await this.ai.writeAd(this.uid(req), body ?? {}) };
  }

  @Post('read-cv')
  @ApiOperation({ summary: 'Job seeker: suggest profile fields from my CV' })
  async readCv(@Request() req: any) {
    return { success: true, data: await this.ai.readCv(this.uid(req)) };
  }

  @Post('cv-review')
  @ApiOperation({ summary: 'Job seeker: tips to improve my CV' })
  async cvReview(@Request() req: any) {
    return { success: true, data: await this.ai.reviewCv(this.uid(req)) };
  }

  @Post('match/:listingId')
  @ApiOperation({ summary: 'Job seeker: how my profile fits this job' })
  async match(@Param('listingId', ParseIntPipe) id: number, @Request() req: any) {
    return { success: true, data: await this.ai.match(this.uid(req), id) };
  }

  @Post('cover-note/:listingId')
  @ApiOperation({ summary: 'Job seeker: draft a cover note for this job' })
  async cover(@Param('listingId', ParseIntPipe) id: number, @Request() req: any) {
    return { success: true, data: await this.ai.coverNote(this.uid(req), id) };
  }

  @Post('interview-prep/:listingId')
  @ApiOperation({ summary: 'Job seeker: likely interview questions for this job' })
  async prep(@Param('listingId', ParseIntPipe) id: number, @Request() req: any) {
    return { success: true, data: await this.ai.interviewPrep(this.uid(req), id) };
  }

  @Post('summary/:listingId')
  @ApiOperation({ summary: 'Short summary of a job ad in English or Arabic' })
  async summary(@Param('listingId', ParseIntPipe) id: number, @Body() body: { lang?: unknown }, @Request() req: any) {
    return { success: true, data: await this.ai.summary(this.uid(req), id, body?.lang) };
  }

  @Post('rank/:listingId')
  @ApiOperation({ summary: 'Employer: suggested order of applicants (you decide)' })
  async rank(@Param('listingId', ParseIntPipe) id: number, @Request() req: any) {
    return { success: true, data: await this.ai.rank(this.uid(req), id) };
  }
}
