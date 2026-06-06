/** @fileoverview Journal — guided daily reflection with AI insights */
import { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { apiPost } from '../hooks/useApi';
import { formatDate, getMoodByValue } from '../utils/helpers';
import './Journal.css';

const PROMPTS = [
  { key: 'wentWell', icon: '🌟', label: 'Aaj kya accha hua?', placeholder: 'Koi bhi achi cheez likho — chhoti ya badi...' },
  { key: 'challenge', icon: '💪', label: 'Kya mushkil laga?', placeholder: 'Challenge ko accept karo, iska solution socho...' },
  { key: 'gratitude', icon: '🙏', label: 'Ek cheez jiske liye grateful ho', placeholder: 'Shukranguzar hona ek superpower hai...' },
];

export default function Journal() {
  const { addToast } = useApp();
  const [form, setForm] = useState({ wentWell: '', challenge: '', gratitude: '', freeWrite: '' });
  const [loading, setLoading] = useState(false);
  const [reflection, setReflection] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [entries, setEntries] = useState(() => {
    try { return JSON.parse(localStorage.getItem('mm_journal') || '[]'); }
    catch { return []; }
  });

  const saveLocal = (entry) => {
    const updated = [entry, ...entries].slice(0, 30);
    setEntries(updated);
    localStorage.setItem('mm_journal', JSON.stringify(updated));
  };

  const handleChange = (key, val) => setForm(f => ({ ...f, [key]: val }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.wentWell || !form.challenge || !form.gratitude) {
      addToast('Teeno prompts fill karo pehle! 📝', 'warning');
      return;
    }
    setLoading(true);
    try {
      const res = await apiPost('/wellness/journal', form);
      setReflection(res.aiReflection || '');
      const newEntry = {
        id: res.id,
        timestamp: new Date().toISOString(),
        ...form,
        aiReflection: res.aiReflection,
      };
      saveLocal(newEntry);
      setSubmitted(true);
    } catch (err) {
      addToast(err.message || 'Journal save nahi hua!', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleNew = () => {
    setForm({ wentWell: '', challenge: '', gratitude: '', freeWrite: '' });
    setSubmitted(false);
    setReflection('');
  };

  if (submitted) {
    return (
      <div className="journal-page animate-fade-up">
        <div className="journal-success glass-card">
          <div style={{ fontSize: '3rem', textAlign: 'center' }}>📓✨</div>
          <h2 className="text-center devanagari">Journal save ho gaya!</h2>
          <p className="text-secondary text-center">Mitra ka reflection:</p>
          {reflection && (
            <div className="reflection-box devanagari animate-bounce-in" aria-live="polite">
              "{reflection}"
            </div>
          )}
          <div className="flex gap-3 justify-center">
            <button className="btn btn-primary" onClick={handleNew}>Naya Entry Likho ✍️</button>
          </div>
        </div>

        {entries.length > 0 && <PastEntries entries={entries} />}
      </div>
    );
  }

  return (
    <div className="journal-page animate-fade-up">
      <div className="section-header">
        <h1>📓 Daily Reflection</h1>
        <p>Apne thoughts ko words mein daalo</p>
      </div>

      <form onSubmit={handleSubmit} className="journal-form" noValidate>
        {PROMPTS.map(p => (
          <div key={p.key} className="glass-card journal-prompt">
            <label className="prompt-label" htmlFor={`j-${p.key}`}>
              <span className="prompt-icon">{p.icon}</span>
              <span className="devanagari">{p.label}</span>
            </label>
            <textarea
              id={`j-${p.key}`}
              className="input"
              placeholder={p.placeholder}
              rows={3}
              value={form[p.key]}
              onChange={e => handleChange(p.key, e.target.value)}
              maxLength={500}
              required
            />
            <div className="text-xs text-muted text-right">{form[p.key].length}/500</div>
          </div>
        ))}

        <div className="glass-card journal-prompt">
          <label className="prompt-label" htmlFor="j-free">
            <span className="prompt-icon">✍️</span>
            <span className="devanagari">Free Write — jo dil mein aaye (optional)</span>
          </label>
          <textarea
            id="j-free"
            className="input"
            placeholder="Yahan kuch bhi likho... koi judgment nahi hai..."
            rows={5}
            value={form.freeWrite}
            onChange={e => handleChange('freeWrite', e.target.value)}
            maxLength={1000}
          />
          <div className="text-xs text-muted text-right">{form.freeWrite.length}/1000</div>
        </div>

        <button
          type="submit"
          className="btn btn-primary btn-lg journal-submit"
          disabled={loading}
          aria-label="Save journal entry"
        >
          {loading ? '⏳ Saving + AI reflection…' : '💫 Save & Get Reflection'}
        </button>
      </form>

      {entries.length > 0 && <PastEntries entries={entries} />}
    </div>
  );
}

function PastEntries({ entries }) {
  return (
    <div className="past-entries">
      <h3 className="mb-4">📚 Past Entries</h3>
      <div className="entries-list">
        {entries.map((e, i) => (
          <details key={e.id || i} className="glass-card entry-item">
            <summary className="entry-summary">
              <span className="entry-date">{formatDate(e.timestamp)}</span>
              <span className="entry-preview devanagari">
                {e.wentWell?.slice(0, 50)}{e.wentWell?.length > 50 ? '…' : ''}
              </span>
            </summary>
            <div className="entry-body">
              {[
                { icon: '🌟', label: 'Kya accha hua', val: e.wentWell },
                { icon: '💪', label: 'Mushkil', val: e.challenge },
                { icon: '🙏', label: 'Gratitude', val: e.gratitude },
                e.freeWrite && { icon: '✍️', label: 'Free Write', val: e.freeWrite },
              ].filter(Boolean).map(f => (
                <div key={f.label} className="entry-field">
                  <span className="entry-field-label">{f.icon} {f.label}</span>
                  <p className="devanagari">{f.val}</p>
                </div>
              ))}
              {e.aiReflection && (
                <div className="entry-reflection">
                  🧠 <em className="devanagari">{e.aiReflection}</em>
                </div>
              )}
            </div>
          </details>
        ))}
      </div>
    </div>
  );
}
