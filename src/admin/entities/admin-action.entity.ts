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

export enum AdminActionType {
  // User Management
  USER_CREATED = 'user_created',
  USER_UPDATED = 'user_updated',
  USER_DELETED = 'user_deleted',
  USER_SUSPENDED = 'user_suspended',
  USER_UNSUSPENDED = 'user_unsuspended',
  USER_VERIFIED = 'user_verified',
  USER_UNVERIFIED = 'user_unverified',
  USER_ROLE_CHANGED = 'user_role_changed',
  
  // Listing Management
  LISTING_APPROVED = 'listing_approved',
  LISTING_REJECTED = 'listing_rejected',
  LISTING_SUSPENDED = 'listing_suspended',
  LISTING_UNSUSPENDED = 'listing_unsuspended',
  LISTING_FEATURED = 'listing_featured',
  LISTING_UNFEATURED = 'listing_unfeatured',
  LISTING_DELETED = 'listing_deleted',
  
  // Order Management
  ORDER_CANCELLED = 'order_cancelled',
  ORDER_REFUNDED = 'order_refunded',
  ORDER_DISPUTED = 'order_disputed',
  ORDER_RESOLVED = 'order_resolved',
  
  // Review Management
  REVIEW_APPROVED = 'review_approved',
  REVIEW_REJECTED = 'review_rejected',
  REVIEW_HIDDEN = 'review_hidden',
  REVIEW_UNHIDDEN = 'review_unhidden',
  REVIEW_DELETED = 'review_deleted',
  
  // Content Moderation
  CONTENT_FLAGGED = 'content_flagged',
  CONTENT_APPROVED = 'content_approved',
  CONTENT_REJECTED = 'content_rejected',
  CONTENT_DELETED = 'content_deleted',
  
  // System Management
  SYSTEM_CONFIG_UPDATED = 'system_config_updated',
  SYSTEM_MAINTENANCE = 'system_maintenance',
  SYSTEM_BACKUP = 'system_backup',
  SYSTEM_RESTORE = 'system_restore',
  
  // Security
  SECURITY_ALERT = 'security_alert',
  SECURITY_BLOCK = 'security_block',
  SECURITY_UNBLOCK = 'security_unblock',
  SECURITY_AUDIT = 'security_audit',
  
  // Analytics & Reports
  REPORT_GENERATED = 'report_generated',
  ANALYTICS_EXPORTED = 'analytics_exported',
  DATA_CLEANUP = 'data_cleanup',
  
  // Communication
  NOTIFICATION_SENT = 'notification_sent',
  EMAIL_SENT = 'email_sent',
  SMS_SENT = 'sms_sent',
  ANNOUNCEMENT_CREATED = 'announcement_created',
  ANNOUNCEMENT_UPDATED = 'announcement_updated',
  ANNOUNCEMENT_DELETED = 'announcement_deleted',
}

export enum AdminActionStatus {
  PENDING = 'pending',
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
  FAILED = 'failed',
  CANCELLED = 'cancelled',
}

export enum AdminActionPriority {
  LOW = 'low',
  NORMAL = 'normal',
  HIGH = 'high',
  URGENT = 'urgent',
  CRITICAL = 'critical',
}

@Entity('admin_actions')
@Index(['action_type', 'created_at'])
@Index(['admin_id', 'created_at'])
@Index(['status', 'created_at'])
@Index(['priority', 'created_at'])
@Index(['entity_type', 'entity_id'])
@Index(['created_at'])
export class AdminAction {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'enum', enum: AdminActionType, nullable: false })
  action_type: AdminActionType;

  @Column({ type: 'enum', enum: AdminActionStatus, default: AdminActionStatus.PENDING })
  status: AdminActionStatus;

  @Column({ type: 'enum', enum: AdminActionPriority, default: AdminActionPriority.NORMAL })
  priority: AdminActionPriority;

  @Column({ type: 'uuid', nullable: false })
  admin_id: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'admin_id' })
  admin: User;

  @Column({ type: 'varchar', length: 200, nullable: false })
  title: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  entity_type: string; // e.g., 'user', 'listing', 'order', 'review'

  @Column({ type: 'uuid', nullable: true })
  entity_id: string; // ID of the affected entity

  @Column({ type: 'jsonb', nullable: true })
  metadata: {
    [key: string]: any;
    // Common metadata fields
    previous_values?: any;
    new_values?: any;
    reason?: string;
    notes?: string;
    affected_users?: string[];
    affected_entities?: string[];
    system_impact?: string;
    estimated_duration?: number; // in minutes
    actual_duration?: number; // in minutes
    error_message?: string;
    retry_count?: number;
    max_retries?: number;
    scheduled_at?: Date;
    completed_at?: Date;
    tags?: string[];
    category?: string;
    subcategory?: string;
    severity?: 'low' | 'medium' | 'high' | 'critical';
    confidence?: number; // 0-100
    risk_level?: 'low' | 'medium' | 'high' | 'critical';
    compliance_required?: boolean;
    audit_trail?: any[];
  };

  @Column({ type: 'jsonb', nullable: true })
  context: {
    [key: string]: any;
    // Additional context data
    ip_address?: string;
    user_agent?: string;
    session_id?: string;
    request_id?: string;
    source?: string; // e.g., 'web', 'api', 'cron', 'manual'
    trigger?: string; // e.g., 'user_action', 'system_event', 'scheduled'
    parent_action_id?: string;
    related_action_ids?: string[];
    system_version?: string;
    environment?: string;
    region?: string;
    timezone?: string;
    language?: string;
  };

  @Column({ type: 'timestamp', nullable: true })
  scheduled_at: Date;

  @Column({ type: 'timestamp', nullable: true })
  started_at: Date;

  @Column({ type: 'timestamp', nullable: true })
  completed_at: Date;

  @Column({ type: 'timestamp', nullable: true })
  expires_at: Date;

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;

  // Virtual fields
  isOverdue: boolean;
  isExpired: boolean;
  duration: number; // in minutes
  isHighPriority: boolean;
  isUrgent: boolean;

  @AfterLoad()
  setVirtualFields() {
    const now = new Date();
    
    this.isOverdue = this.scheduled_at ? this.scheduled_at < now && this.status === AdminActionStatus.PENDING : false;
    this.isExpired = this.expires_at ? this.expires_at < now : false;
    
    if (this.started_at && this.completed_at) {
      this.duration = Math.round((this.completed_at.getTime() - this.started_at.getTime()) / (1000 * 60));
    } else if (this.started_at) {
      this.duration = Math.round((now.getTime() - this.started_at.getTime()) / (1000 * 60));
    } else {
      this.duration = 0;
    }
    
    this.isHighPriority = this.priority === AdminActionPriority.HIGH || this.priority === AdminActionPriority.URGENT || this.priority === AdminActionPriority.CRITICAL;
    this.isUrgent = this.priority === AdminActionPriority.URGENT || this.priority === AdminActionPriority.CRITICAL;
  }
}
