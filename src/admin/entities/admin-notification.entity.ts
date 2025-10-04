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

export enum NotificationType {
  SYSTEM_ALERT = 'system_alert',
  SECURITY_ALERT = 'security_alert',
  USER_REPORT = 'user_report',
  CONTENT_FLAG = 'content_flag',
  PAYMENT_ISSUE = 'payment_issue',
  ORDER_DISPUTE = 'order_dispute',
  MAINTENANCE = 'maintenance',
  FEATURE_UPDATE = 'feature_update',
  POLICY_CHANGE = 'policy_change',
  COMPLIANCE_ALERT = 'compliance_alert',
  PERFORMANCE_ISSUE = 'performance_issue',
  BACKUP_STATUS = 'backup_status',
  CUSTOM = 'custom',
}

export enum NotificationPriority {
  LOW = 'low',
  NORMAL = 'normal',
  HIGH = 'high',
  URGENT = 'urgent',
  CRITICAL = 'critical',
}

export enum NotificationStatus {
  PENDING = 'pending',
  SENT = 'sent',
  DELIVERED = 'delivered',
  READ = 'read',
  FAILED = 'failed',
  CANCELLED = 'cancelled',
}

export enum NotificationChannel {
  EMAIL = 'email',
  SMS = 'sms',
  PUSH = 'push',
  IN_APP = 'in_app',
  WEBHOOK = 'webhook',
  SLACK = 'slack',
  DISCORD = 'discord',
  TEAMS = 'teams',
}

@Entity('admin_notifications')
@Index(['type', 'status'])
@Index(['admin_id', 'status'])
@Index(['priority', 'created_at'])
@Index(['status', 'created_at'])
@Index(['created_at'])
export class AdminNotification {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'enum', enum: NotificationType, nullable: false })
  type: NotificationType;

  @Column({ type: 'enum', enum: NotificationPriority, default: NotificationPriority.NORMAL })
  priority: NotificationPriority;

  @Column({ type: 'enum', enum: NotificationStatus, default: NotificationStatus.PENDING })
  status: NotificationStatus;

  @Column({ type: 'enum', enum: NotificationChannel, nullable: false })
  channel: NotificationChannel;

  @Column({ type: 'uuid', nullable: true })
  admin_id: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'admin_id' })
  admin: User;

  @Column({ type: 'varchar', length: 200, nullable: false })
  title: string;

  @Column({ type: 'text', nullable: false })
  message: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'varchar', length: 200, nullable: true })
  action_url: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  action_text: string;

  @Column({ type: 'jsonb', nullable: true })
  metadata: {
    [key: string]: any;
    // Common metadata fields
    entity_type?: string;
    entity_id?: string;
    related_notification_id?: string;
    template_id?: string;
    template_variables?: any;
    retry_count?: number;
    max_retries?: number;
    scheduled_at?: Date;
    expires_at?: Date;
    tags?: string[];
    category?: string;
    source?: string;
    severity?: 'low' | 'medium' | 'high' | 'critical';
    confidence?: number; // 0-100
    auto_resolve?: boolean;
    escalation_level?: number;
    escalation_contacts?: string[];
    acknowledgment_required?: boolean;
    acknowledgment_by?: string;
    acknowledgment_at?: Date;
  };

  @Column({ type: 'jsonb', nullable: true })
  delivery_info: {
    [key: string]: any;
    // Delivery-specific information
    recipient_email?: string;
    recipient_phone?: string;
    recipient_device_id?: string;
    webhook_url?: string;
    slack_channel?: string;
    discord_webhook?: string;
    teams_webhook?: string;
    delivery_attempts?: number;
    last_delivery_attempt?: Date;
    delivery_error?: string;
    delivery_provider?: string;
    delivery_id?: string;
    delivery_status?: string;
    delivery_timestamp?: Date;
  };

  @Column({ type: 'jsonb', nullable: true })
  context: {
    [key: string]: any;
    // Additional context data
    ip_address?: string;
    user_agent?: string;
    session_id?: string;
    request_id?: string;
    source_system?: string;
    environment?: string;
    region?: string;
    timezone?: string;
    language?: string;
    device_info?: any;
    browser_info?: any;
    location?: {
      country: string;
      region: string;
      city: string;
      latitude?: number;
      longitude?: number;
    };
  };

  @Column({ type: 'timestamp', nullable: true })
  scheduled_at: Date;

  @Column({ type: 'timestamp', nullable: true })
  sent_at: Date;

  @Column({ type: 'timestamp', nullable: true })
  delivered_at: Date;

  @Column({ type: 'timestamp', nullable: true })
  read_at: Date;

  @Column({ type: 'timestamp', nullable: true })
  expires_at: Date;

  @Column({ type: 'boolean', default: false })
  is_read: boolean;

  @Column({ type: 'boolean', default: false })
  is_acknowledged: boolean;

  @Column({ type: 'boolean', default: false })
  is_escalated: boolean;

  @Column({ type: 'text', nullable: true })
  error_message: string;

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;

  // Virtual fields
  isOverdue: boolean;
  isExpired: boolean;
  isHighPriority: boolean;
  isUrgent: boolean;
  timeToExpiry: number; // in minutes
  age: number; // in minutes

  @AfterLoad()
  setVirtualFields() {
    const now = new Date();
    
    this.isOverdue = this.scheduled_at ? this.scheduled_at < now && this.status === NotificationStatus.PENDING : false;
    this.isExpired = this.expires_at ? this.expires_at < now : false;
    this.isHighPriority = this.priority === NotificationPriority.HIGH || this.priority === NotificationPriority.URGENT || this.priority === NotificationPriority.CRITICAL;
    this.isUrgent = this.priority === NotificationPriority.URGENT || this.priority === NotificationPriority.CRITICAL;
    
    if (this.expires_at) {
      this.timeToExpiry = Math.max(0, Math.round((this.expires_at.getTime() - now.getTime()) / (1000 * 60)));
    } else {
      this.timeToExpiry = 0;
    }
    
    this.age = Math.round((now.getTime() - this.created_at.getTime()) / (1000 * 60));
  }
}
