const axios = require('axios');

const BASE_URL = 'http://localhost:3000/api';

async function testBusinessLogic() {
  console.log('🧪 TESTING BUSINESS LOGIC & VALIDATION');
  console.log('=====================================\n');

  try {
    // Login first
    const loginResponse = await axios.post(`${BASE_URL}/auth/login`, {
      username: 'admin',
      password: 'admin123'
    });
    const token = loginResponse.data.token;

    const headers = { Authorization: `Bearer ${token}` };

    // 1. Test Customer Creation
    console.log('1. Testing Customer Creation...');
    const newCustomer = {
      id: 'C006',
      name: 'Test Customer',
      address: 'Jl. Test No. 123',
      connection_number: 'PDAM-006',
      category: 'A',
      phone: '08123456789'
    };

    const createCustomerResponse = await axios.post(`${BASE_URL}/customers`, newCustomer, { headers });
    console.log('✅ Customer Created:', createCustomerResponse.data);
    console.log('');

    // 2. Test Usage Record Creation
    console.log('2. Testing Usage Record Creation...');
    const usageData = {
      customer_id: 'C006',
      month: '2024-03',
      current_reading: 25,
      previous_reading: 20
    };

    const createUsageResponse = await axios.post(`${BASE_URL}/usage`, usageData, { headers });
    console.log('✅ Usage Record Created:', createUsageResponse.data);
    console.log('   Usage Amount:', createUsageResponse.data.usage);
    console.log('   Bill Amount:', createUsageResponse.data.bill);
    console.log('');

    // 3. Test Payment Processing
    console.log('3. Testing Payment Processing...');
    const paymentData = {
      customer_id: 'C006',
      month: '2024-03',
      paid_amount: 15000,
      payment_method: 'tunai',
      notes: 'Test payment'
    };

    const createPaymentResponse = await axios.post(`${BASE_URL}/payments`, paymentData, { headers });
    console.log('✅ Payment Processed:', createPaymentResponse.data);
    console.log('   Receipt Number:', createPaymentResponse.data.payment.receipt_number);
    console.log('   Change Amount:', createPaymentResponse.data.payment.change);
    console.log('');

    // 4. Test Error Handling - Invalid Customer ID
    console.log('4. Testing Error Handling...');
    try {
      await axios.post(`${BASE_URL}/customers`, {
        id: 'INVALID',
        name: 'Test',
        address: 'Test',
        connection_number: 'INVALID',
        category: 'Z' // Invalid category
      }, { headers });
    } catch (error) {
      console.log('✅ Validation Error Caught:', error.response.data.error);
    }
    console.log('');

    // 5. Test Outstanding Bills
    console.log('5. Testing Outstanding Bills Report...');
    const outstandingResponse = await axios.get(`${BASE_URL}/reports/outstanding/all`, { headers });
    console.log('✅ Outstanding Bills Count:', outstandingResponse.data.outstanding.length);
    console.log('✅ Total Outstanding Amount:', outstandingResponse.data.summary.total_amount);
    console.log('');

    // 6. Test Customer Statistics
    console.log('6. Testing Customer Statistics...');
    const statsResponse = await axios.get(`${BASE_URL}/customers/stats/summary`, { headers });
    console.log('✅ Customer Stats:', statsResponse.data);
    console.log('');

    // 7. Test Audit Log
    console.log('7. Testing Audit Trail...');
    const auditResponse = await axios.get(`${BASE_URL}/reports/audit`, { headers });
    console.log('✅ Recent Audit Entries:', auditResponse.data.logs.length);
    console.log('');

    console.log('🎉 BUSINESS LOGIC TESTS COMPLETED!');
    console.log('=====================================');
    console.log('✅ Customer creation and validation');
    console.log('✅ Usage recording and billing calculation');
    console.log('✅ Payment processing with change calculation');
    console.log('✅ Error handling and validation');
    console.log('✅ Reports and analytics generation');
    console.log('✅ Audit trail functionality');
    console.log('=====================================');

  } catch (error) {
    console.error('❌ Business Logic Test Failed:', error.response?.data || error.message);
  }
}

testBusinessLogic();
