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

export enum ConfigCategory {
  GENERAL = 'general',
  SECURITY = 'security',
  PAYMENT = 'payment',
  NOTIFICATION = 'notification',
  ANALYTICS = 'analytics',
  MAINTENANCE = 'maintenance',
  FEATURES = 'features',
  INTEGRATIONS = 'integrations',
  APPEARANCE = 'appearance',
  PERFORMANCE = 'performance',
  COMPLIANCE = 'compliance',
  BACKUP = 'backup',
  MONITORING = 'monitoring',
}

export enum ConfigType {
  STRING = 'string',
  NUMBER = 'number',
  BOOLEAN = 'boolean',
  JSON = 'json',
  ARRAY = 'array',
  OBJECT = 'object',
  ENCRYPTED = 'encrypted',
  SECRET = 'secret',
}

export enum ConfigStatus {
  ACTIVE = 'active',
  INACTIVE = 'inactive',
  DEPRECATED = 'deprecated',
  EXPERIMENTAL = 'experimental',
}

@Entity('system_configs')
@Index(['category', 'status'])
@Index(['key', 'status'])
@Index(['status', 'updated_at'])
@Index(['created_at'])
export class SystemConfig {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 100, unique: true, nullable: false })
  key: string;

  @Column({ type: 'varchar', length: 200, nullable: false })
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'enum', enum: ConfigCategory, nullable: false })
  category: ConfigCategory;

  @Column({ type: 'enum', enum: ConfigType, nullable: false })
  type: ConfigType;

  @Column({ type: 'enum', enum: ConfigStatus, default: ConfigStatus.ACTIVE })
  status: ConfigStatus;

  @Column({ type: 'text', nullable: true })
  value: string;

  @Column({ type: 'text', nullable: true })
  default_value: string;

  @Column({ type: 'jsonb', nullable: true })
  validation_rules: {
    [key: string]: any;
    // Common validation rules
    required?: boolean;
    min_length?: number;
    max_length?: number;
    min_value?: number;
    max_value?: number;
    pattern?: string;
    enum_values?: any[];
    custom_validator?: string;
    depends_on?: string[];
    conflicts_with?: string[];
    allowed_values?: any[];
    forbidden_values?: any[];
  };

  @Column({ type: 'jsonb', nullable: true })
  metadata: {
    [key: string]: any;
    // Additional metadata
    version?: string;
    last_modified_by?: string;
    change_reason?: string;
    impact_assessment?: string;
    rollback_plan?: string;
    documentation_url?: string;
    example_value?: any;
    related_configs?: string[];
    environment_specific?: boolean;
    sensitive?: boolean;
    audit_required?: boolean;
    approval_required?: boolean;
    tags?: string[];
    deprecated_since?: Date;
    removal_date?: Date;
    migration_path?: string;
  };

  @Column({ type: 'uuid', nullable: true })
  updated_by: string;

  @ManyToOne(() => User, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'updated_by' })
  updater: User;

  @Column({ type: 'timestamp', nullable: true })
  last_updated_at: Date;

  @Column({ type: 'int', default: 0 })
  version: number;

  @Column({ type: 'boolean', default: false })
  is_encrypted: boolean;

  @Column({ type: 'boolean', default: false })
  is_readonly: boolean;

  @Column({ type: 'boolean', default: false })
  is_system: boolean;

  @Column({ type: 'varchar', length: 50, nullable: true })
  environment: string; // e.g., 'development', 'staging', 'production'

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;

  // Virtual fields
  isModified: boolean;
  isDefault: boolean;
  isSensitive: boolean;
  hasValidationErrors: boolean;

  @AfterLoad()
  setVirtualFields() {
    this.isModified = this.value !== this.default_value;
    this.isDefault = this.value === this.default_value;
    this.isSensitive = this.type === ConfigType.ENCRYPTED || this.type === ConfigType.SECRET || this.metadata?.sensitive === true;
    this.hasValidationErrors = false; // Would be calculated based on validation rules
  }
}
