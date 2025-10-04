import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { AdminService } from './admin.service';
import { AdminController } from './admin.controller';
import { AdminAction } from './entities/admin-action.entity';
import { SystemConfig } from './entities/system-config.entity';
import { SystemMonitor } from './entities/system-monitor.entity';
import { AdminNotification } from './entities/admin-notification.entity';
import { User } from '../database/entities/user.entity';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      AdminAction,
      SystemConfig,
      SystemMonitor,
      AdminNotification,
      User,
    ]),
    ConfigModule,
  ],
  providers: [AdminService, JwtAuthGuard, RolesGuard],
  controllers: [AdminController],
  exports: [AdminService],
})
export class AdminModule {}
