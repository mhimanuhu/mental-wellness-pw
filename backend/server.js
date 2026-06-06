/**
 * @fileoverview MindMap Express server — Mental Wellness Tracker for Indian exam students.
 *
 * Serves the following API namespaces:
 *   /api/ai       — Groq AI chat (Mitra) and pattern analysis
 *   /api/voice    — Sarvam AI TTS / STT
 *   /api/twilio   — Outbound wellness calls
 *   /api/wellness — Mood logs, history, and guided journal
 *
 * @module server
 */

import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';

import aiRouter from './routes/ai.js';
import voiceRouter from './routes/voice.js';
import twilioRouter from './routes/twilio.js';
import wellnessRouter from './routes/wellness.js';

const app = express();
const PORT = process.env.PORT ?? 3001;

// ─── Security & Middleware ────────────────────────────────────────────────────

/**
 * Helmet adds security-hardening HTTP headers.
 * Content-Security-Policy is relaxed here since this is a pure API server.
 */
app.use(helmet({ contentSecurityPolicy: false }));

const allowedOrigins = [
  'http://localhost:5173',
  process.env.FRONTEND_URL,
];

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
}));

/** Parse incoming JSON bodies (limit 2MB for audio payloads). */
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));

/** HTTP request logging with timestamps. */
app.use(
  morgan(':method :url :status :res[content-length] - :response-time ms', {
    stream: {
      write: (msg) => console.log(`🌐 ${msg.trim()}`),
    },
  })
);

// ─── Routes ───────────────────────────────────────────────────────────────────

app.use('/api/ai', aiRouter);
app.use('/api/voice', voiceRouter);
app.use('/api/twilio', twilioRouter);
app.use('/api/wellness', wellnessRouter);

// ─── Health Check ─────────────────────────────────────────────────────────────

app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    app: 'MindMap',
    timestamp: new Date().toISOString(),
  });
});

// ─── 404 Handler ──────────────────────────────────────────────────────────────

/**
 * Catch-all for undefined routes.
 */
app.use((req, res) => {
  console.log(`⚠️  404 — ${req.method} ${req.originalUrl}`);
  return res.status(404).json({
    error: 'Not Found',
    message: `Route ${req.method} ${req.originalUrl} does not exist`,
  });
});

// ─── Global Error Handler ─────────────────────────────────────────────────────

/**
 * Centralized error handler for all uncaught Express errors.
 *
 * @param {Error} err
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error('💥 Unhandled server error:', err.stack ?? err.message);
  return res.status(500).json({
    error: 'Internal Server Error',
    message:
      process.env.NODE_ENV === 'production'
        ? 'Kuch toh gadbad hai. Please try again!'
        : err.message,
  });
});

// ─── Boot ─────────────────────────────────────────────────────────────────────

app.listen(PORT, () => {
  console.log('');
  console.log('🧠 ══════════════════════════════════════════');
  console.log(`🧠  MindMap API Server running on port ${PORT}`);
  console.log(`🧠  Environment : ${process.env.NODE_ENV ?? 'development'}`);
  console.log(`🧠  Frontend    : ${process.env.FRONTEND_ORIGIN ?? 'http://localhost:5173'}`);
  console.log('🧠 ══════════════════════════════════════════');
  console.log('');
  console.log('  📍 Routes registered:');
  console.log('     POST /api/ai/chat');
  console.log('     POST /api/ai/analyze');
  console.log('     POST /api/voice/speak');
  console.log('     POST /api/voice/transcribe');
  console.log('     POST /api/twilio/schedule-call');
  console.log('     POST /api/wellness/log');
  console.log('     GET  /api/wellness/history');
  console.log('     POST /api/wellness/journal');
  console.log('     GET  /health');
  console.log('');
  console.log('  🔑 API Keys status:');
  console.log(`     GROQ_API_KEY    : ${process.env.GROQ_API_KEY ? '✅ set' : '❌ MISSING'}`);
  console.log(`     SARVAM_API_KEY  : ${process.env.SARVAM_API_KEY ? '✅ set' : '❌ MISSING'}`);
  console.log(`     TWILIO_SID      : ${process.env.TWILIO_ACCOUNT_SID ? '✅ set' : '❌ MISSING'}`);
  console.log('');
});

if (process.env.NODE_ENV === 'production') {
  const BACKEND_URL = 'https://mindmap-backend.onrender.com';
  setInterval(async () => {
    try {
      await fetch(`${BACKEND_URL}/health`);
      console.log('🏓 Keep-alive ping sent');
    } catch (e) {
      console.log('⚠️ Ping failed:', e.message);
    }
  }, 14 * 60 * 1000);
}

export default app;
