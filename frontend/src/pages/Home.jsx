/** @fileoverview Home — Daily Check-in page */
import { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { apiPost, apiGet } from '../hooks/useApi';
import { getGreeting, MOODS, EXAM_TYPES, TRIGGERS, stressColor, spawnConfetti } from '../utils/helpers';
import './Home.css';

export default function Home() {
  const { settings, addToast } = useApp();
  const { text: greetText, sub: greetSub } = getGreeting();

  const [mood, setMood] = useState(null);
  const [stress, setStress] = useState(5);
  const [sleepHours, setSleepHours] = useState(7);
  const [studyHours, setStudyHours] = useState(6);
  const [examType, setExamType] = useState(settings.examType || 'JEE');
  const [triggers, setTriggers] = useState([]);
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(false);
  const [streak, setStreak] = useState(0);
  const [weeklyAvg, setWeeklyAvg] = useState(0);
  const [submitted, setSubmitted] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(true);

  useEffect(() => {
    apiGet('/wellness/history', { days: 7 })
      .then(d => { setStreak(d.streak || 0); setWeeklyAvg(d.averageMood || 0); })
      .catch(() => {})
      .finally(() => setHistoryLoading(false));
  }, []);

  const toggleTrigger = (id) => {
    setTriggers(prev => prev.includes(id) ? prev.filter(t => t !== id) : [...prev, id]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!mood) { addToast('Pehle apna mood select karo! 😊', 'warning'); return; }
    setLoading(true);
    try {
      const data = await apiPost('/wellness/log', {
        mood, stress, sleepHours, studyHours, triggers, note, examType,
      });
      const newStreak = data.streak || 0;
      setStreak(newStreak);
      setWeeklyAvg(data.weeklyAverage || 0);
      setSubmitted(true);

      if (newStreak >= 3) { spawnConfetti(80); }
      addToast(`Log saved! 🔥 ${newStreak} day streak!`, 'success');
    } catch (err) {
      addToast(err.message || 'Log save nahi hua. Backend check karo!', 'error');
    } finally {
      setLoading(false);
    }
  };

  if (submitted) {
    return (
      <div className="home-success animate-fade-up">
        <div className="success-emoji animate-bounce-in">
          {MOODS.find(m => m.value === mood)?.emoji || '😊'}
        </div>
        <h2>Log ho gaya! 🎉</h2>
        <p className="text-secondary">Bahut accha kiya. Aaj ka wellness log save ho gaya.</p>

        <div className="stats-row">
          <div className="stat-pill">
            <span className="stat-value text-warning">🔥 {streak}</span>
            <span className="text-muted text-sm">Day Streak</span>
          </div>
          <div className="stat-pill">
            <span className="stat-value text-accent">⭐ {weeklyAvg.toFixed(1)}</span>
            <span className="text-muted text-sm">Weekly Avg</span>
          </div>
        </div>

        {streak === 3 && <div className="milestone-badge animate-bounce-in">🏅 3-Day Milestone!</div>}
        {streak === 7 && <div className="milestone-badge animate-bounce-in">🥇 7-Day Hero!</div>}
        {streak === 14 && <div className="milestone-badge animate-bounce-in">🏆 14-Day Champion!</div>}

        <button className="btn btn-ghost mt-6" onClick={() => { setSubmitted(false); setMood(null); setNote(''); setTriggers([]); }}>
          Ek aur log karo
        </button>
      </div>
    );
  }

  return (
    <div className="home-page animate-fade-up">
      {/* Greeting */}
      <div className="home-greeting">
        <div className="greeting-text">
          <h1 className="devanagari">{greetText}</h1>
          <p className="text-secondary">{greetSub}</p>
        </div>
        {!historyLoading && streak > 0 && (
          <div className="streak-badge">
            🔥 <span>{streak}</span> day streak
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} className="checkin-form" noValidate>

        {/* Mood Selector */}
        <section className="glass-card form-section" aria-label="Mood selection">
          <h3 className="devanagari">Aaj kaisa feel ho raha hai?</h3>
          <div className="mood-grid" role="radiogroup" aria-label="Mood selector">
            {MOODS.map(m => (
              <button
                key={m.value}
                type="button"
                role="radio"
                aria-checked={mood === m.value}
                className={`mood-btn ${mood === m.value ? 'selected' : ''}`}
                style={{ '--mood-color': m.color }}
                onClick={() => setMood(m.value)}
                aria-label={`${m.label} — mood ${m.value} out of 5`}
              >
                <span className="mood-emoji">{m.emoji}</span>
                <span className="mood-label devanagari">{m.label}</span>
              </button>
            ))}
          </div>
        </section>

        {/* Stress Slider */}
        <section className="glass-card form-section" aria-label="Stress level">
          <div className="flex justify-between items-center mb-3">
            <h3 className="devanagari">Stress level kitna hai?</h3>
            <span className="stress-value" style={{ color: stressColor(stress) }}>{stress}/10</span>
          </div>
          <input
            type="range"
            className="slider"
            min={1} max={10} value={stress}
            onChange={e => setStress(Number(e.target.value))}
            aria-label={`Stress level: ${stress} out of 10`}
            style={{
              background: `linear-gradient(to right, ${stressColor(stress)} ${stress * 10}%, rgba(255,255,255,0.08) ${stress * 10}%)`,
            }}
          />
          <div className="flex justify-between text-xs text-muted mt-2">
            <span>😌 Relaxed</span>
            <span>😤 Very Stressed</span>
          </div>
        </section>

        {/* Exam Type */}
        <section className="glass-card form-section" aria-label="Exam type">
          <h3 className="mb-3 devanagari">Kaun sa exam prepare kar rahe ho?</h3>
          <div className="exam-grid" role="radiogroup" aria-label="Exam type selector">
            {EXAM_TYPES.map(ex => (
              <button
                key={ex}
                type="button"
                role="radio"
                aria-checked={examType === ex}
                className={`exam-chip ${examType === ex ? 'active' : ''}`}
                onClick={() => setExamType(ex)}
              >
                {ex}
              </button>
            ))}
          </div>
        </section>

        {/* Sleep & Study */}
        <section className="glass-card form-section" aria-label="Sleep and study hours">
          <div className="hours-grid">
            <div>
              <label className="label" htmlFor="sleep">😴 Neend (hours)</label>
              <input
                id="sleep"
                type="number"
                className="input"
                min={0} max={12} step={0.5}
                value={sleepHours}
                onChange={e => setSleepHours(Number(e.target.value))}
              />
            </div>
            <div>
              <label className="label" htmlFor="study">📚 Study (hours)</label>
              <input
                id="study"
                type="number"
                className="input"
                min={0} max={16} step={0.5}
                value={studyHours}
                onChange={e => setStudyHours(Number(e.target.value))}
              />
            </div>
          </div>
        </section>

        {/* Triggers */}
        <section className="glass-card form-section" aria-label="Stress triggers">
          <h3 className="mb-3 devanagari">Kya cheez stress de rahi hai?</h3>
          <div className="triggers-grid" role="group" aria-label="Stress triggers checkboxes">
            {TRIGGERS.map(t => (
              <label
                key={t.id}
                className={`check-item ${triggers.includes(t.id) ? 'checked' : ''}`}
                aria-label={t.label}
              >
                <input
                  type="checkbox"
                  checked={triggers.includes(t.id)}
                  onChange={() => toggleTrigger(t.id)}
                />
                <div className="check-indicator">
                  {triggers.includes(t.id) && <span style={{ fontSize: '11px', color: '#fff' }}>✓</span>}
                </div>
                {t.label}
              </label>
            ))}
          </div>
        </section>

        {/* Note */}
        <section className="glass-card form-section" aria-label="Personal note">
          <label className="label devanagari" htmlFor="note">Kuch aur bolna chahte ho? (optional)</label>
          <textarea
            id="note"
            className="input"
            placeholder="Apne dil ki baat likh do..."
            rows={3}
            value={note}
            onChange={e => setNote(e.target.value)}
            maxLength={500}
          />
          <div className="text-xs text-muted mt-1 text-right">{note.length}/500</div>
        </section>

        <button
          type="submit"
          className="btn btn-primary btn-lg submit-btn"
          disabled={loading || !mood}
          aria-label="Submit daily check-in"
        >
          {loading ? (
            <>
              <span style={{ animation: 'spin 1s linear infinite', display: 'inline-block' }}>⏳</span>
              Saving…
            </>
          ) : (
            <> ✨ Aaj ka log save karo</>
          )}
        </button>
      </form>
    </div>
  );
}
