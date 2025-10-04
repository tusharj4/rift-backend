import { Test, TestingModule } from '@nestjs/testing';
import { ReviewsController } from './reviews.controller';
import { ReviewsService } from './reviews.service';
import { UserRole } from '../database/entities/user.entity';
import {
  CreateReviewDto,
  UpdateReviewDto,
  ReviewResponseDto,
  CreateReviewResponseDto,
  CreateReviewHelpfulDto,
  ReviewSearchDto,
  ReviewAnalyticsDto,
  ReviewStatsDto,
  ModerateReviewDto,
  ReviewModerationResponseDto
} from './dto/review.dto';
import { ReviewType, ReviewStatus, ReviewRating } from './entities/review.entity';

describe('ReviewsController', () => {
  let controller: ReviewsController;
  let reviewsService: ReviewsService;

  const mockUser = {
    id: 'user-1',
    email: 'user@example.com',
    roles: [UserRole.BUYER]
  };

  const mockReview: ReviewResponseDto = {
    id: 'review-1',
    reviewer_id: 'user-1',
    reviewee_id: 'user-2',
    listing_id: 'listing-1',
    order_id: 'order-1',
    type: ReviewType.SELLER,
    rating: ReviewRating.FIVE_STARS,
    title: 'Great seller!',
    content: 'Excellent communication and fast shipping.',
    media_urls: ['https://example.com/review1.jpg'],
    tags: ['fast_shipping', 'good_communication'],
    status: ReviewStatus.APPROVED,
    is_verified_purchase: true,
    is_anonymous: false,
    is_helpful: false,
    helpful_count: 5,
    not_helpful_count: 1,
    report_count: 0,
    moderation_notes: null,
    metadata: {},
    published_at: new Date(),
    expires_at: null,
    created_at: new Date(),
    updated_at: new Date(),
    isPublished: true,
    isExpired: false,
    isActive: true,
    helpfulScore: 0.83,
    isHighQuality: true,
    isFlagged: false,
    canBeEdited: true,
    canBeDeleted: false,
    reviewer: {
      id: 'user-1',
      username: 'user1',
      display_name: 'User 1',
      profile_image_url: 'https://example.com/user1.jpg',
      is_verified: true
    },
    reviewee: {
      id: 'user-2',
      username: 'user2',
      display_name: 'User 2',
      profile_image_url: 'https://example.com/user2.jpg',
      is_verified: true
    },
    listing: {
      id: 'listing-1',
      title: 'Test Listing',
      price: 1000,
      image_url: 'https://example.com/listing.jpg'
    },
    responses: []
  };

  const mockReviewAnalytics: ReviewAnalyticsDto = {
    total_reviews: 100,
    reviews_by_rating: [
      { rating: ReviewRating.FIVE_STARS, count: 60 },
      { rating: ReviewRating.FOUR_STARS, count: 25 },
      { rating: ReviewRating.THREE_STARS, count: 10 },
      { rating: ReviewRating.TWO_STARS, count: 3 },
      { rating: ReviewRating.ONE_STAR, count: 2 }
    ],
    reviews_by_type: [
      { type: ReviewType.SELLER, count: 80 },
      { type: ReviewType.BUYER, count: 20 }
    ],
    reviews_by_status: [
      { status: ReviewStatus.APPROVED, count: 95 },
      { status: ReviewStatus.PENDING, count: 5 }
    ],
    average_rating: 4.5,
    rating_distribution: [
      { rating: ReviewRating.FIVE_STARS, percentage: 60 },
      { rating: ReviewRating.FOUR_STARS, percentage: 25 },
      { rating: ReviewRating.THREE_STARS, percentage: 10 },
      { rating: ReviewRating.TWO_STARS, percentage: 3 },
      { rating: ReviewRating.ONE_STAR, percentage: 2 }
    ],
    verified_purchase_percentage: 85,
    anonymous_review_percentage: 10,
    helpful_review_percentage: 70,
    high_quality_review_percentage: 60,
    flagged_review_percentage: 2,
    monthly_review_trends: [
      { month: '2024-01', count: 50 },
      { month: '2024-02', count: 50 }
    ],
    top_reviewers: [
      { user_id: 'user-1', review_count: 10, average_rating: 4.8 }
    ],
    top_reviewees: [
      { user_id: 'user-2', review_count: 20, average_rating: 4.6 }
    ],
    most_helpful_reviews: [
      { review_id: 'review-1', helpful_count: 15 }
    ],
    most_used_tags: [
      { tag: 'fast_shipping', count: 30 },
      { tag: 'good_communication', count: 25 }
    ],
    response_rate: 80,
    average_response_time_hours: 24
  };

  const mockReviewStats: ReviewStatsDto = {
    total_reviews: 100,
    average_rating: 4.5,
    rating_breakdown: {
      five_star: 60,
      four_star: 25,
      three_star: 10,
      two_star: 3,
      one_star: 2
    },
    verified_purchases: 85,
    anonymous_reviews: 10,
    helpful_reviews: 70,
    flagged_reviews: 2,
    pending_reviews: 5,
    response_rate: 80,
    average_response_time: 24
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ReviewsController],
      providers: [
        {
          provide: ReviewsService,
          useValue: {
            createReview: jest.fn(),
            getReviewById: jest.fn(),
            getReviews: jest.fn(),
            updateReview: jest.fn(),
            deleteReview: jest.fn(),
            createReviewResponse: jest.fn(),
            markReviewHelpful: jest.fn(),
            moderateReview: jest.fn(),
            getReviewAnalytics: jest.fn(),
            getReviewStats: jest.fn(),
          },
        },
      ],
    }).compile();

    controller = module.get<ReviewsController>(ReviewsController);
    reviewsService = module.get<ReviewsService>(ReviewsService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('createReview', () => {
    it('should create a review successfully', async () => {
      const createReviewDto: CreateReviewDto = {
        reviewee_id: 'user-2',
        listing_id: 'listing-1',
        order_id: 'order-1',
        type: ReviewType.SELLER,
        rating: ReviewRating.FIVE_STARS,
        title: 'Great seller!',
        content: 'Excellent communication and fast shipping.',
        tags: ['fast_shipping', 'good_communication'],
        is_anonymous: false
      };

      jest.spyOn(reviewsService, 'createReview').mockResolvedValue(mockReview);

      const result = await controller.createReview(createReviewDto, { user: mockUser });

      expect(result).toEqual(mockReview);
      expect(reviewsService.createReview).toHaveBeenCalledWith(createReviewDto, 'user-1');
    });
  });

  describe('getReviewById', () => {
    it('should get review by id successfully', async () => {
      jest.spyOn(reviewsService, 'getReviewById').mockResolvedValue(mockReview);

      const result = await controller.getReviewById('review-1', { user: mockUser });

      expect(result).toEqual(mockReview);
      expect(reviewsService.getReviewById).toHaveBeenCalledWith('review-1', 'user-1');
    });
  });

  describe('getReviews', () => {
    it('should get reviews with filters successfully', async () => {
      const searchDto: ReviewSearchDto = {
        reviewee_id: 'user-2',
        type: ReviewType.SELLER,
        rating: ReviewRating.FIVE_STARS,
        limit: 10,
        offset: 0
      };

      jest.spyOn(reviewsService, 'getReviews').mockResolvedValue([mockReview]);

      const result = await controller.getReviews(searchDto, { user: mockUser });

      expect(result).toEqual([mockReview]);
      expect(reviewsService.getReviews).toHaveBeenCalledWith(searchDto, 'user-1');
    });
  });

  describe('updateReview', () => {
    it('should update review successfully', async () => {
      const updateReviewDto: UpdateReviewDto = {
        content: 'Updated review content',
        rating: ReviewRating.FOUR_STARS
      };

      jest.spyOn(reviewsService, 'updateReview').mockResolvedValue(mockReview);

      const result = await controller.updateReview('review-1', updateReviewDto, { user: mockUser });

      expect(result).toEqual(mockReview);
      expect(reviewsService.updateReview).toHaveBeenCalledWith('review-1', updateReviewDto, 'user-1');
    });
  });

  describe('deleteReview', () => {
    it('should delete review successfully', async () => {
      jest.spyOn(reviewsService, 'deleteReview').mockResolvedValue(undefined);

      await controller.deleteReview('review-1', { user: mockUser });

      expect(reviewsService.deleteReview).toHaveBeenCalledWith('review-1', 'user-1');
    });
  });

  describe('createReviewResponse', () => {
    it('should create review response successfully', async () => {
      const createResponseDto: CreateReviewResponseDto = {
        content: 'Thank you for the review!',
        is_public: true
      };

      const mockResponse = {
        id: 'response-1',
        review_id: 'review-1',
        responder_id: 'user-2',
        type: 'seller_response' as any,
        content: 'Thank you for the review!',
        media_urls: [],
        is_public: true,
        is_pinned: false,
        helpful_count: 0,
        metadata: {},
        created_at: new Date(),
        updated_at: new Date(),
        isRecent: true,
        canBeEdited: true,
        responder: {
          id: 'user-2',
          username: 'user2',
          display_name: 'User 2',
          profile_image_url: 'https://example.com/user2.jpg',
          is_verified: true
        }
      };

      jest.spyOn(reviewsService, 'createReviewResponse').mockResolvedValue(mockResponse);

      const result = await controller.createReviewResponse('review-1', createResponseDto, { user: mockUser });

      expect(result).toEqual(mockResponse);
      expect(reviewsService.createReviewResponse).toHaveBeenCalledWith('review-1', createResponseDto, 'user-1');
    });
  });

  describe('markReviewHelpful', () => {
    it('should mark review as helpful successfully', async () => {
      const createHelpfulDto: CreateReviewHelpfulDto = {
        is_helpful: true
      };

      const mockHelpful = {
        id: 'helpful-1',
        user_id: 'user-1',
        review_id: 'review-1',
        is_helpful: true,
        metadata: {},
        created_at: new Date()
      };

      jest.spyOn(reviewsService, 'markReviewHelpful').mockResolvedValue(mockHelpful);

      const result = await controller.markReviewHelpful('review-1', createHelpfulDto, { user: mockUser });

      expect(result).toEqual(mockHelpful);
      expect(reviewsService.markReviewHelpful).toHaveBeenCalledWith('review-1', createHelpfulDto, 'user-1');
    });
  });

  describe('moderateReview', () => {
    it('should moderate review successfully', async () => {
      const moderateDto: ModerateReviewDto = {
        status: ReviewStatus.APPROVED,
        reason: 'Review meets guidelines',
        notes: 'Auto-approved'
      };

      const mockModerationResponse: ReviewModerationResponseDto = {
        id: 'review-1',
        status: ReviewStatus.APPROVED,
        moderation_notes: {
          moderator_id: 'user-1',
          moderator_name: 'user1',
          action_taken: 'approved',
          reason: 'Review meets guidelines',
          notes: 'Auto-approved',
          moderated_at: new Date()
        },
        updated_at: new Date()
      };

      jest.spyOn(reviewsService, 'moderateReview').mockResolvedValue(mockModerationResponse);

      const result = await controller.moderateReview('review-1', moderateDto, { user: mockUser });

      expect(result).toEqual(mockModerationResponse);
      expect(reviewsService.moderateReview).toHaveBeenCalledWith('review-1', moderateDto, 'user-1');
    });
  });

  describe('getReviewAnalytics', () => {
    it('should get review analytics successfully', async () => {
      jest.spyOn(reviewsService, 'getReviewAnalytics').mockResolvedValue(mockReviewAnalytics);

      const result = await controller.getReviewAnalytics(
        { user: mockUser },
        '2024-01-01',
        '2024-01-31'
      );

      expect(result).toEqual(mockReviewAnalytics);
      expect(reviewsService.getReviewAnalytics).toHaveBeenCalledWith(
        new Date('2024-01-01'),
        new Date('2024-01-31'),
        'user-1'
      );
    });

    it('should filter analytics by current user if not admin', async () => {
      const nonAdminUser = { ...mockUser, roles: [UserRole.BUYER] };
      jest.spyOn(reviewsService, 'getReviewAnalytics').mockResolvedValue(mockReviewAnalytics);

      await controller.getReviewAnalytics(
        { user: nonAdminUser },
        '2024-01-01',
        '2024-01-31'
      );

      expect(reviewsService.getReviewAnalytics).toHaveBeenCalledWith(
        new Date('2024-01-01'),
        new Date('2024-01-31'),
        'user-1' // Should be filtered to current user
      );
    });
  });

  describe('getReviewStats', () => {
    it('should get review stats successfully', async () => {
      jest.spyOn(reviewsService, 'getReviewStats').mockResolvedValue(mockReviewStats);

      const result = await controller.getReviewStats({ user: mockUser }, 'user-2');

      expect(result).toEqual(mockReviewStats);
      expect(reviewsService.getReviewStats).toHaveBeenCalledWith('user-1');
    });

    it('should filter stats by current user if not admin', async () => {
      const nonAdminUser = { ...mockUser, roles: [UserRole.BUYER] };
      jest.spyOn(reviewsService, 'getReviewStats').mockResolvedValue(mockReviewStats);

      await controller.getReviewStats({ user: nonAdminUser }, 'other-user');

      expect(reviewsService.getReviewStats).toHaveBeenCalledWith('user-1'); // Should be filtered to current user
    });
  });

  describe('getUserReviews', () => {
    it('should get user reviews successfully', async () => {
      const searchDto: ReviewSearchDto = {
        limit: 10,
        offset: 0
      };

      jest.spyOn(reviewsService, 'getReviews').mockResolvedValue([mockReview]);

      const result = await controller.getUserReviews('user-2', searchDto, { user: mockUser });

      expect(result).toEqual([mockReview]);
      expect(reviewsService.getReviews).toHaveBeenCalledWith(
        { ...searchDto, reviewee_id: 'user-2' },
        'user-1'
      );
    });
  });

  describe('getMyReviews', () => {
    it('should get current user reviews successfully', async () => {
      const searchDto: ReviewSearchDto = {
        limit: 10,
        offset: 0
      };

      jest.spyOn(reviewsService, 'getReviews').mockResolvedValue([mockReview]);

      const result = await controller.getMyReviews(searchDto, { user: mockUser });

      expect(result).toEqual([mockReview]);
      expect(reviewsService.getReviews).toHaveBeenCalledWith(
        { ...searchDto, reviewer_id: 'user-1' },
        'user-1'
      );
    });
  });

  describe('getListingReviews', () => {
    it('should get listing reviews successfully', async () => {
      const searchDto: ReviewSearchDto = {
        limit: 10,
        offset: 0
      };

      jest.spyOn(reviewsService, 'getReviews').mockResolvedValue([mockReview]);

      const result = await controller.getListingReviews('listing-1', searchDto, { user: mockUser });

      expect(result).toEqual([mockReview]);
      expect(reviewsService.getReviews).toHaveBeenCalledWith(
        { ...searchDto, listing_id: 'listing-1' },
        'user-1'
      );
    });
  });

  describe('getPendingReviews', () => {
    it('should get pending reviews successfully', async () => {
      const searchDto: ReviewSearchDto = {
        limit: 10,
        offset: 0
      };

      jest.spyOn(reviewsService, 'getReviews').mockResolvedValue([mockReview]);

      const result = await controller.getPendingReviews(searchDto, { user: mockUser });

      expect(result).toEqual([mockReview]);
      expect(reviewsService.getReviews).toHaveBeenCalledWith(
        { ...searchDto, status: 'pending' as any },
        'user-1'
      );
    });
  });

  describe('getFlaggedReviews', () => {
    it('should get flagged reviews successfully', async () => {
      const searchDto: ReviewSearchDto = {
        limit: 10,
        offset: 0
      };

      jest.spyOn(reviewsService, 'getReviews').mockResolvedValue([mockReview]);

      const result = await controller.getFlaggedReviews(searchDto, { user: mockUser });

      expect(result).toEqual([mockReview]);
      expect(reviewsService.getReviews).toHaveBeenCalledWith(
        { ...searchDto, status: 'flagged' as any },
        'user-1'
      );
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
});
