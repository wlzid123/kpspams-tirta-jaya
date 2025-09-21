# 🚀 DEPLOYMENT GUIDE - KPSPAMS TIRTA JAYA

## Panduan Deploy Aplikasi Agar Bisa Diakses Semua Orang

---

## 📋 OPSI DEPLOYMENT

### **OPSI 1: Deploy ke Railway (GRATIS & MUDAH)**

#### Langkah 1: Persiapan
1. Install Railway CLI:
```bash
npm install -g @railway/cli
```

2. Login ke Railway:
```bash
railway login
```

#### Langkah 2: Deploy
1. Inisialisasi project:
```bash
railway init
```

2. Buat file `railway.toml`:
```toml
[build]
builder = "NIXPACKS"

[deploy]
healthcheckPath = "/api/health"
healthcheckTimeout = 100
restartPolicyType = "ON_FAILURE"
restartPolicyMaxRetries = 10

[services.api]
name = "kpspams-tirta-jaya"
```

3. Deploy:
```bash
railway up
```

#### Langkah 3: Setup Database
Railway akan otomatis setup PostgreSQL. Update `database/config.js`:
```javascript
const { Client } = require('pg');

const client = new Client({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});
```

---

### **OPSI 2: Deploy ke Render (GRATIS)**

#### Langkah 1: Setup di Render.com
1. Buat account di [render.com](https://render.com)
2. Connect GitHub repository
3. Buat **Web Service**

#### Langkah 2: Konfigurasi
- **Name**: kpspams-tirta-jaya
- **Runtime**: Node.js
- **Build Command**: `npm install`
- **Start Command**: `npm start`
- **Environment Variables**:
  ```
  NODE_ENV=production
  JWT_SECRET=your-secret-key-here
  ```

#### Langkah 3: Database
Buat **PostgreSQL** service di Render dan connect.

---

### **OPSI 3: Deploy ke Heroku (GRATIS)**

#### Langkah 1: Install Heroku CLI
```bash
# Windows
choco install heroku-cli
```

#### Langkah 2: Setup Project
```bash
heroku create kpspams-tirta-jaya
```

#### Langkah 3: Konfigurasi
Buat file `Procfile`:
```
web: npm start
```

#### Langkah 4: Deploy
```bash
git add .
git commit -m "Deploy to Heroku"
git push heroku main
```

---

### **OPSI 4: Deploy ke VPS (DigitalOcean/AWS/Azure)**

#### Langkah 1: Setup Server
```bash
# Update system
sudo apt update && sudo apt upgrade

# Install Node.js
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# Install PM2
npm install -g pm2
```

#### Langkah 2: Setup Database
```bash
# Install PostgreSQL
sudo apt install postgresql postgresql-contrib

# Create database
sudo -u postgres createdb kpspams
```

#### Langkah 3: Setup Nginx
```bash
# Install Nginx
sudo apt install nginx

# Create config
sudo nano /etc/nginx/sites-available/kpspams
```

#### Langkah 4: SSL Certificate (Let's Encrypt)
```bash
# Install Certbot
sudo apt install certbot python3-certbot-nginx

# Get SSL certificate
sudo certbot --nginx -d yourdomain.com
```

---

### **OPSI 5: Quick Test dengan ngrok (Temporary)**

#### Langkah 1: Install ngrok
```bash
# Download ngrok
# Windows
choco install ngrok
```

#### Langkah 2: Start ngrok
```bash
# Expose port 3000
ngrok http 3000
```

#### Langkah 3: Access
Aplikasi akan tersedia di URL yang diberikan ngrok (contoh: https://abc123.ngrok.io)

---

## 🔧 KONFIGURASI PRODUCTION

### 1. Environment Variables
Buat file `.env`:
```env
NODE_ENV=production
PORT=3000
JWT_SECRET=your-super-secret-jwt-key-change-this
DATABASE_URL=postgresql://user:pass@host:port/db
CORS_ORIGIN=https://yourdomain.com

# WhatsApp API (optional)
WHATSAPP_API_KEY=your-whatsapp-api-key
SMS_GATEWAY_URL=https://your-sms-gateway.com

# Email (optional)
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password
```

### 2. Security Hardening
Update `server.js` untuk production:
```javascript
// Production middleware
if (process.env.NODE_ENV === 'production') {
  app.use(helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
        fontSrc: ["'self'", "https://fonts.gstatic.com"],
        scriptSrc: ["'self'"],
        imgSrc: ["'self'", "data:", "https:"],
      },
    },
  }));

  // Trust proxy
  app.set('trust proxy', 1);
}
```

### 3. Database Migration
Update `database/config.js` untuk PostgreSQL:
```javascript
const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
});

module.exports = { db: pool, dbHelpers };
```

---

## 📱 MOBILE APP DEPLOYMENT

### PWA Setup
Update `Iindex.html` manifest:
```json
{
  "name": "KPSPAMS TIRTA JAYA",
  "short_name": "KPSPAMS",
  "description": "Aplikasi Kasir Air KPSPAMS",
  "start_url": "/",
  "display": "standalone",
  "background_color": "#667eea",
  "theme_color": "#667eea",
  "icons": [
    {
      "src": "/icon-192x192.png",
      "sizes": "192x192",
      "type": "image/png"
    }
  ]
}
```

### Mobile App (Cordova/PhoneGap)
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
cordova build ios
```

---

## 🔍 MONITORING & LOGGING

### 1. Application Monitoring
```javascript
// Add logging middleware
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    console.log(`${req.method} ${req.url} - ${res.statusCode} - ${duration}ms`);
  });
  next();
});
```

### 2. Error Tracking
```javascript
// Global error handler
process.on('uncaughtException', (error) => {
  console.error('Uncaught Exception:', error);
  // Graceful shutdown
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});
```

---

## 🚀 QUICK START SCRIPTS

### Deploy Script (deploy.sh)
```bash
#!/bin/bash
echo "🚀 Deploying KPSPAMS TIRTA JAYA..."

# Install dependencies
npm install --production

# Run database migrations
npm run migrate

# Start application
pm2 start server.js --name "kpspams"

# Save PM2 config
pm2 save
pm2 startup

echo "✅ Deployment completed!"
echo "🌐 Application running on: http://localhost:3000"
```

### Backup Script (backup.sh)
```bash
#!/bin/bash
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="./backups"

# Create backup directory
mkdir -p $BACKUP_DIR

# Backup database
pg_dump $DATABASE_URL > $BACKUP_DIR/backup_$DATE.sql

# Backup uploads
tar -czf $BACKUP_DIR/uploads_$DATE.tar.gz ./uploads/

echo "✅ Backup completed: $BACKUP_DIR/backup_$DATE.sql"
```

---

## 📞 SUPPORT & TROUBLESHOOTING

### Common Issues:
1. **Port already in use**: `lsof -ti:3000 | xargs kill -9`
2. **Database connection failed**: Check DATABASE_URL
3. **CORS errors**: Update CORS_ORIGIN in .env
4. **SSL certificate issues**: Run `certbot renew`

### Monitoring Commands:
```bash
# Check logs
pm2 logs kpspams

# Check status
pm2 status

# Restart app
pm2 restart kpspams

# Check database
psql $DATABASE_URL -c "SELECT COUNT(*) FROM customers;"
```

---

## 🎯 REKOMENDASI DEPLOYMENT

Untuk **production use**, saya rekomendasikan:

1. **Railway** - Termudah, gratis tier available
2. **Render** - Simple dan reliable
3. **DigitalOcean App Platform** - Untuk scaling
4. **AWS/GCP** - Untuk enterprise deployment

**Railway** adalah pilihan terbaik untuk memulai karena:
- ✅ Setup termudah
- ✅ Database otomatis
- ✅ SSL certificate otomatis
- ✅ Gratis tier available
- ✅ Deploy langsung dari Git

Apakah Anda ingin saya bantu setup deployment ke salah satu platform ini?

---

**KPSPAMS TIRTA JAYA MANDIRI SEJAHTERA**  
*Aplikasi Kasir Air Berbasis Masyarakat*  
🌐 Ready for Production Deployment
