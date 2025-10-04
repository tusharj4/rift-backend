const http = require('http');

console.log('🌐 Testing Rift API Endpoints...\n');

// Test configuration
const BASE_URL = 'http://localhost:3000';
const API_BASE = `${BASE_URL}/api/v1`;

// Test cases
const testCases = [
  {
    name: 'Health Check',
    method: 'GET',
    path: '/health',
    expectedStatus: 200,
    description: 'Should return API health status'
  },
  {
    name: 'User Registration (Invalid)',
    method: 'POST',
    path: '/auth/register',
    body: JSON.stringify({
      email: 'invalid-email',
      password: 'weak'
    }),
    expectedStatus: 400,
    description: 'Should reject invalid email and weak password'
  },
  {
    name: 'User Registration (Valid)',
    method: 'POST',
    path: '/auth/register',
    body: JSON.stringify({
      email: 'test@example.com',
      password: 'TestPass123',
      mobile_number: '9876543210'
    }),
    expectedStatus: 201,
    description: 'Should accept valid registration data'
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

// Run tests
async function runTests() {
  console.log('🚀 Starting API tests...\n');
  
  for (const testCase of testCases) {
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
          console.log(`   Response: ${JSON.stringify(parsedData, null, 2).substring(0, 200)}...`);
        } catch (e) {
          console.log(`   Response: ${response.data.substring(0, 200)}...`);
        }
      }
      
      console.log(`   Result: ${statusMatch ? 'PASS' : 'FAIL'}\n`);
      
    } catch (error) {
      console.log(`   Error: ${error.message}`);
      console.log(`   Result: FAIL (Connection error)\n`);
    }
  }
  
  console.log('🎯 API tests completed!');
  console.log('💡 Note: Tests will fail if the server is not running.');
  console.log('   Start the server with: npm run start:dev');
}

// Check if server is running first
console.log('🔍 Checking if Rift API server is running...');
makeRequest({ name: 'Health Check', method: 'GET', path: '/health' })
  .then(() => {
    console.log('✅ Server is running! Proceeding with tests...\n');
    return runTests();
  })
  .catch((error) => {
    console.log('❌ Server is not running or not accessible');
    console.log(`   Error: ${error.message}`);
    console.log('\n💡 To start the server:');
    console.log('   1. Set up database: docker compose up -d postgres');
    console.log('   2. Start server: npm run start:dev');
    console.log('   3. Run tests: node test-api.js');
  });
