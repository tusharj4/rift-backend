import { 
  IsString, 
  IsNumber, 
  IsOptional, 
  IsEnum, 
  IsUUID, 
  IsArray, 
  IsBoolean, 
  IsObject, 
  ValidateNested, 
  IsEmail, 
  IsPhoneNumber, 
  Min, 
  Max, 
  ArrayMinSize,
  ArrayMaxSize
} from 'class-validator';
import { Type, Transform } from 'class-transformer';
import { OrderStatus, OrderType, ShippingStatus, PaymentStatus } from '../../database/entities/order.entity';

// Address DTOs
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

  @IsOptional()
  @IsString()
  landmark?: string;

  @IsOptional()
  @IsString()
  delivery_instructions?: string;
}

// Order Item DTO
export class OrderItemDto {
  @IsUUID()
  listing_id: string;

  @IsString()
  title: string;

  @IsString()
  description: string;

  @IsNumber()
  @Min(0.01)
  price: number;

  @IsOptional()
  @IsNumber()
  @Min(0.01)
  original_price?: number;

  @IsNumber()
  @Min(1)
  @Max(100)
  quantity: number;

  @IsNumber()
  @Min(0.01)
  total: number;

  @IsOptional()
  @IsString()
  image_url?: string;

  @IsUUID()
  seller_id: string;

  @IsString()
  seller_name: string;

  @IsString()
  seller_username: string;

  @IsString()
  category: string;

  @IsOptional()
  @IsString()
  brand?: string;

  @IsOptional()
  @IsString()
  size?: string;

  @IsOptional()
  @IsString()
  color?: string;

  @IsString()
  condition: string;

  @IsOptional()
  @IsString()
  sku?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  weight?: number;

  @IsOptional()
  @IsObject()
  dimensions?: {
    length: number;
    width: number;
    height: number;
    unit: string;
  };
}

// Shipping Details DTO
export class ShippingDetailsDto {
  @IsOptional()
  @IsString()
  carrier?: string;

  @IsOptional()
  @IsString()
  tracking_number?: string;

  @IsOptional()
  @IsString()
  tracking_url?: string;

  @IsOptional()
  @Type(() => Date)
  estimated_delivery?: Date;

  @IsOptional()
  @Type(() => Date)
  actual_delivery?: Date;

  @IsOptional()
  @IsString()
  shipping_method?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  package_weight?: number;

  @IsOptional()
  @IsObject()
  package_dimensions?: {
    length: number;
    width: number;
    height: number;
    unit: string;
  };

  @IsOptional()
  @IsNumber()
  @Min(0)
  insurance_value?: number;

  @IsOptional()
  @IsBoolean()
  signature_required?: boolean;
}

// Payment Details DTO
export class PaymentDetailsDto {
  @IsString()
  payment_method: string;

  @IsString()
  payment_gateway: string;

  @IsOptional()
  @IsString()
  transaction_id?: string;

  @IsOptional()
  @Type(() => Date)
  paid_at?: Date;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => Object)
  refund_details?: {
    refund_id: string;
    amount: number;
    reason: string;
    processed_at: Date;
  }[];
}

// Timeline Entry DTO
export class TimelineEntryDto {
  @IsEnum(OrderStatus)
  status: OrderStatus;

  @Type(() => Date)
  timestamp: Date;

  @IsOptional()
  @IsString()
  note?: string;

  @IsOptional()
  @IsString()
  updated_by?: string;
}

// Dispute Details DTO
export class DisputeDetailsDto {
  @IsString()
  reason: string;

  @IsString()
  description: string;

  @IsString()
  raised_by: string;

  @Type(() => Date)
  raised_at: Date;

  @IsEnum(['open', 'resolved', 'closed'])
  status: 'open' | 'resolved' | 'closed';

  @IsOptional()
  @IsString()
  resolution?: string;

  @IsOptional()
  @Type(() => Date)
  resolved_at?: Date;
}

// Create Order DTO
export class CreateOrderDto {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(50)
  @ValidateNested({ each: true })
  @Type(() => OrderItemDto)
  order_items: OrderItemDto[];

  @ValidateNested()
  @Type(() => AddressDto)
  billing_address: AddressDto;

  @ValidateNested()
  @Type(() => AddressDto)
  shipping_address: AddressDto;

  @IsOptional()
  @IsEnum(OrderType)
  order_type?: OrderType;

  @IsOptional()
  @IsNumber()
  @Min(0)
  shipping_cost?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  discount_amount?: number;

  @IsOptional()
  @IsString()
  customer_notes?: string;

  @IsOptional()
  @IsBoolean()
  is_gift?: boolean;

  @IsOptional()
  @IsString()
  gift_message?: string;

  @IsOptional()
  @IsBoolean()
  is_express?: boolean;

  @IsOptional()
  @IsObject()
  metadata?: {
    source?: string;
    user_agent?: string;
    ip_address?: string;
    referrer?: string;
    utm_source?: string;
    utm_medium?: string;
    utm_campaign?: string;
    [key: string]: any;
  };
}

// Update Order DTO
export class UpdateOrderDto {
  @IsOptional()
  @IsEnum(OrderStatus)
  status?: OrderStatus;

  @IsOptional()
  @IsEnum(ShippingStatus)
  shipping_status?: ShippingStatus;

  @IsOptional()
  @IsEnum(PaymentStatus)
  payment_status?: PaymentStatus;

  @IsOptional()
  @ValidateNested()
  @Type(() => ShippingDetailsDto)
  shipping_details?: ShippingDetailsDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => PaymentDetailsDto)
  payment_details?: PaymentDetailsDto;

  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  @IsString()
  cancellation_reason?: string;

  @IsOptional()
  @IsString()
  refund_reason?: string;

  @IsOptional()
  @IsBoolean()
  is_disputed?: boolean;

  @IsOptional()
  @ValidateNested()
  @Type(() => DisputeDetailsDto)
  dispute_details?: DisputeDetailsDto;
}

// Order Search DTO
export class OrderSearchDto {
  @IsOptional()
  @IsEnum(OrderStatus)
  status?: OrderStatus;

  @IsOptional()
  @IsEnum(OrderType)
  order_type?: OrderType;

  @IsOptional()
  @IsEnum(ShippingStatus)
  shipping_status?: ShippingStatus;

  @IsOptional()
  @IsEnum(PaymentStatus)
  payment_status?: PaymentStatus;

  @IsOptional()
  @IsString()
  order_number?: string;

  @IsOptional()
  @IsUUID()
  seller_id?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  min_amount?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  max_amount?: number;

  @IsOptional()
  @Type(() => Date)
  start_date?: Date;

  @IsOptional()
  @Type(() => Date)
  end_date?: Date;

  @IsOptional()
  @IsString()
  search?: string; // General search term

  @IsOptional()
  @IsBoolean()
  is_gift?: boolean;

  @IsOptional()
  @IsBoolean()
  is_express?: boolean;

  @IsOptional()
  @IsBoolean()
  is_disputed?: boolean;

  @IsOptional()
  @IsString()
  sort_by?: string; // order_number, created_at, total_amount, status

  @IsOptional()
  @IsEnum(['ASC', 'DESC'])
  sort_order?: 'ASC' | 'DESC';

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

// Order Response DTO
export class OrderResponseDto {
  id: string;
  order_number: string;
  formatted_order_number: string;
  status: OrderStatus;
  order_type: OrderType;
  shipping_status: ShippingStatus;
  payment_status: PaymentStatus;
  order_items: OrderItemDto[];
  subtotal: number;
  shipping_cost: number;
  tax_amount: number;
  platform_fee: number;
  discount_amount: number;
  total_amount: number;
  refund_amount: number;
  buyer_id: string;
  billing_address: AddressDto;
  shipping_address: AddressDto;
  sellers: {
    seller_id: string;
    seller_name: string;
    seller_username: string;
    seller_email: string;
    seller_phone?: string;
    items: string[];
    subtotal: number;
    shipping_cost: number;
    platform_fee: number;
    seller_total: number;
  }[];
  shipping_details?: ShippingDetailsDto;
  payment_id?: string;
  payment_details?: PaymentDetailsDto;
  timeline: TimelineEntryDto[];
  confirmed_at?: Date;
  shipped_at?: Date;
  delivered_at?: Date;
  cancelled_at?: Date;
  refunded_at?: Date;
  expires_at?: Date;
  notes?: string;
  customer_notes?: string;
  cancellation_reason?: string;
  refund_reason?: string;
  is_gift: boolean;
  gift_message?: string;
  is_express: boolean;
  is_international: boolean;
  requires_signature: boolean;
  is_disputed: boolean;
  dispute_details?: DisputeDetailsDto;
  metadata?: { [key: string]: any };
  is_test_order: boolean;
  is_deleted: boolean;
  retry_count: number;
  created_by: string;
  created_at: Date;
  updated_at: Date;
  
  // Virtual fields
  isActive: boolean;
  isCompleted: boolean;
  isCancelled: boolean;
  isRefunded: boolean;
  isDisputed: boolean;
  isExpired: boolean;
  canBeCancelled: boolean;
  canBeRefunded: boolean;
  totalItems: number;
  uniqueSellers: number;
  estimatedDelivery?: Date;
  trackingInfo: {
    carrier?: string;
    tracking_number?: string;
    tracking_url?: string;
  };
}

// Order Analytics DTO
export class OrderAnalyticsDto {
  total_orders: number;
  total_revenue: number;
  total_revenue_formatted: string;
  orders_by_status: { status: OrderStatus; count: number; revenue: number }[];
  orders_by_type: { type: OrderType; count: number; revenue: number }[];
  orders_by_payment_status: { status: PaymentStatus; count: number; revenue: number }[];
  orders_by_shipping_status: { status: ShippingStatus; count: number }[];
  monthly_order_trends: { month: string; orders: number; revenue: number }[];
  top_sellers: { seller_id: string; seller_name: string; orders: number; revenue: number }[];
  top_categories: { category: string; orders: number; revenue: number }[];
  average_order_value: number;
  average_order_value_formatted: string;
  completion_rate: number;
  cancellation_rate: number;
  refund_rate: number;
  dispute_rate: number;
  express_orders_percentage: number;
  gift_orders_percentage: number;
  international_orders_percentage: number;
  recent_orders: OrderResponseDto[];
  pending_orders: OrderResponseDto[];
  disputed_orders: OrderResponseDto[];
}

// Order Summary DTO (for lists)
export class OrderSummaryDto {
  id: string;
  order_number: string;
  formatted_order_number: string;
  status: OrderStatus;
  order_type: OrderType;
  shipping_status: ShippingStatus;
  payment_status: PaymentStatus;
  total_amount: number;
  total_items: number;
  unique_sellers: number;
  buyer_id: string;
  created_at: Date;
  updated_at: Date;
  is_gift: boolean;
  is_express: boolean;
  is_disputed: boolean;
  estimated_delivery?: Date;
  tracking_info: {
    carrier?: string;
    tracking_number?: string;
    tracking_url?: string;
  };
}

// Order Status Update DTO
export class OrderStatusUpdateDto {
  @IsEnum(OrderStatus)
  status: OrderStatus;

  @IsOptional()
  @IsString()
  note?: string;

  @IsOptional()
  @IsString()
  updated_by?: string;
}

// Order Cancellation DTO
export class OrderCancellationDto {
  @IsString()
  reason: string;

  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  @IsBoolean()
  refund_payment?: boolean;
}

// Order Refund DTO
export class OrderRefundDto {
  @IsNumber()
  @Min(0.01)
  refund_amount: number;

  @IsString()
  reason: string;

  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  @IsBoolean()
  partial_refund?: boolean;
}
