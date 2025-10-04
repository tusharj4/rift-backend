import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
  AfterLoad,
} from 'typeorm';

export enum MetricType {
  COUNTER = 'counter',
  GAUGE = 'gauge',
  HISTOGRAM = 'histogram',
  SUMMARY = 'summary',
}

export enum MetricCategory {
  USER = 'user',
  LISTING = 'listing',
  ORDER = 'order',
  PAYMENT = 'payment',
  SEARCH = 'search',
  REVIEW = 'review',
  MESSAGING = 'messaging',
  SYSTEM = 'system',
  BUSINESS = 'business',
}

@Entity('analytics_metrics')
@Index(['metric_name', 'metric_date'])
@Index(['category', 'metric_date'])
@Index(['metric_date'])
export class AnalyticsMetric {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 100, nullable: false })
  metric_name: string;

  @Column({ type: 'enum', enum: MetricType, nullable: false })
  metric_type: MetricType;

  @Column({ type: 'enum', enum: MetricCategory, nullable: false })
  category: MetricCategory;

  @Column({ type: 'date', nullable: false })
  metric_date: Date;

  @Column({ type: 'varchar', length: 50, nullable: true })
  time_period: string; // daily, weekly, monthly, yearly

  @Column({ type: 'varchar', length: 100, nullable: true })
  dimension: string; // e.g., 'device_type', 'country', 'category'

  @Column({ type: 'varchar', length: 100, nullable: true })
  dimension_value: string; // e.g., 'mobile', 'US', 'electronics'

  @Column({ type: 'decimal', precision: 20, scale: 6, nullable: false, default: 0 })
  value: number;

  @Column({ type: 'jsonb', nullable: true })
  metadata: {
    [key: string]: any;
    // Additional metric data
    count?: number;
    sum?: number;
    min?: number;
    max?: number;
    avg?: number;
    median?: number;
    p95?: number;
    p99?: number;
    std_dev?: number;
    variance?: number;
    unique_count?: number;
    conversion_rate?: number;
    retention_rate?: number;
    churn_rate?: number;
    growth_rate?: number;
    trend?: 'up' | 'down' | 'stable';
    previous_value?: number;
    change_percentage?: number;
  };

  @Column({ type: 'jsonb', nullable: true })
  breakdown: {
    [key: string]: any;
    // Detailed breakdown of the metric
    by_hour?: { [hour: string]: number };
    by_day?: { [day: string]: number };
    by_week?: { [week: string]: number };
    by_month?: { [month: string]: number };
    by_device?: { [device: string]: number };
    by_browser?: { [browser: string]: number };
    by_country?: { [country: string]: number };
    by_city?: { [city: string]: number };
    by_source?: { [source: string]: number };
    by_medium?: { [medium: string]: number };
    by_campaign?: { [campaign: string]: number };
    by_category?: { [category: string]: number };
    by_status?: { [status: string]: number };
    by_rating?: { [rating: string]: number };
    by_price_range?: { [range: string]: number };
  };

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;

  // Virtual fields
  isCurrentPeriod: boolean;
  isPreviousPeriod: boolean;
  growthRate: number;
  trendDirection: 'up' | 'down' | 'stable';

  @AfterLoad()
  setVirtualFields() {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const yesterday = new Date(today.getTime() - 24 * 60 * 60 * 1000);

    this.isCurrentPeriod = this.metric_date.getTime() === today.getTime();
    this.isPreviousPeriod = this.metric_date.getTime() === yesterday.getTime();
    
    // Calculate growth rate if previous value exists
    if (this.metadata?.previous_value && this.metadata.previous_value > 0) {
      this.growthRate = ((this.value - this.metadata.previous_value) / this.metadata.previous_value) * 100;
    } else {
      this.growthRate = 0;
    }

    // Determine trend direction
    if (this.growthRate > 5) {
      this.trendDirection = 'up';
    } else if (this.growthRate < -5) {
      this.trendDirection = 'down';
    } else {
      this.trendDirection = 'stable';
    }
  }
}
