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
import { ReviewsService } from './reviews.service';
import {
  CreateReviewDto,
  UpdateReviewDto,
  ReviewResponseDto,
  CreateReviewResponseDto,
  UpdateReviewResponseDto,
  ReviewResponseResponseDto,
  CreateReviewHelpfulDto,
  ReviewHelpfulResponseDto,
  ReviewSearchDto,
  ReviewAnalyticsDto,
  ReviewStatsDto,
  ModerateReviewDto,
  ReviewModerationResponseDto,
  BulkModerateReviewsDto,
  BulkDeleteReviewsDto
} from './dto/review.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '../database/entities/user.entity';

@UseGuards(JwtAuthGuard, RolesGuard)
@UseInterceptors(ClassSerializerInterceptor)
@Controller('reviews')
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  // Review CRUD Operations
  @Post()
  @Roles(UserRole.BUYER, UserRole.SELLER, UserRole.ADMIN)
  async createReview(
    @Body() createReviewDto: CreateReviewDto,
    @Request() req: any,
  ): Promise<ReviewResponseDto> {
    return this.reviewsService.createReview(createReviewDto, req.user.id);
  }

  @Get(':id')
  @Roles(UserRole.BUYER, UserRole.SELLER, UserRole.ADMIN)
  async getReviewById(
    @Param('id', ParseUUIDPipe) reviewId: string,
    @Request() req: any,
  ): Promise<ReviewResponseDto> {
    return this.reviewsService.getReviewById(reviewId, req.user.id);
  }

  @Get()
  @Roles(UserRole.BUYER, UserRole.SELLER, UserRole.ADMIN)
  async getReviews(
    @Query() searchDto: ReviewSearchDto,
    @Request() req: any,
  ): Promise<ReviewResponseDto[]> {
    return this.reviewsService.getReviews(searchDto, req.user.id);
  }

  @Put(':id')
  @Roles(UserRole.BUYER, UserRole.SELLER, UserRole.ADMIN)
  async updateReview(
    @Param('id', ParseUUIDPipe) reviewId: string,
    @Body() updateReviewDto: UpdateReviewDto,
    @Request() req: any,
  ): Promise<ReviewResponseDto> {
    return this.reviewsService.updateReview(reviewId, updateReviewDto, req.user.id);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @Roles(UserRole.BUYER, UserRole.SELLER, UserRole.ADMIN)
  async deleteReview(
    @Param('id', ParseUUIDPipe) reviewId: string,
    @Request() req: any,
  ): Promise<void> {
    return this.reviewsService.deleteReview(reviewId, req.user.id);
  }

  // Review Response Operations
  @Post(':id/responses')
  @Roles(UserRole.BUYER, UserRole.SELLER, UserRole.ADMIN)
  async createReviewResponse(
    @Param('id', ParseUUIDPipe) reviewId: string,
    @Body() createResponseDto: CreateReviewResponseDto,
    @Request() req: any,
  ): Promise<ReviewResponseResponseDto> {
    return this.reviewsService.createReviewResponse(reviewId, createResponseDto, req.user.id);
  }

  @Put('responses/:responseId')
  @Roles(UserRole.BUYER, UserRole.SELLER, UserRole.ADMIN)
  async updateReviewResponse(
    @Param('responseId', ParseUUIDPipe) responseId: string,
    @Body() updateResponseDto: UpdateReviewResponseDto,
    @Request() req: any,
  ): Promise<ReviewResponseResponseDto> {
    // Implementation would go here
    throw new BadRequestException('Update review response not yet implemented');
  }

  @Delete('responses/:responseId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @Roles(UserRole.BUYER, UserRole.SELLER, UserRole.ADMIN)
  async deleteReviewResponse(
    @Param('responseId', ParseUUIDPipe) responseId: string,
    @Request() req: any,
  ): Promise<void> {
    // Implementation would go here
    throw new BadRequestException('Delete review response not yet implemented');
  }

  // Review Helpful Operations
  @Post(':id/helpful')
  @Roles(UserRole.BUYER, UserRole.SELLER, UserRole.ADMIN)
  async markReviewHelpful(
    @Param('id', ParseUUIDPipe) reviewId: string,
    @Body() createHelpfulDto: CreateReviewHelpfulDto,
    @Request() req: any,
  ): Promise<ReviewHelpfulResponseDto> {
    return this.reviewsService.markReviewHelpful(reviewId, createHelpfulDto, req.user.id);
  }

  @Delete(':id/helpful')
  @HttpCode(HttpStatus.NO_CONTENT)
  @Roles(UserRole.BUYER, UserRole.SELLER, UserRole.ADMIN)
  async unmarkReviewHelpful(
    @Param('id', ParseUUIDPipe) reviewId: string,
    @Request() req: any,
  ): Promise<void> {
    // Implementation would go here
    throw new BadRequestException('Unmark review helpful not yet implemented');
  }

  // Moderation Operations (Admin only)
  @Post(':id/moderate')
  @Roles(UserRole.ADMIN)
  async moderateReview(
    @Param('id', ParseUUIDPipe) reviewId: string,
    @Body() moderateDto: ModerateReviewDto,
    @Request() req: any,
  ): Promise<ReviewModerationResponseDto> {
    return this.reviewsService.moderateReview(reviewId, moderateDto, req.user.id);
  }

  @Post('bulk/moderate')
  @Roles(UserRole.ADMIN)
  async bulkModerateReviews(
    @Body() bulkModerateDto: BulkModerateReviewsDto,
    @Request() req: any,
  ): Promise<ReviewModerationResponseDto[]> {
    // Implementation would go here
    throw new BadRequestException('Bulk moderate reviews not yet implemented');
  }

  @Post('bulk/delete')
  @HttpCode(HttpStatus.NO_CONTENT)
  @Roles(UserRole.ADMIN)
  async bulkDeleteReviews(
    @Body() bulkDeleteDto: BulkDeleteReviewsDto,
    @Request() req: any,
  ): Promise<void> {
    // Implementation would go here
    throw new BadRequestException('Bulk delete reviews not yet implemented');
  }

  // Analytics Operations
  @Get('analytics/overview')
  @Roles(UserRole.ADMIN, UserRole.SELLER)
  async getReviewAnalytics(
    @Request() req: any,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ): Promise<ReviewAnalyticsDto> {
    const start = startDate ? new Date(startDate) : undefined;
    const end = endDate ? new Date(endDate) : undefined;
    
    // If not admin, only show analytics for current user
    const filterUserId = req.user.roles.includes(UserRole.ADMIN) ? undefined : req.user.id;

    return this.reviewsService.getReviewAnalytics(start, end, filterUserId);
  }

  @Get('stats/summary')
  @Roles(UserRole.ADMIN, UserRole.SELLER, UserRole.BUYER)
  async getReviewStats(
    @Request() req: any,
    @Query('userId') userId?: string,
  ): Promise<ReviewStatsDto> {
    // If not admin, only show stats for current user
    const filterUserId = req.user.roles.includes(UserRole.ADMIN) ? userId : req.user.id;

    return this.reviewsService.getReviewStats(filterUserId);
  }

  // User-specific endpoints
  @Get('user/:userId')
  @Roles(UserRole.BUYER, UserRole.SELLER, UserRole.ADMIN)
  async getUserReviews(
    @Param('userId', ParseUUIDPipe) userId: string,
    @Query() searchDto: ReviewSearchDto,
    @Request() req: any,
  ): Promise<ReviewResponseDto[]> {
    const userSearchDto = { ...searchDto, reviewee_id: userId };
    return this.reviewsService.getReviews(userSearchDto, req.user.id);
  }

  @Get('user/:userId/stats')
  @Roles(UserRole.BUYER, UserRole.SELLER, UserRole.ADMIN)
  async getUserReviewStats(
    @Param('userId', ParseUUIDPipe) userId: string,
    @Request() req: any,
  ): Promise<ReviewStatsDto> {
    return this.reviewsService.getReviewStats(userId);
  }

  @Get('my/reviews')
  @Roles(UserRole.BUYER, UserRole.SELLER, UserRole.ADMIN)
  async getMyReviews(
    @Query() searchDto: ReviewSearchDto,
    @Request() req: any,
  ): Promise<ReviewResponseDto[]> {
    const mySearchDto = { ...searchDto, reviewer_id: req.user.id };
    return this.reviewsService.getReviews(mySearchDto, req.user.id);
  }

  @Get('my/stats')
  @Roles(UserRole.BUYER, UserRole.SELLER, UserRole.ADMIN)
  async getMyReviewStats(
    @Request() req: any,
  ): Promise<ReviewStatsDto> {
    return this.reviewsService.getReviewStats(req.user.id);
  }

  // Listing-specific endpoints
  @Get('listing/:listingId')
  @Roles(UserRole.BUYER, UserRole.SELLER, UserRole.ADMIN)
  async getListingReviews(
    @Param('listingId', ParseUUIDPipe) listingId: string,
    @Query() searchDto: ReviewSearchDto,
    @Request() req: any,
  ): Promise<ReviewResponseDto[]> {
    const listingSearchDto = { ...searchDto, listing_id: listingId };
    return this.reviewsService.getReviews(listingSearchDto, req.user.id);
  }

  @Get('listing/:listingId/stats')
  @Roles(UserRole.BUYER, UserRole.SELLER, UserRole.ADMIN)
  async getListingReviewStats(
    @Param('listingId', ParseUUIDPipe) listingId: string,
    @Request() req: any,
  ): Promise<ReviewStatsDto> {
    // Get reviews for this listing and calculate stats
    const reviews = await this.reviewsService.getReviews({ listing_id: listingId }, req.user.id);
    // This would need to be implemented in the service
    throw new BadRequestException('Listing review stats not yet implemented');
  }

  // Moderation endpoints
  @Get('moderation/pending')
  @Roles(UserRole.ADMIN)
  async getPendingReviews(
    @Query() searchDto: ReviewSearchDto,
    @Request() req: any,
  ): Promise<ReviewResponseDto[]> {
    const pendingSearchDto = { ...searchDto, status: 'pending' as any };
    return this.reviewsService.getReviews(pendingSearchDto, req.user.id);
  }

  @Get('moderation/flagged')
  @Roles(UserRole.ADMIN)
  async getFlaggedReviews(
    @Query() searchDto: ReviewSearchDto,
    @Request() req: any,
  ): Promise<ReviewResponseDto[]> {
    const flaggedSearchDto = { ...searchDto, status: 'flagged' as any };
    return this.reviewsService.getReviews(flaggedSearchDto, req.user.id);
  }

  // Health check
  @Get('health')
  async healthCheck(): Promise<{ status: string; timestamp: string }> {
    return {
      status: 'healthy',
      timestamp: new Date().toISOString(),
    };
  }
}
