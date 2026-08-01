const db = require('../config/database');

const getPendingUsers = async (req, res, next) => {
  try {
    const pendingUsers = await db.all(
      `SELECT id, name, email, role, status, created_at FROM users WHERE status = 'pending' ORDER BY created_at DESC`
    );
    res.json({ success: true, users: pendingUsers });
  } catch (err) {
    next(err);
  }
};

const getAllUsers = async (req, res, next) => {
  try {
    const users = await db.all(
      `SELECT id, name, email, role, status, created_at FROM users ORDER BY created_at DESC`
    );
    res.json({ success: true, users });
  } catch (err) {
    next(err);
  }
};

const approveUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { role } = req.body; // Must be 'student' or 'teacher'

    if (!role || !['student', 'teacher', 'admin'].includes(role)) {
      return res.status(400).json({ error: 'Valid role assignment (student or teacher) is required' });
    }

    const user = await db.get('SELECT * FROM users WHERE id = ?', [id]);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    await db.run(
      `UPDATE users SET status = 'active', role = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
      [role, id]
    );

    // Send notification
    await db.run(
      `INSERT INTO notifications (recipient_id, title, message, time, unread) VALUES (?, ?, ?, ?, ?)`,
      [id, 'Account Approved', `Your CampusFlow account has been approved with the role of ${role}.`, 'Just now', 1]
    );

    res.json({ success: true, message: `User ${user.name} approved with role '${role}'` });
  } catch (err) {
    next(err);
  }
};

const rejectUser = async (req, res, next) => {
  try {
    const { id } = req.params;

    const user = await db.get('SELECT * FROM users WHERE id = ?', [id]);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    await db.run(
      `UPDATE users SET status = 'rejected', updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
      [id]
    );

    res.json({ success: true, message: `User ${user.name} registration rejected.` });
  } catch (err) {
    next(err);
  }
};

const changeRole = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { role } = req.body;

    if (!role || !['student', 'teacher', 'admin'].includes(role)) {
      return res.status(400).json({ error: 'Invalid role specified' });
    }

    await db.run(
      `UPDATE users SET role = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
      [role, id]
    );

    res.json({ success: true, message: 'User role updated successfully' });
  } catch (err) {
    next(err);
  }
};

const suspendUser = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (id === req.user.id) {
      return res.status(400).json({ error: 'You cannot suspend your own admin account' });
    }

    await db.run(
      `UPDATE users SET status = 'suspended', updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
      [id]
    );

    res.json({ success: true, message: 'User account suspended successfully' });
  } catch (err) {
    next(err);
  }
};

const reactivateUser = async (req, res, next) => {
  try {
    const { id } = req.params;

    await db.run(
      `UPDATE users SET status = 'active', updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
      [id]
    );

    res.json({ success: true, message: 'User account reactivated successfully' });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getPendingUsers,
  getAllUsers,
  approveUser,
  rejectUser,
  changeRole,
  suspendUser,
  reactivateUser
};
