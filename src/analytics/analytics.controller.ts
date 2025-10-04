import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
  Request,
  ParseUUIDPipe,
  HttpCode,
  HttpStatus,
  UseInterceptors,
  ClassSerializerInterceptor,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { AnalyticsService } from './analytics.service';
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
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '../database/entities/user.entity';

@UseGuards(JwtAuthGuard, RolesGuard)
@UseInterceptors(ClassSerializerInterceptor)
@Controller('analytics')
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  // --- Event Tracking ---

  @Post('events/track')
  @Roles(UserRole.BUYER, UserRole.SELLER, UserRole.ADMIN)
  @HttpCode(HttpStatus.CREATED)
  async trackEvent(
    @Body() trackEventDto: TrackEventDto,
    @Request() req: any,
  ): Promise<EventResponseDto> {
    // Add user context if not provided
    if (!trackEventDto.user_id && req.user?.id) {
      trackEventDto.user_id = req.user.id;
    }

    return this.analyticsService.trackEvent(trackEventDto);
  }

  @Get('events')
  @Roles(UserRole.ADMIN, UserRole.SELLER)
  async getEvents(
    @Query() queryDto: EventQueryDto,
    @Request() req: any,
  ): Promise<EventResponseDto[]> {
    // If not admin, only show events for current user
    if (!req.user.roles.includes(UserRole.ADMIN)) {
      queryDto.user_id = req.user.id;
    }

    return this.analyticsService.getEvents(queryDto);
  }

  @Get('events/count')
  @Roles(UserRole.ADMIN, UserRole.SELLER)
  async getEventCount(
    @Query() queryDto: EventQueryDto,
    @Request() req: any,
  ): Promise<{ count: number }> {
    // If not admin, only count events for current user
    if (!req.user.roles.includes(UserRole.ADMIN)) {
      queryDto.user_id = req.user.id;
    }

    const count = await this.analyticsService.getEventCount(queryDto);
    return { count };
  }

  // --- Metrics Management ---

  @Post('metrics')
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.CREATED)
  async createMetric(
    @Body() createMetricDto: CreateMetricDto,
  ): Promise<MetricResponseDto> {
    return this.analyticsService.createMetric(createMetricDto);
  }

  @Get('metrics')
  @Roles(UserRole.ADMIN, UserRole.SELLER)
  async getMetrics(
    @Query() queryDto: MetricQueryDto,
    @Request() req: any,
  ): Promise<MetricResponseDto[]> {
    // If not admin, only show metrics for current user
    if (!req.user.roles.includes(UserRole.ADMIN)) {
      (queryDto as any).user_id = req.user.id;
    }

    return this.analyticsService.getMetrics(queryDto);
  }

  @Get('metrics/:id')
  @Roles(UserRole.ADMIN, UserRole.SELLER)
  async getMetricById(
    @Param('id', ParseUUIDPipe) id: string,
    @Request() req: any,
  ): Promise<MetricResponseDto> {
    // If not admin, only show metrics for current user
    const userId = req.user.roles.includes(UserRole.ADMIN) ? undefined : req.user.id;
    return this.analyticsService.getMetricById(id);
  }

  @Put('metrics/:id')
  @Roles(UserRole.ADMIN)
  async updateMetric(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateData: Partial<CreateMetricDto>,
  ): Promise<MetricResponseDto> {
    return this.analyticsService.updateMetric(id, updateData);
  }

  @Delete('metrics/:id')
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.NO_CONTENT)
  async deleteMetric(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    return this.analyticsService.deleteMetric(id);
  }

  // --- Dashboard Management ---

  @Post('dashboards')
  @Roles(UserRole.ADMIN, UserRole.SELLER)
  @HttpCode(HttpStatus.CREATED)
  async createDashboard(
    @Body() createDashboardDto: CreateDashboardDto,
    @Request() req: any,
  ): Promise<DashboardResponseDto> {
    return this.analyticsService.createDashboard(createDashboardDto, req.user.id);
  }

  @Get('dashboards')
  @Roles(UserRole.ADMIN, UserRole.SELLER, UserRole.BUYER)
  async getDashboards(
    @Query() queryDto: DashboardQueryDto,
    @Request() req: any,
  ): Promise<DashboardResponseDto[]> {
    return this.analyticsService.getDashboards(queryDto, req.user.id);
  }

  @Get('dashboards/:id')
  @Roles(UserRole.ADMIN, UserRole.SELLER, UserRole.BUYER)
  async getDashboardById(
    @Param('id', ParseUUIDPipe) id: string,
    @Request() req: any,
  ): Promise<DashboardResponseDto> {
    return this.analyticsService.getDashboardById(id, req.user.id);
  }

  @Put('dashboards/:id')
  @Roles(UserRole.ADMIN, UserRole.SELLER)
  async updateDashboard(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateDashboardDto: UpdateDashboardDto,
    @Request() req: any,
  ): Promise<DashboardResponseDto> {
    return this.analyticsService.updateDashboard(id, updateDashboardDto, req.user.id);
  }

  @Delete('dashboards/:id')
  @Roles(UserRole.ADMIN, UserRole.SELLER)
  @HttpCode(HttpStatus.NO_CONTENT)
  async deleteDashboard(
    @Param('id', ParseUUIDPipe) id: string,
    @Request() req: any,
  ): Promise<void> {
    return this.analyticsService.deleteDashboard(id, req.user.id);
  }

  // --- Analytics & Insights ---

  @Get('summary')
  @Roles(UserRole.ADMIN, UserRole.SELLER)
  async getAnalyticsSummary(
    @Request() req: any,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('userId') userId?: string,
  ): Promise<AnalyticsSummaryDto> {
    const start = startDate ? new Date(startDate) : undefined;
    const end = endDate ? new Date(endDate) : undefined;

    // If not admin, only show analytics for current user
    const filterUserId = req.user.roles.includes(UserRole.ADMIN) ? userId : req.user.id;

    return this.analyticsService.getAnalyticsSummary(start, end, filterUserId);
  }

  @Get('timeseries')
  @Roles(UserRole.ADMIN, UserRole.SELLER)
  async getTimeSeriesData(
    @Request() req: any,
    @Query('metricName') metricName: string,
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string,
    @Query('timePeriod') timePeriod?: string,
    @Query('userId') userId?: string,
  ): Promise<TimeSeriesDataDto[]> {
    const start = new Date(startDate);
    const end = new Date(endDate);

    // If not admin, only show data for current user
    const filterUserId = req.user.roles.includes(UserRole.ADMIN) ? userId : req.user.id;

    return this.analyticsService.getTimeSeriesData(metricName, start, end, timePeriod, filterUserId);
  }

  @Post('funnel')
  @Roles(UserRole.ADMIN, UserRole.SELLER)
  async getFunnelAnalysis(
    @Body() body: {
      funnelSteps: string[];
      startDate: string;
      endDate: string;
      userId?: string;
    },
    @Request() req: any,
  ): Promise<FunnelAnalysisDto[]> {
    const start = new Date(body.startDate);
    const end = new Date(body.endDate);

    // If not admin, only show data for current user
    const filterUserId = req.user.roles.includes(UserRole.ADMIN) ? body.userId : req.user.id;

    return this.analyticsService.getFunnelAnalysis(body.funnelSteps, start, end, filterUserId);
  }

  @Get('cohort')
  @Roles(UserRole.ADMIN, UserRole.SELLER)
  async getCohortAnalysis(
    @Request() req: any,
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string,
    @Query('cohortPeriod') cohortPeriod?: string,
  ): Promise<CohortAnalysisDto[]> {
    const start = new Date(startDate);
    const end = new Date(endDate);

    return this.analyticsService.getCohortAnalysis(start, end, cohortPeriod);
  }

  @Get('heatmap')
  @Roles(UserRole.ADMIN, UserRole.SELLER)
  async getHeatmapData(
    @Request() req: any,
    @Query('metricName') metricName: string,
    @Query('xDimension') xDimension: string,
    @Query('yDimension') yDimension: string,
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string,
    @Query('userId') userId?: string,
  ): Promise<HeatmapDataDto[]> {
    const start = new Date(startDate);
    const end = new Date(endDate);

    // If not admin, only show data for current user
    const filterUserId = req.user.roles.includes(UserRole.ADMIN) ? userId : req.user.id;

    return this.analyticsService.getHeatmapData(metricName, xDimension, yDimension, start, end, filterUserId);
  }

  // --- Export Functionality ---

  @Post('export')
  @Roles(UserRole.ADMIN, UserRole.SELLER)
  @HttpCode(HttpStatus.ACCEPTED)
  async exportAnalytics(
    @Body() exportDto: ExportAnalyticsDto,
    @Request() req: any,
  ): Promise<AnalyticsExportResponseDto> {
    // If not admin, only export data for current user
    const userId = req.user.roles.includes(UserRole.ADMIN) ? undefined : req.user.id;

    return this.analyticsService.exportAnalytics(exportDto, userId);
  }

  @Get('export/:exportId')
  @Roles(UserRole.ADMIN, UserRole.SELLER)
  async getExportStatus(
    @Param('exportId') exportId: string,
    @Request() req: any,
  ): Promise<AnalyticsExportResponseDto> {
    // This would typically check the status of an export job
    throw new BadRequestException('Export status check not yet implemented');
  }

  // --- Health Check ---

  @Get('health')
  @Roles(UserRole.ADMIN)
  async healthCheck(): Promise<{ status: string; message: string }> {
    return this.analyticsService.healthCheck();
  }

  // --- Quick Analytics Endpoints ---

  @Get('overview')
  @Roles(UserRole.ADMIN, UserRole.SELLER)
  async getOverview(
    @Request() req: any,
    @Query('period') period?: string,
  ): Promise<AnalyticsSummaryDto> {
    const now = new Date();
    let startDate: Date;

    switch (period) {
      case '7d':
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case '30d':
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      case '90d':
        startDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
        break;
      default:
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    }

    const filterUserId = req.user.roles.includes(UserRole.ADMIN) ? undefined : req.user.id;
    return this.analyticsService.getAnalyticsSummary(startDate, now, filterUserId);
  }

  @Get('realtime')
  @Roles(UserRole.ADMIN, UserRole.SELLER)
  async getRealtimeMetrics(
    @Request() req: any,
  ): Promise<{
    active_users: number;
    events_last_hour: number;
    top_events: any[];
    system_health: string;
  }> {
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    const now = new Date();

    const filterUserId = req.user.roles.includes(UserRole.ADMIN) ? undefined : req.user.id;

    const [analyticsSummary, eventsLastHour] = await Promise.all([
      this.analyticsService.getAnalyticsSummary(oneHourAgo, now, filterUserId),
      this.analyticsService.getEventCount({
        start_date: oneHourAgo.toISOString(),
        end_date: now.toISOString(),
        user_id: filterUserId,
      }),
    ]);

    return {
      active_users: analyticsSummary.active_sessions,
      events_last_hour: eventsLastHour,
      top_events: analyticsSummary.top_events.slice(0, 5),
      system_health: 'healthy',
    };
  }

  @Get('trends')
  @Roles(UserRole.ADMIN, UserRole.SELLER)
  async getTrends(
    @Request() req: any,
    @Query('metric') metric: string,
    @Query('period') period?: string,
  ): Promise<TimeSeriesDataDto[]> {
    const now = new Date();
    let startDate: Date;

    switch (period) {
      case '7d':
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case '30d':
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      case '90d':
        startDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
        break;
      default:
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    }

    const filterUserId = req.user.roles.includes(UserRole.ADMIN) ? undefined : req.user.id;
    return this.analyticsService.getTimeSeriesData(metric, startDate, now, 'daily', filterUserId);
  }
}
