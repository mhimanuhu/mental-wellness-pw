/**
 * @fileoverview Input validation middleware using express-validator.
 * Provides reusable validation chains for all MindMap API routes.
 */

import { body, query, validationResult } from 'express-validator';

/**
 * Middleware to check validation results and return 422 on failure.
 * Always call this as the last item in a validation chain.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
export const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    console.log('❌ Validation failed:', errors.array());
    return res.status(422).json({
      error: 'Validation failed',
      details: errors.array().map((e) => ({ field: e.path, message: e.msg })),
    });
  }
  next();
};

// ─── AI Chat Validation ───────────────────────────────────────────────────────

/** Validation rules for POST /api/ai/chat */
export const validateChat = [
  body('message')
    .trim()
    .notEmpty().withMessage('Message is required')
    .isLength({ max: 1000 }).withMessage('Message must be ≤ 1000 characters')
    .escape(),
  body('context')
    .optional()
    .trim()
    .isLength({ max: 500 }).withMessage('Context must be ≤ 500 characters')
    .escape(),
  body('examType')
    .optional()
    .trim()
    .isIn(['NEET', 'JEE', 'CUET', 'CAT', 'GATE', 'UPSC', ''])
    .withMessage('examType must be one of NEET, JEE, CUET, CAT, GATE, UPSC'),
  body('moodHistory')
    .optional()
    .isArray({ max: 30 }).withMessage('moodHistory must be an array of ≤ 30 items'),
  handleValidationErrors,
];

// ─── AI Analyze Validation ────────────────────────────────────────────────────

/** Validation rules for POST /api/ai/analyze */
export const validateAnalyze = [
  body('weeklyMoodData')
    .isArray({ min: 1, max: 7 }).withMessage('weeklyMoodData must be an array of 1–7 items'),
  body('journalEntries')
    .optional()
    .isArray({ max: 7 }).withMessage('journalEntries must be an array of ≤ 7 items'),
  body('triggers')
    .optional()
    .isArray({ max: 20 }).withMessage('triggers must be an array of ≤ 20 items'),
  handleValidationErrors,
];

// ─── Voice Speak Validation ───────────────────────────────────────────────────

/** Validation rules for POST /api/voice/speak */
export const validateSpeak = [
  body('text')
    .trim()
    .notEmpty().withMessage('text is required')
    .isLength({ max: 500 }).withMessage('text must be ≤ 500 characters'),
  body('language')
    .optional()
    .isIn(['hi', 'en']).withMessage('language must be "hi" or "en"'),
  body('emotion')
    .optional()
    .isIn(['calm', 'cheerful']).withMessage('emotion must be "calm" or "cheerful"'),
  handleValidationErrors,
];

// ─── Voice Transcribe Validation ─────────────────────────────────────────────

/** Validation rules for POST /api/voice/transcribe */
export const validateTranscribe = [
  body('audioBase64')
    .notEmpty().withMessage('audioBase64 is required')
    .isString().withMessage('audioBase64 must be a base64 string'),
  body('language')
    .optional()
    .isIn(['hi-IN', 'en-IN', 'en-US']).withMessage('language must be a supported locale'),
  handleValidationErrors,
];

// ─── Twilio Call Validation ───────────────────────────────────────────────────

/** Validation rules for POST /api/twilio/schedule-call */
export const validateScheduleCall = [
  body('phoneNumber')
    .trim()
    .notEmpty().withMessage('phoneNumber is required')
    .matches(/^\+?[1-9]\d{7,14}$/).withMessage('phoneNumber must be a valid E.164 number'),
  body('studentName')
    .trim()
    .notEmpty().withMessage('studentName is required')
    .isLength({ max: 100 }).withMessage('studentName must be ≤ 100 characters')
    .escape(),
  body('examType')
    .trim()
    .notEmpty().withMessage('examType is required')
    .isIn(['NEET', 'JEE', 'CUET', 'CAT', 'GATE', 'UPSC'])
    .withMessage('examType must be one of NEET, JEE, CUET, CAT, GATE, UPSC'),
  body('scheduledTime')
    .optional()
    .isISO8601().withMessage('scheduledTime must be a valid ISO 8601 datetime'),
  handleValidationErrors,
];

// ─── Wellness Log Validation ──────────────────────────────────────────────────

/** Validation rules for POST /api/wellness/log */
export const validateWellnessLog = [
  body('mood')
    .notEmpty().withMessage('mood is required')
    .isInt({ min: 1, max: 5 }).withMessage('mood must be an integer 1–5'),
  body('stress')
    .notEmpty().withMessage('stress is required')
    .isInt({ min: 1, max: 10 }).withMessage('stress must be an integer 1–10'),
  body('sleepHours')
    .notEmpty().withMessage('sleepHours is required')
    .isFloat({ min: 0, max: 24 }).withMessage('sleepHours must be between 0 and 24'),
  body('studyHours')
    .notEmpty().withMessage('studyHours is required')
    .isFloat({ min: 0, max: 24 }).withMessage('studyHours must be between 0 and 24'),
  body('triggers')
    .optional()
    .isArray({ max: 10 }).withMessage('triggers must be an array of ≤ 10 items'),
  body('note')
    .optional()
    .trim()
    .isLength({ max: 500 }).withMessage('note must be ≤ 500 characters')
    .escape(),
  body('examType')
    .optional()
    .isIn(['NEET', 'JEE', 'CUET', 'CAT', 'GATE', 'UPSC', ''])
    .withMessage('examType must be one of NEET, JEE, CUET, CAT, GATE, UPSC'),
  handleValidationErrors,
];

// ─── Wellness History Validation ──────────────────────────────────────────────

/** Validation rules for GET /api/wellness/history */
export const validateHistory = [
  query('days')
    .optional()
    .isInt({ min: 1, max: 90 }).withMessage('days must be an integer 1–90'),
  handleValidationErrors,
];

// ─── Journal Entry Validation ─────────────────────────────────────────────────

/** Validation rules for POST /api/wellness/journal */
export const validateJournal = [
  body('wentWell')
    .trim()
    .notEmpty().withMessage('wentWell is required')
    .isLength({ max: 500 }).withMessage('wentWell must be ≤ 500 characters')
    .escape(),
  body('challenge')
    .trim()
    .notEmpty().withMessage('challenge is required')
    .isLength({ max: 500 }).withMessage('challenge must be ≤ 500 characters')
    .escape(),
  body('gratitude')
    .trim()
    .notEmpty().withMessage('gratitude is required')
    .isLength({ max: 300 }).withMessage('gratitude must be ≤ 300 characters')
    .escape(),
  body('freeWrite')
    .optional()
    .trim()
    .isLength({ max: 1000 }).withMessage('freeWrite must be ≤ 1000 characters')
    .escape(),
  handleValidationErrors,
];
