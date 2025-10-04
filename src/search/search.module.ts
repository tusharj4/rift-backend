import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { SearchService } from './search.service';
import { SearchController } from './search.controller';
import { SearchIndex } from './entities/search-index.entity';
import { SearchAnalytics } from './entities/search-analytics.entity';
import { User } from '../database/entities/user.entity';
import { Listing } from '../database/entities/listing.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([SearchIndex, SearchAnalytics, User, Listing]),
    ConfigModule,
  ],
  providers: [SearchService],
  controllers: [SearchController],
  exports: [SearchService],
})
export class SearchModule {}
