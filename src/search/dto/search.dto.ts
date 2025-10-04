import {
  IsString,
  IsOptional,
  IsNumber,
  IsEnum,
  IsArray,
  IsBoolean,
  IsObject,
  ValidateNested,
  Min,
  Max,
  IsUUID,
  IsDateString,
  IsLatitude,
  IsLongitude,
  ArrayMinSize,
  ArrayMaxSize
} from 'class-validator';
import { Type, Transform } from 'class-transformer';
import { SearchIndexType, SearchIndexStatus } from '../entities/search-index.entity';
import { SearchEventType } from '../entities/search-analytics.entity';

// Search Query DTOs
export class SearchQueryDto {
  @IsString()
  @Transform(({ value }) => value?.trim())
  query: string;

  @IsOptional()
  @IsEnum(SearchIndexType)
  type?: SearchIndexType;

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(100)
  limit?: number = 20;

  @IsOptional()
  @IsNumber()
  @Min(0)
  offset?: number = 0;

  @IsOptional()
  @IsString()
  sort_by?: string = 'relevance';

  @IsOptional()
  @IsEnum(['ASC', 'DESC'])
  sort_order?: 'ASC' | 'DESC' = 'DESC';

  @IsOptional()
  @IsBoolean()
  include_facets?: boolean = true;

  @IsOptional()
  @IsBoolean()
  include_suggestions?: boolean = true;
}

export class SearchFiltersDto {
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  categories?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  brands?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  conditions?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  sizes?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  colors?: string[];

  @IsOptional()
  @IsNumber()
  @Min(0)
  price_min?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  price_max?: number;

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(5)
  min_seller_rating?: number;

  @IsOptional()
  @IsBoolean()
  verified_sellers_only?: boolean;

  @IsOptional()
  @IsBoolean()
  featured_listings_only?: boolean;

  @IsOptional()
  @IsBoolean()
  verified_listings_only?: boolean;

  @IsOptional()
  @IsString()
  location?: string;

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(1000)
  radius_km?: number;

  @IsOptional()
  @IsLatitude()
  latitude?: number;

  @IsOptional()
  @IsLongitude()
  longitude?: number;

  @IsOptional()
  @IsDateString()
  created_after?: string;

  @IsOptional()
  @IsDateString()
  created_before?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  exclude_tags?: string[];

  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  seller_ids?: string[];

  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  exclude_seller_ids?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  listing_types?: string[];

  @IsOptional()
  @IsBoolean()
  has_images?: boolean;

  @IsOptional()
  @IsBoolean()
  negotiable_only?: boolean;

  @IsOptional()
  @IsBoolean()
  free_shipping?: boolean;

  @IsOptional()
  @IsBoolean()
  local_pickup_available?: boolean;
}

export class SearchRequestDto {
  @ValidateNested()
  @Type(() => SearchQueryDto)
  query: SearchQueryDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => SearchFiltersDto)
  filters?: SearchFiltersDto;

  @IsOptional()
  @IsObject()
  context?: {
    user_id?: string;
    session_id?: string;
    device_type?: 'mobile' | 'tablet' | 'desktop';
    location?: {
      city: string;
      state: string;
      country: string;
      coordinates?: {
        lat: number;
        lng: number;
      };
    };
  };
}

// Search Result DTOs
export class SearchResultItemDto {
  id: string;
  type: SearchIndexType;
  title: string;
  description: string;
  url: string;
  image_url?: string;
  price?: number;
  currency?: string;
  location?: {
    city: string;
    state: string;
    country: string;
  };
  seller?: {
    id: string;
    name: string;
    username: string;
    rating: number;
    verified: boolean;
  };
  metadata?: {
    [key: string]: any;
  };
  relevance_score: number;
  search_rank: number;
  created_at: Date;
  updated_at: Date;
}

export class SearchFacetDto {
  name: string;
  values: {
    value: string;
    count: number;
    selected: boolean;
  }[];
}

export class SearchSuggestionDto {
  text: string;
  type: 'query' | 'category' | 'brand' | 'location';
  count?: number;
  highlighted?: string;
}

export class SearchResultDto {
  query: string;
  total_results: number;
  results: SearchResultItemDto[];
  facets: SearchFacetDto[];
  suggestions: SearchSuggestionDto[];
  search_time_ms: number;
  page: {
    current: number;
    total: number;
    size: number;
  };
  filters_applied: string[];
  sort_applied: string;
  related_searches: string[];
  trending_searches: string[];
}

// Search Analytics DTOs
export class SearchAnalyticsDto {
  @IsEnum(SearchEventType)
  event_type: SearchEventType;

  @IsOptional()
  @IsString()
  search_query?: string;

  @IsOptional()
  @IsObject()
  search_filters?: {
    [key: string]: any;
  };

  @IsOptional()
  @IsObject()
  search_results?: {
    total_results: number;
    results_returned: number;
    search_time_ms: number;
    result_ids: string[];
  };

  @IsOptional()
  @IsUUID()
  clicked_result_id?: string;

  @IsOptional()
  @IsNumber()
  clicked_result_position?: number;

  @IsOptional()
  @IsString()
  suggestion_text?: string;

  @IsOptional()
  @IsNumber()
  suggestion_position?: number;

  @IsOptional()
  @IsObject()
  refinement_details?: {
    previous_query: string;
    new_query: string;
    added_filters: string[];
    removed_filters: string[];
  };

  @IsOptional()
  @IsNumber()
  search_latency_ms?: number;

  @IsOptional()
  @IsBoolean()
  is_successful?: boolean;

  @IsOptional()
  @IsNumber()
  result_count?: number;

  @IsOptional()
  @IsObject()
  context?: {
    user_agent?: string;
    ip_address?: string;
    referrer?: string;
    session_id?: string;
    device_type?: 'mobile' | 'tablet' | 'desktop';
    location?: {
      city: string;
      state: string;
      country: string;
    };
  };
}

// Search Suggestions DTOs
export class SearchSuggestionsDto {
  @IsString()
  @Transform(({ value }) => value?.trim())
  query: string;

  @IsOptional()
  @IsEnum(SearchIndexType)
  type?: SearchIndexType;

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(20)
  limit?: number = 10;

  @IsOptional()
  @IsBoolean()
  include_categories?: boolean = true;

  @IsOptional()
  @IsBoolean()
  include_brands?: boolean = true;

  @IsOptional()
  @IsBoolean()
  include_locations?: boolean = true;
}

export class SearchSuggestionsResponseDto {
  query: string;
  suggestions: SearchSuggestionDto[];
  categories: SearchSuggestionDto[];
  brands: SearchSuggestionDto[];
  locations: SearchSuggestionDto[];
  trending: SearchSuggestionDto[];
  recent: SearchSuggestionDto[];
}

// Search Analytics Response DTOs
export class SearchAnalyticsResponseDto {
  total_searches: number;
  unique_users: number;
  average_search_time_ms: number;
  no_results_rate: number;
  click_through_rate: number;
  top_queries: {
    query: string;
    count: number;
    click_rate: number;
  }[];
  top_categories: {
    category: string;
    searches: number;
    clicks: number;
  }[];
  top_brands: {
    brand: string;
    searches: number;
    clicks: number;
  }[];
  search_trends: {
    date: string;
    searches: number;
    clicks: number;
  }[];
  device_breakdown: {
    device_type: string;
    searches: number;
    percentage: number;
  }[];
  location_breakdown: {
    location: string;
    searches: number;
    percentage: number;
  }[];
  time_breakdown: {
    hour: number;
    searches: number;
    percentage: number;
  }[];
}

// Search Index Management DTOs
export class CreateSearchIndexDto {
  @IsEnum(SearchIndexType)
  type: SearchIndexType;

  @IsUUID()
  entity_id: string;

  @IsString()
  searchable_content: string;

  @IsOptional()
  @IsObject()
  metadata?: {
    [key: string]: any;
  };

  @IsOptional()
  @IsObject()
  search_vector?: {
    [key: string]: number[];
  };

  @IsOptional()
  @IsUUID()
  created_by?: string;

  @IsOptional()
  @IsDateString()
  expires_at?: string;
}

export class UpdateSearchIndexDto {
  @IsOptional()
  @IsString()
  searchable_content?: string;

  @IsOptional()
  @IsObject()
  metadata?: {
    [key: string]: any;
  };

  @IsOptional()
  @IsObject()
  search_vector?: {
    [key: string]: number[];
  };

  @IsOptional()
  @IsEnum(SearchIndexStatus)
  status?: SearchIndexStatus;

  @IsOptional()
  @IsNumber()
  @Min(0)
  relevance_score?: number;
}

export class SearchIndexResponseDto {
  id: string;
  type: SearchIndexType;
  entity_id: string;
  searchable_content: string;
  metadata: {
    [key: string]: any;
  };
  status: SearchIndexStatus;
  search_count: number;
  click_count: number;
  relevance_score: number;
  search_rank: number;
  created_at: Date;
  updated_at: Date;
  indexed_at?: Date;
  expires_at?: Date;
  isExpired: boolean;
  isActive: boolean;
}

// Search Index Search DTOs
export class SearchIndexSearchDto {
  @IsOptional()
  @IsString()
  query?: string;

  @IsOptional()
  @IsEnum(SearchIndexType)
  type?: SearchIndexType;

  @IsOptional()
  @IsEnum(SearchIndexStatus)
  status?: SearchIndexStatus;

  @IsOptional()
  @IsUUID()
  entity_id?: string;

  @IsOptional()
  @IsUUID()
  created_by?: string;

  @IsOptional()
  @IsDateString()
  created_after?: string;

  @IsOptional()
  @IsDateString()
  created_before?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  min_relevance_score?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  max_relevance_score?: number;

  @IsOptional()
  @IsString()
  sort_by?: string = 'created_at';

  @IsOptional()
  @IsEnum(['ASC', 'DESC'])
  sort_order?: 'ASC' | 'DESC' = 'DESC';

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(100)
  limit?: number = 20;

  @IsOptional()
  @IsNumber()
  @Min(0)
  offset?: number = 0;
}
