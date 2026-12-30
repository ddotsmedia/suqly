import { Body, Controller, Get, Param, ParseIntPipe, Post, Query, Request, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtGuard } from '../auth/jwt.guard';
import { StaffGuard } from '../common/guards/staff.guard';
import { AdminApprovalsService } from './admin-approvals.service';

// New ads waiting for approval. Staff (admins and moderators) decide.
@ApiTags('Admin panel')
@ApiBearerAuth()
@Controller('admin/approvals')
@UseGuards(JwtGuard, StaffGuard)
export class AdminApprovalsController {
  constructor(private approvals: AdminApprovalsService) {}

  private actor(req: any) {
    return { id: Number(req.user.id), role: String(req.user.role) };
  }

  @Get()
  @ApiOperation({ summary: 'New ads waiting for approval, newest first' })
  async queue(@Query() q: any) {
    return { success: true, ...(await this.approvals.queue(q)) };
  }

  // Declared before :id/approve so "approve" is not read as an id.
  @Post('approve')
  @ApiOperation({ summary: 'Approve several ads at once' })
  async approveMany(@Body() body: { ids?: unknown }, @Request() req: any) {
    return { success: true, data: await this.approvals.approveMany(this.actor(req), body?.ids) };
  }

  @Post(':id/approve')
  @ApiOperation({ summary: 'Approve an ad: it goes live and the seller is told' })
  async approve(@Param('id', ParseIntPipe) id: number, @Request() req: any) {
    return { success: true, data: await this.approvals.approve(this.actor(req), id) };
  }

  @Post(':id/reject')
  @ApiOperation({ summary: 'Send an ad back to the seller with a reason (it returns to their drafts)' })
  async reject(@Param('id', ParseIntPipe) id: number, @Body() body: { reason?: unknown }, @Request() req: any) {
    return { success: true, data: await this.approvals.reject(this.actor(req), id, body?.reason) };
  }

  @Post(':id/delete')
  @ApiOperation({ summary: 'Permanently delete a waiting ad (admins only; reason optional)' })
  async remove(@Param('id', ParseIntPipe) id: number, @Body() body: { reason?: unknown }, @Request() req: any) {
    return { success: true, data: await this.approvals.remove(this.actor(req), id, body?.reason) };
  }
}
