import { Injectable, NotFoundException, BadRequestException, ForbiddenException, InternalServerErrorException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In, Between, Like, IsNull, Not, MoreThan, LessThan } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { Message, MessageType, MessageStatus, MessagePriority } from '../database/entities/message.entity';
import { Conversation, ConversationType, ConversationStatus } from '../database/entities/conversation.entity';
import { User } from '../database/entities/user.entity';
import { Listing } from '../database/entities/listing.entity';
import { Order } from '../database/entities/order.entity';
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
  PresenceEventDto,
  MessageContentDataDto
} from './dto/message.dto';

@Injectable()
export class MessagesService {
  constructor(
    @InjectRepository(Message)
    private readonly messageRepository: Repository<Message>,
    @InjectRepository(Conversation)
    private readonly conversationRepository: Repository<Conversation>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Listing)
    private readonly listingRepository: Repository<Listing>,
    @InjectRepository(Order)
    private readonly orderRepository: Repository<Order>,
    private readonly configService: ConfigService,
  ) {}

  // Message Management
  async createMessage(createMessageDto: CreateMessageDto, senderId: string): Promise<MessageResponseDto> {
    // Validate conversation exists and user is participant
    const conversation = await this.conversationRepository.findOne({
      where: { id: createMessageDto.conversation_id },
      relations: ['participant_1', 'participant_2']
    });

    if (!conversation) {
      throw new NotFoundException('Conversation not found');
    }

    if (!this.isParticipant(conversation, senderId)) {
      throw new ForbiddenException('You are not a participant in this conversation');
    }

    // Validate conversation is active
    if (!conversation.isActive) {
      throw new BadRequestException('Cannot send messages to inactive conversation');
    }

    // Validate reply message if specified
    if (createMessageDto.reply_to_message_id) {
      const replyMessage = await this.messageRepository.findOne({
        where: { id: createMessageDto.reply_to_message_id, conversation_id: createMessageDto.conversation_id }
      });
      if (!replyMessage) {
        throw new NotFoundException('Reply message not found');
      }
    }

    // Create message
    const messageData = {
      conversation_id: createMessageDto.conversation_id,
      sender_id: senderId,
      type: createMessageDto.type,
      content: createMessageDto.content,
      content_data: createMessageDto.content_data ? this.simplifyContentData(createMessageDto.content_data) : undefined,
      priority: createMessageDto.priority || MessagePriority.NORMAL,
      reply_to_message_id: createMessageDto.reply_to_message_id,
      reply_preview: createMessageDto.reply_preview,
      thread_id: createMessageDto.thread_id,
      is_self_destructing: createMessageDto.is_self_destructing || false,
      self_destruct_at: createMessageDto.self_destruct_at,
      metadata: createMessageDto.metadata || {},
      status: MessageStatus.SENDING,
      is_system_message: false,
      is_bot_message: false,
      retry_count: 0,
    };

    const message = this.messageRepository.create(messageData);
    const savedMessage = await this.messageRepository.save(message);

    // Update conversation statistics
    await this.updateConversationStats(conversation.id);

    // Mark as sent
    await this.messageRepository.update(savedMessage.id, { status: MessageStatus.SENT });

    // Update last message in conversation
    await this.updateConversationLastMessage(conversation.id, savedMessage.id);

    return this.mapToMessageResponseDto(savedMessage);
  }

  async getMessageById(messageId: string, userId: string): Promise<MessageResponseDto> {
    const message = await this.messageRepository.findOne({
      where: { id: messageId },
      relations: ['conversation', 'sender', 'reply_to_message']
    });

    if (!message) {
      throw new NotFoundException('Message not found');
    }

    // Check if user is participant in conversation
    if (!this.isParticipant(message.conversation, userId)) {
      throw new ForbiddenException('Access denied to this message');
    }

    return this.mapToMessageResponseDto(message);
  }

  async getMessages(searchDto: MessageSearchDto, userId: string): Promise<MessageResponseDto[]> {
    const queryBuilder = this.messageRepository
      .createQueryBuilder('message')
      .leftJoinAndSelect('message.conversation', 'conversation')
      .leftJoinAndSelect('message.sender', 'sender')
      .leftJoinAndSelect('message.reply_to_message', 'reply_to_message')
      .where('message.is_deleted = false');

    // Filter by conversation and ensure user is participant
    if (searchDto.conversation_id) {
      queryBuilder.andWhere('message.conversation_id = :conversationId', { conversationId: searchDto.conversation_id });
      
      // Verify user is participant
      const conversation = await this.conversationRepository.findOne({
        where: { id: searchDto.conversation_id }
      });
      if (!conversation || !this.isParticipant(conversation, userId)) {
        throw new ForbiddenException('Access denied to this conversation');
      }
    } else {
      // Filter conversations where user is participant
      queryBuilder.andWhere(
        '(conversation.participant_1_id = :userId OR conversation.participant_2_id = :userId)',
        { userId }
      );
    }

    this.applyMessageSearchFilters(queryBuilder, searchDto);

    const messages = await queryBuilder
      .orderBy(`message.${searchDto.sort_by || 'created_at'}`, searchDto.sort_order || 'DESC')
      .limit(searchDto.limit || 50)
      .offset(searchDto.offset || 0)
      .getMany();

    return messages.map(message => this.mapToMessageResponseDto(message));
  }

  async updateMessage(messageId: string, updateMessageDto: UpdateMessageDto, userId: string): Promise<MessageResponseDto> {
    const message = await this.messageRepository.findOne({
      where: { id: messageId },
      relations: ['conversation']
    });

    if (!message) {
      throw new NotFoundException('Message not found');
    }

    // Check if user is sender
    if (message.sender_id !== userId) {
      throw new ForbiddenException('You can only edit your own messages');
    }

    // Check if message can be edited (not too old, not deleted, etc.)
    const editWindow = this.configService.get<number>('MESSAGE_EDIT_WINDOW_MINUTES', 15);
    const canEdit = message.created_at && 
      (Date.now() - message.created_at.getTime()) < (editWindow * 60 * 1000) &&
      !message.is_deleted;

    if (!canEdit) {
      throw new BadRequestException('Message cannot be edited');
    }

    // Update message
    const updateData: Partial<Message> = {
      content: updateMessageDto.content,
      content_data: updateMessageDto.content_data ? this.simplifyContentData(updateMessageDto.content_data) : undefined,
      edit_reason: updateMessageDto.edit_reason,
      metadata: updateMessageDto.metadata,
      is_edited: true,
      edited_at: new Date(),
    };

    // Add to edit history
    if (message.edit_history) {
      updateData.edit_history = [
        ...message.edit_history,
        {
          original_content: message.content || '',
          edited_content: updateMessageDto.content || '',
          edited_at: new Date(),
          edited_by: userId
        }
      ];
    } else {
      updateData.edit_history = [{
        original_content: message.content || '',
        edited_content: updateMessageDto.content || '',
        edited_at: new Date(),
        edited_by: userId
      }];
    }

    await this.messageRepository.update(messageId, updateData);

    const updatedMessage = await this.messageRepository.findOne({ where: { id: messageId } });
    return this.mapToMessageResponseDto(updatedMessage);
  }

  async deleteMessage(messageId: string, userId: string, reason?: string): Promise<void> {
    const message = await this.messageRepository.findOne({
      where: { id: messageId },
      relations: ['conversation']
    });

    if (!message) {
      throw new NotFoundException('Message not found');
    }

    // Check if user is sender or has admin rights
    if (message.sender_id !== userId) {
      // TODO: Check admin rights
      throw new ForbiddenException('You can only delete your own messages');
    }

    await this.messageRepository.update(messageId, {
      is_deleted: true,
      deleted_at: new Date(),
      deleted_by: userId,
      delete_reason: reason,
      status: MessageStatus.DELETED
    });

    // Update conversation stats
    await this.updateConversationStats(message.conversation_id);
  }

  // Conversation Management
  async createConversation(createConversationDto: CreateConversationDto, userId: string): Promise<ConversationResponseDto> {
    // Validate participants
    const participant2 = await this.userRepository.findOne({ where: { id: createConversationDto.participant_2_id } });
    if (!participant2) {
      throw new NotFoundException('Participant not found');
    }

    if (createConversationDto.participant_2_id === userId) {
      throw new BadRequestException('Cannot create conversation with yourself');
    }

    // Check if conversation already exists
    const existingConversation = await this.conversationRepository.findOne({
      where: [
        { participant_1_id: userId, participant_2_id: createConversationDto.participant_2_id },
        { participant_1_id: createConversationDto.participant_2_id, participant_2_id: userId }
      ]
    });

    if (existingConversation && existingConversation.isActive) {
      return this.mapToConversationResponseDto(existingConversation);
    }

    // Validate related entities
    if (createConversationDto.listing_id) {
      const listing = await this.listingRepository.findOne({ where: { id: createConversationDto.listing_id } });
      if (!listing) {
        throw new NotFoundException('Listing not found');
      }
    }

    if (createConversationDto.order_id) {
      const order = await this.orderRepository.findOne({ where: { id: createConversationDto.order_id } });
      if (!order) {
        throw new NotFoundException('Order not found');
      }
    }

    // Create conversation
    const conversation = this.conversationRepository.create({
      type: createConversationDto.type,
      title: createConversationDto.title,
      description: createConversationDto.description,
      participant_1_id: userId,
      participant_2_id: createConversationDto.participant_2_id,
      listing_id: createConversationDto.listing_id,
      order_id: createConversationDto.order_id,
      settings: createConversationDto.settings || {
        notifications_enabled: true,
        allow_file_sharing: true,
        allow_voice_messages: true,
        allow_video_calls: false,
        moderation_enabled: false
      },
      metadata: createConversationDto.metadata || {},
      status: ConversationStatus.ACTIVE,
      message_count: 0,
      unread_count_participant_1: 0,
      unread_count_participant_2: 0,
      is_deleted: false,
    });

    const savedConversation = await this.conversationRepository.save(conversation);
    return this.mapToConversationResponseDto(savedConversation);
  }

  async getConversationById(conversationId: string, userId: string): Promise<ConversationResponseDto> {
    const conversation = await this.conversationRepository.findOne({
      where: { id: conversationId },
      relations: ['participant_1', 'participant_2', 'listing', 'order', 'last_message']
    });

    if (!conversation) {
      throw new NotFoundException('Conversation not found');
    }

    if (!this.isParticipant(conversation, userId)) {
      throw new ForbiddenException('Access denied to this conversation');
    }

    return this.mapToConversationResponseDto(conversation);
  }

  async getConversations(searchDto: ConversationSearchDto, userId: string): Promise<ConversationResponseDto[]> {
    const queryBuilder = this.conversationRepository
      .createQueryBuilder('conversation')
      .leftJoinAndSelect('conversation.participant_1', 'participant_1')
      .leftJoinAndSelect('conversation.participant_2', 'participant_2')
      .leftJoinAndSelect('conversation.listing', 'listing')
      .leftJoinAndSelect('conversation.order', 'order')
      .leftJoinAndSelect('conversation.last_message', 'last_message')
      .where('conversation.is_deleted = false')
      .andWhere('(conversation.participant_1_id = :userId OR conversation.participant_2_id = :userId)', { userId });

    this.applyConversationSearchFilters(queryBuilder, searchDto);

    const conversations = await queryBuilder
      .orderBy(`conversation.${searchDto.sort_by || 'last_message_at'}`, searchDto.sort_order || 'DESC')
      .limit(searchDto.limit || 20)
      .offset(searchDto.offset || 0)
      .getMany();

    return conversations.map(conversation => this.mapToConversationResponseDto(conversation));
  }

  async updateConversation(conversationId: string, updateConversationDto: UpdateConversationDto, userId: string): Promise<ConversationResponseDto> {
    const conversation = await this.conversationRepository.findOne({
      where: { id: conversationId }
    });

    if (!conversation) {
      throw new NotFoundException('Conversation not found');
    }

    if (!this.isParticipant(conversation, userId)) {
      throw new ForbiddenException('Access denied to this conversation');
    }

    await this.conversationRepository.update(conversationId, updateConversationDto);

    const updatedConversation = await this.conversationRepository.findOne({
      where: { id: conversationId },
      relations: ['participant_1', 'participant_2', 'listing', 'order', 'last_message']
    });

    return this.mapToConversationResponseDto(updatedConversation);
  }

  async archiveConversation(conversationId: string, userId: string): Promise<void> {
    const conversation = await this.conversationRepository.findOne({
      where: { id: conversationId }
    });

    if (!conversation) {
      throw new NotFoundException('Conversation not found');
    }

    if (!this.isParticipant(conversation, userId)) {
      throw new ForbiddenException('Access denied to this conversation');
    }

    await this.conversationRepository.update(conversationId, {
      status: ConversationStatus.ARCHIVED
    });
  }

  async blockConversation(conversationId: string, userId: string, reason?: string): Promise<void> {
    const conversation = await this.conversationRepository.findOne({
      where: { id: conversationId }
    });

    if (!conversation) {
      throw new NotFoundException('Conversation not found');
    }

    if (!this.isParticipant(conversation, userId)) {
      throw new ForbiddenException('Access denied to this conversation');
    }

    await this.conversationRepository.update(conversationId, {
      is_blocked: true,
      blocked_by: userId,
      blocked_at: new Date(),
      block_reason: reason,
      status: ConversationStatus.BLOCKED
    });
  }

  async unblockConversation(conversationId: string, userId: string): Promise<void> {
    const conversation = await this.conversationRepository.findOne({
      where: { id: conversationId }
    });

    if (!conversation) {
      throw new NotFoundException('Conversation not found');
    }

    if (!this.isParticipant(conversation, userId)) {
      throw new ForbiddenException('Access denied to this conversation');
    }

    await this.conversationRepository.update(conversationId, {
      is_blocked: false,
      status: ConversationStatus.ACTIVE
    });
  }

  // Message Reactions
  async addReaction(messageId: string, emoji: string, userId: string): Promise<void> {
    const message = await this.messageRepository.findOne({
      where: { id: messageId },
      relations: ['conversation']
    });

    if (!message) {
      throw new NotFoundException('Message not found');
    }

    if (!this.isParticipant(message.conversation, userId)) {
      throw new ForbiddenException('Access denied to this message');
    }

    const reactions = message.reactions || [];
    const existingReaction = reactions.find(r => r.user_id === userId && r.emoji === emoji);

    if (existingReaction) {
      // Remove existing reaction
      const updatedReactions = reactions.filter(r => !(r.user_id === userId && r.emoji === emoji));
      await this.messageRepository.update(messageId, {
        reactions: updatedReactions,
        reaction_count: updatedReactions.length
      });
    } else {
      // Add new reaction
      const newReaction = {
        emoji,
        user_id: userId,
        created_at: new Date()
      };
      const updatedReactions = [...reactions, newReaction];
      await this.messageRepository.update(messageId, {
        reactions: updatedReactions,
        reaction_count: updatedReactions.length
      });
    }
  }

  // Read Receipts
  async markAsRead(messageId: string, userId: string): Promise<void> {
    const message = await this.messageRepository.findOne({
      where: { id: messageId },
      relations: ['conversation']
    });

    if (!message) {
      throw new NotFoundException('Message not found');
    }

    if (!this.isParticipant(message.conversation, userId)) {
      throw new ForbiddenException('Access denied to this message');
    }

    const readReceipts = message.read_receipts || [];
    const existingReceipt = readReceipts.find(r => r.user_id === userId);

    if (existingReceipt) {
      // Update existing receipt
      const updatedReceipts = readReceipts.map(r => 
        r.user_id === userId ? { ...r, read_at: new Date() } : r
      );
      await this.messageRepository.update(messageId, {
        read_receipts: updatedReceipts,
        read_at: new Date(),
        read_count: updatedReceipts.length,
        status: MessageStatus.READ
      });
    } else {
      // Add new receipt
      const newReceipt = {
        user_id: userId,
        read_at: new Date(),
        delivered_at: message.delivered_at
      };
      const updatedReceipts = [...readReceipts, newReceipt];
      await this.messageRepository.update(messageId, {
        read_receipts: updatedReceipts,
        read_at: new Date(),
        read_count: updatedReceipts.length,
        status: MessageStatus.READ
      });
    }

    // Update conversation read status
    await this.updateConversationReadStatus(message.conversation_id, userId);
  }

  async markConversationAsRead(conversationId: string, userId: string): Promise<void> {
    const conversation = await this.conversationRepository.findOne({
      where: { id: conversationId }
    });

    if (!conversation) {
      throw new NotFoundException('Conversation not found');
    }

    if (!this.isParticipant(conversation, userId)) {
      throw new ForbiddenException('Access denied to this conversation');
    }

    await this.updateConversationReadStatus(conversationId, userId);
  }

  // Analytics
  async getMessageAnalytics(userId: string, startDate?: Date, endDate?: Date): Promise<MessageAnalyticsDto> {
    const queryBuilder = this.messageRepository
      .createQueryBuilder('message')
      .leftJoin('message.conversation', 'conversation')
      .where('message.is_deleted = false')
      .andWhere('(conversation.participant_1_id = :userId OR conversation.participant_2_id = :userId)', { userId });

    if (startDate && endDate) {
      queryBuilder.andWhere('message.created_at BETWEEN :startDate AND :endDate', { startDate, endDate });
    }

    const messages = await queryBuilder.getMany();

    return this.calculateMessageAnalytics(messages);
  }

  // Private helper methods
  private simplifyContentData(contentData: any): any {
    // Convert complex DTO structure to simple object structure expected by entity
    const simplified: any = {};
    
    if (contentData.text) {
      simplified.text = typeof contentData.text === 'string' ? contentData.text : contentData.text.content;
    }
    if (contentData.html) {
      simplified.html = typeof contentData.html === 'string' ? contentData.html : contentData.html.content;
    }
    if (contentData.markdown) {
      simplified.markdown = typeof contentData.markdown === 'string' ? contentData.markdown : contentData.markdown.content;
    }
    if (contentData.file) {
      simplified.file_url = contentData.file.url;
      simplified.file_name = contentData.file.name;
      simplified.file_size = contentData.file.size;
      simplified.file_type = contentData.file.type;
      simplified.thumbnail_url = contentData.file.thumbnail_url;
    }
    if (contentData.offer) {
      simplified.offer_amount = contentData.offer.amount;
      simplified.offer_currency = contentData.offer.currency;
      simplified.offer_valid_until = contentData.offer.valid_until;
    }
    if (contentData.location) {
      simplified.latitude = contentData.location.latitude;
      simplified.longitude = contentData.location.longitude;
      simplified.address = contentData.location.address;
    }
    if (contentData.poll) {
      simplified.poll_question = contentData.poll.question;
      simplified.poll_options = contentData.poll.options;
      simplified.poll_allow_multiple = contentData.poll.allow_multiple;
      simplified.poll_expires_at = contentData.poll.expires_at;
    }
    if (contentData.contact) {
      simplified.contact_name = contentData.contact.name;
      simplified.contact_phone = contentData.contact.phone;
      simplified.contact_email = contentData.contact.email;
    }
    if (contentData.metadata) {
      simplified.metadata = contentData.metadata;
    }
    
    return simplified;
  }

  private convertToContentDataDto(contentData: any): any {
    // Convert simple object structure from entity to complex DTO structure
    const dto: any = {};
    
    if (contentData.text) {
      dto.text = { content: contentData.text };
    }
    if (contentData.html) {
      dto.html = { content: contentData.html };
    }
    if (contentData.markdown) {
      dto.markdown = { content: contentData.markdown };
    }
    if (contentData.file_url) {
      dto.file = {
        url: contentData.file_url,
        name: contentData.file_name,
        size: contentData.file_size,
        type: contentData.file_type,
        thumbnail_url: contentData.thumbnail_url
      };
    }
    if (contentData.offer_amount) {
      dto.offer = {
        amount: contentData.offer_amount,
        currency: contentData.offer_currency,
        valid_until: contentData.offer_valid_until
      };
    }
    if (contentData.latitude) {
      dto.location = {
        latitude: contentData.latitude,
        longitude: contentData.longitude,
        address: contentData.address
      };
    }
    if (contentData.poll_question) {
      dto.poll = {
        question: contentData.poll_question,
        options: contentData.poll_options,
        allow_multiple: contentData.poll_allow_multiple,
        expires_at: contentData.poll_expires_at
      };
    }
    if (contentData.contact_name) {
      dto.contact = {
        name: contentData.contact_name,
        phone: contentData.contact_phone,
        email: contentData.contact_email
      };
    }
    if (contentData.metadata) {
      dto.metadata = contentData.metadata;
    }
    
    return dto;
  }

  private isParticipant(conversation: Conversation, userId: string): boolean {
    return conversation.participant_1_id === userId || conversation.participant_2_id === userId;
  }

  private async updateConversationStats(conversationId: string): Promise<void> {
    const messageCount = await this.messageRepository.count({
      where: { conversation_id: conversationId, is_deleted: false }
    });

    await this.conversationRepository.update(conversationId, {
      message_count: messageCount
    });
  }

  private async updateConversationLastMessage(conversationId: string, messageId: string): Promise<void> {
    const message = await this.messageRepository.findOne({
      where: { id: messageId }
    });

    if (message) {
      await this.conversationRepository.update(conversationId, {
        last_message_id: messageId,
        last_message_at: message.created_at,
        last_message_preview: message.formattedContent
      });
    }
  }

  private async updateConversationReadStatus(conversationId: string, userId: string): Promise<void> {
    const conversation = await this.conversationRepository.findOne({
      where: { id: conversationId }
    });

    if (!conversation) return;

    const now = new Date();
    const updateData: Partial<Conversation> = {};

    if (conversation.participant_1_id === userId) {
      updateData.last_read_participant_1_at = now;
      updateData.unread_count_participant_1 = 0;
    } else if (conversation.participant_2_id === userId) {
      updateData.last_read_participant_2_at = now;
      updateData.unread_count_participant_2 = 0;
    }

    await this.conversationRepository.update(conversationId, updateData);
  }

  private applyMessageSearchFilters(queryBuilder: any, searchDto: MessageSearchDto): void {
    if (searchDto.type) {
      queryBuilder.andWhere('message.type = :type', { type: searchDto.type });
    }
    if (searchDto.status) {
      queryBuilder.andWhere('message.status = :status', { status: searchDto.status });
    }
    if (searchDto.priority) {
      queryBuilder.andWhere('message.priority = :priority', { priority: searchDto.priority });
    }
    if (searchDto.is_offer_message) {
      queryBuilder.andWhere('message.type IN (:...offerTypes)', { 
        offerTypes: [MessageType.OFFER, MessageType.COUNTER_OFFER, MessageType.ACCEPT_OFFER, MessageType.REJECT_OFFER] 
      });
    }
    if (searchDto.is_media_message) {
      queryBuilder.andWhere('message.type IN (:...mediaTypes)', { 
        mediaTypes: [MessageType.IMAGE, MessageType.FILE, MessageType.VOICE, MessageType.VIDEO] 
      });
    }
    if (searchDto.is_system_message) {
      queryBuilder.andWhere('message.is_system_message = :isSystem', { isSystem: true });
    }
    if (searchDto.has_reactions) {
      queryBuilder.andWhere('message.reaction_count > 0');
    }
    if (searchDto.is_edited) {
      queryBuilder.andWhere('message.is_edited = :isEdited', { isEdited: true });
    }
    if (searchDto.is_deleted) {
      queryBuilder.andWhere('message.is_deleted = :isDeleted', { isDeleted: true });
    }
    if (searchDto.start_date) {
      queryBuilder.andWhere('message.created_at >= :startDate', { startDate: searchDto.start_date });
    }
    if (searchDto.end_date) {
      queryBuilder.andWhere('message.created_at <= :endDate', { endDate: searchDto.end_date });
    }
    if (searchDto.search) {
      queryBuilder.andWhere(
        '(message.content ILIKE :search OR message.content_data::text ILIKE :search)',
        { search: `%${searchDto.search}%` }
      );
    }
  }

  private applyConversationSearchFilters(queryBuilder: any, searchDto: ConversationSearchDto): void {
    if (searchDto.type) {
      queryBuilder.andWhere('conversation.type = :type', { type: searchDto.type });
    }
    if (searchDto.status) {
      queryBuilder.andWhere('conversation.status = :status', { status: searchDto.status });
    }
    if (searchDto.listing_id) {
      queryBuilder.andWhere('conversation.listing_id = :listingId', { listingId: searchDto.listing_id });
    }
    if (searchDto.order_id) {
      queryBuilder.andWhere('conversation.order_id = :orderId', { orderId: searchDto.order_id });
    }
    if (searchDto.has_unread_messages) {
      queryBuilder.andWhere('(conversation.unread_count_participant_1 > 0 OR conversation.unread_count_participant_2 > 0)');
    }
    if (searchDto.is_archived) {
      queryBuilder.andWhere('conversation.status = :archived', { archived: ConversationStatus.ARCHIVED });
    }
    if (searchDto.is_blocked) {
      queryBuilder.andWhere('conversation.is_blocked = :isBlocked', { isBlocked: true });
    }
    if (searchDto.is_reported) {
      queryBuilder.andWhere('conversation.is_reported = :isReported', { isReported: true });
    }
    if (searchDto.start_date) {
      queryBuilder.andWhere('conversation.created_at >= :startDate', { startDate: searchDto.start_date });
    }
    if (searchDto.end_date) {
      queryBuilder.andWhere('conversation.created_at <= :endDate', { endDate: searchDto.end_date });
    }
    if (searchDto.search) {
      queryBuilder.andWhere(
        '(conversation.title ILIKE :search OR conversation.description ILIKE :search)',
        { search: `%${searchDto.search}%` }
      );
    }
  }

  private calculateMessageAnalytics(messages: Message[]): MessageAnalyticsDto {
    const totalMessages = messages.length;
    
    // Messages by type
    const messagesByType = this.groupBy(messages, 'type', 'count');
    
    // Messages by status
    const messagesByStatus = this.groupBy(messages, 'status', 'count');
    
    // Messages by priority
    const messagesByPriority = this.groupBy(messages, 'priority', 'count');
    
    // Daily trends
    const dailyTrends = this.calculateDailyTrends(messages);
    
    // Hourly trends
    const hourlyTrends = this.calculateHourlyTrends(messages);
    
    // Top emojis
    const topEmojis = this.calculateTopEmojis(messages);
    
    // Other metrics
    const averageLength = messages
      .filter(m => m.content)
      .reduce((sum, m) => sum + (m.content?.length || 0), 0) / messages.filter(m => m.content).length || 0;
    
    const mediaCount = messages.filter(m => m.isMediaMessage).length;
    const offerCount = messages.filter(m => m.isOfferMessage).length;
    const systemCount = messages.filter(m => m.isSystemMessage).length;
    const deletedCount = messages.filter(m => m.isDeleted).length;
    const editedCount = messages.filter(m => m.is_edited).length;
    
    const reactionCount = messages.reduce((sum, m) => sum + m.reaction_count, 0);
    const replyCount = messages.filter(m => m.hasReplies).length;
    const forwardCount = messages.filter(m => m.isForwarded).length;
    
    return {
      total_messages: totalMessages,
      messages_by_type: messagesByType,
      messages_by_status: messagesByStatus,
      messages_by_priority: messagesByPriority,
      daily_message_trends: dailyTrends,
      hourly_message_trends: hourlyTrends,
      top_emojis: topEmojis,
      average_message_length: Math.round(averageLength),
      media_message_percentage: totalMessages > 0 ? (mediaCount / totalMessages) * 100 : 0,
      offer_message_percentage: totalMessages > 0 ? (offerCount / totalMessages) * 100 : 0,
      system_message_percentage: totalMessages > 0 ? (systemCount / totalMessages) * 100 : 0,
      deleted_message_percentage: totalMessages > 0 ? (deletedCount / totalMessages) * 100 : 0,
      edited_message_percentage: totalMessages > 0 ? (editedCount / totalMessages) * 100 : 0,
      reaction_rate: totalMessages > 0 ? (reactionCount / totalMessages) * 100 : 0,
      reply_rate: totalMessages > 0 ? (replyCount / totalMessages) * 100 : 0,
      forward_rate: totalMessages > 0 ? (forwardCount / totalMessages) * 100 : 0,
      most_active_conversations: [], // TODO: Implement
      most_active_users: [] // TODO: Implement
    };
  }

  private groupBy(messages: Message[], field: string, countField: string): any[] {
    const groups = messages.reduce((acc, message) => {
      const key = message[field];
      if (!acc[key]) {
        acc[key] = { [field]: key, count: 0 };
      }
      acc[key].count++;
      return acc;
    }, {} as Record<string, any>);

    return Object.values(groups);
  }

  private calculateDailyTrends(messages: Message[]): { date: string; count: number }[] {
    const dailyData = messages.reduce((acc, message) => {
      const date = message.created_at.toISOString().split('T')[0];
      if (!acc[date]) {
        acc[date] = { date, count: 0 };
      }
      acc[date].count++;
      return acc;
    }, {} as Record<string, { date: string; count: number }>);

    return Object.values(dailyData).sort((a, b) => a.date.localeCompare(b.date));
  }

  private calculateHourlyTrends(messages: Message[]): { hour: number; count: number }[] {
    const hourlyData = messages.reduce((acc, message) => {
      const hour = message.created_at.getHours();
      if (!acc[hour]) {
        acc[hour] = { hour, count: 0 };
      }
      acc[hour].count++;
      return acc;
    }, {} as Record<number, { hour: number; count: number }>);

    return Object.values(hourlyData).sort((a, b) => a.hour - b.hour);
  }

  private calculateTopEmojis(messages: Message[]): { emoji: string; count: number }[] {
    const emojiCount = new Map<string, number>();
    
    messages.forEach(message => {
      if (message.reactions) {
        message.reactions.forEach(reaction => {
          const count = emojiCount.get(reaction.emoji) || 0;
          emojiCount.set(reaction.emoji, count + 1);
        });
      }
    });

    return Array.from(emojiCount.entries())
      .map(([emoji, count]) => ({ emoji, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);
  }

  private mapToMessageResponseDto(message: Message): MessageResponseDto {
    return {
      id: message.id,
      conversation_id: message.conversation_id,
      sender_id: message.sender_id,
      type: message.type,
      status: message.status,
      priority: message.priority,
      content: message.content,
      content_data: message.content_data ? this.convertToContentDataDto(message.content_data) : undefined,
      reply_to_message_id: message.reply_to_message_id,
      reply_preview: message.reply_preview,
      thread_id: message.thread_id,
      thread_position: message.thread_position,
      read_receipts: message.read_receipts || [],
      delivered_at: message.delivered_at,
      read_at: message.read_at,
      read_count: message.read_count,
      delivery_count: message.delivery_count,
      reactions: message.reactions || [],
      reaction_count: message.reaction_count,
      forward_info: message.forward_info,
      forward_count: message.forward_count,
      edited_at: message.edited_at,
      edit_reason: message.edit_reason,
      edit_history: message.edit_history || [],
      is_edited: message.is_edited,
      is_deleted: message.is_deleted,
      deleted_at: message.deleted_at,
      deleted_by: message.deleted_by,
      delete_reason: message.delete_reason,
      is_flagged: message.is_flagged,
      flag_reason: message.flag_reason,
      flagged_at: message.flagged_at,
      flagged_by: message.flagged_by,
      is_moderated: message.is_moderated,
      moderated_at: message.moderated_at,
      moderated_by: message.moderated_by,
      moderation_notes: message.moderation_notes,
      is_encrypted: message.is_encrypted,
      is_self_destructing: message.is_self_destructing,
      self_destruct_at: message.self_destruct_at,
      metadata: message.metadata,
      is_system_message: message.is_system_message,
      is_bot_message: message.is_bot_message,
      retry_count: message.retry_count,
      failed_at: message.failed_at,
      failure_reason: message.failure_reason,
      created_at: message.created_at,
      updated_at: message.updated_at,
      // Virtual fields
      isTextMessage: message.isTextMessage,
      isMediaMessage: message.isMediaMessage,
      isOfferMessage: message.isOfferMessage,
      isSystemMessage: message.isSystemMessage,
      isNotificationMessage: message.isNotificationMessage,
      isDeleted: message.isDeleted,
      isDelivered: message.isDelivered,
      isRead: message.isRead,
      isFailed: message.isFailed,
      isSending: message.isSending,
      hasReactions: message.hasReactions,
      hasReplies: message.hasReplies,
      isForwarded: message.isForwarded,
      isHighPriority: message.isHighPriority,
      isUrgent: message.isUrgent,
      isEncrypted: message.isEncrypted,
      isSelfDestructing: message.isSelfDestructing,
      timeUntilDestruct: message.timeUntilDestruct,
      formattedContent: message.formattedContent,
      reactionSummary: message.reactionSummary
    };
  }

  private mapToConversationResponseDto(conversation: Conversation): ConversationResponseDto {
    return {
      id: conversation.id,
      type: conversation.type,
      status: conversation.status,
      title: conversation.title,
      description: conversation.description,
      participant_1_id: conversation.participant_1_id,
      participant_2_id: conversation.participant_2_id,
      listing_id: conversation.listing_id,
      order_id: conversation.order_id,
      message_count: conversation.message_count,
      unread_count_participant_1: conversation.unread_count_participant_1,
      unread_count_participant_2: conversation.unread_count_participant_2,
      last_message_id: conversation.last_message_id,
      last_message_at: conversation.last_message_at,
      last_message_preview: conversation.last_message_preview,
      last_read_participant_1_at: conversation.last_read_participant_1_at,
      last_read_participant_2_at: conversation.last_read_participant_2_at,
      settings: conversation.settings,
      is_reported: conversation.is_reported,
      report_reason: conversation.report_reason,
      reported_at: conversation.reported_at,
      reported_by: conversation.reported_by,
      is_blocked: conversation.is_blocked,
      blocked_by: conversation.blocked_by,
      blocked_at: conversation.blocked_at,
      block_reason: conversation.block_reason,
      metadata: conversation.metadata,
      is_deleted: conversation.is_deleted,
      deleted_at: conversation.deleted_at,
      deleted_by: conversation.deleted_by,
      created_at: conversation.created_at,
      updated_at: conversation.updated_at,
      // Virtual fields
      isActive: conversation.isActive,
      isArchived: conversation.isArchived,
      isBlocked: conversation.isBlocked,
      isReported: conversation.isReported,
      hasUnreadMessages: conversation.hasUnreadMessages,
      totalUnreadCount: conversation.totalUnreadCount,
      lastActivity: conversation.lastActivity,
      isListingRelated: conversation.isListingRelated,
      isOrderRelated: conversation.isOrderRelated,
      isNegotiation: conversation.isNegotiation,
      isSupport: conversation.isSupport,
      participants: conversation.participants,
      otherParticipant: conversation.otherParticipant
    };
  }
}
