const express = require('express');
const router = express.Router();
const { dbHelpers } = require('../database/config');
const { verifyToken, requireRole, createAuditLog } = require('../middleware/auth');

// Get all customers with filtering and pagination
router.get('/', verifyToken, async (req, res) => {
  try {
    const { search, category, page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;

    let whereClause = '';
    let params = [];

    if (search || category) {
      whereClause = 'WHERE ';

      if (search) {
        whereClause += '(name LIKE ? OR id LIKE ? OR address LIKE ? OR phone LIKE ?)';
        params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
      }

      if (category) {
        if (search) whereClause += ' AND ';
        whereClause += 'category = ?';
        params.push(category);
      }
    }

    // Get total count
    const countResult = await dbHelpers.get(
      `SELECT COUNT(*) as total FROM customers ${whereClause}`,
      params
    );

    // Get customers
    const customers = await dbHelpers.all(
      `SELECT * FROM customers ${whereClause} ORDER BY created_at DESC LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    res.json({
      customers,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: countResult.total,
        pages: Math.ceil(countResult.total / limit)
      }
    });

  } catch (error) {
    console.error('Get customers error:', error);
    res.status(500).json({
      error: 'Terjadi kesalahan saat mengambil data pelanggan'
    });
  }
});

// Get single customer
router.get('/:id', verifyToken, async (req, res) => {
  try {
    const { id } = req.params;

    const customer = await dbHelpers.get(
      'SELECT * FROM customers WHERE id = ?',
      [id]
    );

    if (!customer) {
      return res.status(404).json({
        error: 'Pelanggan tidak ditemukan'
      });
    }

    res.json({
      customer
    });

  } catch (error) {
    console.error('Get customer error:', error);
    res.status(500).json({
      error: 'Terjadi kesalahan saat mengambil data pelanggan'
    });
  }
});

// Create new customer
router.post('/', verifyToken, async (req, res) => {
  try {
    const { id, name, address, connection_number, category, phone } = req.body;

    // Validation
    if (!id || !name || !address || !connection_number || !category) {
      return res.status(400).json({
        error: 'Semua field wajib diisi'
      });
    }

    if (!['A', 'B', 'C', 'Bisnis'].includes(category)) {
      return res.status(400).json({
        error: 'Kategori tidak valid'
      });
    }

    // Check if customer ID already exists
    const existingCustomer = await dbHelpers.get(
      'SELECT id FROM customers WHERE id = ?',
      [id]
    );

    if (existingCustomer) {
      return res.status(409).json({
        error: 'ID Pelanggan sudah digunakan'
      });
    }

    // Check if connection number already exists
    const existingConnection = await dbHelpers.get(
      'SELECT id FROM customers WHERE connection_number = ?',
      [connection_number]
    );

    if (existingConnection) {
      return res.status(409).json({
        error: 'Nomor sambungan sudah digunakan'
      });
    }

    // Insert new customer
    const result = await dbHelpers.run(
      `INSERT INTO customers (id, name, address, connection_number, category, phone)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [id, name, address, connection_number, category, phone]
    );

    // Create audit log
    await createAuditLog(req.user.id, 'CREATE', 'customers', id, null, {
      id, name, address, connection_number, category, phone
    });

    res.status(201).json({
      message: 'Pelanggan berhasil ditambahkan',
      customerId: id
    });

  } catch (error) {
    console.error('Create customer error:', error);
    res.status(500).json({
      error: 'Terjadi kesalahan saat menambahkan pelanggan'
    });
  }
});

// Update customer
router.put('/:id', verifyToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { name, address, connection_number, category, phone } = req.body;

    // Get old customer data for audit log
    const oldCustomer = await dbHelpers.get(
      'SELECT * FROM customers WHERE id = ?',
      [id]
    );

    if (!oldCustomer) {
      return res.status(404).json({
        error: 'Pelanggan tidak ditemukan'
      });
    }

    // Validation
    if (!name || !address || !connection_number || !category) {
      return res.status(400).json({
        error: 'Semua field wajib diisi'
      });
    }

    if (!['A', 'B', 'C', 'Bisnis'].includes(category)) {
      return res.status(400).json({
        error: 'Kategori tidak valid'
      });
    }

    // Check if connection number already exists (excluding current customer)
    const existingConnection = await dbHelpers.get(
      'SELECT id FROM customers WHERE connection_number = ? AND id != ?',
      [connection_number, id]
    );

    if (existingConnection) {
      return res.status(409).json({
        error: 'Nomor sambungan sudah digunakan'
      });
    }

    // Update customer
    await dbHelpers.run(
      `UPDATE customers SET name = ?, address = ?, connection_number = ?,
       category = ?, phone = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [name, address, connection_number, category, phone, id]
    );

    // Create audit log
    await createAuditLog(req.user.id, 'UPDATE', 'customers', id, oldCustomer, {
      name, address, connection_number, category, phone
    });

    res.json({
      message: 'Data pelanggan berhasil diupdate'
    });

  } catch (error) {
    console.error('Update customer error:', error);
    res.status(500).json({
      error: 'Terjadi kesalahan saat mengupdate pelanggan'
    });
  }
});

// Delete customer
router.delete('/:id', verifyToken, requireRole(['admin']), async (req, res) => {
  try {
    const { id } = req.params;

    // Get customer data for audit log
    const customer = await dbHelpers.get(
      'SELECT * FROM customers WHERE id = ?',
      [id]
    );

    if (!customer) {
      return res.status(404).json({
        error: 'Pelanggan tidak ditemukan'
      });
    }

    // Check if customer has usage records or payments
    const usageCount = await dbHelpers.get(
      'SELECT COUNT(*) as count FROM usage_records WHERE customer_id = ?',
      [id]
    );

    const paymentCount = await dbHelpers.get(
      'SELECT COUNT(*) as count FROM payments WHERE customer_id = ?',
      [id]
    );

    if (usageCount.count > 0 || paymentCount.count > 0) {
      return res.status(400).json({
        error: 'Tidak dapat menghapus pelanggan yang memiliki data pemakaian atau pembayaran'
      });
    }

    // Delete customer
    await dbHelpers.run(
      'DELETE FROM customers WHERE id = ?',
      [id]
    );

    // Create audit log
    await createAuditLog(req.user.id, 'DELETE', 'customers', id, customer, null);

    res.json({
      message: 'Pelanggan berhasil dihapus'
    });

  } catch (error) {
    console.error('Delete customer error:', error);
    res.status(500).json({
      error: 'Terjadi kesalahan saat menghapus pelanggan'
    });
  }
});

// Get customer statistics
router.get('/stats/summary', verifyToken, async (req, res) => {
  try {
    const stats = await dbHelpers.all(`
      SELECT
        category,
        COUNT(*) as count,
        SUM(CASE WHEN id IN (SELECT DISTINCT customer_id FROM usage_records WHERE paid = 0) THEN 1 ELSE 0 END) as unpaid_count
      FROM customers
      GROUP BY category
    `);

    const totalCustomers = await dbHelpers.get(
      'SELECT COUNT(*) as total FROM customers'
    );

    res.json({
      total: totalCustomers.total,
      byCategory: stats
    });

  } catch (error) {
    console.error('Customer stats error:', error);
    res.status(500).json({
      error: 'Terjadi kesalahan saat mengambil statistik pelanggan'
    });
  }
});

module.exports = router;
