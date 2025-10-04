# 🎭 **Rift Listing Service - API Documentation**

## 🚀 **Overview**

The Rift Listing Service provides comprehensive product listing management for the Indian fashion marketplace. It handles everything from creating and managing listings to advanced search, analytics, and social engagement features.

## 📋 **API Endpoints**

### **Protected Endpoints (Require Authentication)**

#### **1. Create Listing**
```http
POST /api/v1/listings
Authorization: Bearer <jwt_token>
Content-Type: application/json
```

**Request Body:**
```json
{
  "title": "Vintage Denim Jacket",
  "description": "Beautiful vintage denim jacket in excellent condition",
  "price": 2500,
  "status": "active",
  "condition": "excellent",
  "listing_type": "sale",
  "categories": ["western-wear", "jackets"],
  "tags": ["vintage", "denim", "jacket"],
  "brands": ["Levi's"],
  "sizes": ["M"],
  "colors": ["blue"],
  "images": [
    {
      "id": "img-1",
      "url": "https://example.com/jacket1.jpg",
      "alt_text": "Vintage Denim Jacket",
      "is_primary": true,
      "order": 1,
      "uploaded_at": "2024-08-31T10:00:00.000Z"
    }
  ],
  "location": {
    "city": "Mumbai",
    "state": "Maharashtra",
    "country": "India"
  },
  "shipping": {
    "free_shipping": false,
    "shipping_cost": 100,
    "shipping_methods": ["Standard Delivery"],
    "estimated_delivery_days": 3
  },
  "pricing_details": {
    "currency": "INR",
    "negotiable": true
  }
}
```

**Response:**
```json
{
  "data": {
    "id": "listing-uuid-789",
    "title": "Vintage Denim Jacket",
    "description": "Beautiful vintage denim jacket in excellent condition",
    "price": 2500,
    "status": "active",
    "condition": "excellent",
    "listing_type": "sale",
    "categories": ["western-wear", "jackets"],
    "tags": ["vintage", "denim", "jacket"],
    "brands": ["Levi's"],
    "sizes": ["M"],
    "colors": ["blue"],
    "images": [...],
    "location": {...},
    "shipping": {...},
    "pricing_details": {...},
    "seller_info": {
      "seller_id": "user-uuid-123",
      "seller_name": "fashionista_priya",
      "seller_rating": 4.5,
      "seller_verified": true,
      "seller_location": "Mumbai"
    },
    "engagement_metrics": {
      "views_count": 0,
      "likes_count": 0,
      "shares_count": 0,
      "saves_count": 0,
      "inquiries_count": 0
    },
    "is_featured": false,
    "is_verified": false,
    "is_premium": false,
    "created_at": "2024-08-31T10:00:00.000Z",
    "updated_at": "2024-08-31T10:00:00.000Z"
  }
}
```

#### **2. Get My Listings**
```http
GET /api/v1/listings/me?status=active
Authorization: Bearer <jwt_token>
```

**Query Parameters:**
- `status` (optional): Filter by listing status (`active`, `draft`, `sold`, `expired`, `archived`)

**Response:** Array of user's listings

#### **3. Update My Listing**
```http
PUT /api/v1/listings/me/:id
Authorization: Bearer <jwt_token>
Content-Type: application/json
```

**Request Body:** Partial update with any fields from CreateListingDto

**Response:** Updated listing

#### **4. Delete My Listing**
```http
DELETE /api/v1/listings/me/:id
Authorization: Bearer <jwt_token>
```

**Response:**
```json
{
  "data": {
    "message": "Listing deleted successfully"
  }
}
```

#### **5. Mark Listing as Sold**
```http
POST /api/v1/listings/me/:id/sold
Authorization: Bearer <jwt_token>
```

**Response:** Updated listing with `status: "sold"` and `sold_at` timestamp

#### **6. Get My Listing Analytics**
```http
GET /api/v1/listings/me/analytics
Authorization: Bearer <jwt_token>
```

**Response:**
```json
{
  "data": {
    "total_listings": 15,
    "active_listings": 12,
    "sold_listings": 3,
    "total_views": 1250,
    "total_likes": 89,
    "total_inquiries": 23,
    "average_price": 1850.50,
    "total_revenue": 5550,
    "category_distribution": {
      "western-wear": 8,
      "ethnic-wear": 4,
      "accessories": 3
    },
    "monthly_stats": [
      {
        "month": "Aug 2024",
        "new_listings": 5,
        "sales": 2,
        "revenue": 1800,
        "views": 450
      }
    ]
  }
}
```

#### **7. Like/Unlike Listing**
```http
POST /api/v1/listings/:id/like
POST /api/v1/listings/:id/unlike
Authorization: Bearer <jwt_token>
```

**Response:**
```json
{
  "data": {
    "message": "Listing liked successfully"
  }
}
```

#### **8. Save Listing**
```http
POST /api/v1/listings/:id/save
Authorization: Bearer <jwt_token>
```

**Response:**
```json
{
  "data": {
    "message": "Listing saved successfully"
  }
}
```

### **Public Endpoints (No Authentication Required)**

#### **9. Search Listings**
```http
GET /api/v1/listings?q=vintage&categories=western-wear&min_price=1000&max_price=5000&limit=20
```

**Query Parameters:**
- `q` (optional): Search query for title, description, or tags
- `categories` (optional): Array of categories
- `brands` (optional): Array of brands
- `sizes` (optional): Array of sizes
- `colors` (optional): Array of colors
- `condition` (optional): Item condition
- `listing_type` (optional): Sale, rent, exchange, or auction
- `min_price` (optional): Minimum price filter
- `max_price` (optional): Maximum price filter
- `location` (optional): City or state for location-based search
- `free_shipping` (optional): Boolean filter for free shipping
- `negotiable` (optional): Boolean filter for negotiable prices
- `sort_by` (optional): Sort by `price`, `created_at`, `updated_at`, `views_count`, `likes_count`
- `sort_order` (optional): `asc` or `desc`
- `limit` (optional): Number of results (default: 20, max: 100)
- `offset` (optional): Pagination offset

**Response:** Array of filtered listings

#### **10. Get Featured Listings**
```http
GET /api/v1/listings/featured?limit=10
```

**Response:** Array of featured listings

#### **11. Get Trending Listings**
```http
GET /api/v1/listings/trending?limit=10
```

**Response:** Array of trending listings (sorted by views and likes)

#### **12. Get Listings by Category**
```http
GET /api/v1/listings/category/western-wear?limit=20
```

**Response:** Array of listings in the specified category

#### **13. Get Listings by Seller**
```http
GET /api/v1/listings/seller/:sellerId?limit=20
```

**Response:** Array of listings from the specified seller

#### **14. Get Listing by ID**
```http
GET /api/v1/listings/:id
```

**Response:** Full listing details (automatically increments view count)

#### **15. Get Popular Categories**
```http
GET /api/v1/listings/categories/popular
```

**Response:**
```json
{
  "data": [
    "western-wear",
    "ethnic-wear",
    "vintage",
    "accessories",
    "footwear",
    "jewelry",
    "bags",
    "dresses",
    "tops",
    "bottoms"
  ]
}
```

#### **16. Get Popular Brands**
```http
GET /api/v1/listings/brands/popular
```

**Response:**
```json
{
  "data": [
    "Zara",
    "H&M",
    "Forever 21",
    "Mango",
    "Bershka",
    "Pull&Bear",
    "Local Artisans",
    "Handmade",
    "Vintage",
    "Custom"
  ]
}
```

#### **17. Get Available Sizes**
```http
GET /api/v1/listings/sizes/available
```

**Response:**
```json
{
  "data": [
    "XS", "S", "M", "L", "XL", "XXL",
    "32", "34", "36", "38", "40", "42", "44",
    "6", "7", "8", "9", "10", "11",
    "Free Size", "One Size"
  ]
}
```

#### **18. Get Available Conditions**
```http
GET /api/v1/listings/conditions/available
```

**Response:**
```json
{
  "data": [
    "new_with_tags",
    "new_without_tags",
    "excellent",
    "good",
    "fair",
    "poor"
  ]
}
```

#### **19. Get Available Types**
```http
GET /api/v1/listings/types/available
```

**Response:**
```json
{
  "data": [
    "sale",
    "rent",
    "exchange",
    "auction"
  ]
}
```

### **Admin Endpoints (Future Implementation)**

#### **20. Feature Listing**
```http
POST /api/v1/listings/admin/feature/:id
Authorization: Bearer <admin_jwt_token>
```

#### **21. Verify Listing**
```http
POST /api/v1/listings/admin/verify/:id
Authorization: Bearer <admin_jwt_token>
```

#### **22. Make Premium Listing**
```http
POST /api/v1/listings/admin/premium/:id
Authorization: Bearer <admin_jwt_token>
```

## 🔧 **Data Models**

### **Listing Entity Fields**

| Field | Type | Description |
|-------|------|-------------|
| `id` | UUID | Unique identifier |
| `title` | String | Listing title (5-100 chars) |
| `description` | Text | Detailed description (20-2000 chars) |
| `price` | Decimal | Current price (INR) |
| `original_price` | Decimal | Original price for discounts |
| `discounted_price` | Decimal | Discounted price |
| `status` | Enum | `active`, `draft`, `sold`, `expired`, `archived` |
| `condition` | Enum | `new_with_tags`, `new_without_tags`, `excellent`, `good`, `fair`, `poor` |
| `listing_type` | Enum | `sale`, `rent`, `exchange`, `auction` |
| `categories` | String[] | Product categories |
| `tags` | String[] | Searchable tags |
| `brands` | String[] | Brand names |
| `sizes` | String[] | Available sizes |
| `colors` | String[] | Available colors |
| `measurements` | JSONB | Detailed measurements |
| `images` | JSONB[] | Image array with metadata |
| `location` | JSONB | Location information |
| `shipping` | JSONB | Shipping details |
| `pricing_details` | JSONB | Pricing information |
| `seller_info` | JSONB | Seller details |
| `engagement_metrics` | JSONB | Views, likes, saves, etc. |
| `seo_data` | JSONB | SEO optimization data |
| `is_featured` | Boolean | Featured listing flag |
| `is_verified` | Boolean | Verified listing flag |
| `is_premium` | Boolean | Premium listing flag |
| `expires_at` | Timestamp | Listing expiration |
| `sold_at` | Timestamp | Sale completion time |
| `seller_id` | UUID | Seller user ID |
| `created_at` | Timestamp | Creation time |
| `updated_at` | Timestamp | Last update time |

### **Computed Fields**

| Field | Type | Description |
|-------|------|-------------|
| `isExpired` | Boolean | Whether listing has expired |
| `isActive` | Boolean | Whether listing is active and not expired |
| `discountPercentage` | Number | Calculated discount percentage |
| `primaryImage` | String | Primary image URL |
| `imageCount` | Number | Total number of images |

## 🔍 **Search & Filtering**

### **Advanced Search Features**

1. **Text Search**: Searches title, description, and tags using ILIKE
2. **Category Filtering**: Array-based category matching
3. **Brand Filtering**: Array-based brand matching
4. **Size & Color Filtering**: Array-based size and color matching
5. **Price Range**: Min/max price filtering
6. **Location Search**: City and state-based filtering
7. **Shipping Options**: Free shipping and shipping method filtering
8. **Pricing Options**: Negotiable price filtering
9. **Sorting**: Multiple sort options with ascending/descending order
10. **Pagination**: Configurable limit and offset

### **Search Query Examples**

```bash
# Search for vintage items in western-wear category
GET /listings?q=vintage&categories=western-wear

# Find items between 1000-5000 INR with free shipping
GET /listings?min_price=1000&max_price=5000&free_shipping=true

# Get trending items sorted by views
GET /listings?sort_by=views_count&sort_order=desc&limit=10

# Search for Zara items in Mumbai
GET /listings?brands=Zara&location=Mumbai
```

## 📊 **Analytics & Metrics**

### **Engagement Metrics**

- **Views Count**: Number of times listing was viewed
- **Likes Count**: Number of likes received
- **Shares Count**: Number of shares
- **Saves Count**: Number of saves/bookmarks
- **Inquiries Count**: Number of inquiries received
- **Last Viewed At**: Timestamp of last view

### **Business Analytics**

- **Total Listings**: Count of all user listings
- **Active Listings**: Count of currently active listings
- **Sold Listings**: Count of completed sales
- **Total Revenue**: Sum of all sales
- **Average Price**: Mean price of listings
- **Category Distribution**: Breakdown by category
- **Monthly Statistics**: 6-month trend analysis

## 🚀 **Performance Features**

### **Optimization Strategies**

1. **Database Indexing**: Optimized indexes on frequently queried fields
2. **Query Optimization**: Efficient SQL queries with proper joins
3. **Caching**: Redis-based caching for popular listings
4. **Pagination**: Configurable result limits to prevent memory issues
5. **Lazy Loading**: On-demand loading of related data

### **Scalability Features**

1. **Microservice Architecture**: Independent service deployment
2. **Database Sharding**: Horizontal scaling for large datasets
3. **CDN Integration**: Fast image delivery worldwide
4. **Load Balancing**: Distributed request handling
5. **Async Processing**: Background tasks for heavy operations

## 🔒 **Security & Validation**

### **Input Validation**

- **Title**: 5-100 characters, required
- **Description**: 20-2000 characters, required
- **Price**: Positive number, required
- **Categories**: Non-empty array, required
- **Images**: Non-empty array with valid URLs, required
- **URLs**: HTTP/HTTPS protocol validation
- **File Types**: Image format validation
- **Size Limits**: Reasonable file size restrictions

### **Access Control**

- **Authentication**: JWT-based user authentication
- **Authorization**: User can only modify their own listings
- **Rate Limiting**: API request throttling
- **Input Sanitization**: XSS and injection prevention
- **File Upload Security**: Secure image handling

## 🌟 **Key Features**

### **Social Commerce**

- **Like/Unlike System**: User engagement tracking
- **Save/Bookmark**: Personal collection management
- **Share Functionality**: Social media integration
- **Follow Sellers**: User relationship building
- **Rating System**: Community-driven quality assessment

### **Business Intelligence**

- **Performance Tracking**: Comprehensive analytics
- **Trend Analysis**: Popular items and categories
- **Revenue Insights**: Sales and earnings tracking
- **Market Analysis**: Category and brand performance
- **User Behavior**: Engagement pattern analysis

### **Indian Market Optimization**

- **INR Currency**: Native Indian Rupee support
- **Local Categories**: Indian fashion categories
- **Regional Shipping**: Location-based delivery options
- **Local Brands**: Support for Indian fashion brands
- **Cultural Relevance**: Ethnic wear and traditional items

## 🔮 **Future Enhancements**

### **Planned Features**

1. **Image Processing**: AI-powered image enhancement
2. **Recommendation Engine**: ML-based product suggestions
3. **Chat Integration**: In-app buyer-seller communication
4. **Payment Gateway**: Integrated payment processing
5. **Logistics Integration**: Shiprocket API integration
6. **Analytics Dashboard**: Advanced business insights
7. **Mobile App**: Native mobile application
8. **Multi-language**: Hindi and regional language support

## 📚 **Usage Examples**

### **Complete Listing Creation Flow**

```bash
# 1. Register user and get JWT token
POST /auth/register
# Response: JWT token

# 2. Create listing with JWT token
POST /listings
Authorization: Bearer <jwt_token>
# Response: Created listing

# 3. View listing (public)
GET /listings/:id
# Response: Listing details with incremented view count

# 4. Like listing (authenticated)
POST /listings/:id/like
Authorization: Bearer <jwt_token>
# Response: Success message

# 5. Get analytics (authenticated)
GET /listings/me/analytics
Authorization: Bearer <jwt_token>
# Response: Comprehensive analytics
```

### **Search and Discovery Flow**

```bash
# 1. Search for items
GET /listings?q=vintage&categories=western-wear&min_price=1000

# 2. Get trending items
GET /listings/trending?limit=10

# 3. Browse by category
GET /listings/category/ethnic-wear?limit=20

# 4. View seller's other items
GET /listings/seller/:sellerId?limit=20

# 5. Get featured listings
GET /listings/featured?limit=5
```

## 🎯 **Best Practices**

### **For Developers**

1. **Use Proper Validation**: Always validate input data
2. **Handle Errors Gracefully**: Provide meaningful error messages
3. **Implement Pagination**: Use limit/offset for large datasets
4. **Optimize Queries**: Use appropriate database indexes
5. **Cache Frequently**: Cache popular listings and search results

### **For Users**

1. **Complete Profiles**: Fill all listing details for better visibility
2. **Quality Images**: Use high-quality, well-lit product photos
3. **Accurate Descriptions**: Provide detailed, honest descriptions
4. **Reasonable Pricing**: Research market prices for competitive rates
5. **Quick Responses**: Respond promptly to buyer inquiries

## 🏆 **Summary**

The Rift Listing Service provides a comprehensive, scalable, and feature-rich platform for managing product listings in the Indian fashion marketplace. With advanced search capabilities, social features, business analytics, and security measures, it's designed to handle the unique needs of the Indian fashion market while maintaining high performance and user experience standards.

**Ready to power the next generation of social commerce in India!** 🎭✨
