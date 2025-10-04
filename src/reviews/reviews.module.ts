import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { ReviewsService } from './reviews.service';
import { ReviewsController } from './reviews.controller';
import { Review } from './entities/review.entity';
import { ReviewResponse } from './entities/review-response.entity';
import { ReviewHelpful } from './entities/review-helpful.entity';
import { User } from '../database/entities/user.entity';
import { Listing } from '../database/entities/listing.entity';
import { Order } from '../database/entities/order.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Review, ReviewResponse, ReviewHelpful, User, Listing, Order]),
    ConfigModule,
  ],
  providers: [ReviewsService],
  controllers: [ReviewsController],
  exports: [ReviewsService],
})
export class ReviewsModule {}
