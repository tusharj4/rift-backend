# 🎭 **Rift Profile Service - Live Demo Examples**

## 🚀 **Quick Start Demo**

This document shows how the Profile Service works in practice with real API examples.

## 📱 **Example 1: Complete User Journey**

### **Step 1: User Registration**
```bash
curl -X POST http://localhost:3000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "priya@example.com",
    "password": "SecurePass123",
    "mobile_number": "9876543210"
  }'
```

**Response:**
```json
{
  "data": {
    "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": "user-uuid-123",
      "email": "priya@example.com",
      "mobile_number": "9876543210",
      "is_verified": false,
      "created_at": "2024-08-31T10:00:00.000Z"
    }
  }
}
```

**What Happens:**
- ✅ User account created
- ✅ **Profile automatically created** with default username `user_<userid-substring>`
- ✅ Default preferences set (INR currency, English language)
- ✅ JWT token returned for authentication

### **Step 2: Create Comprehensive Profile**
```bash
curl -X POST http://localhost:3000/api/v1/profiles \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." \
  -H "Content-Type: application/json" \
  -d '{
    "username": "fashionista_priya",
    "bio": "Sustainable fashion lover and vintage collector from Mumbai. Passionate about finding unique pieces and supporting local artisans.",
    "profile_image_url": "https://example.com/priya-profile.jpg",
    "cover_image_url": "https://example.com/priya-cover.jpg",
    "social_links": {
      "instagram": "https://instagram.com/priya_fashion",
      "website": "https://priyastyle.com",
      "linkedin": "https://linkedin.com/in/priya-fashion"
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
      "country": "India",
      "postal_code": "400001"
    },
    "style_preferences": {
      "favorite_categories": ["vintage", "ethnic", "western", "indie"],
      "preferred_brands": ["Zara", "H&M", "Local Artisans", "Handmade"],
      "size_preferences": {
        "tops": "M",
        "bottoms": "L",
        "dresses": "M",
        "shoes": "7"
      },
      "color_preferences": ["navy", "cream", "black", "earth", "pastel"]
    }
  }'
```

**Response:**
```json
{
  "data": {
    "id": "profile-uuid-456",
    "username": "fashionista_priya",
    "bio": "Sustainable fashion lover and vintage collector from Mumbai...",
    "profile_image_url": "https://example.com/priya-profile.jpg",
    "cover_image_url": "https://example.com/priya-cover.jpg",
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
      "id": "user-uuid-123",
      "email": "priya@example.com",
      "mobile_number": "9876543210",
      "is_verified": false
    }
  }
}
```

### **Step 3: Check Profile Completion**
```bash
curl -X GET http://localhost:3000/api/v1/profiles/me/completion \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

**Response:**
```json
{
  "data": {
    "completion_percentage": 100,
    "missing_fields": [],
    "suggestions": []
  }
}
```

**Perfect!** 🎉 Profile is 100% complete.

### **Step 4: Get Profile Analytics**
```bash
curl -X GET http://localhost:3000/api/v1/profiles/me/analytics \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

**Response:**
```json
{
  "data": {
    "followers_count": 0,
    "following_count": 0,
    "listings_count": 0,
    "sold_items_count": 0,
    "rating": 0,
    "total_earnings": 0,
    "monthly_stats": {
      "new_followers": 0,
      "new_listings": 0,
      "sales": 0
    }
  }
}
```

## 🔍 **Example 2: Profile Discovery**

### **Search for Fashion Enthusiasts**
```bash
curl -X GET "http://localhost:3000/api/v1/profiles/search?q=vintage&limit=10"
```

**Response:**
```json
{
  "data": [
    {
      "id": "profile-uuid-456",
      "username": "fashionista_priya",
      "bio": "Sustainable fashion lover and vintage collector from Mumbai...",
      "profile_image_url": "https://example.com/priya-profile.jpg",
      "followers_count": 0,
      "rating": 0,
      "is_verified_seller": false,
      "location": {
        "city": "Mumbai",
        "state": "Maharashtra",
        "country": "India"
      }
    }
  ]
}
```

### **Get Top Sellers**
```bash
curl -X GET "http://localhost:3000/api/v1/profiles/top-sellers?limit=5"
```

**Response:**
```json
{
  "data": [
    {
      "id": "profile-uuid-789",
      "username": "vintage_expert",
      "bio": "Professional vintage fashion curator with 10+ years experience",
      "followers_count": 1250,
      "sold_items_count": 89,
      "rating": 4.9,
      "is_verified_seller": true,
      "location": {
        "city": "Delhi",
        "state": "Delhi",
        "country": "India"
      }
    }
  ]
}
```

## 👥 **Example 3: Social Features**

### **Follow Another User**
```bash
curl -X POST http://localhost:3000/api/v1/profiles/follow/user-uuid-789 \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

**Response:**
```json
{
  "data": {
    "message": "User followed successfully"
  }
}
```

### **Check Updated Analytics**
```bash
curl -X GET http://localhost:3000/api/v1/profiles/me/analytics \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

**Response:**
```json
{
  "data": {
    "followers_count": 0,
    "following_count": 1,  // Updated!
    "listings_count": 0,
    "sold_items_count": 0,
    "rating": 0
  }
}
```

## 🔄 **Example 4: Profile Updates**

### **Update Bio and Social Links**
```bash
curl -X PUT http://localhost:3000/api/v1/profiles/me \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." \
  -H "Content-Type: application/json" \
  -d '{
    "bio": "Sustainable fashion advocate and vintage enthusiast from Mumbai! Now also offering personal styling consultations.",
    "social_links": {
      "instagram": "https://instagram.com/priya_fashion",
      "website": "https://priyastyle.com",
      "linkedin": "https://linkedin.com/in/priya-fashion",
      "twitter": "https://twitter.com/priya_style"
    }
  }'
```

**Response:** Updated profile with new bio and Twitter link.

## 🌐 **Example 5: Public Profile Access**

### **Get Profile by Username (No Auth Required)**
```bash
curl -X GET http://localhost:3000/api/v1/profiles/username/fashionista_priya
```

**Response:** Full public profile data for discovery and connection.

## 📊 **Example 6: Business Intelligence**

### **Profile Performance Metrics**
```json
{
  "username": "fashionista_priya",
  "followers_count": 45,
  "following_count": 12,
  "listings_count": 8,
  "sold_items_count": 5,
  "rating": 4.7,
  "is_verified_seller": true,
  "last_active_at": "2024-08-31T10:30:00.000Z",
  "location": {
    "city": "Mumbai",
    "state": "Maharashtra",
    "country": "India"
  },
  "style_preferences": {
    "favorite_categories": ["vintage", "ethnic", "western", "indie"],
    "preferred_brands": ["Zara", "H&M", "Local Artisans", "Handmade"]
  }
}
```

## 🎯 **Key Features Demonstrated**

### ✅ **Automatic Profile Creation**
- Profiles created automatically on user registration
- Default settings for Indian market (INR, English)

### ✅ **Comprehensive Profile Management**
- Rich profile data with 25+ fields
- Social media integration
- Location and style preferences

### ✅ **Social Commerce Features**
- Follow/unfollow system
- Profile discovery and search
- Top sellers ranking

### ✅ **Business Intelligence**
- Profile completion tracking
- Analytics and metrics
- Performance insights

### ✅ **Security & Validation**
- JWT authentication
- Input validation and sanitization
- Profile ownership protection

## 🚀 **Ready for Production**

This Profile Service provides everything needed for:
- **User onboarding** and profile setup
- **Community building** through social features
- **Seller discovery** and verification
- **Business analytics** and insights
- **Marketplace growth** and engagement

**The foundation is complete and ready to power the Rift marketplace!** 🎭✨
