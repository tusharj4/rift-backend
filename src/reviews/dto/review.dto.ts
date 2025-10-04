import {
  IsString,
  IsOptional,
  IsNumber,
  IsEnum,
  IsArray,
  IsBoolean,
  IsObject,
  IsUUID,
  IsDateString,
  MinLength,
  MaxLength,
  Min,
  Max,
  ArrayMinSize,
  ArrayMaxSize,
  ValidateNested
} from 'class-validator';
import { Type } from 'class-transformer';
import { ReviewType, ReviewStatus, ReviewRating } from '../entities/review.entity';
import { ResponseType } from '../entities/review-response.entity';

// Review DTOs
export class CreateReviewDto {
  @IsUUID()
  reviewee_id: string;

  @IsOptional()
  @IsUUID()
  listing_id?: string;

  @IsOptional()
  @IsUUID()
  order_id?: string;

  @IsEnum(ReviewType)
  type: ReviewType;

  @IsEnum(ReviewRating)
  rating: ReviewRating;

  @IsOptional()
  @IsString()
  @MinLength(5)
  @MaxLength(200)
  title?: string;

  @IsString()
  @MinLength(10)
  @MaxLength(2000)
  content: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  @ArrayMaxSize(5)
  media_urls?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  @ArrayMaxSize(10)
  tags?: string[];

  @IsOptional()
  @IsBoolean()
  is_anonymous?: boolean;

  @IsOptional()
  @IsObject()
  metadata?: {
    device_type?: 'mobile' | 'tablet' | 'desktop';
    location?: {
      city: string;
      state: string;
      country: string;
    };
    purchase_date?: Date;
    delivery_date?: Date;
    product_condition?: string;
    shipping_rating?: number;
    communication_rating?: number;
    value_rating?: number;
    [key: string]: any;
  };
}

export class UpdateReviewDto {
  @IsOptional()
  @IsString()
  @MinLength(5)
  @MaxLength(200)
  title?: string;

  @IsOptional()
  @IsString()
  @MinLength(10)
  @MaxLength(2000)
  content?: string;

  @IsOptional()
  @IsEnum(ReviewRating)
  rating?: ReviewRating;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  @ArrayMaxSize(5)
  media_urls?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  @ArrayMaxSize(10)
  tags?: string[];

  @IsOptional()
  @IsBoolean()
  is_anonymous?: boolean;

  @IsOptional()
  @IsObject()
  metadata?: {
    [key: string]: any;
  };
}

export class ReviewResponseDto {
  id: string;
  reviewer_id: string;
  reviewee_id: string;
  listing_id?: string;
  order_id?: string;
  type: ReviewType;
  rating: ReviewRating;
  title?: string;
  content: string;
  media_urls?: string[];
  tags?: string[];
  status: ReviewStatus;
  is_verified_purchase: boolean;
  is_anonymous: boolean;
  is_helpful: boolean;
  helpful_count: number;
  not_helpful_count: number;
  report_count: number;
  moderation_notes?: {
    moderator_id?: string;
    moderator_name?: string;
    action_taken?: string;
    reason?: string;
    notes?: string;
    moderated_at?: Date;
  };
  metadata?: {
    [key: string]: any;
  };
  published_at?: Date;
  expires_at?: Date;
  created_at: Date;
  updated_at: Date;

  // Virtual fields
  isPublished: boolean;
  isExpired: boolean;
  isActive: boolean;
  helpfulScore: number;
  isHighQuality: boolean;
  isFlagged: boolean;
  canBeEdited: boolean;
  canBeDeleted: boolean;

  // Related data
  reviewer?: {
    id: string;
    username: string;
    display_name: string;
    profile_image_url?: string;
    is_verified: boolean;
  };
  reviewee?: {
    id: string;
    username: string;
    display_name: string;
    profile_image_url?: string;
    is_verified: boolean;
  };
  listing?: {
    id: string;
    title: string;
    price: number;
    image_url?: string;
  };
  responses?: ReviewResponseResponseDto[];
}

// Review Response DTOs
export class CreateReviewResponseDto {
  @IsString()
  @MinLength(5)
  @MaxLength(1000)
  content: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  @ArrayMaxSize(3)
  media_urls?: string[];

  @IsOptional()
  @IsBoolean()
  is_public?: boolean;

  @IsOptional()
  @IsObject()
  metadata?: {
    [key: string]: any;
  };
}

export class UpdateReviewResponseDto {
  @IsOptional()
  @IsString()
  @MinLength(5)
  @MaxLength(1000)
  content?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  @ArrayMaxSize(3)
  media_urls?: string[];

  @IsOptional()
  @IsBoolean()
  is_public?: boolean;

  @IsOptional()
  @IsObject()
  metadata?: {
    [key: string]: any;
  };
}

export class ReviewResponseResponseDto {
  id: string;
  review_id: string;
  responder_id: string;
  type: ResponseType;
  content: string;
  media_urls?: string[];
  is_public: boolean;
  is_pinned: boolean;
  helpful_count: number;
  metadata?: {
    [key: string]: any;
  };
  created_at: Date;
  updated_at: Date;

  // Virtual fields
  isRecent: boolean;
  canBeEdited: boolean;

  // Related data
  responder?: {
    id: string;
    username: string;
    display_name: string;
    profile_image_url?: string;
    is_verified: boolean;
  };
}

// Review Helpful DTOs
export class CreateReviewHelpfulDto {
  @IsBoolean()
  is_helpful: boolean;

  @IsOptional()
  @IsObject()
  metadata?: {
    [key: string]: any;
  };
}

export class ReviewHelpfulResponseDto {
  id: string;
  user_id: string;
  review_id: string;
  is_helpful: boolean;
  metadata?: {
    [key: string]: any;
  };
  created_at: Date;
}

// Search and Filter DTOs
export class ReviewSearchDto {
  @IsOptional()
  @IsUUID()
  reviewer_id?: string;

  @IsOptional()
  @IsUUID()
  reviewee_id?: string;

  @IsOptional()
  @IsUUID()
  listing_id?: string;

  @IsOptional()
  @IsUUID()
  order_id?: string;

  @IsOptional()
  @IsEnum(ReviewType)
  type?: ReviewType;

  @IsOptional()
  @IsEnum(ReviewStatus)
  status?: ReviewStatus;

  @IsOptional()
  @IsEnum(ReviewRating)
  rating?: ReviewRating;

  @IsOptional()
  @IsArray()
  @IsEnum(ReviewRating, { each: true })
  ratings?: ReviewRating[];

  @IsOptional()
  @IsBoolean()
  is_verified_purchase?: boolean;

  @IsOptional()
  @IsBoolean()
  is_anonymous?: boolean;

  @IsOptional()
  @IsString()
  search?: string; // Full-text search

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];

  @IsOptional()
  @IsDateString()
  created_after?: string;

  @IsOptional()
  @IsDateString()
  created_before?: string;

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
  sort_by?: string = 'created_at';

  @IsOptional()
  @IsEnum(['ASC', 'DESC'])
  sort_order?: 'ASC' | 'DESC' = 'DESC';
}

// Analytics DTOs
export class ReviewAnalyticsDto {
  total_reviews: number;
  reviews_by_rating: { rating: ReviewRating; count: number }[];
  reviews_by_type: { type: ReviewType; count: number }[];
  reviews_by_status: { status: ReviewStatus; count: number }[];
  average_rating: number;
  rating_distribution: { rating: ReviewRating; percentage: number }[];
  verified_purchase_percentage: number;
  anonymous_review_percentage: number;
  helpful_review_percentage: number;
  high_quality_review_percentage: number;
  flagged_review_percentage: number;
  monthly_review_trends: { month: string; count: number }[];
  top_reviewers: { user_id: string; review_count: number; average_rating: number }[];
  top_reviewees: { user_id: string; review_count: number; average_rating: number }[];
  most_helpful_reviews: { review_id: string; helpful_count: number }[];
  most_used_tags: { tag: string; count: number }[];
  response_rate: number;
  average_response_time_hours: number;
}

export class ReviewStatsDto {
  total_reviews: number;
  average_rating: number;
  rating_breakdown: {
    five_star: number;
    four_star: number;
    three_star: number;
    two_star: number;
    one_star: number;
  };
  verified_purchases: number;
  anonymous_reviews: number;
  helpful_reviews: number;
  flagged_reviews: number;
  pending_reviews: number;
  response_rate: number;
  average_response_time: number;
}

// Moderation DTOs
export class ModerateReviewDto {
  @IsEnum(ReviewStatus)
  status: ReviewStatus;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  reason?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string;

  @IsOptional()
  @IsObject()
  metadata?: {
    [key: string]: any;
  };
}

export class ReviewModerationResponseDto {
  id: string;
  status: ReviewStatus;
  moderation_notes: {
    moderator_id: string;
    moderator_name: string;
    action_taken: string;
    reason?: string;
    notes?: string;
    moderated_at: Date;
  };
  updated_at: Date;
}

// Bulk Operations DTOs
export class BulkModerateReviewsDto {
  @IsArray()
  @IsUUID('4', { each: true })
  @ArrayMinSize(1)
  @ArrayMaxSize(100)
  review_ids: string[];

  @IsEnum(ReviewStatus)
  status: ReviewStatus;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  reason?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string;
}

export class BulkDeleteReviewsDto {
  @IsArray()
  @IsUUID('4', { each: true })
  @ArrayMinSize(1)
  @ArrayMaxSize(100)
  review_ids: string[];

  @IsOptional()
  @IsString()
  @MaxLength(500)
  reason?: string;
}
