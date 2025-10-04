import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { ReviewsService } from './reviews.service';
import { Review, ReviewType, ReviewStatus, ReviewRating } from './entities/review.entity';
import { ReviewResponse, ResponseType } from './entities/review-response.entity';
import { ReviewHelpful } from './entities/review-helpful.entity';
import { User } from '../database/entities/user.entity';
import { Listing, ListingStatus } from '../database/entities/listing.entity';
import { Order } from '../database/entities/order.entity';
import {
  CreateReviewDto,
  UpdateReviewDto,
  ReviewSearchDto,
  CreateReviewResponseDto,
  CreateReviewHelpfulDto,
  ModerateReviewDto
} from './dto/review.dto';

// Mock data
const mockUser1 = {
  id: 'user-1',
  email: 'user1@example.com',
  username: 'user1',
  password_hash: 'hashed_password',
  is_verified: true,
  is_active: true,
  metadata: { profile_image_url: 'https://example.com/user1.jpg' },
  created_at: new Date(),
  updated_at: new Date(),
  emailToLowerCase: () => 'user1@example.com'
};

const mockUser2 = {
  id: 'user-2',
  email: 'user2@example.com',
  username: 'user2',
  password_hash: 'hashed_password',
  is_verified: true,
  is_active: true,
  metadata: { profile_image_url: 'https://example.com/user2.jpg' },
  created_at: new Date(),
  updated_at: new Date(),
  emailToLowerCase: () => 'user2@example.com'
};

const mockListing = {
  id: 'listing-1',
  title: 'Test Listing',
  description: 'A test listing',
  price: 1000,
  original_price: 1200,
  discounted_price: 1000,
  condition: 'excellent',
  status: ListingStatus.ACTIVE,
  images: [{ url: 'https://example.com/listing.jpg' }],
  seller_id: 'user-2',
  category_id: 'cat-1',
  brand: 'Test Brand',
  model: 'Test Model',
  year: 2024,
  color: 'Black',
  size: 'M',
  material: 'Cotton',
  tags: ['test', 'example'],
  location: 'Bangalore',
  latitude: 12.9716,
  longitude: 77.5946,
  is_negotiable: true,
  is_featured: false,
  view_count: 0,
  like_count: 0,
  share_count: 0,
  is_active: true,
  is_verified: false,
  verification_notes: null,
  metadata: {},
  created_at: new Date(),
  updated_at: new Date(),
  expires_at: null,
  published_at: new Date(),
  seller: mockUser2
};

const mockOrder = {
  id: 'order-1',
  buyer_id: 'user-1',
  seller_id: 'user-2',
  status: 'completed'
};

const mockReview = {
  id: 'review-1',
  reviewer_id: 'user-1',
  reviewee_id: 'user-2',
  listing_id: 'listing-1',
  order_id: 'order-1',
  type: ReviewType.SELLER,
  rating: ReviewRating.FIVE_STARS,
  title: 'Great seller!',
  content: 'Excellent communication and fast shipping. Highly recommended!',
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
  reviewer: mockUser1,
  reviewee: mockUser2,
  listing: mockListing,
  order: mockOrder,
  responses: [],
  isPublished: true,
  isExpired: false,
  isActive: true,
  helpfulScore: 0.83,
  isHighQuality: true,
  isFlagged: false,
  canBeEdited: true,
  canBeDeleted: false
};

const mockReviewResponse = {
  id: 'response-1',
  review_id: 'review-1',
  responder_id: 'user-2',
  type: ResponseType.SELLER_RESPONSE,
  content: 'Thank you for the kind words!',
  media_urls: [],
  is_public: true,
  is_pinned: false,
  helpful_count: 0,
  metadata: {},
  created_at: new Date(),
  updated_at: new Date(),
  responder: mockUser2,
  isRecent: true,
  canBeEdited: true
};

const mockReviewHelpful = {
  id: 'helpful-1',
  user_id: 'user-3',
  review_id: 'review-1',
  is_helpful: true,
  metadata: {},
  created_at: new Date()
};

describe('ReviewsService', () => {
  let service: ReviewsService;
  let reviewRepository: Repository<Review>;
  let reviewResponseRepository: Repository<ReviewResponse>;
  let reviewHelpfulRepository: Repository<ReviewHelpful>;
  let userRepository: Repository<User>;
  let listingRepository: Repository<Listing>;
  let orderRepository: Repository<Order>;
  let configService: ConfigService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ReviewsService,
        {
          provide: getRepositoryToken(Review),
          useValue: {
            create: jest.fn().mockImplementation(dto => dto),
            save: jest.fn().mockImplementation(entity => Promise.resolve(entity)),
            findOne: jest.fn(),
            find: jest.fn(),
            update: jest.fn(),
            delete: jest.fn(),
            count: jest.fn(),
            createQueryBuilder: jest.fn(() => ({
              leftJoinAndSelect: jest.fn().mockReturnThis(),
              andWhere: jest.fn().mockReturnThis(),
              where: jest.fn().mockReturnThis(),
              orderBy: jest.fn().mockReturnThis(),
              limit: jest.fn().mockReturnThis(),
              offset: jest.fn().mockReturnThis(),
              getMany: jest.fn().mockResolvedValue([]),
              getOne: jest.fn().mockResolvedValue(null),
            })),
          },
        },
        {
          provide: getRepositoryToken(ReviewResponse),
          useValue: {
            create: jest.fn().mockImplementation(dto => dto),
            save: jest.fn().mockImplementation(entity => Promise.resolve(entity)),
            findOne: jest.fn(),
            find: jest.fn(),
            update: jest.fn(),
            delete: jest.fn(),
            count: jest.fn(),
          },
        },
        {
          provide: getRepositoryToken(ReviewHelpful),
          useValue: {
            create: jest.fn().mockImplementation(dto => dto),
            save: jest.fn().mockImplementation(entity => Promise.resolve(entity)),
            findOne: jest.fn(),
            find: jest.fn(),
            update: jest.fn(),
            delete: jest.fn(),
            count: jest.fn(),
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
          provide: getRepositoryToken(Order),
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
                'AUTO_APPROVE_VERIFIED_PURCHASES': true,
                'MIN_REVIEW_LENGTH': 10,
                'MAX_REVIEW_LENGTH': 2000,
                'ENABLE_REVIEW_MODERATION': true
              };
              return config[key];
            })
          }
        }
      ],
    }).compile();

    service = module.get<ReviewsService>(ReviewsService);
    reviewRepository = module.get<Repository<Review>>(getRepositoryToken(Review));
    reviewResponseRepository = module.get<Repository<ReviewResponse>>(getRepositoryToken(ReviewResponse));
    reviewHelpfulRepository = module.get<Repository<ReviewHelpful>>(getRepositoryToken(ReviewHelpful));
    userRepository = module.get<Repository<User>>(getRepositoryToken(User));
    listingRepository = module.get<Repository<Listing>>(getRepositoryToken(Listing));
    orderRepository = module.get<Repository<Order>>(getRepositoryToken(Order));
    configService = module.get<ConfigService>(ConfigService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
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

      jest.spyOn(userRepository, 'findOne').mockResolvedValueOnce(mockUser1 as any);
      jest.spyOn(userRepository, 'findOne').mockResolvedValueOnce(mockUser2 as any);
      jest.spyOn(listingRepository, 'findOne').mockResolvedValue(mockListing as any);
      jest.spyOn(orderRepository, 'findOne').mockResolvedValue(mockOrder as any);
      jest.spyOn(reviewRepository, 'findOne').mockResolvedValue(null);
      jest.spyOn(reviewRepository, 'create').mockReturnValue(mockReview as any);
      jest.spyOn(reviewRepository, 'save').mockResolvedValue(mockReview as any);

      const result = await service.createReview(createReviewDto, 'user-1');

      expect(result).toBeDefined();
      expect(result.reviewer_id).toBe('user-1');
      expect(result.reviewee_id).toBe('user-2');
      expect(result.type).toBe(ReviewType.SELLER);
      expect(result.rating).toBe(ReviewRating.FIVE_STARS);
      expect(reviewRepository.create).toHaveBeenCalledWith(expect.objectContaining({
        ...createReviewDto,
        reviewer_id: 'user-1',
        status: ReviewStatus.PENDING,
        is_verified_purchase: true,
      }));
      expect(reviewRepository.save).toHaveBeenCalled();
    });

    it('should throw NotFoundException if reviewer not found', async () => {
      const createReviewDto: CreateReviewDto = {
        reviewee_id: 'user-2',
        type: ReviewType.SELLER,
        rating: ReviewRating.FIVE_STARS,
        content: 'Great seller!'
      };

      jest.spyOn(userRepository, 'findOne').mockResolvedValue(null);

      await expect(service.createReview(createReviewDto, 'user-1'))
        .rejects.toThrow('Reviewer not found');
    });

    it('should throw BadRequestException if trying to review yourself', async () => {
      const createReviewDto: CreateReviewDto = {
        reviewee_id: 'user-1',
        type: ReviewType.SELLER,
        rating: ReviewRating.FIVE_STARS,
        content: 'Great seller!'
      };

      jest.spyOn(userRepository, 'findOne').mockResolvedValue(mockUser1 as any);

      await expect(service.createReview(createReviewDto, 'user-1'))
        .rejects.toThrow('Cannot review yourself');
    });

    it('should throw BadRequestException if duplicate review exists', async () => {
      const createReviewDto: CreateReviewDto = {
        reviewee_id: 'user-2',
        type: ReviewType.SELLER,
        rating: ReviewRating.FIVE_STARS,
        content: 'Great seller!'
      };

      jest.spyOn(userRepository, 'findOne').mockResolvedValue(mockUser1 as any);
      jest.spyOn(userRepository, 'findOne').mockResolvedValue(mockUser2 as any);
      jest.spyOn(reviewRepository, 'findOne').mockResolvedValue(mockReview as any);

      await expect(service.createReview(createReviewDto, 'user-1'))
        .rejects.toThrow('Review already exists for this user/listing/order');
    });
  });

  describe('getReviewById', () => {
    it('should return review if found and user can view it', async () => {
      jest.spyOn(reviewRepository, 'findOne').mockResolvedValue(mockReview as any);

      const result = await service.getReviewById('review-1', 'user-1');

      expect(result).toBeDefined();
      expect(result.id).toBe('review-1');
      expect(reviewRepository.findOne).toHaveBeenCalledWith({
        where: { id: 'review-1' },
        relations: ['reviewer', 'reviewee', 'listing', 'responses', 'responses.responder']
      });
    });

    it('should throw NotFoundException if review not found', async () => {
      jest.spyOn(reviewRepository, 'findOne').mockResolvedValue(null);

      await expect(service.getReviewById('non-existent', 'user-1'))
        .rejects.toThrow('Review not found');
    });
  });

  describe('getReviews', () => {
    it('should return filtered reviews', async () => {
      const searchDto: ReviewSearchDto = {
        reviewee_id: 'user-2',
        type: ReviewType.SELLER,
        rating: ReviewRating.FIVE_STARS,
        limit: 10,
        offset: 0
      };

      const mockQueryBuilder = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        offset: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue([mockReview])
      };

      jest.spyOn(reviewRepository, 'createQueryBuilder').mockReturnValue(mockQueryBuilder as any);

      const result = await service.getReviews(searchDto, 'user-1');

      expect(result).toBeDefined();
      expect(result).toHaveLength(1);
      expect(mockQueryBuilder.andWhere).toHaveBeenCalled();
    });
  });

  describe('updateReview', () => {
    it('should update review if user is reviewer and review can be edited', async () => {
      const updateReviewDto: UpdateReviewDto = {
        content: 'Updated review content',
        rating: ReviewRating.FOUR_STARS
      };

      jest.spyOn(reviewRepository, 'findOne').mockResolvedValue(mockReview as any);
      jest.spyOn(reviewRepository, 'save').mockResolvedValue({ ...mockReview, ...updateReviewDto } as any);

      const result = await service.updateReview('review-1', updateReviewDto, 'user-1');

      expect(result).toBeDefined();
      expect(reviewRepository.findOne).toHaveBeenCalledWith({
        where: { id: 'review-1' },
        relations: ['reviewer', 'reviewee', 'listing', 'responses', 'responses.responder']
      });
      expect(reviewRepository.save).toHaveBeenCalled();
    });

    it('should throw ForbiddenException if user is not reviewer', async () => {
      const updateReviewDto: UpdateReviewDto = {
        content: 'Updated review content'
      };

      jest.spyOn(reviewRepository, 'findOne').mockResolvedValue(mockReview as any);

      await expect(service.updateReview('review-1', updateReviewDto, 'user-2'))
        .rejects.toThrow('Not authorized to edit this review');
    });
  });

  describe('deleteReview', () => {
    it('should delete review if user is reviewer and review can be deleted', async () => {
      const deletableReview = { ...mockReview, canBeDeleted: true };
      jest.spyOn(reviewRepository, 'findOne').mockResolvedValue(deletableReview as any);
      jest.spyOn(reviewRepository, 'delete').mockResolvedValue({ affected: 1 } as any);

      await service.deleteReview('review-1', 'user-1');

      expect(reviewRepository.findOne).toHaveBeenCalledWith({ where: { id: 'review-1' } });
      expect(reviewRepository.delete).toHaveBeenCalledWith('review-1');
    });

    it('should throw ForbiddenException if user is not reviewer', async () => {
      jest.spyOn(reviewRepository, 'findOne').mockResolvedValue(mockReview as any);

      await expect(service.deleteReview('review-1', 'user-2'))
        .rejects.toThrow('Not authorized to delete this review');
    });
  });

  describe('createReviewResponse', () => {
    it('should create review response successfully', async () => {
      const createResponseDto: CreateReviewResponseDto = {
        content: 'Thank you for the review!',
        is_public: true
      };

      jest.spyOn(reviewRepository, 'findOne').mockResolvedValue(mockReview as any);
      jest.spyOn(reviewResponseRepository, 'create').mockReturnValue(mockReviewResponse as any);
      jest.spyOn(reviewResponseRepository, 'save').mockResolvedValue(mockReviewResponse as any);

      const result = await service.createReviewResponse('review-1', createResponseDto, 'user-2');

      expect(result).toBeDefined();
      expect(result.review_id).toBe('review-1');
      expect(result.responder_id).toBe('user-2');
      expect(result.content).toBe('Thank you for the kind words!');
      expect(reviewResponseRepository.create).toHaveBeenCalledWith(expect.objectContaining({
        ...createResponseDto,
        review_id: 'review-1',
        responder_id: 'user-2',
        type: ResponseType.SELLER_RESPONSE,
      }));
      expect(reviewResponseRepository.save).toHaveBeenCalled();
    });

    it('should throw ForbiddenException if user cannot respond to review', async () => {
      const createResponseDto: CreateReviewResponseDto = {
        content: 'Thank you for the review!'
      };

      jest.spyOn(reviewRepository, 'findOne').mockResolvedValue(mockReview as any);

      await expect(service.createReviewResponse('review-1', createResponseDto, 'user-3'))
        .rejects.toThrow('Not authorized to respond to this review');
    });
  });

  describe('markReviewHelpful', () => {
    it('should mark review as helpful successfully', async () => {
      const createHelpfulDto: CreateReviewHelpfulDto = {
        is_helpful: true
      };

      jest.spyOn(reviewRepository, 'findOne').mockResolvedValue(mockReview as any);
      jest.spyOn(reviewHelpfulRepository, 'findOne').mockResolvedValue(null);
      jest.spyOn(reviewHelpfulRepository, 'create').mockReturnValue(mockReviewHelpful as any);
      jest.spyOn(reviewHelpfulRepository, 'save').mockResolvedValue(mockReviewHelpful as any);
      jest.spyOn(service as any, 'updateReviewHelpfulCounts').mockResolvedValue(undefined);

      const result = await service.markReviewHelpful('review-1', createHelpfulDto, 'user-3');

      expect(result).toBeDefined();
      expect(result.review_id).toBe('review-1');
      expect(result.user_id).toBe('user-3');
      expect(result.is_helpful).toBe(true);
      expect(reviewHelpfulRepository.create).toHaveBeenCalledWith(expect.objectContaining({
        ...createHelpfulDto,
        review_id: 'review-1',
        user_id: 'user-3',
      }));
      expect(reviewHelpfulRepository.save).toHaveBeenCalled();
      expect(service['updateReviewHelpfulCounts']).toHaveBeenCalledWith('review-1');
    });

    it('should throw BadRequestException if user tries to mark own review as helpful', async () => {
      const createHelpfulDto: CreateReviewHelpfulDto = {
        is_helpful: true
      };

      jest.spyOn(reviewRepository, 'findOne').mockResolvedValue(mockReview as any);

      await expect(service.markReviewHelpful('review-1', createHelpfulDto, 'user-1'))
        .rejects.toThrow('Cannot mark your own review as helpful');
    });
  });

  describe('moderateReview', () => {
    it('should moderate review successfully', async () => {
      const moderateDto: ModerateReviewDto = {
        status: ReviewStatus.APPROVED,
        reason: 'Review meets guidelines',
        notes: 'Auto-approved'
      };

      jest.spyOn(reviewRepository, 'findOne').mockResolvedValue(mockReview as any);
      jest.spyOn(userRepository, 'findOne').mockResolvedValue(mockUser1 as any);
      jest.spyOn(reviewRepository, 'save').mockResolvedValue({
        ...mockReview,
        status: ReviewStatus.APPROVED,
        published_at: new Date(),
        moderation_notes: {
          moderator_id: 'user-1',
          moderator_name: 'user1',
          action_taken: 'approved',
          reason: 'Review meets guidelines',
          notes: 'Auto-approved',
          moderated_at: new Date(),
        }
      } as any);

      const result = await service.moderateReview('review-1', moderateDto, 'user-1');

      expect(result).toBeDefined();
      expect(result.status).toBe(ReviewStatus.APPROVED);
      expect(result.moderation_notes.moderator_id).toBe('user-1');
      expect(reviewRepository.save).toHaveBeenCalled();
    });

    it('should throw NotFoundException if review not found', async () => {
      const moderateDto: ModerateReviewDto = {
        status: ReviewStatus.APPROVED
      };

      jest.spyOn(reviewRepository, 'findOne').mockResolvedValue(null);

      await expect(service.moderateReview('non-existent', moderateDto, 'user-1'))
        .rejects.toThrow('Review not found');
    });
  });

  describe('getReviewAnalytics', () => {
    it('should return review analytics', async () => {
      const mockQueryBuilder = {
        andWhere: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue([mockReview])
      };

      jest.spyOn(reviewRepository, 'createQueryBuilder').mockReturnValue(mockQueryBuilder as any);

      const result = await service.getReviewAnalytics();

      expect(result).toBeDefined();
      expect(result.total_reviews).toBe(1);
      expect(mockQueryBuilder.getMany).toHaveBeenCalled();
    });
  });

  describe('getReviewStats', () => {
    it('should return review stats', async () => {
      const mockQueryBuilder = {
        andWhere: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue([mockReview])
      };

      jest.spyOn(reviewRepository, 'createQueryBuilder').mockReturnValue(mockQueryBuilder as any);

      const result = await service.getReviewStats();

      expect(result).toBeDefined();
      expect(result.total_reviews).toBe(1);
      expect(result.average_rating).toBe(4);
    });
  });

  describe('helper methods', () => {
    it('should determine if review should be auto-approved', () => {
      const review = { ...mockReview, is_verified_purchase: true, content: 'Great product! This is an excellent item with high quality and fast shipping. Highly recommended!' };
      const shouldApprove = service['shouldAutoApprove'](review as any);
      expect(shouldApprove).toBe(true);
    });

    it('should detect inappropriate content', () => {
      const inappropriateReview = { ...mockReview, content: 'This is spam and fake' };
      const containsInappropriate = service['containsInappropriateContent'](inappropriateReview.content);
      expect(containsInappropriate).toBe(true);
    });

    it('should determine if user can view review', () => {
      const review = { ...mockReview, status: ReviewStatus.APPROVED };
      const canView = service['canUserViewReview'](review as any, 'user-1');
      expect(canView).toBe(true);
    });

    it('should determine if user can respond to review', () => {
      const canRespond = service['canUserRespondToReview'](mockReview as any, 'user-2');
      expect(canRespond).toBe(true);
    });

    it('should get correct response type', () => {
      const responseType = service['getResponseType'](mockReview as any, 'user-2');
      expect(responseType).toBe(ResponseType.SELLER_RESPONSE);
    });
  });
});
