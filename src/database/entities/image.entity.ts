import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Index
} from 'typeorm';
import { User } from './user.entity';

export enum ImageType {
  LISTING = 'listing',
  PROFILE = 'profile',
  COVER = 'cover',
  AVATAR = 'avatar',
  GALLERY = 'gallery'
}

export enum ImageStatus {
  UPLOADING = 'uploading',
  PROCESSING = 'processing',
  READY = 'ready',
  FAILED = 'failed',
  DELETED = 'deleted'
}

@Entity('images')
export class Image {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ nullable: false })
  @Index()
  filename: string;

  @Column({ nullable: false })
  original_filename: string;

  @Column({ nullable: false })
  @Index()
  s3_key: string;

  @Column({ nullable: false })
  s3_bucket: string;

  @Column({ nullable: false })
  s3_region: string;

  @Column({ nullable: false })
  @Index()
  url: string;

  @Column({ nullable: true })
  thumbnail_url: string;

  @Column({ nullable: true })
  medium_url: string;

  @Column({ nullable: true })
  large_url: string;

  @Column({ type: 'enum', enum: ImageType, nullable: false })
  @Index()
  image_type: ImageType;

  @Column({ type: 'enum', enum: ImageStatus, default: ImageStatus.UPLOADING })
  @Index()
  status: ImageStatus;

  @Column({ type: 'varchar', length: 100, nullable: false })
  mime_type: string;

  @Column({ type: 'bigint', nullable: false })
  file_size: number;

  @Column({ type: 'int', nullable: false })
  width: number;

  @Column({ type: 'int', nullable: false })
  height: number;

  @Column({ type: 'varchar', length: 20, nullable: true })
  format: string;

  @Column({ type: 'int', nullable: true })
  quality: number;

  @Column({ type: 'jsonb', nullable: true })
  exif_data: {
    camera_make?: string;
    camera_model?: string;
    lens_model?: string;
    focal_length?: number;
    aperture?: number;
    shutter_speed?: number;
    iso?: number;
    flash?: boolean;
    orientation?: number;
    gps_latitude?: number;
    gps_longitude?: number;
    gps_altitude?: number;
    date_taken?: Date;
    software?: string;
    [key: string]: any;
  };

  @Column({ type: 'jsonb', nullable: true })
  processing_metadata: {
    original_size: number;
    compressed_size: number;
    compression_ratio: number;
    processing_time_ms: number;
    variants_generated: string[];
    optimization_applied: string[];
    cdn_urls?: {
      thumbnail?: string;
      medium?: string;
      large?: string;
    };
  };

  @Column({ type: 'jsonb', nullable: true })
  alt_text: {
    en?: string;
    hi?: string;
    [key: string]: string;
  };

  @Column({ type: 'jsonb', nullable: true })
  tags: string[];

  @Column({ type: 'boolean', default: false })
  is_public: boolean;

  @Column({ type: 'boolean', default: false })
  is_featured: boolean;

  @Column({ type: 'boolean', default: false })
  is_primary: boolean;

  @Column({ type: 'int', default: 0 })
  @Index()
  order_index: number;

  @Column({ type: 'bigint', default: 0 })
  view_count: number;

  @Column({ type: 'bigint', default: 0 })
  download_count: number;

  @Column({ type: 'jsonb', nullable: true })
  usage_tracking: {
    listing_id?: string;
    profile_id?: string;
    user_id?: string;
    last_used_at?: Date;
    usage_count: number;
  };

  @Column({ type: 'jsonb', nullable: true })
  security_metadata: {
    virus_scan_status?: 'pending' | 'clean' | 'infected' | 'failed';
    virus_scan_date?: Date;
    content_moderation_status?: 'pending' | 'approved' | 'rejected' | 'flagged';
    content_moderation_date?: Date;
    moderation_confidence?: number;
    moderation_tags?: string[];
    is_safe_for_work: boolean;
  };

  @Column({ type: 'timestamp', nullable: true })
  expires_at: Date;

  @Column({ type: 'timestamp', nullable: true })
  last_accessed_at: Date;

  @Column({ type: 'uuid', nullable: false })
  @Index()
  uploaded_by: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'uploaded_by' })
  uploader: User;

  @CreateDateColumn()
  @Index()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;

  // Virtual fields for computed values
  get aspectRatio(): number {
    return this.width / this.height;
  }

  get isLandscape(): boolean {
    return this.width > this.height;
  }

  get isPortrait(): boolean {
    return this.height > this.width;
  }

  get isSquare(): boolean {
    return this.width === this.height;
  }

  get fileSizeFormatted(): string {
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(this.file_size) / Math.log(1024));
    return `${(this.file_size / Math.pow(1024, i)).toFixed(2)} ${sizes[i]}`;
  }

  get compressionRatio(): number {
    if (this.processing_metadata?.original_size && this.processing_metadata?.compressed_size) {
      return Math.round((1 - this.processing_metadata.compressed_size / this.processing_metadata.original_size) * 100);
    }
    return 0;
  }

  get isProcessed(): boolean {
    return this.status === ImageStatus.READY;
  }

  get isFailed(): boolean {
    return this.status === ImageStatus.FAILED;
  }

  get isExpired(): boolean {
    return this.expires_at ? new Date() > this.expires_at : false;
  }

  get primaryUrl(): string {
    return this.url;
  }

  get thumbnailUrl(): string {
    return this.thumbnail_url || this.url;
  }

  get mediumUrl(): string {
    return this.medium_url || this.url;
  }

  get largeUrl(): string {
    return this.large_url || this.url;
  }
}
