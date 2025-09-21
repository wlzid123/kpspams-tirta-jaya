const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');
const fs = require('fs');
const swaggerJsdoc = require('swagger-jsdoc');
const swaggerUi = require('swagger-ui-express');

const app = express();
const PORT = process.env.PORT || 3000;

// Swagger configuration
const swaggerOptions = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'KPSPAMS TIRTA JAYA MANDIRI SEJAHTERA API',
      version: '1.0.0',
      description: 'API Documentation for KPSPAMS TIRTA JAYA - Aplikasi Kasir Air Berbasis Masyarakat',
      contact: {
        name: 'KPSPAMS TIRTA JAYA',
        email: 'admin@kpspams-tirta-jaya.com'
      },
      license: {
        name: 'MIT',
        url: 'https://opensource.org/licenses/MIT'
      }
    },
    servers: [
      {
        url: 'http://localhost:3000/api',
        description: 'Development server'
      },
      {
        url: 'https://kpspams-tirta-jaya.railway.app/api',
        description: 'Production server'
      }
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'JWT Authorization header using the Bearer scheme'
        }
      },
      schemas: {
        Customer: {
          type: 'object',
          properties: {
            id: { type: 'string', description: 'Customer ID' },
            name: { type: 'string', description: 'Customer name' },
            address: { type: 'string', description: 'Customer address' },
            connection_number: { type: 'string', description: 'Connection number' },
            category: { type: 'string', enum: ['A', 'B', 'C', 'Bisnis'], description: 'Customer category' },
            phone: { type: 'string', description: 'Phone number' }
          }
        },
        UsageRecord: {
          type: 'object',
          properties: {
            id: { type: 'integer', description: 'Record ID' },
            customer_id: { type: 'string', description: 'Customer ID' },
            month: { type: 'string', description: 'Month (YYYY-MM)' },
            current_reading: { type: 'number', description: 'Current meter reading' },
            previous_reading: { type: 'number', description: 'Previous meter reading' },
            usage_amount: { type: 'number', description: 'Usage amount (m³)' },
            total_bill: { type: 'number', description: 'Total bill amount' },
            paid: { type: 'boolean', description: 'Payment status' }
          }
        },
        Payment: {
          type: 'object',
          properties: {
            id: { type: 'integer', description: 'Payment ID' },
            receipt_number: { type: 'string', description: 'Receipt number' },
            customer_id: { type: 'string', description: 'Customer ID' },
            month: { type: 'string', description: 'Month (YYYY-MM)' },
            amount: { type: 'number', description: 'Bill amount' },
            paid_amount: { type: 'number', description: 'Paid amount' },
            change_amount: { type: 'number', description: 'Change amount' },
            payment_method: { type: 'string', enum: ['tunai', 'qris', 'transfer', 'ewallet'], description: 'Payment method' }
          }
        }
      }
    },
    security: [
      {
        bearerAuth: []
      }
    ]
  },
  apis: ['./routes/*.js', './server-complete.js']
};

const swaggerSpec = swaggerJsdoc(swaggerOptions);

// Middleware
app.use(helmet());
app.use(cors({
  origin: ['http://localhost:3000', 'http://127.0.0.1:3000', 'https://kpspams-tirta-jaya.railway.app'],
  credentials: true
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: 'Terlalu banyak permintaan dari IP ini, silakan coba lagi nanti.'
});
app.use(limiter);

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Static files
app.use(express.static(path.join(__dirname, 'public')));

// Swagger UI
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
  explorer: true,
  customCss: '.swagger-ui .topbar { display: none }',
  customSiteTitle: 'KPSPAMS TIRTA JAYA API Documentation',
  swaggerOptions: {
    persistAuthorization: true,
    displayRequestDuration: true
  }
}));

// Request logging
app.use((req, res, next) => {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] ${req.method} ${req.url} - ${req.ip}`);
  next();
});

// Routes
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'Iindex.html'));
});

// API Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/customers', require('./routes/customers'));
app.use('/api/usage', require('./routes/usage'));
app.use('/api/payments', require('./routes/payments'));
app.use('/api/reports', require('./routes/reports'));
app.use('/api/notifications', require('./routes/notifications'));

// Health check
/**
 * @swagger
 * /api/health:
 *   get:
 *     summary: Health check endpoint
 *     description: Check if the server is running
 *     tags: [Health]
 *     responses:
 *       200:
 *         description: Server is healthy
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: "OK"
 *                 timestamp:
 *                   type: string
 *                   example: "2025-09-21T08:24:11.203Z"
 *                 uptime:
 *                   type: number
 *                   example: 259.6042532
 *                 version:
 *                   type: string
 *                   example: "1.0.0"
 */
app.get('/api/health', (req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    version: '1.0.0'
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    error: 'Endpoint tidak ditemukan',
    path: req.originalUrl
  });
});

// Error handler
app.use((err, req, res, next) => {
  console.error('Error:', err);

  res.status(err.status || 500).json({
    error: process.env.NODE_ENV === 'production'
      ? 'Terjadi kesalahan internal'
      : err.message,
    timestamp: new Date().toISOString()
  });
});

// Create necessary directories
const dirs = ['public', 'uploads', 'database', 'scripts'];
dirs.forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

app.listen(PORT, () => {
  console.log(`🚀 KPSPAMS TIRTA JAYA Server berjalan di port ${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/api/health`);
  console.log(`🌐 Frontend: http://localhost:${PORT}`);
  console.log(`📚 API Documentation: http://localhost:${PORT}/api-docs`);
  console.log(`🔗 Swagger JSON: http://localhost:${PORT}/api-docs.json`);
  console.log(`📋 API Testing: http://localhost:${PORT}/api-docs (Swagger UI)`);
});

module.exports = app;
