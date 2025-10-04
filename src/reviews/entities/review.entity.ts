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
import { User } from '../../database/entities/user.entity';
import { Listing } from '../../database/entities/listing.entity';
import { Order } from '../../database/entities/order.entity';
import { ReviewResponse } from './review-response.entity';

export enum ReviewType {
  LISTING = 'listing',
  SELLER = 'seller',
  BUYER = 'buyer',
  PRODUCT = 'product',
  SERVICE = 'service'
}

export enum ReviewStatus {
  PENDING = 'pending',
  APPROVED = 'approved',
  REJECTED = 'rejected',
  HIDDEN = 'hidden',
  FLAGGED = 'flagged'
}

export enum ReviewRating {
  ONE_STAR = 1,
  TWO_STARS = 2,
  THREE_STARS = 3,
  FOUR_STARS = 4,
  FIVE_STARS = 5
}

@Entity('reviews')
export class Review {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid', nullable: false })
  @Index()
  reviewer_id: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'reviewer_id' })
  reviewer: User;

  @Column({ type: 'uuid', nullable: true })
  @Index()
  reviewee_id: string; // The person being reviewed (seller/buyer)

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'reviewee_id' })
  reviewee: User;

  @Column({ type: 'uuid', nullable: true })
  @Index()
  listing_id: string;

  @ManyToOne(() => Listing, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'listing_id' })
  listing: Listing;

  @Column({ type: 'uuid', nullable: true })
  @Index()
  order_id: string;

  @ManyToOne(() => Order, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'order_id' })
  order: Order;

  @Column({ type: 'enum', enum: ReviewType, nullable: false })
  @Index()
  type: ReviewType;

  @Column({ type: 'int', enum: ReviewRating, nullable: false })
  @Index()
  rating: ReviewRating;

  @Column({ type: 'text', nullable: true })
  title: string;

  @Column({ type: 'text', nullable: false })
  content: string;

  @Column({ type: 'jsonb', nullable: true })
  media_urls: string[]; // URLs to images/videos attached to review

  @Column({ type: 'jsonb', nullable: true })
  tags: string[]; // Tags like 'fast_shipping', 'good_quality', 'poor_communication'

  @Column({ type: 'enum', enum: ReviewStatus, default: ReviewStatus.PENDING })
  @Index()
  status: ReviewStatus;

  @Column({ type: 'boolean', default: false })
  is_verified_purchase: boolean; // Whether this is from a verified purchase

  @Column({ type: 'boolean', default: false })
  is_anonymous: boolean; // Whether the reviewer wants to remain anonymous

  @Column({ type: 'boolean', default: false })
  is_helpful: boolean; // Whether this review was marked as helpful

  @Column({ type: 'int', default: 0 })
  helpful_count: number; // Number of users who found this helpful

  @Column({ type: 'int', default: 0 })
  not_helpful_count: number; // Number of users who found this not helpful

  @Column({ type: 'int', default: 0 })
  report_count: number; // Number of times this review was reported

  @Column({ type: 'jsonb', nullable: true })
  moderation_notes: {
    moderator_id?: string;
    moderator_name?: string;
    action_taken?: string;
    reason?: string;
    notes?: string;
    moderated_at?: Date;
  };

  @Column({ type: 'jsonb', nullable: true })
  metadata: {
    device_type?: 'mobile' | 'tablet' | 'desktop';
    ip_address?: string;
    user_agent?: string;
    location?: {
      city: string;
      state: string;
      country: string;
    };
    purchase_date?: Date;
    delivery_date?: Date;
    product_condition?: string;
    shipping_rating?: number;
    communication_rating?: number;
    value_rating?: number;
    [key: string]: any;
  };

  @Column({ type: 'timestamp', nullable: true })
  @Index()
  published_at: Date; // When the review was approved and published

  @Column({ type: 'timestamp', nullable: true })
  @Index()
  expires_at: Date; // For temporary reviews or reviews that expire

  @OneToMany(() => ReviewResponse, response => response.review)
  responses: ReviewResponse[];

  @CreateDateColumn()
  @Index()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;

  // Virtual fields
  get isPublished(): boolean {
    return this.status === ReviewStatus.APPROVED && this.published_at !== null;
  }

  get isExpired(): boolean {
    return this.expires_at && new Date() > this.expires_at;
  }

  get isActive(): boolean {
    return this.isPublished && !this.isExpired;
  }

  get helpfulScore(): number {
    const total = this.helpful_count + this.not_helpful_count;
    return total > 0 ? this.helpful_count / total : 0;
  }

  get isHighQuality(): boolean {
    return this.content.length >= 50 && 
           this.helpful_count >= 3 && 
           this.helpfulScore >= 0.7;
  }

  get isFlagged(): boolean {
    return this.status === ReviewStatus.FLAGGED || this.report_count >= 3;
  }

  get canBeEdited(): boolean {
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
    return this.created_at > oneWeekAgo && this.status !== ReviewStatus.REJECTED;
  }

  get canBeDeleted(): boolean {
    const oneDayAgo = new Date();
    oneDayAgo.setDate(oneDayAgo.getDate() - 1);
    return this.created_at > oneDayAgo && this.status !== ReviewStatus.APPROVED;
  }
}
