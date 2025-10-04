import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { OrdersController } from './orders.controller';
import { OrdersService } from './orders.service';
import { Order } from '../database/entities/order.entity';
import { User } from '../database/entities/user.entity';
import { Listing } from '../database/entities/listing.entity';
import { Payment } from '../database/entities/payment.entity';
import { Profile } from '../database/entities/profile.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Order, User, Listing, Payment, Profile]),
    ConfigModule
  ],
  controllers: [OrdersController],
  providers: [OrdersService],
  exports: [OrdersService]
})
export class OrdersModule {}
