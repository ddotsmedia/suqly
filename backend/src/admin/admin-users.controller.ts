import { Body, Controller, Param, ParseIntPipe, Patch, Post, Request, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtGuard } from '../auth/jwt.guard';
import { StaffGuard } from '../common/guards/staff.guard';
import { AdminUsersService } from './admin-users.service';

// Managing a user's account from the admin panel. Reset password and delete are admin only.
@ApiTags('Admin panel')
@ApiBearerAuth()
@Controller('admin/users')
@UseGuards(JwtGuard, StaffGuard)
export class AdminUsersController {
  constructor(private manage: AdminUsersService) {}

  private actor(req: any) {
    return { id: Number(req.user.id), role: String(req.user.role) };
  }

  @Patch(':id')
  @ApiOperation({ summary: "Edit a user's name, email, mobile or about text" })
  async update(@Param('id', ParseIntPipe) id: number, @Body() body: any, @Request() req: any) {
    return { success: true, data: await this.manage.updateProfile(this.actor(req), id, body ?? {}) };
  }

  @Patch(':id/verify')
  async verify(@Param('id', ParseIntPipe) id: number, @Body() body: any, @Request() req: any) {
    return { success: true, data: await this.manage.setVerification(this.actor(req), id, body ?? {}) };
  }

  @Post(':id/reset-password')
  async resetPassword(@Param('id', ParseIntPipe) id: number, @Request() req: any) {
    return { success: true, data: await this.manage.resetPassword(this.actor(req), id) };
  }

  @Post(':id/reset-two-step')
  @ApiOperation({ summary: "Turn off a staff member's two-step sign-in so they can set it up again (admin only)" })
  async resetTwoStep(@Param('id', ParseIntPipe) id: number, @Request() req: any) {
    return { success: true, data: await this.manage.resetTwoStep(this.actor(req), id) };
  }

  @Post(':id/ads')
  async ads(@Param('id', ParseIntPipe) id: number, @Body() body: any, @Request() req: any) {
    return { success: true, data: await this.manage.setAds(this.actor(req), id, body?.action, body?.note) };
  }

  @Post(':id/suspend')
  @ApiOperation({ summary: 'Suspend an account: no sign-in, live ads put on hold (reason required)' })
  async suspend(@Param('id', ParseIntPipe) id: number, @Body() body: any, @Request() req: any) {
    return { success: true, data: await this.manage.suspend(this.actor(req), id, body?.reason) };
  }

  @Post(':id/unsuspend')
  @ApiOperation({ summary: 'Lift a suspension and restore the ads it took offline' })
  async unsuspend(@Param('id', ParseIntPipe) id: number, @Request() req: any) {
    return { success: true, data: await this.manage.unsuspend(this.actor(req), id) };
  }

  @Post(':id/message')
  async message(@Param('id', ParseIntPipe) id: number, @Body() body: any, @Request() req: any) {
    return { success: true, data: await this.manage.message(this.actor(req), id, body?.title, body?.message) };
  }

  @Post(':id/delete')
  async remove(@Param('id', ParseIntPipe) id: number, @Body() body: any, @Request() req: any) {
    return { success: true, data: await this.manage.deleteAccount(this.actor(req), id, body?.confirm) };
  }
}
