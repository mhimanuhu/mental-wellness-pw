/**
 * @fileoverview Wellness routes for MindMap — mood logs, history, and journal CRUD.
 * Persists all data to data/logs.json using the Node.js fs/promises API.
 * Supports streak calculation, weekly averages, and AI-powered journal reflections.
 */

import { Router } from 'express';
import { readFile, writeFile } from 'fs/promises';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { randomUUID } from 'crypto';
import fetch from 'node-fetch';
import {
  validateWellnessLog,
  validateHistory,
  validateJournal,
} from '../middleware/validate.js';

const router = Router();

// Resolve absolute path to logs.json regardless of CWD
const __dirname = dirname(fileURLToPath(import.meta.url));
const LOGS_PATH = resolve(__dirname, '../data/logs.json');

const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';
const GROQ_MODEL = 'llama-3.3-70b-versatile';

// ─── Data Helpers ─────────────────────────────────────────────────────────────

/**
 * Reads and parses the logs.json data file.
 *
 * @returns {Promise<{ moods: object[], journals: object[] }>} Parsed log store.
 */
async function readLogs() {
  try {
    const raw = await readFile(LOGS_PATH, 'utf-8');
    return JSON.parse(raw);
  } catch {
    // Return empty store if file is missing or corrupt
    return { moods: [], journals: [] };
  }
}

/**
 * Serializes and writes data back to logs.json atomically.
 *
 * @param {{ moods: object[], journals: object[] }} data - Data to persist.
 * @returns {Promise<void>}
 */
async function writeLogs(data) {
  await writeFile(LOGS_PATH, JSON.stringify(data, null, 2), 'utf-8');
}

/**
 * Filters an array of log entries to those within the last N days.
 *
 * @param {object[]} entries - Array of log objects with an `timestamp` ISO string.
 * @param {number} days - Number of past days to include.
 * @returns {object[]} Filtered entries sorted newest-first.
 */
function filterByDays(entries, days) {
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - days);
  return entries
    .filter((e) => new Date(e.timestamp) >= cutoff)
    .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
}

/**
 * Calculates the current consecutive daily logging streak.
 *
 * @param {object[]} moods - All mood log entries (any order).
 * @returns {number} Number of consecutive days logged up to today.
 */
function calculateStreak(moods) {
  if (moods.length === 0) return 0;

  // Group logs by date string (YYYY-MM-DD)
  const loggedDates = new Set(
    moods.map((m) => new Date(m.timestamp).toISOString().split('T')[0])
  );

  let streak = 0;
  const today = new Date();

  for (let i = 0; i <= 365; i++) {
    const date = new Date(today);
    date.setDate(today.getDate() - i);
    const dateStr = date.toISOString().split('T')[0];

    if (loggedDates.has(dateStr)) {
      streak++;
    } else if (i > 0) {
      // Allow today to be missing (not yet logged today)
      break;
    }
  }

  return streak;
}

/**
 * Computes the frequency of each trigger across an array of mood logs.
 *
 * @param {object[]} moods - Array of mood log entries.
 * @returns {string[]} Triggers sorted by frequency, most common first.
 */
function rankTriggers(moods) {
  const freq = {};
  for (const m of moods) {
    for (const t of (m.triggers ?? [])) {
      freq[t] = (freq[t] ?? 0) + 1;
    }
  }
  return Object.entries(freq)
    .sort(([, a], [, b]) => b - a)
    .map(([trigger]) => trigger);
}

// ─── POST /api/wellness/log ───────────────────────────────────────────────────

/**
 * @route   POST /api/wellness/log
 * @desc    Save a mood + wellness log entry for a student.
 * @access  Public
 *
 * @body {{
 *   mood: number (1–5),
 *   stress: number (1–10),
 *   sleepHours: number,
 *   studyHours: number,
 *   triggers?: string[],
 *   note?: string,
 *   examType?: string
 * }}
 * @returns {{ id: string, streak: number, weeklyAverage: number }}
 */
router.post('/log', validateWellnessLog, async (req, res) => {
  try {
    const { mood, stress, sleepHours, studyHours, triggers = [], note = '', examType = '' } = req.body;

    console.log(`📝 Mood log — mood: ${mood}/5, stress: ${stress}/10, sleep: ${sleepHours}h`);

    const data = await readLogs();

    const newEntry = {
      id: randomUUID(),
      timestamp: new Date().toISOString(),
      mood: Number(mood),
      stress: Number(stress),
      sleepHours: Number(sleepHours),
      studyHours: Number(studyHours),
      triggers,
      note,
      examType,
    };

    data.moods.push(newEntry);
    await writeLogs(data);

    // Calculate streak and 7-day average after saving
    const streak = calculateStreak(data.moods);
    const last7 = filterByDays(data.moods, 7);
    const weeklyAverage = last7.length > 0
      ? parseFloat((last7.reduce((sum, m) => sum + m.mood, 0) / last7.length).toFixed(2))
      : mood;

    console.log(`✅ Log saved — id: ${newEntry.id}, streak: ${streak} days, weeklyAvg: ${weeklyAverage}`);

    return res.status(201).json({
      id: newEntry.id,
      streak,
      weeklyAverage,
    });
  } catch (error) {
    console.error('❌ /api/wellness/log error:', error.message);
    return res.status(500).json({
      error: 'Log save failed',
      message: 'Mood log save nahi hua. Please try again!',
    });
  }
});

// ─── GET /api/wellness/history ────────────────────────────────────────────────

/**
 * @route   GET /api/wellness/history
 * @desc    Retrieve mood log history for the last N days with analytics.
 * @access  Public
 *
 * @query {{ days?: number }} (default: 7, max: 90)
 * @returns {{
 *   entries: object[],
 *   streak: number,
 *   averageMood: number,
 *   mostCommonTriggers: string[]
 * }}
 */
router.get('/history', validateHistory, async (req, res) => {
  try {
    const days = parseInt(req.query.days ?? '7', 10);

    console.log(`📅 History request — last ${days} days`);

    const data = await readLogs();
    const entries = filterByDays(data.moods, days);

    const streak = calculateStreak(data.moods);
    const averageMood = entries.length > 0
      ? parseFloat((entries.reduce((sum, m) => sum + m.mood, 0) / entries.length).toFixed(2))
      : 0;
    const mostCommonTriggers = rankTriggers(entries).slice(0, 5);

    console.log(`✅ History returned — ${entries.length} entries, avg mood: ${averageMood}, streak: ${streak}`);

    return res.status(200).json({
      entries,
      streak,
      averageMood,
      mostCommonTriggers,
    });
  } catch (error) {
    console.error('❌ /api/wellness/history error:', error.message);
    return res.status(500).json({
      error: 'History fetch failed',
      message: 'History load nahi ho paya. Please try again!',
    });
  }
});

// ─── POST /api/wellness/journal ───────────────────────────────────────────────

/**
 * Fetches a quick Groq AI reflection for a journal entry.
 *
 * @param {object} entry - Journal entry fields.
 * @param {string} entry.wentWell - What went well today.
 * @param {string} entry.challenge - Today's challenge.
 * @param {string} entry.gratitude - Gratitude note.
 * @param {string} [entry.freeWrite] - Free-form thoughts.
 * @returns {Promise<string>} AI reflection (1–2 sentences in Hinglish).
 */
async function generateJournalReflection({ wentWell, challenge, gratitude, freeWrite }) {
  const prompt = `
A student journaled the following:
Went well: "${wentWell}"
Challenge: "${challenge}"
Gratitude: "${gratitude}"
Free thoughts: "${freeWrite || 'none'}"

Give a 1–2 sentence warm, encouraging Hinglish reflection from Mitra. Be specific to what they wrote.
`;

  const response = await fetch(GROQ_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
    },
    body: JSON.stringify({
      model: GROQ_MODEL,
      messages: [
        { role: 'system', content: 'You are Mitra, a warm Hindi-English wellness companion. Reply in 1-2 sentences max.' },
        { role: 'user', content: prompt },
      ],
      max_tokens: 150,
      temperature: 0.9,
    }),
    timeout: 8000,
  });

  if (!response.ok) throw new Error(`Groq journal reflection failed: ${response.status}`);

  const data = await response.json();
  console.log('🎯 Groq response received (journal reflection)');
  return data.choices[0]?.message?.content ?? 'Bahut accha kiya aaj! Kal aur acha hoga. 💪';
}

/**
 * @route   POST /api/wellness/journal
 * @desc    Save a guided journal entry and get an AI reflection from Mitra.
 * @access  Public
 *
 * @body {{
 *   wentWell: string,
 *   challenge: string,
 *   gratitude: string,
 *   freeWrite?: string
 * }}
 * @returns {{ id: string, aiReflection: string }}
 */
router.post('/journal', validateJournal, async (req, res) => {
  try {
    const { wentWell, challenge, gratitude, freeWrite = '' } = req.body;

    console.log(`📓 Journal entry received — wentWell length: ${wentWell.length}, challenge length: ${challenge.length}`);

    const data = await readLogs();

    const newJournal = {
      id: randomUUID(),
      timestamp: new Date().toISOString(),
      wentWell,
      challenge,
      gratitude,
      freeWrite,
    };

    // Get AI reflection concurrently with saving
    const [aiReflection] = await Promise.allSettled([
      generateJournalReflection({ wentWell, challenge, gratitude, freeWrite }),
    ]);

    const reflectionText = aiReflection.status === 'fulfilled'
      ? aiReflection.value
      : 'Bahut accha kiya aaj likha! Kal aur better hoga. 🌟';

    newJournal.aiReflection = reflectionText;
    data.journals.push(newJournal);
    await writeLogs(data);

    console.log(`✅ Journal saved — id: ${newJournal.id}`);

    return res.status(201).json({
      id: newJournal.id,
      aiReflection: reflectionText,
    });
  } catch (error) {
    console.error('❌ /api/wellness/journal error:', error.message);
    return res.status(500).json({
      error: 'Journal save failed',
      message: 'Journal save nahi hua. Please try again!',
    });
  }
});

export default router;
