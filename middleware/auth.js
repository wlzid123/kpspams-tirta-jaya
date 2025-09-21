const jwt = require('jsonwebtoken');
const { dbHelpers } = require('../database/config');

const JWT_SECRET = process.env.JWT_SECRET || 'kpspams-tirta-jaya-secret-key-2024';

// Generate JWT token
const generateToken = (user) => {
  return jwt.sign(
    {
      id: user.id,
      username: user.username,
      role: user.role,
      name: user.name
    },
    JWT_SECRET,
    { expiresIn: '24h' }
  );
};

// Verify JWT token
const verifyToken = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        error: 'Token tidak ditemukan atau format salah'
      });
    }

    const token = authHeader.substring(7);
    const decoded = jwt.verify(token, JWT_SECRET);

    // Check if user still exists
    const user = await dbHelpers.get(
      'SELECT id, username, role, name FROM users WHERE id = ?',
      [decoded.id]
    );

    if (!user) {
      return res.status(401).json({
        error: 'User tidak ditemukan'
      });
    }

    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        error: 'Token telah kedaluwarsa'
      });
    }

    return res.status(401).json({
      error: 'Token tidak valid'
    });
  }
};

// Check role authorization
const requireRole = (roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        error: 'Authentication required'
      });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        error: 'Akses ditolak. Role tidak mencukupi.'
      });
    }

    next();
  };
};

// Hash password
const hashPassword = (password) => {
  const bcrypt = require('bcryptjs');
  const saltRounds = 12;
  return bcrypt.hashSync(password, saltRounds);
};

// Verify password
const verifyPassword = (password, hashedPassword) => {
  const bcrypt = require('bcryptjs');
  return bcrypt.compareSync(password, hashedPassword);
};

// Audit log function
const createAuditLog = async (userId, action, tableName, recordId, oldValues = null, newValues = null) => {
  try {
    await dbHelpers.run(
      `INSERT INTO audit_logs (user_id, action, table_name, record_id, old_values, new_values)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [userId, action, tableName, recordId, JSON.stringify(oldValues), JSON.stringify(newValues)]
    );
  } catch (error) {
    console.error('Error creating audit log:', error);
  }
};

module.exports = {
  generateToken,
  verifyToken,
  requireRole,
  hashPassword,
  verifyPassword,
  createAuditLog
};
