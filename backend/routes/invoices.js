const express = require('express');
const router = express.Router();
const db = require('../db/database');
const { authenticateToken } = require('../middleware/auth');
const { logAuditAction } = require('../middleware/logger');

// Apply auth middleware to all invoice routes
router.use(authenticateToken);

// Helper: Calculate invoice totals from items list
function calculateTotals(items, discountRate = 0) {
  let subtotal = 0;
  let totalTax = 0;

  const processedItems = items.map(item => {
    const qty = parseFloat(item.quantity) || 0;
    const price = parseFloat(item.unitPrice) || 0;
    const taxRate = parseFloat(item.taxRate) || 0;

    const lineSubtotal = qty * price;
    const lineTax = lineSubtotal * (taxRate / 100);
    const lineTotal = lineSubtotal + lineTax;

    subtotal += lineSubtotal;
    totalTax += lineTax;

    return {
      productId: item.productId,
      productName: item.productName || 'Product',
      quantity: qty,
      unitPrice: price,
      taxRate: taxRate,
      total: lineTotal
    };
  });

  const discountAmount = subtotal * (parseFloat(discountRate) / 100);
  const grandTotal = Math.max(0, subtotal - discountAmount + totalTax);

  return {
    processedItems,
    subtotal: parseFloat(subtotal.toFixed(2)),
    discountAmount: parseFloat(discountAmount.toFixed(2)),
    taxAmount: parseFloat(totalTax.toFixed(2)),
    grandTotal: parseFloat(grandTotal.toFixed(2))
  };
}

// Helper: Auto-generate invoice number
function generateInvoiceNumber(prefix = 'INV') {
  const year = new Date().getFullYear();
  const invoices = db.get('invoices');
  
  let nextNum = 1;
  const regex = new RegExp(`^${prefix}-${year}-(\\d{4})$`);

  invoices.forEach(inv => {
    const match = inv.invoiceNumber.match(regex);
    if (match) {
      const num = parseInt(match[1], 10);
      if (num >= nextNum) {
        nextNum = num + 1;
      }
    }
  });

  const paddedNum = String(nextNum).padStart(4, '0');
  return `${prefix}-${year}-${paddedNum}`;
}

// GET /api/invoices (List with filters)
router.get('/', (req, res) => {
  let list = db.get('invoices');
  const { customerId, status, search, startDate, endDate } = req.query;

  // Resolve Customer Name for UI listing
  list = list.map(inv => {
    const cust = db.getById('customers', inv.customerId);
    return {
      ...inv,
      customerName: cust ? cust.name : 'Unknown Customer'
    };
  });

  if (customerId) {
    list = list.filter(inv => inv.customerId === customerId);
  }

  if (status) {
    list = list.filter(inv => inv.status.toLowerCase() === status.toLowerCase());
  }

  if (startDate) {
    list = list.filter(inv => inv.invoiceDate >= startDate);
  }

  if (endDate) {
    list = list.filter(inv => inv.invoiceDate <= endDate);
  }

  if (search) {
    const q = search.toLowerCase();
    list = list.filter(inv => 
      inv.invoiceNumber.toLowerCase().includes(q) ||
      inv.customerName.toLowerCase().includes(q)
    );
  }

  // Sort by invoiceDate desc, then invoiceNumber desc
  list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  res.json(list);
});

// GET /api/invoices/:id (Detail with line items and payments)
router.get('/:id', (req, res) => {
  const invoice = db.getById('invoices', req.params.id);
  if (!invoice) {
    return res.status(404).json({ error: 'Invoice not found.' });
  }

  const customer = db.getById('customers', invoice.customerId);
  const items = db.get('invoiceItems').filter(item => item.invoiceId === invoice.id);
  const payments = db.get('payments').filter(p => p.invoiceId === invoice.id);

  res.json({
    ...invoice,
    customerDetails: customer || null,
    items,
    payments
  });
});

// POST /api/invoices (Create Invoice)
router.post('/', (req, res) => {
  const {
    customerId,
    invoiceDate,
    dueDate,
    currency,
    discountRate,
    notes,
    terms,
    status, // 'Draft' or 'Sent'
    items
  } = req.body;

  if (!customerId || !items || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Customer ID and at least one line item are required.' });
  }

  const customer = db.getById('customers', customerId);
  if (!customer) {
    return res.status(404).json({ error: 'Selected customer does not exist.' });
  }

  // Calculate Subtotal, Taxes, Discounts
  const { processedItems, subtotal, discountAmount, taxAmount, grandTotal } = calculateTotals(items, discountRate || 0);

  const settings = db.getSettings();
  const invoiceNumber = generateInvoiceNumber(settings.invoicePrefix || 'INV');

  // Prevent duplicate invoice number creation
  const duplicate = db.get('invoices').some(inv => inv.invoiceNumber === invoiceNumber);
  if (duplicate) {
    return res.status(409).json({ error: 'Invoice number collision occurred. Please try again.' });
  }

  const invoiceData = {
    invoiceNumber,
    customerId,
    invoiceDate: invoiceDate || new Date().toISOString().split('T')[0],
    dueDate: dueDate || new Date().toISOString().split('T')[0],
    currency: currency || settings.currency || 'USD',
    status: status || 'Draft',
    discountRate: parseFloat(discountRate) || 0,
    discountAmount,
    taxAmount,
    subtotal,
    grandTotal,
    balanceDue: grandTotal,
    notes: notes || '',
    terms: terms || ''
  };

  // Run database transaction to insert invoice and its line items
  db.runTransaction((data) => {
    // Insert invoice
    const newInvoice = db.insert('invoices', invoiceData);
    
    // Insert items
    processedItems.forEach(item => {
      db.insert('invoiceItems', {
        invoiceId: newInvoice.id,
        ...item
      });
    });

    logAuditAction(req.user.id, 'Invoice Created', `Created invoice ${newInvoice.invoiceNumber} ($${newInvoice.grandTotal})`);

    // Create Notification if Sent
    if (newInvoice.status === 'Sent') {
      db.insert('notifications', {
        type: 'Invoice Sent',
        message: `Invoice ${newInvoice.invoiceNumber} has been sent to ${customer.name}.`,
        targetId: newInvoice.id,
        isRead: false
      });
    }

    // Assign temporary holder to return
    res.status(201).json({
      ...newInvoice,
      items: db.get('invoiceItems').filter(it => it.invoiceId === newInvoice.id)
    });
  });
});

// PUT /api/invoices/:id (Update Invoice)
router.put('/:id', (req, res) => {
  const invoice = db.getById('invoices', req.params.id);
  if (!invoice) {
    return res.status(404).json({ error: 'Invoice not found.' });
  }

  if (invoice.status === 'Paid') {
    return res.status(400).json({ error: 'Cannot modify a fully Paid invoice.' });
  }

  const {
    customerId,
    invoiceDate,
    dueDate,
    currency,
    discountRate,
    notes,
    terms,
    status,
    items
  } = req.body;

  db.runTransaction((data) => {
    let subtotal = invoice.subtotal;
    let discountAmount = invoice.discountAmount;
    let taxAmount = invoice.taxAmount;
    let grandTotal = invoice.grandTotal;

    if (items && Array.isArray(items) && items.length > 0) {
      // Re-calculate totals
      const calcs = calculateTotals(items, discountRate !== undefined ? discountRate : invoice.discountRate);
      subtotal = calcs.subtotal;
      discountAmount = calcs.discountAmount;
      taxAmount = calcs.taxAmount;
      grandTotal = calcs.grandTotal;

      // Delete old items and insert new ones
      const oldItems = data.invoiceItems.filter(it => it.invoiceId === invoice.id);
      oldItems.forEach(ot => {
        const idx = data.invoiceItems.findIndex(it => it.id === ot.id);
        if (idx !== -1) data.invoiceItems.splice(idx, 1);
      });

      calcs.processedItems.forEach(item => {
        db.insert('invoiceItems', {
          invoiceId: invoice.id,
          ...item
        });
      });
    } else if (discountRate !== undefined) {
      // Re-calculate global discount with existing items
      const existingItems = db.get('invoiceItems').filter(it => it.invoiceId === invoice.id);
      const calcs = calculateTotals(existingItems, discountRate);
      subtotal = calcs.subtotal;
      discountAmount = calcs.discountAmount;
      taxAmount = calcs.taxAmount;
      grandTotal = calcs.grandTotal;
    }

    // Get current payments to determine balance due
    const payments = db.get('payments').filter(p => p.invoiceId === invoice.id);
    const totalPayments = payments.reduce((sum, p) => sum + p.amount, 0);
    const balanceDue = Math.max(0, grandTotal - totalPayments);

    let updatedStatus = status || invoice.status;
    if (balanceDue === 0 && grandTotal > 0) {
      updatedStatus = 'Paid';
    } else if (totalPayments > 0) {
      updatedStatus = 'Partial';
    }

    const updates = {
      customerId: customerId || invoice.customerId,
      invoiceDate: invoiceDate || invoice.invoiceDate,
      dueDate: dueDate || invoice.dueDate,
      currency: currency || invoice.currency,
      status: updatedStatus,
      discountRate: discountRate !== undefined ? parseFloat(discountRate) : invoice.discountRate,
      discountAmount,
      taxAmount,
      subtotal,
      grandTotal,
      balanceDue,
      notes: notes !== undefined ? notes : invoice.notes,
      terms: terms !== undefined ? terms : invoice.terms
    };

    const updatedInvoice = db.update('invoices', invoice.id, updates);

    logAuditAction(req.user.id, 'Invoice Updated', `Updated invoice ${updatedInvoice.invoiceNumber}`);

    res.json({
      ...updatedInvoice,
      items: db.get('invoiceItems').filter(it => it.invoiceId === updatedInvoice.id)
    });
  });
});

// POST /api/invoices/:id/duplicate (Duplicate Invoice)
router.post('/:id/duplicate', (req, res) => {
  const invoice = db.getById('invoices', req.params.id);
  if (!invoice) {
    return res.status(404).json({ error: 'Invoice to duplicate not found.' });
  }

  const items = db.get('invoiceItems').filter(item => item.invoiceId === invoice.id);
  const settings = db.getSettings();
  const invoiceNumber = generateInvoiceNumber(settings.invoicePrefix || 'INV');

  db.runTransaction((data) => {
    const duplicatedInvoiceData = {
      invoiceNumber,
      customerId: invoice.customerId,
      invoiceDate: new Date().toISOString().split('T')[0],
      dueDate: new Date().toISOString().split('T')[0],
      currency: invoice.currency,
      status: 'Draft',
      discountRate: invoice.discountRate,
      discountAmount: invoice.discountAmount,
      taxAmount: invoice.taxAmount,
      subtotal: invoice.subtotal,
      grandTotal: invoice.grandTotal,
      balanceDue: invoice.grandTotal,
      notes: invoice.notes,
      terms: invoice.terms
    };

    const newInv = db.insert('invoices', duplicatedInvoiceData);

    items.forEach(item => {
      db.insert('invoiceItems', {
        invoiceId: newInv.id,
        productId: item.productId,
        productName: item.productName,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        taxRate: item.taxRate,
        total: item.total
      });
    });

    logAuditAction(req.user.id, 'Invoice Duplicated', `Duplicated invoice ${invoice.invoiceNumber} to ${newInv.invoiceNumber}`);

    res.status(201).json(newInv);
  });
});

// POST /api/invoices/:id/send (Email Invoice Mock)
router.post('/:id/send', (req, res) => {
  const invoice = db.getById('invoices', req.params.id);
  if (!invoice) {
    return res.status(404).json({ error: 'Invoice not found.' });
  }

  const customer = db.getById('customers', invoice.customerId);
  const nextStatus = invoice.status === 'Draft' ? 'Sent' : invoice.status;

  db.update('invoices', invoice.id, { status: nextStatus });

  // Add Notification
  db.insert('notifications', {
    type: 'Invoice Sent',
    message: `Invoice ${invoice.invoiceNumber} has been emailed to ${customer ? customer.email : 'customer'}.`,
    targetId: invoice.id,
    isRead: false
  });

  logAuditAction(req.user.id, 'Invoice Emailed', `Sent email for invoice ${invoice.invoiceNumber} to ${customer ? customer.email : 'Unknown'}`);

  res.json({ message: 'Invoice sent successfully (Mock Email Triggered).' });
});

// POST /api/invoices/:id/pay (Quick Mark as Paid)
router.post('/:id/pay', (req, res) => {
  const invoice = db.getById('invoices', req.params.id);
  if (!invoice) {
    return res.status(404).json({ error: 'Invoice not found.' });
  }

  if (invoice.balanceDue <= 0) {
    return res.status(400).json({ error: 'Invoice is already fully paid.' });
  }

  db.runTransaction((data) => {
    // Record payment
    const payment = db.insert('payments', {
      invoiceId: invoice.id,
      amount: invoice.balanceDue,
      paymentDate: new Date().toISOString().split('T')[0],
      paymentMethod: 'Cash',
      transactionId: 'CASH-' + Date.now(),
      notes: 'Quick payment recorded from Dashboard/List.',
      recordedBy: req.user.id
    });

    // Update invoice status
    db.update('invoices', invoice.id, {
      status: 'Paid',
      balanceDue: 0
    });

    logAuditAction(req.user.id, 'Payment Added', `Quick payment of $${payment.amount} recorded for invoice ${invoice.invoiceNumber}`);

    db.insert('notifications', {
      type: 'Payment Received',
      message: `Full payment of $${payment.amount} received for invoice ${invoice.invoiceNumber}.`,
      targetId: invoice.id,
      isRead: false
    });

    res.json({ message: 'Invoice marked as paid successfully.', payment });
  });
});

// DELETE /api/invoices/:id (Delete Invoice)
router.delete('/:id', (req, res) => {
  const invoice = db.getById('invoices', req.params.id);
  if (!invoice) {
    return res.status(404).json({ error: 'Invoice not found.' });
  }

  db.runTransaction((data) => {
    // Delete payments associated
    const payments = data.payments.filter(p => p.invoiceId === invoice.id);
    payments.forEach(p => {
      const idx = data.payments.findIndex(item => item.id === p.id);
      if (idx !== -1) data.payments.splice(idx, 1);
    });

    // Delete line items
    const items = data.invoiceItems.filter(item => item.invoiceId === invoice.id);
    items.forEach(it => {
      const idx = data.invoiceItems.findIndex(item => item.id === it.id);
      if (idx !== -1) data.invoiceItems.splice(idx, 1);
    });

    // Delete invoice
    const idx = data.invoices.findIndex(item => item.id === invoice.id);
    if (idx !== -1) data.invoices.splice(idx, 1);

    logAuditAction(req.user.id, 'Invoice Deleted', `Deleted invoice ${invoice.invoiceNumber}`);

    res.json({ message: 'Invoice and all associated data deleted successfully.' });
  });
});

module.exports = router;
