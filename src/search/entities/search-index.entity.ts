import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
  ManyToOne,
  JoinColumn
} from 'typeorm';
import { User } from '../../database/entities/user.entity';
import { Listing } from '../../database/entities/listing.entity';

export enum SearchIndexType {
  LISTING = 'listing',
  USER = 'user',
  CONVERSATION = 'conversation',
  MESSAGE = 'message'
}

export enum SearchIndexStatus {
  PENDING = 'pending',
  INDEXED = 'indexed',
  FAILED = 'failed',
  OUTDATED = 'outdated'
}

@Entity('search_indexes')
export class SearchIndex {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'enum', enum: SearchIndexType, nullable: false })
  @Index()
  type: SearchIndexType;

  @Column({ type: 'uuid', nullable: false })
  @Index()
  entity_id: string;

  @Column({ type: 'text', nullable: false })
  searchable_content: string; // Processed content for search

  @Column({ type: 'jsonb', nullable: true })
  metadata: {
    title?: string;
    description?: string;
    tags?: string[];
    categories?: string[];
    brands?: string[];
    price?: number;
    location?: {
      city: string;
      state: string;
      country: string;
      coordinates?: {
        lat: number;
        lng: number;
      };
    };
    seller_info?: {
      seller_id: string;
      seller_name: string;
      seller_rating: number;
      seller_verified: boolean;
    };
    listing_info?: {
      condition: string;
      listing_type: string;
      is_featured: boolean;
      is_verified: boolean;
      created_at: Date;
      updated_at: Date;
    };
    user_info?: {
      username: string;
      display_name: string;
      bio: string;
      is_verified: boolean;
      followers_count: number;
      listings_count: number;
    };
    conversation_info?: {
      participants: string[];
      last_message_at: Date;
      message_count: number;
    };
    message_info?: {
      sender_id: string;
      conversation_id: string;
      message_type: string;
      created_at: Date;
    };
    [key: string]: any;
  };

  @Column({ type: 'jsonb', nullable: true })
  search_vector: {
    // Elasticsearch-specific fields
    title_vector?: number[];
    description_vector?: number[];
    tags_vector?: number[];
    combined_vector?: number[];
  };

  @Column({ type: 'enum', enum: SearchIndexStatus, default: SearchIndexStatus.PENDING })
  @Index()
  status: SearchIndexStatus;

  @Column({ type: 'int', default: 0 })
  search_count: number; // Track how often this item is found in searches

  @Column({ type: 'int', default: 0 })
  click_count: number; // Track how often this item is clicked from search results

  @Column({ type: 'decimal', precision: 3, scale: 2, default: 0 })
  relevance_score: number; // Calculated relevance score

  @Column({ type: 'timestamp', nullable: true })
  last_searched_at: Date;

  @Column({ type: 'timestamp', nullable: true })
  last_clicked_at: Date;

  @Column({ type: 'uuid', nullable: true })
  @Index()
  created_by: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'created_by' })
  creator: User;

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;

  @Column({ type: 'timestamp', nullable: true })
  indexed_at: Date;

  @Column({ type: 'timestamp', nullable: true })
  expires_at: Date; // For temporary search indexes

  // Virtual fields
  get isExpired(): boolean {
    return this.expires_at && new Date() > this.expires_at;
  }

  get isActive(): boolean {
    return this.status === SearchIndexStatus.INDEXED && !this.isExpired;
  }

  get searchRank(): number {
    // Calculate search ranking based on multiple factors
    const baseScore = this.relevance_score || 0;
    const searchBoost = Math.log(this.search_count + 1) * 0.1;
    const clickBoost = Math.log(this.click_count + 1) * 0.2;
    const recencyBoost = this.isRecent() ? 0.1 : 0;
    
    return baseScore + searchBoost + clickBoost + recencyBoost;
  }

  isRecent(): boolean {
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
    return this.created_at > oneWeekAgo;
  }
}
