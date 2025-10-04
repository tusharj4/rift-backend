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
import { User } from '../../database/entities/user.entity';
import { Review } from './review.entity';

export enum ResponseType {
  SELLER_RESPONSE = 'seller_response',
  BUYER_RESPONSE = 'buyer_response',
  ADMIN_RESPONSE = 'admin_response',
  MODERATOR_RESPONSE = 'moderator_response'
}

@Entity('review_responses')
export class ReviewResponse {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid', nullable: false })
  @Index()
  review_id: string;

  @ManyToOne(() => Review, review => review.responses, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'review_id' })
  review: Review;

  @Column({ type: 'uuid', nullable: false })
  @Index()
  responder_id: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'responder_id' })
  responder: User;

  @Column({ type: 'enum', enum: ResponseType, nullable: false })
  @Index()
  type: ResponseType;

  @Column({ type: 'text', nullable: false })
  content: string;

  @Column({ type: 'jsonb', nullable: true })
  media_urls: string[]; // URLs to images/videos attached to response

  @Column({ type: 'boolean', default: false })
  is_public: boolean; // Whether this response is visible to all users

  @Column({ type: 'boolean', default: false })
  is_pinned: boolean; // Whether this response is pinned to the top

  @Column({ type: 'int', default: 0 })
  helpful_count: number; // Number of users who found this response helpful

  @Column({ type: 'jsonb', nullable: true })
  metadata: {
    device_type?: 'mobile' | 'tablet' | 'desktop';
    ip_address?: string;
    user_agent?: string;
    [key: string]: any;
  };

  @CreateDateColumn()
  @Index()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;

  // Virtual fields
  get isRecent(): boolean {
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
    return this.created_at > oneWeekAgo;
  }

  get canBeEdited(): boolean {
    const oneDayAgo = new Date();
    oneDayAgo.setDate(oneDayAgo.getDate() - 1);
    return this.created_at > oneDayAgo;
  }
}
