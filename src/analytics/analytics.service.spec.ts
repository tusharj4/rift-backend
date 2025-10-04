import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { NotFoundException, BadRequestException } from '@nestjs/common';
import { AnalyticsService } from './analytics.service';
import {
  AnalyticsEvent,
  AnalyticsEventType,
  AnalyticsEventCategory,
} from './entities/analytics-event.entity';
import {
  AnalyticsMetric,
  MetricType,
  MetricCategory,
} from './entities/analytics-metric.entity';
import {
  AnalyticsDashboard,
  DashboardType,
  DashboardVisibility,
} from './entities/analytics-dashboard.entity';
import { User, UserRole } from '../database/entities/user.entity';
import {
  TrackEventDto,
  EventQueryDto,
  CreateMetricDto,
  MetricQueryDto,
  CreateDashboardDto,
  UpdateDashboardDto,
  DashboardQueryDto,
} from './dto/analytics.dto';

// Mock data
const mockUser = {
  id: 'user-1',
  email: 'test@example.com',
  roles: [UserRole.ADMIN],
  password_hash: 'hashed_password',
  is_verified: true,
  is_active: true,
  created_at: new Date(),
  updated_at: new Date(),
  emailToLowerCase: () => 'test@example.com'
};

const mockEvent = {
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

const mockMetric = {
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
  trendDirection: 'up' as const,
};

const mockDashboard = {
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

describe('AnalyticsService', () => {
  let service: AnalyticsService;
  let eventRepository: Repository<AnalyticsEvent>;
  let metricRepository: Repository<AnalyticsMetric>;
  let dashboardRepository: Repository<AnalyticsDashboard>;
  let userRepository: Repository<User>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AnalyticsService,
        {
          provide: getRepositoryToken(AnalyticsEvent),
          useValue: {
            create: jest.fn().mockImplementation(dto => dto),
            save: jest.fn().mockImplementation(event => Promise.resolve({ ...mockEvent, ...event })),
            findOne: jest.fn(),
            find: jest.fn(),
            count: jest.fn().mockResolvedValue(0),
            createQueryBuilder: jest.fn(() => ({
              where: jest.fn().mockReturnThis(),
              andWhere: jest.fn().mockReturnThis(),
              select: jest.fn().mockReturnThis(),
              addSelect: jest.fn().mockReturnThis(),
              groupBy: jest.fn().mockReturnThis(),
              orderBy: jest.fn().mockReturnThis(),
              limit: jest.fn().mockReturnThis(),
              skip: jest.fn().mockReturnThis(),
              take: jest.fn().mockReturnThis(),
              getMany: jest.fn().mockResolvedValue([mockEvent]),
              getCount: jest.fn().mockResolvedValue(1),
              getRawMany: jest.fn().mockResolvedValue([]),
              getRawOne: jest.fn().mockResolvedValue({ count: 1 }),
            })),
          },
        },
        {
          provide: getRepositoryToken(AnalyticsMetric),
          useValue: {
            create: jest.fn().mockImplementation(dto => dto),
            save: jest.fn().mockImplementation(metric => Promise.resolve({ ...mockMetric, ...metric })),
            findOne: jest.fn(),
            find: jest.fn(),
            count: jest.fn().mockResolvedValue(0),
            createQueryBuilder: jest.fn(() => ({
              where: jest.fn().mockReturnThis(),
              andWhere: jest.fn().mockReturnThis(),
              select: jest.fn().mockReturnThis(),
              addSelect: jest.fn().mockReturnThis(),
              groupBy: jest.fn().mockReturnThis(),
              orderBy: jest.fn().mockReturnThis(),
              limit: jest.fn().mockReturnThis(),
              skip: jest.fn().mockReturnThis(),
              take: jest.fn().mockReturnThis(),
              getMany: jest.fn().mockResolvedValue([mockMetric]),
              getCount: jest.fn().mockResolvedValue(1),
              getRawMany: jest.fn().mockResolvedValue([]),
              getRawOne: jest.fn().mockResolvedValue({ count: 1 }),
            })),
            update: jest.fn().mockResolvedValue({ affected: 1 }),
            delete: jest.fn().mockResolvedValue({ affected: 1 }),
          },
        },
        {
          provide: getRepositoryToken(AnalyticsDashboard),
          useValue: {
            create: jest.fn().mockImplementation(dto => dto),
            save: jest.fn().mockImplementation(dashboard => Promise.resolve({ ...mockDashboard, ...dashboard })),
            findOne: jest.fn(),
            find: jest.fn(),
            count: jest.fn().mockResolvedValue(0),
            createQueryBuilder: jest.fn(() => ({
              where: jest.fn().mockReturnThis(),
              andWhere: jest.fn().mockReturnThis(),
              select: jest.fn().mockReturnThis(),
              addSelect: jest.fn().mockReturnThis(),
              groupBy: jest.fn().mockReturnThis(),
              orderBy: jest.fn().mockReturnThis(),
              limit: jest.fn().mockReturnThis(),
              skip: jest.fn().mockReturnThis(),
              take: jest.fn().mockReturnThis(),
              getMany: jest.fn().mockResolvedValue([mockDashboard]),
              getCount: jest.fn().mockResolvedValue(1),
              getRawMany: jest.fn().mockResolvedValue([]),
              getRawOne: jest.fn().mockResolvedValue({ count: 1 }),
            })),
            update: jest.fn().mockResolvedValue({ affected: 1 }),
            delete: jest.fn().mockResolvedValue({ affected: 1 }),
          },
        },
        {
          provide: getRepositoryToken(User),
          useValue: {
            findOne: jest.fn().mockResolvedValue(mockUser),
          },
        },
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn((key: string) => {
              const config = {
                'ANALYTICS_RETENTION_DAYS': 365,
                'ANALYTICS_BATCH_SIZE': 1000,
              };
              return config[key];
            }),
          },
        },
      ],
    }).compile();

    service = module.get<AnalyticsService>(AnalyticsService);
    eventRepository = module.get<Repository<AnalyticsEvent>>(getRepositoryToken(AnalyticsEvent));
    metricRepository = module.get<Repository<AnalyticsMetric>>(getRepositoryToken(AnalyticsMetric));
    dashboardRepository = module.get<Repository<AnalyticsDashboard>>(getRepositoryToken(AnalyticsDashboard));
    userRepository = module.get<Repository<User>>(getRepositoryToken(User));
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('trackEvent', () => {
    it('should track an event successfully', async () => {
      const trackEventDto: TrackEventDto = {
        event_type: AnalyticsEventType.USER_LOGIN,
        category: AnalyticsEventCategory.USER,
        user_id: 'user-1',
        properties: { page_url: '/dashboard' },
      };

      const result = await service.trackEvent(trackEventDto);

      expect(result).toBeDefined();
      expect(result.event_type).toBe(AnalyticsEventType.USER_LOGIN);
      expect(eventRepository.create).toHaveBeenCalledWith(trackEventDto);
      expect(eventRepository.save).toHaveBeenCalled();
    });

    it('should handle tracking errors gracefully', async () => {
      jest.spyOn(eventRepository, 'save').mockRejectedValue(new Error('Database error'));

      const trackEventDto: TrackEventDto = {
        event_type: AnalyticsEventType.USER_LOGIN,
        category: AnalyticsEventCategory.USER,
      };

      await expect(service.trackEvent(trackEventDto)).rejects.toThrow(BadRequestException);
    });
  });

  describe('getEvents', () => {
    it('should get events with filters', async () => {
      const queryDto: EventQueryDto = {
        event_type: AnalyticsEventType.USER_LOGIN,
        limit: 10,
        offset: 0,
      };

      const result = await service.getEvents(queryDto);

      expect(result).toBeDefined();
      expect(Array.isArray(result)).toBe(true);
      expect(eventRepository.createQueryBuilder).toHaveBeenCalled();
    });

    it('should handle get events errors', async () => {
      jest.spyOn(eventRepository, 'createQueryBuilder').mockReturnValue({
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        take: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockRejectedValue(new Error('Database error')),
      } as any);

      await expect(service.getEvents({})).rejects.toThrow(BadRequestException);
    });
  });

  describe('createMetric', () => {
    it('should create a metric successfully', async () => {
      const createMetricDto: CreateMetricDto = {
        metric_name: 'user_logins',
        metric_type: MetricType.COUNTER,
        category: MetricCategory.USER,
        metric_date: new Date().toISOString(),
        value: 100,
      };

      const result = await service.createMetric(createMetricDto);

      expect(result).toBeDefined();
      expect(result.metric_name).toBe('user_logins');
      expect(metricRepository.create).toHaveBeenCalledWith(createMetricDto);
      expect(metricRepository.save).toHaveBeenCalled();
    });

    it('should handle create metric errors', async () => {
      jest.spyOn(metricRepository, 'save').mockRejectedValue(new Error('Database error'));

      const createMetricDto: CreateMetricDto = {
        metric_name: 'user_logins',
        metric_type: MetricType.COUNTER,
        category: MetricCategory.USER,
        metric_date: new Date().toISOString(),
        value: 100,
      };

      await expect(service.createMetric(createMetricDto)).rejects.toThrow(BadRequestException);
    });
  });

  describe('getMetrics', () => {
    it('should get metrics with filters', async () => {
      const queryDto: MetricQueryDto = {
        metric_name: 'user_logins',
        limit: 10,
        offset: 0,
      };

      const result = await service.getMetrics(queryDto);

      expect(result).toBeDefined();
      expect(Array.isArray(result)).toBe(true);
      expect(metricRepository.createQueryBuilder).toHaveBeenCalled();
    });

    it('should handle get metrics errors', async () => {
      jest.spyOn(metricRepository, 'createQueryBuilder').mockReturnValue({
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        take: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockRejectedValue(new Error('Database error')),
      } as any);

      await expect(service.getMetrics({})).rejects.toThrow(BadRequestException);
    });
  });

  describe('getMetricById', () => {
    it('should get metric by id successfully', async () => {
      jest.spyOn(metricRepository, 'findOne').mockResolvedValue(mockMetric as any);

      const result = await service.getMetricById('metric-1');

      expect(result).toBeDefined();
      expect(result.id).toBe('metric-1');
      expect(metricRepository.findOne).toHaveBeenCalledWith({ where: { id: 'metric-1' } });
    });

    it('should throw NotFoundException if metric not found', async () => {
      jest.spyOn(metricRepository, 'findOne').mockResolvedValue(null);

      await expect(service.getMetricById('non-existent')).rejects.toThrow(NotFoundException);
    });
  });

  describe('updateMetric', () => {
    it('should update metric successfully', async () => {
      jest.spyOn(metricRepository, 'findOne').mockResolvedValue(mockMetric as any);
      jest.spyOn(metricRepository, 'save').mockResolvedValue({ ...mockMetric, value: 150 } as any);

      const updateData = { value: 150 };
      const result = await service.updateMetric('metric-1', updateData);

      expect(result).toBeDefined();
      expect(metricRepository.findOne).toHaveBeenCalledWith({ where: { id: 'metric-1' } });
      expect(metricRepository.save).toHaveBeenCalled();
    });

    it('should throw NotFoundException if metric not found', async () => {
      jest.spyOn(metricRepository, 'findOne').mockResolvedValue(null);

      await expect(service.updateMetric('non-existent', {})).rejects.toThrow(NotFoundException);
    });
  });

  describe('deleteMetric', () => {
    it('should delete metric successfully', async () => {
      jest.spyOn(metricRepository, 'delete').mockResolvedValue({ affected: 1 } as any);

      await expect(service.deleteMetric('metric-1')).resolves.toBeUndefined();
      expect(metricRepository.delete).toHaveBeenCalledWith('metric-1');
    });

    it('should throw NotFoundException if metric not found', async () => {
      jest.spyOn(metricRepository, 'delete').mockResolvedValue({ affected: 0 } as any);

      await expect(service.deleteMetric('non-existent')).rejects.toThrow(NotFoundException);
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

      const result = await service.createDashboard(createDashboardDto, 'user-1');

      expect(result).toBeDefined();
      expect(result.name).toBe('Test Dashboard');
      expect(dashboardRepository.create).toHaveBeenCalledWith({
        ...createDashboardDto,
        user_id: 'user-1',
      });
      expect(dashboardRepository.save).toHaveBeenCalled();
    });

    it('should handle create dashboard errors', async () => {
      jest.spyOn(dashboardRepository, 'save').mockRejectedValue(new Error('Database error'));

      const createDashboardDto: CreateDashboardDto = {
        name: 'Test Dashboard',
        dashboard_type: DashboardType.OVERVIEW,
        layout: { rows: 1, columns: 1, widgets: [] },
      };

      await expect(service.createDashboard(createDashboardDto, 'user-1')).rejects.toThrow(BadRequestException);
    });
  });

  describe('getDashboards', () => {
    it('should get dashboards with filters', async () => {
      const queryDto: DashboardQueryDto = {
        dashboard_type: DashboardType.USER_ANALYTICS,
        limit: 10,
        offset: 0,
      };

      const result = await service.getDashboards(queryDto, 'user-1');

      expect(result).toBeDefined();
      expect(Array.isArray(result)).toBe(true);
      expect(dashboardRepository.createQueryBuilder).toHaveBeenCalled();
    });

    it('should handle get dashboards errors', async () => {
      jest.spyOn(dashboardRepository, 'createQueryBuilder').mockReturnValue({
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        take: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockRejectedValue(new Error('Database error')),
      } as any);

      await expect(service.getDashboards({}, 'user-1')).rejects.toThrow(BadRequestException);
    });
  });

  describe('getDashboardById', () => {
    it('should get dashboard by id successfully', async () => {
      jest.spyOn(dashboardRepository, 'createQueryBuilder').mockReturnValue({
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue(mockDashboard as any),
      } as any);
      jest.spyOn(dashboardRepository, 'update').mockResolvedValue({ affected: 1 } as any);

      const result = await service.getDashboardById('dashboard-1', 'user-1');

      expect(result).toBeDefined();
      expect(result.id).toBe('dashboard-1');
      expect(dashboardRepository.update).toHaveBeenCalledWith('dashboard-1', {
        view_count: expect.any(Function),
        last_viewed_at: expect.any(Date),
      });
    });

    it('should throw NotFoundException if dashboard not found', async () => {
      jest.spyOn(dashboardRepository, 'createQueryBuilder').mockReturnValue({
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue(null),
      } as any);

      await expect(service.getDashboardById('non-existent', 'user-1')).rejects.toThrow(NotFoundException);
    });
  });

  describe('updateDashboard', () => {
    it('should update dashboard successfully', async () => {
      jest.spyOn(dashboardRepository, 'findOne').mockResolvedValue(mockDashboard as any);
      jest.spyOn(dashboardRepository, 'save').mockResolvedValue({ ...mockDashboard, name: 'Updated Dashboard' } as any);

      const updateDashboardDto: UpdateDashboardDto = {
        name: 'Updated Dashboard',
      };

      const result = await service.updateDashboard('dashboard-1', updateDashboardDto, 'user-1');

      expect(result).toBeDefined();
      expect(dashboardRepository.findOne).toHaveBeenCalledWith({ where: { id: 'dashboard-1', user_id: 'user-1' } });
      expect(dashboardRepository.save).toHaveBeenCalled();
    });

    it('should throw NotFoundException if dashboard not found', async () => {
      jest.spyOn(dashboardRepository, 'findOne').mockResolvedValue(null);

      await expect(service.updateDashboard('non-existent', {}, 'user-1')).rejects.toThrow(NotFoundException);
    });
  });

  describe('deleteDashboard', () => {
    it('should delete dashboard successfully', async () => {
      jest.spyOn(dashboardRepository, 'delete').mockResolvedValue({ affected: 1 } as any);

      await expect(service.deleteDashboard('dashboard-1', 'user-1')).resolves.toBeUndefined();
      expect(dashboardRepository.delete).toHaveBeenCalledWith({ id: 'dashboard-1', user_id: 'user-1' });
    });

    it('should throw NotFoundException if dashboard not found', async () => {
      jest.spyOn(dashboardRepository, 'delete').mockResolvedValue({ affected: 0 } as any);

      await expect(service.deleteDashboard('non-existent', 'user-1')).rejects.toThrow(NotFoundException);
    });
  });

  describe('getAnalyticsSummary', () => {
    it('should get analytics summary successfully', async () => {
      const startDate = new Date('2024-01-01');
      const endDate = new Date('2024-01-31');

      // Mock the various analytics methods
      jest.spyOn(service as any, 'getTopEvents').mockResolvedValue([]);
      jest.spyOn(service as any, 'getTopPages').mockResolvedValue([]);
      jest.spyOn(service as any, 'getTopCountries').mockResolvedValue([]);
      jest.spyOn(service as any, 'getTopDevices').mockResolvedValue([]);
      jest.spyOn(service as any, 'getTopBrowsers').mockResolvedValue([]);
      jest.spyOn(service as any, 'getRevenueMetrics').mockResolvedValue({});
      jest.spyOn(service as any, 'getUserMetrics').mockResolvedValue({});
      jest.spyOn(service as any, 'getListingMetrics').mockResolvedValue({});
      jest.spyOn(service as any, 'getOrderMetrics').mockResolvedValue({});
      jest.spyOn(service as any, 'getSearchMetrics').mockResolvedValue({});
      jest.spyOn(service as any, 'getReviewMetrics').mockResolvedValue({});
      jest.spyOn(service as any, 'getActiveSessions').mockResolvedValue(10);
      jest.spyOn(service as any, 'getConversionRate').mockResolvedValue(5.5);
      jest.spyOn(service as any, 'getBounceRate').mockResolvedValue(2.1);
      jest.spyOn(service as any, 'getAverageSessionDuration').mockResolvedValue(300);

      const result = await service.getAnalyticsSummary(startDate, endDate, 'user-1');

      expect(result).toBeDefined();
      expect(result.total_events).toBe(1);
      expect(result.unique_users).toBe(1);
      expect(result.active_sessions).toBe(10);
      expect(result.conversion_rate).toBe(5.5);
      expect(result.bounce_rate).toBe(2.1);
      expect(result.average_session_duration).toBe(300);
    });

    it('should handle analytics summary errors', async () => {
      jest.spyOn(eventRepository, 'createQueryBuilder').mockReturnValue({
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getCount: jest.fn().mockRejectedValue(new Error('Database error')),
      } as any);

      await expect(service.getAnalyticsSummary()).rejects.toThrow(BadRequestException);
    });
  });

  describe('getTimeSeriesData', () => {
    it('should get time series data successfully', async () => {
      const startDate = new Date('2024-01-01');
      const endDate = new Date('2024-01-31');

      const result = await service.getTimeSeriesData('user_logins', startDate, endDate, 'daily', 'user-1');

      expect(result).toBeDefined();
      expect(Array.isArray(result)).toBe(true);
      expect(metricRepository.createQueryBuilder).toHaveBeenCalled();
    });

    it('should handle time series data errors', async () => {
      jest.spyOn(metricRepository, 'createQueryBuilder').mockReturnValue({
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockRejectedValue(new Error('Database error')),
      } as any);

      const startDate = new Date('2024-01-01');
      const endDate = new Date('2024-01-31');

      await expect(service.getTimeSeriesData('user_logins', startDate, endDate)).rejects.toThrow(BadRequestException);
    });
  });

  describe('getFunnelAnalysis', () => {
    it('should get funnel analysis successfully', async () => {
      const startDate = new Date('2024-01-01');
      const endDate = new Date('2024-01-31');
      const funnelSteps = ['user_registration', 'user_login', 'listing_created'];

      const result = await service.getFunnelAnalysis(funnelSteps, startDate, endDate, 'user-1');

      expect(result).toBeDefined();
      expect(Array.isArray(result)).toBe(true);
      expect(result).toHaveLength(3);
      expect(result[0].step_name).toBe('user_registration');
      expect(result[0].step_order).toBe(1);
    });

    it('should handle funnel analysis errors', async () => {
      jest.spyOn(eventRepository, 'createQueryBuilder').mockReturnValue({
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getCount: jest.fn().mockRejectedValue(new Error('Database error')),
      } as any);

      const startDate = new Date('2024-01-01');
      const endDate = new Date('2024-01-31');
      const funnelSteps = ['user_registration'];

      await expect(service.getFunnelAnalysis(funnelSteps, startDate, endDate)).rejects.toThrow(BadRequestException);
    });
  });

  describe('healthCheck', () => {
    it('should return healthy status', async () => {
      const result = await service.healthCheck();

      expect(result).toEqual({
        status: 'ok',
        message: 'Analytics service is healthy',
      });
    });

    it('should throw error if unhealthy', async () => {
      jest.spyOn(eventRepository, 'count').mockRejectedValue(new Error('Database error'));

      await expect(service.healthCheck()).rejects.toThrow('Analytics service is unhealthy');
    });
  });
});
