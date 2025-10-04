import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ListingsService } from './listings.service';
import { ListingsController } from './listings.controller';
import { Listing } from '../database/entities/listing.entity';
import { User } from '../database/entities/user.entity';
import { Profile } from '../database/entities/profile.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Listing, User, Profile])
  ],
  controllers: [ListingsController],
  providers: [ListingsService],
  exports: [ListingsService]
})
export class ListingsModule {}
