/**
 * @fileoverview Groq AI routes for MindMap wellness chat and pattern analysis.
 * Handles conversational support via Mitra persona and weekly mood analysis.
 */

import { Router } from 'express';
import fetch from 'node-fetch';
import rateLimit from 'express-rate-limit';
import { validateChat, validateAnalyze } from '../middleware/validate.js';

const router = Router();

/** Base URL for the Groq API */
const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';

/** Groq model to use for all requests */
const GROQ_MODEL = 'llama-3.3-70b-versatile';

/**
 * Mitra system prompt — hardcoded persona for Indian exam wellness companion.
 * @type {string}
 */
const MITRA_SYSTEM_PROMPT = `You are Mitra (मित्र), a compassionate AI wellness companion for Indian students preparing for NEET, JEE, CUET, CAT, GATE, UPSC. You deeply understand rank anxiety, parental pressure, peer comparison, and the unique stress of Indian competitive exams. Respond in a warm mix of Hindi and English (Hinglish) — natural, like a supportive friend, not a textbook. Use phrases like 'arre yaar', 'suno', 'bilkul sahi'. Give practical, actionable advice. Max 3 sentences. End with one question to keep them talking.`;

/**
 * Rate limiter: max 10 requests per minute per IP for AI endpoints.
 */
const aiRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Too many requests',
    message: 'Thoda rest karo yaar! AI limit reached. Try again in a minute.',
  },
});

/**
 * Calls the Groq API with the given messages array.
 *
 * @param {Array<{role: string, content: string}>} messages - Chat messages to send.
 * @param {number} [maxTokens=400] - Maximum tokens for the response.
 * @returns {Promise<string>} The assistant reply content.
 * @throws {Error} If the Groq API call fails.
 */
async function callGroq(messages, maxTokens = 400) {
  const response = await fetch(GROQ_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
    },
    body: JSON.stringify({
      model: GROQ_MODEL,
      messages,
      max_tokens: maxTokens,
      temperature: 0.8,
    }),
  });

  if (!response.ok) {
    const errorBody = await response.text();
    console.error('❌ Groq API error:', response.status, errorBody);
    throw new Error(`Groq API responded with status ${response.status}`);
  }

  const data = await response.json();
  console.log('🎯 Groq response received');
  return data.choices[0]?.message?.content ?? '';
}

/**
 * Extracts suggested actions from Mitra's reply using simple keyword heuristics.
 *
 * @param {string} reply - The raw reply string from Mitra.
 * @returns {string[]} Array of up to 3 suggested action strings.
 */
function extractSuggestedActions(reply) {
  const actions = [];

  if (/breath|pranayam|meditation|mindful/i.test(reply)) {
    actions.push('Try a 5-minute breathing exercise');
  }
  if (/break|rest|walk|bahar|outside/i.test(reply)) {
    actions.push('Take a short study break — go for a 10-minute walk');
  }
  if (/sleep|so ja|neend/i.test(reply)) {
    actions.push('Prioritize 7–8 hours of sleep tonight');
  }
  if (/journal|likh|write/i.test(reply)) {
    actions.push('Write 3 things you are grateful for today');
  }
  if (/revision|practice|mock|test/i.test(reply)) {
    actions.push('Do a quick 20-minute focused revision session');
  }

  // Always suggest talking to someone if no specific actions found
  if (actions.length === 0) {
    actions.push('Share how you feel with a trusted friend or family member');
    actions.push('Set small, achievable study goals for today');
  }

  return actions.slice(0, 3);
}

// ─── POST /api/ai/chat ────────────────────────────────────────────────────────

/**
 * @route   POST /api/ai/chat
 * @desc    Chat with Mitra — the AI wellness companion for exam students.
 * @access  Public
 *
 * @body {{ message: string, context?: string, examType?: string, moodHistory?: Array }}
 * @returns {{ reply: string, suggestedActions: string[] }}
 */
router.post('/chat', aiRateLimiter, validateChat, async (req, res) => {
  try {
    const { message, context, examType, moodHistory = [] } = req.body;

    console.log(`💬 Chat request — examType: ${examType || 'general'}, mood history entries: ${moodHistory.length}`);

    // Build a context-enriched system prompt
    let enrichedSystem = MITRA_SYSTEM_PROMPT;
    if (examType) {
      enrichedSystem += ` The student is preparing for ${examType}.`;
    }
    if (moodHistory.length > 0) {
      const recentMoods = moodHistory.slice(-3).join(', ');
      enrichedSystem += ` Their recent mood ratings (1–5): ${recentMoods}.`;
    }

    const messages = [
      { role: 'system', content: enrichedSystem },
      ...(context ? [{ role: 'assistant', content: context }] : []),
      { role: 'user', content: message },
    ];

    const reply = await callGroq(messages, 400);
    const suggestedActions = extractSuggestedActions(reply);

    console.log(`✅ Chat reply generated (${reply.length} chars)`);

    return res.status(200).json({ reply, suggestedActions });
  } catch (error) {
    console.error('❌ /api/ai/chat error:', error.message);
    return res.status(500).json({
      error: 'AI chat failed',
      message: 'Mitra abhi available nahi hai. Please try again!',
    });
  }
});

// ─── POST /api/ai/analyze ─────────────────────────────────────────────────────

/**
 * @route   POST /api/ai/analyze
 * @desc    Analyze a student's weekly mood data, journal entries, and triggers.
 * @access  Public
 *
 * @body {{ weeklyMoodData: number[], journalEntries?: string[], triggers?: string[] }}
 * @returns {{
 *   patternSummary: string,
 *   riskLevel: 'low'|'medium'|'high',
 *   topTriggers: string[],
 *   weeklyScore: number,
 *   recommendations: string[]
 * }}
 */
router.post('/analyze', aiRateLimiter, validateAnalyze, async (req, res) => {
  try {
    const { weeklyMoodData, journalEntries = [], triggers = [] } = req.body;

    console.log(`📊 Analyze request — ${weeklyMoodData.length} mood data points, ${triggers.length} triggers`);

    // Calculate weeklyScore locally so we can include it in the prompt
    const avgMood = weeklyMoodData.reduce((sum, m) => sum + Number(m), 0) / weeklyMoodData.length;
    const weeklyScore = Math.round((avgMood / 5) * 100);

    const analysisPrompt = `
You are a clinical mental wellness analyst for Indian competitive exam students.
Analyze the following data and respond ONLY with valid JSON matching this exact schema:
{
  "patternSummary": "2-3 sentence summary in Hinglish",
  "riskLevel": "low" | "medium" | "high",
  "topTriggers": ["trigger1", "trigger2", "trigger3"],
  "recommendations": ["rec1", "rec2", "rec3"]
}

Weekly mood scores (1–5 scale): ${JSON.stringify(weeklyMoodData)}
Weekly wellness score (0–100): ${weeklyScore}
Self-reported triggers: ${JSON.stringify(triggers)}
Journal themes: ${journalEntries.slice(0, 3).join(' | ')}

Risk level guide:
- low: avg mood ≥ 3.5, no critical stress markers
- medium: avg mood 2.5–3.4 OR recurring triggers
- high: avg mood < 2.5 OR mentions of hopelessness/extreme pressure

Return ONLY the JSON object, no other text.
`;

    const messages = [
      { role: 'system', content: 'You are a JSON-only mental wellness pattern analyzer. Return only valid JSON.' },
      { role: 'user', content: analysisPrompt },
    ];

    const rawReply = await callGroq(messages, 600);

    // Safely parse JSON — Groq sometimes wraps in code fences
    let parsed;
    try {
      const cleaned = rawReply.replace(/```json|```/g, '').trim();
      parsed = JSON.parse(cleaned);
    } catch {
      console.warn('⚠️ Failed to parse Groq JSON, using fallback');
      parsed = {
        patternSummary: 'Is week ka data dekha. Thodi fluctuation hai moods mein.',
        riskLevel: weeklyScore < 40 ? 'high' : weeklyScore < 60 ? 'medium' : 'low',
        topTriggers: triggers.slice(0, 3),
        recommendations: [
          'Daily 10-minute meditation start karo',
          'Study breaks properly lo — Pomodoro technique try karo',
          'Apne closest friend ya family se baat karo',
        ],
      };
    }

    console.log(`✅ Analysis complete — riskLevel: ${parsed.riskLevel}, weeklyScore: ${weeklyScore}`);

    return res.status(200).json({
      patternSummary: parsed.patternSummary,
      riskLevel: parsed.riskLevel,
      topTriggers: parsed.topTriggers ?? [],
      weeklyScore,
      recommendations: parsed.recommendations ?? [],
    });
  } catch (error) {
    console.error('❌ /api/ai/analyze error:', error.message);
    return res.status(500).json({
      error: 'Analysis failed',
      message: 'Pattern analysis abhi available nahi hai. Please try again!',
    });
  }
});

export default router;
