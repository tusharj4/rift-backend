import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '../database/entities/user.entity';
import { AdminService } from './admin.service';
import {
  CreateAdminActionDto,
  UpdateAdminActionDto,
  AdminActionQueryDto,
  CreateSystemConfigDto,
  UpdateSystemConfigDto,
  SystemConfigQueryDto,
  CreateSystemMonitorDto,
  UpdateSystemMonitorDto,
  SystemMonitorQueryDto,
  CreateAdminNotificationDto,
  UpdateAdminNotificationDto,
  AdminNotificationQueryDto,
  AdminActionResponseDto,
  SystemConfigResponseDto,
  SystemMonitorResponseDto,
  AdminNotificationResponseDto,
  AdminDashboardStatsDto,
  SystemHealthDto,
} from './dto/admin.dto';

@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  // --- Admin Actions ---

  @Post('actions')
  @HttpCode(HttpStatus.CREATED)
  async createAdminAction(
    @Body() createDto: CreateAdminActionDto,
    @Request() req: any,
  ): Promise<AdminActionResponseDto> {
    return this.adminService.createAdminAction(createDto, req.user.id);
  }

  @Get('actions')
  async getAdminActions(
    @Query() queryDto: AdminActionQueryDto,
  ): Promise<{
    actions: AdminActionResponseDto[];
    total: number;
    page: number;
    limit: number;
  }> {
    return this.adminService.getAdminActions(queryDto);
  }

  @Get('actions/:id')
  async getAdminActionById(@Param('id') id: string): Promise<AdminActionResponseDto> {
    return this.adminService.getAdminActionById(id);
  }

  @Put('actions/:id')
  async updateAdminAction(
    @Param('id') id: string,
    @Body() updateDto: UpdateAdminActionDto,
  ): Promise<AdminActionResponseDto> {
    return this.adminService.updateAdminAction(id, updateDto);
  }

  @Delete('actions/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async deleteAdminAction(@Param('id') id: string): Promise<void> {
    return this.adminService.deleteAdminAction(id);
  }

  @Post('actions/:id/execute')
  @HttpCode(HttpStatus.OK)
  async executeAdminAction(
    @Param('id') id: string,
    @Request() req: any,
  ): Promise<AdminActionResponseDto> {
    return this.adminService.executeAdminAction(id, req.user.id);
  }

  // --- System Configuration ---

  @Post('configs')
  @HttpCode(HttpStatus.CREATED)
  async createSystemConfig(
    @Body() createDto: CreateSystemConfigDto,
    @Request() req: any,
  ): Promise<SystemConfigResponseDto> {
    return this.adminService.createSystemConfig(createDto, req.user.id);
  }

  @Get('configs')
  async getSystemConfigs(
    @Query() queryDto: SystemConfigQueryDto,
  ): Promise<{
    configs: SystemConfigResponseDto[];
    total: number;
    page: number;
    limit: number;
  }> {
    return this.adminService.getSystemConfigs(queryDto);
  }

  @Get('configs/key/:key')
  async getSystemConfigByKey(@Param('key') key: string): Promise<SystemConfigResponseDto> {
    return this.adminService.getSystemConfigByKey(key);
  }

  @Put('configs/:id')
  async updateSystemConfig(
    @Param('id') id: string,
    @Body() updateDto: UpdateSystemConfigDto,
    @Request() req: any,
  ): Promise<SystemConfigResponseDto> {
    return this.adminService.updateSystemConfig(id, updateDto, req.user.id);
  }

  @Delete('configs/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async deleteSystemConfig(@Param('id') id: string): Promise<void> {
    return this.adminService.deleteSystemConfig(id);
  }

  // --- System Monitoring ---

  @Post('monitors')
  @HttpCode(HttpStatus.CREATED)
  async createSystemMonitor(
    @Body() createDto: CreateSystemMonitorDto,
  ): Promise<SystemMonitorResponseDto> {
    return this.adminService.createSystemMonitor(createDto);
  }

  @Get('monitors')
  async getSystemMonitors(
    @Query() queryDto: SystemMonitorQueryDto,
  ): Promise<{
    monitors: SystemMonitorResponseDto[];
    total: number;
    page: number;
    limit: number;
  }> {
    return this.adminService.getSystemMonitors(queryDto);
  }

  @Get('monitors/:id')
  async getSystemMonitorById(@Param('id') id: string): Promise<SystemMonitorResponseDto> {
    return this.adminService.getSystemMonitorById(id);
  }

  @Put('monitors/:id')
  async updateSystemMonitor(
    @Param('id') id: string,
    @Body() updateDto: UpdateSystemMonitorDto,
  ): Promise<SystemMonitorResponseDto> {
    return this.adminService.updateSystemMonitor(id, updateDto);
  }

  @Delete('monitors/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async deleteSystemMonitor(@Param('id') id: string): Promise<void> {
    return this.adminService.deleteSystemMonitor(id);
  }

  @Post('monitors/:id/check')
  @HttpCode(HttpStatus.OK)
  async checkSystemMonitor(@Param('id') id: string): Promise<SystemMonitorResponseDto> {
    // This would trigger an immediate check of the monitor
    const monitor = await this.adminService.getSystemMonitorById(id);
    // The actual check would be performed by the service
    return monitor;
  }

  // --- Admin Notifications ---

  @Post('notifications')
  @HttpCode(HttpStatus.CREATED)
  async createAdminNotification(
    @Body() createDto: CreateAdminNotificationDto,
  ): Promise<AdminNotificationResponseDto> {
    return this.adminService.createAdminNotification(createDto);
  }

  @Get('notifications')
  async getAdminNotifications(
    @Query() queryDto: AdminNotificationQueryDto,
  ): Promise<{
    notifications: AdminNotificationResponseDto[];
    total: number;
    page: number;
    limit: number;
  }> {
    return this.adminService.getAdminNotifications(queryDto);
  }

  @Get('notifications/:id')
  async getAdminNotificationById(@Param('id') id: string): Promise<AdminNotificationResponseDto> {
    return this.adminService.getAdminNotificationById(id);
  }

  @Put('notifications/:id')
  async updateAdminNotification(
    @Param('id') id: string,
    @Body() updateDto: UpdateAdminNotificationDto,
  ): Promise<AdminNotificationResponseDto> {
    return this.adminService.updateAdminNotification(id, updateDto);
  }

  @Delete('notifications/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async deleteAdminNotification(@Param('id') id: string): Promise<void> {
    return this.adminService.deleteAdminNotification(id);
  }

  @Put('notifications/:id/read')
  @HttpCode(HttpStatus.OK)
  async markNotificationAsRead(@Param('id') id: string): Promise<AdminNotificationResponseDto> {
    return this.adminService.updateAdminNotification(id, { is_read: true });
  }

  @Put('notifications/:id/acknowledge')
  @HttpCode(HttpStatus.OK)
  async acknowledgeNotification(@Param('id') id: string): Promise<AdminNotificationResponseDto> {
    return this.adminService.updateAdminNotification(id, { is_acknowledged: true });
  }

  @Post('notifications/:id/send')
  @HttpCode(HttpStatus.OK)
  async sendNotification(@Param('id') id: string): Promise<AdminNotificationResponseDto> {
    // This would trigger immediate sending of the notification
    const notification = await this.adminService.getAdminNotificationById(id);
    // The actual sending would be performed by the service
    return notification;
  }

  // --- Dashboard & Analytics ---

  @Get('dashboard/stats')
  async getAdminDashboardStats(): Promise<AdminDashboardStatsDto> {
    return this.adminService.getAdminDashboardStats();
  }

  @Get('dashboard/health')
  async getSystemHealth(): Promise<SystemHealthDto> {
    return this.adminService.getSystemHealth();
  }

  @Get('dashboard/overview')
  async getAdminDashboardOverview(): Promise<{
    stats: AdminDashboardStatsDto;
    health: SystemHealthDto;
    recent_actions: AdminActionResponseDto[];
    recent_notifications: AdminNotificationResponseDto[];
    critical_alerts: SystemMonitorResponseDto[];
  }> {
    const [stats, health, recentActions, recentNotifications, criticalAlerts] = await Promise.all([
      this.adminService.getAdminDashboardStats(),
      this.adminService.getSystemHealth(),
      this.adminService.getAdminActions({
        limit: 10,
        offset: 0,
        sort_by: 'created_at',
        sort_order: 'DESC',
      }),
      this.adminService.getAdminNotifications({
        limit: 10,
        offset: 0,
        sort_by: 'created_at',
        sort_order: 'DESC',
      }),
      this.adminService.getSystemMonitors({
        status: 'critical' as any,
        limit: 10,
        offset: 0,
        sort_by: 'last_failure',
        sort_order: 'DESC',
      }),
    ]);

    return {
      stats,
      health,
      recent_actions: recentActions.actions,
      recent_notifications: recentNotifications.notifications,
      critical_alerts: criticalAlerts.monitors,
    };
  }

  // --- Bulk Operations ---

  @Post('actions/bulk')
  @HttpCode(HttpStatus.OK)
  async bulkCreateAdminActions(
    @Body() createDtos: CreateAdminActionDto[],
    @Request() req: any,
  ): Promise<AdminActionResponseDto[]> {
    const results = await Promise.all(
      createDtos.map((dto) => this.adminService.createAdminAction(dto, req.user.id)),
    );
    return results;
  }

  @Put('actions/bulk/execute')
  @HttpCode(HttpStatus.OK)
  async bulkExecuteAdminActions(
    @Body() actionIds: string[],
    @Request() req: any,
  ): Promise<AdminActionResponseDto[]> {
    const results = await Promise.all(
      actionIds.map((id) => this.adminService.executeAdminAction(id, req.user.id)),
    );
    return results;
  }

  @Put('notifications/bulk/read')
  @HttpCode(HttpStatus.OK)
  async bulkMarkNotificationsAsRead(
    @Body() notificationIds: string[],
  ): Promise<AdminNotificationResponseDto[]> {
    const results = await Promise.all(
      notificationIds.map((id) => this.adminService.updateAdminNotification(id, { is_read: true })),
    );
    return results;
  }

  @Put('notifications/bulk/acknowledge')
  @HttpCode(HttpStatus.OK)
  async bulkAcknowledgeNotifications(
    @Body() notificationIds: string[],
  ): Promise<AdminNotificationResponseDto[]> {
    const results = await Promise.all(
      notificationIds.map((id) =>
        this.adminService.updateAdminNotification(id, { is_acknowledged: true }),
      ),
    );
    return results;
  }

  // --- System Management ---

  @Post('system/maintenance')
  @HttpCode(HttpStatus.OK)
  async startMaintenanceMode(
    @Body() body: { reason: string; estimated_duration: number },
    @Request() req: any,
  ): Promise<{ message: string; maintenance_id: string }> {
    // Create a system maintenance action
    const action = await this.adminService.createAdminAction(
      {
        action_type: 'system_maintenance' as any,
        title: 'System Maintenance Started',
        description: `Maintenance mode activated. Reason: ${body.reason}. Estimated duration: ${body.estimated_duration} minutes.`,
        priority: 'high' as any,
        metadata: {
          reason: body.reason,
          estimated_duration: body.estimated_duration,
          started_by: req.user.id,
        },
      },
      req.user.id,
    );

    return {
      message: 'Maintenance mode started successfully',
      maintenance_id: action.id,
    };
  }

  @Post('system/maintenance/end')
  @HttpCode(HttpStatus.OK)
  async endMaintenanceMode(
    @Body() body: { maintenance_id: string; notes?: string },
    @Request() req: any,
  ): Promise<{ message: string }> {
    // Update the maintenance action
    await this.adminService.updateAdminAction(body.maintenance_id, {
      status: 'completed' as any,
      metadata: {
        notes: body.notes,
        ended_by: req.user.id,
        ended_at: new Date().toISOString(),
      },
    });

    return {
      message: 'Maintenance mode ended successfully',
    };
  }

  @Get('system/status')
  async getSystemStatus(): Promise<{
    status: 'operational' | 'maintenance' | 'degraded' | 'outage';
    message: string;
    last_updated: Date;
    services: Array<{
      name: string;
      status: string;
      response_time?: number;
    }>;
  }> {
    const health = await this.adminService.getSystemHealth();
    const stats = await this.adminService.getAdminDashboardStats();

    let status: 'operational' | 'maintenance' | 'degraded' | 'outage' = 'operational';
    let message = 'All systems operational';

    if (health.status === 'critical') {
      status = 'outage';
      message = 'System experiencing critical issues';
    } else if (health.status === 'warning') {
      status = 'degraded';
      message = 'System experiencing minor issues';
    } else if (stats.system_health === 'critical') {
      status = 'degraded';
      message = 'Some services are experiencing issues';
    }

    return {
      status,
      message,
      last_updated: new Date(),
      services: health.services,
    };
  }
}
