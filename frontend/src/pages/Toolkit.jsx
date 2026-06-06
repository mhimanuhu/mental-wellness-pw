/** @fileoverview Toolkit — Breathing exercise, Pomodoro, Affirmations, SOS */
import { useState, useEffect, useRef, useCallback } from 'react';
import { useApp } from '../context/AppContext';
import { apiPost } from '../hooks/useApi';
import { useVoice } from '../hooks/useVoice';
import './Toolkit.css';

// ── Breathing Tool ────────────────────────────────────────────────────────────
function BreathingTool() {
  const PHASES = [
    { name: 'Saans lo...', duration: 4, hint: 'नाक से सांस लो', phase: 'inhale' },
    { name: 'Rokho...', duration: 7, hint: 'सांस को रोको', phase: 'hold' },
    { name: 'Choddo...', duration: 8, hint: 'मुंह से छोड़ो', phase: 'exhale' },
  ];
  const [active, setActive] = useState(false);
  const [phaseIdx, setPhaseIdx] = useState(0);
  const [count, setCount] = useState(PHASES[0].duration);
  const [sessions, setSessions] = useState(0);
  const timerRef = useRef(null);

  const stop = useCallback(() => {
    clearInterval(timerRef.current);
    setActive(false);
    setPhaseIdx(0);
    setCount(PHASES[0].duration);
  }, []);

  const start = useCallback(() => {
    setActive(true);
    let idx = 0;
    let remaining = PHASES[0].duration;

    timerRef.current = setInterval(() => {
      remaining -= 1;
      setCount(remaining);
      if (remaining <= 0) {
        idx = (idx + 1) % PHASES.length;
        if (idx === 0) setSessions(s => s + 1);
        setPhaseIdx(idx);
        remaining = PHASES[idx].duration;
        setCount(remaining);
      }
    }, 1000);
  }, []);

  useEffect(() => () => clearInterval(timerRef.current), []);

  const current = PHASES[phaseIdx];
  const progress = active ? (current.duration - count) / current.duration : 0;

  return (
    <div className="tool-card glass-card">
      <div className="tool-header">
        <span className="tool-icon">🫁</span>
        <div>
          <h3>4-7-8 Breathing</h3>
          <p className="text-sm text-muted">Stress ke liye sabse acchi technique</p>
        </div>
        <span className="sessions-badge">✓ {sessions}</span>
      </div>

      <div className="breathe-container">
        <div
          className={`breathe-circle ${active ? current.phase : ''}`}
          aria-live="polite"
          aria-label={active ? `${current.name} ${count} seconds` : 'Start breathing exercise'}
        >
          {active ? (
            <>
              <div className="breathe-count">{count}</div>
              <div className="breathe-phase devanagari">{current.name}</div>
            </>
          ) : (
            <div className="breathe-idle">🧘</div>
          )}
        </div>
        {active && <p className="breathe-hint devanagari text-muted text-center">{current.hint}</p>}
      </div>

      <div className="flex gap-3 justify-center">
        {!active
          ? <button className="btn btn-accent btn-lg" onClick={start} aria-label="Start breathing exercise">Shuru Karo ▶</button>
          : <button className="btn btn-ghost" onClick={stop} aria-label="Stop breathing exercise">Rokho ⏹</button>
        }
      </div>
    </div>
  );
}

// ── Pomodoro Timer ────────────────────────────────────────────────────────────
const BREAK_MSGS = [
  'Sharma ji ki ladki toh break nahi leti — but you should! 😄',
  'Arre yaar, 5 minute ka break leke fresh ho jao! ☕',
  'Brain ko bhi rest chahiye, just like your phone! 🔋',
  'Paani piyo, stretch karo — phir focus hoga! 💧',
];

function PomodoroTool() {
  const [mode, setMode] = useState('study'); // 'study' | 'break'
  const [duration, setDuration] = useState(25);
  const [remaining, setRemaining] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [cycles, setCycles] = useState(0);
  const [breakMsg, setBreakMsg] = useState('');
  const timerRef = useRef(null);
  const { addToast } = useApp();

  const formatTime = (s) => `${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`;

  const switchMode = useCallback((newMode) => {
    clearInterval(timerRef.current);
    setRunning(false);
    setMode(newMode);
    const mins = newMode === 'study' ? duration : 5;
    setRemaining(mins * 60);
    if (newMode === 'break') {
      setBreakMsg(BREAK_MSGS[Math.floor(Math.random() * BREAK_MSGS.length)]);
    }
  }, [duration]);

  const toggle = () => {
    if (running) {
      clearInterval(timerRef.current);
      setRunning(false);
    } else {
      setRunning(true);
      timerRef.current = setInterval(() => {
        setRemaining(r => {
          if (r <= 1) {
            clearInterval(timerRef.current);
            setRunning(false);
            if (mode === 'study') { setCycles(c => c + 1); switchMode('break'); addToast('🎉 Study session complete! Break lo!', 'success'); }
            else { switchMode('study'); addToast('⏰ Break khatam! Wapas padhai!', 'info'); }
            return 0;
          }
          return r - 1;
        });
      }, 1000);
    }
  };

  useEffect(() => () => clearInterval(timerRef.current), []);

  const pct = mode === 'study' ? (remaining / (duration * 60)) : (remaining / 300);
  const color = mode === 'study' ? 'var(--primary)' : 'var(--accent)';

  return (
    <div className="tool-card glass-card">
      <div className="tool-header">
        <span className="tool-icon">⏱️</span>
        <div>
          <h3>Pomodoro Timer</h3>
          <p className="text-sm text-muted">Focus sessions — {cycles} completed</p>
        </div>
        <div className="flex gap-2">
          <button className={`mode-btn ${mode==='study'?'active':''}`} onClick={() => switchMode('study')}>📚 Study</button>
          <button className={`mode-btn ${mode==='break'?'active':''}`} onClick={() => switchMode('break')}>☕ Break</button>
        </div>
      </div>

      <div className="pomo-display" style={{ '--pomo-color': color }}>
        <svg viewBox="0 0 120 120" className="pomo-ring">
          <circle cx="60" cy="60" r="54" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="8"/>
          <circle cx="60" cy="60" r="54" fill="none" stroke={color} strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={`${2*Math.PI*54}`}
            strokeDashoffset={`${2*Math.PI*54*(1-pct)}`}
            style={{ transform:'rotate(-90deg)', transformOrigin:'center', transition:'stroke-dashoffset 1s linear' }}
          />
        </svg>
        <div className="pomo-time" style={{ color }}>{formatTime(remaining)}</div>
        <div className="pomo-mode text-sm text-muted">{mode === 'study' ? 'Study Session' : 'Break Time ☕'}</div>
      </div>

      {mode === 'break' && breakMsg && (
        <p className="break-msg text-center text-sm">{breakMsg}</p>
      )}

      <div className="flex gap-3 justify-center items-center">
        <select
          className="input"
          style={{ width: 'auto' }}
          value={duration}
          onChange={e => { setDuration(Number(e.target.value)); if(!running && mode==='study') setRemaining(Number(e.target.value)*60); }}
          aria-label="Study duration"
        >
          <option value={25}>25 min (Classic)</option>
          <option value={45}>45 min (Deep Study)</option>
          <option value={50}>50 min (Long)</option>
        </select>
        <button className="btn btn-primary btn-lg" onClick={toggle} aria-label={running?'Pause timer':'Start timer'}>
          {running ? '⏸ Pause' : '▶ Start'}
        </button>
      </div>
    </div>
  );
}

// ── Affirmation Generator ─────────────────────────────────────────────────────
function AffirmationTool() {
  const { settings } = useApp();
  const { speak, isSpeaking } = useVoice();
  const [affirmation, setAffirmation] = useState('');
  const [loading, setLoading] = useState(false);

  const generate = async () => {
    setLoading(true);
    try {
      const res = await apiPost('/ai/chat', {
        message: `Give me one powerful, short affirmation in Hinglish specifically for ${settings.examType || 'competitive exam'} students. Make it emotionally uplifting, use Hindi and English mix. Just the affirmation text, nothing else, max 2 lines.`,
        examType: settings.examType,
      });
      setAffirmation(res.reply);
      speak(res.reply, 'hi', 'cheerful');
    } catch {
      setAffirmation('Aap kar sakte ho! Hard work kabhi bekar nahi jaata. 💪');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="tool-card glass-card affirmation-card">
      <div className="tool-header">
        <span className="tool-icon">⚡</span>
        <div>
          <h3>Affirmation Generator</h3>
          <p className="text-sm text-muted">Ek boost chahiye? Let's go! 🚀</p>
        </div>
        {isSpeaking && (
          <div className="sound-wave" aria-label="Speaking">
            <span/><span/><span/><span/><span/>
          </div>
        )}
      </div>

      {affirmation && (
        <div className="affirmation-text animate-bounce-in devanagari" aria-live="polite">
          "{affirmation}"
        </div>
      )}

      {!affirmation && !loading && (
        <div className="affirmation-placeholder">
          <span style={{ fontSize: '3rem' }}>✨</span>
          <p className="text-muted devanagari">Button dabaao, boost milega!</p>
        </div>
      )}

      <button
        className="btn btn-accent btn-lg"
        onClick={generate}
        disabled={loading}
        aria-label="Generate affirmation"
      >
        {loading ? '⏳ Generating…' : '⚡ Mujhe Boost Do!'}
      </button>
    </div>
  );
}

// ── SOS / Emergency ───────────────────────────────────────────────────────────
function SOSTool() {
  const { settings, addToast } = useApp();
  const [showCall, setShowCall] = useState(false);
  const [phone, setPhone] = useState(settings.phone || '');
  const [scheduling, setScheduling] = useState(false);
  const [showGrounding, setShowGrounding] = useState(false);

  const GROUNDING = [
    { num: 5, sense: '👁️ Dekho', desc: '5 cheezein jo aap dekh sakte ho' },
    { num: 4, sense: '🤲 Chhuo', desc: '4 cheezein jo aap touch kar sakte ho' },
    { num: 3, sense: '👂 Suno', desc: '3 aawazein jo aap sun sakte ho' },
    { num: 2, sense: '👃 Sungho', desc: '2 smells jo aap feel kar sakte ho' },
    { num: 1, sense: '👅 Taste', desc: '1 taste jo aap feel kar sakte ho' },
  ];

  const scheduleCall = async () => {
    if (!phone) { addToast('Phone number dalo pehle!', 'warning'); return; }
    setScheduling(true);
    try {
      await apiPost('/twilio/schedule-call', {
        phoneNumber: phone.startsWith('+') ? phone : `+91${phone}`,
        studentName: settings.name || 'Student',
        examType: settings.examType || 'exam',
      });
      addToast('Mitra aapko call karega! 📞', 'success');
      setShowCall(false);
    } catch (err) {
      addToast('Call schedule nahi ho paya. Try again!', 'error');
    } finally {
      setScheduling(false);
    }
  };

  return (
    <div className="tool-card glass-card sos-card">
      <div className="tool-header">
        <span className="tool-icon">🆘</span>
        <div>
          <h3>Emergency Support</h3>
          <p className="text-sm" style={{ color: 'var(--danger)' }}>Aap akele nahi ho 💙</p>
        </div>
      </div>

      <div className="helplines">
        <div className="helpline-item">
          <span>📞 iCall Helpline</span>
          <a href="tel:9152987821" className="btn btn-ghost btn-sm">9152987821</a>
        </div>
        <div className="helpline-item">
          <span>💙 Vandrevala Foundation</span>
          <a href="tel:18602662345" className="btn btn-ghost btn-sm">1860-2662-345</a>
        </div>
      </div>

      <button
        className="btn btn-ghost"
        onClick={() => setShowGrounding(!showGrounding)}
        aria-expanded={showGrounding}
        aria-controls="grounding-steps"
      >
        🧘 5-4-3-2-1 Grounding Technique
      </button>

      {showGrounding && (
        <div id="grounding-steps" className="grounding-steps animate-fade-up">
          {GROUNDING.map(g => (
            <div key={g.num} className="grounding-item">
              <span className="grounding-num">{g.num}</span>
              <div>
                <div className="font-semibold">{g.sense}</div>
                <div className="text-sm text-muted">{g.desc}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      <button
        className="btn btn-danger btn-lg"
        onClick={() => setShowCall(!showCall)}
        aria-expanded={showCall}
      >
        📞 Mitra Call Schedule Karo
      </button>

      {showCall && (
        <div className="call-form animate-fade-up">
          <label className="label" htmlFor="sos-phone">Aapka phone number</label>
          <input
            id="sos-phone"
            type="tel"
            className="input"
            placeholder="+91 99XXXXXXXX"
            value={phone}
            onChange={e => setPhone(e.target.value)}
            aria-label="Phone number for wellness call"
          />
          <button
            className="btn btn-danger"
            onClick={scheduleCall}
            disabled={scheduling || !phone}
          >
            {scheduling ? '⏳ Scheduling…' : '📞 Call Book Karo'}
          </button>
        </div>
      )}
    </div>
  );
}

// ── Main Toolkit Page ─────────────────────────────────────────────────────────
export default function Toolkit() {
  return (
    <div className="toolkit-page animate-fade-up">
      <div className="section-header">
        <h1>🧰 Coping Toolkit</h1>
        <p>Stress manage karne ke liye powerful tools</p>
      </div>
      <div className="toolkit-grid">
        <BreathingTool />
        <PomodoroTool />
        <AffirmationTool />
        <SOSTool />
      </div>
    </div>
  );
}
