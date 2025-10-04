import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { User } from './user.entity';

@Entity('profiles')
export class Profile {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true, nullable: false })
  @Index()
  username: string;

  @Column({ type: 'text', nullable: true })
  bio: string;

  @Column({ nullable: true })
  profile_image_url: string;

  @Column({ nullable: true })
  cover_image_url: string;

  @Column({ type: 'jsonb', nullable: true })
  social_links: {
    instagram?: string;
    twitter?: string;
    linkedin?: string;
    website?: string;
  };

  @Column({ type: 'jsonb', nullable: true })
  preferences: {
    notifications_enabled: boolean;
    email_marketing: boolean;
    push_notifications: boolean;
    language: string;
    currency: string;
  };

  @Column({ type: 'jsonb', nullable: true })
  location: {
    city?: string;
    state?: string;
    country?: string;
    postal_code?: string;
  };

  @Column({ type: 'date', nullable: true })
  date_of_birth: Date;

  @Column({ nullable: true })
  gender: string;

  @Column({ type: 'jsonb', nullable: true })
  style_preferences: {
    favorite_categories: string[];
    preferred_brands: string[];
    size_preferences: Record<string, string>;
    color_preferences: string[];
  };

  @Column({ default: 0 })
  followers_count: number;

  @Column({ default: 0 })
  following_count: number;

  @Column({ default: 0 })
  listings_count: number;

  @Column({ default: 0 })
  sold_items_count: number;

  @Column({ type: 'decimal', precision: 3, scale: 2, default: 0 })
  rating: number;

  @Column({ default: false })
  is_verified_seller: boolean;

  @Column({ default: false })
  is_featured_seller: boolean;

  @Column({ type: 'timestamp', nullable: true })
  last_active_at: Date;

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;

  // Relationship with User
  @OneToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ type: 'uuid', nullable: false })
  user_id: string;
}
