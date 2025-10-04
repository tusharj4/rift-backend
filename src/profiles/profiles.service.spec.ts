import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ProfilesService } from './profiles.service';
import { Profile } from '../database/entities/profile.entity';
import { User } from '../database/entities/user.entity';
import { CreateProfileDto, UpdateProfileDto } from './dto/profile.dto';
import { ConflictException, NotFoundException, BadRequestException } from '@nestjs/common';

describe('ProfilesService', () => {
  let service: ProfilesService;
  let profileRepository: Repository<Profile>;
  let userRepository: Repository<User>;

  const mockProfileRepository = {
    findOne: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    remove: jest.fn(),
    createQueryBuilder: jest.fn(),
  };

  const mockUserRepository = {
    findOne: jest.fn(),
  };

  const mockQueryBuilder = {
    leftJoinAndSelect: jest.fn().mockReturnThis(),
    where: jest.fn().mockReturnThis(),
    andWhere: jest.fn().mockReturnThis(),
    orderBy: jest.fn().mockReturnThis(),
    addOrderBy: jest.fn().mockReturnThis(),
    limit: jest.fn().mockReturnThis(),
    getMany: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProfilesService,
        {
          provide: getRepositoryToken(Profile),
          useValue: mockProfileRepository,
        },
        {
          provide: getRepositoryToken(User),
          useValue: mockUserRepository,
        },
      ],
    }).compile();

    service = module.get<ProfilesService>(ProfilesService);
    profileRepository = module.get<Repository<Profile>>(getRepositoryToken(Profile));
    userRepository = module.get<Repository<User>>(getRepositoryToken(User));

    // Reset mocks
    jest.clearAllMocks();
    mockProfileRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder);
  });

  describe('createProfile', () => {
    const createProfileDto: CreateProfileDto = {
      username: 'testuser',
      bio: 'Test bio',
    };

    const mockUser = {
      id: 'user-123',
      email: 'test@example.com',
      mobile_number: '9876543210',
      is_verified: false,
    };

    const mockProfile = {
      id: 'profile-123',
      username: 'testuser',
      bio: 'Test bio',
      user_id: 'user-123',
      followers_count: 0,
      following_count: 0,
      listings_count: 0,
      sold_items_count: 0,
      rating: 0,
      is_verified_seller: false,
      is_featured_seller: false,
      created_at: new Date(),
      updated_at: new Date(),
    };

    it('should create a profile successfully', async () => {
      mockProfileRepository.findOne
        .mockResolvedValueOnce(null) // No existing profile
        .mockResolvedValueOnce(null); // Username not taken
      mockUserRepository.findOne.mockResolvedValue(mockUser);
      mockProfileRepository.create.mockReturnValue(mockProfile);
      mockProfileRepository.save.mockResolvedValue(mockProfile);

      const result = await service.createProfile('user-123', createProfileDto);

      expect(result.username).toBe('testuser');
      expect(result.bio).toBe('Test bio');
      expect(mockProfileRepository.create).toHaveBeenCalled();
      expect(mockProfileRepository.save).toHaveBeenCalled();
    });

    it('should throw ConflictException if user already has a profile', async () => {
      mockProfileRepository.findOne.mockResolvedValue(mockProfile);

      await expect(service.createProfile('user-123', createProfileDto))
        .rejects.toThrow(ConflictException);
    });

    it('should throw ConflictException if username is already taken', async () => {
      mockProfileRepository.findOne
        .mockResolvedValueOnce(null) // No existing profile
        .mockResolvedValueOnce(mockProfile); // Username taken

      await expect(service.createProfile('user-123', createProfileDto))
        .rejects.toThrow(ConflictException);
    });

    it('should throw NotFoundException if user not found', async () => {
      mockProfileRepository.findOne.mockResolvedValue(null);
      mockUserRepository.findOne.mockResolvedValue(null);

      await expect(service.createProfile('user-123', createProfileDto))
        .rejects.toThrow(NotFoundException);
    });
  });

  describe('getProfileByUsername', () => {
    it('should return profile by username', async () => {
      const mockProfile = {
        id: 'profile-123',
        username: 'testuser',
        user: { id: 'user-123', email: 'test@example.com' },
      };

      mockProfileRepository.findOne.mockResolvedValue(mockProfile);

      const result = await service.getProfileByUsername('testuser');

      expect(result.username).toBe('testuser');
    });

    it('should throw NotFoundException if profile not found', async () => {
      mockProfileRepository.findOne.mockResolvedValue(null);

      await expect(service.getProfileByUsername('nonexistent'))
        .rejects.toThrow(NotFoundException);
    });
  });

  describe('updateProfile', () => {
    const updateProfileDto: UpdateProfileDto = {
      bio: 'Updated bio',
    };

    it('should update profile successfully', async () => {
      const existingProfile = {
        id: 'profile-123',
        username: 'testuser',
        bio: 'Old bio',
        user: { id: 'user-123', email: 'test@example.com' },
      };

      mockProfileRepository.findOne.mockResolvedValue(existingProfile);
      mockProfileRepository.save.mockResolvedValue({
        ...existingProfile,
        bio: 'Updated bio',
      });

      const result = await service.updateProfile('user-123', updateProfileDto);

      expect(result.bio).toBe('Updated bio');
    });

    it('should throw NotFoundException if profile not found', async () => {
      mockProfileRepository.findOne.mockResolvedValue(null);

      await expect(service.updateProfile('user-123', updateProfileDto))
        .rejects.toThrow(NotFoundException);
    });
  });

  describe('followUser', () => {
    it('should follow user successfully', async () => {
      const followerProfile = {
        id: 'profile-1',
        user_id: 'user-1',
        following_count: 0,
      };
      const followingProfile = {
        id: 'profile-2',
        user_id: 'user-2',
        followers_count: 0,
      };

      mockProfileRepository.findOne
        .mockResolvedValueOnce(followerProfile)
        .mockResolvedValueOnce(followingProfile);
      mockProfileRepository.save.mockResolvedValue({});

      await service.followUser('user-1', 'user-2');

      expect(mockProfileRepository.save).toHaveBeenCalledTimes(2);
    });

    it('should throw BadRequestException if trying to follow yourself', async () => {
      await expect(service.followUser('user-1', 'user-1'))
        .rejects.toThrow(BadRequestException);
    });
  });

  describe('searchProfiles', () => {
    it('should return search results', async () => {
      const mockProfiles = [
        {
          id: 'profile-1',
          username: 'user1',
          user: { id: 'user-1', email: 'user1@example.com' },
        },
      ];

      mockQueryBuilder.getMany.mockResolvedValue(mockProfiles);

      const result = await service.searchProfiles('user', 10);

      expect(result).toHaveLength(1);
      expect(result[0].username).toBe('user1');
    });
  });

  describe('getTopSellers', () => {
    it('should return top sellers', async () => {
      const mockProfiles = [
        {
          id: 'profile-1',
          username: 'seller1',
          sold_items_count: 100,
          user: { id: 'user-1', email: 'seller1@example.com' },
        },
      ];

      mockQueryBuilder.getMany.mockResolvedValue(mockProfiles);

      const result = await service.getTopSellers(10);

      expect(result).toHaveLength(1);
      expect(result[0].username).toBe('seller1');
    });
  });
});
