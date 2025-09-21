const express = require('express');
const router = express.Router();
const { dbHelpers } = require('../database/config');
const { verifyToken } = require('../middleware/auth');

// Get dashboard summary
router.get('/dashboard', verifyToken, async (req, res) => {
  try {
    const currentMonth = new Date().toISOString().slice(0, 7); // YYYY-MM format

    // Total customers
    const totalCustomers = await dbHelpers.get(
      'SELECT COUNT(*) as count FROM customers'
    );

    // Monthly income
    const monthlyIncome = await dbHelpers.get(`
      SELECT
        SUM(ur.total_bill) as total,
        COUNT(*) as count
      FROM usage_records ur
      WHERE ur.month = ? AND ur.paid = 1
    `, [currentMonth]);

    // Outstanding bills
    const outstandingBills = await dbHelpers.get(`
      SELECT
        COUNT(*) as count,
        SUM(total_bill) as total
      FROM usage_records
      WHERE paid = 0
    `);

    // Today's usage
    const todayUsage = await dbHelpers.get(`
      SELECT
        SUM(usage_amount) as total_usage,
        COUNT(*) as total_records
      FROM usage_records
      WHERE DATE(created_at) = DATE('now')
    `);

    // Recent payments
    const recentPayments = await dbHelpers.all(`
      SELECT
        p.*,
        c.name as customer_name,
        c.category as customer_category
      FROM payments p
      JOIN customers c ON p.customer_id = c.id
      ORDER BY p.created_at DESC
      LIMIT 5
    `);

    res.json({
      summary: {
        total_customers: totalCustomers.count,
        monthly_income: monthlyIncome.total || 0,
        monthly_transactions: monthlyIncome.count || 0,
        outstanding_bills: outstandingBills.count || 0,
        outstanding_amount: outstandingBills.total || 0,
        today_usage: todayUsage.total_usage || 0,
        today_records: todayUsage.total_records || 0
      },
      recent_payments: recentPayments
    });

  } catch (error) {
    console.error('Dashboard error:', error);
    res.status(500).json({
      error: 'Terjadi kesalahan saat mengambil data dashboard'
    });
  }
});

// Get monthly report
router.get('/monthly', verifyToken, async (req, res) => {
  try {
    const { year = new Date().getFullYear(), month } = req.query;

    let dateFilter = `strftime('%Y', ur.created_at) = '${year}'`;
    if (month) {
      dateFilter += ` AND strftime('%m', ur.created_at) = '${month.toString().padStart(2, '0')}'`;
    }

    const report = await dbHelpers.all(`
      SELECT
        c.category,
        COUNT(DISTINCT c.id) as total_customers,
        COUNT(ur.id) as total_records,
        SUM(ur.usage_amount) as total_usage,
        SUM(ur.total_bill) as total_billing,
        SUM(CASE WHEN ur.paid = 1 THEN ur.total_bill ELSE 0 END) as total_paid,
        SUM(CASE WHEN ur.paid = 0 THEN ur.total_bill ELSE 0 END) as total_unpaid,
        AVG(ur.usage_amount) as avg_usage,
        AVG(ur.total_bill) as avg_bill
      FROM customers c
      LEFT JOIN usage_records ur ON c.id = ur.customer_id
      AND ${dateFilter}
      GROUP BY c.category
      ORDER BY c.category
    `);

    const summary = await dbHelpers.get(`
      SELECT
        COUNT(DISTINCT c.id) as total_customers,
        COUNT(ur.id) as total_records,
        SUM(ur.usage_amount) as total_usage,
        SUM(ur.total_bill) as total_billing,
        SUM(CASE WHEN ur.paid = 1 THEN ur.total_bill ELSE 0 END) as total_paid,
        SUM(CASE WHEN ur.paid = 0 THEN ur.total_bill ELSE 0 END) as total_unpaid
      FROM customers c
      LEFT JOIN usage_records ur ON c.id = ur.customer_id
      AND ${dateFilter}
    `);

    res.json({
      period: { year, month: month || 'all' },
      summary,
      by_category: report
    });

  } catch (error) {
    console.error('Monthly report error:', error);
    res.status(500).json({
      error: 'Terjadi kesalahan saat membuat laporan bulanan'
    });
  }
});

// Get customer usage report
router.get('/customer-usage', verifyToken, async (req, res) => {
  try {
    const { customer_id, year = new Date().getFullYear() } = req.query;

    let whereClause = `strftime('%Y', ur.created_at) = '${year}'`;
    let params = [];

    if (customer_id) {
      whereClause += ' AND ur.customer_id = ?';
      params.push(customer_id);
    }

    const report = await dbHelpers.all(`
      SELECT
        ur.*,
        c.name as customer_name,
        c.category as customer_category,
        c.address as customer_address
      FROM usage_records ur
      JOIN customers c ON ur.customer_id = c.id
      WHERE ${whereClause}
      ORDER BY ur.month DESC
    `, params);

    res.json({
      year,
      customer_id,
      records: report
    });

  } catch (error) {
    console.error('Customer usage report error:', error);
    res.status(500).json({
      error: 'Terjadi kesalahan saat membuat laporan pemakaian pelanggan'
    });
  }
});

// Get payment method analysis
router.get('/payment-methods', verifyToken, async (req, res) => {
  try {
    const { year = new Date().getFullYear(), month } = req.query;

    let dateFilter = `strftime('%Y', created_at) = '${year}'`;
    if (month) {
      dateFilter += ` AND strftime('%m', created_at) = '${month.toString().padStart(2, '0')}'`;
    }

    const report = await dbHelpers.all(`
      SELECT
        payment_method,
        COUNT(*) as total_transactions,
        SUM(amount) as total_amount,
        SUM(paid_amount) as total_paid,
        SUM(change_amount) as total_change,
        AVG(amount) as avg_transaction
      FROM payments
      WHERE ${dateFilter}
      GROUP BY payment_method
      ORDER BY total_amount DESC
    `);

    const summary = await dbHelpers.get(`
      SELECT
        COUNT(*) as total_transactions,
        SUM(amount) as total_amount,
        SUM(paid_amount) as total_paid,
        SUM(change_amount) as total_change
      FROM payments
      WHERE ${dateFilter}
    `);

    res.json({
      period: { year, month: month || 'all' },
      summary,
      by_method: report
    });

  } catch (error) {
    console.error('Payment methods report error:', error);
    res.status(500).json({
      error: 'Terjadi kesalahan saat membuat laporan metode pembayaran'
    });
  }
});

// Get outstanding bills report
router.get('/outstanding', verifyToken, async (req, res) => {
  try {
    const { category, min_amount, max_amount, days_overdue } = req.query;

    let whereClause = 'ur.paid = 0';
    let params = [];

    if (category) {
      whereClause += ' AND c.category = ?';
      params.push(category);
    }

    if (min_amount) {
      whereClause += ' AND ur.total_bill >= ?';
      params.push(min_amount);
    }

    if (max_amount) {
      whereClause += ' AND ur.total_bill <= ?';
      params.push(max_amount);
    }

    if (days_overdue) {
      const overdueDate = new Date();
      overdueDate.setDate(overdueDate.getDate() - parseInt(days_overdue));
      whereClause += ' AND ur.created_at <= ?';
      params.push(overdueDate.toISOString());
    }

    const report = await dbHelpers.all(`
      SELECT
        ur.*,
        c.name as customer_name,
        c.category as customer_category,
        c.phone as customer_phone,
        c.address as customer_address,
        julianday('now') - julianday(ur.created_at) as days_overdue
      FROM usage_records ur
      JOIN customers c ON ur.customer_id = c.id
      WHERE ${whereClause}
      ORDER BY ur.total_bill DESC, days_overdue DESC
    `, params);

    const summary = await dbHelpers.get(`
      SELECT
        COUNT(*) as total_bills,
        SUM(total_bill) as total_amount,
        AVG(total_bill) as avg_amount,
        MAX(total_bill) as max_amount,
        MIN(total_bill) as min_amount
      FROM usage_records ur
      JOIN customers c ON ur.customer_id = c.id
      WHERE ${whereClause}
    `, params);

    res.json({
      filters: { category, min_amount, max_amount, days_overdue },
      summary,
      bills: report
    });

  } catch (error) {
    console.error('Outstanding report error:', error);
    res.status(500).json({
      error: 'Terjadi kesalahan saat membuat laporan tagihan tertunggak'
    });
  }
});

// Get tariff analysis
router.get('/tariff-analysis', verifyToken, async (req, res) => {
  try {
    const { year = new Date().getFullYear() } = req.query;

    const analysis = await dbHelpers.all(`
      SELECT
        c.category,
        COUNT(DISTINCT c.id) as total_customers,
        COUNT(ur.id) as total_records,
        SUM(ur.usage_amount) as total_usage,
        SUM(ur.total_bill) as total_revenue,
        AVG(ur.usage_amount) as avg_usage,
        AVG(ur.total_bill) as avg_revenue,
        MIN(ur.total_bill) as min_bill,
        MAX(ur.total_bill) as max_bill
      FROM customers c
      LEFT JOIN usage_records ur ON c.id = ur.customer_id
      AND strftime('%Y', ur.created_at) = ?
      GROUP BY c.category
      ORDER BY total_revenue DESC
    `, [year]);

    const tariffRates = await dbHelpers.all(
      "SELECT setting_key, setting_value, description FROM settings WHERE setting_key LIKE 'tariff_%'"
    );

    res.json({
      year,
      analysis,
      tariff_rates: tariffRates
    });

  } catch (error) {
    console.error('Tariff analysis error:', error);
    res.status(500).json({
      error: 'Terjadi kesalahan saat membuat analisis tarif'
    });
  }
});

// Get audit log
router.get('/audit', verifyToken, async (req, res) => {
  try {
    const { user_id, action, table_name, date_from, date_to, page = 1, limit = 50 } = req.query;
    const offset = (page - 1) * limit;

    let whereClause = '';
    let params = [];

    if (user_id || action || table_name || date_from || date_to) {
      whereClause = 'WHERE ';

      if (user_id) {
        whereClause += 'user_id = ?';
        params.push(user_id);
      }

      if (action) {
        if (user_id) whereClause += ' AND ';
        whereClause += 'action = ?';
        params.push(action);
      }

      if (table_name) {
        if (user_id || action) whereClause += ' AND ';
        whereClause += 'table_name = ?';
        params.push(table_name);
      }

      if (date_from) {
        if (user_id || action || table_name) whereClause += ' AND ';
        whereClause += 'created_at >= ?';
        params.push(date_from);
      }

      if (date_to) {
        if (user_id || action || table_name || date_from) whereClause += ' AND ';
        whereClause += 'created_at <= ?';
        params.push(date_to + ' 23:59:59');
      }
    }

    // Get total count
    const countResult = await dbHelpers.get(
      `SELECT COUNT(*) as total FROM audit_logs ${whereClause}`,
      params
    );

    // Get audit logs with user info
    const logs = await dbHelpers.all(`
      SELECT
        al.*,
        u.username as user_name,
        u.name as user_full_name
      FROM audit_logs al
      LEFT JOIN users u ON al.user_id = u.id
      ${whereClause}
      ORDER BY al.created_at DESC
      LIMIT ? OFFSET ?
    `, [...params, limit, offset]);

    res.json({
      logs,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: countResult.total,
        pages: Math.ceil(countResult.total / limit)
      }
    });

  } catch (error) {
    console.error('Audit log error:', error);
    res.status(500).json({
      error: 'Terjadi kesalahan saat mengambil log audit'
    });
  }
});

// Export report to JSON
router.get('/export/:type', verifyToken, async (req, res) => {
  try {
    const { type } = req.params;
    const { year = new Date().getFullYear(), month, category } = req.query;

    let data = [];
    let filename = '';

    switch (type) {
      case 'customers':
        data = await dbHelpers.all('SELECT * FROM customers ORDER BY created_at DESC');
        filename = `customers-${year}-${month || 'all'}.json`;
        break;

      case 'usage':
        let usageWhere = `strftime('%Y', created_at) = '${year}'`;
        let usageParams = [];
        if (month) {
          usageWhere += ` AND strftime('%m', created_at) = '${month.toString().padStart(2, '0')}'`;
        }
        if (category) {
          usageWhere += ' AND customer_id IN (SELECT id FROM customers WHERE category = ?)';
          usageParams.push(category);
        }
        data = await dbHelpers.all(`
          SELECT ur.*, c.name as customer_name, c.category as customer_category
          FROM usage_records ur
          JOIN customers c ON ur.customer_id = c.id
          WHERE ${usageWhere}
          ORDER BY ur.created_at DESC
        `, usageParams);
        filename = `usage-${year}-${month || 'all'}.json`;
        break;

      case 'payments':
        let paymentWhere = `strftime('%Y', created_at) = '${year}'`;
        let paymentParams = [];
        if (month) {
          paymentWhere += ` AND strftime('%m', created_at) = '${month.toString().padStart(2, '0')}'`;
        }
        data = await dbHelpers.all(`
          SELECT p.*, c.name as customer_name, c.category as customer_category
          FROM payments p
          JOIN customers c ON p.customer_id = c.id
          WHERE ${paymentWhere}
          ORDER BY p.created_at DESC
        `, paymentParams);
        filename = `payments-${year}-${month || 'all'}.json`;
        break;

      case 'outstanding':
        let outstandingWhere = 'paid = 0';
        let outstandingParams = [];
        if (category) {
          outstandingWhere += ' AND customer_id IN (SELECT id FROM customers WHERE category = ?)';
          outstandingParams.push(category);
        }
        data = await dbHelpers.all(`
          SELECT ur.*, c.name as customer_name, c.category as customer_category, c.phone, c.address
          FROM usage_records ur
          JOIN customers c ON ur.customer_id = c.id
          WHERE ${outstandingWhere}
          ORDER BY ur.total_bill DESC
        `, outstandingParams);
        filename = `outstanding-bills-${new Date().toISOString().split('T')[0]}.json`;
        break;

      default:
        return res.status(400).json({
          error: 'Tipe laporan tidak valid'
        });
    }

    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.json({
      export_type: type,
      period: { year, month: month || 'all' },
      total_records: data.length,
      data
    });

  } catch (error) {
    console.error('Export report error:', error);
    res.status(500).json({
      error: 'Terjadi kesalahan saat export laporan'
    });
  }
});

module.exports = router;
