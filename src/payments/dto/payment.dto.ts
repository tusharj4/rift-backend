import { IsString, IsNumber, IsOptional, IsEnum, IsArray, IsBoolean, IsEmail, IsPhoneNumber, Min, Max, ValidateNested, IsObject, IsUUID } from 'class-validator';
import { Type } from 'class-transformer';
import { PaymentStatus, PaymentMethod, PaymentGateway } from '../../database/entities/payment.entity';

export class AddressDto {
  @IsString()
  name: string;

  @IsEmail()
  email: string;

  @IsString()
  phone: string;

  @IsString()
  address_line_1: string;

  @IsOptional()
  @IsString()
  address_line_2?: string;

  @IsString()
  city: string;

  @IsString()
  state: string;

  @IsString()
  postal_code: string;

  @IsString()
  country: string;
}

export class OrderItemDto {
  @IsUUID()
  listing_id: string;

  @IsString()
  title: string;

  @IsNumber()
  @Min(0)
  price: number;

  @IsNumber()
  @Min(1)
  quantity: number;

  @IsNumber()
  @Min(0)
  total: number;

  @IsUUID()
  seller_id: string;

  @IsString()
  seller_name: string;
}

export class CreatePaymentDto {
  @IsNumber()
  @Min(1)
  amount: number;

  @IsOptional()
  @IsString()
  currency?: string;

  @IsEnum(PaymentMethod)
  payment_method: PaymentMethod;

  @IsOptional()
  @IsEnum(PaymentGateway)
  gateway?: PaymentGateway;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => OrderItemDto)
  order_items: OrderItemDto[];

  @ValidateNested()
  @Type(() => AddressDto)
  billing_address: AddressDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => AddressDto)
  shipping_address?: AddressDto;

  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}

export class RazorpayOrderDto {
  @IsNumber()
  @Min(1)
  amount: number;

  @IsOptional()
  @IsString()
  currency?: string;

  @IsOptional()
  @IsString()
  receipt?: string;

  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  @IsNumber()
  @Min(60)
  @Max(1800)
  payment_capture?: number;
}

export class VerifyPaymentDto {
  @IsString()
  razorpay_payment_id: string;

  @IsString()
  razorpay_order_id: string;

  @IsString()
  razorpay_signature: string;
}

export class RefundPaymentDto {
  @IsNumber()
  @Min(1)
  refund_amount: number;

  @IsString()
  refund_reason: string;

  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  @IsBoolean()
  notify_customer?: boolean;
}

export class PaymentResponseDto {
  id: string;
  razorpay_payment_id: string;
  razorpay_order_id?: string;
  status: PaymentStatus;
  payment_method: PaymentMethod;
  gateway: PaymentGateway;
  amount: number;
  currency: string;
  gateway_fee?: number;
  platform_fee?: number;
  tax_amount?: number;
  refund_amount?: number;
  payment_details?: {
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
  billing_address?: {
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
  shipping_address?: {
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
  order_items?: {
    listing_id: string;
    title: string;
    price: number;
    quantity: number;
    total: number;
    seller_id: string;
    seller_name: string;
  }[];
  refund_details?: {
    refund_id: string;
    refund_amount: number;
    refund_reason: string;
    refund_status: string;
    refund_date: Date;
    gateway_refund_id?: string;
  }[];
  metadata?: Record<string, any>;
  paid_at?: Date;
  failed_at?: Date;
  refunded_at?: Date;
  expires_at?: Date;
  failure_reason?: string;
  notes?: string;
  is_test_payment: boolean;
  user_id: string;
  created_at: Date;
  updated_at: Date;

  // Computed fields
  totalAmount: number;
  netAmount: number;
  isSuccessful: boolean;
  isFailed: boolean;
  isPending: boolean;
  isRefunded: boolean;
  isExpired: boolean;
  refundPercentage: number;
  formattedAmount: string;
  formattedTotalAmount: string;
  paymentMethodDisplay: string;
  statusDisplay: string;
}

export class PaymentSearchDto {
  @IsOptional()
  @IsEnum(PaymentStatus)
  status?: PaymentStatus;

  @IsOptional()
  @IsEnum(PaymentMethod)
  payment_method?: PaymentMethod;

  @IsOptional()
  @IsEnum(PaymentGateway)
  gateway?: PaymentGateway;

  @IsOptional()
  @IsNumber()
  @Min(0)
  min_amount?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  max_amount?: number;

  @IsOptional()
  @IsString()
  currency?: string;

  @IsOptional()
  @IsString()
  sort_by?: 'created_at' | 'updated_at' | 'amount' | 'paid_at';

  @IsOptional()
  @IsString()
  sort_order?: 'asc' | 'desc';

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(100)
  limit?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  offset?: number;
}

export class PaymentAnalyticsDto {
  total_payments: number;
  total_amount: number;
  total_amount_formatted: string;
  successful_payments: number;
  failed_payments: number;
  pending_payments: number;
  refunded_payments: number;
  success_rate: number;
  average_payment_amount: number;
  payments_by_method: Record<PaymentMethod, number>;
  payments_by_status: Record<PaymentStatus, number>;
  payments_by_gateway: Record<PaymentGateway, number>;
  monthly_payments: Array<{
    month: string;
    count: number;
    total_amount: number;
  }>;
  top_payment_methods: Array<{
    method: PaymentMethod;
    count: number;
    total_amount: number;
  }>;
  refund_analytics: {
    total_refunds: number;
    total_refund_amount: number;
    refund_rate: number;
    average_refund_amount: number;
  };
}

export class RazorpayWebhookDto {
  @IsString()
  event: string;

  @IsObject()
  payload: {
    payment: {
      entity: {
        id: string;
        amount: number;
        currency: string;
        status: string;
        method: string;
        description?: string;
        [key: string]: any;
      };
    };
    order?: {
      entity: {
        id: string;
        amount: number;
        currency: string;
        status: string;
        [key: string]: any;
      };
    };
    [key: string]: any;
  };

  @IsString()
  created_at: string;
}
