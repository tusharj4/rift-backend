import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ConfigService } from '@nestjs/config';
import { Repository } from 'typeorm';
import { AdminService } from './admin.service';
import { AdminAction, AdminActionType, AdminActionStatus, AdminActionPriority } from './entities/admin-action.entity';
import { SystemConfig, ConfigCategory, ConfigType, ConfigStatus } from './entities/system-config.entity';
import { SystemMonitor, MonitorType, MonitorStatus, AlertLevel } from './entities/system-monitor.entity';
import { AdminNotification, NotificationType, NotificationPriority, NotificationStatus, NotificationChannel } from './entities/admin-notification.entity';
import { User, UserRole } from '../database/entities/user.entity';
import { NotFoundException, BadRequestException, ConflictException } from '@nestjs/common';

describe('AdminService', () => {
  let service: AdminService;
  let adminActionRepository: Repository<AdminAction>;
  let systemConfigRepository: Repository<SystemConfig>;
  let systemMonitorRepository: Repository<SystemMonitor>;
  let adminNotificationRepository: Repository<AdminNotification>;
  let userRepository: Repository<User>;

  const mockAdminAction = {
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
    admin: null,
    setVirtualFields: jest.fn(),
  } as AdminAction;

  const mockSystemConfig = {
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
    updater: null,
    setVirtualFields: jest.fn(),
  } as SystemConfig;

  const mockSystemMonitor = {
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
    setVirtualFields: jest.fn(),
  } as SystemMonitor;

  const mockAdminNotification = {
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
    admin: null,
    setVirtualFields: jest.fn(),
  } as AdminNotification;

  const mockUser = {
    id: 'admin-1',
    email: 'admin@example.com',
    password_hash: 'hashedpassword',
    roles: [UserRole.ADMIN],
    is_active: true,
    is_verified: true,
    last_login_at: new Date(),
    created_at: new Date(),
    updated_at: new Date(),
    emailToLowerCase: jest.fn(),
  } as User;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AdminService,
        {
          provide: getRepositoryToken(AdminAction),
          useValue: {
            create: jest.fn(),
            save: jest.fn(),
            findOne: jest.fn(),
            find: jest.fn(),
            createQueryBuilder: jest.fn(),
            delete: jest.fn(),
          },
        },
        {
          provide: getRepositoryToken(SystemConfig),
          useValue: {
            create: jest.fn(),
            save: jest.fn(),
            findOne: jest.fn(),
            find: jest.fn(),
            createQueryBuilder: jest.fn(),
            delete: jest.fn(),
          },
        },
        {
          provide: getRepositoryToken(SystemMonitor),
          useValue: {
            create: jest.fn(),
            save: jest.fn(),
            findOne: jest.fn(),
            find: jest.fn(),
            createQueryBuilder: jest.fn(),
            delete: jest.fn(),
          },
        },
        {
          provide: getRepositoryToken(AdminNotification),
          useValue: {
            create: jest.fn(),
            save: jest.fn(),
            findOne: jest.fn(),
            find: jest.fn(),
            createQueryBuilder: jest.fn(),
            delete: jest.fn(),
          },
        },
        {
          provide: getRepositoryToken(User),
          useValue: {
            count: jest.fn(),
            find: jest.fn(),
          },
        },
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<AdminService>(AdminService);
    adminActionRepository = module.get<Repository<AdminAction>>(getRepositoryToken(AdminAction));
    systemConfigRepository = module.get<Repository<SystemConfig>>(getRepositoryToken(SystemConfig));
    systemMonitorRepository = module.get<Repository<SystemMonitor>>(getRepositoryToken(SystemMonitor));
    adminNotificationRepository = module.get<Repository<AdminNotification>>(getRepositoryToken(AdminNotification));
    userRepository = module.get<Repository<User>>(getRepositoryToken(User));
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('Admin Actions', () => {
    describe('createAdminAction', () => {
      it('should create an admin action successfully', async () => {
        const createDto = {
          action_type: AdminActionType.USER_SUSPENDED,
          priority: AdminActionPriority.HIGH,
          title: 'Suspend User',
          description: 'Suspend user for policy violation',
          entity_type: 'User',
          entity_id: 'user-1',
          metadata: { reason: 'Policy violation' },
        };

        jest.spyOn(adminActionRepository, 'create').mockReturnValue(mockAdminAction as any);
        jest.spyOn(adminActionRepository, 'save').mockResolvedValue(mockAdminAction as any);

        const result = await service.createAdminAction(createDto, 'admin-1');

        expect(result).toBeDefined();
        expect(adminActionRepository.create).toHaveBeenCalledWith({
          ...createDto,
          admin_id: 'admin-1',
          status: AdminActionStatus.PENDING,
        });
        expect(adminActionRepository.save).toHaveBeenCalled();
      });

      it('should throw BadRequestException when creation fails', async () => {
        const createDto = {
          action_type: AdminActionType.USER_SUSPENDED,
          title: 'Suspend User',
        };

        jest.spyOn(adminActionRepository, 'create').mockImplementation(() => {
          throw new Error('Database error');
        });

        await expect(service.createAdminAction(createDto, 'admin-1')).rejects.toThrow(BadRequestException);
      });
    });

    describe('getAdminActions', () => {
      it('should return paginated admin actions', async () => {
        const queryDto = {
          limit: 10,
          offset: 0,
          sort_by: 'created_at',
          sort_order: 'DESC' as const,
        };

        const mockQueryBuilder = {
          andWhere: jest.fn().mockReturnThis(),
          orderBy: jest.fn().mockReturnThis(),
          skip: jest.fn().mockReturnThis(),
          take: jest.fn().mockReturnThis(),
          getManyAndCount: jest.fn().mockResolvedValue([[mockAdminAction], 1]),
        };

        jest.spyOn(adminActionRepository, 'createQueryBuilder').mockReturnValue(mockQueryBuilder as any);

        const result = await service.getAdminActions(queryDto);

        expect(result).toEqual({
          actions: [expect.objectContaining({ id: 'action-1' })],
          total: 1,
          page: 1,
          limit: 10,
        });
      });
    });

    describe('getAdminActionById', () => {
      it('should return admin action by id', async () => {
        jest.spyOn(adminActionRepository, 'findOne').mockResolvedValue(mockAdminAction as any);

        const result = await service.getAdminActionById('action-1');

        expect(result).toBeDefined();
        expect(adminActionRepository.findOne).toHaveBeenCalledWith({ where: { id: 'action-1' } });
      });

      it('should throw NotFoundException when action not found', async () => {
        jest.spyOn(adminActionRepository, 'findOne').mockResolvedValue(null);

        await expect(service.getAdminActionById('nonexistent')).rejects.toThrow(NotFoundException);
      });
    });

    describe('updateAdminAction', () => {
      it('should update admin action successfully', async () => {
        const updateDto = {
          status: AdminActionStatus.IN_PROGRESS,
          priority: AdminActionPriority.URGENT,
        };

        jest.spyOn(adminActionRepository, 'findOne').mockResolvedValue(mockAdminAction as any);
        jest.spyOn(adminActionRepository, 'save').mockResolvedValue({
          ...mockAdminAction,
          ...updateDto,
        } as any);

        const result = await service.updateAdminAction('action-1', updateDto);

        expect(result).toBeDefined();
        expect(adminActionRepository.findOne).toHaveBeenCalledWith({ where: { id: 'action-1' } });
        expect(adminActionRepository.save).toHaveBeenCalled();
      });

      it('should throw NotFoundException when action not found', async () => {
        jest.spyOn(adminActionRepository, 'findOne').mockResolvedValue(null);

        await expect(service.updateAdminAction('nonexistent', {})).rejects.toThrow(NotFoundException);
      });
    });

    describe('deleteAdminAction', () => {
      it('should delete admin action successfully', async () => {
        jest.spyOn(adminActionRepository, 'delete').mockResolvedValue({ affected: 1 } as any);

        await service.deleteAdminAction('action-1');

        expect(adminActionRepository.delete).toHaveBeenCalledWith('action-1');
      });

      it('should throw NotFoundException when action not found', async () => {
        jest.spyOn(adminActionRepository, 'delete').mockResolvedValue({ affected: 0 } as any);

        await expect(service.deleteAdminAction('nonexistent')).rejects.toThrow(NotFoundException);
      });
    });

    describe('executeAdminAction', () => {
      it('should execute admin action successfully', async () => {
        const actionToExecute = { ...mockAdminAction, status: AdminActionStatus.PENDING };

        jest.spyOn(adminActionRepository, 'findOne').mockResolvedValue(actionToExecute as any);
        jest.spyOn(adminActionRepository, 'save').mockResolvedValue({
          ...actionToExecute,
          status: AdminActionStatus.COMPLETED,
          started_at: new Date(),
          completed_at: new Date(),
        } as any);

        const result = await service.executeAdminAction('action-1', 'admin-1');

        expect(result).toBeDefined();
        expect(adminActionRepository.save).toHaveBeenCalledTimes(2); // Once for in_progress, once for completed
      });

      it('should throw NotFoundException when action not found', async () => {
        jest.spyOn(adminActionRepository, 'findOne').mockResolvedValue(null);

        await expect(service.executeAdminAction('nonexistent', 'admin-1')).rejects.toThrow(NotFoundException);
      });

      it('should throw BadRequestException when action is not pending', async () => {
        const actionToExecute = { ...mockAdminAction, status: AdminActionStatus.COMPLETED };

        jest.spyOn(adminActionRepository, 'findOne').mockResolvedValue(actionToExecute as any);

        await expect(service.executeAdminAction('action-1', 'admin-1')).rejects.toThrow(BadRequestException);
      });
    });
  });

  describe('System Configuration', () => {
    describe('createSystemConfig', () => {
      it('should create system config successfully', async () => {
        const createDto = {
          key: 'app.name',
          name: 'Application Name',
          category: ConfigCategory.GENERAL,
          type: ConfigType.STRING,
          value: 'Rift Marketplace',
        };

        jest.spyOn(systemConfigRepository, 'findOne').mockResolvedValue(null);
        jest.spyOn(systemConfigRepository, 'create').mockReturnValue(mockSystemConfig as any);
        jest.spyOn(systemConfigRepository, 'save').mockResolvedValue(mockSystemConfig as any);

        const result = await service.createSystemConfig(createDto, 'admin-1');

        expect(result).toBeDefined();
        expect(systemConfigRepository.create).toHaveBeenCalledWith({
          ...createDto,
          updated_by: 'admin-1',
          last_updated_at: expect.any(Date),
          version: 1,
        });
      });

      it('should throw ConflictException when config key already exists', async () => {
        const createDto = {
          key: 'app.name',
          name: 'Application Name',
          category: ConfigCategory.GENERAL,
          type: ConfigType.STRING,
        };

        jest.spyOn(systemConfigRepository, 'findOne').mockResolvedValue(mockSystemConfig as any);

        await expect(service.createSystemConfig(createDto, 'admin-1')).rejects.toThrow(ConflictException);
      });
    });

    describe('getSystemConfigs', () => {
      it('should return paginated system configs', async () => {
        const queryDto = {
          limit: 10,
          offset: 0,
          sort_by: 'created_at',
          sort_order: 'DESC' as const,
        };

        const mockQueryBuilder = {
          andWhere: jest.fn().mockReturnThis(),
          orderBy: jest.fn().mockReturnThis(),
          skip: jest.fn().mockReturnThis(),
          take: jest.fn().mockReturnThis(),
          getManyAndCount: jest.fn().mockResolvedValue([[mockSystemConfig], 1]),
        };

        jest.spyOn(systemConfigRepository, 'createQueryBuilder').mockReturnValue(mockQueryBuilder as any);

        const result = await service.getSystemConfigs(queryDto);

        expect(result).toEqual({
          configs: [expect.objectContaining({ id: 'config-1' })],
          total: 1,
          page: 1,
          limit: 10,
        });
      });
    });

    describe('getSystemConfigByKey', () => {
      it('should return system config by key', async () => {
        jest.spyOn(systemConfigRepository, 'findOne').mockResolvedValue(mockSystemConfig as any);

        const result = await service.getSystemConfigByKey('app.name');

        expect(result).toBeDefined();
        expect(systemConfigRepository.findOne).toHaveBeenCalledWith({ where: { key: 'app.name' } });
      });

      it('should throw NotFoundException when config not found', async () => {
        jest.spyOn(systemConfigRepository, 'findOne').mockResolvedValue(null);

        await expect(service.getSystemConfigByKey('nonexistent')).rejects.toThrow(NotFoundException);
      });
    });

    describe('updateSystemConfig', () => {
      it('should update system config successfully', async () => {
        const updateDto = {
          value: 'Updated App Name',
          description: 'Updated description',
        };

        jest.spyOn(systemConfigRepository, 'findOne').mockResolvedValue(mockSystemConfig as any);
        jest.spyOn(systemConfigRepository, 'save').mockResolvedValue({
          ...mockSystemConfig,
          ...updateDto,
          version: 2,
        } as any);

        const result = await service.updateSystemConfig('config-1', updateDto, 'admin-1');

        expect(result).toBeDefined();
        expect(systemConfigRepository.findOne).toHaveBeenCalledWith({ where: { id: 'config-1' } });
        expect(systemConfigRepository.save).toHaveBeenCalled();
      });

      it('should throw NotFoundException when config not found', async () => {
        jest.spyOn(systemConfigRepository, 'findOne').mockResolvedValue(null);

        await expect(service.updateSystemConfig('nonexistent', {}, 'admin-1')).rejects.toThrow(NotFoundException);
      });

      it('should throw BadRequestException when trying to update readonly config', async () => {
        const readonlyConfig = { ...mockSystemConfig, is_readonly: true };
        jest.spyOn(systemConfigRepository, 'findOne').mockResolvedValue(readonlyConfig as any);

        await expect(service.updateSystemConfig('config-1', {}, 'admin-1')).rejects.toThrow(BadRequestException);
      });
    });

    describe('deleteSystemConfig', () => {
      it('should delete system config successfully', async () => {
        jest.spyOn(systemConfigRepository, 'findOne').mockResolvedValue(mockSystemConfig as any);
        jest.spyOn(systemConfigRepository, 'delete').mockResolvedValue({ affected: 1 } as any);

        await service.deleteSystemConfig('config-1');

        expect(systemConfigRepository.delete).toHaveBeenCalledWith('config-1');
      });

      it('should throw NotFoundException when config not found', async () => {
        jest.spyOn(systemConfigRepository, 'findOne').mockResolvedValue(null);

        await expect(service.deleteSystemConfig('nonexistent')).rejects.toThrow(NotFoundException);
      });

      it('should throw BadRequestException when trying to delete system config', async () => {
        const systemConfig = { ...mockSystemConfig, is_system: true };
        jest.spyOn(systemConfigRepository, 'findOne').mockResolvedValue(systemConfig as any);

        await expect(service.deleteSystemConfig('config-1')).rejects.toThrow(BadRequestException);
      });
    });
  });

  describe('System Monitoring', () => {
    describe('createSystemMonitor', () => {
      it('should create system monitor successfully', async () => {
        const createDto = {
          name: 'API Health Check',
          monitor_type: MonitorType.API,
          endpoint: 'https://api.example.com/health',
        };

        jest.spyOn(systemMonitorRepository, 'create').mockReturnValue(mockSystemMonitor as any);
        jest.spyOn(systemMonitorRepository, 'save').mockResolvedValue(mockSystemMonitor as any);

        const result = await service.createSystemMonitor(createDto);

        expect(result).toBeDefined();
        expect(systemMonitorRepository.create).toHaveBeenCalledWith(createDto);
        expect(systemMonitorRepository.save).toHaveBeenCalled();
      });
    });

    describe('getSystemMonitors', () => {
      it('should return paginated system monitors', async () => {
        const queryDto = {
          limit: 10,
          offset: 0,
          sort_by: 'created_at',
          sort_order: 'DESC' as const,
        };

        const mockQueryBuilder = {
          andWhere: jest.fn().mockReturnThis(),
          orderBy: jest.fn().mockReturnThis(),
          skip: jest.fn().mockReturnThis(),
          take: jest.fn().mockReturnThis(),
          getManyAndCount: jest.fn().mockResolvedValue([[mockSystemMonitor], 1]),
        };

        jest.spyOn(systemMonitorRepository, 'createQueryBuilder').mockReturnValue(mockQueryBuilder as any);

        const result = await service.getSystemMonitors(queryDto);

        expect(result).toEqual({
          monitors: [expect.objectContaining({ id: 'monitor-1' })],
          total: 1,
          page: 1,
          limit: 10,
        });
      });
    });

    describe('getSystemMonitorById', () => {
      it('should return system monitor by id', async () => {
        jest.spyOn(systemMonitorRepository, 'findOne').mockResolvedValue(mockSystemMonitor as any);

        const result = await service.getSystemMonitorById('monitor-1');

        expect(result).toBeDefined();
        expect(systemMonitorRepository.findOne).toHaveBeenCalledWith({ where: { id: 'monitor-1' } });
      });

      it('should throw NotFoundException when monitor not found', async () => {
        jest.spyOn(systemMonitorRepository, 'findOne').mockResolvedValue(null);

        await expect(service.getSystemMonitorById('nonexistent')).rejects.toThrow(NotFoundException);
      });
    });

    describe('updateSystemMonitor', () => {
      it('should update system monitor successfully', async () => {
        const updateDto = {
          name: 'Updated Monitor',
          status: MonitorStatus.WARNING,
        };

        jest.spyOn(systemMonitorRepository, 'findOne').mockResolvedValue(mockSystemMonitor as any);
        jest.spyOn(systemMonitorRepository, 'save').mockResolvedValue({
          ...mockSystemMonitor,
          ...updateDto,
        } as any);

        const result = await service.updateSystemMonitor('monitor-1', updateDto);

        expect(result).toBeDefined();
        expect(systemMonitorRepository.findOne).toHaveBeenCalledWith({ where: { id: 'monitor-1' } });
        expect(systemMonitorRepository.save).toHaveBeenCalled();
      });

      it('should throw NotFoundException when monitor not found', async () => {
        jest.spyOn(systemMonitorRepository, 'findOne').mockResolvedValue(null);

        await expect(service.updateSystemMonitor('nonexistent', {})).rejects.toThrow(NotFoundException);
      });
    });

    describe('deleteSystemMonitor', () => {
      it('should delete system monitor successfully', async () => {
        jest.spyOn(systemMonitorRepository, 'delete').mockResolvedValue({ affected: 1 } as any);

        await service.deleteSystemMonitor('monitor-1');

        expect(systemMonitorRepository.delete).toHaveBeenCalledWith('monitor-1');
      });

      it('should throw NotFoundException when monitor not found', async () => {
        jest.spyOn(systemMonitorRepository, 'delete').mockResolvedValue({ affected: 0 } as any);

        await expect(service.deleteSystemMonitor('nonexistent')).rejects.toThrow(NotFoundException);
      });
    });
  });

  describe('Admin Notifications', () => {
    describe('createAdminNotification', () => {
      it('should create admin notification successfully', async () => {
        const createDto = {
          type: NotificationType.SYSTEM_ALERT,
          channel: NotificationChannel.IN_APP,
          title: 'System Alert',
          message: 'Database connection issue detected',
        };

        jest.spyOn(adminNotificationRepository, 'create').mockReturnValue(mockAdminNotification as any);
        jest.spyOn(adminNotificationRepository, 'save').mockResolvedValue(mockAdminNotification as any);

        const result = await service.createAdminNotification(createDto);

        expect(result).toBeDefined();
        expect(adminNotificationRepository.create).toHaveBeenCalledWith(createDto);
        expect(adminNotificationRepository.save).toHaveBeenCalled();
      });
    });

    describe('getAdminNotifications', () => {
      it('should return paginated admin notifications', async () => {
        const queryDto = {
          limit: 10,
          offset: 0,
          sort_by: 'created_at',
          sort_order: 'DESC' as const,
        };

        const mockQueryBuilder = {
          andWhere: jest.fn().mockReturnThis(),
          orderBy: jest.fn().mockReturnThis(),
          skip: jest.fn().mockReturnThis(),
          take: jest.fn().mockReturnThis(),
          getManyAndCount: jest.fn().mockResolvedValue([[mockAdminNotification], 1]),
        };

        jest.spyOn(adminNotificationRepository, 'createQueryBuilder').mockReturnValue(mockQueryBuilder as any);

        const result = await service.getAdminNotifications(queryDto);

        expect(result).toEqual({
          notifications: [expect.objectContaining({ id: 'notification-1' })],
          total: 1,
          page: 1,
          limit: 10,
        });
      });
    });

    describe('getAdminNotificationById', () => {
      it('should return admin notification by id', async () => {
        jest.spyOn(adminNotificationRepository, 'findOne').mockResolvedValue(mockAdminNotification as any);

        const result = await service.getAdminNotificationById('notification-1');

        expect(result).toBeDefined();
        expect(adminNotificationRepository.findOne).toHaveBeenCalledWith({ where: { id: 'notification-1' } });
      });

      it('should throw NotFoundException when notification not found', async () => {
        jest.spyOn(adminNotificationRepository, 'findOne').mockResolvedValue(null);

        await expect(service.getAdminNotificationById('nonexistent')).rejects.toThrow(NotFoundException);
      });
    });

    describe('updateAdminNotification', () => {
      it('should update admin notification successfully', async () => {
        const updateDto = {
          status: NotificationStatus.SENT,
          is_read: true,
        };

        jest.spyOn(adminNotificationRepository, 'findOne').mockResolvedValue(mockAdminNotification as any);
        jest.spyOn(adminNotificationRepository, 'save').mockResolvedValue({
          ...mockAdminNotification,
          ...updateDto,
        } as any);

        const result = await service.updateAdminNotification('notification-1', updateDto);

        expect(result).toBeDefined();
        expect(adminNotificationRepository.findOne).toHaveBeenCalledWith({ where: { id: 'notification-1' } });
        expect(adminNotificationRepository.save).toHaveBeenCalled();
      });

      it('should throw NotFoundException when notification not found', async () => {
        jest.spyOn(adminNotificationRepository, 'findOne').mockResolvedValue(null);

        await expect(service.updateAdminNotification('nonexistent', {})).rejects.toThrow(NotFoundException);
      });
    });

    describe('deleteAdminNotification', () => {
      it('should delete admin notification successfully', async () => {
        jest.spyOn(adminNotificationRepository, 'delete').mockResolvedValue({ affected: 1 } as any);

        await service.deleteAdminNotification('notification-1');

        expect(adminNotificationRepository.delete).toHaveBeenCalledWith('notification-1');
      });

      it('should throw NotFoundException when notification not found', async () => {
        jest.spyOn(adminNotificationRepository, 'delete').mockResolvedValue({ affected: 0 } as any);

        await expect(service.deleteAdminNotification('nonexistent')).rejects.toThrow(NotFoundException);
      });
    });
  });

  describe('Dashboard Methods', () => {
    describe('getAdminDashboardStats', () => {
      it('should return admin dashboard stats', async () => {
        jest.spyOn(userRepository, 'count').mockResolvedValueOnce(100).mockResolvedValueOnce(50);
        jest.spyOn(adminActionRepository, 'count').mockResolvedValue(5);
        jest.spyOn(adminNotificationRepository, 'count').mockResolvedValue(3);
        jest.spyOn(systemMonitorRepository, 'count').mockResolvedValue(1);

        const result = await service.getAdminDashboardStats();

        expect(result).toEqual({
          total_users: 100,
          active_users: 50,
          total_listings: 0,
          active_listings: 0,
          total_orders: 0,
          pending_orders: 0,
          total_revenue: 0,
          system_health: 'critical',
          pending_actions: 5,
          critical_alerts: 1,
          unread_notifications: 3,
          system_uptime: 99.9,
        });
      });
    });

    describe('getSystemHealth', () => {
      it('should return system health status', async () => {
        const healthyMonitor = { ...mockSystemMonitor, name: 'API Health Check', status: MonitorStatus.HEALTHY, setVirtualFields: jest.fn() };
        jest.spyOn(systemMonitorRepository, 'find').mockResolvedValue([healthyMonitor]);

        const result = await service.getSystemHealth();

        expect(result).toEqual({
          status: 'healthy',
          services: [
            {
              name: 'API Health Check',
              status: 'healthy',
              response_time: 150,
              last_check: expect.any(Date),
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
        });
      });
    });
  });
});
