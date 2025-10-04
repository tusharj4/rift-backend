import { IsString, IsNumber, IsOptional, IsArray, IsEnum, IsBoolean, IsDateString, IsUrl, Min, Max, ArrayMinSize, ValidateNested, IsObject } from 'class-validator';
import { Type } from 'class-transformer';
import { ListingStatus, ListingCondition, ListingType } from '../../database/entities/listing.entity';

// Nested DTOs for complex fields
export class ImageDto {
  @IsString()
  id: string;

  @IsUrl()
  url: string;

  @IsString()
  alt_text: string;

  @IsBoolean()
  is_primary: boolean;

  @IsNumber()
  order: number;

  @IsDateString()
  uploaded_at: Date;
}

export class MeasurementsDto {
  @IsOptional()
  @IsNumber()
  @Min(0)
  chest?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  waist?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  hips?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  length?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  shoulders?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  sleeves?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  inseam?: number;
}

export class LocationDto {
  @IsString()
  city: string;

  @IsString()
  state: string;

  @IsString()
  country: string;

  @IsOptional()
  @IsString()
  postal_code?: string;

  @IsOptional()
  @IsObject()
  coordinates?: {
    latitude: number;
    longitude: number;
  };
}

export class ShippingDto {
  @IsBoolean()
  free_shipping: boolean;

  @IsOptional()
  @IsNumber()
  @Min(0)
  shipping_cost?: number;

  @IsArray()
  @IsString({ each: true })
  shipping_methods: string[];

  @IsOptional()
  @IsNumber()
  @Min(1)
  estimated_delivery_days?: number;

  @IsOptional()
  @IsString()
  return_policy?: string;
}

export class PricingDetailsDto {
  @IsString()
  currency: string;

  @IsBoolean()
  negotiable: boolean;

  @IsOptional()
  @IsObject()
  bulk_discount?: {
    min_quantity: number;
    discount_percentage: number;
  };

  @IsOptional()
  @IsObject()
  seasonal_discount?: {
    start_date: Date;
    end_date: Date;
    discount_percentage: number;
  };
}

export class SellerInfoDto {
  @IsString()
  seller_id: string;

  @IsString()
  seller_name: string;

  @IsNumber()
  @Min(0)
  @Max(5)
  seller_rating: number;

  @IsBoolean()
  seller_verified: boolean;

  @IsString()
  seller_location: string;

  @IsOptional()
  @IsString()
  response_time?: string;
}

export class EngagementMetricsDto {
  @IsNumber()
  @Min(0)
  views_count: number;

  @IsNumber()
  @Min(0)
  likes_count: number;

  @IsNumber()
  @Min(0)
  shares_count: number;

  @IsNumber()
  @Min(0)
  saves_count: number;

  @IsNumber()
  @Min(0)
  inquiries_count: number;

  @IsOptional()
  @IsDateString()
  last_viewed_at?: Date;
}

export class SeoDataDto {
  @IsOptional()
  @IsString()
  meta_title?: string;

  @IsOptional()
  @IsString()
  meta_description?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  keywords?: string[];

  @IsOptional()
  @IsUrl()
  canonical_url?: string;
}

// Main DTOs
export class CreateListingDto {
  @IsString()
  @Min(5)
  @Max(100)
  title: string;

  @IsString()
  @Min(20)
  @Max(2000)
  description: string;

  @IsNumber()
  @Min(0)
  price: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  original_price?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  discounted_price?: number;

  @IsEnum(ListingStatus)
  status: ListingStatus;

  @IsEnum(ListingCondition)
  condition: ListingCondition;

  @IsEnum(ListingType)
  listing_type: ListingType;

  @IsArray()
  @IsString({ each: true })
  @ArrayMinSize(1)
  categories: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  brands?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  sizes?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  colors?: string[];

  @IsOptional()
  @ValidateNested()
  @Type(() => MeasurementsDto)
  measurements?: MeasurementsDto;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ImageDto)
  @ArrayMinSize(1)
  images: ImageDto[];

  @IsOptional()
  @ValidateNested()
  @Type(() => LocationDto)
  location?: LocationDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => ShippingDto)
  shipping?: ShippingDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => PricingDetailsDto)
  pricing_details?: PricingDetailsDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => SellerInfoDto)
  seller_info?: SellerInfoDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => EngagementMetricsDto)
  engagement_metrics?: EngagementMetricsDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => SeoDataDto)
  seo_data?: SeoDataDto;

  @IsOptional()
  @IsDateString()
  expires_at?: Date;
}

export class UpdateListingDto {
  @IsOptional()
  @IsString()
  @Min(5)
  @Max(100)
  title?: string;

  @IsOptional()
  @IsString()
  @Min(20)
  @Max(2000)
  description?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  price?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  original_price?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  discounted_price?: number;

  @IsOptional()
  @IsEnum(ListingStatus)
  status?: ListingStatus;

  @IsOptional()
  @IsEnum(ListingCondition)
  condition?: ListingCondition;

  @IsOptional()
  @IsEnum(ListingType)
  listing_type?: ListingType;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  categories?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  brands?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  sizes?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  colors?: string[];

  @IsOptional()
  @ValidateNested()
  @Type(() => MeasurementsDto)
  measurements?: MeasurementsDto;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ImageDto)
  images?: ImageDto[];

  @IsOptional()
  @ValidateNested()
  @Type(() => LocationDto)
  location?: LocationDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => ShippingDto)
  shipping?: ShippingDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => PricingDetailsDto)
  pricing_details?: PricingDetailsDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => SeoDataDto)
  seo_data?: SeoDataDto;

  @IsOptional()
  @IsDateString()
  expires_at?: Date;
}

export class ListingResponseDto {
  id: string;
  title: string;
  description: string;
  price: number;
  original_price?: number;
  discounted_price?: number;
  status: ListingStatus;
  condition: ListingCondition;
  listing_type: ListingType;
  categories: string[];
  tags?: string[];
  brands?: string[];
  sizes?: string[];
  colors?: string[];
  measurements?: MeasurementsDto;
  images: ImageDto[];
  location?: LocationDto;
  shipping?: ShippingDto;
  pricing_details?: PricingDetailsDto;
  seller_info?: SellerInfoDto;
  engagement_metrics?: EngagementMetricsDto;
  seo_data?: SeoDataDto;
  is_featured: boolean;
  is_verified: boolean;
  is_premium: boolean;
  expires_at?: Date;
  sold_at?: Date;
  seller_id: string;
  created_at: Date;
  updated_at: Date;
  last_updated_at?: Date;
  
  // Computed fields
  isExpired: boolean;
  isActive: boolean;
  discountPercentage?: number;
  primaryImage?: string;
  imageCount: number;
}

export class ListingSearchDto {
  @IsOptional()
  @IsString()
  q?: string;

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
  sizes?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  colors?: string[];

  @IsOptional()
  @IsEnum(ListingCondition)
  condition?: ListingCondition;

  @IsOptional()
  @IsEnum(ListingType)
  listing_type?: ListingType;

  @IsOptional()
  @IsNumber()
  @Min(0)
  min_price?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  max_price?: number;

  @IsOptional()
  @IsString()
  location?: string;

  @IsOptional()
  @IsBoolean()
  free_shipping?: boolean;

  @IsOptional()
  @IsBoolean()
  negotiable?: boolean;

  @IsOptional()
  @IsString()
  sort_by?: 'price' | 'created_at' | 'updated_at' | 'views_count' | 'likes_count';

  @IsOptional()
  @IsString()
  sort_order?: 'asc' | 'desc';

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(100)
  limit?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  offset?: number;
}

export class ListingAnalyticsDto {
  total_listings: number;
  active_listings: number;
  sold_listings: number;
  total_views: number;
  total_likes: number;
  total_inquiries: number;
  average_price: number;
  total_revenue: number;
  category_distribution: Record<string, number>;
  monthly_stats: {
    month: string;
    new_listings: number;
    sales: number;
    revenue: number;
    views: number;
  }[];
}
