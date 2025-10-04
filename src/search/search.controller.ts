import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Query,
  Param,
  UseGuards,
  Request,
  ParseUUIDPipe,
  HttpCode,
  HttpStatus,
  UseInterceptors,
  ClassSerializerInterceptor,
  NotFoundException,
  BadRequestException
} from '@nestjs/common';
import { SearchService } from './search.service';
import {
  SearchRequestDto,
  SearchResultDto,
  SearchSuggestionsDto,
  SearchSuggestionsResponseDto,
  SearchAnalyticsDto,
  SearchAnalyticsResponseDto,
  CreateSearchIndexDto,
  UpdateSearchIndexDto,
  SearchIndexResponseDto,
  SearchIndexSearchDto
} from './dto/search.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '../database/entities/user.entity';

@UseGuards(JwtAuthGuard, RolesGuard)
@UseInterceptors(ClassSerializerInterceptor)
@Controller('search')
export class SearchController {
  constructor(private readonly searchService: SearchService) {}

  // Main search endpoint
  @Post()
  @Roles(UserRole.BUYER, UserRole.SELLER, UserRole.ADMIN)
  async search(
    @Body() searchRequest: SearchRequestDto,
    @Request() req: any,
  ): Promise<SearchResultDto> {
    // Add user context to search request
    if (!searchRequest.context) {
      searchRequest.context = {};
    }
    searchRequest.context.user_id = req.user.id;
    searchRequest.context.session_id = req.sessionID;

    return this.searchService.search(searchRequest);
  }

  // Quick search endpoint
  @Get('quick')
  @Roles(UserRole.BUYER, UserRole.SELLER, UserRole.ADMIN)
  async quickSearch(
    @Request() req: any,
    @Query('q') query: string,
    @Query('type') type?: string,
    @Query('limit') limit?: number,
  ): Promise<SearchResultDto> {
    const searchRequest: SearchRequestDto = {
      query: {
        query,
        type: type as any,
        limit: limit || 10,
        include_facets: false,
        include_suggestions: false,
      },
      context: {
        user_id: req.user.id,
        session_id: req.sessionID,
      },
    };

    return this.searchService.search(searchRequest);
  }

  // Search suggestions
  @Get('suggestions')
  @Roles(UserRole.BUYER, UserRole.SELLER, UserRole.ADMIN)
  async getSuggestions(
    @Request() req: any,
    @Query('q') query: string,
    @Query('type') type?: string,
    @Query('limit') limit?: number,
  ): Promise<SearchSuggestionsResponseDto> {
    const suggestionsRequest: SearchSuggestionsDto = {
      query,
      type: type as any,
      limit: limit || 10,
    };

    return this.searchService.getSearchSuggestions(suggestionsRequest);
  }

  // Trending searches
  @Get('trending')
  @Roles(UserRole.BUYER, UserRole.SELLER, UserRole.ADMIN)
  async getTrendingSearches(
    @Query('limit') limit?: number,
  ): Promise<{ trending: string[] }> {
    const suggestions = await this.searchService.getSearchSuggestions({
      query: '',
      limit: limit || 10,
    });

    return {
      trending: suggestions.trending.map(s => s.text),
    };
  }

  // Recent searches for user
  @Get('recent')
  @Roles(UserRole.BUYER, UserRole.SELLER, UserRole.ADMIN)
  async getRecentSearches(
    @Request() req: any,
    @Query('limit') limit?: number,
  ): Promise<{ recent: string[] }> {
    const suggestions = await this.searchService.getSearchSuggestions({
      query: '',
      limit: limit || 10,
    });

    return {
      recent: suggestions.recent.map(s => s.text),
    };
  }

  // Search analytics
  @Get('analytics')
  @Roles(UserRole.ADMIN, UserRole.SELLER)
  async getSearchAnalytics(
    @Request() req: any,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('userId') userId?: string,
  ): Promise<SearchAnalyticsResponseDto> {
    const start = startDate ? new Date(startDate) : undefined;
    const end = endDate ? new Date(endDate) : undefined;
    
    // If not admin, only show analytics for current user
    const filterUserId = req.user.roles.includes(UserRole.ADMIN) ? userId : req.user.id;

    return this.searchService.getSearchAnalytics(start, end, filterUserId);
  }

  // Log search event (for analytics)
  @Post('analytics/event')
  @HttpCode(HttpStatus.NO_CONTENT)
  @Roles(UserRole.BUYER, UserRole.SELLER, UserRole.ADMIN)
  async logSearchEvent(
    @Body() analytics: SearchAnalyticsDto,
    @Request() req: any,
  ): Promise<void> {
    // Add user context to analytics
    if (!analytics.context) {
      analytics.context = {};
    }
    (analytics.context as any).user_id = req.user.id;
    (analytics.context as any).session_id = req.sessionID;

    // This would typically be handled by the service
    // For now, we'll just return success
    return Promise.resolve();
  }

  // Search index management (Admin only)
  @Post('indexes')
  @Roles(UserRole.ADMIN)
  async createSearchIndex(
    @Body() createDto: CreateSearchIndexDto,
    @Request() req: any,
  ): Promise<SearchIndexResponseDto> {
    createDto.created_by = req.user.id;
    return this.searchService.createSearchIndex(createDto);
  }

  @Get('indexes')
  @Roles(UserRole.ADMIN)
  async getSearchIndexes(
    @Query() searchDto: SearchIndexSearchDto,
  ): Promise<SearchIndexResponseDto[]> {
    return this.searchService.getSearchIndexes(searchDto);
  }

  @Get('indexes/:id')
  @Roles(UserRole.ADMIN)
  async getSearchIndexById(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<SearchIndexResponseDto> {
    const indexes = await this.searchService.getSearchIndexes({ entity_id: id, limit: 1 });
    if (indexes.length === 0) {
      throw new NotFoundException('Search index not found');
    }
    return indexes[0];
  }

  @Put('indexes/:id')
  @Roles(UserRole.ADMIN)
  async updateSearchIndex(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateDto: UpdateSearchIndexDto,
  ): Promise<SearchIndexResponseDto> {
    return this.searchService.updateSearchIndex(id, updateDto);
  }

  @Delete('indexes/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @Roles(UserRole.ADMIN)
  async deleteSearchIndex(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    return this.searchService.deleteSearchIndex(id);
  }

  // Search index management for specific entities
  @Post('indexes/listing/:listingId')
  @Roles(UserRole.ADMIN, UserRole.SELLER)
  async indexListing(
    @Param('listingId', ParseUUIDPipe) listingId: string,
    @Request() req: any,
  ): Promise<SearchIndexResponseDto> {
    // This would typically fetch the listing and create/update its search index
    // For now, return a placeholder
    throw new BadRequestException('Listing indexing not yet implemented');
  }

  @Post('indexes/user/:userId')
  @Roles(UserRole.ADMIN)
  async indexUser(
    @Param('userId', ParseUUIDPipe) userId: string,
  ): Promise<SearchIndexResponseDto> {
    // This would typically fetch the user profile and create/update its search index
    // For now, return a placeholder
    throw new BadRequestException('User indexing not yet implemented');
  }

  // Search health check
  @Get('health')
  async healthCheck(): Promise<{ status: string; timestamp: string }> {
    return {
      status: 'healthy',
      timestamp: new Date().toISOString(),
    };
  }

  // Search statistics
  @Get('stats')
  @Roles(UserRole.ADMIN, UserRole.SELLER)
  async getSearchStats(): Promise<{
    total_indexes: number;
    active_indexes: number;
    total_searches: number;
    average_search_time: number;
    top_queries: string[];
  }> {
    // This would typically return real statistics
    return {
      total_indexes: 0,
      active_indexes: 0,
      total_searches: 0,
      average_search_time: 0,
      top_queries: [],
    };
  }
}
