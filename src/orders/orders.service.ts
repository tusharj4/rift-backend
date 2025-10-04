import { Injectable, NotFoundException, BadRequestException, InternalServerErrorException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In, Between, Like, IsNull, Not } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { Order, OrderStatus, OrderType, ShippingStatus, PaymentStatus } from '../database/entities/order.entity';
import { User } from '../database/entities/user.entity';
import { Listing } from '../database/entities/listing.entity';
import { Payment } from '../database/entities/payment.entity';
import { Profile } from '../database/entities/profile.entity';
import {
  CreateOrderDto,
  UpdateOrderDto,
  OrderSearchDto,
  OrderResponseDto,
  OrderAnalyticsDto,
  OrderSummaryDto,
  OrderStatusUpdateDto,
  OrderCancellationDto,
  OrderRefundDto
} from './dto/order.dto';

@Injectable()
export class OrdersService {
  constructor(
    @InjectRepository(Order)
    private readonly orderRepository: Repository<Order>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Listing)
    private readonly listingRepository: Repository<Listing>,
    @InjectRepository(Payment)
    private readonly paymentRepository: Repository<Payment>,
    @InjectRepository(Profile)
    private readonly profileRepository: Repository<Profile>,
    private readonly configService: ConfigService,
  ) {}

  async createOrder(createOrderDto: CreateOrderDto, buyerId: string): Promise<OrderResponseDto> {
    // Validate buyer exists
    const buyer = await this.userRepository.findOne({ where: { id: buyerId } });
    if (!buyer) {
      throw new NotFoundException('Buyer not found');
    }

    // Validate and fetch listings
    const listingIds = createOrderDto.order_items.map(item => item.listing_id);
    const listings = await this.listingRepository.find({
      where: { id: In(listingIds) },
      relations: ['seller']
    });

    if (listings.length !== listingIds.length) {
      throw new BadRequestException('One or more listings not found');
    }

    // Validate listings are available for purchase
    for (const listing of listings) {
      if (listing.status !== 'active') {
        throw new BadRequestException(`Listing ${listing.title} is not available for purchase`);
      }
      if (listing.isExpired) {
        throw new BadRequestException(`Listing ${listing.title} has expired`);
      }
    }

    // Generate order number
    const orderNumber = await this.generateOrderNumber();

    // Calculate pricing
    const pricing = this.calculateOrderPricing(createOrderDto.order_items, createOrderDto.shipping_cost || 0, createOrderDto.discount_amount || 0);

    // Prepare seller information
    const sellers = this.prepareSellerInformation(createOrderDto.order_items, listings);

    // Create order
    const order = this.orderRepository.create({
      order_number: orderNumber,
      status: OrderStatus.PENDING,
      order_type: createOrderDto.order_type || OrderType.PURCHASE,
      shipping_status: ShippingStatus.PENDING,
      payment_status: PaymentStatus.PENDING,
      order_items: createOrderDto.order_items,
      subtotal: pricing.subtotal,
      shipping_cost: pricing.shipping_cost,
      tax_amount: pricing.tax_amount,
      platform_fee: pricing.platform_fee,
      discount_amount: pricing.discount_amount,
      total_amount: pricing.total_amount,
      refund_amount: 0,
      buyer_id: buyerId,
      billing_address: createOrderDto.billing_address,
      shipping_address: createOrderDto.shipping_address,
      sellers: sellers,
      timeline: [{
        status: OrderStatus.PENDING,
        timestamp: new Date(),
        note: 'Order created',
        updated_by: buyerId
      }],
      notes: '',
      customer_notes: createOrderDto.customer_notes,
      is_gift: createOrderDto.is_gift || false,
      gift_message: createOrderDto.gift_message,
      is_express: createOrderDto.is_express || false,
      is_international: this.isInternationalOrder(createOrderDto.shipping_address),
      requires_signature: this.requiresSignature(pricing.total_amount),
      is_disputed: false,
      metadata: createOrderDto.metadata || {},
      is_test_order: this.configService.get('NODE_ENV') === 'test',
      is_deleted: false,
      retry_count: 0,
      created_by: buyerId,
    });

    const savedOrder = await this.orderRepository.save(order);

    // Update listing engagement metrics
    await this.updateListingMetrics(listingIds);

    return this.mapToResponseDto(savedOrder);
  }

  async getOrderById(orderId: string, userId: string): Promise<OrderResponseDto> {
    const order = await this.orderRepository.findOne({
      where: { id: orderId },
      relations: ['buyer', 'payment']
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    // Check if user has access to this order
    if (order.buyer_id !== userId && !this.isSellerForOrder(order, userId)) {
      throw new ForbiddenException('Access denied to this order');
    }

    return this.mapToResponseDto(order);
  }

  async getMyOrders(userId: string, searchDto: OrderSearchDto): Promise<OrderSummaryDto[]> {
    const queryBuilder = this.orderRepository
      .createQueryBuilder('order')
      .where('order.buyer_id = :userId', { userId })
      .andWhere('order.is_deleted = false');

    this.applySearchFilters(queryBuilder, searchDto);

    const orders = await queryBuilder
      .orderBy(`order.${searchDto.sort_by || 'created_at'}`, searchDto.sort_order || 'DESC')
      .limit(searchDto.limit || 20)
      .offset(searchDto.offset || 0)
      .getMany();

    return orders.map(order => this.mapToSummaryDto(order));
  }

  async getSellerOrders(sellerId: string, searchDto: OrderSearchDto): Promise<OrderSummaryDto[]> {
    const queryBuilder = this.orderRepository
      .createQueryBuilder('order')
      .where('order.sellers @> :sellerFilter', { 
        sellerFilter: JSON.stringify([{ seller_id: sellerId }]) 
      })
      .andWhere('order.is_deleted = false');

    this.applySearchFilters(queryBuilder, searchDto);

    const orders = await queryBuilder
      .orderBy(`order.${searchDto.sort_by || 'created_at'}`, searchDto.sort_order || 'DESC')
      .limit(searchDto.limit || 20)
      .offset(searchDto.offset || 0)
      .getMany();

    return orders.map(order => this.mapToSummaryDto(order));
  }

  async updateOrderStatus(orderId: string, statusUpdateDto: OrderStatusUpdateDto, userId: string): Promise<OrderResponseDto> {
    const order = await this.orderRepository.findOne({ where: { id: orderId } });
    if (!order) {
      throw new NotFoundException('Order not found');
    }

    // Validate status transition
    if (!this.isValidStatusTransition(order.status, statusUpdateDto.status)) {
      throw new BadRequestException(`Invalid status transition from ${order.status} to ${statusUpdateDto.status}`);
    }

    // Update order
    const updateData: Partial<Order> = {
      status: statusUpdateDto.status,
      timeline: [
        ...order.timeline,
        {
          status: statusUpdateDto.status,
          timestamp: new Date(),
          note: statusUpdateDto.note,
          updated_by: statusUpdateDto.updated_by || userId
        }
      ]
    };

    // Set specific timestamps based on status
    switch (statusUpdateDto.status) {
      case OrderStatus.CONFIRMED:
        updateData.confirmed_at = new Date();
        break;
      case OrderStatus.SHIPPED:
        updateData.shipped_at = new Date();
        updateData.shipping_status = ShippingStatus.SHIPPED;
        break;
      case OrderStatus.DELIVERED:
        updateData.delivered_at = new Date();
        updateData.shipping_status = ShippingStatus.DELIVERED;
        break;
      case OrderStatus.CANCELLED:
        updateData.cancelled_at = new Date();
        break;
      case OrderStatus.REFUNDED:
        updateData.refunded_at = new Date();
        break;
    }

    await this.orderRepository.update(orderId, updateData);

    const updatedOrder = await this.orderRepository.findOne({ where: { id: orderId } });
    return this.mapToResponseDto(updatedOrder);
  }

  async cancelOrder(orderId: string, cancellationDto: OrderCancellationDto, userId: string): Promise<OrderResponseDto> {
    const order = await this.orderRepository.findOne({ where: { id: orderId } });
    if (!order) {
      throw new NotFoundException('Order not found');
    }

    // Check if user can cancel this order
    if (order.buyer_id !== userId) {
      throw new ForbiddenException('Only the buyer can cancel this order');
    }

    if (!order.canBeCancelled) {
      throw new BadRequestException('This order cannot be cancelled');
    }

    // Update order
    await this.orderRepository.update(orderId, {
      status: OrderStatus.CANCELLED,
      cancellation_reason: cancellationDto.reason,
      notes: cancellationDto.notes,
      cancelled_at: new Date(),
      timeline: [
        ...order.timeline,
        {
          status: OrderStatus.CANCELLED,
          timestamp: new Date(),
          note: `Order cancelled: ${cancellationDto.reason}`,
          updated_by: userId
        }
      ]
    });

    // Process refund if requested
    if (cancellationDto.refund_payment && order.payment_id) {
      // This would integrate with the payment service for refund processing
      // For now, we'll just update the payment status
      await this.paymentRepository.update(order.payment_id, {
        status: 'refunded' as any
      });
    }

    const updatedOrder = await this.orderRepository.findOne({ where: { id: orderId } });
    return this.mapToResponseDto(updatedOrder);
  }

  async processRefund(orderId: string, refundDto: OrderRefundDto, userId: string): Promise<OrderResponseDto> {
    const order = await this.orderRepository.findOne({ where: { id: orderId } });
    if (!order) {
      throw new NotFoundException('Order not found');
    }

    if (!order.canBeRefunded) {
      throw new BadRequestException('This order cannot be refunded');
    }

    if (refundDto.refund_amount > order.total_amount) {
      throw new BadRequestException('Refund amount cannot exceed order total');
    }

    // Update order
    const newRefundAmount = (order.refund_amount || 0) + refundDto.refund_amount;
    const isFullRefund = newRefundAmount >= order.total_amount;

    await this.orderRepository.update(orderId, {
      refund_amount: newRefundAmount,
      refund_reason: refundDto.reason,
      notes: refundDto.notes,
      status: isFullRefund ? OrderStatus.REFUNDED : order.status,
      refunded_at: isFullRefund ? new Date() : order.refunded_at,
      timeline: [
        ...order.timeline,
        {
          status: isFullRefund ? OrderStatus.REFUNDED : order.status,
          timestamp: new Date(),
          note: `Refund processed: ${refundDto.refund_amount} - ${refundDto.reason}`,
          updated_by: userId
        }
      ]
    });

    const updatedOrder = await this.orderRepository.findOne({ where: { id: orderId } });
    return this.mapToResponseDto(updatedOrder);
  }

  async updateShippingDetails(orderId: string, shippingDetails: any, userId: string): Promise<OrderResponseDto> {
    const order = await this.orderRepository.findOne({ where: { id: orderId } });
    if (!order) {
      throw new NotFoundException('Order not found');
    }

    // Check if user is a seller for this order
    if (!this.isSellerForOrder(order, userId)) {
      throw new ForbiddenException('Only sellers can update shipping details');
    }

    await this.orderRepository.update(orderId, {
      shipping_details: shippingDetails,
      shipping_status: shippingDetails.tracking_number ? ShippingStatus.SHIPPED : order.shipping_status,
      shipped_at: shippingDetails.tracking_number ? new Date() : order.shipped_at,
      timeline: [
        ...order.timeline,
        {
          status: order.status,
          timestamp: new Date(),
          note: 'Shipping details updated',
          updated_by: userId
        }
      ]
    });

    const updatedOrder = await this.orderRepository.findOne({ where: { id: orderId } });
    return this.mapToResponseDto(updatedOrder);
  }

  async getOrderAnalytics(userId: string, startDate?: Date, endDate?: Date): Promise<OrderAnalyticsDto> {
    const queryBuilder = this.orderRepository
      .createQueryBuilder('order')
      .where('order.buyer_id = :userId', { userId })
      .andWhere('order.is_deleted = false');

    if (startDate && endDate) {
      queryBuilder.andWhere('order.created_at BETWEEN :startDate AND :endDate', { startDate, endDate });
    }

    const orders = await queryBuilder.getMany();

    return this.calculateOrderAnalytics(orders);
  }

  async getSellerAnalytics(sellerId: string, startDate?: Date, endDate?: Date): Promise<OrderAnalyticsDto> {
    const queryBuilder = this.orderRepository
      .createQueryBuilder('order')
      .where('order.sellers @> :sellerFilter', { 
        sellerFilter: JSON.stringify([{ seller_id: sellerId }]) 
      })
      .andWhere('order.is_deleted = false');

    if (startDate && endDate) {
      queryBuilder.andWhere('order.created_at BETWEEN :startDate AND :endDate', { startDate, endDate });
    }

    const orders = await queryBuilder.getMany();

    return this.calculateOrderAnalytics(orders);
  }

  // Private helper methods
  private async generateOrderNumber(): Promise<string> {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    
    const datePrefix = `${year}${month}${day}`;
    
    // Get the last order number for today
    const lastOrder = await this.orderRepository.findOne({
      where: {
        order_number: Like(`${datePrefix}%`)
      },
      order: { order_number: 'DESC' }
    });

    let sequence = 1;
    if (lastOrder) {
      const lastSequence = parseInt(lastOrder.order_number.slice(-4));
      sequence = lastSequence + 1;
    }

    return `${datePrefix}${String(sequence).padStart(4, '0')}`;
  }

  private calculateOrderPricing(items: any[], shippingCost: number, discountAmount: number) {
    const subtotal = items.reduce((sum, item) => sum + item.total, 0);
    const platformFeePercentage = this.configService.get<number>('PLATFORM_FEE_PERCENTAGE', 2.5);
    const taxPercentage = this.configService.get<number>('TAX_PERCENTAGE', 18);
    
    const platformFee = Math.round(subtotal * (platformFeePercentage / 100));
    const taxAmount = Math.round(platformFee * (taxPercentage / 100));
    const totalAmount = subtotal + shippingCost + taxAmount + platformFee - discountAmount;

    return {
      subtotal,
      shipping_cost: shippingCost,
      tax_amount: taxAmount,
      platform_fee: platformFee,
      discount_amount: discountAmount,
      total_amount: Math.max(0, totalAmount)
    };
  }

  private prepareSellerInformation(items: any[], listings: Listing[]) {
    const sellerMap = new Map();

    items.forEach(item => {
      const listing = listings.find(l => l.id === item.listing_id);
      if (!listing) return;

      const sellerId = listing.seller_id;
      if (!sellerMap.has(sellerId)) {
        sellerMap.set(sellerId, {
          seller_id: sellerId,
        seller_name: listing.seller_info?.seller_name || 'Unknown Seller',
        seller_username: listing.seller_info?.seller_name || 'unknown',
        seller_email: '',
        seller_phone: undefined,
          items: [],
          subtotal: 0,
          shipping_cost: 0,
          platform_fee: 0,
          seller_total: 0
        });
      }

      const seller = sellerMap.get(sellerId);
      seller.items.push(item.listing_id);
      seller.subtotal += item.total;
    });

    // Calculate seller totals
    sellerMap.forEach(seller => {
      const platformFeePercentage = this.configService.get<number>('PLATFORM_FEE_PERCENTAGE', 2.5);
      seller.platform_fee = Math.round(seller.subtotal * (platformFeePercentage / 100));
      seller.seller_total = seller.subtotal - seller.platform_fee;
    });

    return Array.from(sellerMap.values());
  }

  private isInternationalOrder(shippingAddress: any): boolean {
    return shippingAddress.country !== 'India';
  }

  private requiresSignature(totalAmount: number): boolean {
    const signatureThreshold = this.configService.get<number>('SIGNATURE_REQUIRED_THRESHOLD', 5000);
    return totalAmount >= signatureThreshold;
  }

  private async updateListingMetrics(listingIds: string[]): Promise<void> {
    // Update engagement metrics for listings
    await this.listingRepository.update(
      { id: In(listingIds) },
      { 
        // This would increment some engagement counter
        // For now, we'll just update the last_updated_at
        last_updated_at: new Date()
      }
    );
  }

  private isSellerForOrder(order: Order, userId: string): boolean {
    return order.sellers.some(seller => seller.seller_id === userId);
  }

  private isValidStatusTransition(currentStatus: OrderStatus, newStatus: OrderStatus): boolean {
    const validTransitions: Record<OrderStatus, OrderStatus[]> = {
      [OrderStatus.PENDING]: [OrderStatus.CONFIRMED, OrderStatus.CANCELLED],
      [OrderStatus.CONFIRMED]: [OrderStatus.PROCESSING, OrderStatus.CANCELLED],
      [OrderStatus.PROCESSING]: [OrderStatus.SHIPPED, OrderStatus.CANCELLED],
      [OrderStatus.SHIPPED]: [OrderStatus.DELIVERED, OrderStatus.DISPUTED],
      [OrderStatus.DELIVERED]: [OrderStatus.COMPLETED, OrderStatus.DISPUTED],
      [OrderStatus.CANCELLED]: [],
      [OrderStatus.REFUNDED]: [],
      [OrderStatus.DISPUTED]: [OrderStatus.RESOLVED, OrderStatus.CANCELLED],
      [OrderStatus.RESOLVED]: [],
      [OrderStatus.COMPLETED]: []
    };

    return validTransitions[currentStatus]?.includes(newStatus) || false;
  }

  private applySearchFilters(queryBuilder: any, searchDto: OrderSearchDto): void {
    if (searchDto.status) {
      queryBuilder.andWhere('order.status = :status', { status: searchDto.status });
    }
    if (searchDto.order_type) {
      queryBuilder.andWhere('order.order_type = :orderType', { orderType: searchDto.order_type });
    }
    if (searchDto.shipping_status) {
      queryBuilder.andWhere('order.shipping_status = :shippingStatus', { shippingStatus: searchDto.shipping_status });
    }
    if (searchDto.payment_status) {
      queryBuilder.andWhere('order.payment_status = :paymentStatus', { paymentStatus: searchDto.payment_status });
    }
    if (searchDto.order_number) {
      queryBuilder.andWhere('order.order_number ILIKE :orderNumber', { orderNumber: `%${searchDto.order_number}%` });
    }
    if (searchDto.min_amount) {
      queryBuilder.andWhere('order.total_amount >= :minAmount', { minAmount: searchDto.min_amount });
    }
    if (searchDto.max_amount) {
      queryBuilder.andWhere('order.total_amount <= :maxAmount', { maxAmount: searchDto.max_amount });
    }
    if (searchDto.start_date) {
      queryBuilder.andWhere('order.created_at >= :startDate', { startDate: searchDto.start_date });
    }
    if (searchDto.end_date) {
      queryBuilder.andWhere('order.created_at <= :endDate', { endDate: searchDto.end_date });
    }
    if (searchDto.is_gift !== undefined) {
      queryBuilder.andWhere('order.is_gift = :isGift', { isGift: searchDto.is_gift });
    }
    if (searchDto.is_express !== undefined) {
      queryBuilder.andWhere('order.is_express = :isExpress', { isExpress: searchDto.is_express });
    }
    if (searchDto.is_disputed !== undefined) {
      queryBuilder.andWhere('order.is_disputed = :isDisputed', { isDisputed: searchDto.is_disputed });
    }
    if (searchDto.search) {
      queryBuilder.andWhere(
        '(order.order_number ILIKE :search OR order.customer_notes ILIKE :search)',
        { search: `%${searchDto.search}%` }
      );
    }
  }

  private calculateOrderAnalytics(orders: Order[]): OrderAnalyticsDto {
    const totalOrders = orders.length;
    const totalRevenue = orders.reduce((sum, order) => sum + order.total_amount, 0);
    
    // Orders by status
    const ordersByStatus = this.groupBy(orders, 'status', 'total_amount');
    
    // Orders by type
    const ordersByType = this.groupBy(orders, 'order_type', 'total_amount');
    
    // Orders by payment status
    const ordersByPaymentStatus = this.groupBy(orders, 'payment_status', 'total_amount');
    
    // Orders by shipping status
    const ordersByShippingStatus = this.groupBy(orders, 'shipping_status', 'total_amount');
    
    // Monthly trends
    const monthlyTrends = this.calculateMonthlyTrends(orders);
    
    // Top sellers
    const topSellers = this.calculateTopSellers(orders);
    
    // Top categories
    const topCategories = this.calculateTopCategories(orders);
    
    const averageOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;
    
    const completedOrders = orders.filter(o => o.isCompleted).length;
    const cancelledOrders = orders.filter(o => o.isCancelled).length;
    const refundedOrders = orders.filter(o => o.isRefunded).length;
    const disputedOrders = orders.filter(o => o.isDisputed).length;
    
    return {
      total_orders: totalOrders,
      total_revenue: totalRevenue,
      total_revenue_formatted: `₹${totalRevenue.toLocaleString('en-IN')}`,
      orders_by_status: ordersByStatus,
      orders_by_type: ordersByType,
      orders_by_payment_status: ordersByPaymentStatus,
      orders_by_shipping_status: ordersByShippingStatus,
      monthly_order_trends: monthlyTrends,
      top_sellers: topSellers,
      top_categories: topCategories,
      average_order_value: averageOrderValue,
      average_order_value_formatted: `₹${averageOrderValue.toLocaleString('en-IN')}`,
      completion_rate: totalOrders > 0 ? (completedOrders / totalOrders) * 100 : 0,
      cancellation_rate: totalOrders > 0 ? (cancelledOrders / totalOrders) * 100 : 0,
      refund_rate: totalOrders > 0 ? (refundedOrders / totalOrders) * 100 : 0,
      dispute_rate: totalOrders > 0 ? (disputedOrders / totalOrders) * 100 : 0,
      express_orders_percentage: totalOrders > 0 ? (orders.filter(o => o.is_express).length / totalOrders) * 100 : 0,
      gift_orders_percentage: totalOrders > 0 ? (orders.filter(o => o.is_gift).length / totalOrders) * 100 : 0,
      international_orders_percentage: totalOrders > 0 ? (orders.filter(o => o.is_international).length / totalOrders) * 100 : 0,
      recent_orders: orders.slice(0, 5).map(o => this.mapToResponseDto(o)),
      pending_orders: orders.filter(o => o.status === OrderStatus.PENDING).slice(0, 5).map(o => this.mapToResponseDto(o)),
      disputed_orders: orders.filter(o => o.isDisputed).slice(0, 5).map(o => this.mapToResponseDto(o))
    };
  }

  private groupBy(orders: Order[], field: string, amountField: string): any[] {
    const groups = orders.reduce((acc, order) => {
      const key = order[field];
      if (!acc[key]) {
        acc[key] = { [field]: key, count: 0, revenue: 0 };
      }
      acc[key].count++;
      acc[key].revenue += order[amountField];
      return acc;
    }, {} as Record<string, any>);

    return Object.values(groups);
  }

  private calculateMonthlyTrends(orders: Order[]): { month: string; orders: number; revenue: number }[] {
    const monthlyData = orders.reduce((acc, order) => {
      const month = order.created_at.toISOString().slice(0, 7); // YYYY-MM
      if (!acc[month]) {
        acc[month] = { month, orders: 0, revenue: 0 };
      }
      acc[month].orders++;
      acc[month].revenue += order.total_amount;
      return acc;
    }, {} as Record<string, { month: string; orders: number; revenue: number }>);

    return Object.values(monthlyData).sort((a, b) => a.month.localeCompare(b.month));
  }

  private calculateTopSellers(orders: Order[]): { seller_id: string; seller_name: string; orders: number; revenue: number }[] {
    const sellerData = new Map<string, { seller_id: string; seller_name: string; orders: number; revenue: number }>();
    
    orders.forEach(order => {
      order.sellers.forEach(seller => {
        if (!sellerData.has(seller.seller_id)) {
          sellerData.set(seller.seller_id, {
            seller_id: seller.seller_id,
            seller_name: seller.seller_name,
            orders: 0,
            revenue: 0
          });
        }
        const data = sellerData.get(seller.seller_id)!;
        data.orders++;
        data.revenue += seller.seller_total;
      });
    });

    return Array.from(sellerData.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 10);
  }

  private calculateTopCategories(orders: Order[]): { category: string; orders: number; revenue: number }[] {
    const categoryData = new Map<string, { category: string; orders: number; revenue: number }>();
    
    orders.forEach(order => {
      order.order_items.forEach(item => {
        if (!categoryData.has(item.category)) {
          categoryData.set(item.category, {
            category: item.category,
            orders: 0,
            revenue: 0
          });
        }
        const data = categoryData.get(item.category)!;
        data.orders++;
        data.revenue += item.total;
      });
    });

    return Array.from(categoryData.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 10);
  }

  private mapToResponseDto(order: Order): OrderResponseDto {
    return {
      id: order.id,
      order_number: order.order_number,
      formatted_order_number: order.formattedOrderNumber,
      status: order.status,
      order_type: order.order_type,
      shipping_status: order.shipping_status,
      payment_status: order.payment_status,
      order_items: order.order_items,
      subtotal: order.subtotal,
      shipping_cost: order.shipping_cost,
      tax_amount: order.tax_amount,
      platform_fee: order.platform_fee,
      discount_amount: order.discount_amount,
      total_amount: order.total_amount,
      refund_amount: order.refund_amount,
      buyer_id: order.buyer_id,
      billing_address: order.billing_address,
      shipping_address: order.shipping_address,
      sellers: order.sellers,
      shipping_details: order.shipping_details,
      payment_id: order.payment_id,
      payment_details: order.payment_details,
      timeline: order.timeline,
      confirmed_at: order.confirmed_at,
      shipped_at: order.shipped_at,
      delivered_at: order.delivered_at,
      cancelled_at: order.cancelled_at,
      refunded_at: order.refunded_at,
      expires_at: order.expires_at,
      notes: order.notes,
      customer_notes: order.customer_notes,
      cancellation_reason: order.cancellation_reason,
      refund_reason: order.refund_reason,
      is_gift: order.is_gift,
      gift_message: order.gift_message,
      is_express: order.is_express,
      is_international: order.is_international,
      requires_signature: order.requires_signature,
      is_disputed: order.isDisputed,
      dispute_details: order.dispute_details,
      metadata: order.metadata,
      is_test_order: order.is_test_order,
      is_deleted: order.is_deleted,
      retry_count: order.retry_count,
      created_by: order.created_by,
      created_at: order.created_at,
      updated_at: order.updated_at,
      // Virtual fields
      isActive: order.isActive,
      isCompleted: order.isCompleted,
      isCancelled: order.isCancelled,
      isRefunded: order.isRefunded,
      isDisputed: order.isDisputed,
      isExpired: order.isExpired,
      canBeCancelled: order.canBeCancelled,
      canBeRefunded: order.canBeRefunded,
      totalItems: order.totalItems,
      uniqueSellers: order.uniqueSellers,
      estimatedDelivery: order.estimatedDelivery,
      trackingInfo: order.trackingInfo
    };
  }

  private mapToSummaryDto(order: Order): OrderSummaryDto {
    return {
      id: order.id,
      order_number: order.order_number,
      formatted_order_number: order.formattedOrderNumber,
      status: order.status,
      order_type: order.order_type,
      shipping_status: order.shipping_status,
      payment_status: order.payment_status,
      total_amount: order.total_amount,
      total_items: order.totalItems,
      unique_sellers: order.uniqueSellers,
      buyer_id: order.buyer_id,
      created_at: order.created_at,
      updated_at: order.updated_at,
      is_gift: order.is_gift,
      is_express: order.is_express,
      is_disputed: order.isDisputed,
      estimated_delivery: order.estimatedDelivery,
      tracking_info: order.trackingInfo
    };
  }
}
