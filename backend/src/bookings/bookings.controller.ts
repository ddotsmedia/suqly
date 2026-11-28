import { Body, Controller, Get, Param, ParseIntPipe, Post, Request, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtGuard } from '../auth/jwt.guard';
import { BookingsService } from './bookings.service';

// Booking service ads: customers request a day and time; providers accept or decline.
@ApiTags('Bookings')
@ApiBearerAuth()
@Controller('bookings')
@UseGuards(JwtGuard)
export class BookingsController {
  constructor(private bookings: BookingsService) {}

  private uid(req: any) {
    return Number(req.user.id);
  }

  @Get('mine')
  @ApiOperation({ summary: 'Services I booked' })
  async mine(@Request() req: any) {
    return { success: true, data: await this.bookings.mine(this.uid(req)) };
  }

  @Get('received')
  @ApiOperation({ summary: 'Booking requests for my service ads' })
  async received(@Request() req: any) {
    return { success: true, data: await this.bookings.received(this.uid(req)) };
  }

  @Get('pending/:listingId')
  @ApiOperation({ summary: 'Open requests for one of my service ads' })
  async pending(@Param('listingId', ParseIntPipe) listingId: number, @Request() req: any) {
    return { success: true, data: { count: await this.bookings.pendingCount(this.uid(req), listingId) } };
  }

  @Post('request/:listingId')
  @ApiOperation({ summary: 'Request to book a service ad' })
  async request(@Param('listingId', ParseIntPipe) listingId: number, @Body() body: unknown, @Request() req: any) {
    return { success: true, data: await this.bookings.request(this.uid(req), listingId, body) };
  }

  @Post(':id/accept')
  @ApiOperation({ summary: 'Accept a booking request (provider)' })
  async accept(@Param('id', ParseIntPipe) id: number, @Body() body: { note?: unknown }, @Request() req: any) {
    return { success: true, data: await this.bookings.respond(this.uid(req), id, 'accept', body?.note) };
  }

  @Post(':id/decline')
  @ApiOperation({ summary: 'Decline a booking request (provider)' })
  async decline(@Param('id', ParseIntPipe) id: number, @Body() body: { note?: unknown }, @Request() req: any) {
    return { success: true, data: await this.bookings.respond(this.uid(req), id, 'decline', body?.note) };
  }

  @Post(':id/complete')
  @ApiOperation({ summary: 'Mark an accepted booking done (provider)' })
  async complete(@Param('id', ParseIntPipe) id: number, @Request() req: any) {
    return { success: true, data: await this.bookings.respond(this.uid(req), id, 'complete', undefined) };
  }

  @Post(':id/cancel')
  @ApiOperation({ summary: 'Cancel my booking (customer)' })
  async cancel(@Param('id', ParseIntPipe) id: number, @Request() req: any) {
    return { success: true, data: await this.bookings.cancel(this.uid(req), id) };
  }
}
