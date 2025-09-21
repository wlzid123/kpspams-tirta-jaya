# 🚀 MANUAL DEPLOYMENT GUIDE - KPSPAMS TIRTA JAYA

## 📋 OPSI 1: Deploy Manual ke Railway (Tanpa Git CLI)

### Langkah 1: Persiapan
1. **Install Railway CLI** (jika belum ada):
   ```bash
   npm install -g @railway/cli
   ```

2. **Login ke Railway**:
   ```bash
   railway login
   ```
   - Buka browser dan ikuti instruksi login

### Langkah 2: Setup Project
1. **Inisialisasi Project**:
   ```bash
   railway init
   ```
   - Pilih "Create new project"
   - Nama project: `kpspams-tirta-jaya`

2. **Tambah Database PostgreSQL**:
   ```bash
   railway add postgresql
   ```

3. **Set Environment Variables**:
   ```bash
   railway variables set NODE_ENV=production
   railway variables set JWT_SECRET=kpspams-tirta-jaya-secret-$(date +%s)
   ```

### Langkah 3: Deploy
1. **Deploy Aplikasi**:
   ```bash
   railway up
   ```

2. **Cek Status**:
   ```bash
   railway status
   railway logs
   ```

### Langkah 4: Setup Database
1. **Akses Railway Dashboard**:
   - Buka https://railway.app
   - Pilih project Anda
   - Buka tab "Data"
   - Copy DATABASE_URL

2. **Set DATABASE_URL**:
   ```bash
   railway variables set DATABASE_URL=your_database_url_here
   ```

3. **Redeploy**:
   ```bash
   railway up
   ```

---

## 📋 OPSI 2: Deploy via GitHub (Recommended)

### Langkah 1: Setup Git Repository
1. **Install Git** (sudah dalam proses install)

2. **Inisialisasi Git**:
   ```bash
   git init
   git add .
   git commit -m "Initial commit - KPSPAMS TIRTA JAYA"
   ```

3. **Buat Repository di GitHub**:
   - Buka https://github.com
   - New Repository: `kpspams-tirta-jaya`
   - Jangan centang "Initialize with README"

4. **Push ke GitHub**:
   ```bash
   git remote add origin https://github.com/YOUR_USERNAME/kpspams-tirta-jaya.git
   git branch -M main
   git push -u origin main
   ```

### Langkah 2: Deploy via Railway
1. **Connect GitHub di Railway**:
   - Buka https://railway.app
   - New Project → "From GitHub repo"
   - Connect GitHub account
   - Pilih repository `kpspams-tirta-jaya`

2. **Automatic Deploy**:
   - Railway akan otomatis detect Node.js app
   - Deploy akan mulai otomatis

3. **Set Environment Variables**:
   - Di Railway dashboard, buka tab "Variables"
   - Add:
     - `NODE_ENV=production`
     - `JWT_SECRET=kpspams-tirta-jaya-secret-$(date +%s)`

---

## 📋 OPSI 3: Deploy ke Platform Lain

### Render
1. **Connect GitHub**:
   - Buka https://render.com
   - New Web Service
   - Connect GitHub dan pilih repo

2. **Configure**:
   - Build Command: `npm install`
   - Start Command: `npm start`
   - Environment: Node

### Heroku
1. **Install Heroku CLI**:
   ```bash
   choco install heroku-cli
   ```

2. **Deploy**:
   ```bash
   heroku create kpspams-tirta-jaya
   git push heroku main
   ```

### Vercel
1. **Install Vercel CLI**:
   ```bash
   npm install -g vercel
   ```

2. **Deploy**:
   ```bash
   vercel --prod
   ```

---

## 📋 POST-DEPLOYMENT SETUP

### 1. Setup Admin User
```bash
# Via API
curl -X POST https://your-app.railway.app/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "admin",
    "password": "admin123",
    "name": "Administrator",
    "role": "admin"
  }'
```

### 2. Test Application
```bash
# Health check
curl https://your-app.railway.app/api/health

# API Documentation
# Buka: https://your-app.railway.app/api-docs
```

### 3. Setup Domain (Optional)
- Di Railway dashboard, buka tab "Settings"
- Custom Domain: tambah domain Anda

---

## 📋 TROUBLESHOOTING

### Error: Port Already in Use
```bash
# Kill existing process
taskkill /F /IM node.exe
# Atau restart terminal
```

### Error: Database Connection
```bash
# Check DATABASE_URL
railway variables
# Redeploy
railway up
```

### Error: Build Failed
```bash
# Check logs
railway logs
# Check if all files uploaded
git status
git add .
git commit -m "Fix deployment"
git push
```

---

## 📋 PRODUCTION CHECKLIST

- [ ] ✅ Application deployed
- [ ] ✅ Database connected
- [ ] ✅ Environment variables set
- [ ] ✅ Admin user created
- [ ] ✅ Health check working
- [ ] ✅ API documentation accessible
- [ ] ✅ Domain configured (optional)

---

## 🎉 SELAMAT! Aplikasi Anda sudah live!

**Akses aplikasi di:**
- 🌐 **Main App**: https://your-app.railway.app
- 📚 **API Docs**: https://your-app.railway.app/api-docs
- 📊 **Health**: https://your-app.railway.app/api/health

**Next Steps:**
1. Buat user admin
2. Test semua fitur
3. Setup domain custom (jika perlu)
4. Configure monitoring

---

**Butuh bantuan?** Tinggalkan pesan dengan detail error yang Anda temui! 🚀
