import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
  OneToMany
} from 'typeorm';
import { User } from './user.entity';

export enum ListingStatus {
  ACTIVE = 'active',
  SOLD = 'sold',
  EXPIRED = 'expired',
  DRAFT = 'draft',
  ARCHIVED = 'archived'
}

export enum ListingCondition {
  NEW_WITH_TAGS = 'new_with_tags',
  NEW_WITHOUT_TAGS = 'new_without_tags',
  EXCELLENT = 'excellent',
  GOOD = 'good',
  FAIR = 'fair',
  POOR = 'poor'
}

export enum ListingType {
  SALE = 'sale',
  RENT = 'rent',
  EXCHANGE = 'exchange',
  AUCTION = 'auction'
}

@Entity('listings')
export class Listing {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ nullable: false })
  @Index()
  title: string;

  @Column({ type: 'text', nullable: false })
  description: string;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: false })
  price: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  original_price: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  discounted_price: number;

  @Column({ type: 'enum', enum: ListingStatus, default: ListingStatus.DRAFT })
  @Index()
  status: ListingStatus;

  @Column({ type: 'enum', enum: ListingCondition, nullable: false })
  condition: ListingCondition;

  @Column({ type: 'enum', enum: ListingType, default: ListingType.SALE })
  listing_type: ListingType;

  @Column({ type: 'varchar', array: true, nullable: true })
  @Index()
  categories: string[];

  @Column({ type: 'varchar', array: true, nullable: true })
  @Index()
  tags: string[];

  @Column({ type: 'varchar', array: true, nullable: true })
  @Index()
  brands: string[];

  @Column({ type: 'varchar', array: true, nullable: true })
  sizes: string[];

  @Column({ type: 'varchar', array: true, nullable: true })
  colors: string[];

  @Column({ type: 'jsonb', nullable: true })
  measurements: {
    chest?: number;
    waist?: number;
    hips?: number;
    length?: number;
    shoulders?: number;
    sleeves?: number;
    inseam?: number;
    [key: string]: number | undefined;
  };

  @Column({ type: 'jsonb', nullable: true })
  images: {
    id: string;
    url: string;
    alt_text: string;
    is_primary: boolean;
    order: number;
    uploaded_at: Date;
  }[];

  @Column({ type: 'jsonb', nullable: true })
  location: {
    city: string;
    state: string;
    country: string;
    postal_code?: string;
    coordinates?: {
      latitude: number;
      longitude: number;
    };
  };

  @Column({ type: 'jsonb', nullable: true })
  shipping: {
    free_shipping: boolean;
    shipping_cost?: number;
    shipping_methods: string[];
    estimated_delivery_days?: number;
    return_policy?: string;
  };

  @Column({ type: 'jsonb', nullable: true })
  pricing_details: {
    currency: string;
    negotiable: boolean;
    bulk_discount?: {
      min_quantity: number;
      discount_percentage: number;
    };
    seasonal_discount?: {
      start_date: Date;
      end_date: Date;
      discount_percentage: number;
    };
  };

  @Column({ type: 'jsonb', nullable: true })
  seller_info: {
    seller_id: string;
    seller_name: string;
    seller_rating: number;
    seller_verified: boolean;
    seller_location: string;
    response_time?: string;
  };

  @Column({ type: 'jsonb', nullable: true })
  engagement_metrics: {
    views_count: number;
    likes_count: number;
    shares_count: number;
    saves_count: number;
    inquiries_count: number;
    last_viewed_at?: Date;
  };

  @Column({ type: 'jsonb', nullable: true })
  seo_data: {
    meta_title?: string;
    meta_description?: string;
    keywords?: string[];
    canonical_url?: string;
  };

  @Column({ type: 'boolean', default: false })
  is_featured: boolean;

  @Column({ type: 'boolean', default: false })
  is_verified: boolean;

  @Column({ type: 'boolean', default: false })
  is_premium: boolean;

  @Column({ type: 'timestamp', nullable: true })
  expires_at: Date;

  @Column({ type: 'timestamp', nullable: true })
  sold_at: Date;

  @Column({ type: 'uuid', nullable: false })
  @Index()
  seller_id: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'seller_id' })
  seller: User;

  @CreateDateColumn()
  @Index()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;

  @Column({ type: 'timestamp', nullable: true })
  @Index()
  last_updated_at: Date;

  // Virtual fields for computed values
  get isExpired(): boolean {
    return this.expires_at ? new Date() > this.expires_at : false;
  }

  get isActive(): boolean {
    return this.status === ListingStatus.ACTIVE && !this.isExpired;
  }

  get discountPercentage(): number | null {
    if (this.original_price && this.price < this.original_price) {
      return Math.round(((this.original_price - this.price) / this.original_price) * 100);
    }
    return null;
  }

  get primaryImage(): string | null {
    const primary = this.images?.find(img => img.is_primary);
    return primary?.url || this.images?.[0]?.url || null;
  }

  get imageCount(): number {
    return this.images?.length || 0;
  }
}
