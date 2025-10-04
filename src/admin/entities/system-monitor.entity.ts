import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
  AfterLoad,
} from 'typeorm';

export enum MonitorType {
  SYSTEM = 'system',
  DATABASE = 'database',
  API = 'api',
  SERVICE = 'service',
  EXTERNAL = 'external',
  CUSTOM = 'custom',
}

export enum MonitorStatus {
  HEALTHY = 'healthy',
  WARNING = 'warning',
  CRITICAL = 'critical',
  UNKNOWN = 'unknown',
  MAINTENANCE = 'maintenance',
}

export enum AlertLevel {
  INFO = 'info',
  WARNING = 'warning',
  ERROR = 'error',
  CRITICAL = 'critical',
  EMERGENCY = 'emergency',
}

@Entity('system_monitors')
@Index(['monitor_type', 'status'])
@Index(['status', 'last_check'])
@Index(['alert_level', 'created_at'])
@Index(['created_at'])
export class SystemMonitor {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 100, nullable: false })
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'enum', enum: MonitorType, nullable: false })
  monitor_type: MonitorType;

  @Column({ type: 'enum', enum: MonitorStatus, default: MonitorStatus.UNKNOWN })
  status: MonitorStatus;

  @Column({ type: 'varchar', length: 200, nullable: true })
  endpoint: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  method: string; // GET, POST, etc.

  @Column({ type: 'int', default: 5000 })
  timeout_ms: number;

  @Column({ type: 'int', default: 60 })
  check_interval_seconds: number;

  @Column({ type: 'int', default: 3 })
  retry_count: number;

  @Column({ type: 'jsonb', nullable: true })
  headers: {
    [key: string]: string;
  };

  @Column({ type: 'text', nullable: true })
  body: string;

  @Column({ type: 'jsonb', nullable: true })
  expected_response: {
    status_code?: number;
    content_type?: string;
    body_contains?: string;
    body_equals?: string;
    response_time_max?: number;
    headers?: {
      [key: string]: string;
    };
  };

  @Column({ type: 'jsonb', nullable: true })
  alert_rules: {
    [key: string]: any;
    // Alert conditions
    response_time_threshold?: number;
    error_rate_threshold?: number;
    availability_threshold?: number;
    consecutive_failures?: number;
    custom_conditions?: any[];
  };

  @Column({ type: 'enum', enum: AlertLevel, default: AlertLevel.INFO })
  alert_level: AlertLevel;

  @Column({ type: 'jsonb', nullable: true })
  metrics: {
    [key: string]: any;
    // Performance metrics
    response_time?: number;
    response_time_avg?: number;
    response_time_min?: number;
    response_time_max?: number;
    success_rate?: number;
    error_rate?: number;
    availability?: number;
    uptime?: number;
    last_success?: Date;
    last_failure?: Date;
    consecutive_successes?: number;
    consecutive_failures?: number;
    total_checks?: number;
    total_successes?: number;
    total_failures?: number;
  };

  @Column({ type: 'jsonb', nullable: true })
  metadata: {
    [key: string]: any;
    // Additional metadata
    tags?: string[];
    environment?: string;
    region?: string;
    team?: string;
    owner?: string;
    documentation_url?: string;
    runbook_url?: string;
    escalation_contacts?: string[];
    maintenance_window?: {
      start: string;
      end: string;
      timezone: string;
    };
    dependencies?: string[];
    related_monitors?: string[];
  };

  @Column({ type: 'timestamp', nullable: true })
  last_check: Date;

  @Column({ type: 'timestamp', nullable: true })
  last_success: Date;

  @Column({ type: 'timestamp', nullable: true })
  last_failure: Date;

  @Column({ type: 'timestamp', nullable: true })
  next_check: Date;

  @Column({ type: 'boolean', default: true })
  is_active: boolean;

  @Column({ type: 'boolean', default: false })
  is_paused: boolean;

  @Column({ type: 'text', nullable: true })
  last_error: string;

  @Column({ type: 'int', default: 0 })
  consecutive_failures: number;

  @Column({ type: 'int', default: 0 })
  consecutive_successes: number;

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;

  // Virtual fields
  isHealthy: boolean;
  isUnhealthy: boolean;
  isOverdue: boolean;
  uptimePercentage: number;
  averageResponseTime: number;
  needsAttention: boolean;

  @AfterLoad()
  setVirtualFields() {
    const now = new Date();
    
    this.isHealthy = this.status === MonitorStatus.HEALTHY;
    this.isUnhealthy = this.status === MonitorStatus.CRITICAL || this.status === MonitorStatus.WARNING;
    this.isOverdue = this.next_check ? this.next_check < now : false;
    
    if (this.metrics) {
      this.uptimePercentage = this.metrics.uptime || 0;
      this.averageResponseTime = this.metrics.response_time_avg || 0;
    } else {
      this.uptimePercentage = 0;
      this.averageResponseTime = 0;
    }
    
    this.needsAttention = this.isUnhealthy || this.isOverdue || this.consecutive_failures > 0;
  }
}
