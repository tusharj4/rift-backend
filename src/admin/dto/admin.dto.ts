import {
  IsString,
  IsOptional,
  IsNumber,
  IsEnum,
  IsObject,
  IsArray,
  IsBoolean,
  IsUUID,
  IsDateString,
  Min,
  Max,
  ArrayMaxSize,
  ArrayMinSize,
  ValidateNested,
  IsInt,
  IsUrl,
  IsEmail,
  IsPhoneNumber,
} from 'class-validator';
import { Type, Transform } from 'class-transformer';
import {
  AdminActionType,
  AdminActionStatus,
  AdminActionPriority,
} from '../entities/admin-action.entity';
import {
  ConfigCategory,
  ConfigType,
  ConfigStatus,
} from '../entities/system-config.entity';
import {
  MonitorType,
  MonitorStatus,
  AlertLevel,
} from '../entities/system-monitor.entity';
import {
  NotificationType,
  NotificationPriority,
  NotificationStatus,
  NotificationChannel,
} from '../entities/admin-notification.entity';

// --- Admin Action DTOs ---

export class CreateAdminActionDto {
  @IsEnum(AdminActionType)
  action_type: AdminActionType;

  @IsOptional()
  @IsEnum(AdminActionPriority)
  priority?: AdminActionPriority = AdminActionPriority.NORMAL;

  @IsString()
  title: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  entity_type?: string;

  @IsOptional()
  @IsUUID()
  entity_id?: string;

  @IsOptional()
  @IsObject()
  metadata?: {
    [key: string]: any;
  };

  @IsOptional()
  @IsObject()
  context?: {
    [key: string]: any;
  };

  @IsOptional()
  @IsDateString()
  scheduled_at?: string;

  @IsOptional()
  @IsDateString()
  expires_at?: string;
}

export class UpdateAdminActionDto {
  @IsOptional()
  @IsEnum(AdminActionStatus)
  status?: AdminActionStatus;

  @IsOptional()
  @IsEnum(AdminActionPriority)
  priority?: AdminActionPriority;

  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsObject()
  metadata?: {
    [key: string]: any;
  };

  @IsOptional()
  @IsObject()
  context?: {
    [key: string]: any;
  };

  @IsOptional()
  @IsDateString()
  scheduled_at?: string;

  @IsOptional()
  @IsDateString()
  expires_at?: string;
}

export class AdminActionQueryDto {
  @IsOptional()
  @IsEnum(AdminActionType)
  action_type?: AdminActionType;

  @IsOptional()
  @IsEnum(AdminActionStatus)
  status?: AdminActionStatus;

  @IsOptional()
  @IsEnum(AdminActionPriority)
  priority?: AdminActionPriority;

  @IsOptional()
  @IsUUID()
  admin_id?: string;

  @IsOptional()
  @IsString()
  entity_type?: string;

  @IsOptional()
  @IsUUID()
  entity_id?: string;

  @IsOptional()
  @IsDateString()
  start_date?: string;

  @IsOptional()
  @IsDateString()
  end_date?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(1000)
  limit?: number = 50;

  @IsOptional()
  @IsInt()
  @Min(0)
  offset?: number = 0;

  @IsOptional()
  @IsString()
  sort_by?: string = 'created_at';

  @IsOptional()
  @IsEnum(['ASC', 'DESC'])
  sort_order?: 'ASC' | 'DESC' = 'DESC';
}

// --- System Config DTOs ---

export class CreateSystemConfigDto {
  @IsString()
  key: string;

  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsEnum(ConfigCategory)
  category: ConfigCategory;

  @IsEnum(ConfigType)
  type: ConfigType;

  @IsOptional()
  @IsEnum(ConfigStatus)
  status?: ConfigStatus = ConfigStatus.ACTIVE;

  @IsOptional()
  @IsString()
  value?: string;

  @IsOptional()
  @IsString()
  default_value?: string;

  @IsOptional()
  @IsObject()
  validation_rules?: {
    [key: string]: any;
  };

  @IsOptional()
  @IsObject()
  metadata?: {
    [key: string]: any;
  };

  @IsOptional()
  @IsString()
  environment?: string;

  @IsOptional()
  @IsBoolean()
  is_encrypted?: boolean = false;

  @IsOptional()
  @IsBoolean()
  is_readonly?: boolean = false;

  @IsOptional()
  @IsBoolean()
  is_system?: boolean = false;
}

export class UpdateSystemConfigDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsEnum(ConfigStatus)
  status?: ConfigStatus;

  @IsOptional()
  @IsString()
  value?: string;

  @IsOptional()
  @IsObject()
  validation_rules?: {
    [key: string]: any;
  };

  @IsOptional()
  @IsObject()
  metadata?: {
    [key: string]: any;
  };

  @IsOptional()
  @IsString()
  environment?: string;

  @IsOptional()
  @IsBoolean()
  is_encrypted?: boolean;

  @IsOptional()
  @IsBoolean()
  is_readonly?: boolean;
}

export class SystemConfigQueryDto {
  @IsOptional()
  @IsEnum(ConfigCategory)
  category?: ConfigCategory;

  @IsOptional()
  @IsEnum(ConfigType)
  type?: ConfigType;

  @IsOptional()
  @IsEnum(ConfigStatus)
  status?: ConfigStatus;

  @IsOptional()
  @IsString()
  environment?: string;

  @IsOptional()
  @IsBoolean()
  is_encrypted?: boolean;

  @IsOptional()
  @IsBoolean()
  is_readonly?: boolean;

  @IsOptional()
  @IsBoolean()
  is_system?: boolean;

  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(1000)
  limit?: number = 50;

  @IsOptional()
  @IsInt()
  @Min(0)
  offset?: number = 0;

  @IsOptional()
  @IsString()
  sort_by?: string = 'created_at';

  @IsOptional()
  @IsEnum(['ASC', 'DESC'])
  sort_order?: 'ASC' | 'DESC' = 'DESC';
}

// --- System Monitor DTOs ---

export class CreateSystemMonitorDto {
  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsEnum(MonitorType)
  monitor_type: MonitorType;

  @IsOptional()
  @IsString()
  endpoint?: string;

  @IsOptional()
  @IsString()
  method?: string = 'GET';

  @IsOptional()
  @IsInt()
  @Min(1000)
  @Max(300000)
  timeout_ms?: number = 5000;

  @IsOptional()
  @IsInt()
  @Min(10)
  @Max(3600)
  check_interval_seconds?: number = 60;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(10)
  retry_count?: number = 3;

  @IsOptional()
  @IsObject()
  headers?: {
    [key: string]: string;
  };

  @IsOptional()
  @IsString()
  body?: string;

  @IsOptional()
  @IsObject()
  expected_response?: {
    status_code?: number;
    content_type?: string;
    body_contains?: string;
    body_equals?: string;
    response_time_max?: number;
    headers?: {
      [key: string]: string;
    };
  };

  @IsOptional()
  @IsObject()
  alert_rules?: {
    [key: string]: any;
  };

  @IsOptional()
  @IsEnum(AlertLevel)
  alert_level?: AlertLevel = AlertLevel.INFO;

  @IsOptional()
  @IsObject()
  metadata?: {
    [key: string]: any;
  };

  @IsOptional()
  @IsBoolean()
  is_active?: boolean = true;
}

export class UpdateSystemMonitorDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  endpoint?: string;

  @IsOptional()
  @IsString()
  method?: string;

  @IsOptional()
  @IsInt()
  @Min(1000)
  @Max(300000)
  timeout_ms?: number;

  @IsOptional()
  @IsInt()
  @Min(10)
  @Max(3600)
  check_interval_seconds?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(10)
  retry_count?: number;

  @IsOptional()
  @IsObject()
  headers?: {
    [key: string]: string;
  };

  @IsOptional()
  @IsString()
  body?: string;

  @IsOptional()
  @IsObject()
  expected_response?: {
    status_code?: number;
    content_type?: string;
    body_contains?: string;
    body_equals?: string;
    response_time_max?: number;
    headers?: {
      [key: string]: string;
    };
  };

  @IsOptional()
  @IsObject()
  alert_rules?: {
    [key: string]: any;
  };

  @IsOptional()
  @IsEnum(AlertLevel)
  alert_level?: AlertLevel;

  @IsOptional()
  @IsObject()
  metadata?: {
    [key: string]: any;
  };

  @IsOptional()
  @IsBoolean()
  is_active?: boolean;

  @IsOptional()
  @IsBoolean()
  is_paused?: boolean;
}

export class SystemMonitorQueryDto {
  @IsOptional()
  @IsEnum(MonitorType)
  monitor_type?: MonitorType;

  @IsOptional()
  @IsEnum(MonitorStatus)
  status?: MonitorStatus;

  @IsOptional()
  @IsEnum(AlertLevel)
  alert_level?: AlertLevel;

  @IsOptional()
  @IsBoolean()
  is_active?: boolean;

  @IsOptional()
  @IsBoolean()
  is_paused?: boolean;

  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(1000)
  limit?: number = 50;

  @IsOptional()
  @IsInt()
  @Min(0)
  offset?: number = 0;

  @IsOptional()
  @IsString()
  sort_by?: string = 'created_at';

  @IsOptional()
  @IsEnum(['ASC', 'DESC'])
  sort_order?: 'ASC' | 'DESC' = 'DESC';
}

// --- Admin Notification DTOs ---

export class CreateAdminNotificationDto {
  @IsEnum(NotificationType)
  type: NotificationType;

  @IsOptional()
  @IsEnum(NotificationPriority)
  priority?: NotificationPriority = NotificationPriority.NORMAL;

  @IsEnum(NotificationChannel)
  channel: NotificationChannel;

  @IsOptional()
  @IsUUID()
  admin_id?: string;

  @IsString()
  title: string;

  @IsString()
  message: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsUrl()
  action_url?: string;

  @IsOptional()
  @IsString()
  action_text?: string;

  @IsOptional()
  @IsObject()
  metadata?: {
    [key: string]: any;
  };

  @IsOptional()
  @IsObject()
  delivery_info?: {
    [key: string]: any;
  };

  @IsOptional()
  @IsObject()
  context?: {
    [key: string]: any;
  };

  @IsOptional()
  @IsDateString()
  scheduled_at?: string;

  @IsOptional()
  @IsDateString()
  expires_at?: string;
}

export class UpdateAdminNotificationDto {
  @IsOptional()
  @IsEnum(NotificationStatus)
  status?: NotificationStatus;

  @IsOptional()
  @IsEnum(NotificationPriority)
  priority?: NotificationPriority;

  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsString()
  message?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsUrl()
  action_url?: string;

  @IsOptional()
  @IsString()
  action_text?: string;

  @IsOptional()
  @IsObject()
  metadata?: {
    [key: string]: any;
  };

  @IsOptional()
  @IsObject()
  delivery_info?: {
    [key: string]: any;
  };

  @IsOptional()
  @IsObject()
  context?: {
    [key: string]: any;
  };

  @IsOptional()
  @IsDateString()
  scheduled_at?: string;

  @IsOptional()
  @IsDateString()
  expires_at?: string;

  @IsOptional()
  @IsBoolean()
  is_read?: boolean;

  @IsOptional()
  @IsBoolean()
  is_acknowledged?: boolean;
}

export class AdminNotificationQueryDto {
  @IsOptional()
  @IsEnum(NotificationType)
  type?: NotificationType;

  @IsOptional()
  @IsEnum(NotificationPriority)
  priority?: NotificationPriority;

  @IsOptional()
  @IsEnum(NotificationStatus)
  status?: NotificationStatus;

  @IsOptional()
  @IsEnum(NotificationChannel)
  channel?: NotificationChannel;

  @IsOptional()
  @IsUUID()
  admin_id?: string;

  @IsOptional()
  @IsBoolean()
  is_read?: boolean;

  @IsOptional()
  @IsBoolean()
  is_acknowledged?: boolean;

  @IsOptional()
  @IsBoolean()
  is_escalated?: boolean;

  @IsOptional()
  @IsDateString()
  start_date?: string;

  @IsOptional()
  @IsDateString()
  end_date?: string;

  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(1000)
  limit?: number = 50;

  @IsOptional()
  @IsInt()
  @Min(0)
  offset?: number = 0;

  @IsOptional()
  @IsString()
  sort_by?: string = 'created_at';

  @IsOptional()
  @IsEnum(['ASC', 'DESC'])
  sort_order?: 'ASC' | 'DESC' = 'DESC';
}

// --- Response DTOs ---

export class AdminActionResponseDto {
  id: string;
  action_type: AdminActionType;
  status: AdminActionStatus;
  priority: AdminActionPriority;
  admin_id: string;
  title: string;
  description?: string;
  entity_type?: string;
  entity_id?: string;
  metadata?: any;
  context?: any;
  scheduled_at?: Date;
  started_at?: Date;
  completed_at?: Date;
  expires_at?: Date;
  created_at: Date;
  updated_at: Date;
  isOverdue: boolean;
  isExpired: boolean;
  duration: number;
  isHighPriority: boolean;
  isUrgent: boolean;
}

export class SystemConfigResponseDto {
  id: string;
  key: string;
  name: string;
  description?: string;
  category: ConfigCategory;
  type: ConfigType;
  status: ConfigStatus;
  value?: string;
  default_value?: string;
  validation_rules?: any;
  metadata?: any;
  updated_by?: string;
  last_updated_at?: Date;
  version: number;
  is_encrypted: boolean;
  is_readonly: boolean;
  is_system: boolean;
  environment?: string;
  created_at: Date;
  updated_at: Date;
  isModified: boolean;
  isDefault: boolean;
  isSensitive: boolean;
  hasValidationErrors: boolean;
}

export class SystemMonitorResponseDto {
  id: string;
  name: string;
  description?: string;
  monitor_type: MonitorType;
  status: MonitorStatus;
  endpoint?: string;
  method?: string;
  timeout_ms: number;
  check_interval_seconds: number;
  retry_count: number;
  headers?: any;
  body?: string;
  expected_response?: any;
  alert_rules?: any;
  alert_level: AlertLevel;
  metrics?: any;
  metadata?: any;
  last_check?: Date;
  last_success?: Date;
  last_failure?: Date;
  next_check?: Date;
  is_active: boolean;
  is_paused: boolean;
  last_error?: string;
  consecutive_failures: number;
  consecutive_successes: number;
  created_at: Date;
  updated_at: Date;
  isHealthy: boolean;
  isUnhealthy: boolean;
  isOverdue: boolean;
  uptimePercentage: number;
  averageResponseTime: number;
  needsAttention: boolean;
}

export class AdminNotificationResponseDto {
  id: string;
  type: NotificationType;
  priority: NotificationPriority;
  status: NotificationStatus;
  channel: NotificationChannel;
  admin_id?: string;
  title: string;
  message: string;
  description?: string;
  action_url?: string;
  action_text?: string;
  metadata?: any;
  delivery_info?: any;
  context?: any;
  scheduled_at?: Date;
  sent_at?: Date;
  delivered_at?: Date;
  read_at?: Date;
  expires_at?: Date;
  is_read: boolean;
  is_acknowledged: boolean;
  is_escalated: boolean;
  error_message?: string;
  created_at: Date;
  updated_at: Date;
  isOverdue: boolean;
  isExpired: boolean;
  isHighPriority: boolean;
  isUrgent: boolean;
  timeToExpiry: number;
  age: number;
}

// --- Dashboard DTOs ---

export class AdminDashboardStatsDto {
  total_users: number;
  active_users: number;
  total_listings: number;
  active_listings: number;
  total_orders: number;
  pending_orders: number;
  total_revenue: number;
  system_health: string;
  pending_actions: number;
  critical_alerts: number;
  unread_notifications: number;
  system_uptime: number;
}

export class SystemHealthDto {
  status: 'healthy' | 'warning' | 'critical';
  services: Array<{
    name: string;
    status: string;
    response_time?: number;
    last_check?: Date;
  }>;
  database: {
    status: string;
    connections: number;
    response_time: number;
  };
  storage: {
    status: string;
    used_space: number;
    total_space: number;
    usage_percentage: number;
  };
  performance: {
    cpu_usage: number;
    memory_usage: number;
    disk_usage: number;
    load_average: number;
  };
  alerts: Array<{
    level: string;
    message: string;
    timestamp: Date;
  }>;
}

export class AdminReportDto {
  report_type: string;
  title: string;
  description?: string;
  parameters: {
    [key: string]: any;
  };
  generated_at: Date;
  generated_by: string;
  file_url?: string;
  status: 'pending' | 'generating' | 'completed' | 'failed';
  expires_at?: Date;
}
