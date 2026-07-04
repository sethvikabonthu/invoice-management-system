const db = require('../db/database');

function logAuditAction(userId, action, details) {
  try {
    const user = db.getById('users', userId);
    const userName = user ? user.name : 'Unknown User';
    const userRole = user ? user.role : 'System';

    db.insert('auditLogs', {
      userId,
      userName,
      userRole,
      action,
      details,
      timestamp: new Date().toISOString()
    });
  } catch (err) {
    console.error('Failed to write audit log:', err);
  }
}

module.exports = {
  logAuditAction
};
