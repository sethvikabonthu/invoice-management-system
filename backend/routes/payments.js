const express = require('express');
const router = express.Router();
const db = require('../db/database');
const { authenticateToken } = require('../middleware/auth');
const { logAuditAction } = require('../middleware/logger');

// Apply auth middleware
router.use(authenticateToken);

// GET /api/payments (List payments)
router.get('/', (req, res) => {
  let list = db.get('payments');
  const { invoiceId } = req.query;

  if (invoiceId) {
    list = list.filter(p => p.invoiceId === invoiceId);
  }

  // Map invoice and customer details for reference
  const detailedPayments = list.map(p => {
    const inv = db.getById('invoices', p.invoiceId);
    let customerName = 'Unknown Customer';
    let invoiceNumber = 'Unknown Invoice';

    if (inv) {
      invoiceNumber = inv.invoiceNumber;
      const cust = db.getById('customers', inv.customerId);
      if (cust) {
        customerName = cust.name;
      }
    }

    return {
      ...p,
      invoiceNumber,
      customerName
    };
  });

  detailedPayments.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  res.json(detailedPayments);
});

// POST /api/payments (Record a payment)
router.post('/', (req, res) => {
  const { invoiceId, amount, paymentDate, paymentMethod, transactionId, notes } = req.body;

  if (!invoiceId || amount === undefined || !paymentMethod) {
    return res.status(400).json({ error: 'Invoice ID, payment amount, and payment method are required.' });
  }

  const payAmt = parseFloat(amount);
  if (isNaN(payAmt) || payAmt <= 0) {
    return res.status(400).json({ error: 'Payment amount must be greater than zero.' });
  }

  const invoice = db.getById('invoices', invoiceId);
  if (!invoice) {
    return res.status(404).json({ error: 'Invoice not found.' });
  }

  if (invoice.balanceDue <= 0) {
    return res.status(400).json({ error: 'Invoice is already fully paid.' });
  }

  // Validate amount does not exceed balance due (account for floating point accuracy)
  const remaining = parseFloat((invoice.balanceDue - payAmt).toFixed(2));
  if (remaining < 0) {
    return res.status(400).json({ error: `Payment amount of $${payAmt} exceeds the remaining balance due of $${invoice.balanceDue}.` });
  }

  db.runTransaction((data) => {
    // Record payment
    const payment = db.insert('payments', {
      invoiceId,
      amount: payAmt,
      paymentDate: paymentDate || new Date().toISOString().split('T')[0],
      paymentMethod,
      transactionId: transactionId || 'TRX-' + Date.now(),
      notes: notes || '',
      recordedBy: req.user.id
    });

    // Update invoice status and balance
    let status = invoice.status;
    if (remaining === 0) {
      status = 'Paid';
    } else {
      status = 'Partial';
    }

    db.update('invoices', invoice.id, {
      balanceDue: remaining,
      status
    });

    // Log action
    logAuditAction(req.user.id, 'Payment Added', `Added payment ${payment.id} ($${payAmt}) for invoice ${invoice.invoiceNumber}`);

    // Create Notification
    db.insert('notifications', {
      type: 'Payment Received',
      message: `Payment of $${payAmt} received for invoice ${invoice.invoiceNumber}. Remaining balance: $${remaining}.`,
      targetId: invoice.id,
      isRead: false
    });

    res.status(201).json({
      message: 'Payment recorded successfully.',
      payment,
      balanceDue: remaining,
      invoiceStatus: status
    });
  });
});

// DELETE /api/payments/:id (Revoke/delete payment)
router.delete('/:id', (req, res) => {
  const payment = db.getById('payments', req.params.id);
  if (!payment) {
    return res.status(404).json({ error: 'Payment record not found.' });
  }

  const invoice = db.getById('invoices', payment.invoiceId);
  if (!invoice) {
    return res.status(404).json({ error: 'Associated invoice not found.' });
  }

  db.runTransaction((data) => {
    // Calculate new balance due on invoice
    const newBalance = parseFloat((invoice.balanceDue + payment.amount).toFixed(2));
    
    // Determine new status
    let status = 'Sent';
    if (newBalance === invoice.grandTotal) {
      // No payments made
      status = 'Sent';
    } else {
      status = 'Partial';
    }

    // Update invoice
    db.update('invoices', invoice.id, {
      balanceDue: newBalance,
      status
    });

    // Delete payment record
    db.delete('payments', req.params.id);

    logAuditAction(req.user.id, 'Payment Deleted', `Deleted payment record ${req.params.id} for invoice ${invoice.invoiceNumber}`);

    res.json({
      message: 'Payment record removed and invoice balance updated.',
      balanceDue: newBalance,
      invoiceStatus: status
    });
  });
});

module.exports = router;
