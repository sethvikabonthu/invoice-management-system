const express = require('express');
const router = express.Router();
const db = require('../db/database');
const { authenticateToken } = require('../middleware/auth');
const { logAuditAction } = require('../middleware/logger');

// Apply auth middleware to all customer routes
router.use(authenticateToken);

// GET /api/customers (List, search, filter)
router.get('/', (req, res) => {
  let list = db.get('customers');
  const { search } = req.query;

  if (search) {
    const q = search.toLowerCase();
    list = list.filter(c => 
      (c.name && c.name.toLowerCase().includes(q)) ||
      (c.email && c.email.toLowerCase().includes(q)) ||
      (c.phone && c.phone.includes(q)) ||
      (c.company && c.company.toLowerCase().includes(q))
    );
  }

  res.json(list);
});

// GET /api/customers/:id (Profile & Invoice History)
router.get('/:id', (req, res) => {
  const customer = db.getById('customers', req.params.id);
  if (!customer) {
    return res.status(404).json({ error: 'Customer not found.' });
  }

  // Get customer invoice history
  const invoices = db.get('invoices')
    .filter(inv => inv.customerId === customer.id)
    .map(inv => {
      // Add items count
      const items = db.get('invoiceItems').filter(item => item.invoiceId === inv.id);
      return { ...inv, itemsCount: items.length };
    });

  res.json({
    ...customer,
    invoices
  });
});

// POST /api/customers (Create Customer)
router.post('/', (req, res) => {
  const { name, email, phone, company, gstVatNumber, billingAddress, shippingAddress } = req.body;

  if (!name || !email) {
    return res.status(400).json({ error: 'Customer name and email are required.' });
  }

  // Phone check if supplied
  if (email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ error: 'Invalid email address.' });
    }
  }

  const customerData = {
    name,
    email: email.toLowerCase(),
    phone: phone || '',
    company: company || '',
    gstVatNumber: gstVatNumber || '',
    billingAddress: billingAddress || '',
    shippingAddress: shippingAddress || billingAddress || '' // Fallback to billing
  };

  const newCust = db.insert('customers', customerData);

  logAuditAction(req.user.id, 'Customer Created', `Created customer ${newCust.name} (${newCust.id})`);

  res.status(201).json(newCust);
});

// PUT /api/customers/:id (Update Customer)
router.put('/:id', (req, res) => {
  const customer = db.getById('customers', req.params.id);
  if (!customer) {
    return res.status(404).json({ error: 'Customer not found.' });
  }

  const { name, email, phone, company, gstVatNumber, billingAddress, shippingAddress } = req.body;

  if (name === '') {
    return res.status(400).json({ error: 'Customer name cannot be empty.' });
  }

  const updates = {
    name: name !== undefined ? name : customer.name,
    email: email !== undefined ? email.toLowerCase() : customer.email,
    phone: phone !== undefined ? phone : customer.phone,
    company: company !== undefined ? company : customer.company,
    gstVatNumber: gstVatNumber !== undefined ? gstVatNumber : customer.gstVatNumber,
    billingAddress: billingAddress !== undefined ? billingAddress : customer.billingAddress,
    shippingAddress: shippingAddress !== undefined ? shippingAddress : customer.shippingAddress
  };

  const updatedCust = db.update('customers', req.params.id, updates);

  logAuditAction(req.user.id, 'Customer Updated', `Updated customer details for ${updatedCust.name} (${updatedCust.id})`);

  res.json(updatedCust);
});

// DELETE /api/customers/:id (Delete Customer)
router.delete('/:id', (req, res) => {
  const customer = db.getById('customers', req.params.id);
  if (!customer) {
    return res.status(404).json({ error: 'Customer not found.' });
  }

  // Check if customer has invoices
  const hasInvoices = db.get('invoices').some(inv => inv.customerId === req.params.id);
  if (hasInvoices) {
    return res.status(400).json({ error: 'Cannot delete customer with active invoice history. Please delete or cancel their invoices first.' });
  }

  db.delete('customers', req.params.id);

  logAuditAction(req.user.id, 'Customer Deleted', `Deleted customer ${customer.name} (${req.params.id})`);

  res.json({ message: 'Customer deleted successfully.' });
});

module.exports = router;
