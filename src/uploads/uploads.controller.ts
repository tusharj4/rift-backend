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
  UseInterceptors,
  UploadedFile,
  ParseIntPipe,
  DefaultValuePipe
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { UploadsService } from './uploads.service';
import { 
  UploadImageDto, 
  UploadMultipleImagesDto, 
  ImageSearchDto, 
  ImageAnalyticsDto,
  PresignedUrlDto 
} from './dto/upload.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { Public } from '../auth/decorators/public.decorator';

@Controller('uploads')
export class UploadsController {
  constructor(private readonly uploadsService: UploadsService) {}

  // Generate presigned URL for direct S3 upload
  @UseGuards(JwtAuthGuard)
  @Post('presigned-url')
  async generatePresignedUrl(
    @Body() uploadDto: UploadImageDto,
    @Request() req
  ): Promise<PresignedUrlDto> {
    // This would typically come from the client
    const filename = 'image.jpg'; // TODO: Get from request
    const contentType = 'image/jpeg'; // TODO: Get from request
    
    return this.uploadsService.generatePresignedUrl(uploadDto, req.user.id, filename, contentType);
  }

  // Confirm upload after S3 upload is complete
  @UseGuards(JwtAuthGuard)
  @Post('confirm/:id')
  async confirmUpload(
    @Param('id') id: string,
    @Request() req
  ) {
    return this.uploadsService.confirmUpload(id, req.user.id);
  }

  // Direct file upload (alternative to presigned URL)
  @UseGuards(JwtAuthGuard)
  @Post('image')
  @UseInterceptors(FileInterceptor('file'))
  async uploadImage(
    @UploadedFile() file: Express.Multer.File,
    @Body() uploadDto: UploadImageDto,
    @Request() req
  ) {
    // TODO: Implement direct file upload
    return { message: 'Direct upload not implemented yet. Use presigned URL method.' };
  }

  // Multiple images upload
  @UseGuards(JwtAuthGuard)
  @Post('images')
  @UseInterceptors(FileInterceptor('files'))
  async uploadMultipleImages(
    @UploadedFile() files: Express.Multer.File[],
    @Body() uploadDto: UploadMultipleImagesDto,
    @Request() req
  ) {
    // TODO: Implement multiple file upload
    return { message: 'Multiple upload not implemented yet. Use presigned URL method.' };
  }

  // Get user's images
  @UseGuards(JwtAuthGuard)
  @Get('images')
  async getMyImages(
    @Request() req,
    @Query() searchDto: ImageSearchDto
  ) {
    return this.uploadsService.getMyImages(req.user.id, searchDto);
  }

  // Get specific image
  @UseGuards(JwtAuthGuard)
  @Get('images/:id')
  async getImageById(
    @Param('id') id: string,
    @Request() req
  ) {
    return this.uploadsService.getImageById(id, req.user.id);
  }

  // Update image metadata
  @UseGuards(JwtAuthGuard)
  @Put('images/:id')
  async updateImageMetadata(
    @Param('id') id: string,
    @Body() metadata: any,
    @Request() req
  ) {
    return this.uploadsService.updateImageMetadata(id, req.user.id, metadata);
  }

  // Delete image
  @UseGuards(JwtAuthGuard)
  @Delete('images/:id')
  async deleteImage(
    @Param('id') id: string,
    @Request() req
  ) {
    await this.uploadsService.deleteImage(id, req.user.id);
    return { message: 'Image deleted successfully' };
  }

  // Get image analytics
  @UseGuards(JwtAuthGuard)
  @Get('analytics')
  async getImageAnalytics(@Request() req): Promise<ImageAnalyticsDto> {
    return this.uploadsService.getImageAnalytics(req.user.id);
  }

  // Public endpoints for image access
  @Public()
  @Get('public/:id')
  async getPublicImage(@Param('id') id: string) {
    // TODO: Implement public image access
    return { message: 'Public image access not implemented yet' };
  }

  // Image processing endpoints
  @UseGuards(JwtAuthGuard)
  @Post('process/:id')
  async processImage(
    @Param('id') id: string,
    @Request() req
  ) {
    await this.uploadsService.processImage(id);
    return { message: 'Image processing started' };
  }

  // Batch processing
  @UseGuards(JwtAuthGuard)
  @Post('batch-process')
  async batchProcessImages(
    @Body() body: { image_ids: string[] },
    @Request() req
  ) {
    // TODO: Implement batch processing
    return { message: 'Batch processing not implemented yet' };
  }

  // Utility endpoints
  @Public()
  @Get('formats/supported')
  async getSupportedFormats() {
    return {
      data: [
        { format: 'JPEG', extensions: ['jpg', 'jpeg'], mime_types: ['image/jpeg'] },
        { format: 'PNG', extensions: ['png'], mime_types: ['image/png'] },
        { format: 'WebP', extensions: ['webp'], mime_types: ['image/webp'] },
        { format: 'GIF', extensions: ['gif'], mime_types: ['image/gif'] }
      ]
    };
  }

  @Public()
  @Get('limits')
  async getUploadLimits() {
    return {
      data: {
        max_file_size: '10MB',
        max_images_per_upload: 10,
        max_images_per_listing: 10,
        supported_formats: ['JPEG', 'PNG', 'WebP', 'GIF'],
        free_user_quota: '100MB',
        premium_user_quota: '1GB',
        thumbnail_sizes: ['200x200', '400x400', '800x800']
      }
    };
  }

  @Public()
  @Get('health')
  async getHealthStatus() {
    return {
      data: {
        status: 'healthy',
        service: 'uploads',
        timestamp: new Date().toISOString(),
        features: {
          s3_upload: true,
          image_processing: true,
          thumbnail_generation: true,
          presigned_urls: true
        }
      }
    };
  }

  // Admin endpoints (for future implementation)
  @UseGuards(JwtAuthGuard)
  @Post('admin/cleanup')
  async cleanupUnusedImages(@Request() req) {
    // TODO: Implement admin cleanup
    return { message: 'Cleanup not implemented yet' };
  }

  @UseGuards(JwtAuthGuard)
  @Post('admin/optimize')
  async optimizeAllImages(@Request() req) {
    // TODO: Implement admin optimization
    return { message: 'Optimization not implemented yet' };
  }

  @UseGuards(JwtAuthGuard)
  @Get('admin/stats')
  async getAdminStats(@Request() req) {
    // TODO: Implement admin stats
    return { message: 'Admin stats not implemented yet' };
  }
}
