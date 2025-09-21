# 🚀 KPSPAMS TIRTA JAYA MANDIRI SEJAHTERA

*Aplikasi Kasir Air Berbasis Masyarakat*

[![Node.js Version](https://img.shields.io/badge/Node.js-18+-green.svg)](https://nodejs.org/)
[![Express.js](https://img.shields.io/badge/Express.js-4.18+-blue.svg)](https://expressjs.com/)
[![SQLite](https://img.shields.io/badge/SQLite-5.1+-lightgrey.svg)](https://sqlite.org/)
[![Swagger](https://img.shields.io/badge/Swagger-OpenAPI_3.0-orange.svg)](https://swagger.io/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

## 📋 Deskripsi

KPSPAMS TIRTA JAYA MANDIRI SEJAHTERA adalah aplikasi kasir air berbasis masyarakat yang dirancang khusus untuk mengelola sistem pembayaran air bersih di lingkungan masyarakat. Aplikasi ini menyediakan solusi lengkap untuk:

- ✅ **Manajemen Pelanggan** - Registrasi dan pengelolaan data pelanggan
- ✅ **Pencatatan Pemakaian** - Input meter reading dan kalkulasi otomatis
- ✅ **Sistem Tagihan** - Perhitungan tarif progresif berdasarkan kategori
- ✅ **Kasir & Pembayaran** - Multi-metode pembayaran dengan struk
- ✅ **Laporan & Analytics** - Dashboard real-time dan laporan komprehensif
- ✅ **API Documentation** - Swagger UI untuk dokumentasi API
- ✅ **Multi-platform** - Web, Mobile (PWA), dan API

## 🌟 Fitur Utama

### 🔐 Authentication & Authorization
- JWT-based authentication
- Role-based access control (Admin, Staff)
- Secure password hashing
- Session management

### 👥 Customer Management
- CRUD operations untuk pelanggan
- 4 kategori: A, B, C, Bisnis
- Search dan filter
- Export data

### 📊 Usage Recording
- Input meter reading
- Kalkulasi otomatis
- Validasi data
- Riwayat pemakaian

### 💰 Billing System
- Tarif progresif otomatis
- Multi kategori pelanggan
- Outstanding bills tracking
- Invoice generation

### 💳 Payment Processing
- Multi payment methods (Tunai, QRIS, Transfer, E-wallet)
- Automatic receipt generation
- Change calculation
- Payment history

### 📈 Reports & Analytics
- Real-time dashboard
- Monthly/annual reports
- Export to Excel/PDF
- Charts and statistics

### 📱 Mobile Ready
- Progressive Web App (PWA)
- Responsive design
- Offline capability
- Native app feel

### 🔗 API Documentation
- Swagger UI integration
- Interactive API testing
- Complete endpoint documentation
- Authentication examples

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- npm 8+
- Git (optional)

### Installation

1. **Clone Repository**
```bash
git clone https://github.com/kpspams-tirta-jaya/app.git
cd kpspams-tirta-jaya
```

2. **Install Dependencies**
```bash
npm install
```

3. **Setup Database**
```bash
npm run init-db
npm run seed
```

4. **Start Application**
```bash
npm start
```

5. **Access Application**
- **Main App**: http://localhost:3000
- **API Docs**: http://localhost:3000/api-docs
- **Health Check**: http://localhost:3000/api/health

### Development Mode
```bash
npm run dev
```

## 📚 API Documentation

### Swagger UI
Akses dokumentasi API interaktif di: http://localhost:3000/api-docs

### Authentication
```bash
# Login
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username": "admin", "password": "admin123"}'

# Use JWT token in header
curl -X GET http://localhost:3000/api/customers \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### Main Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/auth/login` | POST | User login |
| `/api/auth/register` | POST | User registration |
| `/api/customers` | GET/POST | Customer management |
| `/api/usage` | GET/POST | Usage recording |
| `/api/payments` | GET/POST | Payment processing |
| `/api/reports/dashboard` | GET | Dashboard data |
| `/api/reports/monthly` | GET | Monthly reports |
| `/api/health` | GET | Health check |

## 🗄️ Database Schema

### Customers Table
```sql
CREATE TABLE customers (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  address TEXT NOT NULL,
  connection_number TEXT UNIQUE NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('A', 'B', 'C', 'Bisnis')),
  phone TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

### Usage Records Table
```sql
CREATE TABLE usage_records (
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
  FOREIGN KEY (customer_id) REFERENCES customers (id)
);
```

### Payments Table
```sql
CREATE TABLE payments (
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
  FOREIGN KEY (customer_id) REFERENCES customers (id)
);
```

## 📊 Tariff Structure

### Kategori A (Rp 2,500/m³)
- Penggunaan normal
- Tarif tetap

### Kategori B (Rp 3,500/m³)
- Penggunaan sedang
- Tarif tetap

### Kategori C (Rp 4,500/m³)
- Penggunaan tinggi
- Tarif tetap

### Kategori Bisnis
- 0-10 m³: Rp 5,000/m³
- 11-20 m³: Rp 6,000/m³
- >20 m³: Rp 7,500/m³

## 🚀 Deployment

### Railway (Recommended)
```bash
# Install Railway CLI
npm install -g @railway/cli

# Login
railway login

# Deploy
railway up
```

### Render
1. Connect GitHub repository
2. Create Web Service
3. Set build command: `npm install`
4. Set start command: `npm start`

### Heroku
```bash
# Install Heroku CLI
choco install heroku-cli

# Deploy
heroku create kpspams-tirta-jaya
git push heroku main
```

## 📱 Mobile App

### PWA Installation
1. Akses aplikasi di browser
2. Click "Install" atau "Add to Home Screen"
3. Aplikasi terinstall sebagai PWA

### Cordova/PhoneGap (Native App)
```bash
# Install Cordova
npm install -g cordova

# Create mobile app
cordova create mobile-app com.kpspams.app KPSPAMSTirtaJaya
cd mobile-app
cordova platform add android
cordova platform add ios

# Build
cordova build android
```

## 🔧 Configuration

### Environment Variables
```env
NODE_ENV=production
PORT=3000
JWT_SECRET=your-super-secret-jwt-key
DATABASE_URL=postgresql://user:pass@host:port/db
CORS_ORIGIN=https://yourdomain.com
WHATSAPP_API_KEY=your-whatsapp-api-key
SMS_GATEWAY_URL=https://your-sms-gateway.com
```

### Production Setup
```bash
# Install PM2
npm install -g pm2

# Start with PM2
pm2 start server-complete.js --name "kpspams"

# Enable startup script
pm2 startup
pm2 save
```

## 🧪 Testing

### API Testing
```bash
# Run all tests
npm test

# Run business logic tests
npm run test-business

# Test specific endpoint
curl http://localhost:3000/api/health
```

### Test Scripts
- `test-api.js` - API endpoint testing
- `test-business-logic.js` - Business logic validation
- Manual testing via Swagger UI

## 📈 Monitoring

### Health Check
```bash
curl http://localhost:3000/api/health
```

### Logs
```bash
# View application logs
pm2 logs kpspams

# View system logs
tail -f /var/log/nginx/access.log
```

### Database Backup
```bash
# SQLite backup
sqlite3 database/kpspams.db ".backup database/backup_$(date +%Y%m%d_%H%M%S).db"

# PostgreSQL backup
pg_dump $DATABASE_URL > backup_$(date +%Y%m%d_%H%M%S).sql
```

## 🔐 Security

### Features
- JWT Authentication
- Password hashing (bcrypt)
- CORS protection
- Rate limiting
- Input validation
- SQL injection prevention
- XSS protection
- CSRF protection

### Best Practices
- Use HTTPS in production
- Regular password updates
- API key rotation
- Database backups
- Security audits

## 🤝 Contributing

1. Fork repository
2. Create feature branch
3. Commit changes
4. Push to branch
5. Create Pull Request

## 📄 License

MIT License - see LICENSE file for details

## 📞 Support

### Contact
- **Email**: admin@kpspams-tirta-jaya.com
- **Phone**: [Your Phone Number]
- **Address**: [Your Address]

### Documentation
- **API Docs**: http://localhost:3000/api-docs
- **User Guide**: [Link to User Guide]
- **Developer Guide**: [Link to Developer Guide]

### Issues
- **Bug Reports**: https://github.com/kpspams-tirta-jaya/app/issues
- **Feature Requests**: https://github.com/kpspams-tirta-jaya/app/issues

## 🙏 Acknowledgments

- KPSPAMS TIRTA JAYA MANDIRI SEJAHTERA community
- Open source contributors
- Node.js community
- Express.js team

## 📊 Project Status

- ✅ **Core Features**: Complete
- ✅ **API Documentation**: Complete
- ✅ **Testing**: Complete
- ✅ **Deployment**: Ready
- ✅ **Mobile Support**: Ready
- 🔄 **Production**: Ready for deployment

---

**KPSPAMS TIRTA JAYA MANDIRI SEJAHTERA**  
*Aplikasi Kasir Air Berbasis Masyarakat*

🌐 **Website**: https://kpspams-tirta-jaya.railway.app  
📚 **API Docs**: https://kpspams-tirta-jaya.railway.app/api-docs  
📱 **Mobile**: PWA Ready  
🔐 **Security**: Production Ready

**Ready to serve the community!** 💧✨
