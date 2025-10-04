import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { SearchService } from './search.service';
import { SearchIndex, SearchIndexType, SearchIndexStatus } from './entities/search-index.entity';
import { SearchAnalytics, SearchEventType } from './entities/search-analytics.entity';
import { User } from '../database/entities/user.entity';
import { Listing, ListingStatus } from '../database/entities/listing.entity';
import {
  SearchRequestDto,
  SearchSuggestionsDto,
  CreateSearchIndexDto,
  UpdateSearchIndexDto,
  SearchIndexSearchDto
} from './dto/search.dto';

// Mock data
const mockUser = {
  id: 'user-1',
  email: 'user@example.com',
  username: 'testuser',
  roles: ['BUYER']
};

const mockListing = {
  id: 'listing-1',
  title: 'Test Listing',
  description: 'A test listing for search',
  price: 1000,
  status: ListingStatus.ACTIVE,
  seller_id: 'user-1'
};

const mockSearchIndex = {
  id: 'index-1',
  type: SearchIndexType.LISTING,
  entity_id: 'listing-1',
  searchable_content: 'Test Listing A test listing for search',
  metadata: {
    title: 'Test Listing',
    description: 'A test listing for search',
    price: 1000,
    categories: ['electronics'],
    brands: ['test-brand'],
    seller_info: {
      seller_id: 'user-1',
      seller_name: 'Test User',
      seller_rating: 4.5,
      seller_verified: true
    }
  },
  search_vector: {},
  status: SearchIndexStatus.INDEXED,
  search_count: 0,
  click_count: 0,
  relevance_score: 0.8,
  last_searched_at: null,
  last_clicked_at: null,
  created_by: 'user-1',
  created_at: new Date(),
  updated_at: new Date(),
  indexed_at: new Date(),
  expires_at: null,
  creator: null,
  isExpired: false,
  isActive: true,
  searchRank: 0.8,
  isRecent: function() { return false; }
};

const mockSearchAnalytics = {
  id: 'analytics-1',
  user_id: 'user-1',
  event_type: SearchEventType.SEARCH_QUERY,
  search_query: 'test listing',
  search_filters: {},
  context: {},
  is_successful: true,
  result_count: 1,
  search_latency_ms: 150,
  created_at: new Date()
};

describe('SearchService', () => {
  let service: SearchService;
  let searchIndexRepository: Repository<SearchIndex>;
  let searchAnalyticsRepository: Repository<SearchAnalytics>;
  let userRepository: Repository<User>;
  let listingRepository: Repository<Listing>;
  let configService: ConfigService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SearchService,
        {
          provide: getRepositoryToken(SearchIndex),
          useValue: {
            create: jest.fn().mockImplementation(dto => dto),
            save: jest.fn().mockImplementation(entity => Promise.resolve(entity)),
            findOne: jest.fn(),
            find: jest.fn(),
            findAndCount: jest.fn(),
            update: jest.fn(),
            delete: jest.fn(),
            increment: jest.fn(),
            createQueryBuilder: jest.fn(() => ({
              select: jest.fn().mockReturnThis(),
              where: jest.fn().mockReturnThis(),
              andWhere: jest.fn().mockReturnThis(),
              groupBy: jest.fn().mockReturnThis(),
              orderBy: jest.fn().mockReturnThis(),
              limit: jest.fn().mockReturnThis(),
              offset: jest.fn().mockReturnThis(),
              getRawMany: jest.fn().mockResolvedValue([]),
              getMany: jest.fn().mockResolvedValue([]),
              getCount: jest.fn().mockResolvedValue(0),
            })),
          },
        },
        {
          provide: getRepositoryToken(SearchAnalytics),
          useValue: {
            create: jest.fn().mockImplementation(dto => dto),
            save: jest.fn().mockImplementation(entity => Promise.resolve(entity)),
            find: jest.fn(),
            createQueryBuilder: jest.fn(() => ({
              select: jest.fn().mockReturnThis(),
              addSelect: jest.fn().mockReturnThis(),
              where: jest.fn().mockReturnThis(),
              andWhere: jest.fn().mockReturnThis(),
              groupBy: jest.fn().mockReturnThis(),
              orderBy: jest.fn().mockReturnThis(),
              limit: jest.fn().mockReturnThis(),
              getRawMany: jest.fn().mockResolvedValue([]),
              getMany: jest.fn().mockResolvedValue([]),
            })),
          },
        },
        {
          provide: getRepositoryToken(User),
          useValue: {
            findOne: jest.fn(),
            find: jest.fn()
          }
        },
        {
          provide: getRepositoryToken(Listing),
          useValue: {
            findOne: jest.fn(),
            find: jest.fn()
          }
        },
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn((key: string) => {
              const config = {
                'ELASTICSEARCH_HOST': 'localhost',
                'ELASTICSEARCH_PORT': 9200,
                'ELASTICSEARCH_INDEX_PREFIX': 'rift',
                'SEARCH_DEFAULT_LIMIT': 20,
                'SEARCH_MAX_LIMIT': 100
              };
              return config[key];
            })
          }
        }
      ],
    }).compile();

    service = module.get<SearchService>(SearchService);
    searchIndexRepository = module.get<Repository<SearchIndex>>(getRepositoryToken(SearchIndex));
    searchAnalyticsRepository = module.get<Repository<SearchAnalytics>>(getRepositoryToken(SearchAnalytics));
    userRepository = module.get<Repository<User>>(getRepositoryToken(User));
    listingRepository = module.get<Repository<Listing>>(getRepositoryToken(Listing));
    configService = module.get<ConfigService>(ConfigService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('search', () => {
    it('should perform a search successfully', async () => {
      const searchRequest: SearchRequestDto = {
        query: {
          query: 'test listing',
          type: SearchIndexType.LISTING,
          limit: 10,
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
        },
        context: {
          user_id: 'user-1',
          session_id: 'session-1'
        }
      };

      jest.spyOn(searchIndexRepository, 'findAndCount').mockResolvedValue([[mockSearchIndex], 1]);
      jest.spyOn(searchIndexRepository, 'increment').mockResolvedValue({} as any);

      const result = await service.search(searchRequest);

      expect(result).toBeDefined();
      expect(result.query).toBe('test listing');
      expect(result.total_results).toBe(1);
      expect(result.results).toHaveLength(1);
      expect(result.results[0].id).toBe('listing-1');
      expect(result.results[0].title).toBe('Test Listing');
      expect(searchIndexRepository.findAndCount).toHaveBeenCalled();
    });

    it('should handle search with no results', async () => {
      const searchRequest: SearchRequestDto = {
        query: {
          query: 'nonexistent item',
          limit: 10,
          offset: 0
        }
      };

      jest.spyOn(searchIndexRepository, 'findAndCount').mockResolvedValue([[], 0]);

      const result = await service.search(searchRequest);

      expect(result.total_results).toBe(0);
      expect(result.results).toHaveLength(0);
    });

    it('should handle search errors gracefully', async () => {
      const searchRequest: SearchRequestDto = {
        query: {
          query: 'test',
          limit: 10,
          offset: 0
        }
      };

      jest.spyOn(searchIndexRepository, 'findAndCount').mockRejectedValue(new Error('Database error'));

      await expect(service.search(searchRequest)).rejects.toThrow('Search failed');
    });
  });

  describe('getSearchSuggestions', () => {
    it('should get search suggestions successfully', async () => {
      const suggestionsRequest: SearchSuggestionsDto = {
        query: 'test',
        type: SearchIndexType.LISTING,
        limit: 10,
        include_categories: true,
        include_brands: true,
        include_locations: true
      };

      const mockSuggestions = [
        { searchable_content: 'test listing 1' },
        { searchable_content: 'test listing 2' }
      ];

      jest.spyOn(searchIndexRepository, 'createQueryBuilder').mockReturnValue({
        select: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        groupBy: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        getRawMany: jest.fn().mockResolvedValue(mockSuggestions)
      } as any);

      const result = await service.getSearchSuggestions(suggestionsRequest);

      expect(result).toBeDefined();
      expect(result.query).toBe('test');
      expect(result.suggestions).toHaveLength(2);
    });

    it('should handle suggestions errors gracefully', async () => {
      const suggestionsRequest: SearchSuggestionsDto = {
        query: 'test',
        limit: 10
      };

      jest.spyOn(searchIndexRepository, 'createQueryBuilder').mockImplementation(() => {
        throw new Error('Database error');
      });

      await expect(service.getSearchSuggestions(suggestionsRequest)).rejects.toThrow('Failed to get search suggestions');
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

      jest.spyOn(searchIndexRepository, 'create').mockReturnValue(mockSearchIndex as any);
      jest.spyOn(searchIndexRepository, 'save').mockResolvedValue(mockSearchIndex as any);
      // Mock the private method by spying on the service instance
      jest.spyOn(service as any, 'processSearchIndex').mockResolvedValue(undefined);

      const result = await service.createSearchIndex(createDto);

      expect(result).toBeDefined();
      expect(result.type).toBe(SearchIndexType.LISTING);
      expect(result.entity_id).toBe('listing-1');
      expect(searchIndexRepository.create).toHaveBeenCalledWith(expect.objectContaining({
        ...createDto,
        status: SearchIndexStatus.PENDING
      }));
      expect(searchIndexRepository.save).toHaveBeenCalled();
    });

    it('should handle create search index errors', async () => {
      const createDto: CreateSearchIndexDto = {
        type: SearchIndexType.LISTING,
        entity_id: 'listing-1',
        searchable_content: 'Test listing content'
      };

      jest.spyOn(searchIndexRepository, 'create').mockImplementation(() => {
        throw new Error('Database error');
      });

      await expect(service.createSearchIndex(createDto)).rejects.toThrow('Failed to create search index');
    });
  });

  describe('updateSearchIndex', () => {
    it('should update search index successfully', async () => {
      const updateDto: UpdateSearchIndexDto = {
        searchable_content: 'Updated content',
        relevance_score: 0.9
      };

      jest.spyOn(searchIndexRepository, 'findOne').mockResolvedValue(mockSearchIndex as any);
      jest.spyOn(searchIndexRepository, 'save').mockResolvedValue({ ...mockSearchIndex, ...updateDto } as any);

      const result = await service.updateSearchIndex('index-1', updateDto);

      expect(result).toBeDefined();
      expect(searchIndexRepository.findOne).toHaveBeenCalledWith({ where: { id: 'index-1' } });
      expect(searchIndexRepository.save).toHaveBeenCalled();
    });

    it('should throw NotFoundException if search index not found', async () => {
      const updateDto: UpdateSearchIndexDto = {
        searchable_content: 'Updated content'
      };

      jest.spyOn(searchIndexRepository, 'findOne').mockResolvedValue(null);

      await expect(service.updateSearchIndex('nonexistent', updateDto)).rejects.toThrow('Search index not found');
    });
  });

  describe('deleteSearchIndex', () => {
    it('should delete search index successfully', async () => {
      jest.spyOn(searchIndexRepository, 'delete').mockResolvedValue({ affected: 1 } as any);

      await service.deleteSearchIndex('index-1');

      expect(searchIndexRepository.delete).toHaveBeenCalledWith('index-1');
    });

    it('should throw NotFoundException if search index not found', async () => {
      jest.spyOn(searchIndexRepository, 'delete').mockResolvedValue({ affected: 0 } as any);

      await expect(service.deleteSearchIndex('nonexistent')).rejects.toThrow('Search index not found');
    });
  });

  describe('getSearchIndexes', () => {
    it('should get search indexes with filters', async () => {
      const searchDto: SearchIndexSearchDto = {
        query: 'test',
        type: SearchIndexType.LISTING,
        status: SearchIndexStatus.INDEXED,
        limit: 10,
        offset: 0
      };

      const mockQueryBuilder = {
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        offset: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue([mockSearchIndex])
      };

      jest.spyOn(searchIndexRepository, 'createQueryBuilder').mockReturnValue(mockQueryBuilder as any);

      const result = await service.getSearchIndexes(searchDto);

      expect(result).toBeDefined();
      expect(result).toHaveLength(1);
      expect(mockQueryBuilder.andWhere).toHaveBeenCalled();
    });

    it('should handle get search indexes errors', async () => {
      const searchDto: SearchIndexSearchDto = {
        query: 'test',
        limit: 10,
        offset: 0
      };

      jest.spyOn(searchIndexRepository, 'createQueryBuilder').mockImplementation(() => {
        throw new Error('Database error');
      });

      await expect(service.getSearchIndexes(searchDto)).rejects.toThrow('Failed to get search indexes');
    });
  });

  describe('getSearchAnalytics', () => {
    it('should get search analytics successfully', async () => {
      const mockQueryBuilder = {
        andWhere: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue([mockSearchAnalytics])
      };

      jest.spyOn(searchAnalyticsRepository, 'createQueryBuilder').mockReturnValue(mockQueryBuilder as any);

      const result = await service.getSearchAnalytics();

      expect(result).toBeDefined();
      expect(result.total_searches).toBe(1);
      expect(mockQueryBuilder.getMany).toHaveBeenCalled();
    });

    it('should handle search analytics errors', async () => {
      jest.spyOn(searchAnalyticsRepository, 'createQueryBuilder').mockImplementation(() => {
        throw new Error('Database error');
      });

      await expect(service.getSearchAnalytics()).rejects.toThrow('Failed to get search analytics');
    });
  });

  describe('helper methods', () => {
    it('should build search query correctly', () => {
      const query = { query: 'test', type: SearchIndexType.LISTING };
      const filters = { categories: ['electronics'], price_min: 100 };

      const result = service['buildSearchQuery'](query, filters);

      expect(result).toBeDefined();
      expect(result.status).toBe(SearchIndexStatus.INDEXED);
    });

    it('should build sort order correctly', () => {
      const result = service['buildSortOrder']('relevance', 'DESC');
      expect(result).toEqual({ relevance_score: 'DESC' });
    });

    it('should generate result URL correctly', () => {
      const result = service['generateResultUrl'](mockSearchIndex as any);
      expect(result).toBe('/listings/listing-1');
    });

    it('should get applied filters correctly', () => {
      const filters = {
        categories: ['electronics'],
        price_min: 100,
        verified_sellers_only: true
      };

      const result = service['getAppliedFilters'](filters);
      expect(result).toContain('categories:electronics');
      expect(result).toContain('price_min:100');
      expect(result).toContain('verified_sellers_only:true');
    });
  });
});
