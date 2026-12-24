import { TradeLicenceService } from '../listings/trade-licence.service';
import { UserReportsService } from './user-reports.service';
import { SellerPerformanceService } from './seller-performance.service';
import { JwtService } from '@nestjs/jwt';
import { sessionPayload } from '../auth/session';
import { AccountService } from './account.service';
import { Optional, Controller, Get, Put, Post, Delete, Param, Body, Request, UseGuards, ForbiddenException, Query, Res } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { UsersService } from './users.service';
import { SellerStatsService } from './seller-stats.service';
import { ReviewsService } from '../reviews/reviews.service';
import { BlocksService } from '../blocks/blocks.service';
import { User } from './user.entity';
import { JwtGuard } from '../auth/jwt.guard';
import type { Response } from 'express';

@ApiTags('Users')
@Controller('users')
export class UsersController {
  constructor(
    private usersService: UsersService,
    private sellerStatsService: SellerStatsService,
    private reviewsService: ReviewsService,
    private blocksService: BlocksService,
    private accountService: AccountService,
    private jwtService: JwtService,
    private performance: SellerPerformanceService,
    private reports: UserReportsService,
    @Optional() private tradeLicence?: TradeLicenceService,
  ) {}

  @Get('me')
  @UseGuards(JwtGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get the signed-in user' })
  async getMe(@Request() req: any) {
    const user = await this.usersService.findById(req.user.id);
    return {
      success: true,
      data: {
        id: user.id,
        username: user.username,
        email: user.email,
        phone: user.phone,
        displayName: user.displayName,
        bio: user.bio,
        avatarUrl: user.avatarUrl,
        language: user.language,
        role: user.role,
        emailVerified: user.emailVerified,
        phoneVerified: user.phoneVerified,
        showPhoneContact: user.showPhoneContact,
        sellerType: user.sellerType ?? 'individual',
        licenceStatus: this.tradeLicence ? await this.tradeLicence.status(user.id) : 'none',
        idVerified: user.idVerified,
      },
      timestamp: new Date(),
    };
  }

  @Get('me/performance')
  @UseGuards(JwtGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Signed-in seller's views, enquiries, saves and offers per ad, with tips" })
  async getPerformance(@Request() req: any, @Query('days') days?: string) {
    return { success: true, data: await this.performance.forSeller(req.user.id, days) };
  }

  @Get('me/account')
  @UseGuards(JwtGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Account settings summary for the signed-in user' })
  async getAccount(@Request() req: any) {
    return { success: true, data: { hasPassword: await this.accountService.hasPassword(req.user.id) } };
  }

  @Get('me/export')
  @UseGuards(JwtGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Download a copy of my own data (JSON)' })
  async exportMyData(@Request() req: any, @Res() res: Response) {
    const data = await this.accountService.exportData(Number(req.user.id));
    res.set({
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Disposition': 'attachment; filename="suqly-my-data.json"',
      'Cache-Control': 'private, no-store',
    });
    res.send(JSON.stringify(data, null, 2));
  }

  @Post('me/password')
  @UseGuards(JwtGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Set or change the sign-in password' })
  async changePassword(@Body() body: { currentPassword?: string; newPassword: string }, @Request() req: any) {
    const user = await this.accountService.changePassword(req.user.id, body?.currentPassword, body?.newPassword);
    // Other devices are signed out; this one gets a fresh token so it stays signed in.
    return { success: true, token: this.jwtService.sign(sessionPayload(user, { mfa: !!req.user.mfa })) };
  }

  @Post('me/delete')
  @UseGuards(JwtGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete the signed-in account (removes personal data)' })
  async deleteAccount(@Body() body: { confirm: string }, @Request() req: any) {
    await this.accountService.deleteAccount(req.user.id, body?.confirm);
    return { success: true };
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get user profile (public)' })
  async getUserProfile(@Param('id') id: string) {
    const profile = await this.usersService.getPublicProfile(parseInt(id));
    return {
      success: true,
      data: profile,
      timestamp: new Date(),
    };
  }

  @Get(':id/stats')
  @ApiOperation({ summary: 'Get seller stats' })
  async getSellerStats(@Param('id') id: string) {
    const stats = await this.sellerStatsService.getSellerStats(parseInt(id));
    return {
      success: true,
      data: stats,
      timestamp: new Date(),
    };
  }

  @Put(':id')
  @UseGuards(JwtGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update user profile (authenticated)' })
  async updateUser(
    @Param('id') id: string,
    @Body() updateData: any,
    @Request() req: any,
  ) {
    // Only allow users to update their own profile
    if (req.user.id !== parseInt(id)) {
      throw new ForbiddenException('You can only edit your own profile');
    }

    const updated = await this.usersService.updateUser(
      parseInt(id),
      updateData,
    );
    return {
      success: true,
      data: updated,
      timestamp: new Date(),
    };
  }

  @Post(':id/reviews')
  @UseGuards(JwtGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create review for seller' })
  async createReview(
    @Param('id') sellerId: string,
    @Body() body: { listingId: number; rating: number; comment?: string },
    @Request() req: any,
  ) {
    const review = await this.reviewsService.create(
      req.user.id,
      body.listingId,
      body.rating,
      body.comment || '',
    );
    return {
      success: true,
      data: review,
      timestamp: new Date(),
    };
  }

  @Post(':id/report')
  @UseGuards(JwtGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Report a user to the Suqly team (from chat)' })
  async reportUser(@Param('id') id: string, @Body() body: { reason: string; details?: string; listingId?: number }, @Request() req: any) {
    return this.reports.report(req.user.id, Number(id), body);
  }

  @Post(':id/block')
  @UseGuards(JwtGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Block a user' })
  async blockUser(
    @Param('id') blockedUserId: string,
    @Request() req: any,
  ) {
    const block = await this.blocksService.block(req.user.id, parseInt(blockedUserId));
    return {
      success: true,
      data: block,
      timestamp: new Date(),
    };
  }

  @Delete(':id/block')
  @UseGuards(JwtGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Unblock a user' })
  async unblockUser(
    @Param('id') blockedUserId: string,
    @Request() req: any,
  ) {
    await this.blocksService.unblock(req.user.id, parseInt(blockedUserId));
    return {
      success: true,
      timestamp: new Date(),
    };
  }

  @Post(':id/verify-id')
  @UseGuards(JwtGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Verify user ID (admin only)' })
  async verifyID(
    @Param('id') id: string,
    @Request() req: any,
  ) {
    if (req.user.role !== 'admin') {
      throw new ForbiddenException('Only admins can verify IDs');
    }
    const updated = await this.usersService.verifyID(parseInt(id));
    return {
      success: true,
      data: updated,
      timestamp: new Date(),
    };
  }
}
