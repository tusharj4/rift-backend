import {
  Controller,
  Get,
  Post,
  Put,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
  HttpCode,
  HttpStatus
} from '@nestjs/common';
import { PaymentsService } from './payments.service';
import { 
  CreatePaymentDto, 
  VerifyPaymentDto, 
  RefundPaymentDto, 
  PaymentSearchDto, 
  PaymentAnalyticsDto,
  RazorpayWebhookDto
} from './dto/payment.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { Public } from '../auth/decorators/public.decorator';

@Controller('payments')
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  // Create payment order
  @UseGuards(JwtAuthGuard)
  @Post()
  async createPayment(@Body() createPaymentDto: CreatePaymentDto, @Request() req) {
    return this.paymentsService.createPayment(createPaymentDto, req.user.id);
  }

  // Verify payment
  @UseGuards(JwtAuthGuard)
  @Post('verify')
  async verifyPayment(@Body() verifyPaymentDto: VerifyPaymentDto, @Request() req) {
    return this.paymentsService.verifyPayment(verifyPaymentDto, req.user.id);
  }

  // Refund payment
  @UseGuards(JwtAuthGuard)
  @Post(':id/refund')
  async refundPayment(
    @Param('id') id: string,
    @Body() refundDto: RefundPaymentDto,
    @Request() req
  ) {
    return this.paymentsService.refundPayment(id, refundDto, req.user.id);
  }

  // Get user's payments
  @UseGuards(JwtAuthGuard)
  @Get()
  async getMyPayments(@Request() req, @Query() searchDto: PaymentSearchDto) {
    return this.paymentsService.getMyPayments(req.user.id, searchDto);
  }

  // Get specific payment
  @UseGuards(JwtAuthGuard)
  @Get(':id')
  async getPaymentById(@Param('id') id: string, @Request() req) {
    return this.paymentsService.getPaymentById(id, req.user.id);
  }

  // Get payment analytics
  @UseGuards(JwtAuthGuard)
  @Get('analytics/overview')
  async getPaymentAnalytics(@Request() req): Promise<PaymentAnalyticsDto> {
    return this.paymentsService.getPaymentAnalytics(req.user.id);
  }

  // Razorpay webhook (public endpoint)
  @Public()
  @Post('webhook/razorpay')
  @HttpCode(HttpStatus.OK)
  async handleRazorpayWebhook(@Body() webhookDto: RazorpayWebhookDto) {
    await this.paymentsService.handleWebhook(webhookDto);
    return { message: 'Webhook processed successfully' };
  }

  // Get supported payment methods
  @Public()
  @Get('methods/supported')
  async getSupportedPaymentMethods() {
    return {
      data: {
        methods: [
          {
            id: 'card',
            name: 'Credit/Debit Card',
            description: 'Visa, Mastercard, RuPay',
            enabled: true,
            min_amount: 100,
            max_amount: 10000000
          },
          {
            id: 'upi',
            name: 'UPI',
            description: 'Google Pay, PhonePe, Paytm, BHIM',
            enabled: true,
            min_amount: 100,
            max_amount: 10000000
          },
          {
            id: 'netbanking',
            name: 'Net Banking',
            description: 'All major Indian banks',
            enabled: true,
            min_amount: 100,
            max_amount: 10000000
          },
          {
            id: 'wallet',
            name: 'Digital Wallet',
            description: 'Paytm, Mobikwik, Freecharge',
            enabled: true,
            min_amount: 100,
            max_amount: 10000000
          },
          {
            id: 'emi',
            name: 'EMI',
            description: 'No Cost EMI, Credit Card EMI',
            enabled: true,
            min_amount: 1000,
            max_amount: 10000000
          },
          {
            id: 'cod',
            name: 'Cash on Delivery',
            description: 'Pay when you receive',
            enabled: false,
            min_amount: 500,
            max_amount: 2000
          }
        ],
        currencies: ['INR', 'USD'],
        default_currency: 'INR',
        platform_fee_percentage: 2.5,
        tax_percentage: 18
      }
    };
  }

  // Get payment limits
  @Public()
  @Get('limits')
  async getPaymentLimits() {
    return {
      data: {
        min_payment_amount: 100,
        max_payment_amount: 10000000,
        min_refund_amount: 100,
        max_refund_amount: 10000000,
        supported_currencies: ['INR', 'USD'],
        default_currency: 'INR',
        order_expiry_minutes: 30,
        refund_window_days: 7,
        platform_fee_percentage: 2.5,
        tax_percentage: 18,
        cod_limits: {
          enabled: false,
          min_amount: 500,
          max_amount: 2000
        },
        emi_limits: {
          enabled: true,
          min_amount: 1000,
          max_amount: 10000000
        }
      }
    };
  }

  // Health check
  @Public()
  @Get('health')
  async getHealthStatus() {
    return {
      data: {
        status: 'healthy',
        service: 'payments',
        timestamp: new Date().toISOString(),
        features: {
          razorpay_integration: true,
          payment_verification: true,
          refund_processing: true,
          webhook_handling: true,
          analytics: true
        },
        supported_gateways: ['razorpay'],
        supported_methods: ['card', 'upi', 'netbanking', 'wallet', 'emi'],
        test_mode: process.env.NODE_ENV !== 'production'
      }
    };
  }

  // Admin endpoints (for future implementation)
  @UseGuards(JwtAuthGuard)
  @Get('admin/transactions')
  async getAdminTransactions(@Request() req) {
    // TODO: Implement admin transaction view
    return { message: 'Admin transactions not implemented yet' };
  }

  @UseGuards(JwtAuthGuard)
  @Get('admin/analytics')
  async getAdminAnalytics(@Request() req) {
    // TODO: Implement admin analytics
    return { message: 'Admin analytics not implemented yet' };
  }

  @UseGuards(JwtAuthGuard)
  @Post('admin/refund/:id')
  async adminRefund(@Param('id') id: string, @Request() req) {
    // TODO: Implement admin refund
    return { message: 'Admin refund not implemented yet' };
  }
}
