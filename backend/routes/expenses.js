const express = require('express');
const router = express.Router();
const db = require('../db/database');
const { authenticateToken } = require('../middleware/auth');
const { logAuditAction } = require('../middleware/logger');

// Apply auth middleware
router.use(authenticateToken);

// GET /api/expenses (List & search)
router.get('/', (req, res) => {
  let list = db.get('expenses');
  const { category, search, startDate, endDate } = req.query;

  if (category) {
    list = list.filter(e => e.category.toLowerCase() === category.toLowerCase());
  }

  if (startDate) {
    list = list.filter(e => e.date >= startDate);
  }

  if (endDate) {
    list = list.filter(e => e.date <= endDate);
  }

  if (search) {
    const q = search.toLowerCase();
    list = list.filter(e => 
      (e.vendor && e.vendor.toLowerCase().includes(q)) ||
      (e.notes && e.notes.toLowerCase().includes(q)) ||
      (e.category && e.category.toLowerCase().includes(q))
    );
  }

  list.sort((a, b) => b.date.localeCompare(a.date));

  res.json(list);
});

// POST /api/expenses (Create expense)
router.post('/', (req, res) => {
  const { category, amount, vendor, date, notes } = req.body;

  if (!category || amount === undefined || !vendor) {
    return res.status(400).json({ error: 'Expense category, amount, and vendor are required.' });
  }

  const expAmt = parseFloat(amount);
  if (isNaN(expAmt) || expAmt <= 0) {
    return res.status(400).json({ error: 'Expense amount must be greater than zero.' });
  }

  const expenseData = {
    category,
    amount: expAmt,
    vendor,
    date: date || new Date().toISOString().split('T')[0],
    notes: notes || '',
    recordedBy: req.user.name
  };

  const newExp = db.insert('expenses', expenseData);

  logAuditAction(req.user.id, 'Expense Created', `Logged expense ${newExp.id} of $${expAmt} from ${vendor}`);

  res.status(201).json(newExp);
});

// PUT /api/expenses/:id (Update expense)
router.put('/:id', (req, res) => {
  const expense = db.getById('expenses', req.params.id);
  if (!expense) {
    return res.status(404).json({ error: 'Expense record not found.' });
  }

  const { category, amount, vendor, date, notes } = req.body;

  const updates = {};
  if (category !== undefined) updates.category = category;
  if (amount !== undefined) {
    const expAmt = parseFloat(amount);
    if (isNaN(expAmt) || expAmt <= 0) {
      return res.status(400).json({ error: 'Expense amount must be greater than zero.' });
    }
    updates.amount = expAmt;
  }
  if (vendor !== undefined) updates.vendor = vendor;
  if (date !== undefined) updates.date = date;
  if (notes !== undefined) updates.notes = notes;

  const updatedExp = db.update('expenses', req.params.id, updates);

  logAuditAction(req.user.id, 'Expense Updated', `Updated expense record ${expense.id}`);

  res.json(updatedExp);
});

// DELETE /api/expenses/:id (Delete expense)
router.delete('/:id', (req, res) => {
  const expense = db.getById('expenses', req.params.id);
  if (!expense) {
    return res.status(404).json({ error: 'Expense record not found.' });
  }

  db.delete('expenses', req.params.id);

  logAuditAction(req.user.id, 'Expense Deleted', `Deleted expense record ${req.params.id}`);

  res.json({ message: 'Expense record deleted successfully.' });
});

module.exports = router;
