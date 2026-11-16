import { BadRequestException, Body, Controller, Get, Post, Request, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtGuard } from '../auth/jwt.guard';
import { WebPushService } from './web-push.service';

@ApiTags('Notifications')
@Controller('push')
export class WebPushController {
  constructor(private readonly push: WebPushService) {}

  @Get('config')
  @ApiOperation({ summary: 'Whether browser push is available, and the public VAPID key' })
  config() {
    return { success: true, data: { enabled: this.push.enabled, publicKey: this.push.enabled ? this.push.publicKey : null } };
  }

  @Post('subscribe')
  @UseGuards(JwtGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Save this browser for push notifications about new messages' })
  async subscribe(@Body() body: unknown, @Request() req: any) {
    if (!this.push.enabled) throw new BadRequestException('Push notifications are not set up yet');
    if (!(await this.push.subscribe(req.user.id, body))) throw new BadRequestException('Invalid push subscription');
    return { success: true };
  }

  @Post('unsubscribe')
  @UseGuards(JwtGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Stop push notifications on this browser' })
  async unsubscribe(@Body() body: unknown, @Request() req: any) {
    await this.push.unsubscribe(req.user.id, body);
    return { success: true };
  }
}
