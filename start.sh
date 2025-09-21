#!/bin/bash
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
