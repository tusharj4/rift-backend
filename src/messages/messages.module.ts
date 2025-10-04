import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MessagesController } from './messages.controller';
import { MessagesService } from './messages.service';
import { MessagesGateway } from './messages.gateway';
import { Message } from '../database/entities/message.entity';
import { Conversation } from '../database/entities/conversation.entity';
import { User } from '../database/entities/user.entity';
import { Listing } from '../database/entities/listing.entity';
import { Order } from '../database/entities/order.entity';
import { WsJwtGuard } from './guards/ws-jwt.guard';
import { WsThrottleGuard } from './guards/ws-throttle.guard';
import { WsRateLimitInterceptor } from './interceptors/ws-rate-limit.interceptor';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Message,
      Conversation,
      User,
      Listing,
      Order
    ]),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        secret: configService.get<string>('JWT_SECRET'),
        signOptions: {
          expiresIn: configService.get<string>('JWT_EXPIRES_IN', '24h'),
        },
      }),
      inject: [ConfigService],
    }),
  ],
  controllers: [MessagesController],
  providers: [
    MessagesService,
    MessagesGateway,
    WsJwtGuard,
    WsThrottleGuard,
    WsRateLimitInterceptor,
  ],
  exports: [MessagesService, MessagesGateway],
})
export class MessagesModule {}
