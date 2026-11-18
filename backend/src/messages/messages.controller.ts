import {
  BadRequestException,
  Controller,
  Get,
  Param,
  Post,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
  Request,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { randomUUID } from 'crypto';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiConsumes } from '@nestjs/swagger';
import { StorageService } from '../storage/storage.service';
import { CHAT_PHOTO_MAX_BYTES, CHAT_PHOTO_TYPES, PHOTO_PREFIX, prepareChatPhoto } from './photos';
import { MessagesService } from './messages.service';
import { JwtGuard } from '../auth/jwt.guard';

@ApiTags('Messages')
@Controller('messages')
export class MessagesController {
  constructor(
    private messagesService: MessagesService,
    private storage: StorageService,
  ) {}

  // Stores one photo for a chat and returns the message text to send over the socket.
  @Post('photo')
  @UseGuards(JwtGuard)
  @ApiBearerAuth()
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: CHAT_PHOTO_MAX_BYTES, files: 1 } }))
  @ApiOperation({ summary: 'Upload a photo to send in chat' })
  async uploadPhoto(@UploadedFile() file: Express.Multer.File) {
    if (!file?.buffer) throw new BadRequestException('Choose a photo to send.');
    if (!CHAT_PHOTO_TYPES.includes(file.mimetype)) throw new BadRequestException('Send a JPG, PNG or WebP photo.');
    let body: Buffer;
    try {
      body = await prepareChatPhoto(file.buffer);
    } catch {
      throw new BadRequestException('That file is not a photo we can open.');
    }
    const url = await this.storage.put(`chat/chat-${randomUUID()}.webp`, body);
    return { success: true, data: { url, content: `${PHOTO_PREFIX}${url}` }, timestamp: new Date() };
  }

  @Get('offers')
  @UseGuards(JwtGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Offers the signed-in user sent or received' })
  async getOffers(@Request() req: any) {
    return { success: true, data: await this.messagesService.getOffers(req.user.id), timestamp: new Date() };
  }

  @Get('conversations')
  @UseGuards(JwtGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get all conversations for user' })
  async getConversations(@Request() req: any) {
    const conversations =
      await this.messagesService.getUserConversations(req.user.id);
    return {
      success: true,
      data: conversations,
      timestamp: new Date(),
    };
  }

  @Get('listing/:listingId')
  @UseGuards(JwtGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get messages for a listing that the user is part of' })
  async getListingMessages(
    @Param('listingId') listingId: string,
    @Query('page') page?: string,
    @Request() req?: any,
  ) {
    const result = await this.messagesService.getMessagesForListing(
      parseInt(listingId),
      req.user.id,
      page ? parseInt(page) : 1,
    );
    return {
      success: true,
      data: result.data,
      pagination: {
        page: result.page,
        total: result.total,
        limit: result.limit,
      },
      timestamp: new Date(),
    };
  }

  @Get(':userId')
  @UseGuards(JwtGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get conversation with specific user' })
  async getConversation(
    @Param('userId') userId: string,
    @Query('page') page?: string,
    @Request() req?: any,
  ) {
    const result = await this.messagesService.getConversation(
      req.user.id,
      parseInt(userId),
      page ? parseInt(page) : 1,
    );
    return {
      success: true,
      data: result.data,
      pagination: {
        page: result.page,
        total: result.total,
        limit: result.limit,
      },
      timestamp: new Date(),
    };
  }
}
