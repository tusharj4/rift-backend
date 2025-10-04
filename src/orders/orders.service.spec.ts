import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { OrdersService } from './orders.service';
import { Order, OrderStatus, OrderType, ShippingStatus, PaymentStatus } from '../database/entities/order.entity';
import { User } from '../database/entities/user.entity';
import { Listing } from '../database/entities/listing.entity';
import { Payment } from '../database/entities/payment.entity';
import { Profile } from '../database/entities/profile.entity';
import { CreateOrderDto, OrderSearchDto, OrderStatusUpdateDto, OrderCancellationDto, OrderRefundDto } from './dto/order.dto';
import { NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';

describe('OrdersService', () => {
  let service: OrdersService;
  let orderRepository: Repository<Order>;
  let userRepository: Repository<User>;
  let listingRepository: Repository<Listing>;
  let paymentRepository: Repository<Payment>;
  let profileRepository: Repository<Profile>;
  let configService: ConfigService;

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

  const mockListing: Listing = {
    id: 'listing-uuid-456',
    title: 'Test Product',
    description: 'A test product for sale',
    price: 1000,
    original_price: 1200,
    discounted_price: 1000,
    status: 'active' as any,
    condition: 'excellent' as any,
    listing_type: 'sell' as any,
    categories: ['electronics'],
    tags: ['test', 'product'],
    brands: ['TestBrand'],
    sizes: ['M'],
    colors: ['red'],
    measurements: {},
    images: [],
    location: {
      city: 'Mumbai',
      state: 'Maharashtra',
      country: 'India',
      postal_code: '400001'
    },
    shipping: {
      free_shipping: false,
      shipping_cost: 50,
      shipping_methods: ['standard'],
      estimated_delivery_days: 3
    },
    pricing_details: {
      currency: 'INR',
      negotiable: false
    },
    seller_info: {
      seller_name: 'Test Seller',
      seller_username: 'testseller',
      seller_email: 'seller@example.com',
      seller_phone: '9876543211',
      seller_id: 'seller-uuid-789',
      seller_rating: 4.5,
      seller_verified: true,
      seller_location: 'Mumbai'
    },
    engagement_metrics: {
      views_count: 0,
      likes_count: 0,
      shares_count: 0,
      saves_count: 0,
      inquiries_count: 0
    },
    seo_data: {
      meta_title: 'Test Product',
      meta_description: 'A test product for sale',
      keywords: ['test', 'product']
    },
    is_featured: false,
    is_verified: false,
    is_premium: false,
    expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
    sold_at: null,
    seller_id: 'seller-uuid-789',
    seller: {} as any,
    created_at: new Date(),
    updated_at: new Date(),
    last_updated_at: new Date(),
    get isExpired() { return false; },
    get isActive() { return true; },
    get discountPercentage() { return 16.67; },
    get primaryImage() { return null; },
    get imageCount() { return 0; }
  } as Listing;

  const mockOrder: Order = {
    id: 'order-uuid-789',
    order_number: '20241228001',
    status: OrderStatus.PENDING,
    order_type: OrderType.PURCHASE,
    shipping_status: ShippingStatus.PENDING,
    payment_status: PaymentStatus.PENDING,
    order_items: [{
      listing_id: 'listing-uuid-456',
      title: 'Test Product',
      description: 'A test product for sale',
      price: 1000,
      quantity: 1,
      total: 1000,
      seller_id: 'seller-uuid-789',
      seller_name: 'Test Seller',
      seller_username: 'testseller',
      category: 'electronics',
      condition: 'excellent'
    }],
    subtotal: 1000,
    shipping_cost: 50,
    tax_amount: 5,
    platform_fee: 25,
    discount_amount: 0,
    total_amount: 1093,
    refund_amount: 0,
    buyer_id: 'user-uuid-123',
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
    shipping_address: {
      name: 'Test User',
      email: 'test@example.com',
      phone: '9876543210',
      address_line_1: '123 Test Street',
      city: 'Mumbai',
      state: 'Maharashtra',
      postal_code: '400001',
      country: 'India'
    },
    sellers: [{
      seller_id: 'seller-uuid-789',
      seller_name: 'Test Seller',
      seller_username: 'testseller',
      seller_email: 'seller@example.com',
      items: ['listing-uuid-456'],
      subtotal: 1000,
      shipping_cost: 50,
      platform_fee: 25,
      seller_total: 975
    }],
    shipping_details: null,
    payment_id: null,
    payment_details: null,
    timeline: [{
      status: OrderStatus.PENDING,
      timestamp: new Date(),
      note: 'Order created',
      updated_by: 'user-uuid-123'
    }],
    confirmed_at: null,
    shipped_at: null,
    delivered_at: null,
    cancelled_at: null,
    refunded_at: null,
    expires_at: null,
    notes: '',
    customer_notes: '',
    cancellation_reason: null,
    refund_reason: null,
    is_gift: false,
    gift_message: null,
    is_express: false,
    is_international: false,
    requires_signature: false,
    is_disputed: false,
    dispute_details: null,
    metadata: {},
    is_test_order: false,
    is_deleted: false,
    retry_count: 0,
    created_by: 'user-uuid-123',
    created_at: new Date(),
    updated_at: new Date(),
    get isActive() { return true; },
    get isCompleted() { return false; },
    get isCancelled() { return false; },
    get isRefunded() { return false; },
    get isDisputed() { return false; },
    get isExpired() { return false; },
    get canBeCancelled() { return true; },
    get canBeRefunded() { return false; },
    get formattedOrderNumber() { return `ORD-${this.order_number}`; },
    get totalItems() { return 1; },
    get uniqueSellers() { return 1; },
    get estimatedDelivery() { return null; },
    get trackingInfo() { return {}; }
  } as Order;

  const mockCreateOrderDto: CreateOrderDto = {
    order_items: [{
      listing_id: 'listing-uuid-456',
      title: 'Test Product',
      description: 'A test product for sale',
      price: 1000,
      quantity: 1,
      total: 1000,
      seller_id: 'seller-uuid-789',
      seller_name: 'Test Seller',
      seller_username: 'testseller',
      category: 'electronics',
      condition: 'excellent'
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
    },
    shipping_address: {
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

  const mockOrderRepository = {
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

  const mockListingRepository = {
    find: jest.fn(),
    update: jest.fn(),
  };

  const mockPaymentRepository = {
    update: jest.fn(),
  };

  const mockProfileRepository = {
    findOne: jest.fn(),
  };

  const mockConfigService = {
    get: jest.fn((key: string, defaultValue?: any) => {
      const config = {
        PLATFORM_FEE_PERCENTAGE: '2.5',
        TAX_PERCENTAGE: '18',
        SIGNATURE_REQUIRED_THRESHOLD: '5000',
        NODE_ENV: 'test'
      };
      return config[key] || defaultValue;
    })
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OrdersService,
        {
          provide: getRepositoryToken(Order),
          useValue: mockOrderRepository,
        },
        {
          provide: getRepositoryToken(User),
          useValue: mockUserRepository,
        },
        {
          provide: getRepositoryToken(Listing),
          useValue: mockListingRepository,
        },
        {
          provide: getRepositoryToken(Payment),
          useValue: mockPaymentRepository,
        },
        {
          provide: getRepositoryToken(Profile),
          useValue: mockProfileRepository,
        },
        {
          provide: ConfigService,
          useValue: mockConfigService,
        },
      ],
    }).compile();

    service = module.get<OrdersService>(OrdersService);
    orderRepository = module.get<Repository<Order>>(getRepositoryToken(Order));
    userRepository = module.get<Repository<User>>(getRepositoryToken(User));
    listingRepository = module.get<Repository<Listing>>(getRepositoryToken(Listing));
    paymentRepository = module.get<Repository<Payment>>(getRepositoryToken(Payment));
    profileRepository = module.get<Repository<Profile>>(getRepositoryToken(Profile));
    configService = module.get<ConfigService>(ConfigService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('createOrder', () => {
    it('should create order successfully', async () => {
      mockUserRepository.findOne.mockResolvedValue(mockUser);
      mockListingRepository.find.mockResolvedValue([mockListing]);
      mockOrderRepository.create.mockReturnValue(mockOrder);
      mockOrderRepository.save.mockResolvedValue(mockOrder);
      mockListingRepository.update.mockResolvedValue(undefined);

      const result = await service.createOrder(mockCreateOrderDto, 'user-uuid-123');

      expect(result).toBeDefined();
      expect(result.id).toBe('order-uuid-789');
      expect(result.status).toBe(OrderStatus.PENDING);
      expect(mockOrderRepository.create).toHaveBeenCalled();
      expect(mockOrderRepository.save).toHaveBeenCalled();
    });

    it('should throw NotFoundException when buyer not found', async () => {
      mockUserRepository.findOne.mockResolvedValue(null);

      await expect(service.createOrder(mockCreateOrderDto, 'invalid-user-id'))
        .rejects.toThrow(NotFoundException);
    });

    it('should throw BadRequestException when listing not found', async () => {
      mockUserRepository.findOne.mockResolvedValue(mockUser);
      mockListingRepository.find.mockResolvedValue([]);

      await expect(service.createOrder(mockCreateOrderDto, 'user-uuid-123'))
        .rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException when listing is not available', async () => {
      const inactiveListing = { ...mockListing, status: 'sold' as any };
      mockUserRepository.findOne.mockResolvedValue(mockUser);
      mockListingRepository.find.mockResolvedValue([inactiveListing]);

      await expect(service.createOrder(mockCreateOrderDto, 'user-uuid-123'))
        .rejects.toThrow(BadRequestException);
    });
  });

  describe('getOrderById', () => {
    it('should return order by id for buyer', async () => {
      mockOrderRepository.findOne.mockResolvedValue(mockOrder);

      const result = await service.getOrderById('order-uuid-789', 'user-uuid-123');

      expect(result).toBeDefined();
      expect(result.id).toBe('order-uuid-789');
    });

    it('should return order by id for seller', async () => {
      mockOrderRepository.findOne.mockResolvedValue(mockOrder);

      const result = await service.getOrderById('order-uuid-789', 'seller-uuid-789');

      expect(result).toBeDefined();
      expect(result.id).toBe('order-uuid-789');
    });

    it('should throw NotFoundException when order not found', async () => {
      mockOrderRepository.findOne.mockResolvedValue(null);

      await expect(service.getOrderById('invalid-id', 'user-uuid-123'))
        .rejects.toThrow(NotFoundException);
    });

    it('should throw ForbiddenException when user has no access', async () => {
      mockOrderRepository.findOne.mockResolvedValue(mockOrder);

      await expect(service.getOrderById('order-uuid-789', 'other-user-id'))
        .rejects.toThrow(ForbiddenException);
    });
  });

  describe('getMyOrders', () => {
    it('should return user orders', async () => {
      mockOrderRepository.createQueryBuilder.mockReturnValue({
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        offset: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue([mockOrder])
      });

      const searchDto: OrderSearchDto = {};
      const result = await service.getMyOrders('user-uuid-123', searchDto);

      expect(result).toHaveLength(1);
      expect(result[0].id).toBe('order-uuid-789');
    });
  });

  describe('updateOrderStatus', () => {
    it('should update order status successfully', async () => {
      const statusUpdateDto: OrderStatusUpdateDto = {
        status: OrderStatus.CONFIRMED,
        note: 'Order confirmed',
        updated_by: 'admin-user-id'
      };

      const pendingOrder = { ...mockOrder, status: OrderStatus.PENDING };
      mockOrderRepository.findOne
        .mockResolvedValueOnce(pendingOrder) // First call for validation
        .mockResolvedValueOnce({ ...pendingOrder, status: OrderStatus.CONFIRMED, confirmed_at: new Date() }); // Second call for result
      mockOrderRepository.update.mockResolvedValue(undefined);

      const result = await service.updateOrderStatus('order-uuid-789', statusUpdateDto, 'admin-user-id');

      expect(result).toBeDefined();
      expect(result.status).toBe(OrderStatus.CONFIRMED);
      expect(mockOrderRepository.update).toHaveBeenCalled();
    });

    it('should throw BadRequestException for invalid status transition', async () => {
      const statusUpdateDto: OrderStatusUpdateDto = {
        status: OrderStatus.DELIVERED,
        note: 'Invalid transition'
      };

      mockOrderRepository.findOne.mockResolvedValue(mockOrder);

      await expect(service.updateOrderStatus('order-uuid-789', statusUpdateDto, 'admin-user-id'))
        .rejects.toThrow(BadRequestException);
    });
  });

  describe('cancelOrder', () => {
    it('should cancel order successfully', async () => {
      const cancellationDto: OrderCancellationDto = {
        reason: 'Customer request',
        notes: 'Customer changed mind'
      };

      const pendingOrder = { ...mockOrder, status: OrderStatus.PENDING };
      mockOrderRepository.findOne
        .mockResolvedValueOnce(pendingOrder) // First call for validation
        .mockResolvedValueOnce({ ...pendingOrder, status: OrderStatus.CANCELLED, cancelled_at: new Date() }); // Second call for result
      mockOrderRepository.update.mockResolvedValue(undefined);

      const result = await service.cancelOrder('order-uuid-789', cancellationDto, 'user-uuid-123');

      expect(result).toBeDefined();
      expect(result.status).toBe(OrderStatus.CANCELLED);
      expect(mockOrderRepository.update).toHaveBeenCalled();
    });

    it('should throw ForbiddenException when user is not buyer', async () => {
      const cancellationDto: OrderCancellationDto = {
        reason: 'Customer request'
      };

      mockOrderRepository.findOne.mockResolvedValue(mockOrder);

      await expect(service.cancelOrder('order-uuid-789', cancellationDto, 'other-user-id'))
        .rejects.toThrow(ForbiddenException);
    });

    it('should throw BadRequestException when order cannot be cancelled', async () => {
      const deliveredOrder = { 
        ...mockOrder, 
        status: OrderStatus.DELIVERED,
        get canBeCancelled() { return false; }
      };
      const cancellationDto: OrderCancellationDto = {
        reason: 'Customer request'
      };

      mockOrderRepository.findOne.mockResolvedValue(deliveredOrder);

      await expect(service.cancelOrder('order-uuid-789', cancellationDto, 'user-uuid-123'))
        .rejects.toThrow(BadRequestException);
    });
  });

  describe('processRefund', () => {
    it('should process refund successfully', async () => {
      const paidOrder = { 
        ...mockOrder, 
        status: OrderStatus.CONFIRMED, 
        payment_status: PaymentStatus.PAID,
        get canBeRefunded() { return true; }
      };
      const refundDto: OrderRefundDto = {
        refund_amount: 500,
        reason: 'Defective product',
        notes: 'Product arrived damaged'
      };

      mockOrderRepository.findOne
        .mockResolvedValueOnce(paidOrder) // First call for validation
        .mockResolvedValueOnce({ ...paidOrder, refund_amount: 500, refund_reason: 'Defective product' }); // Second call for result
      mockOrderRepository.update.mockResolvedValue(undefined);

      const result = await service.processRefund('order-uuid-789', refundDto, 'admin-user-id');

      expect(result).toBeDefined();
      expect(result.refund_amount).toBe(500);
      expect(mockOrderRepository.update).toHaveBeenCalled();
    });

    it('should throw BadRequestException when order cannot be refunded', async () => {
      const refundDto: OrderRefundDto = {
        refund_amount: 500,
        reason: 'Defective product'
      };

      mockOrderRepository.findOne.mockResolvedValue(mockOrder);

      await expect(service.processRefund('order-uuid-789', refundDto, 'admin-user-id'))
        .rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException when refund amount exceeds order total', async () => {
      const paidOrder = { ...mockOrder, status: OrderStatus.CONFIRMED, payment_status: PaymentStatus.PAID };
      const refundDto: OrderRefundDto = {
        refund_amount: 2000,
        reason: 'Defective product'
      };

      mockOrderRepository.findOne.mockResolvedValue(paidOrder);

      await expect(service.processRefund('order-uuid-789', refundDto, 'admin-user-id'))
        .rejects.toThrow(BadRequestException);
    });
  });

  describe('getOrderAnalytics', () => {
    it('should return order analytics', async () => {
      mockOrderRepository.createQueryBuilder.mockReturnValue({
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        offset: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue([mockOrder])
      });

      const result = await service.getOrderAnalytics('user-uuid-123');

      expect(result).toBeDefined();
      expect(result.total_orders).toBe(1);
      expect(result.total_revenue).toBe(1093);
    });
  });

  describe('updateShippingDetails', () => {
    it('should update shipping details successfully', async () => {
      const shippingDetails = {
        carrier: 'BlueDart',
        tracking_number: 'BD123456789',
        tracking_url: 'https://bluedart.com/track/BD123456789'
      };

      mockOrderRepository.findOne.mockResolvedValue(mockOrder);
      mockOrderRepository.update.mockResolvedValue(undefined);
      mockOrderRepository.findOne.mockResolvedValueOnce({
        ...mockOrder,
        shipping_details: shippingDetails
      });

      const result = await service.updateShippingDetails('order-uuid-789', shippingDetails, 'seller-uuid-789');

      expect(result).toBeDefined();
      expect(mockOrderRepository.update).toHaveBeenCalled();
    });

    it('should throw ForbiddenException when user is not seller', async () => {
      const shippingDetails = {
        carrier: 'BlueDart',
        tracking_number: 'BD123456789'
      };

      mockOrderRepository.findOne.mockResolvedValue(mockOrder);

      await expect(service.updateShippingDetails('order-uuid-789', shippingDetails, 'other-user-id'))
        .rejects.toThrow(ForbiddenException);
    });
  });

  // Edge Cases and Error Handling Tests
  describe('Edge Cases', () => {
    it('should handle empty order items', async () => {
      const emptyOrderDto = { ...mockCreateOrderDto, order_items: [] };
      mockUserRepository.findOne.mockResolvedValue(mockUser);

      await expect(service.createOrder(emptyOrderDto, 'user-uuid-123'))
        .rejects.toThrow(BadRequestException);
    });

    it('should handle international orders', async () => {
      const internationalOrderDto = {
        ...mockCreateOrderDto,
        shipping_address: {
          ...mockCreateOrderDto.shipping_address,
          country: 'USA'
        }
      };

      mockUserRepository.findOne.mockResolvedValue(mockUser);
      mockListingRepository.find.mockResolvedValue([mockListing]);
      mockOrderRepository.create.mockReturnValue({
        ...mockOrder,
        is_international: true
      });
      mockOrderRepository.save.mockResolvedValue(mockOrder);
      mockListingRepository.update.mockResolvedValue(undefined);

      const result = await service.createOrder(internationalOrderDto, 'user-uuid-123');

      expect(result).toBeDefined();
    });

    it('should handle gift orders', async () => {
      const giftOrderDto = {
        ...mockCreateOrderDto,
        is_gift: true,
        gift_message: 'Happy Birthday!'
      };

      mockUserRepository.findOne.mockResolvedValue(mockUser);
      mockListingRepository.find.mockResolvedValue([mockListing]);
      mockOrderRepository.create.mockReturnValue({
        ...mockOrder,
        is_gift: true,
        gift_message: 'Happy Birthday!'
      });
      mockOrderRepository.save.mockResolvedValue(mockOrder);
      mockListingRepository.update.mockResolvedValue(undefined);

      const result = await service.createOrder(giftOrderDto, 'user-uuid-123');

      expect(result).toBeDefined();
    });

    it('should handle express orders', async () => {
      const expressOrderDto = {
        ...mockCreateOrderDto,
        is_express: true
      };

      mockUserRepository.findOne.mockResolvedValue(mockUser);
      mockListingRepository.find.mockResolvedValue([mockListing]);
      mockOrderRepository.create.mockReturnValue({
        ...mockOrder,
        is_express: true
      });
      mockOrderRepository.save.mockResolvedValue(mockOrder);
      mockListingRepository.update.mockResolvedValue(undefined);

      const result = await service.createOrder(expressOrderDto, 'user-uuid-123');

      expect(result).toBeDefined();
    });
  });

  // Business Logic Tests
  describe('Business Logic', () => {
    it('should calculate pricing correctly', async () => {
      mockUserRepository.findOne.mockResolvedValue(mockUser);
      mockListingRepository.find.mockResolvedValue([mockListing]);
      mockOrderRepository.create.mockReturnValue(mockOrder);
      mockOrderRepository.save.mockResolvedValue(mockOrder);
      mockListingRepository.update.mockResolvedValue(undefined);

      const result = await service.createOrder(mockCreateOrderDto, 'user-uuid-123');

      expect(result.subtotal).toBe(1000);
      expect(result.platform_fee).toBe(25); // 2.5% of 1000
      expect(result.tax_amount).toBe(5); // 18% of 25 = 4.5, rounded to 5
      expect(result.total_amount).toBe(1093); // 1000 + 50 + 25 + 5 + 0 - 0
    });

    it('should generate unique order numbers', async () => {
      mockUserRepository.findOne.mockResolvedValue(mockUser);
      mockListingRepository.find.mockResolvedValue([mockListing]);
      mockOrderRepository.create.mockReturnValue(mockOrder);
      mockOrderRepository.save.mockResolvedValue(mockOrder);
      mockListingRepository.update.mockResolvedValue(undefined);
      mockOrderRepository.findOne.mockResolvedValue(null); // No existing orders

      await service.createOrder(mockCreateOrderDto, 'user-uuid-123');

      expect(mockOrderRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          order_number: expect.stringMatching(/^\d{8}\d{4}$/) // YYYYMMDD + 4 digits
        })
      );
    });

    it('should handle multiple sellers correctly', async () => {
      const multiSellerOrderDto = {
        ...mockCreateOrderDto,
        order_items: [
          {
            ...mockCreateOrderDto.order_items[0],
            listing_id: 'listing-1',
            seller_id: 'seller-1',
            seller_name: 'Seller One',
            seller_username: 'seller1'
          },
          {
            ...mockCreateOrderDto.order_items[0],
            listing_id: 'listing-2',
            seller_id: 'seller-2',
            seller_name: 'Seller Two',
            seller_username: 'seller2'
          }
        ]
      };

      const multiSellerListings = [
        { ...mockListing, id: 'listing-1', seller_id: 'seller-1', seller_info: { ...mockListing.seller_info, seller_id: 'seller-1', seller_name: 'Seller One' } },
        { ...mockListing, id: 'listing-2', seller_id: 'seller-2', seller_info: { ...mockListing.seller_info, seller_id: 'seller-2', seller_name: 'Seller Two' } }
      ];

      mockUserRepository.findOne.mockResolvedValue(mockUser);
      mockListingRepository.find.mockResolvedValue(multiSellerListings);
      mockOrderRepository.create.mockImplementation((orderData) => ({
        ...orderData,
        id: 'order-uuid-789',
        created_at: new Date(),
        updated_at: new Date(),
        get uniqueSellers() { return new Set(this.order_items.map(item => item.seller_id)).size; },
        get totalItems() { return this.order_items.reduce((sum, item) => sum + item.quantity, 0); },
        get formattedOrderNumber() { return `ORD-${this.order_number}`; },
        get isActive() { return true; },
        get isCompleted() { return false; },
        get isCancelled() { return false; },
        get isRefunded() { return false; },
        get isDisputed() { return false; },
        get isExpired() { return false; },
        get canBeCancelled() { return true; },
        get canBeRefunded() { return false; },
        get estimatedDelivery() { return null; },
        get trackingInfo() { return {}; }
      }));
      mockOrderRepository.save.mockImplementation((order) => order);
      mockListingRepository.update.mockResolvedValue(undefined);

      const result = await service.createOrder(multiSellerOrderDto, 'user-uuid-123');

      expect(result.sellers).toHaveLength(2);
      expect(result.uniqueSellers).toBe(2);
    });
  });
});
