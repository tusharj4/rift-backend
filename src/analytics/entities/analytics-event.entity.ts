import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
  ManyToOne,
  JoinColumn,
  AfterLoad,
} from 'typeorm';
import { User } from '../../database/entities/user.entity';

export enum AnalyticsEventType {
  // User Events
  USER_REGISTRATION = 'user_registration',
  USER_LOGIN = 'user_login',
  USER_LOGOUT = 'user_logout',
  USER_PROFILE_UPDATE = 'user_profile_update',
  USER_VERIFICATION = 'user_verification',
  
  // Listing Events
  LISTING_CREATED = 'listing_created',
  LISTING_UPDATED = 'listing_updated',
  LISTING_DELETED = 'listing_deleted',
  LISTING_VIEWED = 'listing_viewed',
  LISTING_LIKED = 'listing_liked',
  LISTING_SHARED = 'listing_shared',
  LISTING_REPORTED = 'listing_reported',
  
  // Order Events
  ORDER_CREATED = 'order_created',
  ORDER_CONFIRMED = 'order_confirmed',
  ORDER_CANCELLED = 'order_cancelled',
  ORDER_COMPLETED = 'order_completed',
  ORDER_REFUNDED = 'order_refunded',
  
  // Payment Events
  PAYMENT_INITIATED = 'payment_initiated',
  PAYMENT_SUCCESS = 'payment_success',
  PAYMENT_FAILED = 'payment_failed',
  PAYMENT_REFUNDED = 'payment_refunded',
  
  // Search Events
  SEARCH_PERFORMED = 'search_performed',
  SEARCH_RESULT_CLICKED = 'search_result_clicked',
  SEARCH_FILTER_APPLIED = 'search_filter_applied',
  
  // Review Events
  REVIEW_CREATED = 'review_created',
  REVIEW_UPDATED = 'review_updated',
  REVIEW_DELETED = 'review_deleted',
  REVIEW_HELPFUL = 'review_helpful',
  REVIEW_REPORTED = 'review_reported',
  
  // Messaging Events
  MESSAGE_SENT = 'message_sent',
  MESSAGE_RECEIVED = 'message_received',
  CONVERSATION_STARTED = 'conversation_started',
  
  // Admin Events
  ADMIN_ACTION = 'admin_action',
  MODERATION_ACTION = 'moderation_action',
  SYSTEM_EVENT = 'system_event',
}

export enum AnalyticsEventCategory {
  USER = 'user',
  LISTING = 'listing',
  ORDER = 'order',
  PAYMENT = 'payment',
  SEARCH = 'search',
  REVIEW = 'review',
  MESSAGING = 'messaging',
  ADMIN = 'admin',
  SYSTEM = 'system',
}

@Entity('analytics_events')
@Index(['event_type', 'created_at'])
@Index(['user_id', 'created_at'])
@Index(['entity_type', 'entity_id'])
@Index(['category', 'created_at'])
@Index(['created_at'])
export class AnalyticsEvent {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'enum', enum: AnalyticsEventType, nullable: false })
  event_type: AnalyticsEventType;

  @Column({ type: 'enum', enum: AnalyticsEventCategory, nullable: false })
  category: AnalyticsEventCategory;

  @Column({ type: 'uuid', nullable: true })
  user_id: string;

  @ManyToOne(() => User, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ type: 'varchar', length: 50, nullable: true })
  entity_type: string; // e.g., 'listing', 'order', 'review'

  @Column({ type: 'uuid', nullable: true })
  entity_id: string; // ID of the related entity

  @Column({ type: 'varchar', length: 100, nullable: true })
  session_id: string;

  @Column({ type: 'varchar', length: 45, nullable: true })
  ip_address: string;

  @Column({ type: 'text', nullable: true })
  user_agent: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  referrer: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  device_type: string; // mobile, tablet, desktop

  @Column({ type: 'varchar', length: 100, nullable: true })
  browser: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  os: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  country: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  city: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  state: string;

  @Column({ type: 'decimal', precision: 10, scale: 8, nullable: true })
  latitude: number;

  @Column({ type: 'decimal', precision: 11, scale: 8, nullable: true })
  longitude: number;

  @Column({ type: 'jsonb', nullable: true })
  properties: {
    [key: string]: any;
    // Common properties
    value?: number;
    currency?: string;
    duration?: number; // in seconds
    page_url?: string;
    previous_page?: string;
    search_query?: string;
    filter_applied?: string;
    result_count?: number;
    position?: number;
    rating?: number;
    review_type?: string;
    order_status?: string;
    payment_method?: string;
    payment_amount?: number;
    listing_category?: string;
    listing_price?: number;
    message_type?: string;
    conversation_id?: string;
    admin_action?: string;
    moderation_reason?: string;
    system_component?: string;
    error_code?: string;
    error_message?: string;
  };

  @Column({ type: 'jsonb', nullable: true })
  context: {
    [key: string]: any;
    // Additional context data
    campaign_id?: string;
    source?: string;
    medium?: string;
    utm_params?: {
      utm_source?: string;
      utm_medium?: string;
      utm_campaign?: string;
      utm_term?: string;
      utm_content?: string;
    };
    custom_data?: any;
  };

  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  event_timestamp: Date;

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;

  // Virtual fields for analytics
  isRecent: boolean;
  isToday: boolean;
  isThisWeek: boolean;
  isThisMonth: boolean;

  @AfterLoad()
  setVirtualFields() {
    const now = new Date();
    const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const oneMonthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    this.isRecent = this.event_timestamp > oneDayAgo;
    this.isToday = this.event_timestamp > oneDayAgo;
    this.isThisWeek = this.event_timestamp > oneWeekAgo;
    this.isThisMonth = this.event_timestamp > oneMonthAgo;
  }
}
