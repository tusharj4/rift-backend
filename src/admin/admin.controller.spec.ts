import { Test, TestingModule } from '@nestjs/testing';
import { AdminController } from './admin.controller';
import { AdminService } from './admin.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { UserRole } from '../database/entities/user.entity';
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
import { AdminActionType, AdminActionStatus, AdminActionPriority } from './entities/admin-action.entity';
import { ConfigCategory, ConfigType, ConfigStatus } from './entities/system-config.entity';
import { MonitorType, MonitorStatus, AlertLevel } from './entities/system-monitor.entity';
import { NotificationType, NotificationPriority, NotificationStatus, NotificationChannel } from './entities/admin-notification.entity';

describe('AdminController', () => {
  let controller: AdminController;
  let adminService: AdminService;

  const mockUser = {
    id: 'admin-1',
    email: 'admin@example.com',
    roles: [UserRole.ADMIN],
  };

  const mockRequest = {
    user: mockUser,
  };

  const mockAdminActionResponse: AdminActionResponseDto = {
    id: 'action-1',
    action_type: AdminActionType.USER_SUSPENDED,
    status: AdminActionStatus.PENDING,
    priority: AdminActionPriority.HIGH,
    admin_id: 'admin-1',
    title: 'Suspend User',
    description: 'Suspend user for policy violation',
    entity_type: 'User',
    entity_id: 'user-1',
    metadata: { reason: 'Policy violation' },
    context: { ip_address: '192.168.1.1' },
    scheduled_at: null,
    started_at: null,
    completed_at: null,
    expires_at: null,
    created_at: new Date(),
    updated_at: new Date(),
    isOverdue: false,
    isExpired: false,
    duration: 0,
    isHighPriority: true,
    isUrgent: false,
  };

  const mockSystemConfigResponse: SystemConfigResponseDto = {
    id: 'config-1',
    key: 'app.name',
    name: 'Application Name',
    description: 'The name of the application',
    category: ConfigCategory.GENERAL,
    type: ConfigType.STRING,
    status: ConfigStatus.ACTIVE,
    value: 'Rift Marketplace',
    default_value: 'Rift',
    validation_rules: { min_length: 1, max_length: 100 },
    metadata: { version: '1.0.0' },
    updated_by: 'admin-1',
    last_updated_at: new Date(),
    version: 1,
    is_encrypted: false,
    is_readonly: false,
    is_system: false,
    environment: 'production',
    created_at: new Date(),
    updated_at: new Date(),
    isModified: false,
    isDefault: false,
    isSensitive: false,
    hasValidationErrors: false,
  };

  const mockSystemMonitorResponse: SystemMonitorResponseDto = {
    id: 'monitor-1',
    name: 'API Health Check',
    description: 'Monitor API endpoint health',
    monitor_type: MonitorType.API,
    status: MonitorStatus.HEALTHY,
    endpoint: 'https://api.example.com/health',
    method: 'GET',
    timeout_ms: 5000,
    check_interval_seconds: 60,
    retry_count: 3,
    headers: { 'User-Agent': 'Rift-Monitor' },
    body: null,
    expected_response: { status_code: 200 },
    alert_rules: { consecutive_failures: 3 },
    alert_level: AlertLevel.INFO,
    metrics: { response_time: 150, success_rate: 99.9 },
    metadata: { team: 'platform' },
    last_check: new Date(),
    last_success: new Date(),
    last_failure: null,
    next_check: new Date(Date.now() + 60000),
    is_active: true,
    is_paused: false,
    last_error: null,
    consecutive_failures: 0,
    consecutive_successes: 10,
    created_at: new Date(),
    updated_at: new Date(),
    isHealthy: true,
    isUnhealthy: false,
    isOverdue: false,
    uptimePercentage: 99.9,
    averageResponseTime: 150,
    needsAttention: false,
  };

  const mockAdminNotificationResponse: AdminNotificationResponseDto = {
    id: 'notification-1',
    type: NotificationType.SYSTEM_ALERT,
    priority: NotificationPriority.HIGH,
    status: NotificationStatus.PENDING,
    channel: NotificationChannel.IN_APP,
    admin_id: 'admin-1',
    title: 'System Alert',
    message: 'Database connection issue detected',
    description: 'The database is experiencing connection timeouts',
    action_url: '/admin/monitors/db-monitor',
    action_text: 'View Details',
    metadata: { monitor_id: 'monitor-1' },
    delivery_info: { recipient_email: 'admin@example.com' },
    context: { source: 'system_monitor' },
    scheduled_at: null,
    sent_at: null,
    delivered_at: null,
    read_at: null,
    expires_at: null,
    is_read: false,
    is_acknowledged: false,
    is_escalated: false,
    error_message: null,
    created_at: new Date(),
    updated_at: new Date(),
    isOverdue: false,
    isExpired: false,
    isHighPriority: true,
    isUrgent: false,
    timeToExpiry: 0,
    age: 5,
  };

  const mockDashboardStats: AdminDashboardStatsDto = {
    total_users: 100,
    active_users: 50,
    total_listings: 25,
    active_listings: 20,
    total_orders: 150,
    pending_orders: 5,
    total_revenue: 50000,
    system_health: 'healthy',
    pending_actions: 3,
    critical_alerts: 0,
    unread_notifications: 2,
    system_uptime: 99.9,
  };

  const mockSystemHealth: SystemHealthDto = {
    status: 'healthy',
    services: [
      {
        name: 'API Health Check',
        status: 'healthy',
        response_time: 150,
        last_check: new Date(),
      },
    ],
    database: {
      status: 'healthy',
      connections: 10,
      response_time: 50,
    },
    storage: {
      status: 'healthy',
      used_space: 50000000000,
      total_space: 100000000000,
      usage_percentage: 50,
    },
    performance: {
      cpu_usage: 25,
      memory_usage: 60,
      disk_usage: 50,
      load_average: 1.2,
    },
    alerts: [],
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AdminController],
      providers: [
        {
          provide: AdminService,
          useValue: {
            createAdminAction: jest.fn(),
            getAdminActions: jest.fn(),
            getAdminActionById: jest.fn(),
            updateAdminAction: jest.fn(),
            deleteAdminAction: jest.fn(),
            executeAdminAction: jest.fn(),
            createSystemConfig: jest.fn(),
            getSystemConfigs: jest.fn(),
            getSystemConfigByKey: jest.fn(),
            updateSystemConfig: jest.fn(),
            deleteSystemConfig: jest.fn(),
            createSystemMonitor: jest.fn(),
            getSystemMonitors: jest.fn(),
            getSystemMonitorById: jest.fn(),
            updateSystemMonitor: jest.fn(),
            deleteSystemMonitor: jest.fn(),
            createAdminNotification: jest.fn(),
            getAdminNotifications: jest.fn(),
            getAdminNotificationById: jest.fn(),
            updateAdminNotification: jest.fn(),
            deleteAdminNotification: jest.fn(),
            getAdminDashboardStats: jest.fn(),
            getSystemHealth: jest.fn(),
          },
        },
        {
          provide: JwtAuthGuard,
          useValue: { canActivate: jest.fn(() => true) },
        },
        {
          provide: RolesGuard,
          useValue: { canActivate: jest.fn(() => true) },
        },
      ],
    }).compile();

    controller = module.get<AdminController>(AdminController);
    adminService = module.get<AdminService>(AdminService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('Admin Actions', () => {
    describe('createAdminAction', () => {
      it('should create an admin action', async () => {
        const createDto: CreateAdminActionDto = {
          action_type: AdminActionType.USER_SUSPENDED,
          priority: AdminActionPriority.HIGH,
          title: 'Suspend User',
          description: 'Suspend user for policy violation',
          entity_type: 'User',
          entity_id: 'user-1',
        };

        jest.spyOn(adminService, 'createAdminAction').mockResolvedValue(mockAdminActionResponse);

        const result = await controller.createAdminAction(createDto, mockRequest);

        expect(result).toEqual(mockAdminActionResponse);
        expect(adminService.createAdminAction).toHaveBeenCalledWith(createDto, 'admin-1');
      });
    });

    describe('getAdminActions', () => {
      it('should return paginated admin actions', async () => {
        const queryDto: AdminActionQueryDto = {
          limit: 10,
          offset: 0,
          sort_by: 'created_at',
          sort_order: 'DESC',
        };

        const mockResponse = {
          actions: [mockAdminActionResponse],
          total: 1,
          page: 1,
          limit: 10,
        };

        jest.spyOn(adminService, 'getAdminActions').mockResolvedValue(mockResponse);

        const result = await controller.getAdminActions(queryDto);

        expect(result).toEqual(mockResponse);
        expect(adminService.getAdminActions).toHaveBeenCalledWith(queryDto);
      });
    });

    describe('getAdminActionById', () => {
      it('should return admin action by id', async () => {
        jest.spyOn(adminService, 'getAdminActionById').mockResolvedValue(mockAdminActionResponse);

        const result = await controller.getAdminActionById('action-1');

        expect(result).toEqual(mockAdminActionResponse);
        expect(adminService.getAdminActionById).toHaveBeenCalledWith('action-1');
      });
    });

    describe('updateAdminAction', () => {
      it('should update admin action', async () => {
        const updateDto: UpdateAdminActionDto = {
          status: AdminActionStatus.IN_PROGRESS,
          priority: AdminActionPriority.URGENT,
        };

        const updatedResponse = { ...mockAdminActionResponse, ...updateDto, scheduled_at: new Date(), expires_at: new Date() };

        jest.spyOn(adminService, 'updateAdminAction').mockResolvedValue(updatedResponse);

        const result = await controller.updateAdminAction('action-1', updateDto);

        expect(result).toEqual(updatedResponse);
        expect(adminService.updateAdminAction).toHaveBeenCalledWith('action-1', updateDto);
      });
    });

    describe('deleteAdminAction', () => {
      it('should delete admin action', async () => {
        jest.spyOn(adminService, 'deleteAdminAction').mockResolvedValue(undefined);

        await controller.deleteAdminAction('action-1');

        expect(adminService.deleteAdminAction).toHaveBeenCalledWith('action-1');
      });
    });

    describe('executeAdminAction', () => {
      it('should execute admin action', async () => {
        const executedResponse = { ...mockAdminActionResponse, status: AdminActionStatus.COMPLETED };

        jest.spyOn(adminService, 'executeAdminAction').mockResolvedValue(executedResponse);

        const result = await controller.executeAdminAction('action-1', mockRequest);

        expect(result).toEqual(executedResponse);
        expect(adminService.executeAdminAction).toHaveBeenCalledWith('action-1', 'admin-1');
      });
    });
  });

  describe('System Configuration', () => {
    describe('createSystemConfig', () => {
      it('should create system config', async () => {
        const createDto: CreateSystemConfigDto = {
          key: 'app.name',
          name: 'Application Name',
          category: ConfigCategory.GENERAL,
          type: ConfigType.STRING,
          value: 'Rift Marketplace',
        };

        jest.spyOn(adminService, 'createSystemConfig').mockResolvedValue(mockSystemConfigResponse);

        const result = await controller.createSystemConfig(createDto, mockRequest);

        expect(result).toEqual(mockSystemConfigResponse);
        expect(adminService.createSystemConfig).toHaveBeenCalledWith(createDto, 'admin-1');
      });
    });

    describe('getSystemConfigs', () => {
      it('should return paginated system configs', async () => {
        const queryDto: SystemConfigQueryDto = {
          limit: 10,
          offset: 0,
          sort_by: 'created_at',
          sort_order: 'DESC',
        };

        const mockResponse = {
          configs: [mockSystemConfigResponse],
          total: 1,
          page: 1,
          limit: 10,
        };

        jest.spyOn(adminService, 'getSystemConfigs').mockResolvedValue(mockResponse);

        const result = await controller.getSystemConfigs(queryDto);

        expect(result).toEqual(mockResponse);
        expect(adminService.getSystemConfigs).toHaveBeenCalledWith(queryDto);
      });
    });

    describe('getSystemConfigByKey', () => {
      it('should return system config by key', async () => {
        jest.spyOn(adminService, 'getSystemConfigByKey').mockResolvedValue(mockSystemConfigResponse);

        const result = await controller.getSystemConfigByKey('app.name');

        expect(result).toEqual(mockSystemConfigResponse);
        expect(adminService.getSystemConfigByKey).toHaveBeenCalledWith('app.name');
      });
    });

    describe('updateSystemConfig', () => {
      it('should update system config', async () => {
        const updateDto: UpdateSystemConfigDto = {
          value: 'Updated App Name',
          description: 'Updated description',
        };

        const updatedResponse = { ...mockSystemConfigResponse, ...updateDto };

        jest.spyOn(adminService, 'updateSystemConfig').mockResolvedValue(updatedResponse);

        const result = await controller.updateSystemConfig('config-1', updateDto, mockRequest);

        expect(result).toEqual(updatedResponse);
        expect(adminService.updateSystemConfig).toHaveBeenCalledWith('config-1', updateDto, 'admin-1');
      });
    });

    describe('deleteSystemConfig', () => {
      it('should delete system config', async () => {
        jest.spyOn(adminService, 'deleteSystemConfig').mockResolvedValue(undefined);

        await controller.deleteSystemConfig('config-1');

        expect(adminService.deleteSystemConfig).toHaveBeenCalledWith('config-1');
      });
    });
  });

  describe('System Monitoring', () => {
    describe('createSystemMonitor', () => {
      it('should create system monitor', async () => {
        const createDto: CreateSystemMonitorDto = {
          name: 'API Health Check',
          monitor_type: MonitorType.API,
          endpoint: 'https://api.example.com/health',
        };

        jest.spyOn(adminService, 'createSystemMonitor').mockResolvedValue(mockSystemMonitorResponse);

        const result = await controller.createSystemMonitor(createDto);

        expect(result).toEqual(mockSystemMonitorResponse);
        expect(adminService.createSystemMonitor).toHaveBeenCalledWith(createDto);
      });
    });

    describe('getSystemMonitors', () => {
      it('should return paginated system monitors', async () => {
        const queryDto: SystemMonitorQueryDto = {
          limit: 10,
          offset: 0,
          sort_by: 'created_at',
          sort_order: 'DESC',
        };

        const mockResponse = {
          monitors: [mockSystemMonitorResponse],
          total: 1,
          page: 1,
          limit: 10,
        };

        jest.spyOn(adminService, 'getSystemMonitors').mockResolvedValue(mockResponse);

        const result = await controller.getSystemMonitors(queryDto);

        expect(result).toEqual(mockResponse);
        expect(adminService.getSystemMonitors).toHaveBeenCalledWith(queryDto);
      });
    });

    describe('getSystemMonitorById', () => {
      it('should return system monitor by id', async () => {
        jest.spyOn(adminService, 'getSystemMonitorById').mockResolvedValue(mockSystemMonitorResponse);

        const result = await controller.getSystemMonitorById('monitor-1');

        expect(result).toEqual(mockSystemMonitorResponse);
        expect(adminService.getSystemMonitorById).toHaveBeenCalledWith('monitor-1');
      });
    });

    describe('updateSystemMonitor', () => {
      it('should update system monitor', async () => {
        const updateDto: UpdateSystemMonitorDto = {
          name: 'Updated Monitor',
        };

        const updatedResponse = { ...mockSystemMonitorResponse, ...updateDto };

        jest.spyOn(adminService, 'updateSystemMonitor').mockResolvedValue(updatedResponse);

        const result = await controller.updateSystemMonitor('monitor-1', updateDto);

        expect(result).toEqual(updatedResponse);
        expect(adminService.updateSystemMonitor).toHaveBeenCalledWith('monitor-1', updateDto);
      });
    });

    describe('deleteSystemMonitor', () => {
      it('should delete system monitor', async () => {
        jest.spyOn(adminService, 'deleteSystemMonitor').mockResolvedValue(undefined);

        await controller.deleteSystemMonitor('monitor-1');

        expect(adminService.deleteSystemMonitor).toHaveBeenCalledWith('monitor-1');
      });
    });

    describe('checkSystemMonitor', () => {
      it('should check system monitor', async () => {
        jest.spyOn(adminService, 'getSystemMonitorById').mockResolvedValue(mockSystemMonitorResponse);

        const result = await controller.checkSystemMonitor('monitor-1');

        expect(result).toEqual(mockSystemMonitorResponse);
        expect(adminService.getSystemMonitorById).toHaveBeenCalledWith('monitor-1');
      });
    });
  });

  describe('Admin Notifications', () => {
    describe('createAdminNotification', () => {
      it('should create admin notification', async () => {
        const createDto: CreateAdminNotificationDto = {
          type: NotificationType.SYSTEM_ALERT,
          channel: NotificationChannel.IN_APP,
          title: 'System Alert',
          message: 'Database connection issue detected',
        };

        jest.spyOn(adminService, 'createAdminNotification').mockResolvedValue(mockAdminNotificationResponse);

        const result = await controller.createAdminNotification(createDto);

        expect(result).toEqual(mockAdminNotificationResponse);
        expect(adminService.createAdminNotification).toHaveBeenCalledWith(createDto);
      });
    });

    describe('getAdminNotifications', () => {
      it('should return paginated admin notifications', async () => {
        const queryDto: AdminNotificationQueryDto = {
          limit: 10,
          offset: 0,
          sort_by: 'created_at',
          sort_order: 'DESC',
        };

        const mockResponse = {
          notifications: [mockAdminNotificationResponse],
          total: 1,
          page: 1,
          limit: 10,
        };

        jest.spyOn(adminService, 'getAdminNotifications').mockResolvedValue(mockResponse);

        const result = await controller.getAdminNotifications(queryDto);

        expect(result).toEqual(mockResponse);
        expect(adminService.getAdminNotifications).toHaveBeenCalledWith(queryDto);
      });
    });

    describe('getAdminNotificationById', () => {
      it('should return admin notification by id', async () => {
        jest.spyOn(adminService, 'getAdminNotificationById').mockResolvedValue(mockAdminNotificationResponse);

        const result = await controller.getAdminNotificationById('notification-1');

        expect(result).toEqual(mockAdminNotificationResponse);
        expect(adminService.getAdminNotificationById).toHaveBeenCalledWith('notification-1');
      });
    });

    describe('updateAdminNotification', () => {
      it('should update admin notification', async () => {
        const updateDto: UpdateAdminNotificationDto = {
          status: NotificationStatus.SENT,
          is_read: true,
        };

        const updatedResponse = { ...mockAdminNotificationResponse, ...updateDto, scheduled_at: new Date(), expires_at: new Date() };

        jest.spyOn(adminService, 'updateAdminNotification').mockResolvedValue(updatedResponse);

        const result = await controller.updateAdminNotification('notification-1', updateDto);

        expect(result).toEqual(updatedResponse);
        expect(adminService.updateAdminNotification).toHaveBeenCalledWith('notification-1', updateDto);
      });
    });

    describe('deleteAdminNotification', () => {
      it('should delete admin notification', async () => {
        jest.spyOn(adminService, 'deleteAdminNotification').mockResolvedValue(undefined);

        await controller.deleteAdminNotification('notification-1');

        expect(adminService.deleteAdminNotification).toHaveBeenCalledWith('notification-1');
      });
    });

    describe('markNotificationAsRead', () => {
      it('should mark notification as read', async () => {
        const updatedResponse = { ...mockAdminNotificationResponse, is_read: true };

        jest.spyOn(adminService, 'updateAdminNotification').mockResolvedValue(updatedResponse);

        const result = await controller.markNotificationAsRead('notification-1');

        expect(result).toEqual(updatedResponse);
        expect(adminService.updateAdminNotification).toHaveBeenCalledWith('notification-1', { is_read: true });
      });
    });

    describe('acknowledgeNotification', () => {
      it('should acknowledge notification', async () => {
        const updatedResponse = { ...mockAdminNotificationResponse, is_acknowledged: true };

        jest.spyOn(adminService, 'updateAdminNotification').mockResolvedValue(updatedResponse);

        const result = await controller.acknowledgeNotification('notification-1');

        expect(result).toEqual(updatedResponse);
        expect(adminService.updateAdminNotification).toHaveBeenCalledWith('notification-1', { is_acknowledged: true });
      });
    });

    describe('sendNotification', () => {
      it('should send notification', async () => {
        jest.spyOn(adminService, 'getAdminNotificationById').mockResolvedValue(mockAdminNotificationResponse);

        const result = await controller.sendNotification('notification-1');

        expect(result).toEqual(mockAdminNotificationResponse);
        expect(adminService.getAdminNotificationById).toHaveBeenCalledWith('notification-1');
      });
    });
  });

  describe('Dashboard & Analytics', () => {
    describe('getAdminDashboardStats', () => {
      it('should return admin dashboard stats', async () => {
        jest.spyOn(adminService, 'getAdminDashboardStats').mockResolvedValue(mockDashboardStats);

        const result = await controller.getAdminDashboardStats();

        expect(result).toEqual(mockDashboardStats);
        expect(adminService.getAdminDashboardStats).toHaveBeenCalled();
      });
    });

    describe('getSystemHealth', () => {
      it('should return system health status', async () => {
        jest.spyOn(adminService, 'getSystemHealth').mockResolvedValue(mockSystemHealth);

        const result = await controller.getSystemHealth();

        expect(result).toEqual(mockSystemHealth);
        expect(adminService.getSystemHealth).toHaveBeenCalled();
      });
    });

    describe('getAdminDashboardOverview', () => {
      it('should return admin dashboard overview', async () => {
        const mockOverview = {
          stats: mockDashboardStats,
          health: mockSystemHealth,
          recent_actions: [mockAdminActionResponse],
          recent_notifications: [mockAdminNotificationResponse],
          critical_alerts: [mockSystemMonitorResponse],
        };

        jest.spyOn(adminService, 'getAdminDashboardStats').mockResolvedValue(mockDashboardStats);
        jest.spyOn(adminService, 'getSystemHealth').mockResolvedValue(mockSystemHealth);
        jest.spyOn(adminService, 'getAdminActions').mockResolvedValue({
          actions: [mockAdminActionResponse],
          total: 1,
          page: 1,
          limit: 10,
        });
        jest.spyOn(adminService, 'getAdminNotifications').mockResolvedValue({
          notifications: [mockAdminNotificationResponse],
          total: 1,
          page: 1,
          limit: 10,
        });
        jest.spyOn(adminService, 'getSystemMonitors').mockResolvedValue({
          monitors: [mockSystemMonitorResponse],
          total: 1,
          page: 1,
          limit: 10,
        });

        const result = await controller.getAdminDashboardOverview();

        expect(result).toEqual(mockOverview);
      });
    });
  });

  describe('Bulk Operations', () => {
    describe('bulkCreateAdminActions', () => {
      it('should create multiple admin actions', async () => {
        const createDtos: CreateAdminActionDto[] = [
          {
            action_type: AdminActionType.USER_SUSPENDED,
            title: 'Suspend User 1',
          },
          {
            action_type: AdminActionType.USER_SUSPENDED,
            title: 'Suspend User 2',
          },
        ];

        jest.spyOn(adminService, 'createAdminAction').mockResolvedValue(mockAdminActionResponse);

        const result = await controller.bulkCreateAdminActions(createDtos, mockRequest);

        expect(result).toHaveLength(2);
        expect(adminService.createAdminAction).toHaveBeenCalledTimes(2);
      });
    });

    describe('bulkExecuteAdminActions', () => {
      it('should execute multiple admin actions', async () => {
        const actionIds = ['action-1', 'action-2'];

        jest.spyOn(adminService, 'executeAdminAction').mockResolvedValue(mockAdminActionResponse);

        const result = await controller.bulkExecuteAdminActions(actionIds, mockRequest);

        expect(result).toHaveLength(2);
        expect(adminService.executeAdminAction).toHaveBeenCalledTimes(2);
      });
    });

    describe('bulkMarkNotificationsAsRead', () => {
      it('should mark multiple notifications as read', async () => {
        const notificationIds = ['notification-1', 'notification-2'];

        jest.spyOn(adminService, 'updateAdminNotification').mockResolvedValue(mockAdminNotificationResponse);

        const result = await controller.bulkMarkNotificationsAsRead(notificationIds);

        expect(result).toHaveLength(2);
        expect(adminService.updateAdminNotification).toHaveBeenCalledTimes(2);
      });
    });

    describe('bulkAcknowledgeNotifications', () => {
      it('should acknowledge multiple notifications', async () => {
        const notificationIds = ['notification-1', 'notification-2'];

        jest.spyOn(adminService, 'updateAdminNotification').mockResolvedValue(mockAdminNotificationResponse);

        const result = await controller.bulkAcknowledgeNotifications(notificationIds);

        expect(result).toHaveLength(2);
        expect(adminService.updateAdminNotification).toHaveBeenCalledTimes(2);
      });
    });
  });

  describe('System Management', () => {
    describe('startMaintenanceMode', () => {
      it('should start maintenance mode', async () => {
        const body = {
          reason: 'Database maintenance',
          estimated_duration: 60,
        };

        jest.spyOn(adminService, 'createAdminAction').mockResolvedValue(mockAdminActionResponse);

        const result = await controller.startMaintenanceMode(body, mockRequest);

        expect(result).toEqual({
          message: 'Maintenance mode started successfully',
          maintenance_id: 'action-1',
        });
        expect(adminService.createAdminAction).toHaveBeenCalledWith(
          expect.objectContaining({
            action_type: 'system_maintenance',
            title: 'System Maintenance Started',
            priority: 'high',
          }),
          'admin-1',
        );
      });
    });

    describe('endMaintenanceMode', () => {
      it('should end maintenance mode', async () => {
        const body = {
          maintenance_id: 'action-1',
          notes: 'Maintenance completed successfully',
        };

        jest.spyOn(adminService, 'updateAdminAction').mockResolvedValue(mockAdminActionResponse);

        const result = await controller.endMaintenanceMode(body, mockRequest);

        expect(result).toEqual({
          message: 'Maintenance mode ended successfully',
        });
        expect(adminService.updateAdminAction).toHaveBeenCalledWith('action-1', {
          status: 'completed',
          metadata: expect.objectContaining({
            notes: 'Maintenance completed successfully',
            ended_by: 'admin-1',
          }),
        });
      });
    });

    describe('getSystemStatus', () => {
      it('should return system status', async () => {
        jest.spyOn(adminService, 'getSystemHealth').mockResolvedValue(mockSystemHealth);
        jest.spyOn(adminService, 'getAdminDashboardStats').mockResolvedValue(mockDashboardStats);

        const result = await controller.getSystemStatus();

        expect(result).toEqual({
          status: 'operational',
          message: 'All systems operational',
          last_updated: expect.any(Date),
          services: mockSystemHealth.services,
        });
      });
    });
  });
});
