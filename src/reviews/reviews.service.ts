import { Injectable, Logger, NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In, Like, Between, MoreThan, LessThan, Not, IsNull } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { Review, ReviewType, ReviewStatus, ReviewRating } from './entities/review.entity';
import { ReviewResponse, ResponseType } from './entities/review-response.entity';
import { ReviewHelpful } from './entities/review-helpful.entity';
import { User } from '../database/entities/user.entity';
import { Listing } from '../database/entities/listing.entity';
import { Order } from '../database/entities/order.entity';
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

@Injectable()
export class ReviewsService {
  private readonly logger = new Logger(ReviewsService.name);

  constructor(
    @InjectRepository(Review)
    private readonly reviewRepository: Repository<Review>,
    @InjectRepository(ReviewResponse)
    private readonly reviewResponseRepository: Repository<ReviewResponse>,
    @InjectRepository(ReviewHelpful)
    private readonly reviewHelpfulRepository: Repository<ReviewHelpful>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Listing)
    private readonly listingRepository: Repository<Listing>,
    @InjectRepository(Order)
    private readonly orderRepository: Repository<Order>,
    private readonly configService: ConfigService,
  ) {}

  // Review CRUD Operations
  async createReview(createReviewDto: CreateReviewDto, reviewerId: string): Promise<ReviewResponseDto> {
    try {
      // Validate that the reviewer and reviewee exist
      const [reviewer, reviewee] = await Promise.all([
        this.userRepository.findOne({ where: { id: reviewerId } }),
        this.userRepository.findOne({ where: { id: createReviewDto.reviewee_id } })
      ]);

      if (!reviewer) {
        throw new NotFoundException('Reviewer not found');
      }

      if (!reviewee) {
        throw new NotFoundException('Reviewee not found');
      }

      // Check if reviewer is trying to review themselves
      if (reviewerId === createReviewDto.reviewee_id) {
        throw new BadRequestException('Cannot review yourself');
      }

      // Validate listing and order if provided
      if (createReviewDto.listing_id) {
        const listing = await this.listingRepository.findOne({ where: { id: createReviewDto.listing_id } });
        if (!listing) {
          throw new NotFoundException('Listing not found');
        }
      }

      if (createReviewDto.order_id) {
        const order = await this.orderRepository.findOne({ where: { id: createReviewDto.order_id } });
        if (!order) {
          throw new NotFoundException('Order not found');
        }
      }

      // Check for duplicate reviews
      const existingReview = await this.reviewRepository.findOne({
        where: {
          reviewer_id: reviewerId,
          reviewee_id: createReviewDto.reviewee_id,
          listing_id: createReviewDto.listing_id || IsNull(),
          order_id: createReviewDto.order_id || IsNull(),
        }
      });

      if (existingReview) {
        throw new BadRequestException('Review already exists for this user/listing/order');
      }

      // Create the review
      const review = this.reviewRepository.create({
        ...createReviewDto,
        reviewer_id: reviewerId,
        status: ReviewStatus.PENDING,
        is_verified_purchase: !!createReviewDto.order_id,
      });

      const savedReview = await this.reviewRepository.save(review);

      // Auto-approve if conditions are met
      if (this.shouldAutoApprove(savedReview)) {
        await this.approveReview(savedReview.id, 'system', 'Auto-approved based on criteria');
      }

      return this.mapToReviewResponseDto(savedReview);

    } catch (error) {
      this.logger.error('Failed to create review:', error);
      if (error instanceof NotFoundException || error instanceof BadRequestException) {
        throw error;
      }
      throw new BadRequestException('Failed to create review');
    }
  }

  async getReviewById(reviewId: string, userId?: string): Promise<ReviewResponseDto> {
    try {
      const review = await this.reviewRepository.findOne({
        where: { id: reviewId },
        relations: ['reviewer', 'reviewee', 'listing', 'responses', 'responses.responder']
      });

      if (!review) {
        throw new NotFoundException('Review not found');
      }

      // Check if user can view this review
      if (!this.canUserViewReview(review, userId)) {
        throw new ForbiddenException('Not authorized to view this review');
      }

      return this.mapToReviewResponseDto(review);

    } catch (error) {
      if (error instanceof NotFoundException || error instanceof ForbiddenException) {
        throw error;
      }
      this.logger.error('Failed to get review:', error);
      throw new BadRequestException('Failed to get review');
    }
  }

  async getReviews(searchDto: ReviewSearchDto, userId?: string): Promise<ReviewResponseDto[]> {
    try {
      const query = this.reviewRepository.createQueryBuilder('review')
        .leftJoinAndSelect('review.reviewer', 'reviewer')
        .leftJoinAndSelect('review.reviewee', 'reviewee')
        .leftJoinAndSelect('review.listing', 'listing')
        .leftJoinAndSelect('review.responses', 'responses')
        .leftJoinAndSelect('responses.responder', 'responseResponder');

      // Apply filters
      if (searchDto.reviewer_id) {
        query.andWhere('review.reviewer_id = :reviewer_id', { reviewer_id: searchDto.reviewer_id });
      }

      if (searchDto.reviewee_id) {
        query.andWhere('review.reviewee_id = :reviewee_id', { reviewee_id: searchDto.reviewee_id });
      }

      if (searchDto.listing_id) {
        query.andWhere('review.listing_id = :listing_id', { listing_id: searchDto.listing_id });
      }

      if (searchDto.order_id) {
        query.andWhere('review.order_id = :order_id', { order_id: searchDto.order_id });
      }

      if (searchDto.type) {
        query.andWhere('review.type = :type', { type: searchDto.type });
      }

      if (searchDto.status) {
        query.andWhere('review.status = :status', { status: searchDto.status });
      }

      if (searchDto.rating) {
        query.andWhere('review.rating = :rating', { rating: searchDto.rating });
      }

      if (searchDto.ratings && searchDto.ratings.length > 0) {
        query.andWhere('review.rating IN (:...ratings)', { ratings: searchDto.ratings });
      }

      if (searchDto.is_verified_purchase !== undefined) {
        query.andWhere('review.is_verified_purchase = :is_verified_purchase', { 
          is_verified_purchase: searchDto.is_verified_purchase 
        });
      }

      if (searchDto.is_anonymous !== undefined) {
        query.andWhere('review.is_anonymous = :is_anonymous', { 
          is_anonymous: searchDto.is_anonymous 
        });
      }

      if (searchDto.search) {
        query.andWhere('(review.content ILIKE :search OR review.title ILIKE :search)', { 
          search: `%${searchDto.search}%` 
        });
      }

      if (searchDto.tags && searchDto.tags.length > 0) {
        query.andWhere('review.tags && :tags', { tags: searchDto.tags });
      }

      if (searchDto.created_after) {
        query.andWhere('review.created_at >= :created_after', { 
          created_after: new Date(searchDto.created_after) 
        });
      }

      if (searchDto.created_before) {
        query.andWhere('review.created_at <= :created_before', { 
          created_before: new Date(searchDto.created_before) 
        });
      }

      // Apply sorting
      const sortBy = searchDto.sort_by || 'created_at';
      const sortOrder = searchDto.sort_order || 'DESC';
      query.orderBy(`review.${sortBy}`, sortOrder);

      // Apply pagination
      query.limit(searchDto.limit).offset(searchDto.offset);

      const reviews = await query.getMany();

      // Filter reviews based on user permissions
      const filteredReviews = reviews.filter(review => this.canUserViewReview(review, userId));

      return filteredReviews.map(review => this.mapToReviewResponseDto(review));

    } catch (error) {
      this.logger.error('Failed to get reviews:', error);
      throw new BadRequestException('Failed to get reviews');
    }
  }

  async updateReview(reviewId: string, updateReviewDto: UpdateReviewDto, userId: string): Promise<ReviewResponseDto> {
    try {
      const review = await this.reviewRepository.findOne({
        where: { id: reviewId },
        relations: ['reviewer', 'reviewee', 'listing', 'responses', 'responses.responder']
      });

      if (!review) {
        throw new NotFoundException('Review not found');
      }

      // Check if user can edit this review
      if (review.reviewer_id !== userId) {
        throw new ForbiddenException('Not authorized to edit this review');
      }

      if (!review.canBeEdited) {
        throw new BadRequestException('Review cannot be edited');
      }

      // Update the review
      Object.assign(review, updateReviewDto);
      const updatedReview = await this.reviewRepository.save(review);

      return this.mapToReviewResponseDto(updatedReview);

    } catch (error) {
      if (error instanceof NotFoundException || error instanceof ForbiddenException || error instanceof BadRequestException) {
        throw error;
      }
      this.logger.error('Failed to update review:', error);
      throw new BadRequestException('Failed to update review');
    }
  }

  async deleteReview(reviewId: string, userId: string): Promise<void> {
    try {
      const review = await this.reviewRepository.findOne({ where: { id: reviewId } });

      if (!review) {
        throw new NotFoundException('Review not found');
      }

      // Check if user can delete this review
      if (review.reviewer_id !== userId) {
        throw new ForbiddenException('Not authorized to delete this review');
      }

      if (!review.canBeDeleted) {
        throw new BadRequestException('Review cannot be deleted');
      }

      await this.reviewRepository.delete(reviewId);

    } catch (error) {
      if (error instanceof NotFoundException || error instanceof ForbiddenException || error instanceof BadRequestException) {
        throw error;
      }
      this.logger.error('Failed to delete review:', error);
      throw new BadRequestException('Failed to delete review');
    }
  }

  // Review Response Operations
  async createReviewResponse(
    reviewId: string, 
    createResponseDto: CreateReviewResponseDto, 
    responderId: string
  ): Promise<ReviewResponseResponseDto> {
    try {
      const review = await this.reviewRepository.findOne({ where: { id: reviewId } });

      if (!review) {
        throw new NotFoundException('Review not found');
      }

      // Check if user can respond to this review
      if (!this.canUserRespondToReview(review, responderId)) {
        throw new ForbiddenException('Not authorized to respond to this review');
      }

      const response = this.reviewResponseRepository.create({
        ...createResponseDto,
        review_id: reviewId,
        responder_id: responderId,
        type: this.getResponseType(review, responderId),
        is_public: createResponseDto.is_public ?? true,
      });

      const savedResponse = await this.reviewResponseRepository.save(response);

      return this.mapToReviewResponseResponseDto(savedResponse);

    } catch (error) {
      if (error instanceof NotFoundException || error instanceof ForbiddenException) {
        throw error;
      }
      this.logger.error('Failed to create review response:', error);
      throw new BadRequestException('Failed to create review response');
    }
  }

  // Review Helpful Operations
  async markReviewHelpful(
    reviewId: string, 
    createHelpfulDto: CreateReviewHelpfulDto, 
    userId: string
  ): Promise<ReviewHelpfulResponseDto> {
    try {
      const review = await this.reviewRepository.findOne({ where: { id: reviewId } });

      if (!review) {
        throw new NotFoundException('Review not found');
      }

      // Check if user can mark this review as helpful
      if (review.reviewer_id === userId) {
        throw new BadRequestException('Cannot mark your own review as helpful');
      }

      // Check if user has already marked this review
      const existingHelpful = await this.reviewHelpfulRepository.findOne({
        where: { user_id: userId, review_id: reviewId }
      });

      if (existingHelpful) {
        // Update existing helpful vote
        existingHelpful.is_helpful = createHelpfulDto.is_helpful;
        existingHelpful.metadata = createHelpfulDto.metadata;
        const updatedHelpful = await this.reviewHelpfulRepository.save(existingHelpful);
        return this.mapToReviewHelpfulResponseDto(updatedHelpful);
      } else {
        // Create new helpful vote
        const helpful = this.reviewHelpfulRepository.create({
          ...createHelpfulDto,
          review_id: reviewId,
          user_id: userId,
        });

        const savedHelpful = await this.reviewHelpfulRepository.save(helpful);

        // Update review helpful counts
        await this.updateReviewHelpfulCounts(reviewId);

        return this.mapToReviewHelpfulResponseDto(savedHelpful);
      }

    } catch (error) {
      if (error instanceof NotFoundException || error instanceof BadRequestException) {
        throw error;
      }
      this.logger.error('Failed to mark review as helpful:', error);
      throw new BadRequestException('Failed to mark review as helpful');
    }
  }

  // Moderation Operations
  async moderateReview(
    reviewId: string, 
    moderateDto: ModerateReviewDto, 
    moderatorId: string
  ): Promise<ReviewModerationResponseDto> {
    try {
      const review = await this.reviewRepository.findOne({ where: { id: reviewId } });

      if (!review) {
        throw new NotFoundException('Review not found');
      }

      const moderator = await this.userRepository.findOne({ where: { id: moderatorId } });
      if (!moderator) {
        throw new NotFoundException('Moderator not found');
      }

      // Update review status
      review.status = moderateDto.status;
      review.moderation_notes = {
        moderator_id: moderatorId,
        moderator_name: moderator.email,
        action_taken: moderateDto.status,
        reason: moderateDto.reason,
        notes: moderateDto.notes,
        moderated_at: new Date(),
      };

      if (moderateDto.status === ReviewStatus.APPROVED) {
        review.published_at = new Date();
      }

      const updatedReview = await this.reviewRepository.save(review);

      return {
        id: updatedReview.id,
        status: updatedReview.status,
        moderation_notes: updatedReview.moderation_notes as any,
        updated_at: updatedReview.updated_at,
      };

    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error('Failed to moderate review:', error);
      throw new BadRequestException('Failed to moderate review');
    }
  }

  // Analytics Operations
  async getReviewAnalytics(
    startDate?: Date,
    endDate?: Date,
    userId?: string
  ): Promise<ReviewAnalyticsDto> {
    try {
      const query = this.reviewRepository.createQueryBuilder('review');

      if (startDate) {
        query.andWhere('review.created_at >= :startDate', { startDate });
      }

      if (endDate) {
        query.andWhere('review.created_at <= :endDate', { endDate });
      }

      if (userId) {
        query.andWhere('review.reviewee_id = :userId', { userId });
      }

      const reviews = await query.getMany();

      return this.processReviewAnalytics(reviews);

    } catch (error) {
      this.logger.error('Failed to get review analytics:', error);
      throw new BadRequestException('Failed to get review analytics');
    }
  }

  async getReviewStats(userId?: string): Promise<ReviewStatsDto> {
    try {
      const query = this.reviewRepository.createQueryBuilder('review');

      if (userId) {
        query.andWhere('review.reviewee_id = :userId', { userId });
      }

      const reviews = await query.getMany();

      return this.processReviewStats(reviews);

    } catch (error) {
      this.logger.error('Failed to get review stats:', error);
      throw new BadRequestException('Failed to get review stats');
    }
  }

  // Helper Methods
  private shouldAutoApprove(review: Review): boolean {
    // Auto-approve if:
    // 1. It's a verified purchase
    // 2. Content is substantial (>= 50 characters)
    // 3. No inappropriate content detected
    return review.is_verified_purchase && 
           review.content.length >= 50 && 
           !this.containsInappropriateContent(review.content);
  }

  private containsInappropriateContent(content: string): boolean {
    // Simple inappropriate content detection
    // In production, this would use a more sophisticated content moderation service
    const inappropriateWords = ['spam', 'fake', 'scam'];
    const lowerContent = content.toLowerCase();
    return inappropriateWords.some(word => lowerContent.includes(word));
  }

  private canUserViewReview(review: Review, userId?: string): boolean {
    // Reviews are visible to everyone unless they're hidden or rejected
    return review.status !== ReviewStatus.HIDDEN && review.status !== ReviewStatus.REJECTED;
  }

  private canUserRespondToReview(review: Review, userId: string): boolean {
    // Only the reviewee can respond to reviews about them
    return review.reviewee_id === userId;
  }

  private getResponseType(review: Review, responderId: string): ResponseType {
    if (review.reviewee_id === responderId) {
      return review.type === ReviewType.SELLER ? ResponseType.SELLER_RESPONSE : ResponseType.BUYER_RESPONSE;
    }
    return ResponseType.ADMIN_RESPONSE;
  }

  private async updateReviewHelpfulCounts(reviewId: string): Promise<void> {
    const helpfulCount = await this.reviewHelpfulRepository.count({
      where: { review_id: reviewId, is_helpful: true }
    });

    const notHelpfulCount = await this.reviewHelpfulRepository.count({
      where: { review_id: reviewId, is_helpful: false }
    });

    await this.reviewRepository.update(reviewId, {
      helpful_count: helpfulCount,
      not_helpful_count: notHelpfulCount,
    });
  }

  private async approveReview(reviewId: string, moderatorId: string, reason: string): Promise<void> {
    await this.reviewRepository.update(reviewId, {
      status: ReviewStatus.APPROVED,
      published_at: new Date(),
      moderation_notes: {
        moderator_id: moderatorId,
        moderator_name: 'System',
        action_taken: 'approved',
        reason,
        moderated_at: new Date(),
      },
    });
  }

  private processReviewAnalytics(reviews: Review[]): ReviewAnalyticsDto {
    const totalReviews = reviews.length;
    const reviewsByRating = this.groupBy(reviews, 'rating');
    const reviewsByType = this.groupBy(reviews, 'type');
    const reviewsByStatus = this.groupBy(reviews, 'status');

    const averageRating = reviews.reduce((sum, review) => sum + review.rating, 0) / totalReviews;

    return {
      total_reviews: totalReviews,
      reviews_by_rating: reviewsByRating.map(group => ({ rating: group.key, count: group.count })),
      reviews_by_type: reviewsByType.map(group => ({ type: group.key, count: group.count })),
      reviews_by_status: reviewsByStatus.map(group => ({ status: group.key, count: group.count })),
      average_rating: averageRating,
      rating_distribution: this.calculateRatingDistribution(reviews),
      verified_purchase_percentage: (reviews.filter(r => r.is_verified_purchase).length / totalReviews) * 100,
      anonymous_review_percentage: (reviews.filter(r => r.is_anonymous).length / totalReviews) * 100,
      helpful_review_percentage: (reviews.filter(r => r.helpful_count > 0).length / totalReviews) * 100,
      high_quality_review_percentage: (reviews.filter(r => r.isHighQuality).length / totalReviews) * 100,
      flagged_review_percentage: (reviews.filter(r => r.isFlagged).length / totalReviews) * 100,
      monthly_review_trends: this.calculateMonthlyTrends(reviews),
      top_reviewers: this.calculateTopReviewers(reviews),
      top_reviewees: this.calculateTopReviewees(reviews),
      most_helpful_reviews: this.calculateMostHelpfulReviews(reviews),
      most_used_tags: this.calculateMostUsedTags(reviews),
      response_rate: 0, // Would be calculated based on responses
      average_response_time_hours: 0, // Would be calculated based on response times
    };
  }

  private processReviewStats(reviews: Review[]): ReviewStatsDto {
    const totalReviews = reviews.length;
    const averageRating = reviews.reduce((sum, review) => sum + review.rating, 0) / totalReviews;

    return {
      total_reviews: totalReviews,
      average_rating: averageRating,
      rating_breakdown: {
        five_star: reviews.filter(r => r.rating === ReviewRating.FIVE_STARS).length,
        four_star: reviews.filter(r => r.rating === ReviewRating.FOUR_STARS).length,
        three_star: reviews.filter(r => r.rating === ReviewRating.THREE_STARS).length,
        two_star: reviews.filter(r => r.rating === ReviewRating.TWO_STARS).length,
        one_star: reviews.filter(r => r.rating === ReviewRating.ONE_STAR).length,
      },
      verified_purchases: reviews.filter(r => r.is_verified_purchase).length,
      anonymous_reviews: reviews.filter(r => r.is_anonymous).length,
      helpful_reviews: reviews.filter(r => r.helpful_count > 0).length,
      flagged_reviews: reviews.filter(r => r.isFlagged).length,
      pending_reviews: reviews.filter(r => r.status === ReviewStatus.PENDING).length,
      response_rate: 0, // Would be calculated
      average_response_time: 0, // Would be calculated
    };
  }

  private groupBy<T>(array: T[], key: keyof T): { key: any; count: number }[] {
    const groups = array.reduce((acc, item) => {
      const groupKey = item[key];
      (acc as any)[groupKey] = ((acc as any)[groupKey] || 0) + 1;
      return acc;
    }, {} as Record<any, number>);

    return Object.entries(groups).map(([key, count]) => ({ key, count }));
  }

  private calculateRatingDistribution(reviews: Review[]): { rating: ReviewRating; percentage: number }[] {
    const total = reviews.length;
    const distribution = this.groupBy(reviews, 'rating');
    return distribution.map(group => ({
      rating: group.key,
      percentage: (group.count / total) * 100
    }));
  }

  private calculateMonthlyTrends(reviews: Review[]): { month: string; count: number }[] {
    // Implementation for monthly trends
    return [];
  }

  private calculateTopReviewers(reviews: Review[]): { user_id: string; review_count: number; average_rating: number }[] {
    // Implementation for top reviewers
    return [];
  }

  private calculateTopReviewees(reviews: Review[]): { user_id: string; review_count: number; average_rating: number }[] {
    // Implementation for top reviewees
    return [];
  }

  private calculateMostHelpfulReviews(reviews: Review[]): { review_id: string; helpful_count: number }[] {
    return reviews
      .filter(r => r.helpful_count > 0)
      .sort((a, b) => b.helpful_count - a.helpful_count)
      .slice(0, 10)
      .map(r => ({ review_id: r.id, helpful_count: r.helpful_count }));
  }

  private calculateMostUsedTags(reviews: Review[]): { tag: string; count: number }[] {
    const tagCounts: Record<string, number> = {};
    reviews.forEach(review => {
      if (review.tags) {
        review.tags.forEach(tag => {
          tagCounts[tag] = (tagCounts[tag] || 0) + 1;
        });
      }
    });

    return Object.entries(tagCounts)
      .map(([tag, count]) => ({ tag, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);
  }

  // Mapping methods
  private mapToReviewResponseDto(review: Review): ReviewResponseDto {
    return {
      id: review.id,
      reviewer_id: review.reviewer_id,
      reviewee_id: review.reviewee_id,
      listing_id: review.listing_id,
      order_id: review.order_id,
      type: review.type,
      rating: review.rating,
      title: review.title,
      content: review.content,
      media_urls: review.media_urls,
      tags: review.tags,
      status: review.status,
      is_verified_purchase: review.is_verified_purchase,
      is_anonymous: review.is_anonymous,
      is_helpful: review.is_helpful,
      helpful_count: review.helpful_count,
      not_helpful_count: review.not_helpful_count,
      report_count: review.report_count,
      moderation_notes: review.moderation_notes,
      metadata: review.metadata,
      published_at: review.published_at,
      expires_at: review.expires_at,
      created_at: review.created_at,
      updated_at: review.updated_at,
      isPublished: review.isPublished,
      isExpired: review.isExpired,
      isActive: review.isActive,
      helpfulScore: review.helpfulScore,
      isHighQuality: review.isHighQuality,
      isFlagged: review.isFlagged,
      canBeEdited: review.canBeEdited,
      canBeDeleted: review.canBeDeleted,
      reviewer: review.reviewer ? {
        id: review.reviewer.id,
        username: review.reviewer.email,
        display_name: review.reviewer.email,
        profile_image_url: review.reviewer.metadata?.profile_image_url,
        is_verified: review.reviewer.is_verified,
      } : undefined,
      reviewee: review.reviewee ? {
        id: review.reviewee.id,
        username: review.reviewee.email,
        display_name: review.reviewee.email,
        profile_image_url: review.reviewee.metadata?.profile_image_url,
        is_verified: review.reviewee.is_verified,
      } : undefined,
      listing: review.listing ? {
        id: review.listing.id,
        title: review.listing.title,
        price: review.listing.price,
        image_url: review.listing.images?.[0]?.url,
      } : undefined,
      responses: review.responses?.map(response => this.mapToReviewResponseResponseDto(response)),
    };
  }

  private mapToReviewResponseResponseDto(response: ReviewResponse): ReviewResponseResponseDto {
    return {
      id: response.id,
      review_id: response.review_id,
      responder_id: response.responder_id,
      type: response.type,
      content: response.content,
      media_urls: response.media_urls,
      is_public: response.is_public,
      is_pinned: response.is_pinned,
      helpful_count: response.helpful_count,
      metadata: response.metadata,
      created_at: response.created_at,
      updated_at: response.updated_at,
      isRecent: response.isRecent,
      canBeEdited: response.canBeEdited,
      responder: response.responder ? {
        id: response.responder.id,
        username: response.responder.email,
        display_name: response.responder.email,
        profile_image_url: response.responder.metadata?.profile_image_url,
        is_verified: response.responder.is_verified,
      } : undefined,
    };
  }

  private mapToReviewHelpfulResponseDto(helpful: ReviewHelpful): ReviewHelpfulResponseDto {
    return {
      id: helpful.id,
      user_id: helpful.user_id,
      review_id: helpful.review_id,
      is_helpful: helpful.is_helpful,
      metadata: helpful.metadata,
      created_at: helpful.created_at,
    };
  }
}
