import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, SelectQueryBuilder, Between, In, IsNull, Not } from 'typeorm';
import { ConfigService } from '@nestjs/config';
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

@Injectable()
export class AnalyticsService {
  private readonly logger = new Logger(AnalyticsService.name);

  constructor(
    @InjectRepository(AnalyticsEvent)
    private readonly eventRepository: Repository<AnalyticsEvent>,
    @InjectRepository(AnalyticsMetric)
    private readonly metricRepository: Repository<AnalyticsMetric>,
    @InjectRepository(AnalyticsDashboard)
    private readonly dashboardRepository: Repository<AnalyticsDashboard>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly configService: ConfigService,
  ) {}

  // --- Event Tracking ---

  async trackEvent(trackEventDto: TrackEventDto): Promise<EventResponseDto> {
    try {
      const event = this.eventRepository.create(trackEventDto);
      const savedEvent = await this.eventRepository.save(event);
      return this.mapToEventResponseDto(savedEvent);
    } catch (error) {
      this.logger.error('Failed to track event:', error);
      throw new BadRequestException('Failed to track event');
    }
  }

  async getEvents(queryDto: EventQueryDto): Promise<EventResponseDto[]> {
    try {
      const qb = this.eventRepository.createQueryBuilder('event');

      this.applyEventFilters(qb, queryDto);
      this.applyEventSorting(qb, queryDto.sort_by, queryDto.sort_order);
      this.applyEventPagination(qb, queryDto.limit, queryDto.offset);

      const events = await qb.getMany();
      return events.map(event => this.mapToEventResponseDto(event));
    } catch (error) {
      this.logger.error('Failed to get events:', error);
      throw new BadRequestException('Failed to get events');
    }
  }

  async getEventCount(queryDto: EventQueryDto): Promise<number> {
    try {
      const qb = this.eventRepository.createQueryBuilder('event');
      this.applyEventFilters(qb, queryDto);
      return await qb.getCount();
    } catch (error) {
      this.logger.error('Failed to get event count:', error);
      throw new BadRequestException('Failed to get event count');
    }
  }

  // --- Metrics Management ---

  async createMetric(createMetricDto: CreateMetricDto): Promise<MetricResponseDto> {
    try {
      const metric = this.metricRepository.create(createMetricDto);
      const savedMetric = await this.metricRepository.save(metric);
      return this.mapToMetricResponseDto(savedMetric);
    } catch (error) {
      this.logger.error('Failed to create metric:', error);
      throw new BadRequestException('Failed to create metric');
    }
  }

  async getMetrics(queryDto: MetricQueryDto): Promise<MetricResponseDto[]> {
    try {
      const qb = this.metricRepository.createQueryBuilder('metric');

      this.applyMetricFilters(qb, queryDto);
      this.applyMetricSorting(qb, queryDto.sort_by, queryDto.sort_order);
      this.applyMetricPagination(qb, queryDto.limit, queryDto.offset);

      const metrics = await qb.getMany();
      return metrics.map(metric => this.mapToMetricResponseDto(metric));
    } catch (error) {
      this.logger.error('Failed to get metrics:', error);
      throw new BadRequestException('Failed to get metrics');
    }
  }

  async getMetricById(id: string): Promise<MetricResponseDto> {
    const metric = await this.metricRepository.findOne({ where: { id } });
    if (!metric) {
      throw new NotFoundException(`Metric with ID ${id} not found`);
    }
    return this.mapToMetricResponseDto(metric);
  }

  async updateMetric(id: string, updateData: Partial<CreateMetricDto>): Promise<MetricResponseDto> {
    try {
      const metric = await this.metricRepository.findOne({ where: { id } });
      if (!metric) {
        throw new NotFoundException(`Metric with ID ${id} not found`);
      }

      Object.assign(metric, updateData);
      const updatedMetric = await this.metricRepository.save(metric);
      return this.mapToMetricResponseDto(updatedMetric);
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error('Failed to update metric:', error);
      throw new BadRequestException('Failed to update metric');
    }
  }

  async deleteMetric(id: string): Promise<void> {
    try {
      const result = await this.metricRepository.delete(id);
      if (result.affected === 0) {
        throw new NotFoundException(`Metric with ID ${id} not found`);
      }
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error('Failed to delete metric:', error);
      throw new BadRequestException('Failed to delete metric');
    }
  }

  // --- Dashboard Management ---

  async createDashboard(
    createDashboardDto: CreateDashboardDto,
    userId: string,
  ): Promise<DashboardResponseDto> {
    try {
      const dashboard = this.dashboardRepository.create({
        ...createDashboardDto,
        user_id: userId,
      });
      const savedDashboard = await this.dashboardRepository.save(dashboard);
      return this.mapToDashboardResponseDto(savedDashboard);
    } catch (error) {
      this.logger.error('Failed to create dashboard:', error);
      throw new BadRequestException('Failed to create dashboard');
    }
  }

  async getDashboards(queryDto: DashboardQueryDto, userId?: string): Promise<DashboardResponseDto[]> {
    try {
      const qb = this.dashboardRepository.createQueryBuilder('dashboard');

      this.applyDashboardFilters(qb, queryDto, userId);
      this.applyDashboardSorting(qb, queryDto.sort_by, queryDto.sort_order);
      this.applyDashboardPagination(qb, queryDto.limit, queryDto.offset);

      const dashboards = await qb.getMany();
      return dashboards.map(dashboard => this.mapToDashboardResponseDto(dashboard));
    } catch (error) {
      this.logger.error('Failed to get dashboards:', error);
      throw new BadRequestException('Failed to get dashboards');
    }
  }

  async getDashboardById(id: string, userId?: string): Promise<DashboardResponseDto> {
    const qb = this.dashboardRepository.createQueryBuilder('dashboard')
      .where('dashboard.id = :id', { id });

    if (userId) {
      qb.andWhere('(dashboard.user_id = :userId OR dashboard.visibility = :public)', {
        userId,
        public: DashboardVisibility.PUBLIC,
      });
    }

    const dashboard = await qb.getOne();
    if (!dashboard) {
      throw new NotFoundException(`Dashboard with ID ${id} not found`);
    }

    // Increment view count
    await this.dashboardRepository.update(id, {
      view_count: () => 'view_count + 1',
      last_viewed_at: new Date(),
    });

    return this.mapToDashboardResponseDto(dashboard);
  }

  async updateDashboard(
    id: string,
    updateDashboardDto: UpdateDashboardDto,
    userId: string,
  ): Promise<DashboardResponseDto> {
    try {
      const dashboard = await this.dashboardRepository.findOne({
        where: { id, user_id: userId },
      });

      if (!dashboard) {
        throw new NotFoundException(`Dashboard with ID ${id} not found`);
      }

      Object.assign(dashboard, updateDashboardDto);
      dashboard.last_updated_at = new Date();
      const updatedDashboard = await this.dashboardRepository.save(dashboard);
      return this.mapToDashboardResponseDto(updatedDashboard);
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error('Failed to update dashboard:', error);
      throw new BadRequestException('Failed to update dashboard');
    }
  }

  async deleteDashboard(id: string, userId: string): Promise<void> {
    try {
      const result = await this.dashboardRepository.delete({ id, user_id: userId });
      if (result.affected === 0) {
        throw new NotFoundException(`Dashboard with ID ${id} not found`);
      }
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error('Failed to delete dashboard:', error);
      throw new BadRequestException('Failed to delete dashboard');
    }
  }

  // --- Analytics & Insights ---

  async getAnalyticsSummary(
    startDate?: Date,
    endDate?: Date,
    userId?: string,
  ): Promise<AnalyticsSummaryDto> {
    try {
      const qb = this.eventRepository.createQueryBuilder('event');

      if (startDate) {
        qb.andWhere('event.event_timestamp >= :startDate', { startDate });
      }
      if (endDate) {
        qb.andWhere('event.event_timestamp <= :endDate', { endDate });
      }
      if (userId) {
        qb.andWhere('event.user_id = :userId', { userId });
      }

      // Get basic counts
      const totalEvents = await qb.getCount();
      const uniqueUsers = await qb
        .select('COUNT(DISTINCT event.user_id)', 'count')
        .getRawOne();

      // Get top events
      const topEvents = await this.getTopEvents(startDate, endDate, userId);
      const topPages = await this.getTopPages(startDate, endDate, userId);
      const topCountries = await this.getTopCountries(startDate, endDate, userId);
      const topDevices = await this.getTopDevices(startDate, endDate, userId);
      const topBrowsers = await this.getTopBrowsers(startDate, endDate, userId);

      // Get business metrics
      const revenueMetrics = await this.getRevenueMetrics(startDate, endDate, userId);
      const userMetrics = await this.getUserMetrics(startDate, endDate, userId);
      const listingMetrics = await this.getListingMetrics(startDate, endDate, userId);
      const orderMetrics = await this.getOrderMetrics(startDate, endDate, userId);
      const searchMetrics = await this.getSearchMetrics(startDate, endDate, userId);
      const reviewMetrics = await this.getReviewMetrics(startDate, endDate, userId);

      return {
        total_events: totalEvents,
        unique_users: parseInt(uniqueUsers?.count || 0, 10),
        active_sessions: await this.getActiveSessions(startDate, endDate, userId),
        conversion_rate: await this.getConversionRate(startDate, endDate, userId),
        bounce_rate: await this.getBounceRate(startDate, endDate, userId),
        average_session_duration: await this.getAverageSessionDuration(startDate, endDate, userId),
        top_events: topEvents,
        top_pages: topPages,
        top_countries: topCountries,
        top_devices: topDevices,
        top_browsers: topBrowsers,
        revenue_metrics: revenueMetrics,
        user_metrics: userMetrics,
        listing_metrics: listingMetrics,
        order_metrics: orderMetrics,
        search_metrics: searchMetrics,
        review_metrics: reviewMetrics,
      };
    } catch (error) {
      this.logger.error('Failed to get analytics summary:', error);
      throw new BadRequestException('Failed to get analytics summary');
    }
  }

  async getTimeSeriesData(
    metricName: string,
    startDate: Date,
    endDate: Date,
    timePeriod: string = 'daily',
    userId?: string,
  ): Promise<TimeSeriesDataDto[]> {
    try {
      const qb = this.metricRepository.createQueryBuilder('metric')
        .where('metric.metric_name = :metricName', { metricName })
        .andWhere('metric.metric_date >= :startDate', { startDate })
        .andWhere('metric.metric_date <= :endDate', { endDate });

      if (userId) {
        qb.andWhere('metric.metadata->>\'user_id\' = :userId', { userId });
      }

      qb.orderBy('metric.metric_date', 'ASC');

      const metrics = await qb.getMany();
      return metrics.map(metric => ({
        period: this.formatPeriod(metric.metric_date, timePeriod),
        value: metric.value,
        previous_value: metric.metadata?.previous_value,
        growth_rate: metric.growthRate,
        trend: metric.trendDirection,
        metadata: metric.metadata,
      }));
    } catch (error) {
      this.logger.error('Failed to get time series data:', error);
      throw new BadRequestException('Failed to get time series data');
    }
  }

  async getFunnelAnalysis(
    funnelSteps: string[],
    startDate: Date,
    endDate: Date,
    userId?: string,
  ): Promise<FunnelAnalysisDto[]> {
    try {
      const funnelData: FunnelAnalysisDto[] = [];
      let previousStepUsers = 0;

      for (let i = 0; i < funnelSteps.length; i++) {
        const step = funnelSteps[i];
        const qb = this.eventRepository.createQueryBuilder('event')
          .where('event.event_type = :step', { step })
          .andWhere('event.event_timestamp >= :startDate', { startDate })
          .andWhere('event.event_timestamp <= :endDate', { endDate });

        if (userId) {
          qb.andWhere('event.user_id = :userId', { userId });
        }

        const usersEntered = await qb.getCount();
        const usersCompleted = i === 0 ? usersEntered : Math.min(usersEntered, previousStepUsers);

        const conversionRate = previousStepUsers > 0 ? (usersCompleted / previousStepUsers) * 100 : 100;
        const dropOffRate = 100 - conversionRate;

        funnelData.push({
          step_name: step,
          step_order: i + 1,
          users_entered: usersEntered,
          users_completed: usersCompleted,
          conversion_rate: conversionRate,
          drop_off_rate: dropOffRate,
          average_time_to_complete: await this.getAverageTimeToComplete(step, startDate, endDate, userId),
        });

        previousStepUsers = usersCompleted;
      }

      return funnelData;
    } catch (error) {
      this.logger.error('Failed to get funnel analysis:', error);
      throw new BadRequestException('Failed to get funnel analysis');
    }
  }

  async getCohortAnalysis(
    startDate: Date,
    endDate: Date,
    cohortPeriod: string = 'monthly',
  ): Promise<CohortAnalysisDto[]> {
    try {
      // This is a simplified implementation
      // In a real-world scenario, this would be much more complex
      const cohorts: CohortAnalysisDto[] = [];
      
      // Implementation would go here
      // For now, return empty array
      return cohorts;
    } catch (error) {
      this.logger.error('Failed to get cohort analysis:', error);
      throw new BadRequestException('Failed to get cohort analysis');
    }
  }

  async getHeatmapData(
    metricName: string,
    xDimension: string,
    yDimension: string,
    startDate: Date,
    endDate: Date,
    userId?: string,
  ): Promise<HeatmapDataDto[]> {
    try {
      const qb = this.metricRepository.createQueryBuilder('metric')
        .where('metric.metric_name = :metricName', { metricName })
        .andWhere('metric.metric_date >= :startDate', { startDate })
        .andWhere('metric.metric_date <= :endDate', { endDate });

      if (userId) {
        qb.andWhere('metric.metadata->>\'user_id\' = :userId', { userId });
      }

      const metrics = await qb.getMany();
      
      return metrics.map(metric => ({
        x: metric.breakdown?.[xDimension] || 'Unknown',
        y: metric.breakdown?.[yDimension] || 'Unknown',
        value: metric.value,
        intensity: this.calculateIntensity(metric.value, metrics),
        metadata: metric.metadata,
      }));
    } catch (error) {
      this.logger.error('Failed to get heatmap data:', error);
      throw new BadRequestException('Failed to get heatmap data');
    }
  }

  // --- Export Functionality ---

  async exportAnalytics(
    exportDto: ExportAnalyticsDto,
    userId?: string,
  ): Promise<AnalyticsExportResponseDto> {
    try {
      // This would typically trigger an async export job
      // For now, return a mock response
      const exportId = `export_${Date.now()}`;
      
      return {
        export_id: exportId,
        status: 'pending',
        expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
        created_at: new Date(),
      };
    } catch (error) {
      this.logger.error('Failed to export analytics:', error);
      throw new BadRequestException('Failed to export analytics');
    }
  }

  // --- Health Check ---

  async healthCheck(): Promise<{ status: string; message: string }> {
    try {
      await this.eventRepository.count();
      return { status: 'ok', message: 'Analytics service is healthy' };
    } catch (error) {
      this.logger.error('Analytics service health check failed:', error);
      throw new Error('Analytics service is unhealthy');
    }
  }

  // --- Helper Methods ---

  private applyEventFilters(qb: SelectQueryBuilder<AnalyticsEvent>, queryDto: EventQueryDto): void {
    if (queryDto.event_type) {
      qb.andWhere('event.event_type = :eventType', { eventType: queryDto.event_type });
    }
    if (queryDto.category) {
      qb.andWhere('event.category = :category', { category: queryDto.category });
    }
    if (queryDto.user_id) {
      qb.andWhere('event.user_id = :userId', { userId: queryDto.user_id });
    }
    if (queryDto.entity_type) {
      qb.andWhere('event.entity_type = :entityType', { entityType: queryDto.entity_type });
    }
    if (queryDto.entity_id) {
      qb.andWhere('event.entity_id = :entityId', { entityId: queryDto.entity_id });
    }
    if (queryDto.session_id) {
      qb.andWhere('event.session_id = :sessionId', { sessionId: queryDto.session_id });
    }
    if (queryDto.start_date) {
      qb.andWhere('event.event_timestamp >= :startDate', { startDate: queryDto.start_date });
    }
    if (queryDto.end_date) {
      qb.andWhere('event.event_timestamp <= :endDate', { endDate: queryDto.end_date });
    }
  }

  private applyEventSorting(qb: SelectQueryBuilder<AnalyticsEvent>, sortBy: string, sortOrder: 'ASC' | 'DESC'): void {
    qb.orderBy(`event.${sortBy}`, sortOrder);
  }

  private applyEventPagination(qb: SelectQueryBuilder<AnalyticsEvent>, limit: number, offset: number): void {
    qb.skip(offset).take(limit);
  }

  private applyMetricFilters(qb: SelectQueryBuilder<AnalyticsMetric>, queryDto: MetricQueryDto): void {
    if (queryDto.metric_name) {
      qb.andWhere('metric.metric_name = :metricName', { metricName: queryDto.metric_name });
    }
    if (queryDto.metric_type) {
      qb.andWhere('metric.metric_type = :metricType', { metricType: queryDto.metric_type });
    }
    if (queryDto.category) {
      qb.andWhere('metric.category = :category', { category: queryDto.category });
    }
    if (queryDto.start_date) {
      qb.andWhere('metric.metric_date >= :startDate', { startDate: queryDto.start_date });
    }
    if (queryDto.end_date) {
      qb.andWhere('metric.metric_date <= :endDate', { endDate: queryDto.end_date });
    }
    if (queryDto.time_period) {
      qb.andWhere('metric.time_period = :timePeriod', { timePeriod: queryDto.time_period });
    }
    if (queryDto.dimension) {
      qb.andWhere('metric.dimension = :dimension', { dimension: queryDto.dimension });
    }
    if (queryDto.dimension_value) {
      qb.andWhere('metric.dimension_value = :dimensionValue', { dimensionValue: queryDto.dimension_value });
    }
  }

  private applyMetricSorting(qb: SelectQueryBuilder<AnalyticsMetric>, sortBy: string, sortOrder: 'ASC' | 'DESC'): void {
    qb.orderBy(`metric.${sortBy}`, sortOrder);
  }

  private applyMetricPagination(qb: SelectQueryBuilder<AnalyticsMetric>, limit: number, offset: number): void {
    qb.skip(offset).take(limit);
  }

  private applyDashboardFilters(qb: SelectQueryBuilder<AnalyticsDashboard>, queryDto: DashboardQueryDto, userId?: string): void {
    if (queryDto.dashboard_type) {
      qb.andWhere('dashboard.dashboard_type = :dashboardType', { dashboardType: queryDto.dashboard_type });
    }
    if (queryDto.visibility) {
      qb.andWhere('dashboard.visibility = :visibility', { visibility: queryDto.visibility });
    }
    if (queryDto.is_active !== undefined) {
      qb.andWhere('dashboard.is_active = :isActive', { isActive: queryDto.is_active });
    }
    if (queryDto.is_default !== undefined) {
      qb.andWhere('dashboard.is_default = :isDefault', { isDefault: queryDto.is_default });
    }
    if (queryDto.search) {
      qb.andWhere('(dashboard.name ILIKE :search OR dashboard.description ILIKE :search)', {
        search: `%${queryDto.search}%`,
      });
    }
    if (userId) {
      qb.andWhere('(dashboard.user_id = :userId OR dashboard.visibility = :public)', {
        userId,
        public: DashboardVisibility.PUBLIC,
      });
    }
  }

  private applyDashboardSorting(qb: SelectQueryBuilder<AnalyticsDashboard>, sortBy: string, sortOrder: 'ASC' | 'DESC'): void {
    qb.orderBy(`dashboard.${sortBy}`, sortOrder);
  }

  private applyDashboardPagination(qb: SelectQueryBuilder<AnalyticsDashboard>, limit: number, offset: number): void {
    qb.skip(offset).take(limit);
  }

  private mapToEventResponseDto(event: AnalyticsEvent): EventResponseDto {
    return {
      id: event.id,
      event_type: event.event_type,
      category: event.category,
      user_id: event.user_id,
      entity_type: event.entity_type,
      entity_id: event.entity_id,
      session_id: event.session_id,
      ip_address: event.ip_address,
      user_agent: event.user_agent,
      referrer: event.referrer,
      device_type: event.device_type,
      browser: event.browser,
      os: event.os,
      country: event.country,
      city: event.city,
      state: event.state,
      latitude: event.latitude,
      longitude: event.longitude,
      properties: event.properties,
      context: event.context,
      event_timestamp: event.event_timestamp,
      created_at: event.created_at,
      updated_at: event.updated_at,
      isRecent: event.isRecent,
      isToday: event.isToday,
      isThisWeek: event.isThisWeek,
      isThisMonth: event.isThisMonth,
    };
  }

  private mapToMetricResponseDto(metric: AnalyticsMetric): MetricResponseDto {
    return {
      id: metric.id,
      metric_name: metric.metric_name,
      metric_type: metric.metric_type,
      category: metric.category,
      metric_date: metric.metric_date,
      time_period: metric.time_period,
      dimension: metric.dimension,
      dimension_value: metric.dimension_value,
      value: metric.value,
      metadata: metric.metadata,
      breakdown: metric.breakdown,
      created_at: metric.created_at,
      updated_at: metric.updated_at,
      isCurrentPeriod: metric.isCurrentPeriod,
      isPreviousPeriod: metric.isPreviousPeriod,
      growthRate: metric.growthRate,
      trendDirection: metric.trendDirection,
    };
  }

  private mapToDashboardResponseDto(dashboard: AnalyticsDashboard): DashboardResponseDto {
    return {
      id: dashboard.id,
      name: dashboard.name,
      description: dashboard.description,
      dashboard_type: dashboard.dashboard_type,
      visibility: dashboard.visibility,
      user_id: dashboard.user_id,
      layout: dashboard.layout,
      filters: dashboard.filters,
      settings: dashboard.settings,
      is_active: dashboard.is_active,
      is_default: dashboard.is_default,
      view_count: dashboard.view_count,
      share_count: dashboard.share_count,
      last_viewed_at: dashboard.last_viewed_at,
      last_updated_at: dashboard.last_updated_at,
      created_at: dashboard.created_at,
      updated_at: dashboard.updated_at,
      isRecentlyViewed: dashboard.isRecentlyViewed,
      isPopular: dashboard.isPopular,
      hasRecentUpdates: dashboard.hasRecentUpdates,
    };
  }

  // --- Analytics Helper Methods ---

  private async getTopEvents(startDate?: Date, endDate?: Date, userId?: string): Promise<any[]> {
    const qb = this.eventRepository.createQueryBuilder('event')
      .select('event.event_type', 'event_type')
      .addSelect('COUNT(*)', 'count')
      .addSelect('ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER(), 2)', 'percentage')
      .groupBy('event.event_type')
      .orderBy('count', 'DESC')
      .limit(10);

    if (startDate) qb.andWhere('event.event_timestamp >= :startDate', { startDate });
    if (endDate) qb.andWhere('event.event_timestamp <= :endDate', { endDate });
    if (userId) qb.andWhere('event.user_id = :userId', { userId });

    return await qb.getRawMany();
  }

  private async getTopPages(startDate?: Date, endDate?: Date, userId?: string): Promise<any[]> {
    const qb = this.eventRepository.createQueryBuilder('event')
      .select('event.properties->>\'page_url\'', 'page')
      .addSelect('COUNT(*)', 'views')
      .addSelect('COUNT(DISTINCT event.user_id)', 'unique_views')
      .where('event.properties->>\'page_url\' IS NOT NULL')
      .groupBy('event.properties->>\'page_url\'')
      .orderBy('views', 'DESC')
      .limit(10);

    if (startDate) qb.andWhere('event.event_timestamp >= :startDate', { startDate });
    if (endDate) qb.andWhere('event.event_timestamp <= :endDate', { endDate });
    if (userId) qb.andWhere('event.user_id = :userId', { userId });

    return await qb.getRawMany();
  }

  private async getTopCountries(startDate?: Date, endDate?: Date, userId?: string): Promise<any[]> {
    const qb = this.eventRepository.createQueryBuilder('event')
      .select('event.country', 'country')
      .addSelect('COUNT(DISTINCT event.user_id)', 'users')
      .addSelect('ROUND(COUNT(DISTINCT event.user_id) * 100.0 / SUM(COUNT(DISTINCT event.user_id)) OVER(), 2)', 'percentage')
      .where('event.country IS NOT NULL')
      .groupBy('event.country')
      .orderBy('users', 'DESC')
      .limit(10);

    if (startDate) qb.andWhere('event.event_timestamp >= :startDate', { startDate });
    if (endDate) qb.andWhere('event.event_timestamp <= :endDate', { endDate });
    if (userId) qb.andWhere('event.user_id = :userId', { userId });

    return await qb.getRawMany();
  }

  private async getTopDevices(startDate?: Date, endDate?: Date, userId?: string): Promise<any[]> {
    const qb = this.eventRepository.createQueryBuilder('event')
      .select('event.device_type', 'device_type')
      .addSelect('COUNT(*)', 'count')
      .addSelect('ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER(), 2)', 'percentage')
      .where('event.device_type IS NOT NULL')
      .groupBy('event.device_type')
      .orderBy('count', 'DESC')
      .limit(10);

    if (startDate) qb.andWhere('event.event_timestamp >= :startDate', { startDate });
    if (endDate) qb.andWhere('event.event_timestamp <= :endDate', { endDate });
    if (userId) qb.andWhere('event.user_id = :userId', { userId });

    return await qb.getRawMany();
  }

  private async getTopBrowsers(startDate?: Date, endDate?: Date, userId?: string): Promise<any[]> {
    const qb = this.eventRepository.createQueryBuilder('event')
      .select('event.browser', 'browser')
      .addSelect('COUNT(*)', 'count')
      .addSelect('ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER(), 2)', 'percentage')
      .where('event.browser IS NOT NULL')
      .groupBy('event.browser')
      .orderBy('count', 'DESC')
      .limit(10);

    if (startDate) qb.andWhere('event.event_timestamp >= :startDate', { startDate });
    if (endDate) qb.andWhere('event.event_timestamp <= :endDate', { endDate });
    if (userId) qb.andWhere('event.user_id = :userId', { userId });

    return await qb.getRawMany();
  }

  private async getRevenueMetrics(startDate?: Date, endDate?: Date, userId?: string): Promise<any> {
    // This would typically query order/payment data
    return {
      total_revenue: 0,
      average_order_value: 0,
      revenue_per_user: 0,
      revenue_growth: 0,
    };
  }

  private async getUserMetrics(startDate?: Date, endDate?: Date, userId?: string): Promise<any> {
    const qb = this.eventRepository.createQueryBuilder('event');
    if (startDate) qb.andWhere('event.event_timestamp >= :startDate', { startDate });
    if (endDate) qb.andWhere('event.event_timestamp <= :endDate', { endDate });
    if (userId) qb.andWhere('event.user_id = :userId', { userId });

    const newUsers = await qb
      .where('event.event_type = :eventType', { eventType: AnalyticsEventType.USER_REGISTRATION })
      .getCount();

    const returningUsers = await qb
      .where('event.event_type = :eventType', { eventType: AnalyticsEventType.USER_LOGIN })
      .getCount();

    return {
      new_users: newUsers,
      returning_users: returningUsers,
      user_retention_rate: 0,
      user_churn_rate: 0,
    };
  }

  private async getListingMetrics(startDate?: Date, endDate?: Date, userId?: string): Promise<any> {
    const qb = this.eventRepository.createQueryBuilder('event');
    if (startDate) qb.andWhere('event.event_timestamp >= :startDate', { startDate });
    if (endDate) qb.andWhere('event.event_timestamp <= :endDate', { endDate });
    if (userId) qb.andWhere('event.user_id = :userId', { userId });

    const totalListings = await qb
      .where('event.event_type = :eventType', { eventType: AnalyticsEventType.LISTING_CREATED })
      .getCount();

    const listingViews = await qb
      .where('event.event_type = :eventType', { eventType: AnalyticsEventType.LISTING_VIEWED })
      .getCount();

    return {
      total_listings: totalListings,
      active_listings: totalListings,
      listing_views: listingViews,
      listing_conversion_rate: 0,
    };
  }

  private async getOrderMetrics(startDate?: Date, endDate?: Date, userId?: string): Promise<any> {
    const qb = this.eventRepository.createQueryBuilder('event');
    if (startDate) qb.andWhere('event.event_timestamp >= :startDate', { startDate });
    if (endDate) qb.andWhere('event.event_timestamp <= :endDate', { endDate });
    if (userId) qb.andWhere('event.user_id = :userId', { userId });

    const totalOrders = await qb
      .where('event.event_type = :eventType', { eventType: AnalyticsEventType.ORDER_CREATED })
      .getCount();

    const completedOrders = await qb
      .where('event.event_type = :eventType', { eventType: AnalyticsEventType.ORDER_COMPLETED })
      .getCount();

    const cancelledOrders = await qb
      .where('event.event_type = :eventType', { eventType: AnalyticsEventType.ORDER_CANCELLED })
      .getCount();

    return {
      total_orders: totalOrders,
      completed_orders: completedOrders,
      cancelled_orders: cancelledOrders,
      order_conversion_rate: totalOrders > 0 ? (completedOrders / totalOrders) * 100 : 0,
    };
  }

  private async getSearchMetrics(startDate?: Date, endDate?: Date, userId?: string): Promise<any> {
    const qb = this.eventRepository.createQueryBuilder('event');
    if (startDate) qb.andWhere('event.event_timestamp >= :startDate', { startDate });
    if (endDate) qb.andWhere('event.event_timestamp <= :endDate', { endDate });
    if (userId) qb.andWhere('event.user_id = :userId', { userId });

    const totalSearches = await qb
      .where('event.event_type = :eventType', { eventType: AnalyticsEventType.SEARCH_PERFORMED })
      .getCount();

    const uniqueSearchers = await qb
      .select('COUNT(DISTINCT event.user_id)', 'count')
      .where('event.event_type = :eventType', { eventType: AnalyticsEventType.SEARCH_PERFORMED })
      .getRawOne();

    return {
      total_searches: totalSearches,
      unique_searchers: parseInt(uniqueSearchers?.count || 0, 10),
      average_search_results: 0,
      search_conversion_rate: 0,
    };
  }

  private async getReviewMetrics(startDate?: Date, endDate?: Date, userId?: string): Promise<any> {
    const qb = this.eventRepository.createQueryBuilder('event');
    if (startDate) qb.andWhere('event.event_timestamp >= :startDate', { startDate });
    if (endDate) qb.andWhere('event.event_timestamp <= :endDate', { endDate });
    if (userId) qb.andWhere('event.user_id = :userId', { userId });

    const totalReviews = await qb
      .where('event.event_type = :eventType', { eventType: AnalyticsEventType.REVIEW_CREATED })
      .getCount();

    return {
      total_reviews: totalReviews,
      average_rating: 0,
      review_response_rate: 0,
      helpful_reviews_percentage: 0,
    };
  }

  private async getActiveSessions(startDate?: Date, endDate?: Date, userId?: string): Promise<number> {
    const qb = this.eventRepository.createQueryBuilder('event')
      .select('COUNT(DISTINCT event.session_id)', 'count')
      .where('event.session_id IS NOT NULL');

    if (startDate) qb.andWhere('event.event_timestamp >= :startDate', { startDate });
    if (endDate) qb.andWhere('event.event_timestamp <= :endDate', { endDate });
    if (userId) qb.andWhere('event.user_id = :userId', { userId });

    const result = await qb.getRawOne();
    return parseInt(result?.count || 0, 10);
  }

  private async getConversionRate(startDate?: Date, endDate?: Date, userId?: string): Promise<number> {
    // This would typically calculate conversion from visits to purchases
    return 0;
  }

  private async getBounceRate(startDate?: Date, endDate?: Date, userId?: string): Promise<number> {
    // This would typically calculate bounce rate
    return 0;
  }

  private async getAverageSessionDuration(startDate?: Date, endDate?: Date, userId?: string): Promise<number> {
    // This would typically calculate average session duration
    return 0;
  }

  private formatPeriod(date: Date, timePeriod: string): string {
    switch (timePeriod) {
      case 'hourly':
        return date.toISOString().slice(0, 13) + ':00:00Z';
      case 'daily':
        return date.toISOString().slice(0, 10);
      case 'weekly':
        const weekStart = new Date(date);
        weekStart.setDate(date.getDate() - date.getDay());
        return weekStart.toISOString().slice(0, 10);
      case 'monthly':
        return date.toISOString().slice(0, 7);
      case 'yearly':
        return date.toISOString().slice(0, 4);
      default:
        return date.toISOString().slice(0, 10);
    }
  }

  private async getAverageTimeToComplete(step: string, startDate: Date, endDate: Date, userId?: string): Promise<number> {
    // This would typically calculate average time to complete a step
    return 0;
  }

  private calculateIntensity(value: number, allMetrics: AnalyticsMetric[]): number {
    const values = allMetrics.map(m => m.value);
    const min = Math.min(...values);
    const max = Math.max(...values);
    return max > min ? ((value - min) / (max - min)) * 100 : 50;
  }
}
