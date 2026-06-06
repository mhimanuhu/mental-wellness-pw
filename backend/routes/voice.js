/**
 * @fileoverview Voice routes for MindMap — Sarvam AI TTS and STT integration.
 * Provides text-to-speech synthesis and speech-to-text transcription
 * with a Google TTS fallback for resilience.
 */

import { Router } from 'express';
import fetch from 'node-fetch';
import { validateSpeak, validateTranscribe } from '../middleware/validate.js';

const router = Router();

/** Sarvam AI API endpoints */
const SARVAM_TTS_URL = 'https://api.sarvam.ai/text-to-speech';
const SARVAM_STT_URL = 'https://api.sarvam.ai/speech-to-text';

/**
 * Builds the Google TTS fallback URL for Hindi speech synthesis.
 *
 * @param {string} text - Text to convert to speech.
 * @param {string} lang - Target language code (e.g. 'hi', 'en').
 * @returns {string} Google TTS URL.
 */
function buildGoogleTTSFallbackUrl(text, lang = 'hi') {
  const encoded = encodeURIComponent(text.slice(0, 200)); // Google TTS 200-char limit
  return `https://translate.google.com/translate_tts?ie=UTF-8&q=${encoded}&tl=${lang}&client=tw-ob`;
}

/**
 * Maps emotion to Sarvam AI speaker and pitch adjustments.
 *
 * @param {string} emotion - 'calm' or 'cheerful'.
 * @returns {{ speaker: string, pitch: number, pace: number }}
 */
function emotionToVoiceParams(emotion) {
  const map = {
    calm: { speaker: 'meera', pitch: -1, pace: 0.85 },
    cheerful: { speaker: 'meera', pitch: 2, pace: 1.0 },
  };
  return map[emotion] ?? map.calm;
}

// ─── POST /api/voice/speak ────────────────────────────────────────────────────

/**
 * @route   POST /api/voice/speak
 * @desc    Convert text to speech using Sarvam AI TTS (with Google TTS fallback).
 * @access  Public
 *
 * @body {{ text: string, language?: 'hi'|'en', emotion?: 'calm'|'cheerful' }}
 * @returns {{
 *   audioBase64?: string,
 *   fallbackUrl?: string,
 *   provider: 'sarvam'|'google',
 *   mimeType: string
 * }}
 */
router.post('/speak', validateSpeak, async (req, res) => {
  try {
    const { text, language = 'hi', emotion = 'calm' } = req.body;

    console.log(`🔊 TTS request — language: ${language}, emotion: ${emotion}, length: ${text.length} chars`);

    const voiceParams = emotionToVoiceParams(emotion);

    // Map simple language code to BCP-47 for Sarvam
    const targetLangCode = language === 'en' ? 'en-IN' : 'hi-IN';

    const sarvamPayload = {
      inputs: [text],
      target_language_code: targetLangCode,
      speaker: voiceParams.speaker,
      pitch: voiceParams.pitch,
      pace: voiceParams.pace,
      loudness: 1.5,
      speech_sample_rate: 8000,
      enable_preprocessing: true,
      model: 'bulbul:v1',
    };

    // ── Attempt Sarvam AI ──────────────────────────────────────────────────
    try {
      const sarvamRes = await fetch(SARVAM_TTS_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'API-Subscription-Key': process.env.SARVAM_API_KEY,
        },
        body: JSON.stringify(sarvamPayload),
        timeout: 10000,
      });

      if (!sarvamRes.ok) {
        const errText = await sarvamRes.text();
        throw new Error(`Sarvam TTS failed [${sarvamRes.status}]: ${errText}`);
      }

      const sarvamData = await sarvamRes.json();
      // Sarvam returns audios[] array of base64-encoded PCM/WAV strings
      const audioBase64 = sarvamData.audios?.[0] ?? sarvamData.audio;

      if (!audioBase64) {
        throw new Error('Sarvam returned no audio data');
      }

      console.log('✅ Sarvam TTS success');

      return res.status(200).json({
        audioBase64,
        provider: 'sarvam',
        mimeType: 'audio/wav',
      });
    } catch (sarvamError) {
      // ── Fallback to Google TTS ─────────────────────────────────────────
      console.warn(`⚠️ Sarvam TTS failed, falling back to Google TTS: ${sarvamError.message}`);

      const fallbackUrl = buildGoogleTTSFallbackUrl(text, language);

      console.log('✅ Google TTS fallback URL generated');

      return res.status(200).json({
        fallbackUrl,
        provider: 'google',
        mimeType: 'audio/mpeg',
      });
    }
  } catch (error) {
    console.error('❌ /api/voice/speak error:', error.message);
    return res.status(500).json({
      error: 'TTS failed',
      message: 'Voice synthesis abhi available nahi hai. Please try again!',
    });
  }
});

// ─── POST /api/voice/transcribe ───────────────────────────────────────────────

/**
 * @route   POST /api/voice/transcribe
 * @desc    Transcribe audio (base64) to text using Sarvam AI STT.
 * @access  Public
 *
 * @body {{ audioBase64: string, language?: string }}
 * @returns {{ transcript: string, confidence: number }}
 */
router.post('/transcribe', validateTranscribe, async (req, res) => {
  try {
    const { audioBase64, language = 'hi-IN' } = req.body;

    console.log(`🎤 STT request — language: ${language}, audio size: ~${Math.round(audioBase64.length * 0.75 / 1024)} KB`);

    // Convert base64 to Buffer and create form-data style binary upload
    const audioBuffer = Buffer.from(audioBase64, 'base64');

    // Sarvam STT expects multipart/form-data with an audio file field
    // Using a manual boundary-based multipart body for node-fetch compatibility
    const boundary = `----MindMapBoundary${Date.now()}`;
    const filename = 'audio.wav';

    const multipartBody = Buffer.concat([
      Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="${filename}"\r\nContent-Type: audio/wav\r\n\r\n`),
      audioBuffer,
      Buffer.from(`\r\n--${boundary}\r\nContent-Disposition: form-data; name="language_code"\r\n\r\n${language}\r\n`),
      Buffer.from(`--${boundary}--\r\n`),
    ]);

    const sarvamRes = await fetch(SARVAM_STT_URL, {
      method: 'POST',
      headers: {
        'Content-Type': `multipart/form-data; boundary=${boundary}`,
        'API-Subscription-Key': process.env.SARVAM_API_KEY,
        'Content-Length': multipartBody.length,
      },
      body: multipartBody,
      timeout: 15000,
    });

    if (!sarvamRes.ok) {
      const errText = await sarvamRes.text();
      console.error(`❌ Sarvam STT error [${sarvamRes.status}]:`, errText);
      return res.status(502).json({
        error: 'STT service unavailable',
        message: 'Voice transcription abhi kaam nahi kar raha. Please type instead!',
      });
    }

    const sarvamData = await sarvamRes.json();

    // Sarvam STT response shape: { transcript: string, language_code: string }
    const transcript = sarvamData.transcript ?? sarvamData.text ?? '';
    const confidence = sarvamData.confidence ?? 0.85;

    console.log(`✅ STT success — transcript: "${transcript.slice(0, 50)}..." confidence: ${confidence}`);

    return res.status(200).json({ transcript, confidence });
  } catch (error) {
    console.error('❌ /api/voice/transcribe error:', error.message);
    return res.status(500).json({
      error: 'Transcription failed',
      message: 'Voice recognition abhi available nahi hai. Please try again!',
    });
  }
});

export default router;
