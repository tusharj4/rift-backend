# Rift Marketplace API Documentation

## Base URL
```
http://localhost:3000/api/v1
```

## Authentication
All protected endpoints require a JWT token in the Authorization header:
```
Authorization: Bearer <your-jwt-token>
```

## Endpoints

### Health Check
- **GET** `/health`
- **Description**: Check API health status
- **Authentication**: Not required
- **Response**:
```json
{
  "data": {
    "status": "ok",
    "timestamp": "2024-08-31T08:20:00.000Z",
    "service": "Rift Marketplace API",
    "version": "1.0.0"
  },
  "message": "Success",
  "timestamp": "2024-08-31T08:20:00.000Z",
  "path": "/health"
}
```

### Authentication

#### User Registration
- **POST** `/auth/register`
- **Description**: Create a new user account
- **Authentication**: Not required
- **Request Body**:
```json
{
  "email": "user@example.com",
  "password": "SecurePass123",
  "mobile_number": "9876543210" // Optional
}
```
- **Response** (201):
```json
{
  "data": {
    "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": "uuid",
      "email": "user@example.com",
      "mobile_number": "9876543210",
      "is_verified": false,
      "created_at": "2024-08-31T08:20:00.000Z"
    }
  },
  "message": "Success",
  "timestamp": "2024-08-31T08:20:00.000Z",
  "path": "/auth/register"
}
```

#### User Login
- **POST** `/auth/login`
- **Description**: Authenticate existing user
- **Authentication**: Not required
- **Request Body**:
```json
{
  "email": "user@example.com",
  "password": "SecurePass123"
}
```
- **Response** (200): Same as registration response

#### Get Current User Profile
- **GET** `/auth/me`
- **Description**: Get authenticated user's profile
- **Authentication**: Required
- **Response** (200):
```json
{
  "data": {
    "id": "uuid",
    "email": "user@example.com",
    "mobile_number": "9876543210",
    "is_verified": false,
    "created_at": "2024-08-31T08:20:00.000Z"
  },
  "message": "Success",
  "timestamp": "2024-08-31T08:20:00.000Z",
  "path": "/auth/me"
}
```

#### Refresh Token
- **POST** `/auth/refresh`
- **Description**: Get new access token
- **Authentication**: Required
- **Response** (200):
```json
{
  "data": {
    "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  },
  "message": "Success",
  "timestamp": "2024-08-31T08:20:00.000Z",
  "path": "/auth/refresh"
}
```

## Error Responses

### Validation Error (400)
```json
{
  "statusCode": 400,
  "timestamp": "2024-08-31T08:20:00.000Z",
  "path": "/auth/register",
  "message": "Validation failed",
  "error": "Bad Request"
}
```

### Authentication Error (401)
```json
{
  "statusCode": 401,
  "timestamp": "2024-08-31T08:20:00.000Z",
  "path": "/auth/me",
  "message": "Unauthorized",
  "error": "Unauthorized"
}
```

### Conflict Error (409)
```json
{
  "statusCode": 409,
  "timestamp": "2024-08-31T08:20:00.000Z",
  "path": "/auth/register",
  "message": "Email already registered",
  "error": "Conflict"
}
```

## Data Validation Rules

### Email
- Must be a valid email format
- Automatically converted to lowercase
- Must be unique across all users

### Password
- Minimum 8 characters
- Must contain at least one lowercase letter
- Must contain at least one uppercase letter
- Must contain at least one number

### Mobile Number (Optional)
- Must be a valid Indian mobile number format
- Pattern: `^[6-9]\d{9}$`
- Must be unique if provided

## Security Features

- **Password Hashing**: bcryptjs with 12 salt rounds
- **JWT Security**: Configurable expiration, issuer, and audience validation
- **Input Validation**: Comprehensive request validation with class-validator
- **CORS Protection**: Configurable cross-origin resource sharing
- **SQL Injection Protection**: TypeORM parameterized queries

## Rate Limiting
*Coming soon in future versions*

## Payment Gateway

### Create Payment Order
- **POST** `/payments`
- **Description**: Create a new payment order with Razorpay
- **Authentication**: Required
- **Request Body**:
```json
{
  "amount": 2500,
  "currency": "INR",
  "payment_method": "card",
  "order_items": [
    {
      "listing_id": "listing-uuid-123",
      "title": "Vintage Denim Jacket",
      "price": 2500,
      "quantity": 1,
      "total": 2500,
      "seller_id": "seller-uuid-456",
      "seller_name": "Fashion Store"
    }
  ],
  "billing_address": {
    "name": "John Doe",
    "email": "john@example.com",
    "phone": "9876543210",
    "address_line_1": "123 Main Street",
    "city": "Mumbai",
    "state": "Maharashtra",
    "postal_code": "400001",
    "country": "India"
  },
  "shipping_address": {
    "name": "John Doe",
    "email": "john@example.com",
    "phone": "9876543210",
    "address_line_1": "123 Main Street",
    "city": "Mumbai",
    "state": "Maharashtra",
    "postal_code": "400001",
    "country": "India"
  },
  "notes": "Order for vintage jacket"
}
```
- **Response** (201):
```json
{
  "data": {
    "id": "payment-uuid-123",
    "razorpay_order_id": "order_1234567890",
    "status": "pending",
    "payment_method": "card",
    "amount": 2500,
    "currency": "INR",
    "platform_fee": 62.5,
    "tax_amount": 11.25,
    "totalAmount": 2573.75,
    "expires_at": "2024-08-31T10:30:00.000Z",
    "created_at": "2024-08-31T10:00:00.000Z"
  },
  "message": "Payment order created successfully",
  "timestamp": "2024-08-31T10:00:00.000Z",
  "path": "/api/v1/payments"
}
```

### Verify Payment
- **POST** `/payments/verify`
- **Description**: Verify payment with Razorpay signature
- **Authentication**: Required
- **Request Body**:
```json
{
  "razorpay_payment_id": "pay_1234567890",
  "razorpay_order_id": "order_1234567890",
  "razorpay_signature": "signature_hash_here"
}
```
- **Response** (200):
```json
{
  "data": {
    "id": "payment-uuid-123",
    "status": "success",
    "payment_method": "card",
    "amount": 2500,
    "currency": "INR",
    "paid_at": "2024-08-31T10:05:00.000Z",
    "isSuccessful": true
  },
  "message": "Payment verified successfully",
  "timestamp": "2024-08-31T10:05:00.000Z",
  "path": "/api/v1/payments/verify"
}
```

### Process Refund
- **POST** `/payments/:id/refund`
- **Description**: Process refund for a payment
- **Authentication**: Required
- **Request Body**:
```json
{
  "refund_amount": 1250,
  "refund_reason": "Customer request",
  "notes": "Partial refund for damaged item"
}
```
- **Response** (200):
```json
{
  "data": {
    "id": "payment-uuid-123",
    "status": "partially_refunded",
    "refund_amount": 1250,
    "refunded_at": "2024-08-31T10:10:00.000Z",
    "isRefunded": true
  },
  "message": "Refund processed successfully",
  "timestamp": "2024-08-31T10:10:00.000Z",
  "path": "/api/v1/payments/payment-uuid-123/refund"
}
```

### Get My Payments
- **GET** `/payments`
- **Description**: Get user's payment history
- **Authentication**: Required
- **Query Parameters**:
  - `status` (optional): Filter by status
  - `payment_method` (optional): Filter by payment method
  - `limit` (optional): Number of results (default: 20)
  - `offset` (optional): Pagination offset (default: 0)
- **Response** (200):
```json
{
  "data": [
    {
      "id": "payment-uuid-123",
      "status": "success",
      "payment_method": "card",
      "amount": 2500,
      "currency": "INR",
      "formattedAmount": "₹2,500.00",
      "paid_at": "2024-08-31T10:05:00.000Z",
      "created_at": "2024-08-31T10:00:00.000Z"
    }
  ],
  "message": "Payments retrieved successfully",
  "timestamp": "2024-08-31T10:00:00.000Z",
  "path": "/api/v1/payments"
}
```

### Get Payment Analytics
- **GET** `/payments/analytics/overview`
- **Description**: Get payment analytics and statistics
- **Authentication**: Required
- **Response** (200):
```json
{
  "data": {
    "total_payments": 25,
    "total_amount": 125000,
    "total_amount_formatted": "₹1,25,000.00",
    "successful_payments": 22,
    "failed_payments": 2,
    "success_rate": 88.0,
    "average_payment_amount": 5000,
    "payments_by_method": {
      "card": 15,
      "upi": 8,
      "netbanking": 2
    },
    "payments_by_status": {
      "success": 22,
      "failed": 2,
      "pending": 1
    }
  },
  "message": "Analytics retrieved successfully",
  "timestamp": "2024-08-31T10:00:00.000Z",
  "path": "/api/v1/payments/analytics/overview"
}
```

### Get Supported Payment Methods
- **GET** `/payments/methods/supported`
- **Description**: Get list of supported payment methods
- **Authentication**: Not required
- **Response** (200):
```json
{
  "data": {
    "methods": [
      {
        "id": "card",
        "name": "Credit/Debit Card",
        "description": "Visa, Mastercard, RuPay",
        "enabled": true,
        "min_amount": 100,
        "max_amount": 10000000
      },
      {
        "id": "upi",
        "name": "UPI",
        "description": "Google Pay, PhonePe, Paytm, BHIM",
        "enabled": true,
        "min_amount": 100,
        "max_amount": 10000000
      }
    ],
    "currencies": ["INR", "USD"],
    "default_currency": "INR",
    "platform_fee_percentage": 2.5,
    "tax_percentage": 18
  }
}
```

### Razorpay Webhook
- **POST** `/payments/webhook/razorpay`
- **Description**: Handle Razorpay webhook events
- **Authentication**: Not required (uses signature verification)
- **Request Body**: Razorpay webhook payload
- **Response** (200):
```json
{
  "message": "Webhook processed successfully"
}
```

## Monitoring & Logging
*Coming soon in future versions*
