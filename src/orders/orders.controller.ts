import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
  HttpCode,
  HttpStatus,
  ParseUUIDPipe,
  ValidationPipe,
  UsePipes
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { OrdersService } from './orders.service';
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

@Controller('orders')
@UseGuards(JwtAuthGuard)
@UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async createOrder(
    @Body() createOrderDto: CreateOrderDto,
    @Request() req: any
  ): Promise<OrderResponseDto> {
    return this.ordersService.createOrder(createOrderDto, req.user.id);
  }

  @Get('my')
  async getMyOrders(
    @Query() searchDto: OrderSearchDto,
    @Request() req: any
  ): Promise<OrderSummaryDto[]> {
    return this.ordersService.getMyOrders(req.user.id, searchDto);
  }

  @Get('seller')
  async getSellerOrders(
    @Query() searchDto: OrderSearchDto,
    @Request() req: any
  ): Promise<OrderSummaryDto[]> {
    return this.ordersService.getSellerOrders(req.user.id, searchDto);
  }

  @Get('analytics')
  async getOrderAnalytics(
    @Request() req: any,
    @Query('start_date') startDate?: string,
    @Query('end_date') endDate?: string
  ): Promise<OrderAnalyticsDto> {
    const start = startDate ? new Date(startDate) : undefined;
    const end = endDate ? new Date(endDate) : undefined;
    return this.ordersService.getOrderAnalytics(req.user.id, start, end);
  }

  @Get('seller/analytics')
  async getSellerAnalytics(
    @Request() req: any,
    @Query('start_date') startDate?: string,
    @Query('end_date') endDate?: string
  ): Promise<OrderAnalyticsDto> {
    const start = startDate ? new Date(startDate) : undefined;
    const end = endDate ? new Date(endDate) : undefined;
    return this.ordersService.getSellerAnalytics(req.user.id, start, end);
  }

  @Get(':id')
  async getOrderById(
    @Param('id', ParseUUIDPipe) orderId: string,
    @Request() req: any
  ): Promise<OrderResponseDto> {
    return this.ordersService.getOrderById(orderId, req.user.id);
  }

  @Put(':id/status')
  async updateOrderStatus(
    @Param('id', ParseUUIDPipe) orderId: string,
    @Body() statusUpdateDto: OrderStatusUpdateDto,
    @Request() req: any
  ): Promise<OrderResponseDto> {
    return this.ordersService.updateOrderStatus(orderId, statusUpdateDto, req.user.id);
  }

  @Put(':id/shipping')
  async updateShippingDetails(
    @Param('id', ParseUUIDPipe) orderId: string,
    @Body() shippingDetails: any,
    @Request() req: any
  ): Promise<OrderResponseDto> {
    return this.ordersService.updateShippingDetails(orderId, shippingDetails, req.user.id);
  }

  @Put(':id/cancel')
  async cancelOrder(
    @Param('id', ParseUUIDPipe) orderId: string,
    @Body() cancellationDto: OrderCancellationDto,
    @Request() req: any
  ): Promise<OrderResponseDto> {
    return this.ordersService.cancelOrder(orderId, cancellationDto, req.user.id);
  }

  @Put(':id/refund')
  async processRefund(
    @Param('id', ParseUUIDPipe) orderId: string,
    @Body() refundDto: OrderRefundDto,
    @Request() req: any
  ): Promise<OrderResponseDto> {
    return this.ordersService.processRefund(orderId, refundDto, req.user.id);
  }

  // Additional utility endpoints

  @Get('tracking/:orderNumber')
  async trackOrder(
    @Param('orderNumber') orderNumber: string,
    @Request() req: any
  ): Promise<{ order: OrderResponseDto; tracking: any }> {
    // This would typically search by order number and return tracking info
    // For now, we'll implement a basic version
    const order = await this.ordersService.getOrderById(orderNumber, req.user.id);
    return {
      order,
      tracking: order.trackingInfo
    };
  }

  @Get('recent')
  async getRecentOrders(
    @Query('limit') limit: number = 5,
    @Request() req: any
  ): Promise<OrderSummaryDto[]> {
    const searchDto: OrderSearchDto = {
      limit: Math.min(limit, 20),
      sort_by: 'created_at',
      sort_order: 'DESC'
    };
    return this.ordersService.getMyOrders(req.user.id, searchDto);
  }

  @Get('pending')
  async getPendingOrders(
    @Request() req: any
  ): Promise<OrderSummaryDto[]> {
    const searchDto: OrderSearchDto = {
      status: 'pending' as any,
      sort_by: 'created_at',
      sort_order: 'DESC'
    };
    return this.ordersService.getMyOrders(req.user.id, searchDto);
  }

  @Get('disputed')
  async getDisputedOrders(
    @Request() req: any
  ): Promise<OrderSummaryDto[]> {
    const searchDto: OrderSearchDto = {
      is_disputed: true,
      sort_by: 'created_at',
      sort_order: 'DESC'
    };
    return this.ordersService.getMyOrders(req.user.id, searchDto);
  }

  @Get('gifts')
  async getGiftOrders(
    @Request() req: any
  ): Promise<OrderSummaryDto[]> {
    const searchDto: OrderSearchDto = {
      is_gift: true,
      sort_by: 'created_at',
      sort_order: 'DESC'
    };
    return this.ordersService.getMyOrders(req.user.id, searchDto);
  }

  @Get('express')
  async getExpressOrders(
    @Request() req: any
  ): Promise<OrderSummaryDto[]> {
    const searchDto: OrderSearchDto = {
      is_express: true,
      sort_by: 'created_at',
      sort_order: 'DESC'
    };
    return this.ordersService.getMyOrders(req.user.id, searchDto);
  }

  // Seller-specific endpoints

  @Get('seller/pending')
  async getSellerPendingOrders(
    @Request() req: any
  ): Promise<OrderSummaryDto[]> {
    const searchDto: OrderSearchDto = {
      status: 'pending' as any,
      sort_by: 'created_at',
      sort_order: 'DESC'
    };
    return this.ordersService.getSellerOrders(req.user.id, searchDto);
  }

  @Get('seller/processing')
  async getSellerProcessingOrders(
    @Request() req: any
  ): Promise<OrderSummaryDto[]> {
    const searchDto: OrderSearchDto = {
      status: 'processing' as any,
      sort_by: 'created_at',
      sort_order: 'DESC'
    };
    return this.ordersService.getSellerOrders(req.user.id, searchDto);
  }

  @Get('seller/shipped')
  async getSellerShippedOrders(
    @Request() req: any
  ): Promise<OrderSummaryDto[]> {
    const searchDto: OrderSearchDto = {
      shipping_status: 'shipped' as any,
      sort_by: 'created_at',
      sort_order: 'DESC'
    };
    return this.ordersService.getSellerOrders(req.user.id, searchDto);
  }

  @Get('seller/delivered')
  async getSellerDeliveredOrders(
    @Request() req: any
  ): Promise<OrderSummaryDto[]> {
    const searchDto: OrderSearchDto = {
      shipping_status: 'delivered' as any,
      sort_by: 'created_at',
      sort_order: 'DESC'
    };
    return this.ordersService.getSellerOrders(req.user.id, searchDto);
  }

  @Get('seller/disputed')
  async getSellerDisputedOrders(
    @Request() req: any
  ): Promise<OrderSummaryDto[]> {
    const searchDto: OrderSearchDto = {
      is_disputed: true,
      sort_by: 'created_at',
      sort_order: 'DESC'
    };
    return this.ordersService.getSellerOrders(req.user.id, searchDto);
  }

  // Statistics endpoints

  @Get('stats/summary')
  async getOrderStatsSummary(
    @Request() req: any
  ): Promise<{
    total_orders: number;
    total_revenue: number;
    pending_orders: number;
    completed_orders: number;
    cancelled_orders: number;
    disputed_orders: number;
  }> {
    const analytics = await this.ordersService.getOrderAnalytics(req.user.id);
    return {
      total_orders: analytics.total_orders,
      total_revenue: analytics.total_revenue,
      pending_orders: analytics.orders_by_status.find(s => s.status === 'pending')?.count || 0,
      completed_orders: analytics.orders_by_status.find(s => s.status === 'completed')?.count || 0,
      cancelled_orders: analytics.orders_by_status.find(s => s.status === 'cancelled')?.count || 0,
      disputed_orders: analytics.disputed_orders.length
    };
  }

  @Get('stats/seller/summary')
  async getSellerStatsSummary(
    @Request() req: any
  ): Promise<{
    total_orders: number;
    total_revenue: number;
    pending_orders: number;
    processing_orders: number;
    shipped_orders: number;
    delivered_orders: number;
    disputed_orders: number;
  }> {
    const analytics = await this.ordersService.getSellerAnalytics(req.user.id);
    return {
      total_orders: analytics.total_orders,
      total_revenue: analytics.total_revenue,
      pending_orders: analytics.orders_by_status.find(s => s.status === 'pending')?.count || 0,
      processing_orders: analytics.orders_by_status.find(s => s.status === 'processing')?.count || 0,
      shipped_orders: analytics.orders_by_shipping_status.find(s => s.status === 'shipped')?.count || 0,
      delivered_orders: analytics.orders_by_shipping_status.find(s => s.status === 'delivered')?.count || 0,
      disputed_orders: analytics.disputed_orders.length
    };
  }
}
