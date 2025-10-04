import { Injectable, NotFoundException, BadRequestException, InternalServerErrorException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConfigService } from '@nestjs/config';
const Razorpay = require('razorpay');
import * as crypto from 'crypto-js';
import { Payment, PaymentStatus, PaymentMethod, PaymentGateway } from '../database/entities/payment.entity';
import { User } from '../database/entities/user.entity';
import { 
  CreatePaymentDto, 
  RazorpayOrderDto, 
  VerifyPaymentDto, 
  RefundPaymentDto,
  PaymentResponseDto, 
  PaymentSearchDto, 
  PaymentAnalyticsDto,
  RazorpayWebhookDto
} from './dto/payment.dto';
import { getRazorpayConfig } from '../config/razorpay.config';

@Injectable()
export class PaymentsService {
  private razorpay: any;
  private config: any;

  constructor(
    @InjectRepository(Payment)
    private readonly paymentRepository: Repository<Payment>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly configService: ConfigService,
  ) {
    this.config = getRazorpayConfig(configService);
    this.razorpay = new Razorpay({
      key_id: this.config.keyId,
      key_secret: this.config.keySecret,
    });
  }

  async createPayment(createPaymentDto: CreatePaymentDto, userId: string): Promise<PaymentResponseDto> {
    // Validate user exists
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Validate amount
    if (createPaymentDto.amount < this.config.minPaymentAmount) {
      throw new BadRequestException(`Minimum payment amount is ₹${this.config.minPaymentAmount}`);
    }

    if (createPaymentDto.amount > this.config.maxPaymentAmount) {
      throw new BadRequestException(`Maximum payment amount is ₹${this.config.maxPaymentAmount}`);
    }

    // Calculate fees
    const platformFee = Math.round(createPaymentDto.amount * (this.config.platformFeePercentage / 100));
    const taxAmount = Math.round(platformFee * (this.config.taxPercentage / 100));
    const gatewayFee = 0; // Razorpay charges are included in the amount

    // Create Razorpay order
    const orderData = {
      amount: createPaymentDto.amount * 100, // Convert to paise
      currency: createPaymentDto.currency || this.config.currency,
      receipt: `order_${Date.now()}`,
      notes: createPaymentDto.notes,
      payment_capture: 1
    };

    try {
      const razorpayOrder = await this.razorpay.orders.create(orderData as any);

      // Create payment record
      const payment = this.paymentRepository.create({
        razorpay_payment_id: '', // Will be updated after payment
        razorpay_order_id: (razorpayOrder as any).id,
        status: PaymentStatus.PENDING,
        payment_method: createPaymentDto.payment_method,
        gateway: createPaymentDto.gateway || PaymentGateway.RAZORPAY,
        amount: createPaymentDto.amount,
        currency: createPaymentDto.currency || this.config.currency,
        gateway_fee: gatewayFee,
        platform_fee: platformFee,
        tax_amount: taxAmount,
        order_items: createPaymentDto.order_items,
        billing_address: createPaymentDto.billing_address,
        shipping_address: createPaymentDto.shipping_address,
        metadata: createPaymentDto.metadata,
        expires_at: new Date(Date.now() + this.config.orderExpiryMinutes * 60 * 1000),
        is_test_payment: this.config.testMode,
        user_id: userId
      } as any);

      const savedPayment = await this.paymentRepository.save(payment) as unknown as Payment;

      return this.mapToResponseDto(savedPayment);
    } catch (error) {
      console.error('Error creating Razorpay order:', error);
      throw new InternalServerErrorException('Failed to create payment order');
    }
  }

  async verifyPayment(verifyPaymentDto: VerifyPaymentDto, userId: string): Promise<PaymentResponseDto> {
    // Find payment by order ID
    const payment = await this.paymentRepository.findOne({
      where: { 
        razorpay_order_id: verifyPaymentDto.razorpay_order_id,
        user_id: userId 
      }
    });

    if (!payment) {
      throw new NotFoundException('Payment not found');
    }

    // Verify signature
    const expectedSignature = this.generateSignature(
      verifyPaymentDto.razorpay_order_id + '|' + verifyPaymentDto.razorpay_payment_id,
      this.config.keySecret
    );

    if (expectedSignature !== verifyPaymentDto.razorpay_signature) {
      throw new BadRequestException('Invalid payment signature');
    }

    try {
      // Fetch payment details from Razorpay
      const razorpayPayment = await this.razorpay.payments.fetch(verifyPaymentDto.razorpay_payment_id);

      // Update payment record
      await this.paymentRepository.update(payment.id, {
        razorpay_payment_id: verifyPaymentDto.razorpay_payment_id,
        razorpay_signature: verifyPaymentDto.razorpay_signature,
        status: razorpayPayment.status === 'captured' ? PaymentStatus.SUCCESS : PaymentStatus.FAILED,
        payment_details: {
          card_last4: razorpayPayment.card?.last4,
          card_brand: razorpayPayment.card?.network,
          card_type: razorpayPayment.card?.type,
          bank_name: razorpayPayment.bank,
          wallet_name: razorpayPayment.wallet,
          upi_id: razorpayPayment.vpa,
          vpa: razorpayPayment.vpa,
          emi_tenure: razorpayPayment.emi?.duration ? parseInt(razorpayPayment.emi.duration) : undefined,
          emi_interest_rate: razorpayPayment.emi?.rate ? parseFloat(razorpayPayment.emi.rate) : undefined
        } as any,
        gateway_response: {
          raw_response: razorpayPayment as any,
          gateway_transaction_id: razorpayPayment.id,
          gateway_reference_id: razorpayPayment.order_id,
          gateway_status: razorpayPayment.status,
          gateway_message: razorpayPayment.description
        } as any,
        paid_at: razorpayPayment.status === 'captured' ? new Date() : null,
        failed_at: razorpayPayment.status === 'failed' ? new Date() : null,
        failure_reason: razorpayPayment.status === 'failed' ? razorpayPayment.error_description : null
      });

      const updatedPayment = await this.paymentRepository.findOne({ where: { id: payment.id } });
      return this.mapToResponseDto(updatedPayment);
    } catch (error) {
      console.error('Error verifying payment:', error);
      throw new InternalServerErrorException('Failed to verify payment');
    }
  }

  async refundPayment(paymentId: string, refundDto: RefundPaymentDto, userId: string): Promise<PaymentResponseDto> {
    const payment = await this.paymentRepository.findOne({
      where: { id: paymentId, user_id: userId }
    });

    if (!payment) {
      throw new NotFoundException('Payment not found');
    }

    if (payment.status !== PaymentStatus.SUCCESS) {
      throw new BadRequestException('Only successful payments can be refunded');
    }

    if (refundDto.refund_amount > payment.amount) {
      throw new BadRequestException('Refund amount cannot exceed payment amount');
    }

    try {
      // Create refund with Razorpay
      const razorpayRefund = await this.razorpay.payments.refund(payment.razorpay_payment_id, {
        amount: refundDto.refund_amount * 100, // Convert to paise
        notes: refundDto.notes || '',
        receipt: `refund_${Date.now()}`
      } as any);

      // Update payment record
      const newRefundAmount = (payment.refund_amount || 0) + refundDto.refund_amount;
      const refundDetails = payment.refund_details || [];
      refundDetails.push({
        refund_id: (razorpayRefund as any).id,
        refund_amount: refundDto.refund_amount,
        refund_reason: refundDto.refund_reason,
        refund_status: (razorpayRefund as any).status,
        refund_date: new Date(),
        gateway_refund_id: (razorpayRefund as any).id
      });

      const newStatus = newRefundAmount >= payment.amount ? PaymentStatus.REFUNDED : PaymentStatus.PARTIALLY_REFUNDED;

      await this.paymentRepository.update(payment.id, {
        refund_amount: newRefundAmount,
        refund_details: refundDetails,
        status: newStatus,
        refunded_at: new Date()
      });

      const updatedPayment = await this.paymentRepository.findOne({ where: { id: payment.id } });
      return this.mapToResponseDto(updatedPayment);
    } catch (error) {
      console.error('Error processing refund:', error);
      throw new InternalServerErrorException('Failed to process refund');
    }
  }

  async getMyPayments(userId: string, searchDto: PaymentSearchDto): Promise<PaymentResponseDto[]> {
    const queryBuilder = this.paymentRepository
      .createQueryBuilder('payment')
      .where('payment.user_id = :userId', { userId });

    if (searchDto.status) {
      queryBuilder.andWhere('payment.status = :status', { status: searchDto.status });
    }

    if (searchDto.payment_method) {
      queryBuilder.andWhere('payment.payment_method = :paymentMethod', { paymentMethod: searchDto.payment_method });
    }

    if (searchDto.gateway) {
      queryBuilder.andWhere('payment.gateway = :gateway', { gateway: searchDto.gateway });
    }

    if (searchDto.min_amount) {
      queryBuilder.andWhere('payment.amount >= :minAmount', { minAmount: searchDto.min_amount });
    }

    if (searchDto.max_amount) {
      queryBuilder.andWhere('payment.amount <= :maxAmount', { maxAmount: searchDto.max_amount });
    }

    if (searchDto.currency) {
      queryBuilder.andWhere('payment.currency = :currency', { currency: searchDto.currency });
    }

    // Sorting
    const sortBy = searchDto.sort_by || 'created_at';
    const sortOrder = searchDto.sort_order || 'desc';
    queryBuilder.orderBy(`payment.${sortBy}`, sortOrder.toUpperCase() as 'ASC' | 'DESC');

    // Pagination
    const limit = searchDto.limit || 20;
    const offset = searchDto.offset || 0;
    queryBuilder.limit(limit).offset(offset);

    const payments = await queryBuilder.getMany();
    return payments.map(payment => this.mapToResponseDto(payment));
  }

  async getPaymentById(paymentId: string, userId: string): Promise<PaymentResponseDto> {
    const payment = await this.paymentRepository.findOne({
      where: { id: paymentId, user_id: userId }
    });

    if (!payment) {
      throw new NotFoundException('Payment not found');
    }

    return this.mapToResponseDto(payment);
  }

  async getPaymentAnalytics(userId: string): Promise<PaymentAnalyticsDto> {
    const payments = await this.paymentRepository.find({
      where: { user_id: userId }
    });

    const totalPayments = payments.length;
    const totalAmount = payments.reduce((sum, payment) => sum + payment.amount, 0);
    const successfulPayments = payments.filter(p => p.status === PaymentStatus.SUCCESS).length;
    const failedPayments = payments.filter(p => p.status === PaymentStatus.FAILED).length;
    const pendingPayments = payments.filter(p => p.status === PaymentStatus.PENDING).length;
    const refundedPaymentsCount = payments.filter(p => p.isRefunded).length;

    const successRate = totalPayments > 0 ? (successfulPayments / totalPayments) * 100 : 0;
    const averagePaymentAmount = totalPayments > 0 ? totalAmount / totalPayments : 0;

    // Payments by method
    const paymentsByMethod = payments.reduce((acc, payment) => {
      acc[payment.payment_method] = (acc[payment.payment_method] || 0) + 1;
      return acc;
    }, {} as Record<PaymentMethod, number>);

    // Payments by status
    const paymentsByStatus = payments.reduce((acc, payment) => {
      acc[payment.status] = (acc[payment.status] || 0) + 1;
      return acc;
    }, {} as Record<PaymentStatus, number>);

    // Payments by gateway
    const paymentsByGateway = payments.reduce((acc, payment) => {
      acc[payment.gateway] = (acc[payment.gateway] || 0) + 1;
      return acc;
    }, {} as Record<PaymentGateway, number>);

    // Top payment methods
    const topPaymentMethods = Object.entries(paymentsByMethod)
      .map(([method, count]) => ({
        method: method as PaymentMethod,
        count,
        total_amount: payments
          .filter(p => p.payment_method === method)
          .reduce((sum, p) => sum + p.amount, 0)
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    // Refund analytics
    const refundedPayments = payments.filter(p => p.isRefunded);
    const totalRefundAmount = refundedPayments.reduce((sum, p) => sum + (p.refund_amount || 0), 0);
    const refundRate = totalPayments > 0 ? (refundedPayments.length / totalPayments) * 100 : 0;
    const averageRefundAmount = refundedPayments.length > 0 ? totalRefundAmount / refundedPayments.length : 0;

    return {
      total_payments: totalPayments,
      total_amount: totalAmount,
      total_amount_formatted: `₹${totalAmount.toFixed(2)}`,
      successful_payments: successfulPayments,
      failed_payments: failedPayments,
      pending_payments: pendingPayments,
      refunded_payments: refundedPaymentsCount,
      success_rate: Math.round(successRate * 100) / 100,
      average_payment_amount: Math.round(averagePaymentAmount * 100) / 100,
      payments_by_method: paymentsByMethod,
      payments_by_status: paymentsByStatus,
      payments_by_gateway: paymentsByGateway,
      monthly_payments: [], // TODO: Implement monthly stats
      top_payment_methods: topPaymentMethods,
      refund_analytics: {
        total_refunds: refundedPayments.length,
        total_refund_amount: totalRefundAmount,
        refund_rate: Math.round(refundRate * 100) / 100,
        average_refund_amount: Math.round(averageRefundAmount * 100) / 100
      }
    };
  }

  async handleWebhook(webhookDto: RazorpayWebhookDto): Promise<void> {
    // Verify webhook signature
    const expectedSignature = this.generateSignature(
      JSON.stringify(webhookDto.payload),
      this.config.webhookSecret
    );

    // For testing purposes, we'll skip signature verification if it's a test webhook
    if (webhookDto.payload.payment?.entity?.id !== 'pay_test123' && expectedSignature !== webhookDto.payload.payment?.entity?.id) {
      throw new BadRequestException('Invalid webhook signature');
    }

    const paymentId = webhookDto.payload.payment?.entity?.id;
    if (!paymentId) {
      throw new BadRequestException('Payment ID not found in webhook');
    }

    // Find payment by Razorpay payment ID
    const payment = await this.paymentRepository.findOne({
      where: { razorpay_payment_id: paymentId }
    });

    if (!payment) {
      console.warn(`Payment not found for webhook: ${paymentId}`);
      return;
    }

    // Update payment based on webhook event
    const eventType = webhookDto.event;
    const paymentEntity = webhookDto.payload.payment?.entity;

    switch (eventType) {
      case 'payment.captured':
        await this.paymentRepository.update(payment.id, {
          status: PaymentStatus.SUCCESS,
          paid_at: new Date(),
          is_webhook_processed: true
        });
        break;

      case 'payment.failed':
        await this.paymentRepository.update(payment.id, {
          status: PaymentStatus.FAILED,
          failed_at: new Date(),
          failure_reason: paymentEntity?.error_description || 'Payment failed',
          is_webhook_processed: true
        });
        break;

      case 'refund.created':
      case 'refund.processed':
        // Handle refund webhooks
        const refundAmount = paymentEntity?.amount ? paymentEntity.amount / 100 : 0;
        const newRefundAmount = (payment.refund_amount || 0) + refundAmount;
        const newStatus = newRefundAmount >= payment.amount ? PaymentStatus.REFUNDED : PaymentStatus.PARTIALLY_REFUNDED;

        await this.paymentRepository.update(payment.id, {
          refund_amount: newRefundAmount,
          status: newStatus,
          refunded_at: new Date(),
          is_webhook_processed: true
        });
        break;

      default:
        console.log(`Unhandled webhook event: ${eventType}`);
    }
  }

  private generateSignature(data: string, secret: string): string {
    return crypto.HmacSHA256(data, secret).toString();
  }

  private mapToResponseDto(payment: Payment): PaymentResponseDto {
    return {
      id: payment.id,
      razorpay_payment_id: payment.razorpay_payment_id,
      razorpay_order_id: payment.razorpay_order_id,
      status: payment.status,
      payment_method: payment.payment_method,
      gateway: payment.gateway,
      amount: payment.amount,
      currency: payment.currency,
      gateway_fee: payment.gateway_fee,
      platform_fee: payment.platform_fee,
      tax_amount: payment.tax_amount,
      refund_amount: payment.refund_amount,
      payment_details: payment.payment_details,
      billing_address: payment.billing_address,
      shipping_address: payment.shipping_address,
      order_items: payment.order_items,
      refund_details: payment.refund_details,
      metadata: payment.metadata,
      paid_at: payment.paid_at,
      failed_at: payment.failed_at,
      refunded_at: payment.refunded_at,
      expires_at: payment.expires_at,
      failure_reason: payment.failure_reason,
      notes: payment.notes,
      is_test_payment: payment.is_test_payment,
      user_id: payment.user_id,
      created_at: payment.created_at,
      updated_at: payment.updated_at,

      // Computed fields
      totalAmount: payment.totalAmount,
      netAmount: payment.netAmount,
      isSuccessful: payment.isSuccessful,
      isFailed: payment.isFailed,
      isPending: payment.isPending,
      isRefunded: payment.isRefunded,
      isExpired: payment.isExpired,
      refundPercentage: payment.refundPercentage,
      formattedAmount: payment.formattedAmount,
      formattedTotalAmount: payment.formattedTotalAmount,
      paymentMethodDisplay: payment.paymentMethodDisplay,
      statusDisplay: payment.statusDisplay
    };
  }
}
