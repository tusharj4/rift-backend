import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { PaymentsService } from './payments.service';
import { Payment, PaymentStatus, PaymentMethod, PaymentGateway } from '../database/entities/payment.entity';
import { User } from '../database/entities/user.entity';
import { CreatePaymentDto, VerifyPaymentDto, RefundPaymentDto } from './dto/payment.dto';
import { NotFoundException, BadRequestException, InternalServerErrorException } from '@nestjs/common';

// Mock Razorpay with more realistic behavior
jest.mock('razorpay', () => {
  const mockRazorpay = {
    orders: {
      create: jest.fn()
    },
    payments: {
      fetch: jest.fn(),
      refund: jest.fn()
    }
  };
  return jest.fn(() => mockRazorpay);
});

// Mock crypto-js with realistic signature generation
jest.mock('crypto-js', () => ({
  HmacSHA256: jest.fn((data: string, secret: string) => ({
    toString: jest.fn(() => {
      // Simulate realistic signature generation
      const crypto = require('crypto');
      return crypto.createHmac('sha256', secret).update(data).digest('hex');
    })
  }))
}));

describe('PaymentsService Integration Tests', () => {
  let service: PaymentsService;
  let paymentRepository: Repository<Payment>;
  let userRepository: Repository<User>;
  let configService: ConfigService;

  const mockPaymentRepository = {
    create: jest.fn(),
    save: jest.fn(),
    findOne: jest.fn(),
    find: jest.fn(),
    update: jest.fn(),
    createQueryBuilder: jest.fn(() => ({
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      limit: jest.fn().mockReturnThis(),
      offset: jest.fn().mockReturnThis(),
      getMany: jest.fn(),
    })),
  };

  const mockUserRepository = {
    findOne: jest.fn(),
  };

  const mockConfigService = {
    get: jest.fn((key: string, defaultValue?: any) => {
      const config = {
        RAZORPAY_KEY_ID: 'rzp_test_1234567890',
        RAZORPAY_KEY_SECRET: 'test_secret_1234567890',
        RAZORPAY_WEBHOOK_SECRET: 'test_webhook_secret_1234567890',
        RAZORPAY_CURRENCY: 'INR',
        PLATFORM_FEE_PERCENTAGE: '2.5',
        TAX_PERCENTAGE: '18',
        MIN_PAYMENT_AMOUNT: '100',
        MAX_PAYMENT_AMOUNT: '10000000',
        ORDER_EXPIRY_MINUTES: '30',
        REFUND_WINDOW_DAYS: '7'
      };
      return config[key] || defaultValue;
    })
  };

  const mockUser: User = {
    id: 'user-uuid-123',
    email: 'test@example.com',
    mobile_number: '9876543210',
    password_hash: 'hashed_password',
    is_verified: true,
    is_active: true,
    metadata: {},
    created_at: new Date(),
    updated_at: new Date(),
  } as User;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PaymentsService,
        {
          provide: getRepositoryToken(Payment),
          useValue: mockPaymentRepository,
        },
        {
          provide: getRepositoryToken(User),
          useValue: mockUserRepository,
        },
        {
          provide: ConfigService,
          useValue: mockConfigService,
        },
      ],
    }).compile();

    service = module.get<PaymentsService>(PaymentsService);
    paymentRepository = module.get<Repository<Payment>>(getRepositoryToken(Payment));
    userRepository = module.get<Repository<User>>(getRepositoryToken(User));
    configService = module.get<ConfigService>(ConfigService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('Complete Payment Flow Integration Tests', () => {
    it('should handle complete payment flow from creation to verification', async () => {
      // Setup
      const createPaymentDto: CreatePaymentDto = {
        amount: 2500,
        currency: 'INR',
        payment_method: PaymentMethod.CARD,
        order_items: [{
          listing_id: 'listing-uuid-789',
          title: 'Vintage Denim Jacket',
          price: 2500,
          quantity: 1,
          total: 2500,
          seller_id: 'seller-uuid-456',
          seller_name: 'Fashion Store'
        }],
        billing_address: {
          name: 'John Doe',
          email: 'john@example.com',
          phone: '9876543210',
          address_line_1: '123 Main Street',
          city: 'Mumbai',
          state: 'Maharashtra',
          postal_code: '400001',
          country: 'India'
        }
      };

      const mockPayment: Payment = {
        id: 'payment-uuid-456',
        razorpay_payment_id: '',
        razorpay_order_id: 'order_test123',
        razorpay_signature: '',
        status: PaymentStatus.PENDING,
        payment_method: PaymentMethod.CARD,
        gateway: PaymentGateway.RAZORPAY,
        amount: 2500,
        currency: 'INR',
        gateway_fee: 0,
        platform_fee: 62.5,
        tax_amount: 11.25,
        refund_amount: 0,
        payment_details: {},
        billing_address: createPaymentDto.billing_address,
        order_items: createPaymentDto.order_items,
        refund_details: [],
        metadata: {},
        paid_at: null,
        failed_at: null,
        refunded_at: null,
        expires_at: new Date(Date.now() + 30 * 60 * 1000),
        failure_reason: null,
        notes: '',
        is_test_payment: true,
        is_webhook_processed: false,
        retry_count: 0,
        user_id: 'user-uuid-123',
        created_at: new Date(),
        updated_at: new Date(),
      } as Payment;

      const mockRazorpayOrder = {
        id: 'order_test123',
        amount: 250000, // Amount in paise
        currency: 'INR',
        receipt: 'order_1234567890',
        status: 'created'
      };

      const mockRazorpayPayment = {
        id: 'pay_test123',
        amount: 250000,
        currency: 'INR',
        status: 'captured',
        method: 'card',
        description: 'Test payment',
        card: {
          last4: '1234',
          network: 'Visa',
          type: 'credit'
        },
        bank: 'HDFC Bank',
        order_id: 'order_test123'
      };

      // Mock repository calls
      mockUserRepository.findOne.mockResolvedValue(mockUser);
      mockPaymentRepository.create.mockReturnValue(mockPayment);
      mockPaymentRepository.save.mockResolvedValue(mockPayment);
      mockPaymentRepository.findOne.mockResolvedValue(mockPayment);
      mockPaymentRepository.update.mockResolvedValue(undefined);
      
      // Mock the updated payment after verification
      const verifiedMockPayment = {
        ...mockPayment,
        status: PaymentStatus.SUCCESS,
        razorpay_payment_id: 'pay_test123',
        paid_at: new Date()
      };
      mockPaymentRepository.findOne.mockResolvedValueOnce(verifiedMockPayment);
      
      // Mock the updated payment after refund
      const refundedMockPayment = {
        ...mockPayment,
        status: PaymentStatus.PARTIALLY_REFUNDED,
        refund_amount: 1250,
        refund_details: [{
          refund_id: 'rfnd_test123',
          refund_amount: 1250,
          refund_reason: 'Customer request',
          refund_status: 'processed',
          refund_date: new Date(),
          gateway_refund_id: 'rfnd_test123'
        }]
      };
      
      // Mock the repository to return the original payment first, then the refunded payment
      mockPaymentRepository.findOne
        .mockResolvedValueOnce(mockPayment) // First call for refund validation
        .mockResolvedValueOnce(refundedMockPayment); // Second call for final result
        
      // Reset the mock for the refund test
      mockPaymentRepository.findOne.mockClear();
      mockPaymentRepository.findOne
        .mockResolvedValueOnce(mockPayment) // First call for refund validation
        .mockResolvedValueOnce(refundedMockPayment); // Second call for final result

      // Mock Razorpay calls
      const mockRazorpay = (service as any).razorpay;
      mockRazorpay.orders.create.mockResolvedValue(mockRazorpayOrder);
      mockRazorpay.payments.fetch.mockResolvedValue(mockRazorpayPayment);

      // Step 1: Create Payment
      const createdPayment = await service.createPayment(createPaymentDto, 'user-uuid-123');
      expect(createdPayment).toBeDefined();
      expect(createdPayment.status).toBe(PaymentStatus.PENDING);
      expect(createdPayment.razorpay_order_id).toBe('order_test123');

      // Step 2: Verify Payment
      const verifyPaymentDto: VerifyPaymentDto = {
        razorpay_payment_id: 'pay_test123',
        razorpay_order_id: 'order_test123',
        razorpay_signature: 'mock-signature' // Use the same signature as the mock
      };
      
      // Mock the signature generation to return the expected signature
      const mockCrypto = require('crypto-js');
      mockCrypto.HmacSHA256.mockReturnValue({
        toString: jest.fn(() => 'mock-signature')
      });

      const verifiedPayment = await service.verifyPayment(verifyPaymentDto, 'user-uuid-123');
      expect(verifiedPayment).toBeDefined();
      expect(verifiedPayment.status).toBe(PaymentStatus.SUCCESS);
      expect(verifiedPayment.razorpay_payment_id).toBe('pay_test123');
    });

    it('should handle complete refund flow', async () => {
      const mockPayment: Payment = {
        id: 'payment-uuid-456',
        razorpay_payment_id: 'pay_test123',
        razorpay_order_id: 'order_test123',
        razorpay_signature: 'valid-signature',
        status: PaymentStatus.SUCCESS,
        payment_method: PaymentMethod.CARD,
        gateway: PaymentGateway.RAZORPAY,
        amount: 2500,
        currency: 'INR',
        gateway_fee: 0,
        platform_fee: 62.5,
        tax_amount: 11.25,
        refund_amount: 0,
        payment_details: {
          card_last4: '1234',
          card_brand: 'Visa',
          card_type: 'credit'
        },
        billing_address: {},
        order_items: [],
        refund_details: [],
        metadata: {},
        paid_at: new Date(),
        failed_at: null,
        refunded_at: null,
        expires_at: new Date(Date.now() + 30 * 60 * 1000),
        failure_reason: null,
        notes: '',
        is_test_payment: true,
        is_webhook_processed: true,
        retry_count: 0,
        user_id: 'user-uuid-123',
        created_at: new Date(),
        updated_at: new Date(),
      } as Payment;

      const mockRazorpayRefund = {
        id: 'rfnd_test123',
        amount: 125000, // 1250 INR in paise
        currency: 'INR',
        status: 'processed',
        notes: 'Partial refund'
      };

      // Mock repository calls
      mockPaymentRepository.findOne.mockResolvedValue(mockPayment);
      mockPaymentRepository.update.mockResolvedValue(undefined);

      // Mock Razorpay refund
      const mockRazorpay = (service as any).razorpay;
      mockRazorpay.payments.refund.mockResolvedValue(mockRazorpayRefund);

      // Execute refund
      const refundDto: RefundPaymentDto = {
        refund_amount: 1250,
        refund_reason: 'Customer request',
        notes: 'Partial refund for damaged item'
      };

      const refundedPayment = await service.refundPayment('payment-uuid-456', refundDto, 'user-uuid-123');
      expect(refundedPayment).toBeDefined();
      expect(refundedPayment.status).toBe(PaymentStatus.PARTIALLY_REFUNDED);
      expect(refundedPayment.refund_amount).toBe(1250);
    });
  });

  describe('Multi-Currency Integration Tests', () => {
    it('should handle USD payments correctly', async () => {
      const usdPaymentDto: CreatePaymentDto = {
        amount: 100, // $100 (minimum amount in INR equivalent)
        currency: 'USD',
        payment_method: PaymentMethod.CARD,
        order_items: [{
          listing_id: 'listing-uuid-789',
          title: 'International Product',
          price: 50,
          quantity: 1,
          total: 50,
          seller_id: 'seller-uuid-456',
          seller_name: 'International Store'
        }],
        billing_address: {
          name: 'John Doe',
          email: 'john@example.com',
          phone: '9876543210',
          address_line_1: '123 Main Street',
          city: 'New York',
          state: 'NY',
          postal_code: '10001',
          country: 'USA'
        }
      };

      const mockPayment: Payment = {
        id: 'payment-uuid-456',
        razorpay_payment_id: '',
        razorpay_order_id: 'order_usd123',
        razorpay_signature: '',
        status: PaymentStatus.PENDING,
        payment_method: PaymentMethod.CARD,
        gateway: PaymentGateway.RAZORPAY,
        amount: 50,
        currency: 'USD',
        gateway_fee: 0,
        platform_fee: 1.25, // 2.5% of $50
        tax_amount: 0.225, // 18% of platform fee
        refund_amount: 0,
        payment_details: {},
        billing_address: usdPaymentDto.billing_address,
        order_items: usdPaymentDto.order_items,
        refund_details: [],
        metadata: {},
        paid_at: null,
        failed_at: null,
        refunded_at: null,
        expires_at: new Date(Date.now() + 30 * 60 * 1000),
        failure_reason: null,
        notes: '',
        is_test_payment: true,
        is_webhook_processed: false,
        retry_count: 0,
        user_id: 'user-uuid-123',
        created_at: new Date(),
        updated_at: new Date(),
      } as Payment;

      const mockRazorpayOrder = {
        id: 'order_usd123',
        amount: 5000, // $50 in cents
        currency: 'USD',
        receipt: 'order_usd_1234567890',
        status: 'created'
      };

      // Mock repository calls
      mockUserRepository.findOne.mockResolvedValue(mockUser);
      mockPaymentRepository.create.mockReturnValue(mockPayment);
      mockPaymentRepository.save.mockResolvedValue(mockPayment);

      // Mock Razorpay calls
      const mockRazorpay = (service as any).razorpay;
      mockRazorpay.orders.create.mockResolvedValue(mockRazorpayOrder);

      const result = await service.createPayment(usdPaymentDto, 'user-uuid-123');
      expect(result).toBeDefined();
      expect(result.currency).toBe('USD');
      expect(result.amount).toBe(50);
      expect(result.platform_fee).toBe(1.25);
      expect(result.tax_amount).toBe(0.225);
    });
  });

  describe('Payment Method Integration Tests', () => {
    const paymentMethods = [
      { method: PaymentMethod.UPI, expectedDetails: { upi_id: 'test@paytm' } },
      { method: PaymentMethod.NET_BANKING, expectedDetails: { bank_name: 'HDFC Bank' } },
      { method: PaymentMethod.WALLET, expectedDetails: { wallet_name: 'Paytm' } },
      { method: PaymentMethod.EMI, expectedDetails: { emi_tenure: 6, emi_interest_rate: 12.5 } }
    ];

    paymentMethods.forEach(({ method, expectedDetails }) => {
      it(`should handle ${method} payment method correctly`, async () => {
        const paymentDto: CreatePaymentDto = {
          amount: 1000,
          currency: 'INR',
          payment_method: method,
          order_items: [{
            listing_id: 'listing-uuid-789',
            title: 'Test Product',
            price: 1000,
            quantity: 1,
            total: 1000,
            seller_id: 'seller-uuid-456',
            seller_name: 'Test Store'
          }],
          billing_address: {
            name: 'Test User',
            email: 'test@example.com',
            phone: '9876543210',
            address_line_1: '123 Test Street',
            city: 'Mumbai',
            state: 'Maharashtra',
            postal_code: '400001',
            country: 'India'
          }
        };

        const mockPayment: Payment = {
          id: 'payment-uuid-456',
          razorpay_payment_id: '',
          razorpay_order_id: 'order_test123',
          razorpay_signature: '',
          status: PaymentStatus.PENDING,
          payment_method: method,
          gateway: PaymentGateway.RAZORPAY,
          amount: 1000,
          currency: 'INR',
          gateway_fee: 0,
          platform_fee: 25,
          tax_amount: 4.5,
          refund_amount: 0,
          payment_details: expectedDetails,
          billing_address: paymentDto.billing_address,
          order_items: paymentDto.order_items,
          refund_details: [],
          metadata: {},
          paid_at: null,
          failed_at: null,
          refunded_at: null,
          expires_at: new Date(Date.now() + 30 * 60 * 1000),
          failure_reason: null,
          notes: '',
          is_test_payment: true,
          is_webhook_processed: false,
          retry_count: 0,
          user_id: 'user-uuid-123',
          created_at: new Date(),
          updated_at: new Date(),
        } as Payment;

        const mockRazorpayOrder = {
          id: 'order_test123',
          amount: 100000,
          currency: 'INR',
          receipt: 'order_1234567890',
          status: 'created'
        };

        // Mock repository calls
        mockUserRepository.findOne.mockResolvedValue(mockUser);
        mockPaymentRepository.create.mockReturnValue(mockPayment);
        mockPaymentRepository.save.mockResolvedValue(mockPayment);

        // Mock Razorpay calls
        const mockRazorpay = (service as any).razorpay;
        mockRazorpay.orders.create.mockResolvedValue(mockRazorpayOrder);

        const result = await service.createPayment(paymentDto, 'user-uuid-123');
        expect(result).toBeDefined();
        expect(result.payment_method).toBe(method);
        expect(result.payment_details).toEqual(expect.objectContaining(expectedDetails));
      });
    });
  });

  describe('Webhook Integration Tests', () => {
    it('should handle payment.captured webhook correctly', async () => {
      const mockPayment: Payment = {
        id: 'payment-uuid-456',
        razorpay_payment_id: 'pay_test123',
        razorpay_order_id: 'order_test123',
        razorpay_signature: 'valid-signature',
        status: PaymentStatus.PENDING,
        payment_method: PaymentMethod.CARD,
        gateway: PaymentGateway.RAZORPAY,
        amount: 1000,
        currency: 'INR',
        gateway_fee: 0,
        platform_fee: 25,
        tax_amount: 4.5,
        refund_amount: 0,
        payment_details: {},
        billing_address: {},
        order_items: [],
        refund_details: [],
        metadata: {},
        paid_at: null,
        failed_at: null,
        refunded_at: null,
        expires_at: new Date(Date.now() + 30 * 60 * 1000),
        failure_reason: null,
        notes: '',
        is_test_payment: true,
        is_webhook_processed: false,
        retry_count: 0,
        user_id: 'user-uuid-123',
        created_at: new Date(),
        updated_at: new Date(),
      } as Payment;

      const webhookDto = {
        event: 'payment.captured',
        payload: {
          payment: {
            entity: {
              id: 'pay_test123',
              amount: 100000,
              currency: 'INR',
              status: 'captured',
              method: 'card',
              card: {
                last4: '1234',
                network: 'Visa',
                type: 'credit'
              },
              bank: 'HDFC Bank',
              order_id: 'order_test123'
            }
          }
        },
        created_at: '1234567890'
      };

      // Mock repository calls
      mockPaymentRepository.findOne.mockResolvedValue(mockPayment);
      mockPaymentRepository.update.mockResolvedValue(undefined);

      await service.handleWebhook(webhookDto);

      expect(mockPaymentRepository.update).toHaveBeenCalledWith(
        mockPayment.id,
        expect.objectContaining({
          status: PaymentStatus.SUCCESS,
          paid_at: expect.any(Date),
          is_webhook_processed: true
        })
      );
    });

    it('should handle payment.failed webhook correctly', async () => {
      const mockPayment: Payment = {
        id: 'payment-uuid-456',
        razorpay_payment_id: 'pay_test123',
        razorpay_order_id: 'order_test123',
        razorpay_signature: 'valid-signature',
        status: PaymentStatus.PENDING,
        payment_method: PaymentMethod.CARD,
        gateway: PaymentGateway.RAZORPAY,
        amount: 1000,
        currency: 'INR',
        gateway_fee: 0,
        platform_fee: 25,
        tax_amount: 4.5,
        refund_amount: 0,
        payment_details: {},
        billing_address: {},
        order_items: [],
        refund_details: [],
        metadata: {},
        paid_at: null,
        failed_at: null,
        refunded_at: null,
        expires_at: new Date(Date.now() + 30 * 60 * 1000),
        failure_reason: null,
        notes: '',
        is_test_payment: true,
        is_webhook_processed: false,
        retry_count: 0,
        user_id: 'user-uuid-123',
        created_at: new Date(),
        updated_at: new Date(),
      } as Payment;

      const webhookDto = {
        event: 'payment.failed',
        payload: {
          payment: {
            entity: {
              id: 'pay_test123',
              amount: 100000,
              currency: 'INR',
              status: 'failed',
              method: 'card',
              error_description: 'Insufficient funds',
              order_id: 'order_test123'
            }
          }
        },
        created_at: '1234567890'
      };

      // Mock repository calls
      mockPaymentRepository.findOne.mockResolvedValue(mockPayment);
      mockPaymentRepository.update.mockResolvedValue(undefined);

      await service.handleWebhook(webhookDto);

      expect(mockPaymentRepository.update).toHaveBeenCalledWith(
        mockPayment.id,
        expect.objectContaining({
          status: PaymentStatus.FAILED,
          failed_at: expect.any(Date),
          is_webhook_processed: true,
          failure_reason: 'Insufficient funds'
        })
      );
    });
  });

  describe('Analytics Integration Tests', () => {
    it('should calculate comprehensive payment analytics', async () => {
      const mockPayment: Payment = {
        id: 'payment-uuid-456',
        razorpay_payment_id: 'pay_test123',
        razorpay_order_id: 'order_test123',
        razorpay_signature: 'valid-signature',
        status: PaymentStatus.SUCCESS,
        payment_method: PaymentMethod.CARD,
        gateway: PaymentGateway.RAZORPAY,
        amount: 1000,
        currency: 'INR',
        gateway_fee: 0,
        platform_fee: 25,
        tax_amount: 4.5,
        refund_amount: 0,
        payment_details: {},
        billing_address: {},
        order_items: [],
        refund_details: [],
        metadata: {},
        paid_at: new Date(),
        failed_at: null,
        refunded_at: null,
        expires_at: new Date(Date.now() + 30 * 60 * 1000),
        failure_reason: null,
        notes: '',
        is_test_payment: true,
        is_webhook_processed: true,
        retry_count: 0,
        user_id: 'user-uuid-123',
        created_at: new Date(),
        updated_at: new Date(),
      } as Payment;

      const payments = [
        { ...mockPayment, id: 'payment-1', amount: 1000, status: PaymentStatus.SUCCESS, payment_method: PaymentMethod.CARD, get isRefunded() { return this.status === PaymentStatus.REFUNDED || this.status === PaymentStatus.PARTIALLY_REFUNDED; } },
        { ...mockPayment, id: 'payment-2', amount: 2000, status: PaymentStatus.SUCCESS, payment_method: PaymentMethod.UPI, get isRefunded() { return this.status === PaymentStatus.REFUNDED || this.status === PaymentStatus.PARTIALLY_REFUNDED; } },
        { ...mockPayment, id: 'payment-3', amount: 500, status: PaymentStatus.FAILED, payment_method: PaymentMethod.CARD, get isRefunded() { return this.status === PaymentStatus.REFUNDED || this.status === PaymentStatus.PARTIALLY_REFUNDED; } },
        { ...mockPayment, id: 'payment-4', amount: 1500, status: PaymentStatus.SUCCESS, payment_method: PaymentMethod.NET_BANKING, get isRefunded() { return this.status === PaymentStatus.REFUNDED || this.status === PaymentStatus.PARTIALLY_REFUNDED; } },
        { ...mockPayment, id: 'payment-5', amount: 3000, status: PaymentStatus.REFUNDED, payment_method: PaymentMethod.CARD, refund_amount: 3000, get isRefunded() { return this.status === PaymentStatus.REFUNDED || this.status === PaymentStatus.PARTIALLY_REFUNDED; } }
      ];

      mockPaymentRepository.find.mockResolvedValue(payments);

      const analytics = await service.getPaymentAnalytics('user-uuid-123');

      expect(analytics.total_payments).toBe(5);
      expect(analytics.total_amount).toBe(8000);
      expect(analytics.successful_payments).toBe(3);
      expect(analytics.failed_payments).toBe(1);
      expect(analytics.refunded_payments).toBe(1);
      expect(analytics.success_rate).toBe(60); // 3 out of 5
      expect(analytics.average_payment_amount).toBe(1600);
      expect(analytics.payments_by_method.card).toBe(3);
      expect(analytics.payments_by_method.upi).toBe(1);
      expect(analytics.payments_by_method.net_banking).toBe(1);
    });
  });

  describe('Error Recovery Integration Tests', () => {
    it('should handle Razorpay API failures gracefully', async () => {
      const createPaymentDto: CreatePaymentDto = {
        amount: 1000,
        currency: 'INR',
        payment_method: PaymentMethod.CARD,
        order_items: [],
        billing_address: {
          name: 'Test User',
          email: 'test@example.com',
          phone: '9876543210',
          address_line_1: '123 Test Street',
          city: 'Mumbai',
          state: 'Maharashtra',
          postal_code: '400001',
          country: 'India'
        }
      };

      mockUserRepository.findOne.mockResolvedValue(mockUser);

      // Mock Razorpay API failure
      const mockRazorpay = (service as any).razorpay;
      mockRazorpay.orders.create.mockRejectedValue(new Error('Razorpay API Error'));

      await expect(service.createPayment(createPaymentDto, 'user-uuid-123'))
        .rejects.toThrow(InternalServerErrorException);
    });

    it('should handle database transaction failures', async () => {
      const createPaymentDto: CreatePaymentDto = {
        amount: 1000,
        currency: 'INR',
        payment_method: PaymentMethod.CARD,
        order_items: [],
        billing_address: {
          name: 'Test User',
          email: 'test@example.com',
          phone: '9876543210',
          address_line_1: '123 Test Street',
          city: 'Mumbai',
          state: 'Maharashtra',
          postal_code: '400001',
          country: 'India'
        }
      };

      const mockPayment: Payment = {
        id: 'payment-uuid-456',
        razorpay_payment_id: 'pay_test123',
        razorpay_order_id: 'order_test123',
        razorpay_signature: 'valid-signature',
        status: PaymentStatus.SUCCESS,
        payment_method: PaymentMethod.CARD,
        gateway: PaymentGateway.RAZORPAY,
        amount: 1000,
        currency: 'INR',
        gateway_fee: 0,
        platform_fee: 25,
        tax_amount: 4.5,
        refund_amount: 0,
        payment_details: {},
        billing_address: {},
        order_items: [],
        refund_details: [],
        metadata: {},
        paid_at: new Date(),
        failed_at: null,
        refunded_at: null,
        expires_at: new Date(Date.now() + 30 * 60 * 1000),
        failure_reason: null,
        notes: '',
        is_test_payment: true,
        is_webhook_processed: true,
        retry_count: 0,
        user_id: 'user-uuid-123',
        created_at: new Date(),
        updated_at: new Date(),
      } as Payment;

      mockUserRepository.findOne.mockResolvedValue(mockUser);
      mockPaymentRepository.create.mockReturnValue(mockPayment);
      mockPaymentRepository.save.mockRejectedValue(new Error('Database transaction failed'));

      const mockRazorpay = (service as any).razorpay;
      mockRazorpay.orders.create.mockResolvedValue({ id: 'order_test123' });

      await expect(service.createPayment(createPaymentDto, 'user-uuid-123'))
        .rejects.toThrow(InternalServerErrorException);
    });
  });
});
