require('dotenv').config();
const express = require('express');
const helmet = require('helmet');
const compression = require('compression');
const cors = require('cors');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const path = require('path');

const connectDB = require('./config/db');
const { getDBState } = require('./config/db');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');

// Route imports
const authRoutes = require('./routes/authRoutes');
const serviceRoutes = require('./routes/serviceRoutes');
const categoryRoutes = require('./routes/categoryRoutes');
const templateRoutes = require('./routes/templateRoutes');
const uploadRoutes = require('./routes/uploadRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const blogRoutes = require('./routes/blogRoutes');
const enquiryRoutes = require('./routes/enquiryRoutes');

// ─── Connect to MongoDB (non-blocking — server stays up even if DB is slow) ──
connectDB();

const app = express();

// ─── Security Middleware ──────────────────────────────────────────────────────
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' }, // Allow image serving

    // Content Security Policy — Helmet defaults are preserved via useDefaults.
    // Only two directives are extended additively so YouTube embeds work:
    //
    //   frame-src  'self' + YouTube embed origins
    //     → allows <iframe src="https://www.youtube.com/embed/..."> on
    //       template detail pages. Without an explicit frame-src, frames fall
    //       back to default-src 'self' and the browser blocks YouTube with:
    //       "Framing 'https://www.youtube.com/' violates ... default-src 'self'".
    //       youtube-nocookie.com is included so privacy-enhanced embed URLs
    //       (https://www.youtube-nocookie.com/embed/ID) also load.
    //
    //   img-src    'self' data: + YouTube thumbnail hosts
    //     → allows template cards to display YouTube-generated poster images
    //       (img.youtube.com / i.ytimg.com) for video templates.
    //
    // All other Helmet CSP defaults (default-src, script-src, style-src,
    // object-src 'none', script-src-attr 'none', frame-ancestors, etc.)
    // remain fully intact — CSP is NOT disabled or weakened elsewhere.
    contentSecurityPolicy: {
      useDefaults: true,
      directives: {
        frameSrc: [
          "'self'",
          'https://www.youtube.com',
          'https://www.youtube-nocookie.com',
        ],
        imgSrc: [
          "'self'",
          'data:',
          'https://img.youtube.com',
          'https://i.ytimg.com',
        ],
      },
    },
  })
);

// ─── Compression ──────────────────────────────────────────────────────────────
// Must be registered before static-file serving and API routes so that all
// text responses (HTML, JS, CSS, JSON) are gzip-compressed automatically.
// Binary assets (images, video) are skipped automatically by the middleware
// because their Content-Type is not compressible.
app.use(compression());

// ─── CORS ─────────────────────────────────────────────────────────────────────
// All required production + development origins are hardcoded here so the
// admin panel login never fails due to a missing CLIENT_URL env var.
// CLIENT_URL (comma-separated) can still ADD extra origins without removing any.
const HARDCODED_ORIGINS = [
  'https://creativegiftarts.com',
  'https://www.creativegiftart.com',
  'https://creativegiftart.in',
  'https://www.creativegiftart.in',
  'https://mediumpurple-scorpion-834332.hostingersite.com',
  'http://localhost:5173',
  'http://localhost:3000',
];

const envOrigins = process.env.CLIENT_URL
  ? process.env.CLIENT_URL.split(',').map((o) => o.trim()).filter(Boolean)
  : [];

// Deduplicate so env var can safely overlap with hardcoded list
const allowedOrigins = [...new Set([...HARDCODED_ORIGINS, ...envOrigins])];

const corsOptions = {
  origin: (origin, callback) => {
    // Allow requests with no origin (mobile apps, Postman, curl, same-origin)
    if (!origin) return callback(null, true);
    if (allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    // In development be permissive; in production enforce strictly
    if (process.env.NODE_ENV !== 'production') {
      return callback(null, true);
    }
    callback(new Error(`CORS policy: origin '${origin}' not allowed`));
  },
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
  // Cache preflight for 10 minutes — reduces OPTIONS round-trips in production
  maxAge: 600,
};

app.use(cors(corsOptions));

// ─── Preflight (OPTIONS) handler ──────────────────────────────────────────────
// MUST be declared BEFORE rate limiters so the browser's preflight OPTIONS
// request is answered with 204 immediately, without hitting any limiter or
// auth middleware. This is what makes admin-panel login reliable in production.
app.options('*', cors(corsOptions));

// ─── Rate Limiting ────────────────────────────────────────────────────────────
const globalLimiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  max: parseInt(process.env.RATE_LIMIT_MAX) || 300, // Increased: was 100
  standardHeaders: true,
  legacyHeaders: false,
  // Skip rate limiting for admin dashboard & internal health pings
  skip: (req) => req.path === '/health',
  message: {
    success: false,
    message: 'Too many requests. Please try again later.',
  },
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: parseInt(process.env.AUTH_RATE_LIMIT_MAX) || 20, // Increased: was 10
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many login attempts. Please try again after 15 minutes.',
  },
});

app.use('/api/', globalLimiter);
app.use('/api/auth/login', authLimiter);

// ─── Body Parsers ─────────────────────────────────────────────────────────────
// Increased from 10kb → 50kb to handle templates with many image URLs
app.use(express.json({ limit: '50kb' }));
app.use(express.urlencoded({ extended: true, limit: '50kb' }));

// ─── Request Timeout (30 seconds) ────────────────────────────────────────────
app.use((req, res, next) => {
  res.setTimeout(30000, () => {
    if (!res.headersSent) {
      res.status(408).json({
        success: false,
        message: 'Request timed out. Please try again.',
      });
    }
  });
  next();
});

// ─── Logger ───────────────────────────────────────────────────────────────────
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
} else {
  app.use(morgan('combined'));
}

// ─── Static Files (uploaded images) ──────────────────────────────────────────
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// ─── Health Check (enhanced — includes DB state) ─────────────────────────────
app.get('/health', (req, res) => {
  const dbState = getDBState();
  const isHealthy = dbState === 'connected';

  res.status(isHealthy ? 200 : 503).json({
    success: isHealthy,
    message: isHealthy
      ? 'Creative Gift Art API is running'
      : 'API running but database is not connected',
    environment: process.env.NODE_ENV || 'development',
    database: dbState,
    timestamp: new Date().toISOString(),
    uptime: Math.floor(process.uptime()) + 's',
  });
});

// ─── API Routes ───────────────────────────────────────────────────────────────
app.use('/api/auth', authRoutes);
app.use('/api/services', serviceRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/templates', templateRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/blogs', blogRoutes);
app.use('/api/enquiries', enquiryRoutes);

// ─── Root Route ───────────────────────────────────────────────────────────────
// ===============================
// Serve React Frontend
// ===============================

// Layer 1 — Content-hashed assets: cache for 1 year, immutable.
//   These files (JS, CSS, images, fonts, video) have a content hash in their
//   filename (e.g. index-BcMREXAs.js). The hash changes on every build, so it
//   is safe to cache them forever. The `immutable` directive tells the browser
//   not to issue a conditional revalidation request at all.
//   MUST be registered before the generic public/ fallback below.
app.use(
  '/assets',
  express.static(path.join(__dirname, '../public/assets'), {
    maxAge: '1y',
    immutable: true,
  })
);

// Layer 2 — Hero poster: cache for 30 days.
//   This file does not have a content hash in its name, so it can be redeployed
//   without a filename change. 30 days balances freshness with caching benefit.
//   If the poster is updated, users may see the old version for up to 30 days
//   (acceptable since the poster is a first-frame extract that rarely changes).
//   We set the header explicitly here then fall through to the generic static
//   layer below, which actually serves the file — avoiding a 301 redirect that
//   express.static would produce if given the whole public/ directory as a prefix.
app.get('/hero-poster.jpg', (req, res, next) => {
  res.setHeader('Cache-Control', 'public, max-age=2592000'); // 30 days
  next();
});

// Layer 3 — Everything else in public/ (index.html, favicon, etc.): no cache.
//   index.html must always be fresh so the browser picks up the new hashed
//   asset filenames after each deploy.
app.use(express.static(path.join(__dirname, '../public'), { maxAge: 0 }));

app.get('*', (req, res) => {
  // Allow API routes to continue using Express routers
  if (req.path.startsWith('/api') || req.path === '/health') {
    return res.status(404).json({
      success: false,
      message: 'API endpoint not found',
    });
  }

  res.sendFile(path.join(__dirname, '../public', 'index.html'));
});

// ─── Error Handling ───────────────────────────────────────────────────────────
app.use(notFound);
app.use(errorHandler);

// ─── Start Server ─────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;
const server = app.listen(PORT, () => {
  console.log(
    `🚀  Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`
  );
});

// ─── Graceful shutdown ────────────────────────────────────────────────────────
const gracefulShutdown = (signal) => {
  console.log(`\n${signal} received. Shutting down gracefully…`);
  server.close(() => {
    console.log('✅  HTTP server closed.');
    process.exit(0);
  });

  // Force close after 10 seconds if graceful shutdown fails
  setTimeout(() => {
    console.error('❌  Forced shutdown after timeout.');
    process.exit(1);
  }, 10000);
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// ─── Unhandled Promise Rejections ────────────────────────────────────────────
// CRITICAL FIX: DO NOT crash the server on transient DB errors.
// Log the error and continue — Mongoose will reconnect automatically.
process.on('unhandledRejection', (reason, promise) => {
  const message = reason instanceof Error ? reason.message : String(reason);
  console.error(`⚠️   Unhandled Rejection at: ${promise}\n    Reason: ${message}`);
  // Do NOT call server.close() or process.exit() here.
  // Crashing the server on every transient MongoDB error is the root cause
  // of the random frontend-backend disconnection issue.
});

// ─── Uncaught Exceptions ─────────────────────────────────────────────────────
// These ARE fatal — log and exit so the process manager (Render) can restart
process.on('uncaughtException', (err) => {
  console.error(`❌  Uncaught Exception: ${err.message}`);
  console.error(err.stack);
  // Give server a moment to log before exiting
  server.close(() => process.exit(1));
  setTimeout(() => process.exit(1), 5000);
});

module.exports = app;
