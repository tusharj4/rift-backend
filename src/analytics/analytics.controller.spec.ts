import { Test, TestingModule } from '@nestjs/testing';
import { AnalyticsController } from './analytics.controller';
import { AnalyticsService } from './analytics.service';
import { UserRole } from '../database/entities/user.entity';
import {
  TrackEventDto,
  EventQueryDto,
  CreateMetricDto,
  MetricQueryDto,
  CreateDashboardDto,
  UpdateDashboardDto,
  DashboardQueryDto,
  EventResponseDto,
  MetricResponseDto,
  DashboardResponseDto,
  AnalyticsSummaryDto,
  TimeSeriesDataDto,
  FunnelAnalysisDto,
  CohortAnalysisDto,
  HeatmapDataDto,
  ExportAnalyticsDto,
  AnalyticsExportResponseDto,
} from './dto/analytics.dto';
import { AnalyticsEventType, AnalyticsEventCategory } from './entities/analytics-event.entity';
import { MetricType, MetricCategory } from './entities/analytics-metric.entity';
import { DashboardType, DashboardVisibility } from './entities/analytics-dashboard.entity';
import { NotFoundException, BadRequestException } from '@nestjs/common';

// Mock data
const mockUser = { id: 'user-1', email: 'test@example.com', roles: [UserRole.ADMIN] };

const mockEventResponse: EventResponseDto = {
  id: 'event-1',
  event_type: AnalyticsEventType.USER_LOGIN,
  category: AnalyticsEventCategory.USER,
  user_id: 'user-1',
  entity_type: 'user',
  entity_id: 'user-1',
  session_id: 'session-1',
  ip_address: '192.168.1.1',
  user_agent: 'Mozilla/5.0',
  referrer: 'https://google.com',
  device_type: 'desktop',
  browser: 'Chrome',
  os: 'Windows',
  country: 'India',
  city: 'Bangalore',
  state: 'Karnataka',
  latitude: 12.9716,
  longitude: 77.5946,
  properties: { page_url: '/dashboard' },
  context: { source: 'direct' },
  event_timestamp: new Date(),
  created_at: new Date(),
  updated_at: new Date(),
  isRecent: true,
  isToday: true,
  isThisWeek: true,
  isThisMonth: true,
};

const mockMetricResponse: MetricResponseDto = {
  id: 'metric-1',
  metric_name: 'user_logins',
  metric_type: MetricType.COUNTER,
  category: MetricCategory.USER,
  metric_date: new Date(),
  time_period: 'daily',
  dimension: 'device_type',
  dimension_value: 'desktop',
  value: 100,
  metadata: { previous_value: 90, growth_rate: 11.11 },
  breakdown: { by_hour: { '09': 10, '10': 15 } },
  created_at: new Date(),
  updated_at: new Date(),
  isCurrentPeriod: true,
  isPreviousPeriod: false,
  growthRate: 11.11,
  trendDirection: 'up',
};

const mockDashboardResponse: DashboardResponseDto = {
  id: 'dashboard-1',
  name: 'User Analytics Dashboard',
  description: 'Dashboard for user analytics',
  dashboard_type: DashboardType.USER_ANALYTICS,
  visibility: DashboardVisibility.PRIVATE,
  user_id: 'user-1',
  layout: {
    rows: 2,
    columns: 2,
    widgets: [
      {
        id: 'widget-1',
        type: 'chart',
        title: 'User Logins',
        position: { row: 0, column: 0, width: 1, height: 1 },
        config: { metric_name: 'user_logins' },
      },
    ],
  },
  filters: { date_range: { start_date: '2024-01-01', end_date: '2024-01-31' } },
  settings: { theme: 'light' },
  is_active: true,
  is_default: false,
  view_count: 10,
  share_count: 0,
  last_viewed_at: new Date(),
  last_updated_at: new Date(),
  created_at: new Date(),
  updated_at: new Date(),
  isRecentlyViewed: true,
  isPopular: false,
  hasRecentUpdates: true,
};

const mockAnalyticsSummary: AnalyticsSummaryDto = {
  total_events: 1000,
  unique_users: 100,
  active_sessions: 50,
  conversion_rate: 5.5,
  bounce_rate: 2.1,
  average_session_duration: 300,
  top_events: [
    { event_type: 'user_login', count: 500, percentage: 50 },
    { event_type: 'listing_viewed', count: 300, percentage: 30 },
  ],
  top_pages: [
    { page: '/dashboard', views: 200, unique_views: 150 },
    { page: '/listings', views: 150, unique_views: 100 },
  ],
  top_countries: [
    { country: 'India', users: 80, percentage: 80 },
    { country: 'US', users: 20, percentage: 20 },
  ],
  top_devices: [
    { device_type: 'desktop', count: 600, percentage: 60 },
    { device_type: 'mobile', count: 400, percentage: 40 },
  ],
  top_browsers: [
    { browser: 'Chrome', count: 700, percentage: 70 },
    { browser: 'Firefox', count: 300, percentage: 30 },
  ],
  revenue_metrics: {
    total_revenue: 10000,
    average_order_value: 100,
    revenue_per_user: 100,
    revenue_growth: 10,
  },
  user_metrics: {
    new_users: 20,
    returning_users: 80,
    user_retention_rate: 80,
    user_churn_rate: 5,
  },
  listing_metrics: {
    total_listings: 500,
    active_listings: 450,
    listing_views: 2000,
    listing_conversion_rate: 2.5,
  },
  order_metrics: {
    total_orders: 100,
    completed_orders: 90,
    cancelled_orders: 10,
    order_conversion_rate: 90,
  },
  search_metrics: {
    total_searches: 300,
    unique_searchers: 150,
    average_search_results: 20,
    search_conversion_rate: 15,
  },
  review_metrics: {
    total_reviews: 200,
    average_rating: 4.2,
    review_response_rate: 80,
    helpful_reviews_percentage: 75,
  },
};

const mockTimeSeriesData: TimeSeriesDataDto[] = [
  {
    period: '2024-01-01',
    value: 100,
    previous_value: 90,
    growth_rate: 11.11,
    trend: 'up',
    metadata: {},
  },
  {
    period: '2024-01-02',
    value: 110,
    previous_value: 100,
    growth_rate: 10,
    trend: 'up',
    metadata: {},
  },
];

const mockFunnelAnalysis: FunnelAnalysisDto[] = [
  {
    step_name: 'user_registration',
    step_order: 1,
    users_entered: 100,
    users_completed: 100,
    conversion_rate: 100,
    drop_off_rate: 0,
    average_time_to_complete: 60,
  },
  {
    step_name: 'user_login',
    step_order: 2,
    users_entered: 80,
    users_completed: 80,
    conversion_rate: 80,
    drop_off_rate: 20,
    average_time_to_complete: 30,
  },
];

const mockCohortAnalysis: CohortAnalysisDto[] = [
  {
    cohort_period: '2024-01',
    cohort_size: 100,
    retention_rates: [
      { period: 1, retention_rate: 80, users_retained: 80 },
      { period: 2, retention_rate: 60, users_retained: 60 },
    ],
    average_retention_rate: 70,
    lifetime_value: 150,
  },
];

const mockHeatmapData: HeatmapDataDto[] = [
  {
    x: 'desktop',
    y: 'Chrome',
    value: 100,
    intensity: 80,
    metadata: {},
  },
  {
    x: 'mobile',
    y: 'Safari',
    value: 50,
    intensity: 40,
    metadata: {},
  },
];

const mockExportResponse: AnalyticsExportResponseDto = {
  export_id: 'export-123',
  status: 'pending',
  expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000),
  created_at: new Date(),
};

describe('AnalyticsController', () => {
  let controller: AnalyticsController;
  let analyticsService: AnalyticsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AnalyticsController],
      providers: [
        {
          provide: AnalyticsService,
          useValue: {
            trackEvent: jest.fn(),
            getEvents: jest.fn(),
            getEventCount: jest.fn(),
            createMetric: jest.fn(),
            getMetrics: jest.fn(),
            getMetricById: jest.fn(),
            updateMetric: jest.fn(),
            deleteMetric: jest.fn(),
            createDashboard: jest.fn(),
            getDashboards: jest.fn(),
            getDashboardById: jest.fn(),
            updateDashboard: jest.fn(),
            deleteDashboard: jest.fn(),
            getAnalyticsSummary: jest.fn(),
            getTimeSeriesData: jest.fn(),
            getFunnelAnalysis: jest.fn(),
            getCohortAnalysis: jest.fn(),
            getHeatmapData: jest.fn(),
            exportAnalytics: jest.fn(),
            healthCheck: jest.fn(),
          },
        },
      ],
    }).compile();

    controller = module.get<AnalyticsController>(AnalyticsController);
    analyticsService = module.get<AnalyticsService>(AnalyticsService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('trackEvent', () => {
    it('should track an event successfully', async () => {
      const trackEventDto: TrackEventDto = {
        event_type: AnalyticsEventType.USER_LOGIN,
        category: AnalyticsEventCategory.USER,
        properties: { page_url: '/dashboard' },
      };

      jest.spyOn(analyticsService, 'trackEvent').mockResolvedValue(mockEventResponse);

      const result = await controller.trackEvent(trackEventDto, { user: mockUser });

      expect(result).toEqual(mockEventResponse);
      expect(analyticsService.trackEvent).toHaveBeenCalledWith({
        ...trackEventDto,
        user_id: 'user-1',
      });
    });
  });

  describe('getEvents', () => {
    it('should get events successfully', async () => {
      const queryDto: EventQueryDto = {
        event_type: AnalyticsEventType.USER_LOGIN,
        limit: 10,
        offset: 0,
      };

      jest.spyOn(analyticsService, 'getEvents').mockResolvedValue([mockEventResponse]);

      const result = await controller.getEvents(queryDto, { user: mockUser });

      expect(result).toEqual([mockEventResponse]);
      expect(analyticsService.getEvents).toHaveBeenCalledWith(queryDto);
    });

    it('should filter events by current user if not admin', async () => {
      const nonAdminUser = { ...mockUser, roles: [UserRole.BUYER] };
      const queryDto: EventQueryDto = {};

      jest.spyOn(analyticsService, 'getEvents').mockResolvedValue([mockEventResponse]);

      await controller.getEvents(queryDto, { user: nonAdminUser });

      expect(analyticsService.getEvents).toHaveBeenCalledWith({
        ...queryDto,
        user_id: 'user-1',
      });
    });
  });

  describe('getEventCount', () => {
    it('should get event count successfully', async () => {
      const queryDto: EventQueryDto = {};

      jest.spyOn(analyticsService, 'getEventCount').mockResolvedValue(100);

      const result = await controller.getEventCount(queryDto, { user: mockUser });

      expect(result).toEqual({ count: 100 });
      expect(analyticsService.getEventCount).toHaveBeenCalledWith(queryDto);
    });
  });

  describe('createMetric', () => {
    it('should create metric successfully', async () => {
      const createMetricDto: CreateMetricDto = {
        metric_name: 'user_logins',
        metric_type: MetricType.COUNTER,
        category: MetricCategory.USER,
        metric_date: new Date().toISOString(),
        value: 100,
      };

      jest.spyOn(analyticsService, 'createMetric').mockResolvedValue(mockMetricResponse);

      const result = await controller.createMetric(createMetricDto);

      expect(result).toEqual(mockMetricResponse);
      expect(analyticsService.createMetric).toHaveBeenCalledWith(createMetricDto);
    });
  });

  describe('getMetrics', () => {
    it('should get metrics successfully', async () => {
      const queryDto: MetricQueryDto = {
        metric_name: 'user_logins',
        limit: 10,
        offset: 0,
      };

      jest.spyOn(analyticsService, 'getMetrics').mockResolvedValue([mockMetricResponse]);

      const result = await controller.getMetrics(queryDto, { user: mockUser });

      expect(result).toEqual([mockMetricResponse]);
      expect(analyticsService.getMetrics).toHaveBeenCalledWith(queryDto);
    });
  });

  describe('getMetricById', () => {
    it('should get metric by id successfully', async () => {
      jest.spyOn(analyticsService, 'getMetricById').mockResolvedValue(mockMetricResponse);

      const result = await controller.getMetricById('metric-1', { user: mockUser });

      expect(result).toEqual(mockMetricResponse);
      expect(analyticsService.getMetricById).toHaveBeenCalledWith('metric-1');
    });
  });

  describe('updateMetric', () => {
    it('should update metric successfully', async () => {
      const updateData = { value: 150 };

      jest.spyOn(analyticsService, 'updateMetric').mockResolvedValue({
        ...mockMetricResponse,
        value: 150,
      });

      const result = await controller.updateMetric('metric-1', updateData);

      expect(result).toEqual({ ...mockMetricResponse, value: 150 });
      expect(analyticsService.updateMetric).toHaveBeenCalledWith('metric-1', updateData);
    });
  });

  describe('deleteMetric', () => {
    it('should delete metric successfully', async () => {
      jest.spyOn(analyticsService, 'deleteMetric').mockResolvedValue(undefined);

      await controller.deleteMetric('metric-1');

      expect(analyticsService.deleteMetric).toHaveBeenCalledWith('metric-1');
    });
  });

  describe('createDashboard', () => {
    it('should create dashboard successfully', async () => {
      const createDashboardDto: CreateDashboardDto = {
        name: 'Test Dashboard',
        description: 'Test dashboard description',
        dashboard_type: DashboardType.OVERVIEW,
        layout: {
          rows: 2,
          columns: 2,
          widgets: [],
        },
      };

      jest.spyOn(analyticsService, 'createDashboard').mockResolvedValue(mockDashboardResponse);

      const result = await controller.createDashboard(createDashboardDto, { user: mockUser });

      expect(result).toEqual(mockDashboardResponse);
      expect(analyticsService.createDashboard).toHaveBeenCalledWith(createDashboardDto, 'user-1');
    });
  });

  describe('getDashboards', () => {
    it('should get dashboards successfully', async () => {
      const queryDto: DashboardQueryDto = {
        dashboard_type: DashboardType.USER_ANALYTICS,
        limit: 10,
        offset: 0,
      };

      jest.spyOn(analyticsService, 'getDashboards').mockResolvedValue([mockDashboardResponse]);

      const result = await controller.getDashboards(queryDto, { user: mockUser });

      expect(result).toEqual([mockDashboardResponse]);
      expect(analyticsService.getDashboards).toHaveBeenCalledWith(queryDto, 'user-1');
    });
  });

  describe('getDashboardById', () => {
    it('should get dashboard by id successfully', async () => {
      jest.spyOn(analyticsService, 'getDashboardById').mockResolvedValue(mockDashboardResponse);

      const result = await controller.getDashboardById('dashboard-1', { user: mockUser });

      expect(result).toEqual(mockDashboardResponse);
      expect(analyticsService.getDashboardById).toHaveBeenCalledWith('dashboard-1', 'user-1');
    });
  });

  describe('updateDashboard', () => {
    it('should update dashboard successfully', async () => {
      const updateDashboardDto: UpdateDashboardDto = {
        name: 'Updated Dashboard',
      };

      jest.spyOn(analyticsService, 'updateDashboard').mockResolvedValue({
        ...mockDashboardResponse,
        name: 'Updated Dashboard',
      });

      const result = await controller.updateDashboard('dashboard-1', updateDashboardDto, { user: mockUser });

      expect(result).toEqual({ ...mockDashboardResponse, name: 'Updated Dashboard' });
      expect(analyticsService.updateDashboard).toHaveBeenCalledWith('dashboard-1', updateDashboardDto, 'user-1');
    });
  });

  describe('deleteDashboard', () => {
    it('should delete dashboard successfully', async () => {
      jest.spyOn(analyticsService, 'deleteDashboard').mockResolvedValue(undefined);

      await controller.deleteDashboard('dashboard-1', { user: mockUser });

      expect(analyticsService.deleteDashboard).toHaveBeenCalledWith('dashboard-1', 'user-1');
    });
  });

  describe('getAnalyticsSummary', () => {
    it('should get analytics summary successfully', async () => {
      jest.spyOn(analyticsService, 'getAnalyticsSummary').mockResolvedValue(mockAnalyticsSummary);

      const result = await controller.getAnalyticsSummary(
        { user: mockUser },
        '2024-01-01',
        '2024-01-31',
        'user-2'
      );

      expect(result).toEqual(mockAnalyticsSummary);
      expect(analyticsService.getAnalyticsSummary).toHaveBeenCalledWith(
        new Date('2024-01-01'),
        new Date('2024-01-31'),
        'user-2'
      );
    });

    it('should filter analytics by current user if not admin', async () => {
      const nonAdminUser = { ...mockUser, roles: [UserRole.BUYER] };
      jest.spyOn(analyticsService, 'getAnalyticsSummary').mockResolvedValue(mockAnalyticsSummary);

      await controller.getAnalyticsSummary(
        { user: nonAdminUser },
        '2024-01-01',
        '2024-01-31',
        'other-user'
      );

      expect(analyticsService.getAnalyticsSummary).toHaveBeenCalledWith(
        new Date('2024-01-01'),
        new Date('2024-01-31'),
        'user-1' // Should be filtered to current user
      );
    });
  });

  describe('getTimeSeriesData', () => {
    it('should get time series data successfully', async () => {
      jest.spyOn(analyticsService, 'getTimeSeriesData').mockResolvedValue(mockTimeSeriesData);

      const result = await controller.getTimeSeriesData(
        { user: mockUser },
        'user_logins',
        '2024-01-01',
        '2024-01-31',
        'daily',
        'user-2'
      );

      expect(result).toEqual(mockTimeSeriesData);
      expect(analyticsService.getTimeSeriesData).toHaveBeenCalledWith(
        'user_logins',
        new Date('2024-01-01'),
        new Date('2024-01-31'),
        'daily',
        'user-2'
      );
    });
  });

  describe('getFunnelAnalysis', () => {
    it('should get funnel analysis successfully', async () => {
      jest.spyOn(analyticsService, 'getFunnelAnalysis').mockResolvedValue(mockFunnelAnalysis);

      const body = {
        funnelSteps: ['user_registration', 'user_login'],
        startDate: '2024-01-01',
        endDate: '2024-01-31',
        userId: 'user-2',
      };

      const result = await controller.getFunnelAnalysis(body, { user: mockUser });

      expect(result).toEqual(mockFunnelAnalysis);
      expect(analyticsService.getFunnelAnalysis).toHaveBeenCalledWith(
        ['user_registration', 'user_login'],
        new Date('2024-01-01'),
        new Date('2024-01-31'),
        'user-2'
      );
    });
  });

  describe('getCohortAnalysis', () => {
    it('should get cohort analysis successfully', async () => {
      jest.spyOn(analyticsService, 'getCohortAnalysis').mockResolvedValue(mockCohortAnalysis);

      const result = await controller.getCohortAnalysis(
        { user: mockUser },
        '2024-01-01',
        '2024-01-31',
        'monthly'
      );

      expect(result).toEqual(mockCohortAnalysis);
      expect(analyticsService.getCohortAnalysis).toHaveBeenCalledWith(
        new Date('2024-01-01'),
        new Date('2024-01-31'),
        'monthly'
      );
    });
  });

  describe('getHeatmapData', () => {
    it('should get heatmap data successfully', async () => {
      jest.spyOn(analyticsService, 'getHeatmapData').mockResolvedValue(mockHeatmapData);

      const result = await controller.getHeatmapData(
        { user: mockUser },
        'user_logins',
        'device_type',
        'browser',
        '2024-01-01',
        '2024-01-31',
        'user-2'
      );

      expect(result).toEqual(mockHeatmapData);
      expect(analyticsService.getHeatmapData).toHaveBeenCalledWith(
        'user_logins',
        'device_type',
        'browser',
        new Date('2024-01-01'),
        new Date('2024-01-31'),
        'user-2'
      );
    });
  });

  describe('exportAnalytics', () => {
    it('should export analytics successfully', async () => {
      const exportDto: ExportAnalyticsDto = {
        format: 'csv',
        start_date: '2024-01-01',
        end_date: '2024-01-31',
        metrics: ['user_logins', 'page_views'],
      };

      jest.spyOn(analyticsService, 'exportAnalytics').mockResolvedValue(mockExportResponse);

      const result = await controller.exportAnalytics(exportDto, { user: mockUser });

      expect(result).toEqual(mockExportResponse);
      expect(analyticsService.exportAnalytics).toHaveBeenCalledWith(exportDto, undefined);
    });

    it('should filter export by current user if not admin', async () => {
      const nonAdminUser = { ...mockUser, roles: [UserRole.BUYER] };
      const exportDto: ExportAnalyticsDto = {
        format: 'csv',
      };

      jest.spyOn(analyticsService, 'exportAnalytics').mockResolvedValue(mockExportResponse);

      await controller.exportAnalytics(exportDto, { user: nonAdminUser });

      expect(analyticsService.exportAnalytics).toHaveBeenCalledWith(exportDto, 'user-1');
    });
  });

  describe('getOverview', () => {
    it('should get overview successfully', async () => {
      jest.spyOn(analyticsService, 'getAnalyticsSummary').mockResolvedValue(mockAnalyticsSummary);

      const result = await controller.getOverview({ user: mockUser }, '30d');

      expect(result).toEqual(mockAnalyticsSummary);
      expect(analyticsService.getAnalyticsSummary).toHaveBeenCalledWith(
        expect.any(Date),
        expect.any(Date),
        undefined
      );
    });
  });

  describe('getRealtimeMetrics', () => {
    it('should get realtime metrics successfully', async () => {
      // Mock the analytics summary to return the data we need
      jest.spyOn(analyticsService, 'getAnalyticsSummary').mockResolvedValue({
        ...mockAnalyticsSummary,
        active_sessions: 10,
        top_events: [{ event_type: 'user_login', count: 20, percentage: 40 }],
      });
      jest.spyOn(analyticsService, 'getEventCount').mockResolvedValue(50);

      const result = await controller.getRealtimeMetrics({ user: mockUser });

      expect(result).toEqual({
        active_users: 10,
        events_last_hour: 50,
        top_events: [{ event_type: 'user_login', count: 20, percentage: 40 }],
        system_health: 'healthy',
      });
    });
  });

  describe('getTrends', () => {
    it('should get trends successfully', async () => {
      jest.spyOn(analyticsService, 'getTimeSeriesData').mockResolvedValue(mockTimeSeriesData);

      const result = await controller.getTrends(
        { user: mockUser },
        'user_logins',
        '30d'
      );

      expect(result).toEqual(mockTimeSeriesData);
      expect(analyticsService.getTimeSeriesData).toHaveBeenCalledWith(
        'user_logins',
        expect.any(Date),
        expect.any(Date),
        'daily',
        undefined
      );
    });
  });

  describe('healthCheck', () => {
    it('should return health status', async () => {
      jest.spyOn(analyticsService, 'healthCheck').mockResolvedValue({
        status: 'ok',
        message: 'Analytics service is healthy',
      });

      const result = await controller.healthCheck();

      expect(result).toEqual({
        status: 'ok',
        message: 'Analytics service is healthy',
      });
    });
  });
});
