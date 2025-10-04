import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ListingsService } from './listings.service';
import { Listing, ListingStatus, ListingCondition, ListingType } from '../database/entities/listing.entity';
import { User } from '../database/entities/user.entity';
import { Profile } from '../database/entities/profile.entity';
import { CreateListingDto, UpdateListingDto } from './dto/listing.dto';
import { NotFoundException, BadRequestException } from '@nestjs/common';

describe('ListingsService', () => {
  let service: ListingsService;
  let listingRepository: Repository<Listing>;
  let userRepository: Repository<User>;
  let profileRepository: Repository<Profile>;

  const mockListingRepository = {
    create: jest.fn(),
    save: jest.fn(),
    findOne: jest.fn(),
    find: jest.fn(),
    remove: jest.fn(),
    createQueryBuilder: jest.fn(() => ({
      leftJoinAndSelect: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      addOrderBy: jest.fn().mockReturnThis(),
      limit: jest.fn().mockReturnThis(),
      offset: jest.fn().mockReturnThis(),
      getMany: jest.fn(),
      update: jest.fn().mockReturnThis(),
      set: jest.fn().mockReturnThis(),
      execute: jest.fn(),
    })),
  };

  const mockUserRepository = {
    findOne: jest.fn(),
  };

  const mockProfileRepository = {
    findOne: jest.fn(),
    increment: jest.fn(),
  };

  const mockUser: User = {
    id: 'user-uuid-123',
    email: 'test@example.com',
    mobile_number: '9876543210',
    password_hash: 'hashed_password',
    is_verified: false,
    is_active: true,
    metadata: {},
    created_at: new Date(),
    updated_at: new Date(),
  } as User;

  const mockProfile: Profile = {
    id: 'profile-uuid-456',
    username: 'test_user',
    user_id: 'user-uuid-123',
    rating: 4.5,
    is_verified_seller: true,
    location: { city: 'Mumbai', state: 'Maharashtra', country: 'India' },
    created_at: new Date(),
    updated_at: new Date(),
  } as Profile;

  const mockListing: Listing = {
    id: 'listing-uuid-789',
    title: 'Vintage Denim Jacket',
    description: 'Beautiful vintage denim jacket in excellent condition',
    price: 2500,
    status: ListingStatus.ACTIVE,
    condition: ListingCondition.EXCELLENT,
    listing_type: ListingType.SALE,
    categories: ['western-wear', 'jackets'],
    tags: ['vintage', 'denim', 'jacket'],
    brands: ['Levi\'s'],
    sizes: ['M'],
    colors: ['blue'],
    images: [{
      id: 'img-1',
      url: 'https://example.com/jacket1.jpg',
      alt_text: 'Vintage Denim Jacket',
      is_primary: true,
      order: 1,
      uploaded_at: new Date()
    }],
    seller_id: 'user-uuid-123',
    created_at: new Date(),
    updated_at: new Date(),
    engagement_metrics: {
      views_count: 0,
      likes_count: 0,
      shares_count: 0,
      saves_count: 0,
      inquiries_count: 0
    },
    pricing_details: {
      currency: 'INR',
      negotiable: false
    },
    shipping: {
      free_shipping: false,
      shipping_methods: ['Standard Delivery']
    },
    seller_info: {
      seller_id: 'user-uuid-123',
      seller_name: 'test_user',
      seller_rating: 4.5,
      seller_verified: true,
      seller_location: 'Mumbai'
    },
    seo_data: {
      meta_title: 'Vintage Denim Jacket',
      meta_description: 'Beautiful vintage denim jacket in excellent condition',
      keywords: ['vintage', 'denim', 'jacket']
    },
    is_featured: false,
    is_verified: false,
    is_premium: false,
  } as Listing;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ListingsService,
        {
          provide: getRepositoryToken(Listing),
          useValue: mockListingRepository,
        },
        {
          provide: getRepositoryToken(User),
          useValue: mockUserRepository,
        },
        {
          provide: getRepositoryToken(Profile),
          useValue: mockProfileRepository,
        },
      ],
    }).compile();

    service = module.get<ListingsService>(ListingsService);
    listingRepository = module.get<Repository<Listing>>(getRepositoryToken(Listing));
    userRepository = module.get<Repository<User>>(getRepositoryToken(User));
    profileRepository = module.get<Repository<Profile>>(getRepositoryToken(Profile));
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('createListing', () => {
    const createListingDto: CreateListingDto = {
      title: 'Vintage Denim Jacket',
      description: 'Beautiful vintage denim jacket in excellent condition',
      price: 2500,
      status: ListingStatus.ACTIVE,
      condition: ListingCondition.EXCELLENT,
      listing_type: ListingType.SALE,
      categories: ['western-wear', 'jackets'],
      images: [{
        id: 'img-1',
        url: 'https://example.com/jacket1.jpg',
        alt_text: 'Vintage Denim Jacket',
        is_primary: true,
        order: 1,
        uploaded_at: new Date()
      }]
    };

    it('should create a listing successfully', async () => {
      mockUserRepository.findOne.mockResolvedValue(mockUser);
      mockProfileRepository.findOne.mockResolvedValue(mockProfile);
      mockListingRepository.create.mockReturnValue(mockListing);
      mockListingRepository.save.mockResolvedValue(mockListing);
      mockProfileRepository.increment.mockResolvedValue(undefined);

      const result = await service.createListing(createListingDto, 'user-uuid-123');

      expect(result).toBeDefined();
      expect(result.title).toBe('Vintage Denim Jacket');
      expect(mockProfileRepository.increment).toHaveBeenCalledWith(
        { user_id: 'user-uuid-123' },
        'listings_count',
        1
      );
    });

    it('should throw NotFoundException when seller not found', async () => {
      mockUserRepository.findOne.mockResolvedValue(null);

      await expect(service.createListing(createListingDto, 'invalid-user-id'))
        .rejects.toThrow(NotFoundException);
    });

    it('should throw NotFoundException when seller profile not found', async () => {
      mockUserRepository.findOne.mockResolvedValue(mockUser);
      mockProfileRepository.findOne.mockResolvedValue(null);

      await expect(service.createListing(createListingDto, 'user-uuid-123'))
        .rejects.toThrow(NotFoundException);
    });
  });

  describe('getListingById', () => {
    it('should return a listing by id', async () => {
      mockListingRepository.findOne.mockResolvedValue(mockListing);
      mockListingRepository.createQueryBuilder.mockReturnValue({
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        addOrderBy: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        offset: jest.fn().mockReturnThis(),
        getMany: jest.fn(),
        update: jest.fn().mockReturnThis(),
        set: jest.fn().mockReturnThis(),
        execute: jest.fn().mockResolvedValue(undefined),
      });

      const result = await service.getListingById('listing-uuid-789');

      expect(result).toBeDefined();
      expect(result.id).toBe('listing-uuid-789');
    });

    it('should throw NotFoundException when listing not found', async () => {
      mockListingRepository.findOne.mockResolvedValue(null);

      await expect(service.getListingById('invalid-id'))
        .rejects.toThrow(NotFoundException);
    });
  });

  describe('getMyListings', () => {
    it('should return user listings', async () => {
      mockListingRepository.find.mockResolvedValue([mockListing]);

      const result = await service.getMyListings('user-uuid-123');

      expect(result).toHaveLength(1);
      expect(result[0].seller_id).toBe('user-uuid-123');
    });

    it('should return user listings with status filter', async () => {
      mockListingRepository.find.mockResolvedValue([mockListing]);

      const result = await service.getMyListings('user-uuid-123', ListingStatus.ACTIVE);

      expect(result).toHaveLength(1);
      expect(mockListingRepository.find).toHaveBeenCalledWith({
        where: { seller_id: 'user-uuid-123', status: ListingStatus.ACTIVE },
        order: { created_at: 'DESC' }
      });
    });
  });

  describe('updateListing', () => {
    const updateListingDto: UpdateListingDto = {
      title: 'Updated Vintage Denim Jacket',
      price: 3000
    };

    it('should update a listing successfully', async () => {
      const listingToUpdate = { ...mockListing };
      mockListingRepository.findOne.mockResolvedValue(listingToUpdate);
      mockListingRepository.save.mockResolvedValue(listingToUpdate);

      const result = await service.updateListing('listing-uuid-789', updateListingDto, 'user-uuid-123');

      expect(result.title).toBe('Updated Vintage Denim Jacket');
      expect(result.price).toBe(3000);
    });

    it('should throw NotFoundException when listing not found', async () => {
      mockListingRepository.findOne.mockResolvedValue(null);

      await expect(service.updateListing('invalid-id', updateListingDto, 'user-uuid-123'))
        .rejects.toThrow(NotFoundException);
    });

    it('should throw BadRequestException when updating sold listing', async () => {
      const soldListing = { ...mockListing, status: ListingStatus.SOLD };
      mockListingRepository.findOne.mockResolvedValue(soldListing);

      await expect(service.updateListing('listing-uuid-789', updateListingDto, 'user-uuid-123'))
        .rejects.toThrow(BadRequestException);
    });
  });

  describe('deleteListing', () => {
    it('should delete a listing successfully', async () => {
      mockListingRepository.findOne.mockResolvedValue(mockListing);
      mockListingRepository.remove.mockResolvedValue(undefined);
      mockProfileRepository.increment.mockResolvedValue(undefined);

      await service.deleteListing('listing-uuid-789', 'user-uuid-123');

      expect(mockListingRepository.remove).toHaveBeenCalledWith(mockListing);
      expect(mockProfileRepository.increment).toHaveBeenCalledWith(
        { user_id: 'user-uuid-123' },
        'listings_count',
        -1
      );
    });

    it('should throw NotFoundException when listing not found', async () => {
      mockListingRepository.findOne.mockResolvedValue(null);

      await expect(service.deleteListing('invalid-id', 'user-uuid-123'))
        .rejects.toThrow(NotFoundException);
    });

    it('should throw BadRequestException when deleting sold listing', async () => {
      const soldListing = { ...mockListing, status: ListingStatus.SOLD };
      mockListingRepository.findOne.mockResolvedValue(soldListing);

      await expect(service.deleteListing('listing-uuid-789', 'user-uuid-123'))
        .rejects.toThrow(BadRequestException);
    });
  });

  describe('markAsSold', () => {
    it('should mark listing as sold successfully', async () => {
      mockListingRepository.findOne.mockResolvedValue(mockListing);
      mockListingRepository.save.mockResolvedValue({ ...mockListing, status: ListingStatus.SOLD });
      mockProfileRepository.increment.mockResolvedValue(undefined);

      const result = await service.markAsSold('listing-uuid-789', 'user-uuid-123');

      expect(result.status).toBe(ListingStatus.SOLD);
      expect(mockProfileRepository.increment).toHaveBeenCalledWith(
        { user_id: 'user-uuid-123' },
        'sold_items_count',
        1
      );
    });

    it('should throw BadRequestException when listing is already sold', async () => {
      const soldListing = { ...mockListing, status: ListingStatus.SOLD };
      mockListingRepository.findOne.mockResolvedValue(soldListing);

      await expect(service.markAsSold('listing-uuid-789', 'user-uuid-123'))
        .rejects.toThrow(BadRequestException);
    });
  });

  describe('likeListing', () => {
    it('should increment likes count', async () => {
      mockListingRepository.findOne.mockResolvedValue(mockListing);
      const mockQueryBuilder = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        addOrderBy: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        offset: jest.fn().mockReturnThis(),
        getMany: jest.fn(),
        update: jest.fn().mockReturnThis(),
        set: jest.fn().mockReturnThis(),
        execute: jest.fn().mockResolvedValue(undefined),
      };
      mockListingRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder);

      await service.likeListing('listing-uuid-789', 'user-uuid-123');

      expect(mockQueryBuilder.execute).toHaveBeenCalled();
    });
  });

  describe('getListingAnalytics', () => {
    it('should return listing analytics', async () => {
      const listings = [
        { ...mockListing, status: ListingStatus.ACTIVE },
        { ...mockListing, id: 'listing-2', status: ListingStatus.SOLD, price: 3000 }
      ];
      mockListingRepository.find.mockResolvedValue(listings);

      const result = await service.getListingAnalytics('user-uuid-123');

      expect(result.total_listings).toBe(2);
      expect(result.active_listings).toBe(1);
      expect(result.sold_listings).toBe(1);
      expect(result.total_revenue).toBe(3000);
    });
  });

  describe('searchListings', () => {
    it('should search listings with filters', async () => {
      const mockQueryBuilder = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        addOrderBy: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        offset: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue([mockListing]),
        update: jest.fn().mockReturnThis(),
        set: jest.fn().mockReturnThis(),
        execute: jest.fn().mockResolvedValue(undefined),
      };
      mockListingRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder);

      const result = await service.searchListings({
        q: 'vintage',
        categories: ['western-wear'],
        limit: 10
      });

      expect(result).toHaveLength(1);
      expect(mockQueryBuilder.getMany).toHaveBeenCalled();
    });
  });

  describe('getFeaturedListings', () => {
    it('should return featured listings', async () => {
      mockListingRepository.find.mockResolvedValue([mockListing]);

      const result = await service.getFeaturedListings(5);

      expect(result).toHaveLength(1);
      expect(mockListingRepository.find).toHaveBeenCalledWith({
        where: { is_featured: true, status: ListingStatus.ACTIVE },
        relations: ['seller'],
        order: { created_at: 'DESC' },
        take: 5
      });
    });
  });

  describe('getTrendingListings', () => {
    it('should return trending listings', async () => {
      const mockQueryBuilder = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        addOrderBy: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        offset: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue([mockListing]),
        update: jest.fn().mockReturnThis(),
        set: jest.fn().mockReturnThis(),
        execute: jest.fn().mockResolvedValue(undefined),
      };
      mockListingRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder);

      const result = await service.getTrendingListings(5);

      expect(result).toHaveLength(1);
      expect(mockQueryBuilder.getMany).toHaveBeenCalled();
    });
  });
});
