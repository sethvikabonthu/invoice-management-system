const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const db = require('../db/database');
const { authenticateToken, requireRole } = require('../middleware/auth');
const { logAuditAction } = require('../middleware/logger');

// Apply authentication to all user routes
router.use(authenticateToken);

// GET /api/users (List all system users - Admin only)
router.get('/', requireRole(['Admin']), (req, res) => {
  const users = db.get('users').map(u => {
    const { password, ...userWithoutPassword } = u;
    return userWithoutPassword;
  });
  res.json(users);
});

// POST /api/users (Admin adds a system user)
router.post('/', requireRole(['Admin']), (req, res) => {
  const { name, email, password, role } = req.body;

  if (!name || !email || !password || !role) {
    return res.status(400).json({ error: 'All fields (name, email, password, role) are required.' });
  }

  // Validate email
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({ error: 'Invalid email address.' });
  }

  // Validate role
  if (!['Admin', 'Accountant', 'Staff'].includes(role)) {
    return res.status(400).json({ error: 'Invalid role assignment. Must be Admin, Accountant, or Staff.' });
  }

  // Check email collision
  const exists = db.get('users').some(u => u.email.toLowerCase() === email.toLowerCase());
  if (exists) {
    return res.status(409).json({ error: 'A user with this email address already exists.' });
  }

  // Hash password
  const salt = bcrypt.genSaltSync(10);
  const hashedPassword = bcrypt.hashSync(password, salt);

  const newUser = db.insert('users', {
    name,
    email: email.toLowerCase(),
    password: hashedPassword,
    role,
    status: 'Active'
  });

  logAuditAction(req.user.id, 'User Created', `Admin created system user ${name} (${role})`);

  const { password: _, ...userWithoutPassword } = newUser;
  res.status(201).json(userWithoutPassword);
});

// PUT /api/users/:id (Admin edits system user)
router.put('/:id', requireRole(['Admin']), (req, res) => {
  const targetUser = db.getById('users', req.params.id);
  if (!targetUser) {
    return res.status(404).json({ error: 'User account not found.' });
  }

  const { name, role, status, password } = req.body;

  const updates = {};
  if (name !== undefined) updates.name = name;
  
  if (role !== undefined) {
    if (!['Admin', 'Accountant', 'Staff'].includes(role)) {
      return res.status(400).json({ error: 'Invalid role.' });
    }
    updates.role = role;
  }

  if (status !== undefined) {
    if (!['Active', 'Disabled'].includes(status)) {
      return res.status(400).json({ error: 'Status must be Active or Disabled.' });
    }
    // Prevent admin from disabling themselves
    if (req.user.id === targetUser.id && status === 'Disabled') {
      return res.status(400).json({ error: 'You cannot disable your own administrator account.' });
    }
    updates.status = status;
  }

  if (password) {
    const salt = bcrypt.genSaltSync(10);
    updates.password = bcrypt.hashSync(password, salt);
  }

  const updatedUser = db.update('users', req.params.id, updates);

  logAuditAction(req.user.id, 'User Modified', `Admin modified account for user ${targetUser.email}`);

  const { password: _, ...userWithoutPassword } = updatedUser;
  res.json(userWithoutPassword);
});

// GET /api/users/audit/logs (Retrieve system audit log - Admin only)
router.get('/audit/logs', requireRole(['Admin']), (req, res) => {
  const logs = db.get('auditLogs');
  // Sort logs by newest first
  const sortedLogs = [...logs].sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  res.json(sortedLogs);
});

module.exports = router;
