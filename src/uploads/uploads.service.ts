import { Injectable, NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { S3Client, PutObjectCommand, DeleteObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import * as sharp from 'sharp';
import * as uuid from 'uuid';
import * as mime from 'mime-types';
import { Image, ImageType, ImageStatus } from '../database/entities/image.entity';
import { User } from '../database/entities/user.entity';
import { 
  UploadImageDto, 
  UploadMultipleImagesDto, 
  ImageResponseDto, 
  ImageSearchDto, 
  ImageAnalyticsDto,
  PresignedUrlDto,
  ImageProcessingOptionsDto
} from './dto/upload.dto';
import { getS3Config, getS3BucketConfig } from '../config/s3.config';

@Injectable()
export class UploadsService {
  private s3Client: S3Client;
  private bucketConfig: any;

  constructor(
    @InjectRepository(Image)
    private readonly imageRepository: Repository<Image>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly configService: ConfigService,
  ) {
    this.s3Client = new S3Client(getS3Config(configService));
    this.bucketConfig = getS3BucketConfig(configService);
  }

  async generatePresignedUrl(
    uploadDto: UploadImageDto,
    userId: string,
    filename: string,
    contentType: string
  ): Promise<PresignedUrlDto> {
    // Validate user exists
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Check user storage quota
    await this.checkStorageQuota(userId);

    // Generate unique S3 key
    const fileExtension = filename.split('.').pop()?.toLowerCase();
    const uniqueFilename = `${uuid.v4()}.${fileExtension}`;
    const s3Key = `uploads/${userId}/${uploadDto.image_type}/${uniqueFilename}`;

    // Create image record
    const image = this.imageRepository.create({
      filename: uniqueFilename,
      original_filename: filename,
      s3_key: s3Key,
      s3_bucket: this.bucketConfig.bucket,
      s3_region: this.bucketConfig.region,
      url: `https://${this.bucketConfig.bucket}.s3.${this.bucketConfig.region}.amazonaws.com/${s3Key}`,
      image_type: uploadDto.image_type,
      status: ImageStatus.UPLOADING,
      mime_type: contentType,
      uploaded_by: userId,
      alt_text: uploadDto.metadata?.alt_text ? { en: uploadDto.metadata.alt_text } : undefined,
      tags: uploadDto.metadata?.tags,
      is_public: uploadDto.metadata?.is_public || false,
      is_primary: uploadDto.metadata?.is_primary || false,
      order_index: uploadDto.metadata?.order_index || 0
    } as any);

    const savedImage = await this.imageRepository.save(image) as unknown as Image;

    // Generate presigned URL
    const command = new PutObjectCommand({
      Bucket: this.bucketConfig.bucket,
      Key: s3Key,
      ContentType: contentType,
      Metadata: {
        'user-id': userId,
        'image-id': savedImage.id,
        'image-type': uploadDto.image_type,
        'original-filename': filename
      }
    });

    const uploadUrl = await getSignedUrl(this.s3Client, command, { expiresIn: 3600 }); // 1 hour

    return {
      upload_url: uploadUrl,
      image_id: savedImage.id,
      s3_key: s3Key,
      s3_bucket: this.bucketConfig.bucket,
      s3_region: this.bucketConfig.region,
      fields: {},
      expires_in: 3600
    };
  }

  async confirmUpload(imageId: string, userId: string): Promise<ImageResponseDto> {
    const image = await this.imageRepository.findOne({
      where: { id: imageId, uploaded_by: userId }
    });

    if (!image) {
      throw new NotFoundException('Image not found');
    }

    if (image.status !== ImageStatus.UPLOADING) {
      throw new BadRequestException('Image is not in uploading status');
    }

    // Update status to processing
    image.status = ImageStatus.PROCESSING;
    await this.imageRepository.save(image);

    // Process image asynchronously
    this.processImage(imageId).catch(error => {
      console.error(`Error processing image ${imageId}:`, error);
      this.imageRepository.update(imageId, { status: ImageStatus.FAILED });
    });

    return this.mapToResponseDto(image);
  }

  async processImage(imageId: string): Promise<void> {
    const image = await this.imageRepository.findOne({ where: { id: imageId } });
    if (!image) {
      throw new NotFoundException('Image not found');
    }

    try {
      // Download image from S3
      const getCommand = new GetObjectCommand({
        Bucket: image.s3_bucket,
        Key: image.s3_key
      });

      const response = await this.s3Client.send(getCommand);
      const imageBuffer = await response.Body.transformToByteArray();
      const sharpImage = sharp(Buffer.from(imageBuffer));

      // Get image metadata
      const metadata = await sharpImage.metadata();
      const { width, height, format, size } = metadata;

      // Update basic metadata
      await this.imageRepository.update(imageId, {
        width: width || 0,
        height: height || 0,
        format: format || 'unknown',
        file_size: size || 0,
        quality: 85
      });

      // Generate variants
      const variants = await this.generateImageVariants(sharpImage, imageId, image.s3_key);

      // Update image with processed data
      await this.imageRepository.update(imageId, {
        status: ImageStatus.READY,
        thumbnail_url: variants.thumbnail,
        medium_url: variants.medium,
        large_url: variants.large,
        processing_metadata: {
          original_size: size || 0,
          compressed_size: size || 0,
          compression_ratio: 0,
          processing_time_ms: 0,
          variants_generated: Object.keys(variants),
          optimization_applied: ['resize', 'compress'],
          cdn_urls: variants
        }
      });

    } catch (error) {
      console.error(`Error processing image ${imageId}:`, error);
      await this.imageRepository.update(imageId, { status: ImageStatus.FAILED });
      throw error;
    }
  }

  private async generateImageVariants(sharpImage: sharp.Sharp, imageId: string, s3Key: string): Promise<any> {
    const variants = {};

    // Generate thumbnail (200x200)
    const thumbnailBuffer = await sharpImage
      .resize(200, 200, { fit: 'cover', position: 'center' })
      .jpeg({ quality: 80 })
      .toBuffer();

    const thumbnailKey = s3Key.replace(/\.[^/.]+$/, '_thumb.jpg');
    await this.uploadToS3(thumbnailKey, thumbnailBuffer, 'image/jpeg');
    variants['thumbnail'] = `https://${this.bucketConfig.bucket}.s3.${this.bucketConfig.region}.amazonaws.com/${thumbnailKey}`;

    // Generate medium (800x600)
    const mediumBuffer = await sharpImage
      .resize(800, 600, { fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality: 85 })
      .toBuffer();

    const mediumKey = s3Key.replace(/\.[^/.]+$/, '_medium.jpg');
    await this.uploadToS3(mediumKey, mediumBuffer, 'image/jpeg');
    variants['medium'] = `https://${this.bucketConfig.bucket}.s3.${this.bucketConfig.region}.amazonaws.com/${mediumKey}`;

    // Generate large (1200x800)
    const largeBuffer = await sharpImage
      .resize(1200, 800, { fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality: 90 })
      .toBuffer();

    const largeKey = s3Key.replace(/\.[^/.]+$/, '_large.jpg');
    await this.uploadToS3(largeKey, largeBuffer, 'image/jpeg');
    variants['large'] = `https://${this.bucketConfig.bucket}.s3.${this.bucketConfig.region}.amazonaws.com/${largeKey}`;

    return variants;
  }

  private async uploadToS3(key: string, buffer: Buffer, contentType: string): Promise<void> {
    const command = new PutObjectCommand({
      Bucket: this.bucketConfig.bucket,
      Key: key,
      Body: buffer,
      ContentType: contentType
    });

    await this.s3Client.send(command);
  }

  async getMyImages(userId: string, searchDto: ImageSearchDto): Promise<ImageResponseDto[]> {
    const queryBuilder = this.imageRepository
      .createQueryBuilder('image')
      .where('image.uploaded_by = :userId', { userId });

    if (searchDto.image_type) {
      queryBuilder.andWhere('image.image_type = :imageType', { imageType: searchDto.image_type });
    }

    if (searchDto.status) {
      queryBuilder.andWhere('image.status = :status', { status: searchDto.status });
    }

    if (searchDto.tags && searchDto.tags.length > 0) {
      queryBuilder.andWhere('image.tags && ARRAY[:...tags]', { tags: searchDto.tags });
    }

    if (searchDto.is_public !== undefined) {
      queryBuilder.andWhere('image.is_public = :isPublic', { isPublic: searchDto.is_public });
    }

    if (searchDto.is_primary !== undefined) {
      queryBuilder.andWhere('image.is_primary = :isPrimary', { isPrimary: searchDto.is_primary });
    }

    if (searchDto.min_width) {
      queryBuilder.andWhere('image.width >= :minWidth', { minWidth: searchDto.min_width });
    }

    if (searchDto.max_width) {
      queryBuilder.andWhere('image.width <= :maxWidth', { maxWidth: searchDto.max_width });
    }

    if (searchDto.min_height) {
      queryBuilder.andWhere('image.height >= :minHeight', { minHeight: searchDto.min_height });
    }

    if (searchDto.max_height) {
      queryBuilder.andWhere('image.height <= :maxHeight', { maxHeight: searchDto.max_height });
    }

    if (searchDto.min_file_size) {
      queryBuilder.andWhere('image.file_size >= :minFileSize', { minFileSize: searchDto.min_file_size });
    }

    if (searchDto.max_file_size) {
      queryBuilder.andWhere('image.file_size <= :maxFileSize', { maxFileSize: searchDto.max_file_size });
    }

    // Sorting
    const sortBy = searchDto.sort_by || 'created_at';
    const sortOrder = searchDto.sort_order || 'desc';
    queryBuilder.orderBy(`image.${sortBy}`, sortOrder.toUpperCase() as 'ASC' | 'DESC');

    // Pagination
    const limit = searchDto.limit || 20;
    const offset = searchDto.offset || 0;
    queryBuilder.limit(limit).offset(offset);

    const images = await queryBuilder.getMany();
    return images.map(image => this.mapToResponseDto(image));
  }

  async getImageById(id: string, userId: string): Promise<ImageResponseDto> {
    const image = await this.imageRepository.findOne({
      where: { id, uploaded_by: userId }
    });

    if (!image) {
      throw new NotFoundException('Image not found');
    }

    // Increment view count
    await this.imageRepository.increment({ id }, 'view_count', 1);
    await this.imageRepository.update(id, { last_accessed_at: new Date() });

    return this.mapToResponseDto(image);
  }

  async updateImageMetadata(id: string, userId: string, metadata: any): Promise<ImageResponseDto> {
    const image = await this.imageRepository.findOne({
      where: { id, uploaded_by: userId }
    });

    if (!image) {
      throw new NotFoundException('Image not found');
    }

    await this.imageRepository.update(id, {
      ...metadata,
      updated_at: new Date()
    });

    const updatedImage = await this.imageRepository.findOne({ where: { id } });
    return this.mapToResponseDto(updatedImage);
  }

  async deleteImage(id: string, userId: string): Promise<void> {
    const image = await this.imageRepository.findOne({
      where: { id, uploaded_by: userId }
    });

    if (!image) {
      throw new NotFoundException('Image not found');
    }

    // Delete from S3
    await this.deleteFromS3(image.s3_key);
    
    // Delete variants
    if (image.thumbnail_url) {
      const thumbnailKey = image.thumbnail_url.split('/').pop();
      if (thumbnailKey) {
        await this.deleteFromS3(`uploads/${userId}/${image.image_type}/${thumbnailKey}`);
      }
    }

    // Delete from database
    await this.imageRepository.remove(image);
  }

  private async deleteFromS3(key: string): Promise<void> {
    const command = new DeleteObjectCommand({
      Bucket: this.bucketConfig.bucket,
      Key: key
    });

    await this.s3Client.send(command);
  }

  async getImageAnalytics(userId: string): Promise<ImageAnalyticsDto> {
    const images = await this.imageRepository.find({
      where: { uploaded_by: userId }
    });

    const totalImages = images.length;
    const totalSize = images.reduce((sum, img) => sum + img.file_size, 0);
    
    const imagesByType = images.reduce((acc, img) => {
      acc[img.image_type] = (acc[img.image_type] || 0) + 1;
      return acc;
    }, {} as Record<ImageType, number>);

    const imagesByStatus = images.reduce((acc, img) => {
      acc[img.status] = (acc[img.status] || 0) + 1;
      return acc;
    }, {} as Record<ImageStatus, number>);

    const averageFileSize = totalImages > 0 ? totalSize / totalImages : 0;
    const averageCompressionRatio = images.reduce((sum, img) => sum + img.compressionRatio, 0) / totalImages;

    // Most used tags
    const tagCounts = {};
    images.forEach(img => {
      img.tags?.forEach(tag => {
        tagCounts[tag] = (tagCounts[tag] || 0) + 1;
      });
    });

    const mostUsedTags = Object.entries(tagCounts)
      .map(([tag, count]) => ({ tag, count: count as number }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    return {
      total_images: totalImages,
      total_size: totalSize,
      total_size_formatted: this.formatFileSize(totalSize),
      images_by_type: imagesByType,
      images_by_status: imagesByStatus,
      average_file_size: Math.round(averageFileSize),
      average_compression_ratio: Math.round(averageCompressionRatio),
      most_used_tags: mostUsedTags,
      storage_usage_by_type: imagesByType,
      monthly_uploads: [], // TODO: Implement monthly stats
      top_performing_images: images
        .sort((a, b) => b.view_count - a.view_count)
        .slice(0, 10)
        .map(img => ({
          id: img.id,
          filename: img.filename,
          view_count: img.view_count,
          download_count: img.download_count
        }))
    };
  }

  private async checkStorageQuota(userId: string): Promise<void> {
    const images = await this.imageRepository.find({
      where: { uploaded_by: userId }
    });

    const totalSize = images.reduce((sum, img) => sum + img.file_size, 0);
    const quota = this.bucketConfig.freeUserQuota; // TODO: Check if user is premium

    if (totalSize >= quota) {
      throw new BadRequestException('Storage quota exceeded');
    }
  }

  private formatFileSize(bytes: number): string {
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return `${(bytes / Math.pow(1024, i)).toFixed(2)} ${sizes[i]}`;
  }

  private mapToResponseDto(image: Image): ImageResponseDto {
    return {
      id: image.id,
      filename: image.filename,
      original_filename: image.original_filename,
      url: image.url,
      thumbnail_url: image.thumbnail_url,
      medium_url: image.medium_url,
      large_url: image.large_url,
      image_type: image.image_type,
      status: image.status,
      mime_type: image.mime_type,
      file_size: image.file_size,
      width: image.width,
      height: image.height,
      format: image.format,
      quality: image.quality,
      alt_text: image.alt_text,
      tags: image.tags,
      is_public: image.is_public,
      is_featured: image.is_featured,
      is_primary: image.is_primary,
      order_index: image.order_index,
      view_count: image.view_count,
      download_count: image.download_count,
      usage_tracking: image.usage_tracking,
      security_metadata: image.security_metadata,
      expires_at: image.expires_at,
      last_accessed_at: image.last_accessed_at,
      uploaded_by: image.uploaded_by,
      created_at: image.created_at,
      updated_at: image.updated_at,

      // Computed fields
      aspectRatio: image.aspectRatio,
      isLandscape: image.isLandscape,
      isPortrait: image.isPortrait,
      isSquare: image.isSquare,
      fileSizeFormatted: image.fileSizeFormatted,
      compressionRatio: image.compressionRatio,
      isProcessed: image.isProcessed,
      isFailed: image.isFailed,
      isExpired: image.isExpired,
      primaryUrl: image.primaryUrl,
      thumbnailUrl: image.thumbnailUrl,
      mediumUrl: image.mediumUrl,
      largeUrl: image.largeUrl
    };
  }
}
