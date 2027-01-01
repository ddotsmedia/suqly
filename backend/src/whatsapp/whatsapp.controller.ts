import { Controller, ForbiddenException, Get, HttpCode, Post, Query, Req, Res } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { WhatsAppService } from './whatsapp.service';

// Called by Meta only: the setup handshake, then signed message deliveries.
@ApiExcludeController()
@Controller('webhooks/whatsapp')
export class WhatsAppController {
  constructor(private whatsapp: WhatsAppService) {}

  @Get()
  verify(@Query() q: any, @Res() res: any) {
    if (!this.whatsapp.verify(q?.['hub.mode'], q?.['hub.verify_token'])) throw new ForbiddenException();
    res.type('text/plain').send(String(q['hub.challenge'] ?? ''));
  }

  @Post()
  @HttpCode(200)
  receive(@Req() req: any) {
    if (!this.whatsapp.signatureOk(req.rawBody, req.headers['x-hub-signature-256'])) throw new ForbiddenException();
    this.whatsapp.receive(req.body);
    return { success: true };
  }
}
