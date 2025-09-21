const express = require('express');
const router = express.Router();
const { dbHelpers } = require('../database/config');
const { verifyToken, createAuditLog } = require('../middleware/auth');

// Get tariff rates from settings
async function getTariffRates() {
  const tariffs = await dbHelpers.all(
    'SELECT setting_key, setting_value FROM settings WHERE setting_key LIKE "tariff_%"'
  );

  const rates = {};
  tariffs.forEach(tariff => {
    const key = tariff.setting_key.replace('tariff_', '');
    rates[key] = parseFloat(tariff.setting_value);
  });

  return rates;
}

// Calculate bill based on category and usage
function calculateBill(category, usage) {
  const tariffs = {
    'A': 2500,
    'B': 3500,
    'C': 4500,
    'Bisnis': usage <= 10 ? 5000 : usage <= 20 ? 6000 : 7500
  };

  const rate = tariffs[category];
  return typeof rate === 'function' ? rate(usage) : rate * usage;
}

// Get all usage records with filtering
router.get('/', verifyToken, async (req, res) => {
  try {
    const { month, customer_id, paid, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    let whereClause = '';
    let params = [];

    if (month || customer_id || paid !== undefined) {
      whereClause = 'WHERE ';

      if (month) {
        whereClause += 'month = ?';
        params.push(month);
      }

      if (customer_id) {
        if (month) whereClause += ' AND ';
        whereClause += 'customer_id = ?';
        params.push(customer_id);
      }

      if (paid !== undefined) {
        if (month || customer_id) whereClause += ' AND ';
        whereClause += 'paid = ?';
        params.push(paid === 'true' ? 1 : 0);
      }
    }

    // Get total count
    const countResult = await dbHelpers.get(
      `SELECT COUNT(*) as total FROM usage_records ${whereClause}`,
      params
    );

    // Get usage records with customer info
    const records = await dbHelpers.all(`
      SELECT
        ur.*,
        c.name as customer_name,
        c.category as customer_category,
        c.address as customer_address
      FROM usage_records ur
      JOIN customers c ON ur.customer_id = c.id
      ${whereClause}
      ORDER BY ur.created_at DESC
      LIMIT ? OFFSET ?
    `, [...params, limit, offset]);

    res.json({
      records,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: countResult.total,
        pages: Math.ceil(countResult.total / limit)
      }
    });

  } catch (error) {
    console.error('Get usage records error:', error);
    res.status(500).json({
      error: 'Terjadi kesalahan saat mengambil data pemakaian'
    });
  }
});

// Get usage record by ID
router.get('/:id', verifyToken, async (req, res) => {
  try {
    const { id } = req.params;

    const record = await dbHelpers.get(`
      SELECT
        ur.*,
        c.name as customer_name,
        c.category as customer_category,
        c.address as customer_address
      FROM usage_records ur
      JOIN customers c ON ur.customer_id = c.id
      WHERE ur.id = ?
    `, [id]);

    if (!record) {
      return res.status(404).json({
        error: 'Data pemakaian tidak ditemukan'
      });
    }

    res.json({
      record
    });

  } catch (error) {
    console.error('Get usage record error:', error);
    res.status(500).json({
      error: 'Terjadi kesalahan saat mengambil data pemakaian'
    });
  }
});

// Create new usage record
router.post('/', verifyToken, async (req, res) => {
  try {
    const { customer_id, month, current_reading, previous_reading } = req.body;

    // Validation
    if (!customer_id || !month || !current_reading) {
      return res.status(400).json({
        error: 'Customer ID, bulan, dan meter sekarang wajib diisi'
      });
    }

    // Check if customer exists
    const customer = await dbHelpers.get(
      'SELECT * FROM customers WHERE id = ?',
      [customer_id]
    );

    if (!customer) {
      return res.status(404).json({
        error: 'Pelanggan tidak ditemukan'
      });
    }

    // Calculate usage
    const prevReading = previous_reading || 0;
    const usage = current_reading - prevReading;

    if (usage < 0) {
      return res.status(400).json({
        error: 'Meter sekarang tidak boleh lebih kecil dari meter sebelumnya'
      });
    }

    // Calculate bill
    const bill = calculateBill(customer.category, usage);

    // Check if record already exists
    const existingRecord = await dbHelpers.get(
      'SELECT id FROM usage_records WHERE customer_id = ? AND month = ?',
      [customer_id, month]
    );

    if (existingRecord) {
      return res.status(409).json({
        error: 'Data pemakaian untuk bulan ini sudah ada'
      });
    }

    // Insert usage record
    const result = await dbHelpers.run(
      `INSERT INTO usage_records
       (customer_id, month, previous_reading, current_reading, usage_amount, tariff_rate, total_bill)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [customer_id, month, prevReading, current_reading, usage, calculateBill(customer.category, 1), bill]
    );

    // Update meter reading
    await dbHelpers.run(
      `INSERT OR REPLACE INTO meter_readings (customer_id, month, reading)
       VALUES (?, ?, ?)`,
      [customer_id, month, current_reading]
    );

    // Create audit log
    await createAuditLog(req.user.id, 'CREATE', 'usage_records', result.id, null, {
      customer_id, month, previous_reading: prevReading, current_reading, usage_amount: usage, total_bill: bill
    });

    res.status(201).json({
      message: 'Data pemakaian berhasil dicatat',
      recordId: result.id,
      usage: usage,
      bill: bill
    });

  } catch (error) {
    console.error('Create usage record error:', error);
    res.status(500).json({
      error: 'Terjadi kesalahan saat mencatat pemakaian'
    });
  }
});

// Update usage record
router.put('/:id', verifyToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { current_reading, previous_reading } = req.body;

    // Get old record for audit log
    const oldRecord = await dbHelpers.get(
      'SELECT * FROM usage_records WHERE id = ?',
      [id]
    );

    if (!oldRecord) {
      return res.status(404).json({
        error: 'Data pemakaian tidak ditemukan'
      });
    }

    // Get customer
    const customer = await dbHelpers.get(
      'SELECT category FROM customers WHERE id = ?',
      [oldRecord.customer_id]
    );

    if (!customer) {
      return res.status(404).json({
        error: 'Pelanggan tidak ditemukan'
      });
    }

    // Calculate new usage
    const prevReading = previous_reading || oldRecord.previous_reading;
    const usage = current_reading - prevReading;

    if (usage < 0) {
      return res.status(400).json({
        error: 'Meter sekarang tidak boleh lebih kecil dari meter sebelumnya'
      });
    }

    // Calculate new bill
    const bill = calculateBill(customer.category, usage);

    // Update record
    await dbHelpers.run(
      `UPDATE usage_records SET
       previous_reading = ?, current_reading = ?, usage_amount = ?,
       total_bill = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [prevReading, current_reading, usage, bill, id]
    );

    // Update meter reading
    await dbHelpers.run(
      `INSERT OR REPLACE INTO meter_readings (customer_id, month, reading)
       VALUES (?, ?, ?)`,
      [oldRecord.customer_id, oldRecord.month, current_reading]
    );

    // Create audit log
    await createAuditLog(req.user.id, 'UPDATE', 'usage_records', id, oldRecord, {
      previous_reading: prevReading, current_reading, usage_amount: usage, total_bill: bill
    });

    res.json({
      message: 'Data pemakaian berhasil diupdate',
      usage: usage,
      bill: bill
    });

  } catch (error) {
    console.error('Update usage record error:', error);
    res.status(500).json({
      error: 'Terjadi kesalahan saat mengupdate data pemakaian'
    });
  }
});

// Delete usage record
router.delete('/:id', verifyToken, async (req, res) => {
  try {
    const { id } = req.params;

    // Get record for audit log
    const record = await dbHelpers.get(
      'SELECT * FROM usage_records WHERE id = ?',
      [id]
    );

    if (!record) {
      return res.status(404).json({
        error: 'Data pemakaian tidak ditemukan'
      });
    }

    if (record.paid) {
      return res.status(400).json({
        error: 'Tidak dapat menghapus data pemakaian yang sudah dibayar'
      });
    }

    // Delete record
    await dbHelpers.run(
      'DELETE FROM usage_records WHERE id = ?',
      [id]
    );

    // Delete meter reading
    await dbHelpers.run(
      'DELETE FROM meter_readings WHERE customer_id = ? AND month = ?',
      [record.customer_id, record.month]
    );

    // Create audit log
    await createAuditLog(req.user.id, 'DELETE', 'usage_records', id, record, null);

    res.json({
      message: 'Data pemakaian berhasil dihapus'
    });

  } catch (error) {
    console.error('Delete usage record error:', error);
    res.status(500).json({
      error: 'Terjadi kesalahan saat menghapus data pemakaian'
    });
  }
});

// Get meter readings for a customer
router.get('/meter-readings/:customerId', verifyToken, async (req, res) => {
  try {
    const { customerId } = req.params;
    const { limit = 12 } = req.query;

    const readings = await dbHelpers.all(`
      SELECT mr.*, c.name as customer_name
      FROM meter_readings mr
      JOIN customers c ON mr.customer_id = c.id
      WHERE mr.customer_id = ?
      ORDER BY mr.month DESC
      LIMIT ?
    `, [customerId, limit]);

    res.json({
      readings
    });

  } catch (error) {
    console.error('Get meter readings error:', error);
    res.status(500).json({
      error: 'Terjadi kesalahan saat mengambil data meter'
    });
  }
});

// Get usage statistics
router.get('/stats/monthly', verifyToken, async (req, res) => {
  try {
    const { year = new Date().getFullYear() } = req.query;

    const stats = await dbHelpers.all(`
      SELECT
        month,
        COUNT(*) as total_records,
        SUM(usage_amount) as total_usage,
        SUM(total_bill) as total_billing,
        SUM(CASE WHEN paid = 1 THEN total_bill ELSE 0 END) as paid_amount,
        SUM(CASE WHEN paid = 0 THEN total_bill ELSE 0 END) as unpaid_amount
      FROM usage_records
      WHERE month LIKE ?
      GROUP BY month
      ORDER BY month DESC
    `, [`${year}-%`]);

    res.json({
      year,
      stats
    });

  } catch (error) {
    console.error('Usage stats error:', error);
    res.status(500).json({
      error: 'Terjadi kesalahan saat mengambil statistik pemakaian'
    });
  }
});

module.exports = router;
