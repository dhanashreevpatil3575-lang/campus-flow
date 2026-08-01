const db = require('../config/database');

const getNotifications = async (req, res, next) => {
  try {
    const notifications = await db.all(
      `SELECT id, recipient_id as recipientId, title, message, request_id as requestId, time, unread FROM notifications WHERE recipient_id = ? ORDER BY created_at DESC`,
      [req.user.id]
    );

    const formatted = notifications.map(n => ({
      ...n,
      unread: Boolean(n.unread)
    }));

    res.json({ success: true, notifications: formatted });
  } catch (err) {
    next(err);
  }
};

const markAllRead = async (req, res, next) => {
  try {
    await db.run(
      `UPDATE notifications SET unread = 0 WHERE recipient_id = ?`,
      [req.user.id]
    );

    res.json({ success: true, message: 'All notifications marked as read' });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getNotifications,
  markAllRead
};
