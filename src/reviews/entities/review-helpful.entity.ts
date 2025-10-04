import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index,
  ManyToOne,
  JoinColumn,
  Unique
} from 'typeorm';
import { User } from '../../database/entities/user.entity';
import { Review } from './review.entity';

@Entity('review_helpful')
@Unique(['user_id', 'review_id'])
export class ReviewHelpful {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid', nullable: false })
  @Index()
  user_id: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ type: 'uuid', nullable: false })
  @Index()
  review_id: string;

  @ManyToOne(() => Review, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'review_id' })
  review: Review;

  @Column({ type: 'boolean', nullable: false })
  is_helpful: boolean; // true for helpful, false for not helpful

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
}
