# 🎭 Rift Profile Service API Documentation

## Overview
The Profile Service provides comprehensive user profile management for the Rift marketplace, including social features, seller verification, and analytics.

## Base URL
```
http://localhost:3000/api/v1/profiles
```

## Authentication
Most endpoints require a JWT token in the Authorization header:
```
Authorization: Bearer <your-jwt-token>
```

## Endpoints

### 🔐 **Protected Endpoints (Require Authentication)**

#### Create Profile
- **POST** `/profiles`
- **Description**: Create a new user profile
- **Authentication**: Required
- **Request Body**:
```json
{
  "username": "fashionista_priya",
  "bio": "Sustainable fashion lover and vintage collector from Mumbai",
  "profile_image_url": "https://example.com/profile.jpg",
  "cover_image_url": "https://example.com/cover.jpg",
  "social_links": {
    "instagram": "https://instagram.com/priya_fashion",
    "website": "https://priyastyle.com"
  },
  "preferences": {
    "notifications_enabled": true,
    "email_marketing": false,
    "push_notifications": true,
    "language": "en",
    "currency": "INR"
  },
  "location": {
    "city": "Mumbai",
    "state": "Maharashtra",
    "country": "India"
  },
  "style_preferences": {
    "favorite_categories": ["vintage", "ethnic", "western"],
    "preferred_brands": ["Zara", "H&M", "Local Brands"],
    "size_preferences": {
      "tops": "M",
      "bottoms": "L"
    },
    "color_preferences": ["navy", "cream", "black"]
  }
}
```
- **Response** (201):
```json
{
  "data": {
    "id": "profile-uuid",
    "username": "fashionista_priya",
    "bio": "Sustainable fashion lover and vintage collector from Mumbai",
    "profile_image_url": "https://example.com/profile.jpg",
    "cover_image_url": "https://example.com/cover.jpg",
    "social_links": { ... },
    "preferences": { ... },
    "location": { ... },
    "style_preferences": { ... },
    "followers_count": 0,
    "following_count": 0,
    "listings_count": 0,
    "sold_items_count": 0,
    "rating": 0,
    "is_verified_seller": false,
    "is_featured_seller": false,
    "created_at": "2024-08-31T10:00:00.000Z",
    "updated_at": "2024-08-31T10:00:00.000Z",
    "user": {
      "id": "user-uuid",
      "email": "priya@example.com",
      "mobile_number": "9876543210",
      "is_verified": false
    }
  },
  "message": "Success",
  "timestamp": "2024-08-31T10:00:00.000Z",
  "path": "/api/v1/profiles"
}
```

#### Get My Profile
- **GET** `/profiles/me`
- **Description**: Get authenticated user's profile
- **Authentication**: Required
- **Response** (200): Same as profile creation response

#### Update My Profile
- **PUT** `/profiles/me`
- **Description**: Update authenticated user's profile
- **Authentication**: Required
- **Request Body**: Same as CreateProfileDto (all fields optional)
- **Response** (200): Updated profile data

#### Delete My Profile
- **DELETE** `/profiles/me`
- **Description**: Delete authenticated user's profile
- **Authentication**: Required
- **Response** (204): No content

#### Follow User
- **POST** `/profiles/follow/:userId`
- **Description**: Follow another user
- **Authentication**: Required
- **Response** (200):
```json
{
  "data": {
    "message": "User followed successfully"
  },
  "message": "Success",
  "timestamp": "2024-08-31T10:00:00.000Z",
  "path": "/api/v1/profiles/follow/user-uuid"
}
```

#### Unfollow User
- **POST** `/profiles/unfollow/:userId`
- **Description**: Unfollow another user
- **Authentication**: Required
- **Response** (200):
```json
{
  "data": {
    "message": "User unfollowed successfully"
  },
  "message": "Success",
  "timestamp": "2024-08-31T10:00:00.000Z",
  "path": "/api/v1/profiles/unfollow/user-uuid"
}
```

#### Update Last Active
- **POST** `/profiles/update-last-active`
- **Description**: Update user's last active timestamp
- **Authentication**: Required
- **Response** (200):
```json
{
  "data": {
    "message": "Last active updated"
  },
  "message": "Success",
  "timestamp": "2024-08-31T10:00:00.000Z",
  "path": "/api/v1/profiles/update-last-active"
}
```

#### Get My Analytics
- **GET** `/profiles/me/analytics`
- **Description**: Get user's profile analytics and statistics
- **Authentication**: Required
- **Response** (200):
```json
{
  "data": {
    "followers_count": 150,
    "following_count": 89,
    "listings_count": 23,
    "sold_items_count": 18,
    "rating": 4.8,
    "total_earnings": 45000,
    "monthly_stats": {
      "new_followers": 12,
      "new_listings": 5,
      "sales": 3
    }
  },
  "message": "Success",
  "timestamp": "2024-08-31T10:00:00.000Z",
  "path": "/api/v1/profiles/me/analytics"
}
```

#### Get Profile Completion
- **GET** `/profiles/me/completion`
- **Description**: Get profile completion percentage and suggestions
- **Authentication**: Required
- **Response** (200):
```json
{
  "data": {
    "completion_percentage": 75,
    "missing_fields": ["bio", "style_preferences"],
    "suggestions": [
      "Add a bio to tell people about yourself",
      "Add your style preferences to get better recommendations"
    ]
  },
  "message": "Success",
  "timestamp": "2024-08-31T10:00:00.000Z",
  "path": "/api/v1/profiles/me/completion"
}
```

### 🌐 **Public Endpoints (No Authentication Required)**

#### Get Profile by Username
- **GET** `/profiles/username/:username`
- **Description**: Get public profile by username
- **Authentication**: Not required
- **Response** (200): Profile data (same structure as above)

#### Get Profile by User ID
- **GET** `/profiles/user/:userId`
- **Description**: Get public profile by user ID
- **Authentication**: Not required
- **Response** (200): Profile data

#### Search Profiles
- **GET** `/profiles/search?q=query&limit=10`
- **Description**: Search profiles by username or bio
- **Authentication**: Not required
- **Query Parameters**:
  - `q` (required): Search query
  - `limit` (optional): Maximum results (default: 10, max: 50)
- **Response** (200): Array of matching profiles

#### Get Top Sellers
- **GET** `/profiles/top-sellers?limit=10`
- **Description**: Get top-performing verified sellers
- **Authentication**: Not required
- **Query Parameters**:
  - `limit` (optional): Maximum results (default: 10, max: 50)
- **Response** (200): Array of top seller profiles

## 📊 **Data Models**

### Profile Entity
```typescript
{
  id: string;                    // UUID
  username: string;              // Unique username (3-30 chars)
  bio?: string;                  // Bio text (max 500 chars)
  profile_image_url?: string;    // Profile picture URL
  cover_image_url?: string;      // Cover image URL
  social_links?: {               // Social media links
    instagram?: string;
    twitter?: string;
    linkedin?: string;
    website?: string;
  };
  preferences?: {                // User preferences
    notifications_enabled: boolean;
    email_marketing: boolean;
    push_notifications: boolean;
    language: string;
    currency: string;
  };
  location?: {                   // Location information
    city?: string;
    state?: string;
    country?: string;
    postal_code?: string;
  };
  style_preferences?: {          // Fashion preferences
    favorite_categories: string[];
    preferred_brands: string[];
    size_preferences: Record<string, string>;
    color_preferences: string[];
  };
  followers_count: number;       // Number of followers
  following_count: number;       // Number of users following
  listings_count: number;        // Number of active listings
  sold_items_count: number;      // Number of sold items
  rating: number;                // Average rating (0.00-5.00)
  is_verified_seller: boolean;   // Seller verification status
  is_featured_seller: boolean;   // Featured seller status
  last_active_at?: Date;         // Last activity timestamp
  created_at: Date;              // Profile creation date
  updated_at: Date;              // Last update date
}
```

## 🔒 **Security Features**

- **Username Uniqueness**: Ensures unique usernames across the platform
- **Profile Ownership**: Users can only modify their own profiles
- **Input Validation**: Comprehensive validation for all profile fields
- **Rate Limiting**: Built-in protection against abuse
- **Data Sanitization**: All user inputs are sanitized and validated

## 📝 **Validation Rules**

### Username
- **Length**: 3-30 characters
- **Format**: Alphanumeric, underscores, hyphens allowed
- **Uniqueness**: Must be unique across all users

### Bio
- **Length**: Maximum 500 characters
- **Content**: Text only, no HTML

### URLs
- **Format**: Must be valid HTTP/HTTPS URLs
- **Security**: All URLs are validated for safety

### Location
- **City/State/Country**: Maximum 100 characters each
- **Postal Code**: Maximum 20 characters

### Style Preferences
- **Categories**: Array of strings
- **Brands**: Array of strings
- **Sizes**: Key-value pairs (e.g., {"tops": "M", "bottoms": "L"})
- **Colors**: Array of color names

## 🚀 **Business Logic Features**

### **Automatic Profile Creation**
- Profiles are automatically created when users register
- Default username format: `user_<userid-substring>`
- Default preferences set for Indian market (INR currency, English language)

### **Social Features**
- Follow/unfollow system with count tracking
- Profile discovery through search
- Top sellers ranking system

### **Seller Verification**
- Support for verified seller badges
- Featured seller promotion system
- Rating and review system integration

### **Analytics & Insights**
- Profile completion tracking
- Follower and engagement metrics
- Sales performance tracking
- Activity monitoring

## 🔄 **Integration Points**

### **With Authentication Service**
- Automatic profile creation on user registration
- Profile updates trigger last active updates
- User verification status synchronization

### **With Future Services**
- **Listings Service**: Profile listing counts and sales tracking
- **Search Service**: Profile search and discovery
- **Notification Service**: Profile-based notification preferences
- **Analytics Service**: Profile performance metrics

## 📈 **Performance Considerations**

- **Database Indexing**: Optimized queries with proper indexes
- **Caching**: Profile data caching for frequently accessed profiles
- **Pagination**: Search results limited to prevent performance issues
- **Lazy Loading**: Related data loaded only when needed

## 🧪 **Testing**

### **Unit Tests**
- Service layer testing with mocked repositories
- Business logic validation
- Error handling verification

### **Integration Tests**
- API endpoint testing
- Database interaction testing
- Authentication integration testing

## 🎯 **Future Enhancements**

- **Profile Verification**: Document-based seller verification
- **Advanced Analytics**: Detailed performance metrics
- **Social Features**: Direct messaging, profile comments
- **Content Moderation**: Profile content filtering
- **Multi-language Support**: Localized profile fields
- **Profile Templates**: Pre-designed profile layouts
