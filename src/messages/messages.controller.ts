import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
  HttpCode,
  HttpStatus,
  ParseUUIDPipe,
  ValidationPipe,
  UsePipes,
  UseInterceptors,
  ClassSerializerInterceptor
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { MessagesService } from './messages.service';
import {
  CreateMessageDto,
  UpdateMessageDto,
  MessageSearchDto,
  MessageResponseDto,
  MessageAnalyticsDto,
  CreateConversationDto,
  UpdateConversationDto,
  ConversationSearchDto,
  ConversationResponseDto,
  MessageEventDto,
  TypingEventDto,
  PresenceEventDto
} from './dto/message.dto';

@Controller('messages')
@UseGuards(JwtAuthGuard)
@UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
@UseInterceptors(ClassSerializerInterceptor)
export class MessagesController {
  constructor(private readonly messagesService: MessagesService) {}

  // Message Management
  @Post()
  @HttpCode(HttpStatus.CREATED)
  async createMessage(
    @Body() createMessageDto: CreateMessageDto,
    @Request() req: any
  ): Promise<MessageResponseDto> {
    return this.messagesService.createMessage(createMessageDto, req.user.id);
  }

  @Get('search')
  async getMessages(
    @Query() searchDto: MessageSearchDto,
    @Request() req: any
  ): Promise<MessageResponseDto[]> {
    return this.messagesService.getMessages(searchDto, req.user.id);
  }

  @Get(':id')
  async getMessageById(
    @Param('id', ParseUUIDPipe) messageId: string,
    @Request() req: any
  ): Promise<MessageResponseDto> {
    return this.messagesService.getMessageById(messageId, req.user.id);
  }

  @Put(':id')
  async updateMessage(
    @Param('id', ParseUUIDPipe) messageId: string,
    @Body() updateMessageDto: UpdateMessageDto,
    @Request() req: any
  ): Promise<MessageResponseDto> {
    return this.messagesService.updateMessage(messageId, updateMessageDto, req.user.id);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async deleteMessage(
    @Param('id', ParseUUIDPipe) messageId: string,
    @Request() req: any,
    @Query('reason') reason?: string
  ): Promise<void> {
    return this.messagesService.deleteMessage(messageId, req.user.id, reason);
  }

  // Message Reactions
  @Post(':id/reactions')
  @HttpCode(HttpStatus.NO_CONTENT)
  async addReaction(
    @Param('id', ParseUUIDPipe) messageId: string,
    @Body('emoji') emoji: string,
    @Request() req: any
  ): Promise<void> {
    return this.messagesService.addReaction(messageId, emoji, req.user.id);
  }

  // Read Receipts
  @Post(':id/read')
  @HttpCode(HttpStatus.NO_CONTENT)
  async markAsRead(
    @Param('id', ParseUUIDPipe) messageId: string,
    @Request() req: any
  ): Promise<void> {
    return this.messagesService.markAsRead(messageId, req.user.id);
  }

  // Conversation Management
  @Post('conversations')
  @HttpCode(HttpStatus.CREATED)
  async createConversation(
    @Body() createConversationDto: CreateConversationDto,
    @Request() req: any
  ): Promise<ConversationResponseDto> {
    return this.messagesService.createConversation(createConversationDto, req.user.id);
  }

  @Get('conversations')
  async getConversations(
    @Query() searchDto: ConversationSearchDto,
    @Request() req: any
  ): Promise<ConversationResponseDto[]> {
    return this.messagesService.getConversations(searchDto, req.user.id);
  }

  @Get('conversations/:id')
  async getConversationById(
    @Param('id', ParseUUIDPipe) conversationId: string,
    @Request() req: any
  ): Promise<ConversationResponseDto> {
    return this.messagesService.getConversationById(conversationId, req.user.id);
  }

  @Put('conversations/:id')
  async updateConversation(
    @Param('id', ParseUUIDPipe) conversationId: string,
    @Body() updateConversationDto: UpdateConversationDto,
    @Request() req: any
  ): Promise<ConversationResponseDto> {
    return this.messagesService.updateConversation(conversationId, updateConversationDto, req.user.id);
  }

  @Post('conversations/:id/archive')
  @HttpCode(HttpStatus.NO_CONTENT)
  async archiveConversation(
    @Param('id', ParseUUIDPipe) conversationId: string,
    @Request() req: any
  ): Promise<void> {
    return this.messagesService.archiveConversation(conversationId, req.user.id);
  }

  @Post('conversations/:id/block')
  @HttpCode(HttpStatus.NO_CONTENT)
  async blockConversation(
    @Param('id', ParseUUIDPipe) conversationId: string,
    @Request() req: any,
    @Body('reason') reason?: string
  ): Promise<void> {
    return this.messagesService.blockConversation(conversationId, req.user.id, reason);
  }

  @Post('conversations/:id/read')
  @HttpCode(HttpStatus.NO_CONTENT)
  async markConversationAsRead(
    @Param('id', ParseUUIDPipe) conversationId: string,
    @Request() req: any
  ): Promise<void> {
    return this.messagesService.markConversationAsRead(conversationId, req.user.id);
  }

  // Analytics
  @Get('analytics/overview')
  async getMessageAnalytics(
    @Request() req: any,
    @Query('start_date') startDate?: string,
    @Query('end_date') endDate?: string
  ): Promise<MessageAnalyticsDto> {
    const start = startDate ? new Date(startDate) : undefined;
    const end = endDate ? new Date(endDate) : undefined;
    return this.messagesService.getMessageAnalytics(req.user.id, start, end);
  }

  // Utility endpoints
  @Get('conversations/:id/messages')
  async getConversationMessages(
    @Param('id', ParseUUIDPipe) conversationId: string,
    @Request() req: any,
    @Query() searchDto: MessageSearchDto
  ): Promise<MessageResponseDto[]> {
    const conversationSearchDto = { ...searchDto, conversation_id: conversationId };
    return this.messagesService.getMessages(conversationSearchDto, req.user.id);
  }

  @Get('conversations/:id/latest')
  async getLatestMessages(
    @Param('id', ParseUUIDPipe) conversationId: string,
    @Request() req: any,
    @Query('limit') limit: number = 20
  ): Promise<MessageResponseDto[]> {
    const searchDto: MessageSearchDto = {
      conversation_id: conversationId,
      limit: Math.min(limit, 100),
      sort_by: 'created_at',
      sort_order: 'DESC'
    };
    return this.messagesService.getMessages(searchDto, req.user.id);
  }

  @Get('conversations/:id/unread')
  async getUnreadMessages(
    @Param('id', ParseUUIDPipe) conversationId: string,
    @Request() req: any
  ): Promise<MessageResponseDto[]> {
    const searchDto: MessageSearchDto = {
      conversation_id: conversationId,
      status: 'sent' as any, // Messages that are sent but not read by current user
      sort_by: 'created_at',
      sort_order: 'ASC'
    };
    return this.messagesService.getMessages(searchDto, req.user.id);
  }

  @Get('conversations/:id/offers')
  async getOfferMessages(
    @Param('id', ParseUUIDPipe) conversationId: string,
    @Request() req: any
  ): Promise<MessageResponseDto[]> {
    const searchDto: MessageSearchDto = {
      conversation_id: conversationId,
      is_offer_message: true,
      sort_by: 'created_at',
      sort_order: 'DESC'
    };
    return this.messagesService.getMessages(searchDto, req.user.id);
  }

  @Get('conversations/:id/media')
  async getMediaMessages(
    @Param('id', ParseUUIDPipe) conversationId: string,
    @Request() req: any
  ): Promise<MessageResponseDto[]> {
    const searchDto: MessageSearchDto = {
      conversation_id: conversationId,
      is_media_message: true,
      sort_by: 'created_at',
      sort_order: 'DESC'
    };
    return this.messagesService.getMessages(searchDto, req.user.id);
  }

  // Search endpoints
  @Get('search/global')
  async globalMessageSearch(
    @Query('q') query: string,
    @Query('limit') limit: number = 20,
    @Request() req: any
  ): Promise<MessageResponseDto[]> {
    const searchDto: MessageSearchDto = {
      search: query,
      limit: Math.min(limit, 100),
      sort_by: 'created_at',
      sort_order: 'DESC'
    };
    return this.messagesService.getMessages(searchDto, req.user.id);
  }

  @Get('search/offers')
  async searchOfferMessages(
    @Request() req: any,
    @Query('q') query?: string,
    @Query('limit') limit: number = 20
  ): Promise<MessageResponseDto[]> {
    const searchDto: MessageSearchDto = {
      search: query,
      is_offer_message: true,
      limit: Math.min(limit, 100),
      sort_by: 'created_at',
      sort_order: 'DESC'
    };
    return this.messagesService.getMessages(searchDto, req.user.id);
  }

  @Get('search/media')
  async searchMediaMessages(
    @Request() req: any,
    @Query('q') query?: string,
    @Query('limit') limit: number = 20
  ): Promise<MessageResponseDto[]> {
    const searchDto: MessageSearchDto = {
      search: query,
      is_media_message: true,
      limit: Math.min(limit, 100),
      sort_by: 'created_at',
      sort_order: 'DESC'
    };
    return this.messagesService.getMessages(searchDto, req.user.id);
  }

  // Conversation filters
  @Get('conversations/filter/active')
  async getActiveConversations(
    @Request() req: any
  ): Promise<ConversationResponseDto[]> {
    const searchDto: ConversationSearchDto = {
      status: 'active' as any,
      sort_by: 'last_message_at',
      sort_order: 'DESC'
    };
    return this.messagesService.getConversations(searchDto, req.user.id);
  }

  @Get('conversations/filter/unread')
  async getUnreadConversations(
    @Request() req: any
  ): Promise<ConversationResponseDto[]> {
    const searchDto: ConversationSearchDto = {
      has_unread_messages: true,
      sort_by: 'last_message_at',
      sort_order: 'DESC'
    };
    return this.messagesService.getConversations(searchDto, req.user.id);
  }

  @Get('conversations/filter/archived')
  async getArchivedConversations(
    @Request() req: any
  ): Promise<ConversationResponseDto[]> {
    const searchDto: ConversationSearchDto = {
      is_archived: true,
      sort_by: 'last_message_at',
      sort_order: 'DESC'
    };
    return this.messagesService.getConversations(searchDto, req.user.id);
  }

  @Get('conversations/filter/blocked')
  async getBlockedConversations(
    @Request() req: any
  ): Promise<ConversationResponseDto[]> {
    const searchDto: ConversationSearchDto = {
      is_blocked: true,
      sort_by: 'blocked_at',
      sort_order: 'DESC'
    };
    return this.messagesService.getConversations(searchDto, req.user.id);
  }

  @Get('conversations/filter/listing/:listingId')
  async getListingConversations(
    @Param('listingId', ParseUUIDPipe) listingId: string,
    @Request() req: any
  ): Promise<ConversationResponseDto[]> {
    const searchDto: ConversationSearchDto = {
      listing_id: listingId,
      sort_by: 'last_message_at',
      sort_order: 'DESC'
    };
    return this.messagesService.getConversations(searchDto, req.user.id);
  }

  @Get('conversations/filter/order/:orderId')
  async getOrderConversations(
    @Param('orderId', ParseUUIDPipe) orderId: string,
    @Request() req: any
  ): Promise<ConversationResponseDto[]> {
    const searchDto: ConversationSearchDto = {
      order_id: orderId,
      sort_by: 'last_message_at',
      sort_order: 'DESC'
    };
    return this.messagesService.getConversations(searchDto, req.user.id);
  }

  // Statistics endpoints
  @Get('stats/summary')
  async getMessageStatsSummary(
    @Request() req: any
  ): Promise<{
    total_messages: number;
    total_conversations: number;
    unread_messages: number;
    active_conversations: number;
    archived_conversations: number;
    blocked_conversations: number;
  }> {
    const analytics = await this.messagesService.getMessageAnalytics(req.user.id);
    const conversations = await this.messagesService.getConversations({}, req.user.id);
    
    return {
      total_messages: analytics.total_messages,
      total_conversations: conversations.length,
      unread_messages: conversations.reduce((sum, c) => sum + c.totalUnreadCount, 0),
      active_conversations: conversations.filter(c => c.isActive).length,
      archived_conversations: conversations.filter(c => c.isArchived).length,
      blocked_conversations: conversations.filter(c => c.isBlocked).length
    };
  }

  @Get('stats/conversations')
  async getConversationStats(
    @Request() req: any
  ): Promise<{
    by_type: { type: string; count: number }[];
    by_status: { status: string; count: number }[];
    total_participants: number;
    average_messages_per_conversation: number;
    most_active_conversation: string | null;
  }> {
    const conversations = await this.messagesService.getConversations({}, req.user.id);
    
    const byType = conversations.reduce((acc, c) => {
      const type = c.type;
      acc[type] = (acc[type] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const byStatus = conversations.reduce((acc, c) => {
      const status = c.status;
      acc[status] = (acc[status] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const totalMessages = conversations.reduce((sum, c) => sum + c.message_count, 0);
    const mostActive = conversations.reduce((max, c) => 
      c.message_count > (max?.message_count || 0) ? c : max, null as any);

    return {
      by_type: Object.entries(byType).map(([type, count]) => ({ type, count })),
      by_status: Object.entries(byStatus).map(([status, count]) => ({ status, count })),
      total_participants: new Set(conversations.flatMap(c => [c.participant_1_id, c.participant_2_id])).size,
      average_messages_per_conversation: conversations.length > 0 ? totalMessages / conversations.length : 0,
      most_active_conversation: mostActive?.id || null
    };
  }
}
