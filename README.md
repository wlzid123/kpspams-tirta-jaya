# KPSPAMS TIRTA JAYA MANDIRI SEJAHTERA

Aplikasi Kasir Air Berbasis Masyarakat - Sistem manajemen pelanggan dan pembayaran air modern untuk PDAM/KPSPAMS.

## 🚀 Fitur Utama

- ✅ **Manajemen Pelanggan** - CRUD lengkap untuk data pelanggan
- ✅ **Pencatatan Pemakaian** - Meter reading dan kalkulasi tagihan otomatis
- ✅ **Sistem Pembayaran** - Multi metode pembayaran (Tunai, QRIS, Transfer, E-wallet)
- ✅ **Laporan & Analytics** - Dashboard dan laporan komprehensif
- ✅ **Notifikasi** - WhatsApp & SMS integration
- ✅ **Authentication** - JWT-based authentication dengan role management
- ✅ **Audit Trail** - Log semua aktivitas sistem
- ✅ **Offline Capability** - PWA support untuk penggunaan offline
- ✅ **Mobile Responsive** - Interface yang optimal di semua device

## 🛠️ Tech Stack

### Backend
- **Node.js** - Runtime environment
- **Express.js** - Web framework
- **SQLite** - Database (development)
- **PostgreSQL** - Database (production)
- **JWT** - Authentication
- **bcryptjs** - Password hashing

### Frontend
- **HTML5** - Semantic markup
- **CSS3** - Modern styling
- **JavaScript (ES6+)** - Client-side logic
- **Tailwind CSS** - Utility-first CSS framework
- **Chart.js** - Data visualization
- **jsPDF** - PDF generation
- **xlsx** - Excel export

## 📋 Prerequisites

- Node.js (v16 or higher)
- npm or yarn
- SQLite3 (untuk development)

## 🚀 Installation & Setup

### 1. Clone Repository
```bash
git clone <repository-url>
cd kpspams-tirta-jaya
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Environment Setup
```bash
# Copy environment template
cp .env.example .env

# Edit .env file with your configuration
nano .env
```

### 4. Database Initialization
```bash
# Initialize database dan create tables
npm run init-db

# Seed sample data (optional)
npm run seed
```

### 5. Start Server
```bash
# Development mode
npm run dev

# Production mode
npm start
```

Server akan berjalan di `http://localhost:3000`

## 🔐 Default Credentials

**Admin Account:**
- Username: `admin`
- Password: `admin123`

## 📚 API Documentation

### Authentication Endpoints

#### Login
```http
POST /api/auth/login
Content-Type: application/json

{
  "username": "admin",
  "password": "admin123"
}
```

#### Register
```http
POST /api/auth/register
Content-Type: application/json

{
  "username": "staff1",
  "password": "password123",
  "name": "Staff Name",
  "email": "staff@example.com",
  "phone": "08123456789",
  "role": "staff"
}
```

### Customer Endpoints

#### Get All Customers
```http
GET /api/customers?search=john&category=A&page=1&limit=10
Authorization: Bearer <token>
```

#### Create Customer
```http
POST /api/customers
Authorization: Bearer <token>
Content-Type: application/json

{
  "id": "C006",
  "name": "John Doe",
  "address": "Jl. Example No. 123",
  "connection_number": "PDAM-006",
  "category": "A",
  "phone": "08123456789"
}
```

### Usage Recording Endpoints

#### Create Usage Record
```http
POST /api/usage
Authorization: Bearer <token>
Content-Type: application/json

{
  "customer_id": "C001",
  "month": "2024-03",
  "current_reading": 25,
  "previous_reading": 20
}
```

### Payment Endpoints

#### Process Payment
```http
POST /api/payments
Authorization: Bearer <token>
Content-Type: application/json

{
  "customer_id": "C001",
  "month": "2024-03",
  "paid_amount": 10000,
  "payment_method": "tunai",
  "notes": "Pembayaran via kasir"
}
```

### Notification Endpoints

#### Send WhatsApp Message
```http
POST /api/notifications/whatsapp
Authorization: Bearer <token>
Content-Type: application/json

{
  "phone": "08123456789",
  "message": "Tagihan air Anda sebesar Rp 50,000"
}
```

#### Send SMS
```http
POST /api/notifications/sms
Authorization: Bearer <token>
Content-Type: application/json

{
  "phone": "08123456789",
  "message": "Tagihan air Anda sebesar Rp 50,000"
}
```

## 📊 Database Schema

### Tables

1. **users** - User authentication dan authorization
2. **customers** - Data pelanggan
3. **usage_records** - Data pemakaian air
4. **meter_readings** - Data meter reading
5. **payments** - Data pembayaran
6. **settings** - Konfigurasi aplikasi
7. **notifications** - Log notifikasi
8. **audit_logs** - Audit trail

## 🔧 Configuration

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Server port | 3000 |
| `NODE_ENV` | Environment | development |
| `JWT_SECRET` | JWT secret key | - |
| `WHATSAPP_API_KEY` | WhatsApp Business API key | - |
| `SMS_GATEWAY_URL` | SMS gateway URL | - |

### Tariff Configuration

Tarif dapat dikonfigurasi melalui endpoint `/api/settings` atau database langsung:

- **Kategori A**: Rp 2,500/m³
- **Kategori B**: Rp 3,500/m³
- **Kategori C**: Rp 4,500/m³
- **Bisnis**:
  - 0-10m³: Rp 5,000/m³
  - 11-20m³: Rp 6,000/m³
  - >20m³: Rp 7,500/m³

## 📱 Mobile Support

Aplikasi ini mendukung:

- **Progressive Web App (PWA)** - Install sebagai app di mobile
- **Offline Mode** - Bekerja tanpa internet
- **Responsive Design** - Optimal di semua ukuran layar
- **Touch Gestures** - Gesture support untuk mobile

## 🔒 Security Features

- JWT-based authentication
- Password hashing dengan bcrypt
- Rate limiting
- CORS protection
- Input validation
- SQL injection prevention
- Audit logging
- Role-based access control

## 📈 Monitoring & Analytics

### Dashboard Metrics
- Total pelanggan
- Pendapatan bulanan
- Tagihan tertunggak
- Statistik pembayaran
- Penggunaan harian

### Reports
- Laporan bulanan
- Analisis tarif
- Laporan metode pembayaran
- Laporan tagihan tertunggak
- Export ke JSON/Excel/PDF

## 🚀 Deployment

### Production Setup

1. **Environment Variables**
   ```bash
   NODE_ENV=production
   JWT_SECRET=your-secret-key
   WHATSAPP_API_KEY=your-whatsapp-key
   SMS_GATEWAY_URL=your-sms-url
   ```

2. **Database Migration**
   ```bash
   # Switch to PostgreSQL for production
   npm run migrate:prod
   ```

3. **Process Manager**
   ```bash
   # Using PM2
   npm install -g pm2
   pm2 start server.js --name "kpspams"
   pm2 startup
   pm2 save
   ```

### Docker Deployment

```dockerfile
FROM node:16-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
EXPOSE 3000
CMD ["npm", "start"]
```

## 🤝 Contributing

1. Fork repository
2. Create feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to branch (`git push origin feature/AmazingFeature`)
5. Open Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 📞 Support

Untuk support dan pertanyaan:
- Email: support@kpspams-tirta-jaya.com
- Phone: 022-12345678
- WhatsApp: 08123456789

## 🙏 Acknowledgments

- KPSPAMS TIRTA JAYA MANDIRI SEJAHTERA
- PDAM Kota Bandung
- Open Source Community

---

**KPSPAMS TIRTA JAYA MANDIRI SEJAHTERA** - Sistem manajemen air terpercaya untuk masyarakat.
