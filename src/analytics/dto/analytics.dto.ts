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
  IsDecimal,
} from 'class-validator';
import { Type, Transform } from 'class-transformer';
import {
  AnalyticsEventType,
  AnalyticsEventCategory,
} from '../entities/analytics-event.entity';
import {
  MetricType,
  MetricCategory,
} from '../entities/analytics-metric.entity';
import {
  DashboardType,
  DashboardVisibility,
  WidgetType,
} from '../entities/analytics-dashboard.entity';

// --- Event Tracking DTOs ---

export class TrackEventDto {
  @IsEnum(AnalyticsEventType)
  event_type: AnalyticsEventType;

  @IsEnum(AnalyticsEventCategory)
  category: AnalyticsEventCategory;

  @IsOptional()
  @IsUUID()
  user_id?: string;

  @IsOptional()
  @IsString()
  entity_type?: string;

  @IsOptional()
  @IsUUID()
  entity_id?: string;

  @IsOptional()
  @IsString()
  session_id?: string;

  @IsOptional()
  @IsString()
  ip_address?: string;

  @IsOptional()
  @IsString()
  user_agent?: string;

  @IsOptional()
  @IsString()
  referrer?: string;

  @IsOptional()
  @IsString()
  device_type?: string;

  @IsOptional()
  @IsString()
  browser?: string;

  @IsOptional()
  @IsString()
  os?: string;

  @IsOptional()
  @IsString()
  country?: string;

  @IsOptional()
  @IsString()
  city?: string;

  @IsOptional()
  @IsString()
  state?: string;

  @IsOptional()
  @IsNumber()
  @Transform(({ value }) => parseFloat(value))
  latitude?: number;

  @IsOptional()
  @IsNumber()
  @Transform(({ value }) => parseFloat(value))
  longitude?: number;

  @IsOptional()
  @IsObject()
  properties?: {
    [key: string]: any;
  };

  @IsOptional()
  @IsObject()
  context?: {
    [key: string]: any;
  };
}

export class EventQueryDto {
  @IsOptional()
  @IsEnum(AnalyticsEventType)
  event_type?: AnalyticsEventType;

  @IsOptional()
  @IsEnum(AnalyticsEventCategory)
  category?: AnalyticsEventCategory;

  @IsOptional()
  @IsUUID()
  user_id?: string;

  @IsOptional()
  @IsString()
  entity_type?: string;

  @IsOptional()
  @IsUUID()
  entity_id?: string;

  @IsOptional()
  @IsString()
  session_id?: string;

  @IsOptional()
  @IsDateString()
  start_date?: string;

  @IsOptional()
  @IsDateString()
  end_date?: string;

  @IsOptional()
  @IsString()
  time_period?: string; // daily, weekly, monthly

  @IsOptional()
  @IsString()
  dimension?: string;

  @IsOptional()
  @IsString()
  dimension_value?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(1000)
  limit?: number = 100;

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

// --- Metrics DTOs ---

export class CreateMetricDto {
  @IsString()
  metric_name: string;

  @IsEnum(MetricType)
  metric_type: MetricType;

  @IsEnum(MetricCategory)
  category: MetricCategory;

  @IsDateString()
  metric_date: string;

  @IsOptional()
  @IsString()
  time_period?: string;

  @IsOptional()
  @IsString()
  dimension?: string;

  @IsOptional()
  @IsString()
  dimension_value?: string;

  @IsNumber()
  @Transform(({ value }) => parseFloat(value))
  value: number;

  @IsOptional()
  @IsObject()
  metadata?: {
    [key: string]: any;
  };

  @IsOptional()
  @IsObject()
  breakdown?: {
    [key: string]: any;
  };
}

export class MetricQueryDto {
  @IsOptional()
  @IsString()
  metric_name?: string;

  @IsOptional()
  @IsEnum(MetricType)
  metric_type?: MetricType;

  @IsOptional()
  @IsEnum(MetricCategory)
  category?: MetricCategory;

  @IsOptional()
  @IsDateString()
  start_date?: string;

  @IsOptional()
  @IsDateString()
  end_date?: string;

  @IsOptional()
  @IsString()
  time_period?: string;

  @IsOptional()
  @IsString()
  dimension?: string;

  @IsOptional()
  @IsString()
  dimension_value?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(1000)
  limit?: number = 100;

  @IsOptional()
  @IsInt()
  @Min(0)
  offset?: number = 0;

  @IsOptional()
  @IsString()
  sort_by?: string = 'metric_date';

  @IsOptional()
  @IsEnum(['ASC', 'DESC'])
  sort_order?: 'ASC' | 'DESC' = 'DESC';
}

// --- Dashboard DTOs ---

export class CreateDashboardDto {
  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsEnum(DashboardType)
  dashboard_type: DashboardType;

  @IsOptional()
  @IsEnum(DashboardVisibility)
  visibility?: DashboardVisibility = DashboardVisibility.PRIVATE;

  @IsObject()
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
      };
    }>;
  };

  @IsOptional()
  @IsObject()
  filters?: {
    [key: string]: any;
  };

  @IsOptional()
  @IsObject()
  settings?: {
    [key: string]: any;
  };
}

export class UpdateDashboardDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsEnum(DashboardVisibility)
  visibility?: DashboardVisibility;

  @IsOptional()
  @IsObject()
  layout?: {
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
      };
    }>;
  };

  @IsOptional()
  @IsObject()
  filters?: {
    [key: string]: any;
  };

  @IsOptional()
  @IsObject()
  settings?: {
    [key: string]: any;
  };

  @IsOptional()
  @IsBoolean()
  is_active?: boolean;

  @IsOptional()
  @IsBoolean()
  is_default?: boolean;
}

export class DashboardQueryDto {
  @IsOptional()
  @IsEnum(DashboardType)
  dashboard_type?: DashboardType;

  @IsOptional()
  @IsEnum(DashboardVisibility)
  visibility?: DashboardVisibility;

  @IsOptional()
  @IsBoolean()
  is_active?: boolean;

  @IsOptional()
  @IsBoolean()
  is_default?: boolean;

  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 20;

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

// --- Analytics Response DTOs ---

export class EventResponseDto {
  id: string;
  event_type: AnalyticsEventType;
  category: AnalyticsEventCategory;
  user_id?: string;
  entity_type?: string;
  entity_id?: string;
  session_id?: string;
  ip_address?: string;
  user_agent?: string;
  referrer?: string;
  device_type?: string;
  browser?: string;
  os?: string;
  country?: string;
  city?: string;
  state?: string;
  latitude?: number;
  longitude?: number;
  properties?: any;
  context?: any;
  event_timestamp: Date;
  created_at: Date;
  updated_at: Date;
  isRecent: boolean;
  isToday: boolean;
  isThisWeek: boolean;
  isThisMonth: boolean;
}

export class MetricResponseDto {
  id: string;
  metric_name: string;
  metric_type: MetricType;
  category: MetricCategory;
  metric_date: Date;
  time_period?: string;
  dimension?: string;
  dimension_value?: string;
  value: number;
  metadata?: any;
  breakdown?: any;
  created_at: Date;
  updated_at: Date;
  isCurrentPeriod: boolean;
  isPreviousPeriod: boolean;
  growthRate: number;
  trendDirection: 'up' | 'down' | 'stable';
}

export class DashboardResponseDto {
  id: string;
  name: string;
  description?: string;
  dashboard_type: DashboardType;
  visibility: DashboardVisibility;
  user_id?: string;
  layout: any;
  filters?: any;
  settings?: any;
  is_active: boolean;
  is_default: boolean;
  view_count: number;
  share_count: number;
  last_viewed_at?: Date;
  last_updated_at?: Date;
  created_at: Date;
  updated_at: Date;
  isRecentlyViewed: boolean;
  isPopular: boolean;
  hasRecentUpdates: boolean;
}

// --- Analytics Summary DTOs ---

export class AnalyticsSummaryDto {
  total_events: number;
  unique_users: number;
  active_sessions: number;
  conversion_rate: number;
  bounce_rate: number;
  average_session_duration: number;
  top_events: Array<{
    event_type: string;
    count: number;
    percentage: number;
  }>;
  top_pages: Array<{
    page: string;
    views: number;
    unique_views: number;
  }>;
  top_countries: Array<{
    country: string;
    users: number;
    percentage: number;
  }>;
  top_devices: Array<{
    device_type: string;
    count: number;
    percentage: number;
  }>;
  top_browsers: Array<{
    browser: string;
    count: number;
    percentage: number;
  }>;
  revenue_metrics: {
    total_revenue: number;
    average_order_value: number;
    revenue_per_user: number;
    revenue_growth: number;
  };
  user_metrics: {
    new_users: number;
    returning_users: number;
    user_retention_rate: number;
    user_churn_rate: number;
  };
  listing_metrics: {
    total_listings: number;
    active_listings: number;
    listing_views: number;
    listing_conversion_rate: number;
  };
  order_metrics: {
    total_orders: number;
    completed_orders: number;
    cancelled_orders: number;
    order_conversion_rate: number;
  };
  search_metrics: {
    total_searches: number;
    unique_searchers: number;
    average_search_results: number;
    search_conversion_rate: number;
  };
  review_metrics: {
    total_reviews: number;
    average_rating: number;
    review_response_rate: number;
    helpful_reviews_percentage: number;
  };
}

export class TimeSeriesDataDto {
  period: string;
  value: number;
  previous_value?: number;
  growth_rate?: number;
  trend: 'up' | 'down' | 'stable';
  metadata?: any;
}

export class FunnelAnalysisDto {
  step_name: string;
  step_order: number;
  users_entered: number;
  users_completed: number;
  conversion_rate: number;
  drop_off_rate: number;
  average_time_to_complete?: number;
}

export class CohortAnalysisDto {
  cohort_period: string;
  cohort_size: number;
  retention_rates: Array<{
    period: number;
    retention_rate: number;
    users_retained: number;
  }>;
  average_retention_rate: number;
  lifetime_value: number;
}

export class HeatmapDataDto {
  x: string;
  y: string;
  value: number;
  intensity: number;
  metadata?: any;
}

// --- Export DTOs ---

export class ExportAnalyticsDto {
  @IsEnum(['csv', 'json', 'xlsx', 'pdf'])
  format: 'csv' | 'json' | 'xlsx' | 'pdf';

  @IsOptional()
  @IsDateString()
  start_date?: string;

  @IsOptional()
  @IsDateString()
  end_date?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  metrics?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  dimensions?: string[];

  @IsOptional()
  @IsObject()
  filters?: {
    [key: string]: any;
  };
}

export class AnalyticsExportResponseDto {
  export_id: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  download_url?: string;
  expires_at?: Date;
  file_size?: number;
  record_count?: number;
  created_at: Date;
}
