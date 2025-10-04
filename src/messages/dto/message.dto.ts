import { 
  IsString, 
  IsNumber, 
  IsOptional, 
  IsEnum, 
  IsUUID, 
  IsArray, 
  IsBoolean, 
  IsObject, 
  ValidateNested, 
  IsDateString, 
  Min, 
  Max,
  ArrayMinSize,
  ArrayMaxSize,
  IsLatitude,
  IsLongitude
} from 'class-validator';
import { Type } from 'class-transformer';
import { MessageType, MessageStatus, MessagePriority } from '../../database/entities/message.entity';
import { ConversationType, ConversationStatus } from '../../database/entities/conversation.entity';

// Content Data DTOs for different message types
export class TextContentDto {
  @IsOptional()
  @IsString()
  text?: string;

  @IsOptional()
  @IsString()
  html?: string;

  @IsOptional()
  @IsString()
  markdown?: string;
}

export class MediaContentDto {
  @IsString()
  file_url: string;

  @IsString()
  file_name: string;

  @IsNumber()
  @Min(0)
  file_size: number;

  @IsString()
  file_type: string;

  @IsOptional()
  @IsString()
  thumbnail_url?: string;
}

export class OfferContentDto {
  @IsNumber()
  @Min(0.01)
  offer_amount: number;

  @IsString()
  offer_currency: string;

  @IsOptional()
  @IsDateString()
  offer_valid_until?: Date;

  @IsOptional()
  @IsString()
  offer_notes?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  original_price?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  discount_percentage?: number;
}

export class LocationContentDto {
  @IsLatitude()
  latitude: number;

  @IsLongitude()
  longitude: number;

  @IsOptional()
  @IsString()
  address?: string;

  @IsOptional()
  @IsString()
  place_name?: string;
}

export class ContactContentDto {
  @IsString()
  contact_name: string;

  @IsString()
  contact_phone: string;

  @IsOptional()
  @IsString()
  contact_email?: string;
}

export class VoiceVideoContentDto {
  @IsNumber()
  @Min(0)
  duration: number;

  @IsString()
  recording_url: string;
}

export class EmojiStickerContentDto {
  @IsString()
  emoji_code: string;

  @IsOptional()
  @IsString()
  sticker_pack?: string;

  @IsOptional()
  @IsString()
  sticker_id?: string;
}

export class NotificationContentDto {
  @IsString()
  notification_type: string;

  @IsOptional()
  @IsObject()
  notification_data?: any;
}

// Main Content Data DTO
export class MessageContentDataDto {
  @IsOptional()
  @ValidateNested()
  @Type(() => TextContentDto)
  text?: TextContentDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => MediaContentDto)
  file?: MediaContentDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => OfferContentDto)
  offer?: OfferContentDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => LocationContentDto)
  location?: LocationContentDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => ContactContentDto)
  contact?: ContactContentDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => VoiceVideoContentDto)
  voice?: VoiceVideoContentDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => VoiceVideoContentDto)
  video?: VoiceVideoContentDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => EmojiStickerContentDto)
  emoji?: EmojiStickerContentDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => EmojiStickerContentDto)
  sticker?: EmojiStickerContentDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => NotificationContentDto)
  notification?: NotificationContentDto;

  @IsOptional()
  @IsObject()
  metadata?: any;
}

// Read Receipt DTO
export class ReadReceiptDto {
  @IsUUID()
  user_id: string;

  @IsDateString()
  read_at: Date;

  @IsOptional()
  @IsDateString()
  delivered_at?: Date;
}

// Reaction DTO
export class ReactionDto {
  @IsString()
  emoji: string;

  @IsUUID()
  user_id: string;

  @IsDateString()
  created_at: Date;
}

// Forward Info DTO
export class ForwardInfoDto {
  @IsUUID()
  original_message_id: string;

  @IsUUID()
  forwarded_by: string;

  @IsDateString()
  forwarded_at: Date;

  @IsUUID()
  original_sender: string;
}

// Edit History DTO
export class EditHistoryDto {
  @IsString()
  original_content: string;

  @IsString()
  edited_content: string;

  @IsDateString()
  edited_at: Date;

  @IsUUID()
  edited_by: string;
}

// Create Message DTO
export class CreateMessageDto {
  @IsUUID()
  conversation_id: string;

  @IsEnum(MessageType)
  type: MessageType;

  @IsOptional()
  @IsString()
  content?: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => MessageContentDataDto)
  content_data?: MessageContentDataDto;

  @IsOptional()
  @IsEnum(MessagePriority)
  priority?: MessagePriority;

  @IsOptional()
  @IsUUID()
  reply_to_message_id?: string;

  @IsOptional()
  @IsString()
  reply_preview?: string;

  @IsOptional()
  @IsUUID()
  thread_id?: string;

  @IsOptional()
  @IsBoolean()
  is_self_destructing?: boolean;

  @IsOptional()
  @IsDateString()
  self_destruct_at?: Date;

  @IsOptional()
  @IsObject()
  metadata?: any;
}

// Update Message DTO
export class UpdateMessageDto {
  @IsOptional()
  @IsString()
  content?: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => MessageContentDataDto)
  content_data?: MessageContentDataDto;

  @IsOptional()
  @IsString()
  edit_reason?: string;

  @IsOptional()
  @IsObject()
  metadata?: any;
}

// Message Search DTO
export class MessageSearchDto {
  @IsOptional()
  @IsUUID()
  conversation_id?: string;

  @IsOptional()
  @IsEnum(MessageType)
  type?: MessageType;

  @IsOptional()
  @IsEnum(MessageStatus)
  status?: MessageStatus;

  @IsOptional()
  @IsEnum(MessagePriority)
  priority?: MessagePriority;

  @IsOptional()
  @IsString()
  search?: string; // Full-text search

  @IsOptional()
  @IsBoolean()
  is_offer_message?: boolean;

  @IsOptional()
  @IsBoolean()
  is_media_message?: boolean;

  @IsOptional()
  @IsBoolean()
  is_system_message?: boolean;

  @IsOptional()
  @IsBoolean()
  has_reactions?: boolean;

  @IsOptional()
  @IsBoolean()
  is_edited?: boolean;

  @IsOptional()
  @IsBoolean()
  is_deleted?: boolean;

  @IsOptional()
  @IsDateString()
  start_date?: Date;

  @IsOptional()
  @IsDateString()
  end_date?: Date;

  @IsOptional()
  @IsString()
  sort_by?: string; // created_at, updated_at, priority

  @IsOptional()
  @IsEnum(['ASC', 'DESC'])
  sort_order?: 'ASC' | 'DESC';

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(100)
  limit?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  offset?: number;
}

// Message Response DTO
export class MessageResponseDto {
  id: string;
  conversation_id: string;
  sender_id: string;
  type: MessageType;
  status: MessageStatus;
  priority: MessagePriority;
  content?: string;
  content_data?: MessageContentDataDto;
  reply_to_message_id?: string;
  reply_preview?: string;
  thread_id?: string;
  thread_position: number;
  read_receipts: ReadReceiptDto[];
  delivered_at?: Date;
  read_at?: Date;
  read_count: number;
  delivery_count: number;
  reactions: ReactionDto[];
  reaction_count: number;
  forward_info?: ForwardInfoDto;
  forward_count: number;
  edited_at?: Date;
  edit_reason?: string;
  edit_history: EditHistoryDto[];
  is_edited: boolean;
  is_deleted: boolean;
  deleted_at?: Date;
  deleted_by?: string;
  delete_reason?: string;
  is_flagged: boolean;
  flag_reason?: string;
  flagged_at?: Date;
  flagged_by?: string;
  is_moderated: boolean;
  moderated_at?: Date;
  moderated_by?: string;
  moderation_notes?: string;
  is_encrypted: boolean;
  is_self_destructing: boolean;
  self_destruct_at?: Date;
  metadata?: any;
  is_system_message: boolean;
  is_bot_message: boolean;
  retry_count: number;
  failed_at?: Date;
  failure_reason?: string;
  created_at: Date;
  updated_at: Date;

  // Virtual fields
  isTextMessage: boolean;
  isMediaMessage: boolean;
  isOfferMessage: boolean;
  isSystemMessage: boolean;
  isNotificationMessage: boolean;
  isDeleted: boolean;
  isDelivered: boolean;
  isRead: boolean;
  isFailed: boolean;
  isSending: boolean;
  hasReactions: boolean;
  hasReplies: boolean;
  isForwarded: boolean;
  isHighPriority: boolean;
  isUrgent: boolean;
  isEncrypted: boolean;
  isSelfDestructing: boolean;
  timeUntilDestruct?: number;
  formattedContent: string;
  reactionSummary: { emoji: string; count: number }[];
}

// Conversation DTOs
export class ConversationSettingsDto {
  @IsOptional()
  @IsBoolean()
  notifications_enabled?: boolean;

  @IsOptional()
  @IsNumber()
  @Min(1)
  auto_archive_days?: number;

  @IsOptional()
  @IsBoolean()
  allow_file_sharing?: boolean;

  @IsOptional()
  @IsBoolean()
  allow_voice_messages?: boolean;

  @IsOptional()
  @IsBoolean()
  allow_video_calls?: boolean;

  @IsOptional()
  @IsBoolean()
  moderation_enabled?: boolean;

  @IsOptional()
  @IsString()
  language?: string;

  @IsOptional()
  @IsString()
  timezone?: string;
}

export class CreateConversationDto {
  @IsEnum(ConversationType)
  type: ConversationType;

  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsUUID()
  participant_2_id: string;

  @IsOptional()
  @IsUUID()
  listing_id?: string;

  @IsOptional()
  @IsUUID()
  order_id?: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => ConversationSettingsDto)
  settings?: ConversationSettingsDto;

  @IsOptional()
  @IsObject()
  metadata?: any;
}

export class UpdateConversationDto {
  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsEnum(ConversationStatus)
  status?: ConversationStatus;

  @IsOptional()
  @ValidateNested()
  @Type(() => ConversationSettingsDto)
  settings?: ConversationSettingsDto;

  @IsOptional()
  @IsObject()
  metadata?: any;
}

export class ConversationSearchDto {
  @IsOptional()
  @IsEnum(ConversationType)
  type?: ConversationType;

  @IsOptional()
  @IsEnum(ConversationStatus)
  status?: ConversationStatus;

  @IsOptional()
  @IsUUID()
  participant_id?: string;

  @IsOptional()
  @IsUUID()
  listing_id?: string;

  @IsOptional()
  @IsUUID()
  order_id?: string;

  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsBoolean()
  has_unread_messages?: boolean;

  @IsOptional()
  @IsBoolean()
  is_archived?: boolean;

  @IsOptional()
  @IsBoolean()
  is_blocked?: boolean;

  @IsOptional()
  @IsBoolean()
  is_reported?: boolean;

  @IsOptional()
  @IsDateString()
  start_date?: Date;

  @IsOptional()
  @IsDateString()
  end_date?: Date;

  @IsOptional()
  @IsString()
  sort_by?: string; // created_at, updated_at, last_message_at, message_count

  @IsOptional()
  @IsEnum(['ASC', 'DESC'])
  sort_order?: 'ASC' | 'DESC';

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(100)
  limit?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  offset?: number;
}

export class ConversationResponseDto {
  id: string;
  type: ConversationType;
  status: ConversationStatus;
  title?: string;
  description?: string;
  participant_1_id: string;
  participant_2_id: string;
  listing_id?: string;
  order_id?: string;
  message_count: number;
  unread_count_participant_1: number;
  unread_count_participant_2: number;
  last_message_id?: string;
  last_message_at?: Date;
  last_message_preview?: string;
  last_read_participant_1_at?: Date;
  last_read_participant_2_at?: Date;
  settings?: ConversationSettingsDto;
  is_reported: boolean;
  report_reason?: string;
  reported_at?: Date;
  reported_by?: string;
  is_blocked: boolean;
  blocked_by?: string;
  blocked_at?: Date;
  block_reason?: string;
  metadata?: any;
  is_deleted: boolean;
  deleted_at?: Date;
  deleted_by?: string;
  created_at: Date;
  updated_at: Date;

  // Virtual fields
  isActive: boolean;
  isArchived: boolean;
  isBlocked: boolean;
  isReported: boolean;
  hasUnreadMessages: boolean;
  totalUnreadCount: number;
  lastActivity: Date;
  isListingRelated: boolean;
  isOrderRelated: boolean;
  isNegotiation: boolean;
  isSupport: boolean;
  participants: { id: string; user: any }[];
  otherParticipant?: { id: string; user: any };
}

// Message Analytics DTO
export class MessageAnalyticsDto {
  total_messages: number;
  messages_by_type: { type: MessageType; count: number }[];
  messages_by_status: { status: MessageStatus; count: number }[];
  messages_by_priority: { priority: MessagePriority; count: number }[];
  daily_message_trends: { date: string; count: number }[];
  hourly_message_trends: { hour: number; count: number }[];
  top_emojis: { emoji: string; count: number }[];
  average_message_length: number;
  media_message_percentage: number;
  offer_message_percentage: number;
  system_message_percentage: number;
  deleted_message_percentage: number;
  edited_message_percentage: number;
  reaction_rate: number;
  reply_rate: number;
  forward_rate: number;
  most_active_conversations: { conversation_id: string; message_count: number }[];
  most_active_users: { user_id: string; message_count: number }[];
}

// WebSocket Event DTOs
export class MessageEventDto {
  @IsString()
  event: string; // 'message.sent', 'message.delivered', 'message.read', etc.

  @IsUUID()
  message_id: string;

  @IsUUID()
  conversation_id: string;

  @IsUUID()
  sender_id: string;

  @IsOptional()
  @IsObject()
  data?: any;
}

export class TypingEventDto {
  @IsUUID()
  conversation_id: string;

  @IsUUID()
  user_id: string;

  @IsBoolean()
  is_typing: boolean;

  @IsOptional()
  @IsString()
  message_preview?: string;
}

export class PresenceEventDto {
  @IsUUID()
  user_id: string;

  @IsString()
  status: 'online' | 'offline' | 'away' | 'busy';

  @IsOptional()
  @IsDateString()
  last_seen?: Date;

  @IsOptional()
  @IsString()
  status_message?: string;
}
