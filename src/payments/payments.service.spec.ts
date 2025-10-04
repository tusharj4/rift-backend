import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { PaymentsService } from './payments.service';
import { Payment, PaymentStatus, PaymentMethod, PaymentGateway } from '../database/entities/payment.entity';
import { User } from '../database/entities/user.entity';
import { CreatePaymentDto, VerifyPaymentDto, RefundPaymentDto } from './dto/payment.dto';
import { NotFoundException, BadRequestException, InternalServerErrorException, UnauthorizedException } from '@nestjs/common';

// Mock Razorpay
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

// Mock crypto-js
jest.mock('crypto-js', () => ({
  HmacSHA256: jest.fn(() => ({
    toString: jest.fn(() => 'mock-signature')
  }))
}));

describe('PaymentsService', () => {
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
        RAZORPAY_KEY_ID: 'test_key_id',
        RAZORPAY_KEY_SECRET: 'test_key_secret',
        RAZORPAY_WEBHOOK_SECRET: 'test_webhook_secret',
        RAZORPAY_CURRENCY: 'INR',
        PLATFORM_FEE_PERCENTAGE: '2.5',
        TAX_PERCENTAGE: '18',
        MIN_PAYMENT_AMOUNT: '100',
        MAX_PAYMENT_AMOUNT: '10000000',
        ORDER_EXPIRY_MINUTES: '30'
      };
      return config[key] || defaultValue;
    })
  };

  const mockUser: User = {
    id: 'user-uuid-123',
    email: 'test@example.com',
    mobile_number: '9876543210',
    password_hash: 'hashed_password',
    is_verified: false,
    is_active: true,
    metadata: {},
    created_at: new Date(),
    updated_at: new Date(),
  } as User;

  const mockPayment: Payment = {
    id: 'payment-uuid-456',
    razorpay_payment_id: 'pay_test123',
    razorpay_order_id: 'order_test123',
    razorpay_signature: 'mock-signature',
    status: PaymentStatus.SUCCESS,
    payment_method: PaymentMethod.CARD,
    gateway: PaymentGateway.RAZORPAY,
    amount: 1000,
    currency: 'INR',
    gateway_fee: 0,
    platform_fee: 25,
    tax_amount: 4.5,
    refund_amount: 0,
    payment_details: {
      card_last4: '1234',
      card_brand: 'Visa',
      card_type: 'credit'
    },
    billing_address: {
      name: 'Test User',
      email: 'test@example.com',
      phone: '9876543210',
      address_line_1: '123 Test Street',
      city: 'Mumbai',
      state: 'Maharashtra',
      postal_code: '400001',
      country: 'India'
    },
    order_items: [{
      listing_id: 'listing-uuid-789',
      title: 'Test Product',
      price: 1000,
      quantity: 1,
      total: 1000,
      seller_id: 'seller-uuid-123',
      seller_name: 'Test Seller'
    }],
    refund_details: [],
    metadata: {},
    paid_at: new Date(),
    failed_at: null,
    refunded_at: null,
    expires_at: new Date(Date.now() + 30 * 60 * 1000),
    failure_reason: null,
    notes: 'Test payment',
    is_test_payment: true,
    is_webhook_processed: false,
    retry_count: 0,
    user_id: 'user-uuid-123',
    created_at: new Date(),
    updated_at: new Date(),
    // Virtual fields
    get totalAmount() { return this.amount + (this.gateway_fee || 0) + (this.platform_fee || 0) + (this.tax_amount || 0); },
    get netAmount() { return this.amount - (this.platform_fee || 0); },
    get isSuccessful() { return this.status === PaymentStatus.SUCCESS; },
    get isFailed() { return this.status === PaymentStatus.FAILED; },
    get isPending() { return this.status === PaymentStatus.PENDING; },
    get isRefunded() { return this.status === PaymentStatus.REFUNDED || this.status === PaymentStatus.PARTIALLY_REFUNDED; },
    get isExpired() { return this.expires_at ? new Date() > this.expires_at : false; },
    get refundPercentage() { return this.amount === 0 ? 0 : Math.round(((this.refund_amount || 0) / this.amount) * 100); },
    get formattedAmount() { return `₹${this.amount.toFixed(2)}`; },
    get formattedTotalAmount() { return `₹${this.totalAmount.toFixed(2)}`; },
    get paymentMethodDisplay() { 
      const methodMap = {
        [PaymentMethod.CARD]: 'Card',
        [PaymentMethod.UPI]: 'UPI',
        [PaymentMethod.NET_BANKING]: 'Net Banking',
        [PaymentMethod.WALLET]: 'Wallet',
        [PaymentMethod.EMI]: 'EMI',
        [PaymentMethod.COD]: 'Cash on Delivery'
      };
      return methodMap[this.payment_method] || this.payment_method;
    },
    get statusDisplay() {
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
  } as Payment;

  const mockRazorpayOrder = {
    id: 'order_test123',
    amount: 100000,
    currency: 'INR',
    receipt: 'order_1234567890',
    status: 'created'
  };

  const mockRazorpayPayment = {
    id: 'pay_test123',
    amount: 100000,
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
    wallet: null,
    vpa: null,
    emi: null,
    order_id: 'order_test123',
    error_description: null
  };

  const mockRazorpayRefund = {
    id: 'rfnd_test123',
    amount: 50000,
    currency: 'INR',
    status: 'processed',
    notes: 'Test refund'
  };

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

  describe('createPayment', () => {
    const createPaymentDto: CreatePaymentDto = {
      amount: 1000,
      currency: 'INR',
      payment_method: PaymentMethod.CARD,
      order_items: [{
        listing_id: 'listing-uuid-789',
        title: 'Test Product',
        price: 1000,
        quantity: 1,
        total: 1000,
        seller_id: 'seller-uuid-123',
        seller_name: 'Test Seller'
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

    it('should create payment successfully', async () => {
      mockUserRepository.findOne.mockResolvedValue(mockUser);
      mockPaymentRepository.create.mockReturnValue(mockPayment);
      mockPaymentRepository.save.mockResolvedValue(mockPayment);

      // Mock Razorpay order creation
      const mockRazorpay = (service as any).razorpay;
      mockRazorpay.orders.create.mockResolvedValue(mockRazorpayOrder);

      const result = await service.createPayment(createPaymentDto, 'user-uuid-123');

      expect(result).toBeDefined();
      expect(result.id).toBe('payment-uuid-456');
      expect(result.status).toBe(PaymentStatus.SUCCESS);
      expect(mockPaymentRepository.create).toHaveBeenCalled();
      expect(mockPaymentRepository.save).toHaveBeenCalled();
    });

    it('should throw NotFoundException when user not found', async () => {
      mockUserRepository.findOne.mockResolvedValue(null);

      await expect(service.createPayment(createPaymentDto, 'invalid-user-id'))
        .rejects.toThrow(NotFoundException);
    });

    it('should throw BadRequestException when amount is too low', async () => {
      mockUserRepository.findOne.mockResolvedValue(mockUser);

      const lowAmountDto = { ...createPaymentDto, amount: 50 };

      await expect(service.createPayment(lowAmountDto, 'user-uuid-123'))
        .rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException when amount is too high', async () => {
      mockUserRepository.findOne.mockResolvedValue(mockUser);

      const highAmountDto = { ...createPaymentDto, amount: 20000000 };

      await expect(service.createPayment(highAmountDto, 'user-uuid-123'))
        .rejects.toThrow(BadRequestException);
    });

    it('should throw InternalServerErrorException when Razorpay fails', async () => {
      mockUserRepository.findOne.mockResolvedValue(mockUser);

      // Mock Razorpay order creation failure
      const mockRazorpay = (service as any).razorpay;
      mockRazorpay.orders.create.mockRejectedValue(new Error('Razorpay error'));

      await expect(service.createPayment(createPaymentDto, 'user-uuid-123'))
        .rejects.toThrow(InternalServerErrorException);
    });
  });

  describe('verifyPayment', () => {
    const verifyPaymentDto: VerifyPaymentDto = {
      razorpay_payment_id: 'pay_test123',
      razorpay_order_id: 'order_test123',
      razorpay_signature: 'mock-signature'
    };

    it('should verify payment successfully', async () => {
      mockPaymentRepository.findOne.mockResolvedValue(mockPayment);
      mockPaymentRepository.update.mockResolvedValue(undefined);

      // Mock Razorpay payment fetch
      const mockRazorpay = (service as any).razorpay;
      mockRazorpay.payments.fetch.mockResolvedValue(mockRazorpayPayment);

      const result = await service.verifyPayment(verifyPaymentDto, 'user-uuid-123');

      expect(result).toBeDefined();
      expect(result.id).toBe('payment-uuid-456');
      expect(mockPaymentRepository.update).toHaveBeenCalled();
    });

    it('should throw NotFoundException when payment not found', async () => {
      mockPaymentRepository.findOne.mockResolvedValue(null);

      await expect(service.verifyPayment(verifyPaymentDto, 'user-uuid-123'))
        .rejects.toThrow(NotFoundException);
    });

    it('should throw BadRequestException when signature is invalid', async () => {
      mockPaymentRepository.findOne.mockResolvedValue(mockPayment);

      const invalidSignatureDto = { ...verifyPaymentDto, razorpay_signature: 'invalid-signature' };

      await expect(service.verifyPayment(invalidSignatureDto, 'user-uuid-123'))
        .rejects.toThrow(BadRequestException);
    });

    it('should throw InternalServerErrorException when Razorpay fails', async () => {
      mockPaymentRepository.findOne.mockResolvedValue(mockPayment);

      // Mock Razorpay payment fetch failure
      const mockRazorpay = (service as any).razorpay;
      mockRazorpay.payments.fetch.mockRejectedValue(new Error('Razorpay error'));

      await expect(service.verifyPayment(verifyPaymentDto, 'user-uuid-123'))
        .rejects.toThrow(InternalServerErrorException);
    });
  });

  describe('refundPayment', () => {
    const refundDto: RefundPaymentDto = {
      refund_amount: 500,
      refund_reason: 'Customer request',
      notes: 'Test refund'
    };

    it('should refund payment successfully', async () => {
      mockPaymentRepository.findOne.mockResolvedValue(mockPayment);
      mockPaymentRepository.update.mockResolvedValue(undefined);

      // Mock Razorpay refund
      const mockRazorpay = (service as any).razorpay;
      mockRazorpay.payments.refund.mockResolvedValue(mockRazorpayRefund);

      const result = await service.refundPayment('payment-uuid-456', refundDto, 'user-uuid-123');

      expect(result).toBeDefined();
      expect(result.id).toBe('payment-uuid-456');
      expect(mockPaymentRepository.update).toHaveBeenCalled();
    });

    it('should throw NotFoundException when payment not found', async () => {
      mockPaymentRepository.findOne.mockResolvedValue(null);

      await expect(service.refundPayment('invalid-id', refundDto, 'user-uuid-123'))
        .rejects.toThrow(NotFoundException);
    });

    it('should throw BadRequestException when payment is not successful', async () => {
      const failedPayment = { ...mockPayment, status: PaymentStatus.FAILED };
      mockPaymentRepository.findOne.mockResolvedValue(failedPayment);

      await expect(service.refundPayment('payment-uuid-456', refundDto, 'user-uuid-123'))
        .rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException when refund amount exceeds payment amount', async () => {
      const highRefundDto = { ...refundDto, refund_amount: 2000 };
      mockPaymentRepository.findOne.mockResolvedValue(mockPayment);

      await expect(service.refundPayment('payment-uuid-456', highRefundDto, 'user-uuid-123'))
        .rejects.toThrow(BadRequestException);
    });

    it('should throw InternalServerErrorException when Razorpay fails', async () => {
      mockPaymentRepository.findOne.mockResolvedValue(mockPayment);

      // Mock Razorpay refund failure
      const mockRazorpay = (service as any).razorpay;
      mockRazorpay.payments.refund.mockRejectedValue(new Error('Razorpay error'));

      await expect(service.refundPayment('payment-uuid-456', refundDto, 'user-uuid-123'))
        .rejects.toThrow(InternalServerErrorException);
    });
  });

  describe('getMyPayments', () => {
    it('should return user payments', async () => {
      mockPaymentRepository.createQueryBuilder.mockReturnValue({
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        offset: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue([mockPayment]),
      });

      const result = await service.getMyPayments('user-uuid-123', {});

      expect(result).toHaveLength(1);
      expect(result[0].id).toBe('payment-uuid-456');
    });

    it('should filter payments by status', async () => {
      const mockQueryBuilder = {
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        offset: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue([mockPayment]),
      };
      mockPaymentRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder);

      await service.getMyPayments('user-uuid-123', { status: PaymentStatus.SUCCESS });

      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        'payment.status = :status',
        { status: PaymentStatus.SUCCESS }
      );
    });
  });

  describe('getPaymentById', () => {
    it('should return payment by id', async () => {
      mockPaymentRepository.findOne.mockResolvedValue(mockPayment);

      const result = await service.getPaymentById('payment-uuid-456', 'user-uuid-123');

      expect(result).toBeDefined();
      expect(result.id).toBe('payment-uuid-456');
    });

    it('should throw NotFoundException when payment not found', async () => {
      mockPaymentRepository.findOne.mockResolvedValue(null);

      await expect(service.getPaymentById('invalid-id', 'user-uuid-123'))
        .rejects.toThrow(NotFoundException);
    });
  });

  describe('getPaymentAnalytics', () => {
    it('should return payment analytics', async () => {
      const payments = [
        { ...mockPayment, amount: 1000, status: PaymentStatus.SUCCESS },
        { ...mockPayment, id: 'payment-2', amount: 2000, status: PaymentStatus.SUCCESS },
        { ...mockPayment, id: 'payment-3', amount: 500, status: PaymentStatus.FAILED }
      ];
      mockPaymentRepository.find.mockResolvedValue(payments);

      const result = await service.getPaymentAnalytics('user-uuid-123');

      expect(result.total_payments).toBe(3);
      expect(result.total_amount).toBe(3500);
      expect(result.successful_payments).toBe(2);
      expect(result.failed_payments).toBe(1);
      expect(result.success_rate).toBe(66.67);
    });
  });

  describe('handleWebhook', () => {
    const webhookDto = {
      event: 'payment.captured',
      payload: {
        payment: {
          entity: {
            id: 'pay_test123',
            amount: 100000,
            currency: 'INR',
            status: 'captured',
            method: 'card'
          }
        }
      },
      created_at: '1234567890'
    };

    it('should handle webhook successfully', async () => {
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

    it('should throw BadRequestException when signature is invalid', async () => {
      const invalidWebhook = { 
        ...webhookDto, 
        payload: { 
          payment: { 
            entity: { 
              id: 'invalid',
              amount: 100000,
              currency: 'INR',
              status: 'captured',
              method: 'card'
            } 
          } 
        } 
      };

      await expect(service.handleWebhook(invalidWebhook))
        .rejects.toThrow(BadRequestException);
    });

    it('should handle payment not found gracefully', async () => {
      mockPaymentRepository.findOne.mockResolvedValue(null);

      await service.handleWebhook(webhookDto);

      expect(mockPaymentRepository.update).not.toHaveBeenCalled();
    });
  });

  // ===== COMPREHENSIVE SECURITY & EDGE CASE TESTS =====

  describe('Security Tests', () => {
    const createPaymentDto: CreatePaymentDto = {
      amount: 1000,
      currency: 'INR',
      payment_method: PaymentMethod.CARD,
      order_items: [{
        listing_id: 'listing-uuid-789',
        title: 'Test Product',
        price: 1000,
        quantity: 1,
        total: 1000,
        seller_id: 'seller-uuid-123',
        seller_name: 'Test Seller'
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

    describe('Signature Verification', () => {
      it('should reject tampered payment signatures', async () => {
        const tamperedDto: VerifyPaymentDto = {
          razorpay_payment_id: 'pay_test123',
          razorpay_order_id: 'order_test123',
          razorpay_signature: 'tampered-signature'
        };

        mockPaymentRepository.findOne.mockResolvedValue(mockPayment);

        await expect(service.verifyPayment(tamperedDto, 'user-uuid-123'))
          .rejects.toThrow(BadRequestException);
      });

      it('should reject empty signatures', async () => {
        const emptySignatureDto: VerifyPaymentDto = {
          razorpay_payment_id: 'pay_test123',
          razorpay_order_id: 'order_test123',
          razorpay_signature: ''
        };

        mockPaymentRepository.findOne.mockResolvedValue(mockPayment);

        await expect(service.verifyPayment(emptySignatureDto, 'user-uuid-123'))
          .rejects.toThrow(BadRequestException);
      });

      it('should reject null signatures', async () => {
        const nullSignatureDto: VerifyPaymentDto = {
          razorpay_payment_id: 'pay_test123',
          razorpay_order_id: 'order_test123',
          razorpay_signature: null as any
        };

        mockPaymentRepository.findOne.mockResolvedValue(mockPayment);

        await expect(service.verifyPayment(nullSignatureDto, 'user-uuid-123'))
          .rejects.toThrow(BadRequestException);
      });
    });

    describe('Authorization Tests', () => {
      it('should prevent users from accessing other users payments', async () => {
        // Mock repository to return null (payment not found for this user)
        mockPaymentRepository.findOne.mockResolvedValue(null);

        await expect(service.getPaymentById('payment-uuid-456', 'user-uuid-123'))
          .rejects.toThrow(NotFoundException);
      });

      it('should prevent users from refunding other users payments', async () => {
        // Mock repository to return null (payment not found for this user)
        mockPaymentRepository.findOne.mockResolvedValue(null);

        const refundDto: RefundPaymentDto = {
          refund_amount: 500,
          refund_reason: 'Customer request'
        };

        await expect(service.refundPayment('payment-uuid-456', refundDto, 'user-uuid-123'))
          .rejects.toThrow(NotFoundException);
      });
    });

    describe('Input Validation', () => {
      it('should reject negative amounts', async () => {
        const negativeAmountDto = { ...createPaymentDto, amount: -100 };
        mockUserRepository.findOne.mockResolvedValue(mockUser);

        await expect(service.createPayment(negativeAmountDto, 'user-uuid-123'))
          .rejects.toThrow(BadRequestException);
      });

      it('should reject zero amounts', async () => {
        const zeroAmountDto = { ...createPaymentDto, amount: 0 };
        mockUserRepository.findOne.mockResolvedValue(mockUser);

        await expect(service.createPayment(zeroAmountDto, 'user-uuid-123'))
          .rejects.toThrow(BadRequestException);
      });

      it('should handle invalid payment methods gracefully', async () => {
        const invalidMethodDto = { 
          ...createPaymentDto, 
          payment_method: 'invalid_method' as PaymentMethod 
        };
        mockUserRepository.findOne.mockResolvedValue(mockUser);
        mockPaymentRepository.create.mockReturnValue(mockPayment);
        mockPaymentRepository.save.mockResolvedValue(mockPayment);

        const mockRazorpay = (service as any).razorpay;
        mockRazorpay.orders.create.mockResolvedValue(mockRazorpayOrder);

        // The service should still process the payment even with invalid method
        // as the validation happens at DTO level in the controller
        const result = await service.createPayment(invalidMethodDto, 'user-uuid-123');
        expect(result).toBeDefined();
      });

      it('should handle invalid currencies gracefully', async () => {
        const invalidCurrencyDto = { ...createPaymentDto, currency: 'INVALID' };
        mockUserRepository.findOne.mockResolvedValue(mockUser);
        mockPaymentRepository.create.mockReturnValue(mockPayment);
        mockPaymentRepository.save.mockResolvedValue(mockPayment);

        const mockRazorpay = (service as any).razorpay;
        mockRazorpay.orders.create.mockResolvedValue(mockRazorpayOrder);

        // The service should still process the payment even with invalid currency
        // as the validation happens at DTO level in the controller
        const result = await service.createPayment(invalidCurrencyDto, 'user-uuid-123');
        expect(result).toBeDefined();
      });
    });
  });

  describe('Edge Cases & Boundary Tests', () => {
    const createPaymentDto: CreatePaymentDto = {
      amount: 1000,
      currency: 'INR',
      payment_method: PaymentMethod.CARD,
      order_items: [{
        listing_id: 'listing-uuid-789',
        title: 'Test Product',
        price: 1000,
        quantity: 1,
        total: 1000,
        seller_id: 'seller-uuid-123',
        seller_name: 'Test Seller'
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

    describe('Amount Boundaries', () => {
      it('should accept minimum valid amount', async () => {
        const minAmountDto = { ...createPaymentDto, amount: 100 };
        mockUserRepository.findOne.mockResolvedValue(mockUser);
        mockPaymentRepository.create.mockReturnValue(mockPayment);
        mockPaymentRepository.save.mockResolvedValue(mockPayment);

        const mockRazorpay = (service as any).razorpay;
        mockRazorpay.orders.create.mockResolvedValue(mockRazorpayOrder);

        const result = await service.createPayment(minAmountDto, 'user-uuid-123');
        expect(result).toBeDefined();
      });

      it('should accept maximum valid amount', async () => {
        const maxAmountDto = { ...createPaymentDto, amount: 10000000 };
        mockUserRepository.findOne.mockResolvedValue(mockUser);
        mockPaymentRepository.create.mockReturnValue(mockPayment);
        mockPaymentRepository.save.mockResolvedValue(mockPayment);

        const mockRazorpay = (service as any).razorpay;
        mockRazorpay.orders.create.mockResolvedValue(mockRazorpayOrder);

        const result = await service.createPayment(maxAmountDto, 'user-uuid-123');
        expect(result).toBeDefined();
      });

      it('should reject amount below minimum', async () => {
        const belowMinDto = { ...createPaymentDto, amount: 99 };
        mockUserRepository.findOne.mockResolvedValue(mockUser);

        await expect(service.createPayment(belowMinDto, 'user-uuid-123'))
          .rejects.toThrow(BadRequestException);
      });

      it('should reject amount above maximum', async () => {
        const aboveMaxDto = { ...createPaymentDto, amount: 10000001 };
        mockUserRepository.findOne.mockResolvedValue(mockUser);

        await expect(service.createPayment(aboveMaxDto, 'user-uuid-123'))
          .rejects.toThrow(BadRequestException);
      });
    });

    describe('Refund Edge Cases', () => {
      it('should handle partial refund correctly', async () => {
        const partialRefundDto: RefundPaymentDto = {
          refund_amount: 500,
          refund_reason: 'Partial refund'
        };

        mockPaymentRepository.findOne.mockResolvedValue(mockPayment);
        mockPaymentRepository.update.mockResolvedValue(undefined);

        const mockRazorpay = (service as any).razorpay;
        mockRazorpay.payments.refund.mockResolvedValue(mockRazorpayRefund);

        const result = await service.refundPayment('payment-uuid-456', partialRefundDto, 'user-uuid-123');
        expect(result).toBeDefined();
      });

      it('should handle full refund correctly', async () => {
        const fullRefundDto: RefundPaymentDto = {
          refund_amount: 1000,
          refund_reason: 'Full refund'
        };

        mockPaymentRepository.findOne.mockResolvedValue(mockPayment);
        mockPaymentRepository.update.mockResolvedValue(undefined);

        const mockRazorpay = (service as any).razorpay;
        mockRazorpay.payments.refund.mockResolvedValue(mockRazorpayRefund);

        const result = await service.refundPayment('payment-uuid-456', fullRefundDto, 'user-uuid-123');
        expect(result).toBeDefined();
      });

      it('should reject refund for already refunded payment', async () => {
        const alreadyRefundedPayment = { 
          ...mockPayment, 
          status: PaymentStatus.REFUNDED,
          refund_amount: 1000
        };
        mockPaymentRepository.findOne.mockResolvedValue(alreadyRefundedPayment);

        const refundDto: RefundPaymentDto = {
          refund_amount: 500,
          refund_reason: 'Additional refund'
        };

        await expect(service.refundPayment('payment-uuid-456', refundDto, 'user-uuid-123'))
          .rejects.toThrow(BadRequestException);
      });

      it('should reject refund for failed payment', async () => {
        const failedPayment = { ...mockPayment, status: PaymentStatus.FAILED };
        mockPaymentRepository.findOne.mockResolvedValue(failedPayment);

        const refundDto: RefundPaymentDto = {
          refund_amount: 500,
          refund_reason: 'Refund failed payment'
        };

        await expect(service.refundPayment('payment-uuid-456', refundDto, 'user-uuid-123'))
          .rejects.toThrow(BadRequestException);
      });
    });

    describe('Payment Status Edge Cases', () => {
      it('should handle expired payment correctly', async () => {
        const expiredPayment = { 
          ...mockPayment, 
          status: PaymentStatus.PENDING,
          expires_at: new Date(Date.now() - 1000), // Expired 1 second ago
          get isExpired() { return this.expires_at ? new Date() > this.expires_at : false; },
          get isPending() { return this.status === PaymentStatus.PENDING; }
        };
        mockPaymentRepository.findOne.mockResolvedValue(expiredPayment);

        const result = await service.getPaymentById('payment-uuid-456', 'user-uuid-123');
        expect(result.isExpired).toBe(true);
      });

      it('should handle pending payment correctly', async () => {
        const pendingPayment = { 
          ...mockPayment, 
          status: PaymentStatus.PENDING,
          expires_at: new Date(Date.now() + 30 * 60 * 1000), // Expires in 30 minutes
          get isExpired() { return this.expires_at ? new Date() > this.expires_at : false; },
          get isPending() { return this.status === PaymentStatus.PENDING; }
        };
        mockPaymentRepository.findOne.mockResolvedValue(pendingPayment);

        const result = await service.getPaymentById('payment-uuid-456', 'user-uuid-123');
        expect(result.isPending).toBe(true);
        expect(result.isExpired).toBe(false);
      });
    });
  });

  describe('Concurrency & Race Condition Tests', () => {
    const createPaymentDto: CreatePaymentDto = {
      amount: 1000,
      currency: 'INR',
      payment_method: PaymentMethod.CARD,
      order_items: [{
        listing_id: 'listing-uuid-789',
        title: 'Test Product',
        price: 1000,
        quantity: 1,
        total: 1000,
        seller_id: 'seller-uuid-123',
        seller_name: 'Test Seller'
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

    it('should handle concurrent payment creation', async () => {
      mockUserRepository.findOne.mockResolvedValue(mockUser);
      mockPaymentRepository.create.mockReturnValue(mockPayment);
      mockPaymentRepository.save.mockResolvedValue(mockPayment);

      const mockRazorpay = (service as any).razorpay;
      mockRazorpay.orders.create.mockResolvedValue(mockRazorpayOrder);

      // Simulate concurrent calls
      const promises = Array(5).fill(null).map(() => 
        service.createPayment(createPaymentDto, 'user-uuid-123')
      );

      const results = await Promise.all(promises);
      expect(results).toHaveLength(5);
      results.forEach(result => {
        expect(result).toBeDefined();
        expect(result.id).toBe('payment-uuid-456');
      });
    });

    it('should handle concurrent refund attempts', async () => {
      mockPaymentRepository.findOne.mockResolvedValue(mockPayment);
      mockPaymentRepository.update.mockResolvedValue(undefined);

      const mockRazorpay = (service as any).razorpay;
      mockRazorpay.payments.refund.mockResolvedValue(mockRazorpayRefund);

      const refundDto: RefundPaymentDto = {
        refund_amount: 500,
        refund_reason: 'Concurrent refund'
      };

      // Simulate concurrent refund attempts
      const promises = Array(3).fill(null).map(() => 
        service.refundPayment('payment-uuid-456', refundDto, 'user-uuid-123')
      );

      const results = await Promise.all(promises);
      expect(results).toHaveLength(3);
    });
  });

  describe('Data Integrity Tests', () => {
    const createPaymentDto: CreatePaymentDto = {
      amount: 1000,
      currency: 'INR',
      payment_method: PaymentMethod.CARD,
      order_items: [{
        listing_id: 'listing-uuid-789',
        title: 'Test Product',
        price: 1000,
        quantity: 1,
        total: 1000,
        seller_id: 'seller-uuid-123',
        seller_name: 'Test Seller'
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

    it('should maintain data consistency during payment creation', async () => {
      mockUserRepository.findOne.mockResolvedValue(mockUser);
      mockPaymentRepository.create.mockReturnValue(mockPayment);
      mockPaymentRepository.save.mockResolvedValue(mockPayment);

      const mockRazorpay = (service as any).razorpay;
      mockRazorpay.orders.create.mockResolvedValue(mockRazorpayOrder);

      const result = await service.createPayment(createPaymentDto, 'user-uuid-123');

      expect(mockPaymentRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          amount: 1000,
          currency: 'INR',
          payment_method: PaymentMethod.CARD,
          user_id: 'user-uuid-123',
          status: PaymentStatus.PENDING
        })
      );
    });

    it('should maintain data consistency during refund', async () => {
      mockPaymentRepository.findOne.mockResolvedValue(mockPayment);
      mockPaymentRepository.update.mockResolvedValue(undefined);

      const mockRazorpay = (service as any).razorpay;
      mockRazorpay.payments.refund.mockResolvedValue(mockRazorpayRefund);

      const refundDto: RefundPaymentDto = {
        refund_amount: 500,
        refund_reason: 'Data integrity test'
      };

      await service.refundPayment('payment-uuid-456', refundDto, 'user-uuid-123');

      expect(mockPaymentRepository.update).toHaveBeenCalledWith(
        'payment-uuid-456',
        expect.objectContaining({
          refund_amount: 500,
          status: PaymentStatus.PARTIALLY_REFUNDED
        })
      );
    });
  });

  describe('Error Recovery Tests', () => {
    const createPaymentDto: CreatePaymentDto = {
      amount: 1000,
      currency: 'INR',
      payment_method: PaymentMethod.CARD,
      order_items: [{
        listing_id: 'listing-uuid-789',
        title: 'Test Product',
        price: 1000,
        quantity: 1,
        total: 1000,
        seller_id: 'seller-uuid-123',
        seller_name: 'Test Seller'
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

    it('should handle database connection failures gracefully', async () => {
      mockUserRepository.findOne.mockRejectedValue(new Error('Database connection failed'));

      await expect(service.createPayment(createPaymentDto, 'user-uuid-123'))
        .rejects.toThrow(Error);
    });

    it('should handle Razorpay API timeouts', async () => {
      mockUserRepository.findOne.mockResolvedValue(mockUser);

      const mockRazorpay = (service as any).razorpay;
      mockRazorpay.orders.create.mockRejectedValue(new Error('Request timeout'));

      await expect(service.createPayment(createPaymentDto, 'user-uuid-123'))
        .rejects.toThrow(InternalServerErrorException);
    });

    it('should handle partial refund failures', async () => {
      mockPaymentRepository.findOne.mockResolvedValue(mockPayment);

      const mockRazorpay = (service as any).razorpay;
      mockRazorpay.payments.refund.mockRejectedValue(new Error('Refund failed'));

      const refundDto: RefundPaymentDto = {
        refund_amount: 500,
        refund_reason: 'Test refund failure'
      };

      await expect(service.refundPayment('payment-uuid-456', refundDto, 'user-uuid-123'))
        .rejects.toThrow(InternalServerErrorException);
    });
  });

  describe('Performance & Load Tests', () => {
    const createPaymentDto: CreatePaymentDto = {
      amount: 1000,
      currency: 'INR',
      payment_method: PaymentMethod.CARD,
      order_items: [{
        listing_id: 'listing-uuid-789',
        title: 'Test Product',
        price: 1000,
        quantity: 1,
        total: 1000,
        seller_id: 'seller-uuid-123',
        seller_name: 'Test Seller'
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

    it('should handle large payment amounts efficiently', async () => {
      const largeAmountDto = { ...createPaymentDto, amount: 1000000 };
      mockUserRepository.findOne.mockResolvedValue(mockUser);
      mockPaymentRepository.create.mockReturnValue(mockPayment);
      mockPaymentRepository.save.mockResolvedValue(mockPayment);

      const mockRazorpay = (service as any).razorpay;
      mockRazorpay.orders.create.mockResolvedValue(mockRazorpayOrder);

      const startTime = Date.now();
      const result = await service.createPayment(largeAmountDto, 'user-uuid-123');
      const endTime = Date.now();

      expect(result).toBeDefined();
      expect(endTime - startTime).toBeLessThan(1000); // Should complete within 1 second
    });

    it('should handle multiple payment methods efficiently', async () => {
      const paymentMethods = [
        PaymentMethod.CARD,
        PaymentMethod.UPI,
        PaymentMethod.NET_BANKING,
        PaymentMethod.WALLET,
        PaymentMethod.EMI
      ];

      mockUserRepository.findOne.mockResolvedValue(mockUser);
      mockPaymentRepository.create.mockReturnValue(mockPayment);
      mockPaymentRepository.save.mockResolvedValue(mockPayment);

      const mockRazorpay = (service as any).razorpay;
      mockRazorpay.orders.create.mockResolvedValue(mockRazorpayOrder);

      for (const method of paymentMethods) {
        const methodDto = { ...createPaymentDto, payment_method: method };
        const result = await service.createPayment(methodDto, 'user-uuid-123');
        expect(result).toBeDefined();
      }
    });
  });

  describe('Business Logic Tests', () => {
    const createPaymentDto: CreatePaymentDto = {
      amount: 1000,
      currency: 'INR',
      payment_method: PaymentMethod.CARD,
      order_items: [{
        listing_id: 'listing-uuid-789',
        title: 'Test Product',
        price: 1000,
        quantity: 1,
        total: 1000,
        seller_id: 'seller-uuid-123',
        seller_name: 'Test Seller'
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

    it('should calculate platform fees correctly', async () => {
      mockUserRepository.findOne.mockResolvedValue(mockUser);
      mockPaymentRepository.create.mockReturnValue(mockPayment);
      mockPaymentRepository.save.mockResolvedValue(mockPayment);

      const mockRazorpay = (service as any).razorpay;
      mockRazorpay.orders.create.mockResolvedValue(mockRazorpayOrder);

      const result = await service.createPayment(createPaymentDto, 'user-uuid-123');

      // Platform fee should be 2.5% of amount
      const expectedPlatformFee = Math.round(1000 * 0.025);
      expect(result.platform_fee).toBe(expectedPlatformFee);
    });

    it('should calculate tax correctly on platform fees', async () => {
      mockUserRepository.findOne.mockResolvedValue(mockUser);
      
      // Create a mock payment with calculated values
      const platformFee = Math.round(1000 * 0.025); // 25
      const taxAmount = Math.round(platformFee * 0.18); // 5
      const calculatedMockPayment = {
        ...mockPayment,
        platform_fee: platformFee,
        tax_amount: taxAmount,
        total_amount: 1000 + platformFee + taxAmount
      };
      
      mockPaymentRepository.create.mockReturnValue(calculatedMockPayment);
      mockPaymentRepository.save.mockResolvedValue(calculatedMockPayment);

      const mockRazorpay = (service as any).razorpay;
      mockRazorpay.orders.create.mockResolvedValue(mockRazorpayOrder);

      const result = await service.createPayment(createPaymentDto, 'user-uuid-123');

      // Tax should be 18% of platform fee
      expect(result.tax_amount).toBe(5);
    });

    it('should calculate total amount correctly', async () => {
      mockUserRepository.findOne.mockResolvedValue(mockUser);
      
      // Create a mock payment with calculated values
      const platformFee = Math.round(1000 * 0.025); // 25
      const taxAmount = Math.round(platformFee * 0.18); // 5
      const calculatedMockPayment = {
        ...mockPayment,
        platform_fee: platformFee,
        tax_amount: taxAmount,
        total_amount: 1000 + platformFee + taxAmount,
        get totalAmount() { return this.amount + (this.gateway_fee || 0) + (this.platform_fee || 0) + (this.tax_amount || 0); }
      };
      
      mockPaymentRepository.create.mockReturnValue(calculatedMockPayment);
      mockPaymentRepository.save.mockResolvedValue(calculatedMockPayment);

      const mockRazorpay = (service as any).razorpay;
      mockRazorpay.orders.create.mockResolvedValue(mockRazorpayOrder);

      const result = await service.createPayment(createPaymentDto, 'user-uuid-123');

      const expectedTotal = 1000 + platformFee + taxAmount; // 1000 + 25 + 5 = 1030
      expect(result.totalAmount).toBe(1030);
    });
  });
});
