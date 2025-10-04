import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index
} from 'typeorm';

export enum SearchEventType {
  SEARCH_QUERY = 'search_query',
  SEARCH_RESULT_CLICK = 'search_result_click',
  SEARCH_FILTER_APPLIED = 'search_filter_applied',
  SEARCH_SUGGESTION_CLICK = 'search_suggestion_click',
  SEARCH_NO_RESULTS = 'search_no_results',
  SEARCH_REFINEMENT = 'search_refinement'
}

@Entity('search_analytics')
export class SearchAnalytics {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid', nullable: false })
  @Index()
  user_id: string;

  @Column({ type: 'enum', enum: SearchEventType, nullable: false })
  @Index()
  event_type: SearchEventType;

  @Column({ type: 'text', nullable: true })
  search_query: string;

  @Column({ type: 'jsonb', nullable: true })
  search_filters: {
    category?: string;
    price_min?: number;
    price_max?: number;
    condition?: string;
    location?: string;
    seller_rating?: number;
    brand?: string;
    size?: string;
    color?: string;
    [key: string]: any;
  };

  @Column({ type: 'jsonb', nullable: true })
  search_results: {
    total_results: number;
    results_returned: number;
    search_time_ms: number;
    result_ids: string[];
  };

  @Column({ type: 'jsonb', nullable: true })
  context: {
    user_agent?: string;
    ip_address?: string;
    referrer?: string;
    session_id?: string;
    device_type?: 'mobile' | 'tablet' | 'desktop';
    location?: {
      city: string;
      state: string;
      country: string;
    };
  };

  @Column({ type: 'uuid', nullable: true })
  @Index()
  clicked_result_id: string;

  @Column({ type: 'int', nullable: true })
  clicked_result_position: number;

  @Column({ type: 'text', nullable: true })
  suggestion_text: string;

  @Column({ type: 'int', nullable: true })
  suggestion_position: number;

  @Column({ type: 'jsonb', nullable: true })
  refinement_details: {
    previous_query: string;
    new_query: string;
    added_filters: string[];
    removed_filters: string[];
  };

  @Column({ type: 'decimal', precision: 5, scale: 2, nullable: true })
  search_latency_ms: number;

  @Column({ type: 'boolean', default: false })
  is_successful: boolean; // Whether the search returned results

  @Column({ type: 'int', default: 0 })
  result_count: number;

  @CreateDateColumn()
  @Index()
  created_at: Date;

  @Column({ type: 'timestamp', nullable: true })
  @Index()
  event_timestamp: Date;

  // Virtual fields for analytics
  get isMobile(): boolean {
    return this.context?.device_type === 'mobile';
  }

  get hasResults(): boolean {
    return this.result_count > 0;
  }

  get searchDuration(): number {
    return this.search_latency_ms || 0;
  }
}
