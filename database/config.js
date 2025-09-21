const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

const dbPath = path.join(__dirname, 'kpspams.db');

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
    initializeTables();
  }
});

// Initialize database tables
function initializeTables() {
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

  tables.forEach(sql => {
    db.run(sql, (err) => {
      if (err) {
        console.error('Error creating table:', err.message);
      }
    });
  });

  // Insert default tariff settings
  insertDefaultSettings();
}

function insertDefaultSettings() {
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

  const insertSql = `INSERT OR IGNORE INTO settings (setting_key, setting_value, description) VALUES (?, ?, ?)`;

  defaultSettings.forEach(setting => {
    db.run(insertSql, [setting.key, setting.value, setting.description]);
  });
}

// Database helper functions
const dbHelpers = {
  run: (sql, params = []) => {
    return new Promise((resolve, reject) => {
      db.run(sql, params, function(err) {
        if (err) reject(err);
        else resolve({ id: this.lastID, changes: this.changes });
      });
    });
  },

  get: (sql, params = []) => {
    return new Promise((resolve, reject) => {
      db.get(sql, params, (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });
  },

  all: (sql, params = []) => {
    return new Promise((resolve, reject) => {
      db.all(sql, params, (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });
  }
};

module.exports = { db, dbHelpers };
