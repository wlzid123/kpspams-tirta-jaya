const express = require('express');
const router = express.Router();
const { dbHelpers } = require('../database/config');
const { verifyToken, requireRole } = require('../middleware/auth');
const axios = require('axios');

// Get notification settings
router.get('/settings', verifyToken, requireRole(['admin']), async (req, res) => {
  try {
    const settings = await dbHelpers.all(
      "SELECT setting_key, setting_value, description FROM settings WHERE setting_key LIKE '%whatsapp%' OR setting_key LIKE '%sms%' OR setting_key LIKE '%notification%'"
    );

    res.json({
      settings: settings.reduce((acc, setting) => {
        acc[setting.setting_key] = {
          value: setting.setting_value,
          description: setting.description
        };
        return acc;
      }, {})
    });

  } catch (error) {
    console.error('Get notification settings error:', error);
    res.status(500).json({
      error: 'Terjadi kesalahan saat mengambil pengaturan notifikasi'
    });
  }
});

// Update notification settings
router.put('/settings', verifyToken, requireRole(['admin']), async (req, res) => {
  try {
    const { whatsapp_api_key, sms_gateway_url, notification_templates } = req.body;

    const updates = [];

    if (whatsapp_api_key !== undefined) {
      updates.push(['whatsapp_api_key', whatsapp_api_key]);
    }

    if (sms_gateway_url !== undefined) {
      updates.push(['sms_gateway_url', sms_gateway_url]);
    }

    if (notification_templates) {
      updates.push(['notification_templates', JSON.stringify(notification_templates)]);
    }

    for (const [key, value] of updates) {
      await dbHelpers.run(
        'UPDATE settings SET setting_value = ?, updated_at = CURRENT_TIMESTAMP WHERE setting_key = ?',
        [value, key]
      );
    }

    res.json({
      message: 'Pengaturan notifikasi berhasil diupdate'
    });

  } catch (error) {
    console.error('Update notification settings error:', error);
    res.status(500).json({
      error: 'Terjadi kesalahan saat mengupdate pengaturan notifikasi'
    });
  }
});

// Send WhatsApp message
router.post('/whatsapp', verifyToken, async (req, res) => {
  try {
    const { phone, message, customer_id } = req.body;

    if (!phone || !message) {
      return res.status(400).json({
        error: 'Nomor telepon dan pesan wajib diisi'
      });
    }

    // Get WhatsApp API settings
    const whatsappSettings = await dbHelpers.get(
      "SELECT setting_value FROM settings WHERE setting_key = 'whatsapp_api_key'"
    );

    if (!whatsappSettings || !whatsappSettings.setting_value) {
      return res.status(400).json({
        error: 'WhatsApp API key belum dikonfigurasi'
      });
    }

    // Format phone number (remove + and spaces)
    const formattedPhone = phone.replace(/[\+\s]/g, '');

    // Send WhatsApp message via API
    const response = await axios.post('https://api.whatsapp.com/send', {
      api_key: whatsappSettings.setting_value,
      phone: formattedPhone,
      message: message
    }, {
      headers: {
        'Content-Type': 'application/json'
      }
    });

    // Log notification
    await dbHelpers.run(
      'INSERT INTO notifications (type, recipient, message, status, sent_at) VALUES (?, ?, ?, ?, ?)',
      ['whatsapp', phone, message, 'sent', new Date().toISOString()]
    );

    res.json({
      message: 'Pesan WhatsApp berhasil dikirim',
      response: response.data
    });

  } catch (error) {
    console.error('Send WhatsApp error:', error);

    // Log failed notification
    await dbHelpers.run(
      'INSERT INTO notifications (type, recipient, message, status, error_message, sent_at) VALUES (?, ?, ?, ?, ?, ?)',
      ['whatsapp', req.body.phone, req.body.message, 'failed', error.message, new Date().toISOString()]
    );

    res.status(500).json({
      error: 'Gagal mengirim pesan WhatsApp',
      details: error.message
    });
  }
});

// Send SMS
router.post('/sms', verifyToken, async (req, res) => {
  try {
    const { phone, message, customer_id } = req.body;

    if (!phone || !message) {
      return res.status(400).json({
        error: 'Nomor telepon dan pesan wajib diisi'
      });
    }

    // Get SMS gateway settings
    const smsSettings = await dbHelpers.get(
      "SELECT setting_value FROM settings WHERE setting_key = 'sms_gateway_url'"
    );

    if (!smsSettings || !smsSettings.setting_value) {
      return res.status(400).json({
        error: 'SMS Gateway URL belum dikonfigurasi'
      });
    }

    // Send SMS via gateway
    const response = await axios.post(smsSettings.setting_value, {
      phone: phone,
      message: message
    }, {
      headers: {
        'Content-Type': 'application/json'
      }
    });

    // Log notification
    await dbHelpers.run(
      'INSERT INTO notifications (type, recipient, message, status, sent_at) VALUES (?, ?, ?, ?, ?)',
      ['sms', phone, message, 'sent', new Date().toISOString()]
    );

    res.json({
      message: 'SMS berhasil dikirim',
      response: response.data
    });

  } catch (error) {
    console.error('Send SMS error:', error);

    // Log failed notification
    await dbHelpers.run(
      'INSERT INTO notifications (type, recipient, message, status, error_message, sent_at) VALUES (?, ?, ?, ?, ?, ?)',
      ['sms', req.body.phone, req.body.message, 'failed', error.message, new Date().toISOString()]
    );

    res.status(500).json({
      error: 'Gagal mengirim SMS',
      details: error.message
    });
  }
});

// Send bulk notifications
router.post('/bulk', verifyToken, async (req, res) => {
  try {
    const { type, customer_ids, message, filter } = req.body;

    if (!type || !message) {
      return res.status(400).json({
        error: 'Tipe notifikasi dan pesan wajib diisi'
      });
    }

    let customers = [];

    if (customer_ids && customer_ids.length > 0) {
      // Get specific customers
      const placeholders = customer_ids.map(() => '?').join(',');
      customers = await dbHelpers.all(
        `SELECT id, name, phone FROM customers WHERE id IN (${placeholders})`,
        customer_ids
      );
    } else if (filter) {
      // Get customers by filter
      let whereClause = '';
      let params = [];

      if (filter.category) {
        whereClause += 'category = ?';
        params.push(filter.category);
      }

      if (filter.has_outstanding_bills) {
        whereClause += (whereClause ? ' AND ' : '') + 'id IN (SELECT DISTINCT customer_id FROM usage_records WHERE paid = 0)';
      }

      customers = await dbHelpers.all(
        `SELECT id, name, phone FROM customers WHERE ${whereClause}`,
        params
      );
    }

    if (customers.length === 0) {
      return res.status(400).json({
        error: 'Tidak ada pelanggan yang memenuhi kriteria'
      });
    }

    const results = [];
    const failed = [];

    for (const customer of customers) {
      try {
        if (type === 'whatsapp' && customer.phone) {
          const response = await axios.post('https://api.whatsapp.com/send', {
            api_key: await getSetting('whatsapp_api_key'),
            phone: customer.phone.replace(/[\+\s]/g, ''),
            message: message
          });

          results.push({
            customer_id: customer.id,
            customer_name: customer.name,
            status: 'sent'
          });
        } else if (type === 'sms' && customer.phone) {
          const response = await axios.post(await getSetting('sms_gateway_url'), {
            phone: customer.phone,
            message: message
          });

          results.push({
            customer_id: customer.id,
            customer_name: customer.name,
            status: 'sent'
          });
        }
      } catch (error) {
        failed.push({
          customer_id: customer.id,
          customer_name: customer.name,
          error: error.message
        });
      }
    }

    // Log bulk notification
    await dbHelpers.run(
      'INSERT INTO notifications (type, recipient_count, message, status, sent_at) VALUES (?, ?, ?, ?, ?)',
      [type, customers.length, message, 'completed', new Date().toISOString()]
    );

    res.json({
      message: `Notifikasi bulk berhasil dikirim ke ${results.length} pelanggan`,
      total_sent: results.length,
      total_failed: failed.length,
      results,
      failed
    });

  } catch (error) {
    console.error('Bulk notification error:', error);
    res.status(500).json({
      error: 'Terjadi kesalahan saat mengirim notifikasi bulk'
    });
  }
});

// Get notification history
router.get('/history', verifyToken, async (req, res) => {
  try {
    const { type, status, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    let whereClause = '';
    let params = [];

    if (type) {
      whereClause += 'type = ?';
      params.push(type);
    }

    if (status) {
      if (whereClause) whereClause += ' AND ';
      whereClause += 'status = ?';
      params.push(status);
    }

    // Get total count
    const countResult = await dbHelpers.get(
      `SELECT COUNT(*) as total FROM notifications ${whereClause ? 'WHERE ' + whereClause : ''}`,
      params
    );

    // Get notifications
    const notifications = await dbHelpers.all(`
      SELECT * FROM notifications
      ${whereClause ? 'WHERE ' + whereClause : ''}
      ORDER BY sent_at DESC
      LIMIT ? OFFSET ?
    `, [...params, limit, offset]);

    res.json({
      notifications,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: countResult.total,
        pages: Math.ceil(countResult.total / limit)
      }
    });

  } catch (error) {
    console.error('Notification history error:', error);
    res.status(500).json({
      error: 'Terjadi kesalahan saat mengambil riwayat notifikasi'
    });
  }
});

// Helper function to get setting value
async function getSetting(key) {
  const setting = await dbHelpers.get(
    "SELECT setting_value FROM settings WHERE setting_key = ?",
    [key]
  );
  return setting ? setting.setting_value : null;
}

// Send payment reminder
router.post('/reminder/payment', verifyToken, async (req, res) => {
  try {
    const { customer_id, bill_id } = req.body;

    if (!customer_id || !bill_id) {
      return res.status(400).json({
        error: 'Customer ID dan Bill ID wajib diisi'
      });
    }

    // Get customer and bill details
    const customer = await dbHelpers.get(
      'SELECT * FROM customers WHERE id = ?',
      [customer_id]
    );

    const bill = await dbHelpers.get(
      'SELECT * FROM usage_records WHERE id = ? AND customer_id = ?',
      [bill_id, customer_id]
    );

    if (!customer || !bill) {
      return res.status(404).json({
        error: 'Pelanggan atau tagihan tidak ditemukan'
      });
    }

    const message = `Yth. ${customer.name},

Tagihan air Anda untuk bulan ${bill.month} sebesar Rp ${bill.total_bill.toLocaleString('id-ID')} belum dibayar.

Silakan lakukan pembayaran di kantor KPSPAMS TIRTA JAYA MANDIRI SEJAHTERA.

Terima kasih.`;

    // Send WhatsApp if phone available
    if (customer.phone) {
      try {
        await axios.post('https://api.whatsapp.com/send', {
          api_key: await getSetting('whatsapp_api_key'),
          phone: customer.phone.replace(/[\+\s]/g, ''),
          message: message
        });

        await dbHelpers.run(
          'INSERT INTO notifications (type, recipient, message, status, sent_at) VALUES (?, ?, ?, ?, ?)',
          ['whatsapp', customer.phone, message, 'sent', new Date().toISOString()]
        );
      } catch (error) {
        console.error('WhatsApp reminder failed:', error);
      }
    }

    res.json({
      message: 'Pengingat pembayaran berhasil dikirim'
    });

  } catch (error) {
    console.error('Payment reminder error:', error);
    res.status(500).json({
      error: 'Terjadi kesalahan saat mengirim pengingat pembayaran'
    });
  }
});

module.exports = router;
