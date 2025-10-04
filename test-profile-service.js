const http = require('http');

console.log('🎭 Testing Rift Profile Service...\n');

// Test configuration
const BASE_URL = 'http://localhost:3000';
const API_BASE = `${BASE_URL}/api/v1`;

// Test data
let authToken = '';
let userId = '';
let profileId = '';

// Test cases for Profile Service
const profileTestCases = [
  // Authentication tests
  {
    name: 'User Registration',
    method: 'POST',
    path: '/auth/register',
    body: JSON.stringify({
      email: 'profile-test@example.com',
      password: 'TestPass123',
      mobile_number: '9876543210'
    }),
    expectedStatus: 201,
    description: 'Register a new user to test profile creation',
    extractData: (response) => {
      const data = JSON.parse(response.data);
      authToken = data.data.access_token;
      userId = data.data.user.id;
      console.log(`   ✅ User registered: ${data.data.user.email}`);
      console.log(`   ✅ Auth token: ${authToken.substring(0, 20)}...`);
    }
  },
  
  // Profile creation tests
  {
    name: 'Create Profile',
    method: 'POST',
    path: '/profiles',
    headers: { 'Authorization': () => `Bearer ${authToken}` },
    body: JSON.stringify({
      username: 'fashionista_test',
      bio: 'Sustainable fashion lover and vintage collector from Mumbai',
      profile_image_url: 'https://example.com/profile.jpg',
      social_links: {
        instagram: 'https://instagram.com/test_fashion',
        website: 'https://teststyle.com'
      },
      preferences: {
        notifications_enabled: true,
        email_marketing: false,
        push_notifications: true,
        language: 'en',
        currency: 'INR'
      },
      location: {
        city: 'Mumbai',
        state: 'Maharashtra',
        country: 'India'
      },
      style_preferences: {
        favorite_categories: ['vintage', 'ethnic', 'western'],
        preferred_brands: ['Zara', 'H&M', 'Local Brands'],
        size_preferences: { 'tops': 'M', 'bottoms': 'L' },
        color_preferences: ['navy', 'cream', 'black']
      }
    }),
    expectedStatus: 201,
    description: 'Create a comprehensive user profile',
    extractData: (response) => {
      const data = JSON.parse(response.data);
      profileId = data.data.id;
      console.log(`   ✅ Profile created: ${data.data.username}`);
      console.log(`   ✅ Profile ID: ${profileId}`);
    }
  },

  // Profile retrieval tests
  {
    name: 'Get My Profile',
    method: 'GET',
    path: '/profiles/me',
    headers: { 'Authorization': () => `Bearer ${authToken}` },
    expectedStatus: 200,
    description: 'Retrieve the authenticated user\'s profile',
    extractData: (response) => {
      const data = JSON.parse(response.data);
      console.log(`   ✅ Profile retrieved: ${data.data.username}`);
      console.log(`   ✅ Bio: ${data.data.bio}`);
      console.log(`   ✅ Followers: ${data.data.followers_count}`);
    }
  },

  // Profile update tests
  {
    name: 'Update Profile',
    method: 'PUT',
    path: '/profiles/me',
    headers: { 'Authorization': () => `Bearer ${authToken}` },
    body: JSON.stringify({
      bio: 'Updated bio: Sustainable fashion advocate and vintage enthusiast from Mumbai!',
      social_links: {
        instagram: 'https://instagram.com/updated_fashion',
        twitter: 'https://twitter.com/test_fashion'
      }
    }),
    expectedStatus: 200,
    description: 'Update profile information',
    extractData: (response) => {
      const data = JSON.parse(response.data);
      console.log(`   ✅ Profile updated: ${data.data.bio}`);
      console.log(`   ✅ Social links: ${Object.keys(data.data.social_links).length} platforms`);
    }
  },

  // Profile analytics tests
  {
    name: 'Get Profile Analytics',
    method: 'GET',
    path: '/profiles/me/analytics',
    headers: { 'Authorization': () => `Bearer ${authToken}` },
    expectedStatus: 200,
    description: 'Get user profile analytics and statistics',
    extractData: (response) => {
      const data = JSON.parse(response.data);
      console.log(`   ✅ Analytics retrieved: ${data.data.followers_count} followers`);
      console.log(`   ✅ Rating: ${data.data.rating}`);
    }
  },

  // Profile completion tests
  {
    name: 'Get Profile Completion',
    method: 'GET',
    path: '/profiles/me/completion',
    headers: { 'Authorization': () => `Bearer ${authToken}` },
    expectedStatus: 200,
    description: 'Get profile completion percentage and suggestions',
    extractData: (response) => {
      const data = JSON.parse(response.data);
      console.log(`   ✅ Completion: ${data.data.completion_percentage}%`);
      console.log(`   ✅ Missing fields: ${data.data.missing_fields.length}`);
      console.log(`   ✅ Suggestions: ${data.data.suggestions.length}`);
    }
  },

  // Social features tests
  {
    name: 'Update Last Active',
    method: 'POST',
    path: '/profiles/update-last-active',
    headers: { 'Authorization': () => `Bearer ${authToken}` },
    expectedStatus: 200,
    description: 'Update user\'s last active timestamp',
    extractData: (response) => {
      const data = JSON.parse(response.data);
      console.log(`   ✅ Last active updated: ${data.data.message}`);
    }
  },

  // Public profile tests
  {
    name: 'Get Profile by Username (Public)',
    method: 'GET',
    path: '/profiles/username/fashionista_test',
    expectedStatus: 200,
    description: 'Get public profile by username (no auth required)',
    extractData: (response) => {
      const data = JSON.parse(response.data);
      console.log(`   ✅ Public profile retrieved: ${data.data.username}`);
      console.log(`   ✅ Bio: ${data.data.bio}`);
    }
  },

  // Search functionality tests
  {
    name: 'Search Profiles',
    method: 'GET',
    path: '/profiles/search?q=fashion&limit=5',
    expectedStatus: 200,
    description: 'Search profiles by query (no auth required)',
    extractData: (response) => {
      const data = JSON.parse(response.data);
      console.log(`   ✅ Search results: ${data.data.length} profiles found`);
      if (data.data.length > 0) {
        console.log(`   ✅ First result: ${data.data[0].username}`);
      }
    }
  },

  // Top sellers tests
  {
    name: 'Get Top Sellers',
    method: 'GET',
    path: '/profiles/top-sellers?limit=5',
    expectedStatus: 200,
    description: 'Get top-performing verified sellers (no auth required)',
    extractData: (response) => {
      const data = JSON.parse(response.data);
      console.log(`   ✅ Top sellers: ${data.data.length} profiles found`);
    }
  }
];

// Helper function to make HTTP requests
function makeRequest(testCase) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 3000,
      path: testCase.path,
      method: testCase.method,
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': testCase.body ? Buffer.byteLength(testCase.body) : 0
      }
    };

    // Add custom headers if specified
    if (testCase.headers) {
      Object.entries(testCase.headers).forEach(([key, value]) => {
        if (typeof value === 'function') {
          options.headers[key] = value();
        } else {
          options.headers[key] = value;
        }
      });
    }

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });
      res.on('end', () => {
        resolve({
          status: res.statusCode,
          data: data,
          headers: res.headers
        });
      });
    });

    req.on('error', (err) => {
      reject(err);
    });

    if (testCase.body) {
      req.write(testCase.body);
    }
    req.end();
  });
}

// Run profile service tests
async function runProfileTests() {
  console.log('🚀 Starting Profile Service tests...\n');
  
  for (const testCase of profileTestCases) {
    console.log(`📋 Testing: ${testCase.name}`);
    console.log(`   Description: ${testCase.description}`);
    console.log(`   Endpoint: ${testCase.method} ${testCase.path}`);
    
    try {
      const response = await makeRequest(testCase);
      const statusMatch = response.status === testCase.expectedStatus;
      
      console.log(`   Status: ${response.status} ${statusMatch ? '✅' : '❌'} (expected: ${testCase.expectedStatus})`);
      
      if (response.data) {
        try {
          const parsedData = JSON.parse(response.data);
          if (parsedData.data) {
            console.log(`   Response: ${JSON.stringify(parsedData.data, null, 2).substring(0, 150)}...`);
          }
        } catch (e) {
          console.log(`   Response: ${response.data.substring(0, 150)}...`);
        }
      }
      
      // Extract and process data if specified
      if (testCase.extractData && statusMatch) {
        testCase.extractData(response);
      }
      
      console.log(`   Result: ${statusMatch ? 'PASS' : 'FAIL'}\n`);
      
    } catch (error) {
      console.log(`   Error: ${error.message}`);
      console.log(`   Result: FAIL (Connection error)\n`);
    }
  }
  
  console.log('🎯 Profile Service tests completed!');
  console.log('💡 Note: Tests will fail if the server is not running.');
  console.log('   Start the server with: npm run start:dev');
}

// Check if server is running first
console.log('🔍 Checking if Rift API server is running...');
makeRequest({ name: 'Health Check', method: 'GET', path: '/health' })
  .then(() => {
    console.log('✅ Server is running! Proceeding with Profile Service tests...\n');
    return runProfileTests();
  })
  .catch((error) => {
    console.log('❌ Server is not running or not accessible');
    console.log(`   Error: ${error.message}`);
    console.log('\n💡 To start the server:');
    console.log('   1. Set up database: docker compose up -d postgres');
    console.log('   2. Start server: npm run start:dev');
    console.log('   3. Run tests: node test-profile-service.js');
    console.log('\n🔧 Alternative: Test without database using unit tests:');
    console.log('   npm test');
  });
