const { db, dbHelpers } = require('../database/config');

console.log('🔄 Inisialisasi database...');

// Create notifications table if not exists
db.run(`CREATE TABLE IF NOT EXISTS notifications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  type TEXT NOT NULL,
  recipient TEXT,
  recipient_count INTEGER,
  message TEXT NOT NULL,
  status TEXT DEFAULT 'sent',
  error_message TEXT,
  sent_at DATETIME DEFAULT CURRENT_TIMESTAMP
)`, (err) => {
  if (err) {
    console.error('Error creating notifications table:', err.message);
  } else {
    console.log('✅ Tabel notifications berhasil dibuat');
  }
});

// Insert default admin user
dbHelpers.get('SELECT id FROM users WHERE username = ?', ['admin'])
  .then(user => {
    if (!user) {
      const bcrypt = require('bcryptjs');
      const hashedPassword = bcrypt.hashSync('admin123', 12);

      return dbHelpers.run(
        'INSERT INTO users (username, password, name, role) VALUES (?, ?, ?, ?)',
        ['admin', hashedPassword, 'Administrator', 'admin']
      );
    }
  })
  .then(result => {
    if (result) {
      console.log('✅ User admin default berhasil dibuat');
      console.log('   Username: admin');
      console.log('   Password: admin123');
    }
  })
  .catch(err => {
    console.error('Error creating admin user:', err.message);
  })
  .finally(() => {
    console.log('✅ Inisialisasi database selesai');
    process.exit(0);
  });
