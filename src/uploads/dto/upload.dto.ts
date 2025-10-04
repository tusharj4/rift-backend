import { IsString, IsOptional, IsEnum, IsArray, IsBoolean, IsNumber, Min, Max, IsObject, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { ImageType, ImageStatus } from '../../database/entities/image.entity';

export class ImageMetadataDto {
  @IsOptional()
  @IsString()
  alt_text?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];

  @IsOptional()
  @IsBoolean()
  is_public?: boolean;

  @IsOptional()
  @IsBoolean()
  is_primary?: boolean;

  @IsOptional()
  @IsNumber()
  @Min(0)
  order_index?: number;
}

export class ImageProcessingOptionsDto {
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(100)
  quality?: number;

  @IsOptional()
  @IsNumber()
  @Min(100)
  @Max(4000)
  max_width?: number;

  @IsOptional()
  @IsNumber()
  @Min(100)
  @Max(4000)
  max_height?: number;

  @IsOptional()
  @IsBoolean()
  generate_thumbnails?: boolean;

  @IsOptional()
  @IsBoolean()
  convert_to_webp?: boolean;

  @IsOptional()
  @IsBoolean()
  remove_exif?: boolean;

  @IsOptional()
  @IsBoolean()
  apply_watermark?: boolean;
}

export class UploadImageDto {
  @IsEnum(ImageType)
  image_type: ImageType;

  @IsOptional()
  @ValidateNested()
  @Type(() => ImageMetadataDto)
  metadata?: ImageMetadataDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => ImageProcessingOptionsDto)
  processing_options?: ImageProcessingOptionsDto;
}

export class UploadMultipleImagesDto {
  @IsEnum(ImageType)
  image_type: ImageType;

  @IsOptional()
  @ValidateNested()
  @Type(() => ImageMetadataDto)
  metadata?: ImageMetadataDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => ImageProcessingOptionsDto)
  processing_options?: ImageProcessingOptionsDto;

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(10)
  max_images?: number;
}

export class ImageResponseDto {
  id: string;
  filename: string;
  original_filename: string;
  url: string;
  thumbnail_url?: string;
  medium_url?: string;
  large_url?: string;
  image_type: ImageType;
  status: ImageStatus;
  mime_type: string;
  file_size: number;
  width: number;
  height: number;
  format?: string;
  quality?: number;
  alt_text?: { [key: string]: string };
  tags?: string[];
  is_public: boolean;
  is_featured: boolean;
  is_primary: boolean;
  order_index: number;
  view_count: number;
  download_count: number;
  usage_tracking?: {
    listing_id?: string;
    profile_id?: string;
    user_id?: string;
    last_used_at?: Date;
    usage_count: number;
  };
  security_metadata?: {
    virus_scan_status?: string;
    virus_scan_date?: Date;
    content_moderation_status?: string;
    content_moderation_date?: Date;
    moderation_confidence?: number;
    moderation_tags?: string[];
    is_safe_for_work: boolean;
  };
  expires_at?: Date;
  last_accessed_at?: Date;
  uploaded_by: string;
  created_at: Date;
  updated_at: Date;

  // Computed fields
  aspectRatio: number;
  isLandscape: boolean;
  isPortrait: boolean;
  isSquare: boolean;
  fileSizeFormatted: string;
  compressionRatio: number;
  isProcessed: boolean;
  isFailed: boolean;
  isExpired: boolean;
  primaryUrl: string;
  thumbnailUrl: string;
  mediumUrl: string;
  largeUrl: string;
}

export class ImageSearchDto {
  @IsOptional()
  @IsString()
  q?: string;

  @IsOptional()
  @IsEnum(ImageType)
  image_type?: ImageType;

  @IsOptional()
  @IsEnum(ImageStatus)
  status?: ImageStatus;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];

  @IsOptional()
  @IsBoolean()
  is_public?: boolean;

  @IsOptional()
  @IsBoolean()
  is_primary?: boolean;

  @IsOptional()
  @IsNumber()
  @Min(0)
  min_width?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  max_width?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  min_height?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  max_height?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  min_file_size?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  max_file_size?: number;

  @IsOptional()
  @IsString()
  sort_by?: 'created_at' | 'updated_at' | 'file_size' | 'view_count' | 'download_count';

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

export class ImageAnalyticsDto {
  total_images: number;
  total_size: number;
  total_size_formatted: string;
  images_by_type: Record<ImageType, number>;
  images_by_status: Record<ImageStatus, number>;
  average_file_size: number;
  average_compression_ratio: number;
  most_used_tags: Array<{ tag: string; count: number }>;
  storage_usage_by_type: Record<ImageType, number>;
  monthly_uploads: Array<{
    month: string;
    count: number;
    total_size: number;
  }>;
  top_performing_images: Array<{
    id: string;
    filename: string;
    view_count: number;
    download_count: number;
  }>;
}

export class PresignedUrlDto {
  @IsString()
  upload_url: string;

  @IsString()
  image_id: string;

  @IsString()
  s3_key: string;

  @IsString()
  s3_bucket: string;

  @IsString()
  s3_region: string;

  @IsObject()
  fields: Record<string, string>;

  @IsNumber()
  expires_in: number;
}
