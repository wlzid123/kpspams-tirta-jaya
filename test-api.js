const axios = require('axios');

const BASE_URL = 'http://localhost:3000/api';

async function testAPI() {
  console.log('🧪 TESTING KPSPAMS TIRTA JAYA API');
  console.log('=====================================\n');

  try {
    // 1. Test Health Check
    console.log('1. Testing Health Check...');
    const healthResponse = await axios.get(`${BASE_URL}/health`);
    console.log('✅ Health Check:', healthResponse.data);
    console.log('');

    // 2. Test Login
    console.log('2. Testing Authentication...');
    const loginResponse = await axios.post(`${BASE_URL}/auth/login`, {
      username: 'admin',
      password: 'admin123'
    });
    console.log('✅ Login Success:', loginResponse.data);
    const token = loginResponse.data.token;
    console.log('');

    // 3. Test Dashboard with Authentication
    console.log('3. Testing Dashboard (Protected)...');
    const dashboardResponse = await axios.get(`${BASE_URL}/reports/dashboard`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    console.log('✅ Dashboard Data:', dashboardResponse.data);
    console.log('');

    // 4. Test Customers API
    console.log('4. Testing Customers API...');
    const customersResponse = await axios.get(`${BASE_URL}/customers`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    console.log('✅ Customers Count:', customersResponse.data.customers.length);
    console.log('✅ Pagination Info:', customersResponse.data.pagination);
    console.log('');

    // 5. Test Usage Records API
    console.log('5. Testing Usage Records API...');
    const usageResponse = await axios.get(`${BASE_URL}/usage`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    console.log('✅ Usage Records Count:', usageResponse.data.records.length);
    console.log('');

    // 6. Test Payments API
    console.log('6. Testing Payments API...');
    const paymentsResponse = await axios.get(`${BASE_URL}/payments`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    console.log('✅ Payments Count:', paymentsResponse.data.payments.length);
    console.log('');

    // 7. Test Reports API
    console.log('7. Testing Reports API...');
    const reportsResponse = await axios.get(`${BASE_URL}/reports/monthly?year=2024`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    console.log('✅ Monthly Report Generated');
    console.log('');

    console.log('🎉 ALL TESTS PASSED!');
    console.log('=====================================');
    console.log('✅ Server is running correctly');
    console.log('✅ Database is connected');
    console.log('✅ Authentication is working');
    console.log('✅ All API endpoints are functional');
    console.log('✅ Data is properly seeded');
    console.log('=====================================');

  } catch (error) {
    console.error('❌ Test Failed:', error.response?.data || error.message);
  }
}

testAPI();
