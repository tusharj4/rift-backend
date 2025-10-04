import { Injectable, Logger, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In, Like, Between, MoreThan, LessThan, Not } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { SearchIndex, SearchIndexType, SearchIndexStatus } from './entities/search-index.entity';
import { SearchAnalytics, SearchEventType } from './entities/search-analytics.entity';
import { User } from '../database/entities/user.entity';
import { Listing, ListingStatus } from '../database/entities/listing.entity';
import {
  SearchRequestDto,
  SearchResultDto,
  SearchResultItemDto,
  SearchFacetDto,
  SearchSuggestionDto,
  SearchSuggestionsDto,
  SearchSuggestionsResponseDto,
  SearchAnalyticsDto,
  SearchAnalyticsResponseDto,
  CreateSearchIndexDto,
  UpdateSearchIndexDto,
  SearchIndexResponseDto,
  SearchIndexSearchDto
} from './dto/search.dto';

@Injectable()
export class SearchService {
  private readonly logger = new Logger(SearchService.name);
  private readonly elasticsearchClient: any; // Will be initialized in constructor

  constructor(
    @InjectRepository(SearchIndex)
    private readonly searchIndexRepository: Repository<SearchIndex>,
    @InjectRepository(SearchAnalytics)
    private readonly searchAnalyticsRepository: Repository<SearchAnalytics>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Listing)
    private readonly listingRepository: Repository<Listing>,
    private readonly configService: ConfigService,
  ) {
    this.initializeElasticsearch();
  }

  private async initializeElasticsearch() {
    try {
      // TODO: Initialize Elasticsearch client
      // For now, we'll use database-based search
      this.logger.log('Search service initialized with database-based search');
    } catch (error) {
      this.logger.error('Failed to initialize Elasticsearch:', error);
    }
  }

  // Main search method
  async search(searchRequest: SearchRequestDto): Promise<SearchResultDto> {
    const startTime = Date.now();
    const { query, filters, context } = searchRequest;

    try {
      // Log search analytics
      await this.logSearchEvent({
        event_type: SearchEventType.SEARCH_QUERY,
        search_query: query.query,
        search_filters: filters,
        context: context,
      });

      // Build search query
      const searchQuery = this.buildSearchQuery(query, filters);
      
      // Execute search
      const [results, totalCount] = await this.searchIndexRepository.findAndCount({
        where: searchQuery,
        order: this.buildSortOrder(query.sort_by, query.sort_order),
        take: query.limit,
        skip: query.offset,
        relations: ['creator'],
      });

      // Process results
      const processedResults = await this.processSearchResults(results, context?.user_id);

      // Get facets if requested
      const facets = query.include_facets ? await this.getSearchFacets(filters) : [];

      // Get suggestions if requested
      const suggestions = query.include_suggestions ? await this.getSearchSuggestionsForQuery(query.query) : [];

      // Get related searches
      const relatedSearches = await this.getRelatedSearches(query.query);

      // Get trending searches
      const trendingSearches = await this.getTrendingSearches();

      const searchTime = Date.now() - startTime;

      // Log search results analytics
      await this.logSearchEvent({
        event_type: SearchEventType.SEARCH_QUERY,
        search_query: query.query,
        search_filters: filters,
        context: context,
        is_successful: results.length > 0,
        result_count: results.length,
        search_latency_ms: searchTime,
      });

      return {
        query: query.query,
        total_results: totalCount,
        results: processedResults,
        facets,
        suggestions,
        search_time_ms: searchTime,
        page: {
          current: Math.floor(query.offset / query.limit) + 1,
          total: Math.ceil(totalCount / query.limit),
          size: query.limit,
        },
        filters_applied: this.getAppliedFilters(filters),
        sort_applied: `${query.sort_by}:${query.sort_order}`,
        related_searches: relatedSearches,
        trending_searches: trendingSearches.map(s => s.text),
      };

    } catch (error) {
      this.logger.error('Search failed:', error);
      throw new BadRequestException('Search failed');
    }
  }

  // Get search suggestions
  async getSearchSuggestions(request: SearchSuggestionsDto): Promise<SearchSuggestionsResponseDto> {
    const { query, type, limit, include_categories, include_brands, include_locations } = request;

    try {
      const suggestions: SearchSuggestionDto[] = [];
      const categories: SearchSuggestionDto[] = [];
      const brands: SearchSuggestionDto[] = [];
      const locations: SearchSuggestionDto[] = [];
      const trending: SearchSuggestionDto[] = [];
      const recent: SearchSuggestionDto[] = [];

      // Get query suggestions
      if (query.length > 0) {
        const querySuggestions = await this.searchIndexRepository
          .createQueryBuilder('si')
          .select('si.searchable_content')
          .where('si.searchable_content ILIKE :query', { query: `%${query}%` })
          .andWhere('si.status = :status', { status: SearchIndexStatus.INDEXED })
          .groupBy('si.searchable_content')
          .orderBy('COUNT(si.id)', 'DESC')
          .limit(limit)
          .getRawMany();

        suggestions.push(...querySuggestions.map(item => ({
          text: item.searchable_content,
          type: 'query' as const,
          count: 0, // Will be populated by actual count
        })));
      }

      // Get category suggestions
      if (include_categories) {
        const categorySuggestions = await this.getCategorySuggestions(query, limit);
        categories.push(...categorySuggestions);
      }

      // Get brand suggestions
      if (include_brands) {
        const brandSuggestions = await this.getBrandSuggestions(query, limit);
        brands.push(...brandSuggestions);
      }

      // Get location suggestions
      if (include_locations) {
        const locationSuggestions = await this.getLocationSuggestions(query, limit);
        locations.push(...locationSuggestions);
      }

      // Get trending searches
      const trendingSearches = await this.getTrendingSearches(limit);
      trending.push(...trendingSearches);

      // Get recent searches for user
      const recentSearches = await this.getRecentSearches(limit);
      recent.push(...recentSearches);

      return {
        query,
        suggestions,
        categories,
        brands,
        locations,
        trending,
        recent,
      };

    } catch (error) {
      this.logger.error('Failed to get search suggestions:', error);
      throw new BadRequestException('Failed to get search suggestions');
    }
  }

  // Search index management
  async createSearchIndex(createDto: CreateSearchIndexDto): Promise<SearchIndexResponseDto> {
    try {
      const searchIndex = this.searchIndexRepository.create({
        ...createDto,
        status: SearchIndexStatus.PENDING,
      });

      const savedIndex = await this.searchIndexRepository.save(searchIndex);

      // Process the index asynchronously
      this.processSearchIndex(savedIndex.id).catch(error => {
        this.logger.error(`Failed to process search index ${savedIndex.id}:`, error);
      });

      return this.mapToSearchIndexResponseDto(savedIndex);

    } catch (error) {
      this.logger.error('Failed to create search index:', error);
      throw new BadRequestException('Failed to create search index');
    }
  }

  async updateSearchIndex(id: string, updateDto: UpdateSearchIndexDto): Promise<SearchIndexResponseDto> {
    try {
      const searchIndex = await this.searchIndexRepository.findOne({ where: { id } });
      if (!searchIndex) {
        throw new NotFoundException('Search index not found');
      }

      Object.assign(searchIndex, updateDto);
      const updatedIndex = await this.searchIndexRepository.save(searchIndex);

      return this.mapToSearchIndexResponseDto(updatedIndex);

    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error('Failed to update search index:', error);
      throw new BadRequestException('Failed to update search index');
    }
  }

  async deleteSearchIndex(id: string): Promise<void> {
    try {
      const result = await this.searchIndexRepository.delete(id);
      if (result.affected === 0) {
        throw new NotFoundException('Search index not found');
      }
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error('Failed to delete search index:', error);
      throw new BadRequestException('Failed to delete search index');
    }
  }

  async getSearchIndexes(searchDto: SearchIndexSearchDto): Promise<SearchIndexResponseDto[]> {
    try {
      const query = this.searchIndexRepository.createQueryBuilder('si');

      if (searchDto.query) {
        query.andWhere('si.searchable_content ILIKE :query', { query: `%${searchDto.query}%` });
      }

      if (searchDto.type) {
        query.andWhere('si.type = :type', { type: searchDto.type });
      }

      if (searchDto.status) {
        query.andWhere('si.status = :status', { status: searchDto.status });
      }

      if (searchDto.entity_id) {
        query.andWhere('si.entity_id = :entity_id', { entity_id: searchDto.entity_id });
      }

      if (searchDto.created_by) {
        query.andWhere('si.created_by = :created_by', { created_by: searchDto.created_by });
      }

      if (searchDto.created_after) {
        query.andWhere('si.created_at >= :created_after', { created_after: searchDto.created_after });
      }

      if (searchDto.created_before) {
        query.andWhere('si.created_at <= :created_before', { created_before: searchDto.created_before });
      }

      if (searchDto.min_relevance_score !== undefined) {
        query.andWhere('si.relevance_score >= :min_relevance_score', { min_relevance_score: searchDto.min_relevance_score });
      }

      if (searchDto.max_relevance_score !== undefined) {
        query.andWhere('si.relevance_score <= :max_relevance_score', { max_relevance_score: searchDto.max_relevance_score });
      }

      query
        .orderBy(`si.${searchDto.sort_by}`, searchDto.sort_order)
        .limit(searchDto.limit)
        .offset(searchDto.offset);

      const indexes = await query.getMany();
      return indexes.map(index => this.mapToSearchIndexResponseDto(index));

    } catch (error) {
      this.logger.error('Failed to get search indexes:', error);
      throw new BadRequestException('Failed to get search indexes');
    }
  }

  // Analytics
  async getSearchAnalytics(
    startDate?: Date,
    endDate?: Date,
    userId?: string
  ): Promise<SearchAnalyticsResponseDto> {
    try {
      const query = this.searchAnalyticsRepository.createQueryBuilder('sa');

      if (startDate) {
        query.andWhere('sa.created_at >= :startDate', { startDate });
      }

      if (endDate) {
        query.andWhere('sa.created_at <= :endDate', { endDate });
      }

      if (userId) {
        query.andWhere('sa.user_id = :userId', { userId });
      }

      const analytics = await query.getMany();

      return this.processSearchAnalytics(analytics);

    } catch (error) {
      this.logger.error('Failed to get search analytics:', error);
      throw new BadRequestException('Failed to get search analytics');
    }
  }

  // Helper methods
  private buildSearchQuery(query: any, filters?: any) {
    const whereConditions: any = {
      status: SearchIndexStatus.INDEXED,
    };

    // Text search
    if (query.query) {
      whereConditions.searchable_content = Like(`%${query.query}%`);
    }

    // Type filter
    if (query.type) {
      whereConditions.type = query.type;
    }

    // Additional filters
    if (filters) {
      if (filters.categories && filters.categories.length > 0) {
        whereConditions.metadata = {
          ...whereConditions.metadata,
          categories: In(filters.categories),
        };
      }

      if (filters.brands && filters.brands.length > 0) {
        whereConditions.metadata = {
          ...whereConditions.metadata,
          brands: In(filters.brands),
        };
      }

      if (filters.price_min !== undefined || filters.price_max !== undefined) {
        const priceConditions: any = {};
        if (filters.price_min !== undefined) {
          priceConditions.gte = filters.price_min;
        }
        if (filters.price_max !== undefined) {
          priceConditions.lte = filters.price_max;
        }
        whereConditions.metadata = {
          ...whereConditions.metadata,
          price: priceConditions,
        };
      }

      if (filters.verified_sellers_only) {
        whereConditions.metadata = {
          ...whereConditions.metadata,
          'seller_info.seller_verified': true,
        };
      }

      if (filters.featured_listings_only) {
        whereConditions.metadata = {
          ...whereConditions.metadata,
          'listing_info.is_featured': true,
        };
      }
    }

    return whereConditions;
  }

  private buildSortOrder(sortBy: string, sortOrder: 'ASC' | 'DESC') {
    const sortMap: { [key: string]: string } = {
      relevance: 'relevance_score',
      price: 'metadata.price',
      created_at: 'created_at',
      updated_at: 'updated_at',
      search_count: 'search_count',
      click_count: 'click_count',
    };

    return {
      [sortMap[sortBy] || 'relevance_score']: sortOrder,
    };
  }

  private async processSearchResults(results: SearchIndex[], userId?: string): Promise<SearchResultItemDto[]> {
    const processedResults: SearchResultItemDto[] = [];

    for (const result of results) {
      // Update search count
      await this.updateSearchCount(result.id);

      // Map to result DTO
      const resultItem: SearchResultItemDto = {
        id: result.entity_id,
        type: result.type,
        title: result.metadata?.title || result.searchable_content,
        description: result.metadata?.description || '',
        url: this.generateResultUrl(result),
        image_url: result.metadata?.image_url,
        price: result.metadata?.price,
        currency: result.metadata?.currency || 'INR',
        location: result.metadata?.location,
        seller: result.metadata?.seller_info ? {
          id: result.metadata.seller_info.seller_id,
          name: result.metadata.seller_info.seller_name,
          username: result.metadata.seller_info.seller_name,
          rating: result.metadata.seller_info.seller_rating,
          verified: result.metadata.seller_info.seller_verified
        } : undefined,
        metadata: result.metadata,
        relevance_score: result.relevance_score,
        search_rank: result.searchRank,
        created_at: result.created_at,
        updated_at: result.updated_at,
      };

      processedResults.push(resultItem);
    }

    return processedResults;
  }

  private async getSearchFacets(filters?: any): Promise<SearchFacetDto[]> {
    // This would typically be implemented with Elasticsearch aggregations
    // For now, return empty array
    return [];
  }

  private async getSearchSuggestionsForQuery(query: string): Promise<SearchSuggestionDto[]> {
    const suggestions = await this.searchIndexRepository
      .createQueryBuilder('si')
      .select('si.searchable_content')
      .where('si.searchable_content ILIKE :query', { query: `%${query}%` })
      .andWhere('si.status = :status', { status: SearchIndexStatus.INDEXED })
      .groupBy('si.searchable_content')
      .orderBy('COUNT(si.id)', 'DESC')
      .limit(10)
      .getRawMany();

    return suggestions.map(item => ({
      text: item.searchable_content,
      type: 'query' as const,
    }));
  }

  private async getRelatedSearches(query: string): Promise<string[]> {
    // This would typically use ML-based recommendations
    // For now, return empty array
    return [];
  }

  private async getTrendingSearches(limit: number = 10): Promise<SearchSuggestionDto[]> {
    const trending = await this.searchAnalyticsRepository
      .createQueryBuilder('sa')
      .select('sa.search_query')
      .addSelect('COUNT(sa.id)', 'count')
      .where('sa.event_type = :event_type', { event_type: SearchEventType.SEARCH_QUERY })
      .andWhere('sa.created_at >= :date', { date: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) })
      .groupBy('sa.search_query')
      .orderBy('count', 'DESC')
      .limit(limit)
      .getRawMany();

    return trending.map(item => ({
      text: item.search_query,
      type: 'query' as const,
      count: parseInt(item.count),
    }));
  }

  private async getRecentSearches(limit: number = 10): Promise<SearchSuggestionDto[]> {
    const recent = await this.searchAnalyticsRepository
      .createQueryBuilder('sa')
      .select('sa.search_query')
      .where('sa.event_type = :event_type', { event_type: SearchEventType.SEARCH_QUERY })
      .orderBy('sa.created_at', 'DESC')
      .limit(limit)
      .getRawMany();

    return recent.map(item => ({
      text: item.search_query,
      type: 'query' as const,
    }));
  }

  private async getCategorySuggestions(query: string, limit: number): Promise<SearchSuggestionDto[]> {
    // Implementation for category suggestions
    return [];
  }

  private async getBrandSuggestions(query: string, limit: number): Promise<SearchSuggestionDto[]> {
    // Implementation for brand suggestions
    return [];
  }

  private async getLocationSuggestions(query: string, limit: number): Promise<SearchSuggestionDto[]> {
    // Implementation for location suggestions
    return [];
  }

  private async updateSearchCount(indexId: string): Promise<void> {
    await this.searchIndexRepository.increment({ id: indexId }, 'search_count', 1);
  }

  private generateResultUrl(result: SearchIndex): string {
    switch (result.type) {
      case SearchIndexType.LISTING:
        return `/listings/${result.entity_id}`;
      case SearchIndexType.USER:
        return `/profiles/${result.entity_id}`;
      case SearchIndexType.CONVERSATION:
        return `/messages/conversations/${result.entity_id}`;
      default:
        return `/${result.type}s/${result.entity_id}`;
    }
  }

  private getAppliedFilters(filters?: any): string[] {
    if (!filters) return [];
    
    const applied: string[] = [];
    if (filters.categories) applied.push(`categories:${filters.categories.join(',')}`);
    if (filters.brands) applied.push(`brands:${filters.brands.join(',')}`);
    if (filters.price_min) applied.push(`price_min:${filters.price_min}`);
    if (filters.price_max) applied.push(`price_max:${filters.price_max}`);
    if (filters.verified_sellers_only) applied.push('verified_sellers_only:true');
    
    return applied;
  }

  private async processSearchIndex(indexId: string): Promise<void> {
    // This would typically process the search index with Elasticsearch
    // For now, just mark as indexed
    await this.searchIndexRepository.update(indexId, {
      status: SearchIndexStatus.INDEXED,
      indexed_at: new Date(),
    });
  }

  private async logSearchEvent(analytics: SearchAnalyticsDto): Promise<void> {
    try {
      const searchAnalytics = this.searchAnalyticsRepository.create(analytics);
      await this.searchAnalyticsRepository.save(searchAnalytics);
    } catch (error) {
      this.logger.error('Failed to log search event:', error);
    }
  }

  private processSearchAnalytics(analytics: SearchAnalytics[]): SearchAnalyticsResponseDto {
    // Process analytics data and return formatted response
    // This is a simplified implementation
    return {
      total_searches: analytics.length,
      unique_users: new Set(analytics.map(a => a.user_id)).size,
      average_search_time_ms: analytics.reduce((sum, a) => sum + (a.search_latency_ms || 0), 0) / analytics.length,
      no_results_rate: analytics.filter(a => !a.is_successful).length / analytics.length,
      click_through_rate: 0, // Would be calculated from click events
      top_queries: [],
      top_categories: [],
      top_brands: [],
      search_trends: [],
      device_breakdown: [],
      location_breakdown: [],
      time_breakdown: [],
    };
  }

  private mapToSearchIndexResponseDto(index: SearchIndex): SearchIndexResponseDto {
    return {
      id: index.id,
      type: index.type,
      entity_id: index.entity_id,
      searchable_content: index.searchable_content,
      metadata: index.metadata,
      status: index.status,
      search_count: index.search_count,
      click_count: index.click_count,
      relevance_score: index.relevance_score,
      search_rank: index.searchRank,
      created_at: index.created_at,
      updated_at: index.updated_at,
      indexed_at: index.indexed_at,
      expires_at: index.expires_at,
      isExpired: index.isExpired,
      isActive: index.isActive,
    };
  }
}
