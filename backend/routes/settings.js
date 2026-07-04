const express = require('express');
const router = express.Router();
const db = require('../db/database');
const { authenticateToken } = require('../middleware/auth');
const { logAuditAction } = require('../middleware/logger');

// Apply auth middleware
router.use(authenticateToken);

// GET /api/settings
router.get('/', (req, res) => {
  res.json(db.getSettings());
});

// PUT /api/settings (Update settings)
router.put('/', (req, res) => {
  const {
    companyName,
    logo,
    address,
    phone,
    email,
    gstVatNumber,
    invoicePrefix,
    currency,
    timeZone,
    taxPercentage
  } = req.body;

  if (!companyName || !email) {
    return res.status(400).json({ error: 'Company name and email are required fields.' });
  }

  // Validate email
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({ error: 'Invalid contact email format.' });
  }

  const updates = {
    companyName,
    logo: logo !== undefined ? logo : db.getSettings().logo || '',
    address: address || '',
    phone: phone || '',
    email: email.toLowerCase(),
    gstVatNumber: gstVatNumber || '',
    invoicePrefix: invoicePrefix || 'INV',
    currency: currency || 'USD',
    timeZone: timeZone || 'UTC',
    taxPercentage: taxPercentage !== undefined ? Math.max(0, parseFloat(taxPercentage)) : 0
  };

  const updatedSettings = db.updateSettings(updates);

  logAuditAction(req.user.id, 'Settings Updated', 'Updated company profile and settings configuration');

  res.json(updatedSettings);
});

module.exports = router;
