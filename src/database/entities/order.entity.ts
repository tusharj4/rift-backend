import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
  AfterLoad
} from 'typeorm';
import { User } from './user.entity';
import { Listing } from './listing.entity';
import { Payment } from './payment.entity';

export enum OrderStatus {
  PENDING = 'pending',
  CONFIRMED = 'confirmed',
  PROCESSING = 'processing',
  SHIPPED = 'shipped',
  DELIVERED = 'delivered',
  CANCELLED = 'cancelled',
  REFUNDED = 'refunded',
  DISPUTED = 'disputed',
  RESOLVED = 'resolved',
  COMPLETED = 'completed'
}

export enum OrderType {
  PURCHASE = 'purchase',
  RENTAL = 'rental',
  AUCTION = 'auction',
  PRE_ORDER = 'pre_order'
}

export enum ShippingStatus {
  PENDING = 'pending',
  PACKED = 'packed',
  SHIPPED = 'shipped',
  IN_TRANSIT = 'in_transit',
  OUT_FOR_DELIVERY = 'out_for_delivery',
  DELIVERED = 'delivered',
  FAILED_DELIVERY = 'failed_delivery',
  RETURNED = 'returned'
}

export enum PaymentStatus {
  PENDING = 'pending',
  PAID = 'paid',
  FAILED = 'failed',
  REFUNDED = 'refunded',
  PARTIALLY_REFUNDED = 'partially_refunded'
}

@Entity('orders')
export class Order {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true, nullable: false })
  @Index()
  order_number: string; // Human-readable order number like ORD-2024-001

  @Column({ type: 'enum', enum: OrderStatus, default: OrderStatus.PENDING })
  @Index()
  status: OrderStatus;

  @Column({ type: 'enum', enum: OrderType, default: OrderType.PURCHASE })
  order_type: OrderType;

  @Column({ type: 'enum', enum: ShippingStatus, default: ShippingStatus.PENDING })
  @Index()
  shipping_status: ShippingStatus;

  @Column({ type: 'enum', enum: PaymentStatus, default: PaymentStatus.PENDING })
  @Index()
  payment_status: PaymentStatus;

  // Order Items (JSONB for flexibility)
  @Column({ type: 'jsonb', nullable: false })
  order_items: {
    listing_id: string;
    title: string;
    description: string;
    price: number;
    original_price?: number;
    quantity: number;
    total: number;
    image_url?: string;
    seller_id: string;
    seller_name: string;
    seller_username: string;
    category: string;
    brand?: string;
    size?: string;
    color?: string;
    condition: string;
    sku?: string;
    weight?: number;
    dimensions?: {
      length: number;
      width: number;
      height: number;
      unit: string;
    };
  }[];

  // Pricing Details
  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: false })
  subtotal: number; // Sum of all item totals

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  shipping_cost: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  tax_amount: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  platform_fee: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  discount_amount: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: false })
  total_amount: number; // subtotal + shipping + tax + platform_fee - discount

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  refund_amount: number;

  // Customer Information
  @Column({ type: 'uuid', nullable: false })
  @Index()
  buyer_id: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'buyer_id' })
  buyer: User;

  @Column({ type: 'jsonb', nullable: false })
  billing_address: {
    name: string;
    email: string;
    phone: string;
    address_line_1: string;
    address_line_2?: string;
    city: string;
    state: string;
    postal_code: string;
    country: string;
    landmark?: string;
  };

  @Column({ type: 'jsonb', nullable: false })
  shipping_address: {
    name: string;
    email: string;
    phone: string;
    address_line_1: string;
    address_line_2?: string;
    city: string;
    state: string;
    postal_code: string;
    country: string;
    landmark?: string;
    delivery_instructions?: string;
  };

  // Seller Information (for multi-seller orders)
  @Column({ type: 'jsonb', nullable: true })
  sellers: {
    seller_id: string;
    seller_name: string;
    seller_username: string;
    seller_email: string;
    seller_phone?: string;
    items: string[]; // Array of item IDs from this seller
    subtotal: number;
    shipping_cost: number;
    platform_fee: number;
    seller_total: number; // Amount seller receives
  }[];

  // Shipping Information
  @Column({ type: 'jsonb', nullable: true })
  shipping_details: {
    carrier?: string;
    tracking_number?: string;
    tracking_url?: string;
    estimated_delivery?: Date;
    actual_delivery?: Date;
    shipping_method?: string;
    package_weight?: number;
    package_dimensions?: {
      length: number;
      width: number;
      height: number;
      unit: string;
    };
    insurance_value?: number;
    signature_required?: boolean;
  };

  // Payment Information
  @Column({ type: 'uuid', nullable: true })
  @Index()
  payment_id: string;

  @ManyToOne(() => Payment, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'payment_id' })
  payment: Payment;

  @Column({ type: 'jsonb', nullable: true })
  payment_details: {
    payment_method: string;
    payment_gateway: string;
    transaction_id?: string;
    paid_at?: Date;
    refund_details?: {
      refund_id: string;
      amount: number;
      reason: string;
      processed_at: Date;
    }[];
  };

  // Order Timeline
  @Column({ type: 'jsonb', nullable: true })
  timeline: {
    status: OrderStatus;
    timestamp: Date;
    note?: string;
    updated_by?: string;
  }[];

  // Important Dates
  @Column({ type: 'timestamp', nullable: true })
  confirmed_at: Date;

  @Column({ type: 'timestamp', nullable: true })
  shipped_at: Date;

  @Column({ type: 'timestamp', nullable: true })
  delivered_at: Date;

  @Column({ type: 'timestamp', nullable: true })
  cancelled_at: Date;

  @Column({ type: 'timestamp', nullable: true })
  refunded_at: Date;

  @Column({ type: 'timestamp', nullable: true })
  expires_at: Date; // For time-sensitive orders

  // Order Notes and Communication
  @Column({ type: 'text', nullable: true })
  notes: string; // Internal notes

  @Column({ type: 'text', nullable: true })
  customer_notes: string; // Customer notes

  @Column({ type: 'text', nullable: true })
  cancellation_reason: string;

  @Column({ type: 'text', nullable: true })
  refund_reason: string;

  // Flags and Metadata
  @Column({ default: false })
  is_gift: boolean;

  @Column({ type: 'text', nullable: true })
  gift_message: string;

  @Column({ default: false })
  is_express: boolean;

  @Column({ default: false })
  is_international: boolean;

  @Column({ default: false })
  requires_signature: boolean;

  @Column({ default: false })
  is_disputed: boolean;

  @Column({ type: 'jsonb', nullable: true })
  dispute_details: {
    reason: string;
    description: string;
    raised_by: string;
    raised_at: Date;
    status: 'open' | 'resolved' | 'closed';
    resolution?: string;
    resolved_at?: Date;
  };

  @Column({ type: 'jsonb', nullable: true })
  metadata: {
    source: string; // web, mobile, api
    user_agent?: string;
    ip_address?: string;
    referrer?: string;
    utm_source?: string;
    utm_medium?: string;
    utm_campaign?: string;
    [key: string]: any;
  };

  // System Fields
  @Column({ default: false })
  is_test_order: boolean;

  @Column({ default: false })
  is_deleted: boolean;

  @Column({ type: 'int', default: 0 })
  retry_count: number;

  @Column({ type: 'uuid', nullable: false })
  @Index()
  created_by: string; // Usually same as buyer_id, but could be admin

  @CreateDateColumn()
  @Index()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;

  // Virtual Fields for Computed Values
  get isActive(): boolean {
    return !this.is_deleted && !this.is_test_order;
  }

  get isCompleted(): boolean {
    return this.status === OrderStatus.COMPLETED || this.status === OrderStatus.DELIVERED;
  }

  get isCancelled(): boolean {
    return this.status === OrderStatus.CANCELLED;
  }

  get isRefunded(): boolean {
    return this.status === OrderStatus.REFUNDED || this.payment_status === PaymentStatus.REFUNDED;
  }

  get isDisputed(): boolean {
    return this.is_disputed || this.status === OrderStatus.DISPUTED;
  }

  get isExpired(): boolean {
    return this.expires_at ? new Date() > this.expires_at : false;
  }

  get canBeCancelled(): boolean {
    return [OrderStatus.PENDING, OrderStatus.CONFIRMED, OrderStatus.PROCESSING].includes(this.status);
  }

  get canBeRefunded(): boolean {
    return this.payment_status === PaymentStatus.PAID && 
           [OrderStatus.CONFIRMED, OrderStatus.PROCESSING, OrderStatus.SHIPPED, OrderStatus.DELIVERED].includes(this.status);
  }

  get formattedOrderNumber(): string {
    return `ORD-${this.order_number}`;
  }

  get totalItems(): number {
    return this.order_items.reduce((sum, item) => sum + item.quantity, 0);
  }

  get uniqueSellers(): number {
    return new Set(this.order_items.map(item => item.seller_id)).size;
  }

  get estimatedDelivery(): Date | null {
    return this.shipping_details?.estimated_delivery || null;
  }

  get trackingInfo(): { carrier?: string; tracking_number?: string; tracking_url?: string } {
    return {
      carrier: this.shipping_details?.carrier,
      tracking_number: this.shipping_details?.tracking_number,
      tracking_url: this.shipping_details?.tracking_url
    };
  }

  @AfterLoad()
  setComputedFields() {
    // Set any computed fields that need to be calculated after loading
    this.is_disputed = this.is_disputed || this.status === OrderStatus.DISPUTED;
  }
}
