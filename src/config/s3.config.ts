import { ConfigService } from '@nestjs/config';
import { S3Client, S3ClientConfig } from '@aws-sdk/client-s3';

export const getS3Config = (configService: ConfigService): S3ClientConfig => ({
  region: configService.get('AWS_REGION', 'ap-south-1'),
  credentials: {
    accessKeyId: configService.get('AWS_ACCESS_KEY_ID'),
    secretAccessKey: configService.get('AWS_SECRET_ACCESS_KEY'),
  },
  forcePathStyle: false, // Use virtual hosted-style URLs
  useAccelerateEndpoint: false, // Enable for faster uploads if needed
});

export const getS3BucketConfig = (configService: ConfigService) => ({
  bucket: configService.get('AWS_S3_BUCKET', 'rift-images'),
  region: configService.get('AWS_S3_BUCKET_REGION', 'ap-south-1'),
  cdnUrl: configService.get('AWS_CLOUDFRONT_URL', ''),
  maxFileSize: parseInt(configService.get('MAX_FILE_SIZE', '10485760')), // 10MB
  allowedImageTypes: configService.get('ALLOWED_IMAGE_TYPES', 'jpg,jpeg,png,webp,gif').split(','),
  thumbnailSizes: configService.get('THUMBNAIL_SIZES', '200x200,400x400,800x800').split(','),
  imageQuality: parseInt(configService.get('IMAGE_QUALITY', '85')),
  enableWebP: configService.get('ENABLE_WEBP', 'true') === 'true',
  freeUserQuota: parseInt(configService.get('FREE_USER_QUOTA', '104857600')), // 100MB
  premiumUserQuota: parseInt(configService.get('PREMIUM_USER_QUOTA', '1073741824')), // 1GB
  maxImagesPerListing: parseInt(configService.get('MAX_IMAGES_PER_LISTING', '10')),
});
