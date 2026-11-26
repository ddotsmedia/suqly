import { liveMetrics } from '../admin/live-metrics';
import {
  WebSocketGateway,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
  OnGatewayInit,
  OnGatewayConnection,
  OnGatewayDisconnect,
  WebSocketServer,
} from '@nestjs/websockets';
import { Socket, Server } from 'socket.io';
import { JwtService } from '@nestjs/jwt';
import { MessagesService } from './messages.service';
import { BlocksService } from '../blocks/blocks.service';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../users/user.entity';
import { passwordVersion } from '../auth/session';
import { isForgedPhoto } from './photos';
import { isDeletedUser } from '../users/account.service';

interface AuthenticatedSocket extends Socket {
  userId?: number;
}

@WebSocketGateway({
  cors: {
    origin: ['http://localhost:3000', 'https://suqly.com'],
    credentials: true,
  },
})
export class MessagesGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server: Server;

  private users = new Map<number, string>();

  constructor(
    private messagesService: MessagesService,
    private jwtService: JwtService,
    private blocksService: BlocksService,
    @InjectRepository(User) private userRepository: Repository<User>,
  ) {}

  afterInit(server: any) {
    console.log('🔌 WebSocket Server initialized');
  }

  async handleConnection(client: AuthenticatedSocket) {
    const header = client.handshake.headers?.authorization || '';
    const token = client.handshake.auth?.token || header.replace(/^Bearer /, '');
    try {
      const payload = this.jwtService.verify(token);
      if (payload.purpose) throw new Error('not a session token'); // password-reset links
      // A token outlives account deletion, so check the account still exists.
      const user = await this.userRepository.findOne({ where: { id: payload.sub }, select: ['id', 'username', 'passwordHash', 'suspendedAt'] });
      if (isDeletedUser(user)) throw new Error('deleted account');
      if (user?.suspendedAt) throw new Error('suspended account');
      if (payload.pv && payload.pv !== passwordVersion(user!.passwordHash)) throw new Error('password changed');
      client.userId = payload.sub;
      liveMetrics.socketConnected(payload.sub);
      console.log(`✅ Client connected: ${client.id}`);
    } catch {
      client.emit('error', { message: 'Unauthorized' });
      client.disconnect(true);
    }
  }

  handleDisconnect(client: AuthenticatedSocket) {
    if (client.userId) {
      liveMetrics.socketDisconnected(client.userId);
      this.users.delete(client.userId);
    }
    console.log(`❌ Client disconnected: ${client.id}`);
  }

  @SubscribeMessage('join')
  handleJoin(@ConnectedSocket() client: AuthenticatedSocket) {
    if (!client.userId) {
      return client.emit('error', { message: 'Not authenticated' });
    }
    this.users.set(client.userId, client.id);
    client.emit('joined', { userId: client.userId });
  }

  // 30 messages a minute per sender (HTTP rate limits do not cover socket events).
  private sent = new Map<number, number[]>();
  private overMessageLimit(userId: number): boolean {
    const now = Date.now();
    const recent = (this.sent.get(userId) ?? []).filter((t) => now - t < 60_000);
    recent.push(now);
    this.sent.set(userId, recent);
    if (this.sent.size > 5000) for (const [k, v] of this.sent) if (!v.some((t) => now - t < 60_000)) this.sent.delete(k);
    return recent.length > 30;
  }

  @SubscribeMessage('message')
  async handleMessage(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody()
    data: {
      listingId: number;
      recipientId: number;
      content: string;
    },
  ) {
    if (!client.userId) {
      return client.emit('error', { message: 'Not authenticated' });
    }
    if (this.overMessageLimit(client.userId)) {
      return client.emit('error', { message: 'You are sending messages too fast. Please wait a moment.' });
    }

    if (typeof data?.content !== 'string' || !data.content.trim() || data.content.length > 2000) {
      return client.emit('error', { message: 'Messages must be 1 to 2000 characters.' });
    }
    if (isForgedPhoto(data.content)) {
      return client.emit('error', { message: 'Photos must be sent with the photo button.' });
    }

    const isBlocked = await this.blocksService.isBlocked(client.userId, data.recipientId);
    if (isBlocked) {
      return client.emit('error', { message: 'Blocked: cannot send message' });
    }

    const message = await this.messagesService.createMessage(
      data.listingId,
      client.userId,
      data.recipientId,
      data.content,
    );

    const recipientSocketId = this.users.get(data.recipientId);
    if (recipientSocketId) {
      this.server.to(recipientSocketId).emit('message', {
        id: message.id,
        senderId: message.senderId,
        recipientId: message.recipientId,
        listingId: message.listingId,
        content: message.content,
        createdAt: message.createdAt,
      });
    }

    client.emit('message_sent', {
      id: message.id,
      recipientId: data.recipientId,
    });
  }

  @SubscribeMessage('typing')
  handleTyping(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: { recipientId: number; isTyping: boolean },
  ) {
    const recipientSocketId = this.users.get(data.recipientId);
    if (recipientSocketId) {
      this.server.to(recipientSocketId).emit('user_typing', {
        userId: client.userId,
        isTyping: data.isTyping,
      });
    }
  }
}
