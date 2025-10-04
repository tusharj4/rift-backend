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

export enum DashboardType {
  OVERVIEW = 'overview',
  USER_ANALYTICS = 'user_analytics',
  LISTING_ANALYTICS = 'listing_analytics',
  ORDER_ANALYTICS = 'order_analytics',
  PAYMENT_ANALYTICS = 'payment_analytics',
  SEARCH_ANALYTICS = 'search_analytics',
  REVIEW_ANALYTICS = 'review_analytics',
  MESSAGING_ANALYTICS = 'messaging_analytics',
  BUSINESS_ANALYTICS = 'business_analytics',
  CUSTOM = 'custom',
}

export enum DashboardVisibility {
  PRIVATE = 'private',
  SHARED = 'shared',
  PUBLIC = 'public',
}

export enum WidgetType {
  CHART = 'chart',
  TABLE = 'table',
  METRIC = 'metric',
  KPI = 'kpi',
  HEATMAP = 'heatmap',
  FUNNEL = 'funnel',
  COHORT = 'cohort',
  RETENTION = 'retention',
  CONVERSION = 'conversion',
  REVENUE = 'revenue',
  TRAFFIC = 'traffic',
  ENGAGEMENT = 'engagement',
}

@Entity('analytics_dashboards')
@Index(['user_id', 'created_at'])
@Index(['dashboard_type', 'is_active'])
@Index(['is_active', 'created_at'])
export class AnalyticsDashboard {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 200, nullable: false })
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'enum', enum: DashboardType, nullable: false })
  dashboard_type: DashboardType;

  @Column({ type: 'enum', enum: DashboardVisibility, default: DashboardVisibility.PRIVATE })
  visibility: DashboardVisibility;

  @Column({ type: 'uuid', nullable: true })
  user_id: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ type: 'jsonb', nullable: false })
  layout: {
    rows: number;
    columns: number;
    widgets: Array<{
      id: string;
      type: WidgetType;
      title: string;
      position: {
        row: number;
        column: number;
        width: number;
        height: number;
      };
      config: {
        [key: string]: any;
        metric_name?: string;
        chart_type?: string;
        time_range?: string;
        filters?: any;
        dimensions?: string[];
        aggregations?: string[];
        colors?: string[];
        show_legend?: boolean;
        show_tooltip?: boolean;
        show_grid?: boolean;
        show_axis?: boolean;
        min_value?: number;
        max_value?: number;
        threshold?: number;
        target_value?: number;
        format?: string;
        decimal_places?: number;
        currency?: string;
        date_format?: string;
        refresh_interval?: number;
        auto_refresh?: boolean;
      };
    }>;
  };

  @Column({ type: 'jsonb', nullable: true })
  filters: {
    [key: string]: any;
    date_range?: {
      start_date: string;
      end_date: string;
    };
    user_segments?: string[];
    device_types?: string[];
    countries?: string[];
    categories?: string[];
    statuses?: string[];
    custom_filters?: any;
  };

  @Column({ type: 'jsonb', nullable: true })
  settings: {
    [key: string]: any;
    theme?: string;
    color_scheme?: string;
    font_size?: string;
    show_titles?: boolean;
    show_descriptions?: boolean;
    show_watermarks?: boolean;
    export_enabled?: boolean;
    sharing_enabled?: boolean;
    auto_refresh?: boolean;
    refresh_interval?: number;
    timezone?: string;
    date_format?: string;
    number_format?: string;
    currency?: string;
  };

  @Column({ type: 'boolean', default: true })
  is_active: boolean;

  @Column({ type: 'boolean', default: false })
  is_default: boolean;

  @Column({ type: 'int', default: 0 })
  view_count: number;

  @Column({ type: 'int', default: 0 })
  share_count: number;

  @Column({ type: 'timestamp', nullable: true })
  last_viewed_at: Date;

  @Column({ type: 'timestamp', nullable: true })
  last_updated_at: Date;

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;

  // Virtual fields
  isRecentlyViewed: boolean;
  isPopular: boolean;
  hasRecentUpdates: boolean;

  @AfterLoad()
  setVirtualFields() {
    const now = new Date();
    const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

    this.isRecentlyViewed = this.last_viewed_at ? this.last_viewed_at > oneWeekAgo : false;
    this.isPopular = this.view_count > 100 || this.share_count > 10;
    this.hasRecentUpdates = this.last_updated_at ? this.last_updated_at > oneDayAgo : false;
  }
}
