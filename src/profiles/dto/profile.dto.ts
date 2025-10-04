import { IsString, IsOptional, IsUrl, IsArray, IsBoolean, IsDateString, IsEnum, IsObject, ValidateNested, MinLength, MaxLength } from 'class-validator';
import { Type } from 'class-transformer';

export class SocialLinksDto {
  @IsOptional()
  @IsUrl()
  instagram?: string;

  @IsOptional()
  @IsUrl()
  twitter?: string;

  @IsOptional()
  @IsUrl()
  linkedin?: string;

  @IsOptional()
  @IsUrl()
  website?: string;
}

export class PreferencesDto {
  @IsOptional()
  @IsBoolean()
  notifications_enabled?: boolean;

  @IsOptional()
  @IsBoolean()
  email_marketing?: boolean;

  @IsOptional()
  @IsBoolean()
  push_notifications?: boolean;

  @IsOptional()
  @IsString()
  language?: string;

  @IsOptional()
  @IsString()
  currency?: string;
}

export class LocationDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  city?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  state?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  country?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  postal_code?: string;
}

export class StylePreferencesDto {
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  favorite_categories?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  preferred_brands?: string[];

  @IsOptional()
  @IsObject()
  size_preferences?: Record<string, string>;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  color_preferences?: string[];
}

export class CreateProfileDto {
  @IsString()
  @MinLength(3)
  @MaxLength(30)
  username: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  bio?: string;

  @IsOptional()
  @IsUrl()
  profile_image_url?: string;

  @IsOptional()
  @IsUrl()
  cover_image_url?: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => SocialLinksDto)
  social_links?: SocialLinksDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => PreferencesDto)
  preferences?: PreferencesDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => LocationDto)
  location?: LocationDto;

  @IsOptional()
  @IsDateString()
  date_of_birth?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  gender?: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => StylePreferencesDto)
  style_preferences?: StylePreferencesDto;
}

export class UpdateProfileDto {
  @IsOptional()
  @IsString()
  @MinLength(3)
  @MaxLength(30)
  username?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  bio?: string;

  @IsOptional()
  @IsUrl()
  profile_image_url?: string;

  @IsOptional()
  @IsUrl()
  cover_image_url?: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => SocialLinksDto)
  social_links?: SocialLinksDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => PreferencesDto)
  preferences?: PreferencesDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => LocationDto)
  location?: LocationDto;

  @IsOptional()
  @IsDateString()
  date_of_birth?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  gender?: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => StylePreferencesDto)
  style_preferences?: StylePreferencesDto;
}

export class ProfileResponseDto {
  id: string;
  username: string;
  bio?: string;
  profile_image_url?: string;
  cover_image_url?: string;
  social_links?: SocialLinksDto;
  preferences?: PreferencesDto;
  location?: LocationDto;
  date_of_birth?: Date;
  gender?: string;
  style_preferences?: StylePreferencesDto;
  followers_count: number;
  following_count: number;
  listings_count: number;
  sold_items_count: number;
  rating: number;
  is_verified_seller: boolean;
  is_featured_seller: boolean;
  last_active_at?: Date;
  created_at: Date;
  updated_at: Date;
  user: {
    id: string;
    email: string;
    mobile_number?: string;
    is_verified: boolean;
  };
}
