const express = require('express');
const router = express.Router();
const { dbHelpers } = require('../database/config');
const { verifyToken, createAuditLog } = require('../middleware/auth');

// Get all payments with filtering
router.get('/', verifyToken, async (req, res) => {
  try {
    const { customer_id, month, method, date_from, date_to, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    let whereClause = '';
    let params = [];

    if (customer_id || month || method || date_from || date_to) {
      whereClause = 'WHERE ';

      if (customer_id) {
        whereClause += 'customer_id = ?';
        params.push(customer_id);
      }

      if (month) {
        if (customer_id) whereClause += ' AND ';
        whereClause += 'month = ?';
        params.push(month);
      }

      if (method) {
        if (customer_id || month) whereClause += ' AND ';
        whereClause += 'payment_method = ?';
        params.push(method);
      }

      if (date_from) {
        if (customer_id || month || method) whereClause += ' AND ';
        whereClause += 'created_at >= ?';
        params.push(date_from);
      }

      if (date_to) {
        if (customer_id || month || method || date_from) whereClause += ' AND ';
        whereClause += 'created_at <= ?';
        params.push(date_to + ' 23:59:59');
      }
    }

    // Get total count
    const countResult = await dbHelpers.get(
      `SELECT COUNT(*) as total FROM payments ${whereClause}`,
      params
    );

    // Get payments with customer info
    const payments = await dbHelpers.all(`
      SELECT
        p.*,
        c.name as customer_name,
        c.category as customer_category
      FROM payments p
      JOIN customers c ON p.customer_id = c.id
      ${whereClause}
      ORDER BY p.created_at DESC
      LIMIT ? OFFSET ?
    `, [...params, limit, offset]);

    res.json({
      payments,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: countResult.total,
        pages: Math.ceil(countResult.total / limit)
      }
    });

  } catch (error) {
    console.error('Get payments error:', error);
    res.status(500).json({
      error: 'Terjadi kesalahan saat mengambil data pembayaran'
    });
  }
});

// Get payment by ID
router.get('/:id', verifyToken, async (req, res) => {
  try {
    const { id } = req.params;

    const payment = await dbHelpers.get(`
      SELECT
        p.*,
        c.name as customer_name,
        c.category as customer_category,
        c.address as customer_address
      FROM payments p
      JOIN customers c ON p.customer_id = c.id
      WHERE p.id = ?
    `, [id]);

    if (!payment) {
      return res.status(404).json({
        error: 'Data pembayaran tidak ditemukan'
      });
    }

    res.json({
      payment
    });

  } catch (error) {
    console.error('Get payment error:', error);
    res.status(500).json({
      error: 'Terjadi kesalahan saat mengambil data pembayaran'
    });
  }
});

// Process payment
router.post('/', verifyToken, async (req, res) => {
  try {
    const {
      customer_id,
      month,
      paid_amount,
      payment_method,
      notes
    } = req.body;

    // Validation
    if (!customer_id || !month || !paid_amount || !payment_method) {
      return res.status(400).json({
        error: 'Customer ID, bulan, jumlah bayar, dan metode pembayaran wajib diisi'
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

    // Get usage record
    const usageRecord = await dbHelpers.get(
      'SELECT * FROM usage_records WHERE customer_id = ? AND month = ?',
      [customer_id, month]
    );

    if (!usageRecord) {
      return res.status(404).json({
        error: 'Data tagihan tidak ditemukan'
      });
    }

    if (usageRecord.paid) {
      return res.status(400).json({
        error: 'Tagihan sudah dibayar'
      });
    }

    // Validate payment amount
    if (paid_amount < usageRecord.total_bill) {
      return res.status(400).json({
        error: 'Jumlah pembayaran kurang dari tagihan'
      });
    }

    const change = paid_amount - usageRecord.total_bill;

    // Generate receipt number
    const receiptNumber = `RCP${Date.now()}${Math.floor(Math.random() * 1000).toString().padStart(3, '0')}`;

    // Insert payment record
    const result = await dbHelpers.run(
      `INSERT INTO payments
       (receipt_number, customer_id, customer_name, month, amount, paid_amount, change_amount, payment_method, notes, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [receiptNumber, customer_id, customer.name, month, usageRecord.total_bill, paid_amount, change, payment_method, notes, req.user.id]
    );

    // Update usage record as paid
    await dbHelpers.run(
      `UPDATE usage_records SET paid = 1, paid_at = CURRENT_TIMESTAMP WHERE id = ?`,
      [usageRecord.id]
    );

    // Create audit log
    await createAuditLog(req.user.id, 'CREATE', 'payments', result.id, null, {
      receipt_number: receiptNumber,
      customer_id,
      customer_name: customer.name,
      month,
      amount: usageRecord.total_bill,
      paid_amount,
      change_amount: change,
      payment_method,
      notes
    });

    res.status(201).json({
      message: 'Pembayaran berhasil diproses',
      payment: {
        id: result.id,
        receipt_number: receiptNumber,
        customer_name: customer.name,
        month,
        amount: usageRecord.total_bill,
        paid_amount,
        change,
        payment_method,
        created_at: new Date().toISOString()
      }
    });

  } catch (error) {
    console.error('Process payment error:', error);
    res.status(500).json({
      error: 'Terjadi kesalahan saat memproses pembayaran'
    });
  }
});

// Get today's payments
router.get('/today/summary', verifyToken, async (req, res) => {
  try {
    const today = new Date().toISOString().split('T')[0];

    const summary = await dbHelpers.get(`
      SELECT
        COUNT(*) as total_transactions,
        SUM(amount) as total_amount,
        SUM(paid_amount) as total_paid,
        SUM(change_amount) as total_change
      FROM payments
      WHERE DATE(created_at) = ?
    `, [today]);

    const payments = await dbHelpers.all(`
      SELECT
        p.*,
        c.name as customer_name,
        c.category as customer_category
      FROM payments p
      JOIN customers c ON p.customer_id = c.id
      WHERE DATE(p.created_at) = ?
      ORDER BY p.created_at DESC
    `, [today]);

    res.json({
      date: today,
      summary: summary || {
        total_transactions: 0,
        total_amount: 0,
        total_paid: 0,
        total_change: 0
      },
      payments
    });

  } catch (error) {
    console.error('Today payments error:', error);
    res.status(500).json({
      error: 'Terjadi kesalahan saat mengambil data pembayaran hari ini'
    });
  }
});

// Get payment statistics
router.get('/stats/monthly', verifyToken, async (req, res) => {
  try {
    const { year = new Date().getFullYear() } = req.query;

    const stats = await dbHelpers.all(`
      SELECT
        strftime('%Y-%m', created_at) as month,
        COUNT(*) as total_transactions,
        SUM(amount) as total_billing,
        SUM(paid_amount) as total_collected,
        SUM(change_amount) as total_change,
        COUNT(CASE WHEN payment_method = 'tunai' THEN 1 END) as cash_payments,
        COUNT(CASE WHEN payment_method = 'qris' THEN 1 END) as qris_payments,
        COUNT(CASE WHEN payment_method = 'transfer' THEN 1 END) as transfer_payments,
        COUNT(CASE WHEN payment_method = 'ewallet' THEN 1 END) as ewallet_payments
      FROM payments
      WHERE strftime('%Y', created_at) = ?
      GROUP BY strftime('%Y-%m', created_at)
      ORDER BY month DESC
    `, [year]);

    res.json({
      year,
      stats
    });

  } catch (error) {
    console.error('Payment stats error:', error);
    res.status(500).json({
      error: 'Terjadi kesalahan saat mengambil statistik pembayaran'
    });
  }
});

// Get outstanding bills
router.get('/outstanding/all', verifyToken, async (req, res) => {
  try {
    const { category, days_overdue = 0 } = req.query;

    let whereClause = 'WHERE ur.paid = 0';
    let params = [];

    if (category) {
      whereClause += ' AND c.category = ?';
      params.push(category);
    }

    if (days_overdue > 0) {
      const overdueDate = new Date();
      overdueDate.setDate(overdueDate.getDate() - days_overdue);
      whereClause += ' AND ur.created_at <= ?';
      params.push(overdueDate.toISOString());
    }

    const outstanding = await dbHelpers.all(`
      SELECT
        ur.*,
        c.name as customer_name,
        c.category as customer_category,
        c.phone as customer_phone,
        c.address as customer_address,
        julianday('now') - julianday(ur.created_at) as days_overdue
      FROM usage_records ur
      JOIN customers c ON ur.customer_id = c.id
      ${whereClause}
      ORDER BY ur.total_bill DESC, days_overdue DESC
    `, params);

    const totalOutstanding = outstanding.reduce((sum, record) => sum + record.total_bill, 0);

    res.json({
      outstanding,
      summary: {
        total_bills: outstanding.length,
        total_amount: totalOutstanding
      }
    });

  } catch (error) {
    console.error('Outstanding bills error:', error);
    res.status(500).json({
      error: 'Terjadi kesalahan saat mengambil data tagihan tertunggak'
    });
  }
});

// Print receipt
router.get('/receipt/:id', verifyToken, async (req, res) => {
  try {
    const { id } = req.params;

    const payment = await dbHelpers.get(`
      SELECT
        p.*,
        c.name as customer_name,
        c.category as customer_category,
        c.address as customer_address,
        c.connection_number
      FROM payments p
      JOIN customers c ON p.customer_id = c.id
      WHERE p.id = ?
    `, [id]);

    if (!payment) {
      return res.status(404).json({
        error: 'Data pembayaran tidak ditemukan'
      });
    }

    // Get company settings
    const companyName = await dbHelpers.get(
      "SELECT setting_value FROM settings WHERE setting_key = 'company_name'"
    );

    res.json({
      receipt: {
        ...payment,
        company_name: companyName ? companyName.setting_value : 'KPSPAMS TIRTA JAYA MANDIRI SEJAHTERA'
      }
    });

  } catch (error) {
    console.error('Print receipt error:', error);
    res.status(500).json({
      error: 'Terjadi kesalahan saat mencetak struk'
    });
  }
});

module.exports = router;
