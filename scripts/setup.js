const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');
const bcrypt = require('bcryptjs');

const dbPath = path.join(__dirname, '../database/kpspams.db');

// Create database directory if it doesn't exist
const dbDir = path.dirname(dbPath);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Error opening database:', err.message);
  } else {
    console.log('✅ Connected to SQLite database');
    initializeDatabase();
  }
});

function initializeDatabase() {
  console.log('🔄 Inisialisasi database...');

  // Create tables
  const tables = [
    // Users table for authentication
    `CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'staff',
      name TEXT NOT NULL,
      email TEXT,
      phone TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`,

    // Customers table
    `CREATE TABLE IF NOT EXISTS customers (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      address TEXT NOT NULL,
      connection_number TEXT UNIQUE NOT NULL,
      category TEXT NOT NULL CHECK (category IN ('A', 'B', 'C', 'Bisnis')),
      phone TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`,

    // Meter readings table
    `CREATE TABLE IF NOT EXISTS meter_readings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id TEXT NOT NULL,
      month TEXT NOT NULL,
      reading REAL NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (customer_id) REFERENCES customers (id),
      UNIQUE(customer_id, month)
    )`,

    // Usage records table
    `CREATE TABLE IF NOT EXISTS usage_records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id TEXT NOT NULL,
      month TEXT NOT NULL,
      previous_reading REAL DEFAULT 0,
      current_reading REAL NOT NULL,
      usage_amount REAL NOT NULL,
      tariff_rate REAL NOT NULL,
      total_bill REAL NOT NULL,
      paid BOOLEAN DEFAULT FALSE,
      paid_at DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (customer_id) REFERENCES customers (id),
      UNIQUE(customer_id, month)
    )`,

    // Payments table
    `CREATE TABLE IF NOT EXISTS payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      receipt_number TEXT UNIQUE NOT NULL,
      customer_id TEXT NOT NULL,
      customer_name TEXT NOT NULL,
      month TEXT NOT NULL,
      amount REAL NOT NULL,
      paid_amount REAL NOT NULL,
      change_amount REAL DEFAULT 0,
      payment_method TEXT NOT NULL,
      notes TEXT,
      created_by INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (customer_id) REFERENCES customers (id),
      FOREIGN KEY (created_by) REFERENCES users (id)
    )`,

    // Settings table for tariff configuration
    `CREATE TABLE IF NOT EXISTS settings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      setting_key TEXT UNIQUE NOT NULL,
      setting_value TEXT NOT NULL,
      description TEXT,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`,

    // Notifications table
    `CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT NOT NULL,
      recipient TEXT,
      recipient_count INTEGER,
      message TEXT NOT NULL,
      status TEXT DEFAULT 'sent',
      error_message TEXT,
      sent_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`,

    // Audit log table
    `CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      action TEXT NOT NULL,
      table_name TEXT NOT NULL,
      record_id TEXT,
      old_values TEXT,
      new_values TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users (id)
    )`
  ];

  let completed = 0;
  const total = tables.length;

  tables.forEach(sql => {
    db.run(sql, (err) => {
      if (err) {
        console.error('Error creating table:', err.message);
      } else {
        completed++;
        console.log(`✅ Tabel ${completed}/${total} berhasil dibuat`);

        if (completed === total) {
          insertDefaultData();
        }
      }
    });
  });
}

function insertDefaultData() {
  console.log('📝 Menambahkan data default...');

  // Insert default tariff settings
  const defaultSettings = [
    { key: 'tariff_A', value: '2500', description: 'Tarif Kategori A (Rp/m³)' },
    { key: 'tariff_B', value: '3500', description: 'Tarif Kategori B (Rp/m³)' },
    { key: 'tariff_C', value: '4500', description: 'Tarif Kategori C (Rp/m³)' },
    { key: 'tariff_business_tier1', value: '5000', description: 'Tarif Bisnis 0-10m³ (Rp/m³)' },
    { key: 'tariff_business_tier2', value: '6000', description: 'Tarif Bisnis 11-20m³ (Rp/m³)' },
    { key: 'tariff_business_tier3', value: '7500', description: 'Tarif Bisnis >20m³ (Rp/m³)' },
    { key: 'company_name', value: 'KPSPAMS TIRTA JAYA MANDIRI SEJAHTERA', description: 'Nama perusahaan' },
    { key: 'whatsapp_api_key', value: '', description: 'API Key WhatsApp Business' },
    { key: 'sms_gateway_url', value: '', description: 'URL SMS Gateway' }
  ];

  let settingsCompleted = 0;
  defaultSettings.forEach(setting => {
    db.run(
      `INSERT OR IGNORE INTO settings (setting_key, setting_value, description) VALUES (?, ?, ?)`,
      [setting.key, setting.value, setting.description],
      (err) => {
        if (err) {
          console.error('Error inserting setting:', err.message);
        } else {
          settingsCompleted++;
          if (settingsCompleted === defaultSettings.length) {
            insertAdminUser();
          }
        }
      }
    );
  });
}

function insertAdminUser() {
  // Check if admin user exists
  db.get('SELECT id FROM users WHERE username = ?', ['admin'], (err, user) => {
    if (err) {
      console.error('Error checking admin user:', err.message);
      return;
    }

    if (!user) {
      const hashedPassword = bcrypt.hashSync('admin123', 12);

      db.run(
        'INSERT INTO users (username, password, name, role) VALUES (?, ?, ?, ?)',
        ['admin', hashedPassword, 'Administrator', 'admin'],
        function(err) {
          if (err) {
            console.error('Error creating admin user:', err.message);
          } else {
            console.log('✅ User admin default berhasil dibuat');
            console.log('   Username: admin');
            console.log('   Password: admin123');
            finishSetup();
          }
        }
      );
    } else {
      console.log('✅ User admin sudah ada');
      finishSetup();
    }
  });
}

function finishSetup() {
  console.log('');
  console.log('✅ Setup database selesai!');
  console.log('');
  console.log('🚀 Untuk menjalankan server:');
  console.log('   npm start');
  console.log('');
  console.log('🔐 Login credentials:');
  console.log('   Username: admin');
  console.log('   Password: admin123');
  console.log('');
  console.log('📊 Untuk menambahkan data sample:');
  console.log('   npm run seed');

  db.close((err) => {
    if (err) {
      console.error('Error closing database:', err.message);
    } else {
      console.log('✅ Database connection closed');
    }
    process.exit(0);
  });
}
