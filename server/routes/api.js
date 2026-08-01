const express = require('express');
const router = express.Router();

const authController = require('../controllers/authController');
const adminController = require('../controllers/adminController');
const requestController = require('../controllers/requestController');
const chatController = require('../controllers/chatController');
const notificationController = require('../controllers/notificationController');

const { authenticateToken } = require('../middleware/auth');
const { requireRole } = require('../middleware/rbac');

// =====================================================
// AUTH ROUTES
// =====================================================
router.post('/auth/register', authController.register);
router.post('/auth/login', authController.login);
router.post('/auth/logout', authenticateToken, authController.logout);
router.get('/auth/me', authenticateToken, authController.me);

// =====================================================
// ADMIN APPROVAL & USER MANAGEMENT ROUTES (ADMIN ONLY)
// =====================================================
router.get('/admin/pending-users', authenticateToken, requireRole('admin'), adminController.getPendingUsers);
router.get('/admin/users', authenticateToken, requireRole('admin'), adminController.getAllUsers);
router.post('/admin/users/:id/approve', authenticateToken, requireRole('admin'), adminController.approveUser);
router.post('/admin/users/:id/reject', authenticateToken, requireRole('admin'), adminController.rejectUser);
router.post('/admin/users/:id/role', authenticateToken, requireRole('admin'), adminController.changeRole);
router.post('/admin/users/:id/suspend', authenticateToken, requireRole('admin'), adminController.suspendUser);
router.post('/admin/users/:id/reactivate', authenticateToken, requireRole('admin'), adminController.reactivateUser);

// =====================================================
// DOCUMENT REQUEST ROUTES
// =====================================================
router.get('/requests', authenticateToken, requestController.getRequests);
router.get('/requests/:id', authenticateToken, requestController.getRequestById);
router.post('/requests', authenticateToken, requestController.createRequest);
router.post('/requests/:id/status', authenticateToken, requireRole('teacher', 'admin'), requestController.updateRequestStatus);

// =====================================================
// AI CHATBOT ROUTES
// =====================================================
router.post('/chat/message', authenticateToken, chatController.sendMessage);
router.get('/chat/history', authenticateToken, chatController.getHistory);
router.delete('/chat/history', authenticateToken, chatController.clearHistory);

// =====================================================
// NOTIFICATION ROUTES
// =====================================================
router.get('/notifications', authenticateToken, notificationController.getNotifications);
router.post('/notifications/read-all', authenticateToken, notificationController.markAllRead);

module.exports = router;
