require('dotenv').config();

const express = require('express');
const path = require('path');
const cookieParser = require('cookie-parser');
const cors = require('cors');
const rateLimit = require('express-rate-limit');

const { initDatabase } = require('./config/database');
const { seedAdminAndDefaults } = require('./services/seedService');
const apiRoutes = require('./routes/api');
const { errorHandler } = require('./middleware/errorHandler');

const app = express();
const PORT = process.env.PORT || 3000;

// Security & Parsing Middlewares
app.use(cors({
  origin: true,
  credentials: true
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Rate Limiting (100 requests per 15 mins for general APIs)
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests, please try again later.' }
});

app.use('/api', apiLimiter);

// Serve Static Frontend Assets
app.use(express.static(path.join(__dirname, '../public')));

// Mount API Routes
app.use('/api', apiRoutes);

// Fallback for Single Page Application
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/index.html'));
});

// Global Error Handler
app.use(errorHandler);

// Start Server after Database Initialization
const startServer = async () => {
  try {
    await initDatabase();
    await seedAdminAndDefaults();

    app.listen(PORT, () => {
      console.log(`=====================================================`);
      console.log(` CampusFlow Application Server Running Successfully`);
      console.log(` Environment: ${process.env.NODE_ENV || 'development'}`);
      console.log(` Server URL: http://localhost:${PORT}`);
      console.log(`=====================================================`);
    });
  } catch (err) {
    console.error('Fatal error starting CampusFlow server:', err);
    process.exit(1);
  }
};

startServer();
