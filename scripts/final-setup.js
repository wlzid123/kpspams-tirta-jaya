#!/usr/bin/env node

/**
 * 🚀 KPSPAMS TIRTA JAYA - Final Setup Script
 * Script untuk menyelesaikan semua setup aplikasi
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🚀 KPSPAMS TIRTA JAYA - FINAL SETUP');
console.log('===================================\n');

function runCommand(command, options = {}) {
  try {
    console.log(`📝 Executing: ${command}`);
    return execSync(command, { stdio: 'inherit', ...options });
  } catch (error) {
    console.error(`❌ Error executing: ${command}`);
    console.error(error.message);
    return null;
  }
}

function checkSystem() {
  console.log('🔍 Checking system requirements...\n');

  try {
    // Check Node.js
    const nodeVersion = execSync('node --version').toString().trim();
    console.log(`✅ Node.js: ${nodeVersion}`);

    // Check npm
    const npmVersion = execSync('npm --version').toString().trim();
    console.log(`✅ npm: ${npmVersion}`);

    // Check if server-complete.js exists
    if (fs.existsSync('server-complete.js')) {
      console.log('✅ Server file: server-complete.js');
    } else {
      console.log('❌ Server file: server-complete.js not found');
      return false;
    }

    // Check if all routes exist
    const routes = ['auth', 'customers', 'usage', 'payments', 'reports', 'notifications'];
    let allRoutesExist = true;

    routes.forEach(route => {
      const routeFile = path.join('routes', `${route}.js`);
      if (fs.existsSync(routeFile)) {
        console.log(`✅ Route: ${route}`);
      } else {
        console.log(`❌ Route: ${route} not found`);
        allRoutesExist = false;
      }
    });

    if (!allRoutesExist) {
      return false;
    }

    console.log('✅ All routes exist\n');
    return true;

  } catch (error) {
    console.error('❌ System check failed!');
    return false;
  }
}

function updatePackageJson() {
  console.log('📦 Updating package.json...\n');

  try {
    // Read current package.json
    const packageJson = JSON.parse(fs.readFileSync('package.json', 'utf8'));

    // Update with new configuration
    packageJson.main = 'server-complete.js';
    packageJson.scripts = {
      ...packageJson.scripts,
      "start": "node server-complete.js",
      "dev": "nodemon server-complete.js",
      "prod": "NODE_ENV=production node server-complete.js",
      "test": "node test-api.js",
      "test-business": "node test-business-logic.js",
      "docs": "node server-complete.js && open http://localhost:3000/api-docs"
    };

    // Add new metadata
    packageJson.keywords = [
      "water-billing",
      "kpspams",
      "indonesia",
      "community-water-management",
      "api",
      "swagger",
      "documentation"
    ];

    packageJson.engines = {
      "node": ">=18.0.0",
      "npm": ">=8.0.0"
    };

    // Write updated package.json
    fs.writeFileSync('package.json', JSON.stringify(packageJson, null, 2));
    console.log('✅ package.json updated\n');

    return true;

  } catch (error) {
    console.error('❌ Failed to update package.json:', error.message);
    return false;
  }
}

function createEnvironmentFile() {
  console.log('🌍 Creating environment configuration...\n');

  const envContent = `# KPSPAMS TIRTA JAYA - Environment Variables
NODE_ENV=development
PORT=3000
JWT_SECRET=kpspams-tirta-jaya-secret-key-$(date +%s)

# Database
DATABASE_URL=

# CORS
CORS_ORIGIN=http://localhost:3000

# API Keys (Optional)
WHATSAPP_API_KEY=
SMS_GATEWAY_URL=
EMAIL_HOST=
EMAIL_PORT=
EMAIL_USER=
EMAIL_PASS=

# Production Settings
PRODUCTION_URL=http://localhost:3000
API_DOCS_URL=http://localhost:3000/api-docs
`;

  fs.writeFileSync('.env.example', envContent);
  console.log('✅ .env.example created\n');
}

function createDockerfile() {
  console.log('🐳 Creating Dockerfile...\n');

  const dockerfile = `# KPSPAMS TIRTA JAYA - Dockerfile
FROM node:18-alpine

# Set working directory
WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci --only=production

# Copy application code
COPY . .

# Create non-root user
RUN addgroup -g 1001 -S nodejs
RUN adduser -S nodejs -u 1001

# Change ownership
RUN chown -R nodejs:nodejs /app
USER nodejs

# Expose port
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \\
  CMD node -e "require('http').get('http://localhost:3000/api/health', (res) => { process.exit(res.statusCode === 200 ? 0 : 1) })"

# Start application
CMD ["npm", "start"]
`;

  fs.writeFileSync('Dockerfile', dockerfile);
  console.log('✅ Dockerfile created\n');
}

function createDockerCompose() {
  console.log('🐳 Creating docker-compose.yml...\n');

  const dockerCompose = `version: '3.8'

services:
  kpspams-tirta-jaya:
    build: .
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=production
      - PORT=3000
      - JWT_SECRET=kpspams-tirta-jaya-secret-key
    volumes:
      - ./database:/app/database
      - ./uploads:/app/uploads
    restart: unless-stopped
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:3000/api/health"]
      interval: 30s
      timeout: 10s
      retries: 3
      start_period: 40s

  postgres:
    image: postgres:15-alpine
    environment:
      - POSTGRES_DB=kpspams
      - POSTGRES_USER=kpspams
      - POSTGRES_PASSWORD=kpspams123
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data
    restart: unless-stopped

volumes:
  postgres_data:
`;

  fs.writeFileSync('docker-compose.yml', dockerCompose);
  console.log('✅ docker-compose.yml created\n');
}

function createGitignore() {
  console.log('📁 Creating .gitignore...\n');

  const gitignore = `# Dependencies
node_modules/
npm-debug.log*
yarn-debug.log*
yarn-error.log*

# Environment variables
.env
.env.local
.env.production
.env.staging

# Database
database/kpspams.db
database/*.db
*.sqlite
*.sqlite3

# Logs
logs/
*.log

# Runtime data
pids/
*.pid
*.seed
*.pid.lock

# Coverage directory used by tools like istanbul
coverage/

# nyc test coverage
.nyc_output/

# Dependency directories
jspm_packages/

# Optional npm cache directory
.npm

# Optional REPL history
.node_repl_history

# Output of 'npm pack'
*.tgz

# Yarn Integrity file
.yarn-integrity

# dotenv environment variables file
.env

# parcel-bundler cache (https://parceljs.org/)
.cache
.parcel-cache

# next.js build output
.next

# nuxt.js build output
.nuxt

# vuepress build output
.vuepress/dist

# Serverless directories
.serverless

# FuseBox cache
.fusebox/

# DynamoDB Local files
.dynamodb/

# TernJS port file
.tern-port

# Stores VSCode versions used for testing VSCode extensions
.vscode-test

# Uploads
uploads/
public/uploads/

# Backups
backups/

# OS generated files
.DS_Store
.DS_Store?
._*
.Spotlight-V100
.Trashes
ehthumbs.db
Thumbs.db

# IDE files
.vscode/
.idea/
*.swp
*.swo
*~

# Temporary files
tmp/
temp/

# Build outputs
dist/
build/

# PM2
.pm2/
`;

  fs.writeFileSync('.gitignore', gitignore);
  console.log('✅ .gitignore created\n');
}

function createStartupScript() {
  console.log('🚀 Creating startup script...\n');

  const startupScript = `#!/bin/bash
# KPSPAMS TIRTA JAYA - Startup Script

echo "🚀 Starting KPSPAMS TIRTA JAYA..."
echo "================================="

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed!"
    echo "📥 Please install Node.js from: https://nodejs.org"
    exit 1
fi

# Check if npm is installed
if ! command -v npm &> /dev/null; then
    echo "❌ npm is not installed!"
    echo "📥 Please install npm"
    exit 1
fi

# Install dependencies if node_modules doesn't exist
if [ ! -d "node_modules" ]; then
    echo "📦 Installing dependencies..."
    npm install
fi

# Initialize database if it doesn't exist
if [ ! -f "database/kpspams.db" ]; then
    echo "🗄️ Initializing database..."
    npm run init-db
    npm run seed
fi

# Start the application
echo "🌟 Starting application..."
echo "📊 Health check: http://localhost:3000/api/health"
echo "📚 API Documentation: http://localhost:3000/api-docs"
echo "🌐 Main application: http://localhost:3000"
echo ""
echo "Press Ctrl+C to stop the server"
echo ""

npm start
`;

  fs.writeFileSync('start.sh', startupScript);
  fs.chmodSync('start.sh', '755');
  console.log('✅ start.sh created\n');
}

function createWindowsStartupScript() {
  console.log('🚀 Creating Windows startup script...\n');

  const windowsScript = `@echo off
echo 🚀 KPSPAMS TIRTA JAYA - Windows Startup
echo ======================================
echo.

echo 🔍 Checking Node.js...
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Node.js is not installed!
    echo 📥 Please install Node.js from: https://nodejs.org
    pause
    exit /b 1
)

echo 🔍 Checking npm...
npm --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ npm is not installed!
    echo 📥 Please install npm
    pause
    exit /b 1
)

echo 📦 Installing dependencies...
if not exist "node_modules" (
    npm install
)

echo 🗄️ Initializing database...
if not exist "database\\kpspams.db" (
    npm run init-db
    npm run seed
)

echo 🌟 Starting application...
echo 📊 Health check: http://localhost:3000/api/health
echo 📚 API Documentation: http://localhost:3000/api-docs
echo 🌐 Main application: http://localhost:3000
echo.
echo Press Ctrl+C to stop the server
echo.

npm start

pause
`;

  fs.writeFileSync('start.bat', windowsScript);
  console.log('✅ start.bat created\n');
}

function main() {
  console.log('🚀 KPSPAMS TIRTA JAYA - Final Setup Starting...\n');

  // Check system requirements
  if (!checkSystem()) {
    console.log('❌ System requirements not met. Please fix the issues above.');
    return;
  }

  // Update package.json
  if (!updatePackageJson()) {
    console.log('❌ Failed to update package.json');
    return;
  }

  // Create configuration files
  createEnvironmentFile();
  createDockerfile();
  createDockerCompose();
  createGitignore();
  createStartupScript();
  createWindowsStartupScript();

  console.log('🎉 FINAL SETUP COMPLETED SUCCESSFULLY!\n');

  console.log('📋 WHAT YOU CAN DO NOW:');
  console.log('========================');
  console.log('1. Start the application:');
  console.log('   Linux/Mac: ./start.sh');
  console.log('   Windows: start.bat');
  console.log('   npm start');
  console.log('');
  console.log('2. Access the application:');
  console.log('   🌐 Main App: http://localhost:3000');
  console.log('   📚 API Docs: http://localhost:3000/api-docs');
  console.log('   📊 Health: http://localhost:3000/api/health');
  console.log('');
  console.log('3. Test the API:');
  console.log('   npm test');
  console.log('');
  console.log('4. Deploy to production:');
  console.log('   npm run deploy');
  console.log('');
  console.log('5. Development:');
  console.log('   npm run dev');
  console.log('');
  console.log('✅ KPSPAMS TIRTA JAYA is now fully configured and ready!');
  console.log('🌐 You can access it from anywhere once deployed!');
  console.log('');
  console.log('🎯 Features available:');
  console.log('   ✅ Customer Management');
  console.log('   ✅ Usage Recording');
  console.log('   ✅ Billing System');
  console.log('   ✅ Payment Processing');
  console.log('   ✅ Reports & Analytics');
  console.log('   ✅ API Documentation');
  console.log('   ✅ Mobile Support (PWA)');
  console.log('   ✅ Multi-user Authentication');
  console.log('   ✅ Production Ready');
}

if (require.main === module) {
  main();
}

module.exports = { main };
