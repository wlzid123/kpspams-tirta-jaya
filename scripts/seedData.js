const { db, dbHelpers } = require('../database/config');

console.log('🌱 Menambahkan data sample...');

// Sample customers data
const sampleCustomers = [
  {
    id: 'C001',
    name: 'Ahmad Santoso',
    address: 'Jl. Merpati No. 123, Bandung',
    connection_number: 'PDAM-001',
    category: 'A',
    phone: '081234567890'
  },
  {
    id: 'C002',
    name: 'Siti Nurhaliza',
    address: 'Jl. Kenari No. 45, Bandung',
    connection_number: 'PDAM-002',
    category: 'B',
    phone: '081234567891'
  },
  {
    id: 'C003',
    name: 'Budi Setiawan',
    address: 'Jl. Elang No. 67, Bandung',
    connection_number: 'PDAM-003',
    category: 'C',
    phone: '081234567892'
  },
  {
    id: 'C004',
    name: 'PT. Maju Bersama',
    address: 'Jl. Industri No. 89, Bandung',
    connection_number: 'PDAM-004',
    category: 'Bisnis',
    phone: '081234567893'
  },
  {
    id: 'C005',
    name: 'Rina Marlina',
    address: 'Jl. Mawar No. 23, Bandung',
    connection_number: 'PDAM-005',
    category: 'A',
    phone: '081234567894'
  }
];

// Insert sample customers
async function insertSampleCustomers() {
  for (const customer of sampleCustomers) {
    try {
      await dbHelpers.run(
        'INSERT OR IGNORE INTO customers (id, name, address, connection_number, category, phone) VALUES (?, ?, ?, ?, ?, ?)',
        [customer.id, customer.name, customer.address, customer.connection_number, customer.category, customer.phone]
      );
      console.log(`✅ Pelanggan ${customer.name} berhasil ditambahkan`);
    } catch (error) {
      console.error(`❌ Error menambahkan pelanggan ${customer.name}:`, error.message);
    }
  }
}

// Sample usage records for the last 3 months
async function insertSampleUsage() {
  const months = [
    '2024-01',
    '2024-02',
    '2024-03'
  ];

  const baseReadings = {
    'C001': [15, 18, 22], // Category A
    'C002': [25, 28, 32], // Category B
    'C003': [35, 40, 45], // Category C
    'C004': [80, 85, 90], // Category Business
    'C005': [12, 15, 18]  // Category A
  };

  for (let i = 0; i < months.length; i++) {
    const month = months[i];

    for (const [customerId, readings] of Object.entries(baseReadings)) {
      const previousReading = i === 0 ? 0 : baseReadings[customerId][i - 1];
      const currentReading = readings[i];
      const usage = currentReading - previousReading;

      // Get customer category for tariff calculation
      const customer = await dbHelpers.get('SELECT category FROM customers WHERE id = ?', [customerId]);
      const category = customer.category;

      // Calculate bill based on category
      let bill = 0;
      if (category === 'A') bill = usage * 2500;
      else if (category === 'B') bill = usage * 3500;
      else if (category === 'C') bill = usage * 4500;
      else if (category === 'Bisnis') {
        if (usage <= 10) bill = usage * 5000;
        else if (usage <= 20) bill = usage * 6000;
        else bill = usage * 7500;
      }

      try {
        await dbHelpers.run(
          'INSERT OR IGNORE INTO usage_records (customer_id, month, previous_reading, current_reading, usage_amount, tariff_rate, total_bill) VALUES (?, ?, ?, ?, ?, ?, ?)',
          [customerId, month, previousReading, currentReading, usage, bill / usage, bill]
        );

        await dbHelpers.run(
          'INSERT OR REPLACE INTO meter_readings (customer_id, month, reading) VALUES (?, ?, ?)',
          [customerId, month, currentReading]
        );

        console.log(`✅ Data pemakaian ${customerId} bulan ${month} berhasil ditambahkan`);
      } catch (error) {
        console.error(`❌ Error menambahkan data pemakaian ${customerId}:`, error.message);
      }
    }
  }
}

// Sample payments
async function insertSamplePayments() {
  const payments = [
    {
      receipt_number: 'RCP202401001',
      customer_id: 'C001',
      customer_name: 'Ahmad Santoso',
      month: '2024-01',
      amount: 7500,
      paid_amount: 10000,
      change_amount: 2500,
      payment_method: 'tunai'
    },
    {
      receipt_number: 'RCP202401002',
      customer_id: 'C002',
      customer_name: 'Siti Nurhaliza',
      month: '2024-01',
      amount: 10500,
      paid_amount: 10500,
      change_amount: 0,
      payment_method: 'qris'
    },
    {
      receipt_number: 'RCP202402001',
      customer_id: 'C003',
      customer_name: 'Budi Setiawan',
      month: '2024-02',
      amount: 22500,
      paid_amount: 25000,
      change_amount: 2500,
      payment_method: 'transfer'
    }
  ];

  for (const payment of payments) {
    try {
      await dbHelpers.run(
        'INSERT OR IGNORE INTO payments (receipt_number, customer_id, customer_name, month, amount, paid_amount, change_amount, payment_method, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [payment.receipt_number, payment.customer_id, payment.customer_name, payment.month, payment.amount, payment.paid_amount, payment.change_amount, payment.payment_method, 1]
      );

      // Mark usage record as paid
      await dbHelpers.run(
        'UPDATE usage_records SET paid = 1, paid_at = CURRENT_TIMESTAMP WHERE customer_id = ? AND month = ?',
        [payment.customer_id, payment.month]
      );

      console.log(`✅ Pembayaran ${payment.receipt_number} berhasil ditambahkan`);
    } catch (error) {
      console.error(`❌ Error menambahkan pembayaran ${payment.receipt_number}:`, error.message);
    }
  }
}

// Run all seeding functions
async function runSeeding() {
  try {
    await insertSampleCustomers();
    console.log('');

    await insertSampleUsage();
    console.log('');

    await insertSamplePayments();
    console.log('');

    console.log('✅ Seeding data selesai!');
    console.log('');
    console.log('📊 Ringkasan data yang ditambahkan:');
    console.log('   - 5 Pelanggan sample');
    console.log('   - 15 Data pemakaian (3 bulan)');
    console.log('   - 3 Data pembayaran sample');
    console.log('');
    console.log('🔐 Login credentials:');
    console.log('   Username: admin');
    console.log('   Password: admin123');

  } catch (error) {
    console.error('❌ Error during seeding:', error);
  } finally {
    process.exit(0);
  }
}

runSeeding();
