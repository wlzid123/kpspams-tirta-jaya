const express = require('express');
const router = express.Router();
const { dbHelpers } = require('../database/config');
const { generateToken, verifyPassword, hashPassword, createAuditLog } = require('../middleware/auth');

// Register new user
router.post('/register', async (req, res) => {
  try {
    const { username, password, name, email, phone, role = 'staff' } = req.body;

    // Validation
    if (!username || !password || !name) {
      return res.status(400).json({
        error: 'Username, password, dan nama wajib diisi'
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        error: 'Password minimal 6 karakter'
      });
    }

    // Check if username already exists
    const existingUser = await dbHelpers.get(
      'SELECT id FROM users WHERE username = ?',
      [username]
    );

    if (existingUser) {
      return res.status(409).json({
        error: 'Username sudah digunakan'
      });
    }

    // Hash password
    const hashedPassword = hashPassword(password);

    // Insert new user
    const result = await dbHelpers.run(
      `INSERT INTO users (username, password, name, email, phone, role)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [username, hashedPassword, name, email, phone, role]
    );

    // Create audit log
    await createAuditLog(result.id, 'CREATE', 'users', result.id, null, {
      username, name, email, phone, role
    });

    // Generate token
    const token = generateToken({
      id: result.id,
      username,
      name,
      role
    });

    res.status(201).json({
      message: 'User berhasil didaftarkan',
      user: {
        id: result.id,
        username,
        name,
        email,
        phone,
        role
      },
      token
    });

  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({
      error: 'Terjadi kesalahan saat mendaftarkan user'
    });
  }
});

// Login
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({
        error: 'Username dan password wajib diisi'
      });
    }

    // Find user
    const user = await dbHelpers.get(
      'SELECT * FROM users WHERE username = ?',
      [username]
    );

    if (!user) {
      return res.status(401).json({
        error: 'Username atau password salah'
      });
    }

    // Verify password
    const isValidPassword = verifyPassword(password, user.password);

    if (!isValidPassword) {
      return res.status(401).json({
        error: 'Username atau password salah'
      });
    }

    // Generate token
    const token = generateToken({
      id: user.id,
      username: user.username,
      name: user.name,
      role: user.role
    });

    // Create audit log
    await createAuditLog(user.id, 'LOGIN', 'users', user.id);

    res.json({
      message: 'Login berhasil',
      user: {
        id: user.id,
        username: user.username,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role
      },
      token
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      error: 'Terjadi kesalahan saat login'
    });
  }
});

// Get current user profile
router.get('/profile', require('../middleware/auth').verifyToken, async (req, res) => {
  try {
    const user = await dbHelpers.get(
      'SELECT id, username, name, email, phone, role, created_at FROM users WHERE id = ?',
      [req.user.id]
    );

    if (!user) {
      return res.status(404).json({
        error: 'User tidak ditemukan'
      });
    }

    res.json({
      user
    });

  } catch (error) {
    console.error('Profile error:', error);
    res.status(500).json({
      error: 'Terjadi kesalahan saat mengambil profil'
    });
  }
});

// Update profile
router.put('/profile', require('../middleware/auth').verifyToken, async (req, res) => {
  try {
    const { name, email, phone } = req.body;
    const userId = req.user.id;

    // Get old values for audit log
    const oldUser = await dbHelpers.get(
      'SELECT * FROM users WHERE id = ?',
      [userId]
    );

    // Update user
    await dbHelpers.run(
      `UPDATE users SET name = ?, email = ?, phone = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [name, email, phone, userId]
    );

    // Create audit log
    await createAuditLog(userId, 'UPDATE', 'users', userId, oldUser, {
      name, email, phone
    });

    res.json({
      message: 'Profil berhasil diupdate'
    });

  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({
      error: 'Terjadi kesalahan saat mengupdate profil'
    });
  }
});

// Change password
router.put('/change-password', require('../middleware/auth').verifyToken, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const userId = req.user.id;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        error: 'Password lama dan password baru wajib diisi'
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        error: 'Password baru minimal 6 karakter'
      });
    }

    // Get current user
    const user = await dbHelpers.get(
      'SELECT password FROM users WHERE id = ?',
      [userId]
    );

    // Verify current password
    const isValidPassword = verifyPassword(currentPassword, user.password);

    if (!isValidPassword) {
      return res.status(400).json({
        error: 'Password lama salah'
      });
    }

    // Hash new password
    const hashedNewPassword = hashPassword(newPassword);

    // Update password
    await dbHelpers.run(
      `UPDATE users SET password = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
      [hashedNewPassword, userId]
    );

    // Create audit log
    await createAuditLog(userId, 'UPDATE_PASSWORD', 'users', userId);

    res.json({
      message: 'Password berhasil diubah'
    });

  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({
      error: 'Terjadi kesalahan saat mengubah password'
    });
  }
});

// Get all users (admin only)
router.get('/users', require('../middleware/auth').verifyToken, require('../middleware/auth').requireRole(['admin']), async (req, res) => {
  try {
    const users = await dbHelpers.all(
      'SELECT id, username, name, email, phone, role, created_at FROM users ORDER BY created_at DESC'
    );

    res.json({
      users
    });

  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({
      error: 'Terjadi kesalahan saat mengambil data users'
    });
  }
});

module.exports = router;
