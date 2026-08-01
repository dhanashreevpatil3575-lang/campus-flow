const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/database');

const register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required' });
    }

    const cleanEmail = email.trim().toLowerCase();

    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long' });
    }

    // Check duplicate
    const existing = await db.get('SELECT id FROM users WHERE email = ?', [cleanEmail]);
    if (existing) {
      return res.status(400).json({ error: 'An account with this email address already exists.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const userId = 'usr_app_' + Date.now() + '_' + Math.floor(Math.random() * 1000);

    // Mandated Workflow: Status strictly 'pending', role 'pending'
    await db.run(
      `INSERT INTO users (id, name, email, password_hash, role, status) VALUES (?, ?, ?, ?, ?, ?)`,
      [userId, name.trim(), cleanEmail, passwordHash, 'pending', 'pending']
    );

    return res.status(201).json({
      success: true,
      status: 'pending',
      message: 'Registration successful! Your application has been submitted and is currently waiting for Admin approval.'
    });
  } catch (err) {
    next(err);
  }
};

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const cleanEmail = email.trim().toLowerCase();
    const user = await db.get('SELECT * FROM users WHERE email = ?', [cleanEmail]);

    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password. Please try again.' });
    }

    const isValidPassword = await bcrypt.compare(password, user.password_hash);
    if (!isValidPassword) {
      return res.status(401).json({ error: 'Invalid email or password. Please try again.' });
    }

    // Check account status
    if (user.status === 'pending') {
      return res.status(403).json({
        error: 'Your registration is awaiting Admin review and approval.',
        status: 'pending',
        user: { name: user.name, email: user.email }
      });
    }

    if (user.status === 'rejected') {
      return res.status(403).json({
        error: 'Your registration application was rejected by Admin.',
        status: 'rejected'
      });
    }

    if (user.status === 'suspended') {
      return res.status(403).json({
        error: 'Your account has been suspended by Admin.',
        status: 'suspended'
      });
    }

    // Active User -> Generate JWT Token
    const secret = process.env.JWT_SECRET || 'super_secret_jwt_key_campusflow_2026_production';
    const token = jwt.sign(
      { id: user.id, role: user.role, email: user.email },
      secret,
      { expiresIn: '7d' }
    );

    // Set HTTP-only Cookie
    res.cookie('auth_token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
    });

    const initials = user.name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .substring(0, 2);

    return res.json({
      success: true,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        status: user.status,
        initials
      },
      token // also return token for header authorization fallback
    });
  } catch (err) {
    next(err);
  }
};

const logout = async (req, res) => {
  res.clearCookie('auth_token');
  return res.json({ success: true, message: 'Logged out successfully' });
};

const me = async (req, res) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Not authenticated' });
  }

  const initials = req.user.name
    .split(' ')
    .map(n => n[0])
    .join('')
    .toUpperCase()
    .substring(0, 2);

  return res.json({
    user: {
      ...req.user,
      initials
    }
  });
};

module.exports = {
  register,
  login,
  logout,
  me
};
