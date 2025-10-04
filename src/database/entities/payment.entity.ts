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

export enum PaymentStatus {
  PENDING = 'pending',
  PROCESSING = 'processing',
  SUCCESS = 'success',
  FAILED = 'failed',
  CANCELLED = 'cancelled',
  REFUNDED = 'refunded',
  PARTIALLY_REFUNDED = 'partially_refunded'
}

export enum PaymentMethod {
  RAZORPAY = 'razorpay',
  UPI = 'upi',
  CARD = 'card',
  NET_BANKING = 'net_banking',
  WALLET = 'wallet',
  EMI = 'emi',
  COD = 'cod'
}

export enum PaymentGateway {
  RAZORPAY = 'razorpay',
  STRIPE = 'stripe',
  PAYU = 'payu',
  CASHFREE = 'cashfree'
}

@Entity('payments')
export class Payment {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ nullable: false })
  @Index()
  razorpay_payment_id: string;

  @Column({ nullable: true })
  razorpay_order_id: string;

  @Column({ nullable: true })
  razorpay_signature: string;

  @Column({ type: 'enum', enum: PaymentStatus, default: PaymentStatus.PENDING })
  @Index()
  status: PaymentStatus;

  @Column({ type: 'enum', enum: PaymentMethod, nullable: false })
  @Index()
  payment_method: PaymentMethod;

  @Column({ type: 'enum', enum: PaymentGateway, default: PaymentGateway.RAZORPAY })
  @Index()
  gateway: PaymentGateway;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: false })
  amount: number;

  @Column({ type: 'varchar', length: 3, default: 'INR' })
  currency: string;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  gateway_fee: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  platform_fee: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  tax_amount: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  refund_amount: number;

  @Column({ type: 'jsonb', nullable: true })
  payment_details: {
    card_last4?: string;
    card_brand?: string;
    card_type?: string;
    bank_name?: string;
    wallet_name?: string;
    upi_id?: string;
    vpa?: string;
    emi_tenure?: number;
    emi_interest_rate?: number;
    [key: string]: any;
  };

  @Column({ type: 'jsonb', nullable: true })
  gateway_response: {
    raw_response?: any;
    gateway_transaction_id?: string;
    gateway_reference_id?: string;
    gateway_status?: string;
    gateway_message?: string;
    gateway_error_code?: string;
    gateway_error_description?: string;
    [key: string]: any;
  };

  @Column({ type: 'jsonb', nullable: true })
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
  };

  @Column({ type: 'jsonb', nullable: true })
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
  };

  @Column({ type: 'jsonb', nullable: true })
  order_items: {
    listing_id: string;
    title: string;
    price: number;
    quantity: number;
    total: number;
    seller_id: string;
    seller_name: string;
  }[];

  @Column({ type: 'jsonb', nullable: true })
  refund_details: {
    refund_id: string;
    refund_amount: number;
    refund_reason: string;
    refund_status: string;
    refund_date: Date;
    gateway_refund_id?: string;
  }[];

  @Column({ type: 'jsonb', nullable: true })
  metadata: {
    order_id?: string;
    listing_id?: string;
    seller_id?: string;
    buyer_id?: string;
    platform_fee_percentage?: number;
    tax_percentage?: number;
    discount_amount?: number;
    coupon_code?: string;
    referral_code?: string;
    [key: string]: any;
  };

  @Column({ type: 'jsonb', nullable: true })
  webhook_data: {
    event_type: string;
    received_at: Date;
    processed: boolean;
    raw_payload: any;
  };

  @Column({ type: 'timestamp', nullable: true })
  @Index()
  paid_at: Date;

  @Column({ type: 'timestamp', nullable: true })
  @Index()
  failed_at: Date;

  @Column({ type: 'timestamp', nullable: true })
  @Index()
  refunded_at: Date;

  @Column({ type: 'timestamp', nullable: true })
  @Index()
  expires_at: Date;

  @Column({ type: 'text', nullable: true })
  failure_reason: string;

  @Column({ type: 'text', nullable: true })
  notes: string;

  @Column({ type: 'boolean', default: false })
  is_test_payment: boolean;

  @Column({ type: 'boolean', default: false })
  is_webhook_processed: boolean;

  @Column({ type: 'int', default: 0 })
  retry_count: number;

  @Column({ type: 'uuid', nullable: false })
  @Index()
  user_id: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @CreateDateColumn()
  @Index()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;

  // Virtual fields for computed values
  get totalAmount(): number {
    return this.amount + (this.gateway_fee || 0) + (this.platform_fee || 0) + (this.tax_amount || 0);
  }

  get netAmount(): number {
    return this.amount - (this.platform_fee || 0);
  }

  get isSuccessful(): boolean {
    return this.status === PaymentStatus.SUCCESS;
  }

  get isFailed(): boolean {
    return this.status === PaymentStatus.FAILED;
  }

  get isPending(): boolean {
    return this.status === PaymentStatus.PENDING;
  }

  get isRefunded(): boolean {
    return this.status === PaymentStatus.REFUNDED || this.status === PaymentStatus.PARTIALLY_REFUNDED;
  }

  get isExpired(): boolean {
    return this.expires_at ? new Date() > this.expires_at : false;
  }

  get refundPercentage(): number {
    if (this.amount === 0) return 0;
    return Math.round(((this.refund_amount || 0) / this.amount) * 100);
  }

  get formattedAmount(): string {
    return `₹${this.amount.toFixed(2)}`;
  }

  get formattedTotalAmount(): string {
    return `₹${this.totalAmount.toFixed(2)}`;
  }

  get paymentMethodDisplay(): string {
    const methodMap = {
      [PaymentMethod.RAZORPAY]: 'Razorpay',
      [PaymentMethod.UPI]: 'UPI',
      [PaymentMethod.CARD]: 'Card',
      [PaymentMethod.NET_BANKING]: 'Net Banking',
      [PaymentMethod.WALLET]: 'Wallet',
      [PaymentMethod.EMI]: 'EMI',
      [PaymentMethod.COD]: 'Cash on Delivery'
    };
    return methodMap[this.payment_method] || this.payment_method;
  }

  get statusDisplay(): string {
    const statusMap = {
      [PaymentStatus.PENDING]: 'Pending',
      [PaymentStatus.PROCESSING]: 'Processing',
      [PaymentStatus.SUCCESS]: 'Success',
      [PaymentStatus.FAILED]: 'Failed',
      [PaymentStatus.CANCELLED]: 'Cancelled',
      [PaymentStatus.REFUNDED]: 'Refunded',
      [PaymentStatus.PARTIALLY_REFUNDED]: 'Partially Refunded'
    };
    return statusMap[this.status] || this.status;
  }
}
