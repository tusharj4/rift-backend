import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { UploadsService } from './uploads.service';
import { Image, ImageType, ImageStatus } from '../database/entities/image.entity';
import { User } from '../database/entities/user.entity';
import { UploadImageDto } from './dto/upload.dto';
import { NotFoundException, BadRequestException } from '@nestjs/common';

// Mock AWS SDK
jest.mock('@aws-sdk/client-s3', () => ({
  S3Client: jest.fn(() => ({
    send: jest.fn()
  })),
  PutObjectCommand: jest.fn(),
  DeleteObjectCommand: jest.fn(),
  GetObjectCommand: jest.fn()
}));

jest.mock('@aws-sdk/s3-request-presigner', () => ({
  getSignedUrl: jest.fn().mockResolvedValue('https://presigned-url.com')
}));

// Mock Sharp
jest.mock('sharp', () => {
  const mockSharp = jest.fn(() => ({
    metadata: jest.fn().mockResolvedValue({
      width: 1920,
      height: 1080,
      format: 'jpeg',
      size: 1024000
    }),
    resize: jest.fn().mockReturnThis(),
    jpeg: jest.fn().mockReturnThis(),
    toBuffer: jest.fn().mockResolvedValue(Buffer.from('mock-image-data'))
  }));
  return mockSharp;
});

// Mock uuid
jest.mock('uuid', () => ({
  v4: jest.fn(() => 'mock-uuid-123')
}));

// Mock mime-types
jest.mock('mime-types', () => ({
  lookup: jest.fn(() => 'image/jpeg')
}));

describe('UploadsService', () => {
  let service: UploadsService;
  let imageRepository: Repository<Image>;
  let userRepository: Repository<User>;
  let configService: ConfigService;

  const mockImageRepository = {
    create: jest.fn(),
    save: jest.fn(),
    findOne: jest.fn(),
    find: jest.fn(),
    update: jest.fn(),
    increment: jest.fn(),
    remove: jest.fn(),
    createQueryBuilder: jest.fn(() => ({
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      limit: jest.fn().mockReturnThis(),
      offset: jest.fn().mockReturnThis(),
      getMany: jest.fn(),
    })),
  };

  const mockUserRepository = {
    findOne: jest.fn(),
  };

  const mockConfigService = {
    get: jest.fn((key: string, defaultValue?: any) => {
      const config = {
        AWS_REGION: 'ap-south-1',
        AWS_S3_BUCKET: 'rift-images',
        AWS_S3_BUCKET_REGION: 'ap-south-1',
        MAX_FILE_SIZE: '10485760',
        ALLOWED_IMAGE_TYPES: 'jpg,jpeg,png,webp,gif',
        THUMBNAIL_SIZES: '200x200,400x400,800x800',
        IMAGE_QUALITY: '85',
        ENABLE_WEBP: 'true',
        FREE_USER_QUOTA: '104857600',
        PREMIUM_USER_QUOTA: '1073741824',
        MAX_IMAGES_PER_LISTING: '10'
      };
      return config[key] || defaultValue;
    })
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

  const mockImage: Image = {
    id: 'image-uuid-456',
    filename: 'test-image.jpg',
    original_filename: 'original-image.jpg',
    s3_key: 'uploads/user-uuid-123/listing/test-image.jpg',
    s3_bucket: 'rift-images',
    s3_region: 'ap-south-1',
    url: 'https://rift-images.s3.ap-south-1.amazonaws.com/uploads/user-uuid-123/listing/test-image.jpg',
    image_type: ImageType.LISTING,
    status: ImageStatus.UPLOADING,
    mime_type: 'image/jpeg',
    file_size: 1024000,
    width: 1920,
    height: 1080,
    format: 'jpeg',
    quality: 85,
    alt_text: { en: 'Test image' },
    tags: ['test', 'image'],
    is_public: false,
    is_featured: false,
    is_primary: true,
    order_index: 0,
    view_count: 0,
    download_count: 0,
    usage_tracking: {
      listing_id: 'listing-uuid-789',
      user_id: 'user-uuid-123',
      usage_count: 1
    },
    security_metadata: {
      virus_scan_status: 'clean',
      content_moderation_status: 'approved',
      is_safe_for_work: true
    },
    uploaded_by: 'user-uuid-123',
    created_at: new Date(),
    updated_at: new Date(),
  } as Image;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UploadsService,
        {
          provide: getRepositoryToken(Image),
          useValue: mockImageRepository,
        },
        {
          provide: getRepositoryToken(User),
          useValue: mockUserRepository,
        },
        {
          provide: ConfigService,
          useValue: mockConfigService,
        },
      ],
    }).compile();

    service = module.get<UploadsService>(UploadsService);
    imageRepository = module.get<Repository<Image>>(getRepositoryToken(Image));
    userRepository = module.get<Repository<User>>(getRepositoryToken(User));
    configService = module.get<ConfigService>(ConfigService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('generatePresignedUrl', () => {
    const uploadDto: UploadImageDto = {
      image_type: ImageType.LISTING,
      metadata: {
        alt_text: 'Test image',
        tags: ['test', 'image'],
        is_public: false,
        is_primary: true,
        order_index: 0
      }
    };

    it('should generate presigned URL successfully', async () => {
      mockUserRepository.findOne.mockResolvedValue(mockUser);
      mockImageRepository.find.mockResolvedValue([]); // Empty array for quota check
      mockImageRepository.create.mockReturnValue(mockImage);
      mockImageRepository.save.mockResolvedValue(mockImage);

      const result = await service.generatePresignedUrl(
        uploadDto,
        'user-uuid-123',
        'test-image.jpg',
        'image/jpeg'
      );

      expect(result).toBeDefined();
      expect(result.upload_url).toBe('https://presigned-url.com');
      expect(result.image_id).toBe('image-uuid-456');
      expect(mockImageRepository.create).toHaveBeenCalled();
      expect(mockImageRepository.save).toHaveBeenCalled();
    });

    it('should throw NotFoundException when user not found', async () => {
      mockUserRepository.findOne.mockResolvedValue(null);

      await expect(service.generatePresignedUrl(
        uploadDto,
        'invalid-user-id',
        'test-image.jpg',
        'image/jpeg'
      )).rejects.toThrow(NotFoundException);
    });

    it('should throw BadRequestException when storage quota exceeded', async () => {
      mockUserRepository.findOne.mockResolvedValue(mockUser);
      mockImageRepository.find.mockResolvedValue([
        { ...mockImage, file_size: 104857600 } // Exactly 100MB (quota limit)
      ]);

      await expect(service.generatePresignedUrl(
        uploadDto,
        'user-uuid-123',
        'test-image.jpg',
        'image/jpeg'
      )).rejects.toThrow(BadRequestException);
    });
  });

  describe('confirmUpload', () => {
    it('should confirm upload successfully', async () => {
      const uploadingImage = { ...mockImage, status: ImageStatus.UPLOADING };
      mockImageRepository.findOne.mockResolvedValue(uploadingImage);
      mockImageRepository.save.mockResolvedValue(uploadingImage);

      const result = await service.confirmUpload('image-uuid-456', 'user-uuid-123');

      expect(result).toBeDefined();
      expect(result.id).toBe('image-uuid-456');
      expect(mockImageRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({ status: ImageStatus.PROCESSING })
      );
    });

    it('should throw NotFoundException when image not found', async () => {
      mockImageRepository.findOne.mockResolvedValue(null);

      await expect(service.confirmUpload('invalid-id', 'user-uuid-123'))
        .rejects.toThrow(NotFoundException);
    });

    it('should throw BadRequestException when image is not in uploading status', async () => {
      const imageInWrongStatus = { ...mockImage, status: ImageStatus.READY };
      mockImageRepository.findOne.mockResolvedValue(imageInWrongStatus);

      await expect(service.confirmUpload('image-uuid-456', 'user-uuid-123'))
        .rejects.toThrow(BadRequestException);
    });
  });

  describe('getMyImages', () => {
    it('should return user images', async () => {
      mockImageRepository.createQueryBuilder.mockReturnValue({
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        offset: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue([mockImage]),
      });

      const result = await service.getMyImages('user-uuid-123', {});

      expect(result).toHaveLength(1);
      expect(result[0].id).toBe('image-uuid-456');
    });

    it('should filter images by type', async () => {
      const mockQueryBuilder = {
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        offset: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue([mockImage]),
      };
      mockImageRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder);

      await service.getMyImages('user-uuid-123', { image_type: ImageType.LISTING });

      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        'image.image_type = :imageType',
        { imageType: ImageType.LISTING }
      );
    });
  });

  describe('getImageById', () => {
    it('should return image by id', async () => {
      mockImageRepository.findOne.mockResolvedValue(mockImage);
      mockImageRepository.increment.mockResolvedValue(undefined);
      mockImageRepository.update.mockResolvedValue(undefined);

      const result = await service.getImageById('image-uuid-456', 'user-uuid-123');

      expect(result).toBeDefined();
      expect(result.id).toBe('image-uuid-456');
      expect(mockImageRepository.increment).toHaveBeenCalledWith(
        { id: 'image-uuid-456' },
        'view_count',
        1
      );
    });

    it('should throw NotFoundException when image not found', async () => {
      mockImageRepository.findOne.mockResolvedValue(null);

      await expect(service.getImageById('invalid-id', 'user-uuid-123'))
        .rejects.toThrow(NotFoundException);
    });
  });

  describe('updateImageMetadata', () => {
    it('should update image metadata successfully', async () => {
      mockImageRepository.findOne.mockResolvedValue(mockImage);
      mockImageRepository.update.mockResolvedValue(undefined);
      mockImageRepository.findOne.mockResolvedValueOnce(mockImage).mockResolvedValueOnce(mockImage);

      const metadata = { alt_text: { en: 'Updated alt text' } };
      const result = await service.updateImageMetadata('image-uuid-456', 'user-uuid-123', metadata);

      expect(result).toBeDefined();
      expect(mockImageRepository.update).toHaveBeenCalledWith(
        'image-uuid-456',
        expect.objectContaining(metadata)
      );
    });

    it('should throw NotFoundException when image not found', async () => {
      mockImageRepository.findOne.mockResolvedValue(null);

      await expect(service.updateImageMetadata('invalid-id', 'user-uuid-123', {}))
        .rejects.toThrow(NotFoundException);
    });
  });

  describe('deleteImage', () => {
    it('should delete image successfully', async () => {
      mockImageRepository.findOne.mockResolvedValue(mockImage);
      mockImageRepository.remove.mockResolvedValue(undefined);

      await service.deleteImage('image-uuid-456', 'user-uuid-123');

      expect(mockImageRepository.remove).toHaveBeenCalledWith(mockImage);
    });

    it('should throw NotFoundException when image not found', async () => {
      mockImageRepository.findOne.mockResolvedValue(null);

      await expect(service.deleteImage('invalid-id', 'user-uuid-123'))
        .rejects.toThrow(NotFoundException);
    });
  });

  describe('getImageAnalytics', () => {
    it('should return image analytics', async () => {
      const images = [
        { ...mockImage, file_size: 1024000, view_count: 10 },
        { ...mockImage, id: 'image-2', file_size: 2048000, view_count: 5 }
      ];
      mockImageRepository.find.mockResolvedValue(images);

      const result = await service.getImageAnalytics('user-uuid-123');

      expect(result.total_images).toBe(2);
      expect(result.total_size).toBe(3072000);
      expect(result.total_size_formatted).toBe('2.93 MB');
      expect(result.images_by_type[ImageType.LISTING]).toBe(2);
    });
  });

  describe('processImage', () => {
    it('should process image successfully', async () => {
      mockImageRepository.findOne.mockResolvedValue(mockImage);
      mockImageRepository.update.mockResolvedValue(undefined);

      // Mock S3 client
      const mockS3Client = {
        send: jest.fn().mockResolvedValue({
          Body: {
            transformToByteArray: jest.fn().mockResolvedValue(new Uint8Array([1, 2, 3]))
          }
        })
      };

      // Mock the S3 client in the service
      (service as any).s3Client = mockS3Client;

      await service.processImage('image-uuid-456');

      expect(mockImageRepository.update).toHaveBeenCalledWith(
        'image-uuid-456',
        expect.objectContaining({
          width: 1920,
          height: 1080,
          format: 'jpeg',
          file_size: 1024000
        })
      );
    });

    it('should throw NotFoundException when image not found', async () => {
      mockImageRepository.findOne.mockResolvedValue(null);

      await expect(service.processImage('invalid-id'))
        .rejects.toThrow(NotFoundException);
    });
  });
});
