import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
  AfterLoad
} from 'typeorm';
import { User } from './user.entity';
import { Conversation } from './conversation.entity';

export enum MessageType {
  TEXT = 'text',
  IMAGE = 'image',
  FILE = 'file',
  OFFER = 'offer',
  COUNTER_OFFER = 'counter_offer',
  ACCEPT_OFFER = 'accept_offer',
  REJECT_OFFER = 'reject_offer',
  SYSTEM = 'system',
  NOTIFICATION = 'notification',
  VOICE = 'voice',
  VIDEO = 'video',
  LOCATION = 'location',
  CONTACT = 'contact',
  EMOJI = 'emoji',
  STICKER = 'sticker'
}

export enum MessageStatus {
  SENDING = 'sending',
  SENT = 'sent',
  DELIVERED = 'delivered',
  READ = 'read',
  FAILED = 'failed',
  DELETED = 'deleted'
}

export enum MessagePriority {
  LOW = 'low',
  NORMAL = 'normal',
  HIGH = 'high',
  URGENT = 'urgent'
}

@Entity('messages')
export class Message {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid', nullable: false })
  @Index()
  conversation_id: string;

  @ManyToOne(() => Conversation, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'conversation_id' })
  conversation: Conversation;

  @Column({ type: 'uuid', nullable: false })
  @Index()
  sender_id: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'sender_id' })
  sender: User;

  @Column({ type: 'enum', enum: MessageType, default: MessageType.TEXT })
  @Index()
  type: MessageType;

  @Column({ type: 'enum', enum: MessageStatus, default: MessageStatus.SENDING })
  @Index()
  status: MessageStatus;

  @Column({ type: 'enum', enum: MessagePriority, default: MessagePriority.NORMAL })
  priority: MessagePriority;

  // Message content
  @Column({ type: 'text', nullable: true })
  content: string; // Text content for text messages

  @Column({ type: 'jsonb', nullable: true })
  content_data: {
    // For different message types
    text?: string;
    html?: string;
    markdown?: string;
    
    // For media messages
    file_url?: string;
    file_name?: string;
    file_size?: number;
    file_type?: string;
    thumbnail_url?: string;
    
    // For offer messages
    offer_amount?: number;
    offer_currency?: string;
    offer_valid_until?: Date;
    offer_notes?: string;
    original_price?: number;
    discount_percentage?: number;
    
    // For location messages
    latitude?: number;
    longitude?: number;
    address?: string;
    place_name?: string;
    
    // For contact messages
    contact_name?: string;
    contact_phone?: string;
    contact_email?: string;
    
    // For system/notification messages
    notification_type?: string;
    notification_data?: any;
    
    // For voice/video messages
    duration?: number; // in seconds
    recording_url?: string;
    
    // For emoji/sticker messages
    emoji_code?: string;
    sticker_pack?: string;
    sticker_id?: string;
    
    // Additional metadata
    metadata?: any;
  };

  // Reply/Thread information
  @Column({ type: 'uuid', nullable: true })
  @Index()
  reply_to_message_id: string;

  @ManyToOne(() => Message, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'reply_to_message_id' })
  reply_to_message: Message;

  @Column({ type: 'text', nullable: true })
  reply_preview: string; // Preview of the message being replied to

  // Message threading
  @Column({ type: 'uuid', nullable: true })
  @Index()
  thread_id: string; // For grouping related messages

  @Column({ type: 'int', default: 0 })
  thread_position: number; // Position in thread

  // Read receipts and delivery
  @Column({ type: 'jsonb', nullable: true })
  read_receipts: {
    user_id: string;
    read_at: Date;
    delivered_at?: Date;
  }[];

  @Column({ type: 'timestamp', nullable: true })
  delivered_at: Date;

  @Column({ type: 'timestamp', nullable: true })
  read_at: Date;

  @Column({ type: 'int', default: 0 })
  read_count: number;

  @Column({ type: 'int', default: 0 })
  delivery_count: number;

  // Message reactions
  @Column({ type: 'jsonb', nullable: true })
  reactions: {
    emoji: string;
    user_id: string;
    created_at: Date;
  }[];

  @Column({ type: 'int', default: 0 })
  reaction_count: number;

  // Message forwarding/sharing
  @Column({ type: 'jsonb', nullable: true })
  forward_info: {
    original_message_id: string;
    forwarded_by: string;
    forwarded_at: Date;
    original_sender: string;
  };

  @Column({ type: 'int', default: 0 })
  forward_count: number;

  // Message editing
  @Column({ type: 'timestamp', nullable: true })
  edited_at: Date;

  @Column({ type: 'text', nullable: true })
  edit_reason: string;

  @Column({ type: 'jsonb', nullable: true })
  edit_history: {
    original_content: string;
    edited_content: string;
    edited_at: Date;
    edited_by: string;
  }[];

  @Column({ default: false })
  is_edited: boolean;

  // Message deletion
  @Column({ default: false })
  is_deleted: boolean;

  @Column({ type: 'timestamp', nullable: true })
  deleted_at: Date;

  @Column({ type: 'uuid', nullable: true })
  deleted_by: string;

  @Column({ type: 'text', nullable: true })
  delete_reason: string;

  // Moderation and safety
  @Column({ default: false })
  is_flagged: boolean;

  @Column({ type: 'text', nullable: true })
  flag_reason: string;

  @Column({ type: 'timestamp', nullable: true })
  flagged_at: Date;

  @Column({ type: 'uuid', nullable: true })
  flagged_by: string;

  @Column({ default: false })
  is_moderated: boolean;

  @Column({ type: 'timestamp', nullable: true })
  moderated_at: Date;

  @Column({ type: 'uuid', nullable: true })
  moderated_by: string;

  @Column({ type: 'text', nullable: true })
  moderation_notes: string;

  // Encryption and security
  @Column({ default: false })
  is_encrypted: boolean;

  @Column({ type: 'text', nullable: true })
  encryption_key: string;

  @Column({ default: false })
  is_self_destructing: boolean;

  @Column({ type: 'timestamp', nullable: true })
  self_destruct_at: Date;

  // Message metadata
  @Column({ type: 'jsonb', nullable: true })
  metadata: {
    source: string; // web, mobile, api, bot
    user_agent?: string;
    ip_address?: string;
    device_info?: any;
    location?: {
      latitude: number;
      longitude: number;
      city?: string;
      country?: string;
    };
    [key: string]: any;
  };

  // System fields
  @Column({ default: false })
  is_system_message: boolean;

  @Column({ default: false })
  is_bot_message: boolean;

  @Column({ type: 'int', default: 0 })
  retry_count: number;

  @Column({ type: 'timestamp', nullable: true })
  failed_at: Date;

  @Column({ type: 'text', nullable: true })
  failure_reason: string;

  @CreateDateColumn()
  @Index()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;

  // Virtual fields for computed values
  get isTextMessage(): boolean {
    return this.type === MessageType.TEXT;
  }

  get isMediaMessage(): boolean {
    return [MessageType.IMAGE, MessageType.FILE, MessageType.VOICE, MessageType.VIDEO].includes(this.type);
  }

  get isOfferMessage(): boolean {
    return [MessageType.OFFER, MessageType.COUNTER_OFFER, MessageType.ACCEPT_OFFER, MessageType.REJECT_OFFER].includes(this.type);
  }

  get isSystemMessage(): boolean {
    return this.is_system_message || this.type === MessageType.SYSTEM;
  }

  get isNotificationMessage(): boolean {
    return this.type === MessageType.NOTIFICATION;
  }

  get isDeleted(): boolean {
    return this.is_deleted;
  }

  get isDelivered(): boolean {
    return this.status === MessageStatus.DELIVERED || this.status === MessageStatus.READ;
  }

  get isRead(): boolean {
    return this.status === MessageStatus.READ;
  }

  get isFailed(): boolean {
    return this.status === MessageStatus.FAILED;
  }

  get isSending(): boolean {
    return this.status === MessageStatus.SENDING;
  }

  get hasReactions(): boolean {
    return this.reaction_count > 0;
  }

  get hasReplies(): boolean {
    return this.thread_position > 0;
  }

  get isForwarded(): boolean {
    return !!this.forward_info;
  }

  get isHighPriority(): boolean {
    return this.priority === MessagePriority.HIGH || this.priority === MessagePriority.URGENT;
  }

  get isUrgent(): boolean {
    return this.priority === MessagePriority.URGENT;
  }

  get isEncrypted(): boolean {
    return this.is_encrypted;
  }

  get isSelfDestructing(): boolean {
    return this.is_self_destructing && this.self_destruct_at && new Date() < this.self_destruct_at;
  }

  get timeUntilDestruct(): number | null {
    if (!this.is_self_destructing || !this.self_destruct_at) return null;
    return Math.max(0, this.self_destruct_at.getTime() - Date.now());
  }

  get formattedContent(): string {
    if (this.isTextMessage) {
      return this.content || '';
    }
    
    switch (this.type) {
      case MessageType.IMAGE:
        return '[Image]';
      case MessageType.FILE:
        return `[File: ${this.content_data?.file_name || 'Unknown'}]`;
      case MessageType.VOICE:
        return '[Voice Message]';
      case MessageType.VIDEO:
        return '[Video Message]';
      case MessageType.OFFER:
        return `[Offer: ₹${this.content_data?.offer_amount || 0}]`;
      case MessageType.LOCATION:
        return '[Location]';
      case MessageType.CONTACT:
        return `[Contact: ${this.content_data?.contact_name || 'Unknown'}]`;
      default:
        return '[Message]';
    }
  }

  get reactionSummary(): { emoji: string; count: number }[] {
    if (!this.reactions || this.reactions.length === 0) return [];
    
    const summary = new Map<string, number>();
    this.reactions.forEach(reaction => {
      const count = summary.get(reaction.emoji) || 0;
      summary.set(reaction.emoji, count + 1);
    });
    
    return Array.from(summary.entries()).map(([emoji, count]) => ({ emoji, count }));
  }

  @AfterLoad()
  setComputedFields() {
    // Set any computed fields that need to be calculated after loading
    this.is_deleted = this.is_deleted || this.status === MessageStatus.DELETED;
  }
}
