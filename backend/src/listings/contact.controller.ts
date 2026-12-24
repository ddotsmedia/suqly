import { Body, Controller, Get, HttpCode, Param, ParseIntPipe, Post, Request, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtGuard } from '../auth/jwt.guard';
import { ContactService } from './contact.service';

@ApiTags('Listings')
@Controller('listings')
export class ListingContactController {
  constructor(private contact: ContactService) {}

  @Post(':id/contact')
  @HttpCode(200)
  @UseGuards(JwtGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Seller's phone for Call / WhatsApp (signed-in buyers, sellers who switched it on)" })
  async reveal(@Param('id', ParseIntPipe) id: number, @Body() body: { method: 'call' | 'whatsapp' }, @Request() req: any) {
    return { success: true, data: await this.contact.reveal(id, Number(req.user.id), body?.method) };
  }

  @Get(':id/contact-stats')
  @UseGuards(JwtGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'How many buyers tapped Call / WhatsApp on my ad' })
  async stats(@Param('id', ParseIntPipe) id: number, @Request() req: any) {
    return { success: true, data: await this.contact.stats(id, Number(req.user.id)) };
  }
}
