import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
  Index,
  AfterLoad
} from 'typeorm';
import { User } from './user.entity';
import { Listing } from './listing.entity';
import { Order } from './order.entity';
import { Message } from './message.entity';

export enum ConversationType {
  LISTING_INQUIRY = 'listing_inquiry',
  ORDER_DISCUSSION = 'order_discussion',
  GENERAL_CHAT = 'general_chat',
  NEGOTIATION = 'negotiation',
  SUPPORT = 'support'
}

export enum ConversationStatus {
  ACTIVE = 'active',
  ARCHIVED = 'archived',
  BLOCKED = 'blocked',
  DELETED = 'deleted'
}

@Entity('conversations')
export class Conversation {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'enum', enum: ConversationType, default: ConversationType.GENERAL_CHAT })
  @Index()
  type: ConversationType;

  @Column({ type: 'enum', enum: ConversationStatus, default: ConversationStatus.ACTIVE })
  @Index()
  status: ConversationStatus;

  @Column({ nullable: true })
  title: string; // Optional conversation title

  @Column({ type: 'text', nullable: true })
  description: string; // Optional conversation description

  // Participants
  @Column({ type: 'uuid', nullable: false })
  @Index()
  participant_1_id: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'participant_1_id' })
  participant_1: User;

  @Column({ type: 'uuid', nullable: false })
  @Index()
  participant_2_id: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'participant_2_id' })
  participant_2: User;

  // Related entities
  @Column({ type: 'uuid', nullable: true })
  @Index()
  listing_id: string;

  @ManyToOne(() => Listing, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'listing_id' })
  listing: Listing;

  @Column({ type: 'uuid', nullable: true })
  @Index()
  order_id: string;

  @ManyToOne(() => Order, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'order_id' })
  order: Order;

  // Message statistics
  @Column({ type: 'int', default: 0 })
  message_count: number;

  @Column({ type: 'int', default: 0 })
  unread_count_participant_1: number;

  @Column({ type: 'int', default: 0 })
  unread_count_participant_2: number;

  // Last message information
  @Column({ type: 'uuid', nullable: true })
  last_message_id: string;

  @ManyToOne(() => Message, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'last_message_id' })
  last_message: Message;

  @Column({ type: 'timestamp', nullable: true })
  last_message_at: Date;

  @Column({ type: 'text', nullable: true })
  last_message_preview: string; // Preview of last message

  // Read status
  @Column({ type: 'timestamp', nullable: true })
  last_read_participant_1_at: Date;

  @Column({ type: 'timestamp', nullable: true })
  last_read_participant_2_at: Date;

  // Conversation settings
  @Column({ type: 'jsonb', nullable: true })
  settings: {
    notifications_enabled: boolean;
    auto_archive_days?: number;
    allow_file_sharing: boolean;
    allow_voice_messages: boolean;
    allow_video_calls: boolean;
    moderation_enabled: boolean;
    language?: string;
    timezone?: string;
  };

  // Moderation and safety
  @Column({ default: false })
  is_reported: boolean;

  @Column({ type: 'text', nullable: true })
  report_reason: string;

  @Column({ type: 'timestamp', nullable: true })
  reported_at: Date;

  @Column({ type: 'uuid', nullable: true })
  reported_by: string;

  @Column({ default: false })
  is_blocked: boolean;

  @Column({ type: 'uuid', nullable: true })
  blocked_by: string;

  @Column({ type: 'timestamp', nullable: true })
  blocked_at: Date;

  @Column({ type: 'text', nullable: true })
  block_reason: string;

  // Metadata
  @Column({ type: 'jsonb', nullable: true })
  metadata: {
    source: string; // web, mobile, api
    user_agent?: string;
    ip_address?: string;
    created_by: string;
    [key: string]: any;
  };

  // System fields
  @Column({ default: false })
  is_deleted: boolean;

  @Column({ type: 'timestamp', nullable: true })
  deleted_at: Date;

  @Column({ type: 'uuid', nullable: true })
  deleted_by: string;

  @CreateDateColumn()
  @Index()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;

  // Relations
  @OneToMany(() => Message, message => message.conversation)
  messages: Message[];

  // Virtual fields for computed values
  get isActive(): boolean {
    return this.status === ConversationStatus.ACTIVE && !this.is_deleted;
  }

  get isArchived(): boolean {
    return this.status === ConversationStatus.ARCHIVED;
  }

  get isBlocked(): boolean {
    return this.is_blocked || this.status === ConversationStatus.BLOCKED;
  }

  get isReported(): boolean {
    return this.is_reported;
  }

  get hasUnreadMessages(): boolean {
    return this.unread_count_participant_1 > 0 || this.unread_count_participant_2 > 0;
  }

  get totalUnreadCount(): number {
    return this.unread_count_participant_1 + this.unread_count_participant_2;
  }

  get lastActivity(): Date {
    return this.last_message_at || this.updated_at;
  }

  get isListingRelated(): boolean {
    return this.type === ConversationType.LISTING_INQUIRY && !!this.listing_id;
  }

  get isOrderRelated(): boolean {
    return this.type === ConversationType.ORDER_DISCUSSION && !!this.order_id;
  }

  get isNegotiation(): boolean {
    return this.type === ConversationType.NEGOTIATION;
  }

  get isSupport(): boolean {
    return this.type === ConversationType.SUPPORT;
  }

  get participants(): { id: string; user: User }[] {
    return [
      { id: this.participant_1_id, user: this.participant_1 },
      { id: this.participant_2_id, user: this.participant_2 }
    ];
  }

  get otherParticipant(): { id: string; user: User } | null {
    // This would be determined based on the current user context
    return null;
  }

  @AfterLoad()
  setComputedFields() {
    // Set any computed fields that need to be calculated after loading
    this.is_blocked = this.is_blocked || this.status === ConversationStatus.BLOCKED;
  }
}
