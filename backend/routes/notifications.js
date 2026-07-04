const express = require('express');
const router = express.Router();
const db = require('../db/database');
const { authenticateToken } = require('../middleware/auth');

// Apply auth middleware
router.use(authenticateToken);

// GET /api/notifications
router.get('/', (req, res) => {
  const list = db.get('notifications');
  // Sort by newest first
  const sorted = [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  res.json(sorted);
});

// PUT /api/notifications/:id/read (Mark single as read)
router.put('/:id/read', (req, res) => {
  const ntf = db.getById('notifications', req.params.id);
  if (!ntf) {
    return res.status(404).json({ error: 'Notification not found.' });
  }

  const updated = db.update('notifications', req.params.id, { isRead: true });
  res.json(updated);
});

// PUT /api/notifications/read-all (Mark all as read)
router.put('/read-all', (req, res) => {
  db.runTransaction((data) => {
    data.notifications.forEach(n => {
      n.isRead = true;
    });
    res.json({ message: 'All notifications marked as read.' });
  });
});

module.exports = router;
