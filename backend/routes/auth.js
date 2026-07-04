const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../db/database');
const { JWT_SECRET } = require('../middleware/auth');
const { logAuditAction } = require('../middleware/logger');

// POST /api/auth/register
router.post('/register', (req, res) => {
  const { name, email, password, role } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Name, email, and password are required.' });
  }

  // Validate email format
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({ error: 'Invalid email address format.' });
  }

  // Check if email already exists
  const existingUsers = db.get('users');
  const emailExists = existingUsers.some(u => u.email.toLowerCase() === email.toLowerCase());
  if (emailExists) {
    return res.status(409).json({ error: 'A user with this email address already exists.' });
  }

  // Hash password
  const salt = bcrypt.genSaltSync(10);
  const hashedPassword = bcrypt.hashSync(password, salt);

  // First registered user is Admin. Otherwise, defaults to Staff unless specified.
  const usersCount = existingUsers.length;
  const assignedRole = usersCount === 0 ? 'Admin' : (role || 'Staff');

  const newUser = db.insert('users', {
    name,
    email: email.toLowerCase(),
    password: hashedPassword,
    role: assignedRole,
    status: 'Active'
  });

  // Log action
  logAuditAction(newUser.id, 'User Registered', `Registered user ${name} with role ${assignedRole}`);

  // Create JWT token
  const token = jwt.sign({ id: newUser.id, role: newUser.role }, JWT_SECRET, { expiresIn: '24h' });

  // Exclude password from response
  const { password: _, ...userWithoutPassword } = newUser;

  res.status(201).json({
    message: 'User registered successfully.',
    token,
    user: userWithoutPassword
  });
});

// POST /api/auth/login
router.post('/login', (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  const user = db.get('users').find(u => u.email.toLowerCase() === email.toLowerCase());
  if (!user) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  if (user.status === 'Disabled') {
    return res.status(403).json({ error: 'Your account has been disabled. Please contact the administrator.' });
  }

  const isPasswordValid = bcrypt.compareSync(password, user.password);
  if (!isPasswordValid) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  // Log action
  logAuditAction(user.id, 'User Login', `User logged in successfully`);

  const token = jwt.sign({ id: user.id, role: user.role }, JWT_SECRET, { expiresIn: '24h' });

  const { password: _, ...userWithoutPassword } = user;

  res.json({
    message: 'Login successful.',
    token,
    user: userWithoutPassword
  });
});

// POST /api/auth/forgot-password (Reset Simulation)
router.post('/forgot-password', (req, res) => {
  const { email, newPassword } = req.body;

  if (!email) {
    return res.status(400).json({ error: 'Email is required.' });
  }

  const user = db.get('users').find(u => u.email.toLowerCase() === email.toLowerCase());
  if (!user) {
    // Return standard message to prevent enumeration
    return res.json({ message: 'If the email exists, a password reset instruction has been sent/processed.' });
  }

  if (newPassword) {
    // If newPassword is provided, simulate completing the reset
    const salt = bcrypt.genSaltSync(10);
    const hashedPassword = bcrypt.hashSync(newPassword, salt);
    db.update('users', user.id, { password: hashedPassword });
    logAuditAction(user.id, 'Password Reset', `Password reset successful for user ${user.email}`);
    return res.json({ message: 'Password has been reset successfully.' });
  }

  res.json({
    message: 'Password reset link sent (Simulated). In this demo, you can send newPassword in the body to reset directly.',
    demoDirectReset: true
  });
});

module.exports = router;
