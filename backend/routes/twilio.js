/**
 * @fileoverview Twilio routes for MindMap — outbound wellness call scheduling.
 * Initiates programmatic Twilio calls with a Mitra TwiML response for
 * Indian exam student check-ins.
 */

import { Router } from 'express';
import twilio from 'twilio';
import { validateScheduleCall } from '../middleware/validate.js';

const router = Router();

/**
 * Lazily creates and returns a Twilio client using env credentials.
 * Throws a clear error if credentials are missing so misconfiguration is obvious.
 *
 * @returns {import('twilio').Twilio} Authenticated Twilio client.
 * @throws {Error} If TWILIO_ACCOUNT_SID or TWILIO_AUTH_TOKEN are not set.
 */
function getTwilioClient() {
  const { TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN } = process.env;

  if (!TWILIO_ACCOUNT_SID || !TWILIO_AUTH_TOKEN) {
    throw new Error('Twilio credentials not configured in environment variables');
  }

  return twilio(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN);
}

/**
 * Builds the inline TwiML XML for the wellness check-in call.
 *
 * @param {string} name - Student's name.
 * @param {string} examType - Exam the student is preparing for.
 * @returns {string} TwiML XML string.
 */
function buildWellnessTwiML(name, examType) {
  const VoiceResponse = twilio.twiml.VoiceResponse;
  const twiml = new VoiceResponse();

  // Warm Mitra greeting in Hinglish
  twiml.say(
    {
      language: 'hi-IN',
      voice: 'Google.hi-IN-Standard-A',
    },
    `Namaste ${name}! Main Mitra hun, aapka wellness companion. ` +
    `Aaj aap kaisa feel kar rahe hain? ` +
    `Aapki ${examType} preparation kaisi chal rahi hai?`
  );

  // Brief pause then record a short reply (up to 30s)
  twiml.record({
    maxLength: 30,
    timeout: 5,
    transcribe: false,
    playBeep: true,
  });

  // Goodbye message after recording
  twiml.say(
    { language: 'hi-IN', voice: 'Google.hi-IN-Standard-A' },
    'Shukriya aapka! Apna khayal rakho. Hum fir baat karenge. Best of luck!'
  );

  return twiml.toString();
}

// ─── POST /api/twilio/schedule-call ──────────────────────────────────────────

/**
 * @route   POST /api/twilio/schedule-call
 * @desc    Schedule and initiate an outbound Twilio wellness call for a student.
 * @access  Public
 *
 * @body {{
 *   phoneNumber: string,
 *   studentName: string,
 *   examType: string,
 *   scheduledTime?: string  // ISO 8601, optional — calls immediately if omitted
 * }}
 * @returns {{ callSid: string, status: string, scheduledAt: string }}
 */
router.post('/schedule-call', validateScheduleCall, async (req, res) => {
  try {
    const {
      phoneNumber,
      studentName,
      examType,
      scheduledTime,
    } = req.body;

    const { TWILIO_PHONE_NUMBER } = process.env;

    if (!TWILIO_PHONE_NUMBER) {
      console.error('❌ TWILIO_PHONE_NUMBER not configured');
      return res.status(500).json({
        error: 'Twilio configuration missing',
        message: 'Call service is not configured. Contact support.',
      });
    }

    console.log(`📞 Scheduling wellness call to ${phoneNumber} for ${studentName} (${examType})`);

    const client = getTwilioClient();
    const twimlXml = buildWellnessTwiML(studentName, examType);

    // Determine when to schedule the call
    const scheduledAt = scheduledTime
      ? new Date(scheduledTime).toISOString()
      : new Date().toISOString();

    // Twilio call options
    const callOptions = {
      to: phoneNumber,
      from: TWILIO_PHONE_NUMBER,
      twiml: twimlXml,
      statusCallback: `${process.env.BASE_URL || ''}/api/twilio/call-status`,
      statusCallbackMethod: 'POST',
    };

    // If a future time is requested, use Twilio's scheduled_time parameter
    if (scheduledTime && new Date(scheduledTime) > new Date()) {
      callOptions.scheduleType = 'fixed';
      callOptions.scheduledTime = new Date(scheduledTime).toISOString();
      console.log(`⏰ Call scheduled for: ${scheduledAt}`);
    }

    const call = await client.calls.create(callOptions);

    console.log(`✅ Twilio call initiated — SID: ${call.sid}, status: ${call.status}`);

    return res.status(201).json({
      callSid: call.sid,
      status: call.status,
      scheduledAt,
    });
  } catch (error) {
    console.error('❌ /api/twilio/schedule-call error:', error.message);

    // Differentiate Twilio errors from server errors
    if (error.code) {
      // Twilio error codes are numeric
      return res.status(400).json({
        error: 'Call scheduling failed',
        message: `Twilio error ${error.code}: ${error.message}`,
        twilioCode: error.code,
      });
    }

    return res.status(500).json({
      error: 'Internal server error',
      message: 'Call schedule nahi ho paya. Please try again!',
    });
  }
});

// ─── POST /api/twilio/call-status ─────────────────────────────────────────────

/**
 * @route   POST /api/twilio/call-status
 * @desc    Webhook endpoint for Twilio call status callbacks.
 * @access  Twilio webhook (no validation needed — Twilio signs these)
 *
 * @returns {200} Empty 200 acknowledgement.
 */
router.post('/call-status', (req, res) => {
  const { CallSid, CallStatus, To, Duration } = req.body;
  console.log(`📞 Call status update — SID: ${CallSid}, status: ${CallStatus}, to: ${To}, duration: ${Duration}s`);
  return res.status(200).send('');
});

export default router;
