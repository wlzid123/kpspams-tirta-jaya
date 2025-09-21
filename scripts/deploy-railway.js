#!/usr/bin/env node

/**
 * 🚀 KPSPAMS TIRTA JAYA - Railway Deployment Script
 * Script otomatis untuk deploy aplikasi ke Railway
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🚀 KPSPAMS TIRTA JAYA - Railway Deployment');
console.log('==========================================\n');

function runCommand(command, options = {}) {
  try {
    console.log(`📝 Executing: ${command}`);
    return execSync(command, { stdio: 'inherit', ...options });
  } catch (error) {
    console.error(`❌ Error executing: ${command}`);
    console.error(error.message);
    process.exit(1);
  }
}

function checkPrerequisites() {
  console.log('🔍 Checking prerequisites...\n');

  try {
    // Check Node.js
    const nodeVersion = execSync('node --version').toString().trim();
    console.log(`✅ Node.js: ${nodeVersion}`);

    // Check npm
    const npmVersion = execSync('npm --version').toString().trim();
    console.log(`✅ npm: ${npmVersion}`);

    // Check Git
    const gitVersion = execSync('git --version').toString().trim();
    console.log(`✅ Git: ${gitVersion}\n`);

  } catch (error) {
    console.error('❌ Prerequisites check failed!');
    console.log('\n📋 Please install:');
    console.log('1. Node.js (https://nodejs.org)');
    console.log('2. Git (https://git-scm.com)');
    process.exit(1);
  }
}

function setupRailwayConfig() {
  console.log('⚙️  Setting up Railway configuration...\n');

  // Create railway.toml
  const railwayConfig = `[build]
builder = "NIXPACKS"

[deploy]
healthcheckPath = "/api/health"
healthcheckTimeout = 100
restartPolicyType = "ON_FAILURE"
restartPolicyMaxRetries = 10

[services.api]
name = "kpspams-tirta-jaya"
`;

  fs.writeFileSync('railway.toml', railwayConfig);
  console.log('✅ Created railway.toml');

  // Create .env file
  const envContent = `# Railway Environment Variables
NODE_ENV=production
JWT_SECRET=kpspams-tirta-jaya-secret-key-$(date +%s)
CORS_ORIGIN=*

# Database will be auto-configured by Railway
`;

  fs.writeFileSync('.env', envContent);
  console.log('✅ Created .env file');

  // Create .gitignore
  const gitignoreContent = `node_modules/
npm-debug.log
.env
.env.local
.env.production
.DS_Store
*.log
uploads/
backups/
database/kpspams.db
`;

  fs.writeFileSync('.gitignore', gitignoreContent);
  console.log('✅ Updated .gitignore\n');
}

function setupProductionDatabase() {
  console.log('🗄️  Setting up production database configuration...\n');

  // Update database config for PostgreSQL
  const dbConfig = `const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
});

// Test database connection
pool.on('connect', () => {
  console.log('✅ Connected to PostgreSQL database');
});

pool.on('error', (err) => {
  console.error('❌ Database connection error:', err);
});

const dbHelpers = {
  run: (sql, params = []) => {
    return new Promise((resolve, reject) => {
      pool.query(sql, params, (err, result) => {
        if (err) reject(err);
        else resolve({ id: result.insertId, changes: result.affectedRows });
      });
    });
  },

  get: (sql, params = []) => {
    return new Promise((resolve, reject) => {
      pool.query(sql, params, (err, result) => {
        if (err) reject(err);
        else resolve(result.rows[0]);
      });
    });
  },

  all: (sql, params = []) => {
    return new Promise((resolve, reject) => {
      pool.query(sql, params, (err, result) => {
        if (err) reject(err);
        else resolve(result.rows);
      });
    });
  }
};

module.exports = { db: pool, dbHelpers };
`;

  fs.writeFileSync('database/config.js', dbConfig);
  console.log('✅ Updated database configuration for PostgreSQL\n');
}

function createDeploymentScript() {
  console.log('📦 Creating deployment scripts...\n');

  // Create deploy script
  const deployScript = `#!/bin/bash
echo "🚀 Deploying KPSPAMS TIRTA JAYA to Railway..."

# Install Railway CLI if not exists
if ! command -v railway &> /dev/null; then
    echo "📥 Installing Railway CLI..."
    curl -fsSL https://railway.app/install.sh | sh
fi

# Login to Railway
echo "🔐 Please login to Railway:"
railway login

# Initialize project
railway init

# Add PostgreSQL database
echo "🗄️  Adding PostgreSQL database..."
railway add postgresql

# Deploy
echo "📤 Deploying application..."
railway up

echo "✅ Deployment completed!"
echo "🌐 Your application will be available at: https://your-app.railway.app"
echo "📊 Health check: https://your-app.railway.app/api/health"
`;

  fs.writeFileSync('deploy.sh', deployScript);
  fs.chmodSync('deploy.sh', '755');
  console.log('✅ Created deploy.sh script\n');
}

function createProductionPackageJson() {
  console.log('📄 Updating package.json for production...\n');

  const packageJson = require('../package.json');

  // Add production scripts
  packageJson.scripts = {
    ...packageJson.scripts,
    "start": "NODE_ENV=production node server.js",
    "dev": "nodemon server.js",
    "deploy": "./deploy.sh",
    "setup": "node scripts/setup.js"
  };

  // Add Railway specific configuration
  packageJson.engines = {
    "node": ">=18.0.0",
    "npm": ">=8.0.0"
  };

  fs.writeFileSync('package.json', JSON.stringify(packageJson, null, 2));
  console.log('✅ Updated package.json\n');
}

function main() {
  console.log('🚀 Starting KPSPAMS TIRTA JAYA Railway Deployment Setup\n');

  checkPrerequisites();
  setupRailwayConfig();
  setupProductionDatabase();
  createDeploymentScript();
  createProductionPackageJson();

  console.log('🎉 Setup completed successfully!\n');

  console.log('📋 Next steps:');
  console.log('1. Commit your changes:');
  console.log('   git add .');
  console.log('   git commit -m "Setup Railway deployment"');
  console.log('   git push origin main');
  console.log('');
  console.log('2. Deploy to Railway:');
  console.log('   ./deploy.sh');
  console.log('   OR');
  console.log('   railway login');
  console.log('   railway up');
  console.log('');
  console.log('3. Access your application:');
  console.log('   Railway will provide you with a URL');
  console.log('   Example: https://kpspams-tirta-jaya.railway.app');
  console.log('');
  console.log('4. Setup admin user:');
  console.log('   Access: https://your-app.railway.app');
  console.log('   Register admin user via API or web interface');
  console.log('');
  console.log('✅ Your KPSPAMS TIRTA JAYA is ready for production!');
  console.log('🌐 Everyone can access it once deployed!');
}

if (require.main === module) {
  main();
}

module.exports = { main };
