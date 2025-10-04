import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
  ValidationPipe,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ProfilesService } from './profiles.service';
import {
  CreateProfileDto,
  UpdateProfileDto,
  ProfileResponseDto,
} from './dto/profile.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { Public } from '../auth/decorators/public.decorator';

@Controller('profiles')
@UseGuards(JwtAuthGuard)
export class ProfilesController {
  constructor(private readonly profilesService: ProfilesService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async createProfile(
    @Request() req,
    @Body(new ValidationPipe({ transform: true })) createProfileDto: CreateProfileDto,
  ): Promise<ProfileResponseDto> {
    return this.profilesService.createProfile(req.user.id, createProfileDto);
  }

  @Get('me')
  async getMyProfile(@Request() req): Promise<ProfileResponseDto> {
    return this.profilesService.getMyProfile(req.user.id);
  }

  @Put('me')
  async updateMyProfile(
    @Request() req,
    @Body(new ValidationPipe({ transform: true })) updateProfileDto: UpdateProfileDto,
  ): Promise<ProfileResponseDto> {
    return this.profilesService.updateProfile(req.user.id, updateProfileDto);
  }

  @Delete('me')
  @HttpCode(HttpStatus.NO_CONTENT)
  async deleteMyProfile(@Request() req): Promise<void> {
    return this.profilesService.deleteProfile(req.user.id);
  }

  @Public()
  @Get('username/:username')
  async getProfileByUsername(@Param('username') username: string): Promise<ProfileResponseDto> {
    return this.profilesService.getProfileByUsername(username);
  }

  @Public()
  @Get('user/:userId')
  async getProfileByUserId(@Param('userId') userId: string): Promise<ProfileResponseDto> {
    return this.profilesService.getProfileByUserId(userId);
  }

  @Public()
  @Get('search')
  async searchProfiles(
    @Query('q') query: string,
    @Query('limit') limit: number = 10,
  ): Promise<ProfileResponseDto[]> {
    if (!query || query.trim().length === 0) {
      return [];
    }
    return this.profilesService.searchProfiles(query.trim(), Math.min(limit, 50));
  }

  @Public()
  @Get('top-sellers')
  async getTopSellers(@Query('limit') limit: number = 10): Promise<ProfileResponseDto[]> {
    return this.profilesService.getTopSellers(Math.min(limit, 50));
  }

  @Post('follow/:userId')
  @HttpCode(HttpStatus.OK)
  async followUser(
    @Request() req,
    @Param('userId') userId: string,
  ): Promise<{ message: string }> {
    await this.profilesService.followUser(req.user.id, userId);
    return { message: 'User followed successfully' };
  }

  @Post('unfollow/:userId')
  @HttpCode(HttpStatus.OK)
  async unfollowUser(
    @Request() req,
    @Param('userId') userId: string,
  ): Promise<{ message: string }> {
    await this.profilesService.unfollowUser(req.user.id, userId);
    return { message: 'User unfollowed successfully' };
  }

  @Post('update-last-active')
  @HttpCode(HttpStatus.OK)
  async updateLastActive(@Request() req): Promise<{ message: string }> {
    await this.profilesService.updateLastActive(req.user.id);
    return { message: 'Last active updated' };
  }

  // Admin endpoints for managing seller verification
  @Post('verify-seller/:userId')
  @HttpCode(HttpStatus.OK)
  async verifySeller(@Param('userId') userId: string): Promise<{ message: string }> {
    // This would typically check admin permissions
    // For now, we'll implement basic verification logic
    const profile = await this.profilesService.getProfileByUserId(userId);
    
    // In a real implementation, you'd have admin verification logic here
    // For now, we'll just return a success message
    return { message: 'Seller verification request submitted' };
  }

  @Post('feature-seller/:userId')
  @HttpCode(HttpStatus.OK)
  async featureSeller(@Param('userId') userId: string): Promise<{ message: string }> {
    // This would typically check admin permissions
    return { message: 'Seller featuring request submitted' };
  }

  // Analytics endpoints for the user's own profile
  @Get('me/analytics')
  async getMyAnalytics(@Request() req): Promise<{
    followers_count: number;
    following_count: number;
    listings_count: number;
    sold_items_count: number;
    rating: number;
    total_earnings?: number;
    monthly_stats?: {
      new_followers: number;
      new_listings: number;
      sales: number;
    };
  }> {
    const profile = await this.profilesService.getMyProfile(req.user.id);
    
    return {
      followers_count: profile.followers_count,
      following_count: profile.following_count,
      listings_count: profile.listings_count,
      sold_items_count: profile.sold_items_count,
      rating: profile.rating,
      // These would be calculated from actual data in a real implementation
      total_earnings: 0,
      monthly_stats: {
        new_followers: 0,
        new_listings: 0,
        sales: 0,
      },
    };
  }

  // Profile completion endpoint
  @Get('me/completion')
  async getProfileCompletion(@Request() req): Promise<{
    completion_percentage: number;
    missing_fields: string[];
    suggestions: string[];
  }> {
    const profile = await this.profilesService.getMyProfile(req.user.id);
    
    const requiredFields = [
      'username',
      'bio',
      'profile_image_url',
      'location',
      'style_preferences',
    ];
    
    const completedFields = requiredFields.filter(field => {
      const value = profile[field];
      return value && (
        typeof value === 'string' ? value.trim().length > 0 :
        Array.isArray(value) ? value.length > 0 :
        typeof value === 'object' ? Object.keys(value).length > 0 :
        value !== null && value !== undefined
      );
    });
    
    const completionPercentage = Math.round((completedFields.length / requiredFields.length) * 100);
    const missingFields = requiredFields.filter(field => !completedFields.includes(field));
    
    const suggestions = [];
    if (!profile.bio) suggestions.push('Add a bio to tell people about yourself');
    if (!profile.profile_image_url) suggestions.push('Upload a profile picture to make your profile more personal');
    if (!profile.location) suggestions.push('Add your location to connect with local buyers and sellers');
    if (!profile.style_preferences) suggestions.push('Add your style preferences to get better recommendations');
    
    return {
      completion_percentage: completionPercentage,
      missing_fields: missingFields,
      suggestions,
    };
  }
}
