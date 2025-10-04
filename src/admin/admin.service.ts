import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
  ConflictException,
  InternalServerErrorException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between, Like, In, IsNull, Not } from 'typeorm';
// import { Cron, CronExpression } from '@nestjs/schedule';
import { ConfigService } from '@nestjs/config';
import {
  AdminAction,
  AdminActionType,
  AdminActionStatus,
  AdminActionPriority,
} from './entities/admin-action.entity';
import {
  SystemConfig,
  ConfigCategory,
  ConfigType,
  ConfigStatus,
} from './entities/system-config.entity';
import {
  SystemMonitor,
  MonitorType,
  MonitorStatus,
  AlertLevel,
} from './entities/system-monitor.entity';
import {
  AdminNotification,
  NotificationType,
  NotificationPriority,
  NotificationStatus,
  NotificationChannel,
} from './entities/admin-notification.entity';
import { User } from '../database/entities/user.entity';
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
  AdminReportDto,
} from './dto/admin.dto';

@Injectable()
export class AdminService {
  private readonly logger = new Logger(AdminService.name);

  constructor(
    @InjectRepository(AdminAction)
    private readonly adminActionRepository: Repository<AdminAction>,
    @InjectRepository(SystemConfig)
    private readonly systemConfigRepository: Repository<SystemConfig>,
    @InjectRepository(SystemMonitor)
    private readonly systemMonitorRepository: Repository<SystemMonitor>,
    @InjectRepository(AdminNotification)
    private readonly adminNotificationRepository: Repository<AdminNotification>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly configService: ConfigService,
  ) {}

  // --- Admin Action Methods ---

  async createAdminAction(
    createDto: CreateAdminActionDto,
    adminId: string,
  ): Promise<AdminActionResponseDto> {
    try {
      const adminAction = this.adminActionRepository.create({
        ...createDto,
        admin_id: adminId,
        status: AdminActionStatus.PENDING,
        scheduled_at: createDto.scheduled_at ? new Date(createDto.scheduled_at) : undefined,
        expires_at: createDto.expires_at ? new Date(createDto.expires_at) : undefined,
      });

      const savedAction = await this.adminActionRepository.save(adminAction);
      return this.mapToAdminActionResponseDto(savedAction);
    } catch (error) {
      this.logger.error('Failed to create admin action:', error);
      throw new BadRequestException('Failed to create admin action');
    }
  }

  async getAdminActions(queryDto: AdminActionQueryDto): Promise<{
    actions: AdminActionResponseDto[];
    total: number;
    page: number;
    limit: number;
  }> {
    try {
      const queryBuilder = this.adminActionRepository.createQueryBuilder('action');

      // Apply filters
      if (queryDto.action_type) {
        queryBuilder.andWhere('action.action_type = :action_type', {
          action_type: queryDto.action_type,
        });
      }

      if (queryDto.status) {
        queryBuilder.andWhere('action.status = :status', { status: queryDto.status });
      }

      if (queryDto.priority) {
        queryBuilder.andWhere('action.priority = :priority', { priority: queryDto.priority });
      }

      if (queryDto.admin_id) {
        queryBuilder.andWhere('action.admin_id = :admin_id', { admin_id: queryDto.admin_id });
      }

      if (queryDto.entity_type) {
        queryBuilder.andWhere('action.entity_type = :entity_type', {
          entity_type: queryDto.entity_type,
        });
      }

      if (queryDto.entity_id) {
        queryBuilder.andWhere('action.entity_id = :entity_id', { entity_id: queryDto.entity_id });
      }

      if (queryDto.start_date && queryDto.end_date) {
        queryBuilder.andWhere('action.created_at BETWEEN :start_date AND :end_date', {
          start_date: queryDto.start_date,
          end_date: queryDto.end_date,
        });
      }

      // Apply sorting
      queryBuilder.orderBy(`action.${queryDto.sort_by}`, queryDto.sort_order);

      // Apply pagination
      queryBuilder.skip(queryDto.offset).take(queryDto.limit);

      const [actions, total] = await queryBuilder.getManyAndCount();

      return {
        actions: actions.map((action) => this.mapToAdminActionResponseDto(action)),
        total,
        page: Math.floor(queryDto.offset / queryDto.limit) + 1,
        limit: queryDto.limit,
      };
    } catch (error) {
      this.logger.error('Failed to get admin actions:', error);
      throw new BadRequestException('Failed to get admin actions');
    }
  }

  async getAdminActionById(id: string): Promise<AdminActionResponseDto> {
    try {
      const action = await this.adminActionRepository.findOne({ where: { id } });
      if (!action) {
        throw new NotFoundException(`Admin action with ID ${id} not found`);
      }
      return this.mapToAdminActionResponseDto(action);
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error('Failed to get admin action by ID:', error);
      throw new BadRequestException('Failed to get admin action');
    }
  }

  async updateAdminAction(
    id: string,
    updateDto: UpdateAdminActionDto,
  ): Promise<AdminActionResponseDto> {
    try {
      const action = await this.adminActionRepository.findOne({ where: { id } });
      if (!action) {
        throw new NotFoundException(`Admin action with ID ${id} not found`);
      }

      Object.assign(action, updateDto);
      if (updateDto.scheduled_at) {
        action.scheduled_at = new Date(updateDto.scheduled_at);
      }
      if (updateDto.expires_at) {
        action.expires_at = new Date(updateDto.expires_at);
      }

      const updatedAction = await this.adminActionRepository.save(action);
      return this.mapToAdminActionResponseDto(updatedAction);
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error('Failed to update admin action:', error);
      throw new BadRequestException('Failed to update admin action');
    }
  }

  async deleteAdminAction(id: string): Promise<void> {
    try {
      const result = await this.adminActionRepository.delete(id);
      if (result.affected === 0) {
        throw new NotFoundException(`Admin action with ID ${id} not found`);
      }
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error('Failed to delete admin action:', error);
      throw new BadRequestException('Failed to delete admin action');
    }
  }

  async executeAdminAction(id: string, adminId: string): Promise<AdminActionResponseDto> {
    try {
      const action = await this.adminActionRepository.findOne({ where: { id } });
      if (!action) {
        throw new NotFoundException(`Admin action with ID ${id} not found`);
      }

      if (action.status !== AdminActionStatus.PENDING) {
        throw new BadRequestException('Action is not in pending status');
      }

      // Update action status
      action.status = AdminActionStatus.IN_PROGRESS;
      action.started_at = new Date();
      await this.adminActionRepository.save(action);

      try {
        // Execute the action based on type
        await this.executeActionByType(action);

        // Mark as completed
        action.status = AdminActionStatus.COMPLETED;
        action.completed_at = new Date();
        await this.adminActionRepository.save(action);

        return this.mapToAdminActionResponseDto(action);
      } catch (executionError) {
        // Mark as failed
        action.status = AdminActionStatus.FAILED;
        action.completed_at = new Date();
        action.metadata = {
          ...action.metadata,
          error: executionError.message,
        };
        await this.adminActionRepository.save(action);

        throw new BadRequestException(`Action execution failed: ${executionError.message}`);
      }
    } catch (error) {
      if (error instanceof NotFoundException || error instanceof BadRequestException) {
        throw error;
      }
      this.logger.error('Failed to execute admin action:', error);
      throw new BadRequestException('Failed to execute admin action');
    }
  }

  // --- System Config Methods ---

  async createSystemConfig(
    createDto: CreateSystemConfigDto,
    adminId: string,
  ): Promise<SystemConfigResponseDto> {
    try {
      // Check if config key already exists
      const existingConfig = await this.systemConfigRepository.findOne({
        where: { key: createDto.key },
      });
      if (existingConfig) {
        throw new ConflictException(`Configuration with key '${createDto.key}' already exists`);
      }

      const systemConfig = this.systemConfigRepository.create({
        ...createDto,
        updated_by: adminId,
        last_updated_at: new Date(),
        version: 1,
      });

      const savedConfig = await this.systemConfigRepository.save(systemConfig);
      return this.mapToSystemConfigResponseDto(savedConfig);
    } catch (error) {
      if (error instanceof ConflictException) {
        throw error;
      }
      this.logger.error('Failed to create system config:', error);
      throw new BadRequestException('Failed to create system config');
    }
  }

  async getSystemConfigs(queryDto: SystemConfigQueryDto): Promise<{
    configs: SystemConfigResponseDto[];
    total: number;
    page: number;
    limit: number;
  }> {
    try {
      const queryBuilder = this.systemConfigRepository.createQueryBuilder('config');

      // Apply filters
      if (queryDto.category) {
        queryBuilder.andWhere('config.category = :category', { category: queryDto.category });
      }

      if (queryDto.type) {
        queryBuilder.andWhere('config.type = :type', { type: queryDto.type });
      }

      if (queryDto.status) {
        queryBuilder.andWhere('config.status = :status', { status: queryDto.status });
      }

      if (queryDto.environment) {
        queryBuilder.andWhere('config.environment = :environment', {
          environment: queryDto.environment,
        });
      }

      if (queryDto.is_encrypted !== undefined) {
        queryBuilder.andWhere('config.is_encrypted = :is_encrypted', {
          is_encrypted: queryDto.is_encrypted,
        });
      }

      if (queryDto.is_readonly !== undefined) {
        queryBuilder.andWhere('config.is_readonly = :is_readonly', {
          is_readonly: queryDto.is_readonly,
        });
      }

      if (queryDto.is_system !== undefined) {
        queryBuilder.andWhere('config.is_system = :is_system', {
          is_system: queryDto.is_system,
        });
      }

      if (queryDto.search) {
        queryBuilder.andWhere(
          '(config.name ILIKE :search OR config.description ILIKE :search OR config.key ILIKE :search)',
          { search: `%${queryDto.search}%` },
        );
      }

      // Apply sorting
      queryBuilder.orderBy(`config.${queryDto.sort_by}`, queryDto.sort_order);

      // Apply pagination
      queryBuilder.skip(queryDto.offset).take(queryDto.limit);

      const [configs, total] = await queryBuilder.getManyAndCount();

      return {
        configs: configs.map((config) => this.mapToSystemConfigResponseDto(config)),
        total,
        page: Math.floor(queryDto.offset / queryDto.limit) + 1,
        limit: queryDto.limit,
      };
    } catch (error) {
      this.logger.error('Failed to get system configs:', error);
      throw new BadRequestException('Failed to get system configs');
    }
  }

  async getSystemConfigByKey(key: string): Promise<SystemConfigResponseDto> {
    try {
      const config = await this.systemConfigRepository.findOne({ where: { key } });
      if (!config) {
        throw new NotFoundException(`System config with key '${key}' not found`);
      }
      return this.mapToSystemConfigResponseDto(config);
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error('Failed to get system config by key:', error);
      throw new BadRequestException('Failed to get system config');
    }
  }

  async updateSystemConfig(
    id: string,
    updateDto: UpdateSystemConfigDto,
    adminId: string,
  ): Promise<SystemConfigResponseDto> {
    try {
      const config = await this.systemConfigRepository.findOne({ where: { id } });
      if (!config) {
        throw new NotFoundException(`System config with ID ${id} not found`);
      }

      if (config.is_readonly) {
        throw new BadRequestException('Cannot update readonly configuration');
      }

      // Increment version
      config.version += 1;
      config.updated_by = adminId;
      config.last_updated_at = new Date();

      Object.assign(config, updateDto);
      const updatedConfig = await this.systemConfigRepository.save(config);
      return this.mapToSystemConfigResponseDto(updatedConfig);
    } catch (error) {
      if (error instanceof NotFoundException || error instanceof BadRequestException) {
        throw error;
      }
      this.logger.error('Failed to update system config:', error);
      throw new BadRequestException('Failed to update system config');
    }
  }

  async deleteSystemConfig(id: string): Promise<void> {
    try {
      const config = await this.systemConfigRepository.findOne({ where: { id } });
      if (!config) {
        throw new NotFoundException(`System config with ID ${id} not found`);
      }

      if (config.is_system) {
        throw new BadRequestException('Cannot delete system configuration');
      }

      await this.systemConfigRepository.delete(id);
    } catch (error) {
      if (error instanceof NotFoundException || error instanceof BadRequestException) {
        throw error;
      }
      this.logger.error('Failed to delete system config:', error);
      throw new BadRequestException('Failed to delete system config');
    }
  }

  // --- System Monitor Methods ---

  async createSystemMonitor(
    createDto: CreateSystemMonitorDto,
  ): Promise<SystemMonitorResponseDto> {
    try {
      const monitor = this.systemMonitorRepository.create(createDto);
      const savedMonitor = await this.systemMonitorRepository.save(monitor);
      return this.mapToSystemMonitorResponseDto(savedMonitor);
    } catch (error) {
      this.logger.error('Failed to create system monitor:', error);
      throw new BadRequestException('Failed to create system monitor');
    }
  }

  async getSystemMonitors(queryDto: SystemMonitorQueryDto): Promise<{
    monitors: SystemMonitorResponseDto[];
    total: number;
    page: number;
    limit: number;
  }> {
    try {
      const queryBuilder = this.systemMonitorRepository.createQueryBuilder('monitor');

      // Apply filters
      if (queryDto.monitor_type) {
        queryBuilder.andWhere('monitor.monitor_type = :monitor_type', {
          monitor_type: queryDto.monitor_type,
        });
      }

      if (queryDto.status) {
        queryBuilder.andWhere('monitor.status = :status', { status: queryDto.status });
      }

      if (queryDto.alert_level) {
        queryBuilder.andWhere('monitor.alert_level = :alert_level', {
          alert_level: queryDto.alert_level,
        });
      }

      if (queryDto.is_active !== undefined) {
        queryBuilder.andWhere('monitor.is_active = :is_active', {
          is_active: queryDto.is_active,
        });
      }

      if (queryDto.is_paused !== undefined) {
        queryBuilder.andWhere('monitor.is_paused = :is_paused', {
          is_paused: queryDto.is_paused,
        });
      }

      if (queryDto.search) {
        queryBuilder.andWhere(
          '(monitor.name ILIKE :search OR monitor.description ILIKE :search)',
          { search: `%${queryDto.search}%` },
        );
      }

      // Apply sorting
      queryBuilder.orderBy(`monitor.${queryDto.sort_by}`, queryDto.sort_order);

      // Apply pagination
      queryBuilder.skip(queryDto.offset).take(queryDto.limit);

      const [monitors, total] = await queryBuilder.getManyAndCount();

      return {
        monitors: monitors.map((monitor) => this.mapToSystemMonitorResponseDto(monitor)),
        total,
        page: Math.floor(queryDto.offset / queryDto.limit) + 1,
        limit: queryDto.limit,
      };
    } catch (error) {
      this.logger.error('Failed to get system monitors:', error);
      throw new BadRequestException('Failed to get system monitors');
    }
  }

  async getSystemMonitorById(id: string): Promise<SystemMonitorResponseDto> {
    try {
      const monitor = await this.systemMonitorRepository.findOne({ where: { id } });
      if (!monitor) {
        throw new NotFoundException(`System monitor with ID ${id} not found`);
      }
      return this.mapToSystemMonitorResponseDto(monitor);
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error('Failed to get system monitor by ID:', error);
      throw new BadRequestException('Failed to get system monitor');
    }
  }

  async updateSystemMonitor(
    id: string,
    updateDto: UpdateSystemMonitorDto,
  ): Promise<SystemMonitorResponseDto> {
    try {
      const monitor = await this.systemMonitorRepository.findOne({ where: { id } });
      if (!monitor) {
        throw new NotFoundException(`System monitor with ID ${id} not found`);
      }

      Object.assign(monitor, updateDto);
      const updatedMonitor = await this.systemMonitorRepository.save(monitor);
      return this.mapToSystemMonitorResponseDto(updatedMonitor);
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error('Failed to update system monitor:', error);
      throw new BadRequestException('Failed to update system monitor');
    }
  }

  async deleteSystemMonitor(id: string): Promise<void> {
    try {
      const result = await this.systemMonitorRepository.delete(id);
      if (result.affected === 0) {
        throw new NotFoundException(`System monitor with ID ${id} not found`);
      }
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error('Failed to delete system monitor:', error);
      throw new BadRequestException('Failed to delete system monitor');
    }
  }

  // --- Admin Notification Methods ---

  async createAdminNotification(
    createDto: CreateAdminNotificationDto,
  ): Promise<AdminNotificationResponseDto> {
    try {
      const notification = this.adminNotificationRepository.create({
        ...createDto,
        scheduled_at: createDto.scheduled_at ? new Date(createDto.scheduled_at) : undefined,
        expires_at: createDto.expires_at ? new Date(createDto.expires_at) : undefined,
      });

      const savedNotification = await this.adminNotificationRepository.save(notification);
      return this.mapToAdminNotificationResponseDto(savedNotification);
    } catch (error) {
      this.logger.error('Failed to create admin notification:', error);
      throw new BadRequestException('Failed to create admin notification');
    }
  }

  async getAdminNotifications(queryDto: AdminNotificationQueryDto): Promise<{
    notifications: AdminNotificationResponseDto[];
    total: number;
    page: number;
    limit: number;
  }> {
    try {
      const queryBuilder = this.adminNotificationRepository.createQueryBuilder('notification');

      // Apply filters
      if (queryDto.type) {
        queryBuilder.andWhere('notification.type = :type', { type: queryDto.type });
      }

      if (queryDto.priority) {
        queryBuilder.andWhere('notification.priority = :priority', {
          priority: queryDto.priority,
        });
      }

      if (queryDto.status) {
        queryBuilder.andWhere('notification.status = :status', { status: queryDto.status });
      }

      if (queryDto.channel) {
        queryBuilder.andWhere('notification.channel = :channel', { channel: queryDto.channel });
      }

      if (queryDto.admin_id) {
        queryBuilder.andWhere('notification.admin_id = :admin_id', {
          admin_id: queryDto.admin_id,
        });
      }

      if (queryDto.is_read !== undefined) {
        queryBuilder.andWhere('notification.is_read = :is_read', {
          is_read: queryDto.is_read,
        });
      }

      if (queryDto.is_acknowledged !== undefined) {
        queryBuilder.andWhere('notification.is_acknowledged = :is_acknowledged', {
          is_acknowledged: queryDto.is_acknowledged,
        });
      }

      if (queryDto.is_escalated !== undefined) {
        queryBuilder.andWhere('notification.is_escalated = :is_escalated', {
          is_escalated: queryDto.is_escalated,
        });
      }

      if (queryDto.start_date && queryDto.end_date) {
        queryBuilder.andWhere('notification.created_at BETWEEN :start_date AND :end_date', {
          start_date: queryDto.start_date,
          end_date: queryDto.end_date,
        });
      }

      if (queryDto.search) {
        queryBuilder.andWhere(
          '(notification.title ILIKE :search OR notification.message ILIKE :search)',
          { search: `%${queryDto.search}%` },
        );
      }

      // Apply sorting
      queryBuilder.orderBy(`notification.${queryDto.sort_by}`, queryDto.sort_order);

      // Apply pagination
      queryBuilder.skip(queryDto.offset).take(queryDto.limit);

      const [notifications, total] = await queryBuilder.getManyAndCount();

      return {
        notifications: notifications.map((notification) =>
          this.mapToAdminNotificationResponseDto(notification),
        ),
        total,
        page: Math.floor(queryDto.offset / queryDto.limit) + 1,
        limit: queryDto.limit,
      };
    } catch (error) {
      this.logger.error('Failed to get admin notifications:', error);
      throw new BadRequestException('Failed to get admin notifications');
    }
  }

  async getAdminNotificationById(id: string): Promise<AdminNotificationResponseDto> {
    try {
      const notification = await this.adminNotificationRepository.findOne({ where: { id } });
      if (!notification) {
        throw new NotFoundException(`Admin notification with ID ${id} not found`);
      }
      return this.mapToAdminNotificationResponseDto(notification);
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error('Failed to get admin notification by ID:', error);
      throw new BadRequestException('Failed to get admin notification');
    }
  }

  async updateAdminNotification(
    id: string,
    updateDto: UpdateAdminNotificationDto,
  ): Promise<AdminNotificationResponseDto> {
    try {
      const notification = await this.adminNotificationRepository.findOne({ where: { id } });
      if (!notification) {
        throw new NotFoundException(`Admin notification with ID ${id} not found`);
      }

      Object.assign(notification, updateDto);
      if (updateDto.scheduled_at) {
        notification.scheduled_at = new Date(updateDto.scheduled_at);
      }
      if (updateDto.expires_at) {
        notification.expires_at = new Date(updateDto.expires_at);
      }

      const updatedNotification = await this.adminNotificationRepository.save(notification);
      return this.mapToAdminNotificationResponseDto(updatedNotification);
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error('Failed to update admin notification:', error);
      throw new BadRequestException('Failed to update admin notification');
    }
  }

  async deleteAdminNotification(id: string): Promise<void> {
    try {
      const result = await this.adminNotificationRepository.delete(id);
      if (result.affected === 0) {
        throw new NotFoundException(`Admin notification with ID ${id} not found`);
      }
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error('Failed to delete admin notification:', error);
      throw new BadRequestException('Failed to delete admin notification');
    }
  }

  // --- Dashboard Methods ---

  async getAdminDashboardStats(): Promise<AdminDashboardStatsDto> {
    try {
      // Get user statistics
      const totalUsers = await this.userRepository.count();
      const activeUsers = await this.userRepository.count({
        where: {
          is_active: true,
        },
      });

      // Get action statistics
      const pendingActions = await this.adminActionRepository.count({
        where: { status: AdminActionStatus.PENDING },
      });

      // Get notification statistics
      const unreadNotifications = await this.adminNotificationRepository.count({
        where: { is_read: false },
      });

      // Get system health
      const criticalMonitors = await this.systemMonitorRepository.count({
        where: { status: MonitorStatus.CRITICAL },
      });

      // Calculate system uptime (simplified)
      const systemUptime = 99.9; // This would be calculated from actual monitoring data

      return {
        total_users: totalUsers,
        active_users: activeUsers,
        total_listings: 0, // Would be calculated from listings service
        active_listings: 0, // Would be calculated from listings service
        total_orders: 0, // Would be calculated from orders service
        pending_orders: 0, // Would be calculated from orders service
        total_revenue: 0, // Would be calculated from payments service
        system_health: criticalMonitors > 0 ? 'critical' : 'healthy',
        pending_actions: pendingActions,
        critical_alerts: criticalMonitors,
        unread_notifications: unreadNotifications,
        system_uptime: systemUptime,
      };
    } catch (error) {
      this.logger.error('Failed to get admin dashboard stats:', error);
      throw new BadRequestException('Failed to get admin dashboard stats');
    }
  }

  async getSystemHealth(): Promise<SystemHealthDto> {
    try {
      // Get monitor statuses
      const monitors = await this.systemMonitorRepository.find({
        where: { is_active: true },
      });

      const services = monitors.map((monitor) => ({
        name: monitor.name,
        status: monitor.status,
        response_time: monitor.metrics?.response_time,
        last_check: monitor.last_check,
      }));

      // Get database status (simplified)
      const database = {
        status: 'healthy',
        connections: 10,
        response_time: 50,
      };

      // Get storage status (simplified)
      const storage = {
        status: 'healthy',
        used_space: 50000000000, // 50GB
        total_space: 100000000000, // 100GB
        usage_percentage: 50,
      };

      // Get performance metrics (simplified)
      const performance = {
        cpu_usage: 25,
        memory_usage: 60,
        disk_usage: 50,
        load_average: 1.2,
      };

      // Get alerts
      const alerts = monitors
        .filter((monitor) => monitor.status === MonitorStatus.CRITICAL)
        .map((monitor) => ({
          level: monitor.alert_level,
          message: monitor.last_error || 'Monitor is in critical state',
          timestamp: monitor.last_failure || new Date(),
        }));

      const overallStatus = alerts.length > 0 ? 'critical' : 'healthy';

      return {
        status: overallStatus,
        services,
        database,
        storage,
        performance,
        alerts,
      };
    } catch (error) {
      this.logger.error('Failed to get system health:', error);
      throw new BadRequestException('Failed to get system health');
    }
  }

  // --- Scheduled Tasks ---

  // @Cron(CronExpression.EVERY_MINUTE)
  async checkSystemMonitors(): Promise<void> {
    try {
      const activeMonitors = await this.systemMonitorRepository.find({
        where: { is_active: true, is_paused: false },
      });

      for (const monitor of activeMonitors) {
        if (this.shouldCheckMonitor(monitor)) {
          await this.performMonitorCheck(monitor);
        }
      }
    } catch (error) {
      this.logger.error('Failed to check system monitors:', error);
    }
  }

  // @Cron(CronExpression.EVERY_5_MINUTES)
  async processScheduledNotifications(): Promise<void> {
    try {
      const scheduledNotifications = await this.adminNotificationRepository.find({
        where: {
          status: NotificationStatus.PENDING,
          scheduled_at: Not(IsNull()),
        },
      });

      const now = new Date();
      for (const notification of scheduledNotifications) {
        if (notification.scheduled_at && notification.scheduled_at <= now) {
          await this.sendNotification(notification);
        }
      }
    } catch (error) {
      this.logger.error('Failed to process scheduled notifications:', error);
    }
  }

  // --- Private Helper Methods ---

  private async executeActionByType(action: AdminAction): Promise<void> {
    switch (action.action_type) {
      case AdminActionType.USER_SUSPENDED:
        await this.suspendUser(action.entity_id);
        break;
      case AdminActionType.USER_UNSUSPENDED:
        await this.activateUser(action.entity_id);
        break;
      case AdminActionType.LISTING_APPROVED:
        await this.approveListing(action.entity_id);
        break;
      case AdminActionType.LISTING_REJECTED:
        await this.rejectListing(action.entity_id);
        break;
      // Add more action types as needed
      default:
        this.logger.warn(`Unknown action type: ${action.action_type}`);
    }
  }

  private async suspendUser(userId: string): Promise<void> {
    // Implementation would suspend the user
    this.logger.log(`Suspending user: ${userId}`);
  }

  private async activateUser(userId: string): Promise<void> {
    // Implementation would activate the user
    this.logger.log(`Activating user: ${userId}`);
  }

  private async approveListing(listingId: string): Promise<void> {
    // Implementation would approve the listing
    this.logger.log(`Approving listing: ${listingId}`);
  }

  private async rejectListing(listingId: string): Promise<void> {
    // Implementation would reject the listing
    this.logger.log(`Rejecting listing: ${listingId}`);
  }

  private shouldCheckMonitor(monitor: SystemMonitor): boolean {
    if (!monitor.next_check) {
      return true;
    }
    return monitor.next_check <= new Date();
  }

  private async performMonitorCheck(monitor: SystemMonitor): Promise<void> {
    try {
      const startTime = Date.now();
      
      // Perform the actual check based on monitor type
      let isHealthy = false;
      let responseTime = 0;
      let error: string | null = null;

      if (monitor.monitor_type === MonitorType.API && monitor.endpoint) {
        // Perform HTTP check
        const response = await fetch(monitor.endpoint, {
          method: monitor.method || 'GET',
          headers: monitor.headers || {},
          body: monitor.body || undefined,
          signal: AbortSignal.timeout(monitor.timeout_ms),
        });

        responseTime = Date.now() - startTime;
        isHealthy = response.ok;

        if (!isHealthy) {
          error = `HTTP ${response.status}: ${response.statusText}`;
        }
      } else {
        // For other monitor types, implement specific checks
        isHealthy = true;
        responseTime = Date.now() - startTime;
      }

      // Update monitor status
      monitor.status = isHealthy ? MonitorStatus.HEALTHY : MonitorStatus.CRITICAL;
      monitor.last_check = new Date();
      monitor.next_check = new Date(Date.now() + monitor.check_interval_seconds * 1000);

      if (isHealthy) {
        monitor.last_success = new Date();
        monitor.consecutive_successes += 1;
        monitor.consecutive_failures = 0;
        monitor.last_error = null;
      } else {
        monitor.last_failure = new Date();
        monitor.consecutive_failures += 1;
        monitor.consecutive_successes = 0;
        monitor.last_error = error;
      }

      // Update metrics
      monitor.metrics = {
        ...monitor.metrics,
        response_time: responseTime,
        response_time_avg: this.calculateAverageResponseTime(monitor, responseTime),
        success_rate: this.calculateSuccessRate(monitor),
        availability: this.calculateAvailability(monitor),
        total_checks: (monitor.metrics?.total_checks || 0) + 1,
        total_successes: isHealthy ? (monitor.metrics?.total_successes || 0) + 1 : monitor.metrics?.total_successes || 0,
        total_failures: !isHealthy ? (monitor.metrics?.total_failures || 0) + 1 : monitor.metrics?.total_failures || 0,
      };

      await this.systemMonitorRepository.save(monitor);

      // Send alert if needed
      if (!isHealthy && monitor.consecutive_failures >= (monitor.alert_rules?.consecutive_failures || 3)) {
        await this.sendMonitorAlert(monitor);
      }
    } catch (error) {
      this.logger.error(`Failed to check monitor ${monitor.id}:`, error);
      
      // Update monitor with error
      monitor.status = MonitorStatus.CRITICAL;
      monitor.last_check = new Date();
      monitor.last_failure = new Date();
      monitor.consecutive_failures += 1;
      monitor.consecutive_successes = 0;
      monitor.last_error = error.message;
      
      await this.systemMonitorRepository.save(monitor);
    }
  }

  private calculateAverageResponseTime(monitor: SystemMonitor, currentResponseTime: number): number {
    const currentAvg = monitor.metrics?.response_time_avg || 0;
    const totalChecks = (monitor.metrics?.total_checks || 0) + 1;
    return (currentAvg * (totalChecks - 1) + currentResponseTime) / totalChecks;
  }

  private calculateSuccessRate(monitor: SystemMonitor): number {
    const totalChecks = monitor.metrics?.total_checks || 0;
    const totalSuccesses = monitor.metrics?.total_successes || 0;
    return totalChecks > 0 ? (totalSuccesses / totalChecks) * 100 : 0;
  }

  private calculateAvailability(monitor: SystemMonitor): number {
    const totalChecks = monitor.metrics?.total_checks || 0;
    const totalSuccesses = monitor.metrics?.total_successes || 0;
    return totalChecks > 0 ? (totalSuccesses / totalChecks) * 100 : 100;
  }

  private async sendMonitorAlert(monitor: SystemMonitor): Promise<void> {
    // Create notification for monitor alert
    const notification = this.adminNotificationRepository.create({
      type: NotificationType.SYSTEM_ALERT,
      priority: NotificationPriority.HIGH,
      channel: NotificationChannel.IN_APP,
      title: `Monitor Alert: ${monitor.name}`,
      message: `Monitor ${monitor.name} is in ${monitor.status} state. ${monitor.last_error || 'No additional details.'}`,
      metadata: {
        monitor_id: monitor.id,
        alert_level: monitor.alert_level,
        consecutive_failures: monitor.consecutive_failures,
      },
    });

    await this.adminNotificationRepository.save(notification);
  }

  private async sendNotification(notification: AdminNotification): Promise<void> {
    try {
      // Update status to sent
      notification.status = NotificationStatus.SENT;
      notification.sent_at = new Date();
      
      // Here you would implement actual notification sending based on channel
      // For now, just mark as delivered
      notification.status = NotificationStatus.DELIVERED;
      notification.delivered_at = new Date();
      
      await this.adminNotificationRepository.save(notification);
    } catch (error) {
      this.logger.error(`Failed to send notification ${notification.id}:`, error);
      notification.status = NotificationStatus.FAILED;
      notification.error_message = error.message;
      await this.adminNotificationRepository.save(notification);
    }
  }

  // --- Mapping Methods ---

  private mapToAdminActionResponseDto(action: AdminAction): AdminActionResponseDto {
    return {
      id: action.id,
      action_type: action.action_type,
      status: action.status,
      priority: action.priority,
      admin_id: action.admin_id,
      title: action.title,
      description: action.description,
      entity_type: action.entity_type,
      entity_id: action.entity_id,
      metadata: action.metadata,
      context: action.context,
      scheduled_at: action.scheduled_at,
      started_at: action.started_at,
      completed_at: action.completed_at,
      expires_at: action.expires_at,
      created_at: action.created_at,
      updated_at: action.updated_at,
      isOverdue: action.isOverdue,
      isExpired: action.isExpired,
      duration: action.duration,
      isHighPriority: action.isHighPriority,
      isUrgent: action.isUrgent,
    };
  }

  private mapToSystemConfigResponseDto(config: SystemConfig): SystemConfigResponseDto {
    return {
      id: config.id,
      key: config.key,
      name: config.name,
      description: config.description,
      category: config.category,
      type: config.type,
      status: config.status,
      value: config.value,
      default_value: config.default_value,
      validation_rules: config.validation_rules,
      metadata: config.metadata,
      updated_by: config.updated_by,
      last_updated_at: config.last_updated_at,
      version: config.version,
      is_encrypted: config.is_encrypted,
      is_readonly: config.is_readonly,
      is_system: config.is_system,
      environment: config.environment,
      created_at: config.created_at,
      updated_at: config.updated_at,
      isModified: config.isModified,
      isDefault: config.isDefault,
      isSensitive: config.isSensitive,
      hasValidationErrors: config.hasValidationErrors,
    };
  }

  private mapToSystemMonitorResponseDto(monitor: SystemMonitor): SystemMonitorResponseDto {
    return {
      id: monitor.id,
      name: monitor.name,
      description: monitor.description,
      monitor_type: monitor.monitor_type,
      status: monitor.status,
      endpoint: monitor.endpoint,
      method: monitor.method,
      timeout_ms: monitor.timeout_ms,
      check_interval_seconds: monitor.check_interval_seconds,
      retry_count: monitor.retry_count,
      headers: monitor.headers,
      body: monitor.body,
      expected_response: monitor.expected_response,
      alert_rules: monitor.alert_rules,
      alert_level: monitor.alert_level,
      metrics: monitor.metrics,
      metadata: monitor.metadata,
      last_check: monitor.last_check,
      last_success: monitor.last_success,
      last_failure: monitor.last_failure,
      next_check: monitor.next_check,
      is_active: monitor.is_active,
      is_paused: monitor.is_paused,
      last_error: monitor.last_error,
      consecutive_failures: monitor.consecutive_failures,
      consecutive_successes: monitor.consecutive_successes,
      created_at: monitor.created_at,
      updated_at: monitor.updated_at,
      isHealthy: monitor.isHealthy,
      isUnhealthy: monitor.isUnhealthy,
      isOverdue: monitor.isOverdue,
      uptimePercentage: monitor.uptimePercentage,
      averageResponseTime: monitor.averageResponseTime,
      needsAttention: monitor.needsAttention,
    };
  }

  private mapToAdminNotificationResponseDto(notification: AdminNotification): AdminNotificationResponseDto {
    return {
      id: notification.id,
      type: notification.type,
      priority: notification.priority,
      status: notification.status,
      channel: notification.channel,
      admin_id: notification.admin_id,
      title: notification.title,
      message: notification.message,
      description: notification.description,
      action_url: notification.action_url,
      action_text: notification.action_text,
      metadata: notification.metadata,
      delivery_info: notification.delivery_info,
      context: notification.context,
      scheduled_at: notification.scheduled_at,
      sent_at: notification.sent_at,
      delivered_at: notification.delivered_at,
      read_at: notification.read_at,
      expires_at: notification.expires_at,
      is_read: notification.is_read,
      is_acknowledged: notification.is_acknowledged,
      is_escalated: notification.is_escalated,
      error_message: notification.error_message,
      created_at: notification.created_at,
      updated_at: notification.updated_at,
      isOverdue: notification.isOverdue,
      isExpired: notification.isExpired,
      isHighPriority: notification.isHighPriority,
      isUrgent: notification.isUrgent,
      timeToExpiry: notification.timeToExpiry,
      age: notification.age,
    };
  }
}
