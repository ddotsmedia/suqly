import { BadRequestException, Body, Controller, Delete, Get, Param, ParseIntPipe, Post, Query, Request, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtGuard } from '../auth/jwt.guard';
import { OptionalJwtGuard } from '../auth/optional-jwt.guard';
import { WantedService } from './wanted.service';
import { QuestionsService } from './questions.service';
import { ReferralsService } from './referrals.service';

@ApiTags('Community')
@Controller()
export class CommunityController {
  constructor(
    private wanted: WantedService,
    private questions: QuestionsService,
    private referrals: ReferralsService,
  ) {}

  // Wanted posts ---------------------------------------------------------
  @Get('wanted')
  @ApiOperation({ summary: 'Open Wanted posts (category, emirate, q, page)' })
  async listWanted(@Query() q: any) {
    return { success: true, ...(await this.wanted.list(q ?? {})) };
  }

  @Get('wanted/mine')
  @UseGuards(JwtGuard)
  @ApiBearerAuth()
  async myWanted(@Request() req: any) {
    return { success: true, data: await this.wanted.mine(req.user.id) };
  }

  @Get('wanted/:id')
  async getWanted(@Param('id', ParseIntPipe) id: number) {
    return { success: true, data: await this.wanted.get(id) };
  }

  @Post('wanted')
  @UseGuards(JwtGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Post what you are looking for (30 days, up to 5 open)' })
  async createWanted(@Body() body: any, @Request() req: any) {
    return { success: true, data: await this.wanted.create(req.user.id, body) };
  }

  @Post('wanted/:id/close')
  @UseGuards(JwtGuard)
  @ApiBearerAuth()
  async closeWanted(@Param('id', ParseIntPipe) id: number, @Request() req: any) {
    return { success: true, data: await this.wanted.close(id, req.user.id) };
  }

  @Post('wanted/:id/respond')
  @UseGuards(JwtGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Reply to a Wanted post with one of your live ads (starts a chat)' })
  async respondWanted(@Param('id', ParseIntPipe) id: number, @Body() body: any, @Request() req: any) {
    return { success: true, data: await this.wanted.respond(id, req.user.id, body) };
  }

  // Public questions on ads ------------------------------------------------
  @Get('listings/:id/questions')
  @UseGuards(OptionalJwtGuard)
  async listQuestions(@Param('id', ParseIntPipe) id: number, @Request() req: any) {
    return { success: true, ...(await this.questions.list(id, req.user?.id ?? null)) };
  }

  @Post('listings/:id/questions')
  @UseGuards(JwtGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Ask the seller a public question (no links or phone numbers)' })
  async ask(@Param('id', ParseIntPipe) id: number, @Body() body: any, @Request() req: any) {
    return { success: true, data: await this.questions.ask(id, req.user.id, body?.question) };
  }

  @Post('questions/:id/answer')
  @UseGuards(JwtGuard)
  @ApiBearerAuth()
  async answer(@Param('id', ParseIntPipe) id: number, @Body() body: any, @Request() req: any) {
    return { success: true, data: await this.questions.answer(id, req.user.id, body?.answer) };
  }

  @Delete('questions/:id')
  @UseGuards(JwtGuard)
  @ApiBearerAuth()
  async hideQuestion(@Param('id', ParseIntPipe) id: number, @Request() req: any) {
    return { success: true, data: await this.questions.hide(id, req.user.id) };
  }

  // Invite friends ---------------------------------------------------------
  @Get('referrals/me')
  @UseGuards(JwtGuard)
  @ApiBearerAuth()
  async myReferrals(@Request() req: any) {
    return { success: true, data: await this.referrals.stats(req.user.id) };
  }

  @Post('referrals/claim')
  @UseGuards(JwtGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Link a new account to the invite code it signed up with' })
  async claim(@Body() body: any, @Request() req: any) {
    return { success: true, data: await this.referrals.claim(req.user.id, body?.code) };
  }

  @Post('referrals/bump/:listingId')
  @UseGuards(JwtGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Use an invite credit for an extra bump to the top' })
  async bump(@Param('listingId') listingId: string, @Request() req: any) {
    const n = Number(listingId);
    if (!Number.isInteger(n) || n <= 0) throw new BadRequestException('Invalid listing id');
    return { success: true, data: await this.referrals.bumpWithCredit(req.user.id, n) };
  }
}
