import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger, UseInterceptors } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { MessagesService } from './messages.service';
import { MessageEventDto, TypingEventDto, PresenceEventDto } from './dto/message.dto';
import { MessageType } from '../database/entities/message.entity';
import { WsJwtGuard } from './guards/ws-jwt.guard';
import { WsThrottleGuard } from './guards/ws-throttle.guard';
import { WsRateLimitInterceptor } from './interceptors/ws-rate-limit.interceptor';

interface AuthenticatedSocket extends Socket {
  user?: {
    id: string;
    email: string;
    username?: string;
  };
  lastActivity?: Date;
  isTyping?: boolean;
  typingInConversation?: string;
}

@WebSocketGateway({
  cors: {
    origin: process.env.ALLOWED_ORIGINS?.split(',') || ['http://localhost:3000'],
    credentials: true
  },
  namespace: '/messages',
  transports: ['websocket', 'polling']
})
@UseInterceptors(WsRateLimitInterceptor)
export class MessagesGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(MessagesGateway.name);
  private readonly connectedUsers = new Map<string, AuthenticatedSocket>();
  private readonly userConversations = new Map<string, Set<string>>();
  private readonly typingUsers = new Map<string, { conversationId: string; timestamp: Date }>();

  constructor(
    private readonly messagesService: MessagesService,
    private readonly jwtService: JwtService
  ) {}

  afterInit(server: Server) {
    this.logger.log('Messages WebSocket Gateway initialized');
    
    // Set up periodic cleanup tasks
    setInterval(() => {
      this.cleanupInactiveConnections();
      this.cleanupTypingStatus();
    }, 30000); // Every 30 seconds
  }

  async handleConnection(client: AuthenticatedSocket) {
    try {
      // Extract user from JWT token
      const token = this.extractTokenFromSocket(client);
      if (!token) {
        client.disconnect();
        return;
      }

      const payload = this.jwtService.verify(token);
      client.user = {
        id: payload.sub,
        email: payload.email,
        username: payload.username
      };

      // Store connection
      this.connectedUsers.set(client.user.id, client);
      client.lastActivity = new Date();

      // Join user to their conversations
      await this.joinUserConversations(client);

      // Notify user's contacts about online status
      this.notifyPresenceChange(client.user.id, 'online');

      this.logger.log(`User ${client.user.email} connected`);
    } catch (error) {
      this.logger.error('Connection error:', error);
      client.disconnect();
    }
  }

  async handleDisconnect(client: AuthenticatedSocket) {
    if (client.user) {
      this.connectedUsers.delete(client.user.id);
      
      // Clean up typing status
      this.typingUsers.delete(client.user.id);
      
      // Notify contacts about offline status
      this.notifyPresenceChange(client.user.id, 'offline');
      
      this.logger.log(`User ${client.user.email} disconnected`);
    }
  }

  @SubscribeMessage('message:send')
  async handleMessage(
    @MessageBody() messageData: MessageEventDto,
    @ConnectedSocket() client: AuthenticatedSocket
  ) {
    try {
      if (!client.user) {
        client.emit('error', { message: 'Unauthorized' });
        return;
      }

      // Create message
      const message = await this.messagesService.createMessage({
        conversation_id: messageData.conversation_id,
        content: (messageData as any).content || '',
        type: (messageData as any).type || MessageType.TEXT,
        metadata: (messageData as any).metadata || {}
      }, client.user.id);

      // Update last activity
      client.lastActivity = new Date();

      // Broadcast to conversation participants
      this.broadcastToConversation(messageData.conversation_id, 'message:received', {
        message,
        sender: {
          id: client.user.id,
          username: client.user.username
        }
      });

      // Send confirmation to sender
      client.emit('message:sent', { messageId: message.id, timestamp: new Date() });

    } catch (error) {
      this.logger.error('Error handling message:', error);
      client.emit('error', { message: 'Failed to send message', error: error.message });
    }
  }

  @SubscribeMessage('message:typing')
  async handleTyping(
    @MessageBody() typingData: TypingEventDto,
    @ConnectedSocket() client: AuthenticatedSocket
  ) {
    try {
      if (!client.user) {
        return;
      }

      const { conversation_id, is_typing } = typingData;
      
      if (is_typing) {
        this.typingUsers.set(client.user.id, {
          conversationId: conversation_id,
          timestamp: new Date()
        });
        client.isTyping = true;
        client.typingInConversation = conversation_id;
      } else {
        this.typingUsers.delete(client.user.id);
        client.isTyping = false;
        client.typingInConversation = undefined;
      }

      // Broadcast typing status to other participants
      this.broadcastToConversation(conversation_id, 'message:typing', {
        user_id: client.user.id,
        username: client.user.username,
        is_typing,
        conversation_id
      }, client.user.id);

    } catch (error) {
      this.logger.error('Error handling typing:', error);
    }
  }

  @SubscribeMessage('message:read')
  async handleMessageRead(
    @MessageBody() data: { message_id: string; conversation_id: string },
    @ConnectedSocket() client: AuthenticatedSocket
  ) {
    try {
      if (!client.user) {
        return;
      }

      // Mark message as read
      await this.messagesService.markAsRead(data.message_id, client.user.id);

      // Broadcast read receipt to other participants
      this.broadcastToConversation(data.conversation_id, 'message:read', {
        message_id: data.message_id,
        user_id: client.user.id,
        username: client.user.username,
        read_at: new Date()
      }, client.user.id);

    } catch (error) {
      this.logger.error('Error handling message read:', error);
    }
  }

  @SubscribeMessage('conversation:join')
  async handleJoinConversation(
    @MessageBody() data: { conversation_id: string },
    @ConnectedSocket() client: AuthenticatedSocket
  ) {
    try {
      if (!client.user) {
        return;
      }

      // Verify user is participant in conversation
      const conversation = await this.messagesService.getConversationById(
        data.conversation_id, 
        client.user.id
      );

      if (conversation) {
        client.join(`conversation:${data.conversation_id}`);
        
        // Mark conversation as read
        await this.messagesService.markConversationAsRead(data.conversation_id, client.user.id);
        
        client.emit('conversation:joined', { conversation_id: data.conversation_id });
      }

    } catch (error) {
      this.logger.error('Error joining conversation:', error);
      client.emit('error', { message: 'Failed to join conversation' });
    }
  }

  @SubscribeMessage('conversation:leave')
  async handleLeaveConversation(
    @MessageBody() data: { conversation_id: string },
    @ConnectedSocket() client: AuthenticatedSocket
  ) {
    try {
      if (!client.user) {
        return;
      }

      client.leave(`conversation:${data.conversation_id}`);
      client.emit('conversation:left', { conversation_id: data.conversation_id });

    } catch (error) {
      this.logger.error('Error leaving conversation:', error);
    }
  }

  @SubscribeMessage('presence:update')
  async handlePresenceUpdate(
    @MessageBody() data: PresenceEventDto,
    @ConnectedSocket() client: AuthenticatedSocket
  ) {
    try {
      if (!client.user) {
        return;
      }

      // Update user's presence status
      this.notifyPresenceChange(client.user.id, data.status);

    } catch (error) {
      this.logger.error('Error handling presence update:', error);
    }
  }

  @SubscribeMessage('conversation:archive')
  async handleArchiveConversation(
    @MessageBody() data: { conversation_id: string },
    @ConnectedSocket() client: AuthenticatedSocket
  ) {
    try {
      if (!client.user) {
        return;
      }

      await this.messagesService.archiveConversation(data.conversation_id, client.user.id);
      
      client.emit('conversation:archived', { conversation_id: data.conversation_id });

    } catch (error) {
      this.logger.error('Error archiving conversation:', error);
      client.emit('error', { message: 'Failed to archive conversation' });
    }
  }

  @SubscribeMessage('conversation:block')
  async handleBlockConversation(
    @MessageBody() data: { conversation_id: string; reason?: string },
    @ConnectedSocket() client: AuthenticatedSocket
  ) {
    try {
      if (!client.user) {
        return;
      }

      await this.messagesService.blockConversation(data.conversation_id, client.user.id, data.reason);
      
      client.emit('conversation:blocked', { conversation_id: data.conversation_id });

    } catch (error) {
      this.logger.error('Error blocking conversation:', error);
      client.emit('error', { message: 'Failed to block conversation' });
    }
  }

  @SubscribeMessage('conversation:unblock')
  async handleUnblockConversation(
    @MessageBody() data: { conversation_id: string },
    @ConnectedSocket() client: AuthenticatedSocket
  ) {
    try {
      if (!client.user) {
        return;
      }

      await this.messagesService.unblockConversation(data.conversation_id, client.user.id);
      
      client.emit('conversation:unblocked', { conversation_id: data.conversation_id });

    } catch (error) {
      this.logger.error('Error unblocking conversation:', error);
      client.emit('error', { message: 'Failed to unblock conversation' });
    }
  }

  // Helper methods
  private extractTokenFromSocket(client: Socket): string | null {
    const authHeader = client.handshake.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      return authHeader.substring(7);
    }
    
    const token = client.handshake.auth?.token;
    if (token) {
      return token;
    }

    return null;
  }

  private async joinUserConversations(client: AuthenticatedSocket) {
    try {
      const conversations = await this.messagesService.getConversations({}, client.user.id);
      
      for (const conversation of conversations) {
        client.join(`conversation:${conversation.id}`);
        
        if (!this.userConversations.has(client.user.id)) {
          this.userConversations.set(client.user.id, new Set());
        }
        this.userConversations.get(client.user.id).add(conversation.id);
      }
    } catch (error) {
      this.logger.error('Error joining user conversations:', error);
    }
  }

  private broadcastToConversation(
    conversationId: string, 
    event: string, 
    data: any, 
    excludeUserId?: string
  ) {
    const room = `conversation:${conversationId}`;
    
    if (excludeUserId) {
      this.server.to(room).except(`user:${excludeUserId}`).emit(event, data);
    } else {
      this.server.to(room).emit(event, data);
    }
  }

  private notifyPresenceChange(userId: string, status: 'online' | 'offline' | 'away' | 'busy') {
    const user = this.connectedUsers.get(userId);
    if (!user) return;

    // Notify all conversations this user is part of
    const conversations = this.userConversations.get(userId) || new Set();
    
    for (const conversationId of conversations) {
      this.broadcastToConversation(conversationId, 'presence:changed', {
        user_id: userId,
        username: user.user.username,
        status,
        timestamp: new Date()
      }, userId);
    }
  }

  private cleanupInactiveConnections() {
    const now = new Date();
    const timeout = 5 * 60 * 1000; // 5 minutes

    for (const [userId, client] of this.connectedUsers) {
      if (client.lastActivity && (now.getTime() - client.lastActivity.getTime()) > timeout) {
        this.logger.log(`Cleaning up inactive connection for user ${userId}`);
        client.disconnect();
        this.connectedUsers.delete(userId);
      }
    }
  }

  private cleanupTypingStatus() {
    const now = new Date();
    const timeout = 30 * 1000; // 30 seconds

    for (const [userId, typingData] of this.typingUsers) {
      if ((now.getTime() - typingData.timestamp.getTime()) > timeout) {
        this.typingUsers.delete(userId);
        
        const client = this.connectedUsers.get(userId);
        if (client) {
          client.isTyping = false;
          client.typingInConversation = undefined;
        }
      }
    }
  }

  // Public methods for external services to emit events
  public emitMessageToConversation(conversationId: string, event: string, data: any) {
    this.broadcastToConversation(conversationId, event, data);
  }

  public emitToUser(userId: string, event: string, data: any) {
    const client = this.connectedUsers.get(userId);
    if (client) {
      client.emit(event, data);
    }
  }

  public isUserOnline(userId: string): boolean {
    return this.connectedUsers.has(userId);
  }

  public getOnlineUsers(): string[] {
    return Array.from(this.connectedUsers.keys());
  }

  public getConversationParticipants(conversationId: string): string[] {
    const participants: string[] = [];
    
    for (const [userId, conversations] of this.userConversations) {
      if (conversations.has(conversationId)) {
        participants.push(userId);
      }
    }
    
    return participants;
  }
}
