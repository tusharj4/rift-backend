import { Test, TestingModule } from '@nestjs/testing';
import { SearchController } from './search.controller';
import { SearchService } from './search.service';
import { UserRole } from '../database/entities/user.entity';
import {
  SearchRequestDto,
  SearchResultDto,
  SearchSuggestionsDto,
  SearchSuggestionsResponseDto,
  SearchAnalyticsResponseDto,
  CreateSearchIndexDto,
  UpdateSearchIndexDto,
  SearchIndexResponseDto,
  SearchIndexSearchDto
} from './dto/search.dto';
import { SearchIndexType, SearchIndexStatus } from './entities/search-index.entity';

describe('SearchController', () => {
  let controller: SearchController;
  let searchService: SearchService;

  const mockUser = {
    id: 'user-1',
    email: 'user@example.com',
    roles: [UserRole.BUYER]
  };

  const mockSearchResult: SearchResultDto = {
    query: 'test listing',
    total_results: 1,
    results: [{
      id: 'listing-1',
      type: SearchIndexType.LISTING,
      title: 'Test Listing',
      description: 'A test listing',
      url: '/listings/listing-1',
      image_url: 'https://example.com/image.jpg',
      price: 1000,
      currency: 'INR',
      location: {
        city: 'Mumbai',
        state: 'Maharashtra',
        country: 'India'
      },
      seller: {
        id: 'user-1',
        name: 'Test User',
        username: 'testuser',
        rating: 4.5,
        verified: true
      },
      metadata: {},
      relevance_score: 0.8,
      search_rank: 0.8,
      created_at: new Date(),
      updated_at: new Date()
    }],
    facets: [],
    suggestions: [],
    search_time_ms: 150,
    page: {
      current: 1,
      total: 1,
      size: 20
    },
    filters_applied: [],
    sort_applied: 'relevance:DESC',
    related_searches: [],
    trending_searches: []
  };

  const mockSearchSuggestions: SearchSuggestionsResponseDto = {
    query: 'test',
    suggestions: [
      { text: 'test listing', type: 'query' },
      { text: 'test product', type: 'query' }
    ],
    categories: [
      { text: 'Electronics', type: 'category' }
    ],
    brands: [
      { text: 'Apple', type: 'brand' }
    ],
    locations: [
      { text: 'Mumbai', type: 'location' }
    ],
    trending: [
      { text: 'iPhone', type: 'query', count: 100 }
    ],
    recent: [
      { text: 'laptop', type: 'query' }
    ]
  };

  const mockSearchAnalytics: SearchAnalyticsResponseDto = {
    total_searches: 1000,
    unique_users: 500,
    average_search_time_ms: 200,
    no_results_rate: 0.1,
    click_through_rate: 0.3,
    top_queries: [
      { query: 'iPhone', count: 100, click_rate: 0.4 }
    ],
    top_categories: [
      { category: 'Electronics', searches: 300, clicks: 90 }
    ],
    top_brands: [
      { brand: 'Apple', searches: 150, clicks: 60 }
    ],
    search_trends: [
      { date: '2024-01-01', searches: 50, clicks: 15 }
    ],
    device_breakdown: [
      { device_type: 'mobile', searches: 600, percentage: 60 }
    ],
    location_breakdown: [
      { location: 'Mumbai', searches: 200, percentage: 20 }
    ],
    time_breakdown: [
      { hour: 14, searches: 100, percentage: 10 }
    ]
  };

  const mockSearchIndex: SearchIndexResponseDto = {
    id: 'index-1',
    type: SearchIndexType.LISTING,
    entity_id: 'listing-1',
    searchable_content: 'Test listing content',
    metadata: {
      title: 'Test Listing',
      price: 1000
    },
    status: SearchIndexStatus.INDEXED,
    search_count: 10,
    click_count: 5,
    relevance_score: 0.8,
    search_rank: 0.8,
    created_at: new Date(),
    updated_at: new Date(),
    indexed_at: new Date(),
    expires_at: null,
    isExpired: false,
    isActive: true
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [SearchController],
      providers: [
        {
          provide: SearchService,
          useValue: {
            search: jest.fn(),
            getSearchSuggestions: jest.fn(),
            createSearchIndex: jest.fn(),
            updateSearchIndex: jest.fn(),
            deleteSearchIndex: jest.fn(),
            getSearchIndexes: jest.fn(),
            getSearchAnalytics: jest.fn(),
          },
        },
      ],
    }).compile();

    controller = module.get<SearchController>(SearchController);
    searchService = module.get<SearchService>(SearchService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('search', () => {
    it('should perform a search successfully', async () => {
      const searchRequest: SearchRequestDto = {
        query: {
          query: 'test listing',
          type: SearchIndexType.LISTING,
          limit: 20,
          offset: 0,
          sort_by: 'relevance',
          sort_order: 'DESC',
          include_facets: true,
          include_suggestions: true
        },
        filters: {
          categories: ['electronics'],
          price_min: 500,
          price_max: 2000
        }
      };

      jest.spyOn(searchService, 'search').mockResolvedValue(mockSearchResult);

      const result = await controller.search(searchRequest, { user: mockUser, sessionID: 'session-1' });

      expect(result).toEqual(mockSearchResult);
      expect(searchService.search).toHaveBeenCalledWith(expect.objectContaining({
        context: expect.objectContaining({
          user_id: 'user-1',
          session_id: 'session-1'
        })
      }));
    });
  });

  describe('quickSearch', () => {
    it('should perform a quick search successfully', async () => {
      jest.spyOn(searchService, 'search').mockResolvedValue(mockSearchResult);

      const result = await controller.quickSearch(
        { user: mockUser, sessionID: 'session-1' },
        'test listing',
        'listing',
        10
      );

      expect(result).toEqual(mockSearchResult);
      expect(searchService.search).toHaveBeenCalledWith(expect.objectContaining({
        query: expect.objectContaining({
          query: 'test listing',
          type: 'listing',
          limit: 10,
          include_facets: false,
          include_suggestions: false
        })
      }));
    });
  });

  describe('getSuggestions', () => {
    it('should get search suggestions successfully', async () => {
      jest.spyOn(searchService, 'getSearchSuggestions').mockResolvedValue(mockSearchSuggestions);

      const result = await controller.getSuggestions(
        { user: mockUser, sessionID: 'session-1' },
        'test',
        'listing',
        10
      );

      expect(result).toEqual(mockSearchSuggestions);
      expect(searchService.getSearchSuggestions).toHaveBeenCalledWith({
        query: 'test',
        type: 'listing',
        limit: 10
      });
    });
  });

  describe('getTrendingSearches', () => {
    it('should get trending searches successfully', async () => {
      jest.spyOn(searchService, 'getSearchSuggestions').mockResolvedValue(mockSearchSuggestions);

      const result = await controller.getTrendingSearches(10);

      expect(result).toEqual({
        trending: ['iPhone']
      });
      expect(searchService.getSearchSuggestions).toHaveBeenCalledWith({
        query: '',
        limit: 10
      });
    });
  });

  describe('getRecentSearches', () => {
    it('should get recent searches successfully', async () => {
      jest.spyOn(searchService, 'getSearchSuggestions').mockResolvedValue(mockSearchSuggestions);

      const result = await controller.getRecentSearches({ user: mockUser, sessionID: 'session-1' }, 10);

      expect(result).toEqual({
        recent: ['laptop']
      });
    });
  });

  describe('getSearchAnalytics', () => {
    it('should get search analytics successfully', async () => {
      jest.spyOn(searchService, 'getSearchAnalytics').mockResolvedValue(mockSearchAnalytics);

      const result = await controller.getSearchAnalytics(
        { user: mockUser, sessionID: 'session-1' },
        '2024-01-01',
        '2024-01-31',
        'user-1'
      );

      expect(result).toEqual(mockSearchAnalytics);
      expect(searchService.getSearchAnalytics).toHaveBeenCalledWith(
        new Date('2024-01-01'),
        new Date('2024-01-31'),
        'user-1'
      );
    });

    it('should filter analytics by current user if not admin', async () => {
      const nonAdminUser = { ...mockUser, roles: [UserRole.BUYER] };
      jest.spyOn(searchService, 'getSearchAnalytics').mockResolvedValue(mockSearchAnalytics);

      await controller.getSearchAnalytics(
        { user: nonAdminUser, sessionID: 'session-1' },
        '2024-01-01',
        '2024-01-31',
        'other-user'
      );

      expect(searchService.getSearchAnalytics).toHaveBeenCalledWith(
        new Date('2024-01-01'),
        new Date('2024-01-31'),
        'user-1' // Should be filtered to current user
      );
    });
  });

  describe('logSearchEvent', () => {
    it('should log search event successfully', async () => {
      const analytics = {
        event_type: 'search_query' as any,
        search_query: 'test',
        context: {}
      };

      await controller.logSearchEvent(analytics, { user: mockUser, sessionID: 'session-1' });

      // Should not throw an error
      expect(true).toBe(true);
    });
  });

  describe('createSearchIndex', () => {
    it('should create search index successfully', async () => {
      const createDto: CreateSearchIndexDto = {
        type: SearchIndexType.LISTING,
        entity_id: 'listing-1',
        searchable_content: 'Test listing content',
        metadata: {
          title: 'Test Listing',
          price: 1000
        }
      };

      jest.spyOn(searchService, 'createSearchIndex').mockResolvedValue(mockSearchIndex);

      const result = await controller.createSearchIndex(createDto, { user: mockUser, sessionID: 'session-1' });

      expect(result).toEqual(mockSearchIndex);
      expect(searchService.createSearchIndex).toHaveBeenCalledWith({
        ...createDto,
        created_by: 'user-1'
      });
    });
  });

  describe('getSearchIndexes', () => {
    it('should get search indexes successfully', async () => {
      const searchDto: SearchIndexSearchDto = {
        query: 'test',
        type: SearchIndexType.LISTING,
        limit: 10,
        offset: 0
      };

      jest.spyOn(searchService, 'getSearchIndexes').mockResolvedValue([mockSearchIndex]);

      const result = await controller.getSearchIndexes(searchDto);

      expect(result).toEqual([mockSearchIndex]);
      expect(searchService.getSearchIndexes).toHaveBeenCalledWith(searchDto);
    });
  });

  describe('getSearchIndexById', () => {
    it('should get search index by id successfully', async () => {
      jest.spyOn(searchService, 'getSearchIndexes').mockResolvedValue([mockSearchIndex]);

      const result = await controller.getSearchIndexById('index-1');

      expect(result).toEqual(mockSearchIndex);
      expect(searchService.getSearchIndexes).toHaveBeenCalledWith({
        entity_id: 'index-1',
        limit: 1
      });
    });
  });

  describe('updateSearchIndex', () => {
    it('should update search index successfully', async () => {
      const updateDto: UpdateSearchIndexDto = {
        searchable_content: 'Updated content',
        relevance_score: 0.9
      };

      jest.spyOn(searchService, 'updateSearchIndex').mockResolvedValue(mockSearchIndex);

      const result = await controller.updateSearchIndex('index-1', updateDto);

      expect(result).toEqual(mockSearchIndex);
      expect(searchService.updateSearchIndex).toHaveBeenCalledWith('index-1', updateDto);
    });
  });

  describe('deleteSearchIndex', () => {
    it('should delete search index successfully', async () => {
      jest.spyOn(searchService, 'deleteSearchIndex').mockResolvedValue(undefined);

      await controller.deleteSearchIndex('index-1');

      expect(searchService.deleteSearchIndex).toHaveBeenCalledWith('index-1');
    });
  });

  describe('healthCheck', () => {
    it('should return health status', async () => {
      const result = await controller.healthCheck();

      expect(result).toEqual({
        status: 'healthy',
        timestamp: expect.any(String)
      });
    });
  });

  describe('getSearchStats', () => {
    it('should return search statistics', async () => {
      const result = await controller.getSearchStats();

      expect(result).toEqual({
        total_indexes: 0,
        active_indexes: 0,
        total_searches: 0,
        average_search_time: 0,
        top_queries: []
      });
    });
  });
});
