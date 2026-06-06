/** @fileoverview Settings — API keys, profile, and preferences */
import { useState } from 'react';
import { useApp } from '../context/AppContext';
import { EXAM_TYPES } from '../utils/helpers';
import './Settings.css';

const LANG_OPTS = [
  { value: 'hinglish', label: 'Hinglish (Recommended)' },
  { value: 'hi', label: 'हिंदी (Hindi only)' },
  { value: 'en', label: 'English only' },
];

export default function Settings() {
  const { settings, updateSettings, addToast } = useApp();
  const [form, setForm] = useState({ ...settings });
  const [saved, setSaved] = useState(false);
  const [showKeys, setShowKeys] = useState(false);

  const set = (key, val) => setForm(f => ({ ...f, [key]: val }));

  const handleSave = (e) => {
    e.preventDefault();
    updateSettings(form);
    setSaved(true);
    addToast('Settings save ho gayi! ✅', 'success');
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="settings-page animate-fade-up">
      <div className="section-header">
        <h1>⚙️ Settings</h1>
        <p>Apni profile aur API keys configure karo</p>
      </div>

      <form onSubmit={handleSave} className="settings-form" noValidate>

        {/* Profile */}
        <section className="glass-card settings-section">
          <h3>👤 Aapki Profile</h3>
          <div className="settings-fields">
            <div>
              <label className="label" htmlFor="s-name">Aapka naam</label>
              <input
                id="s-name"
                type="text"
                className="input"
                placeholder="Naam likho..."
                value={form.name}
                onChange={e => set('name', e.target.value)}
                maxLength={50}
                aria-label="Your name"
              />
            </div>
            <div>
              <label className="label" htmlFor="s-exam">Exam preparing for</label>
              <select
                id="s-exam"
                className="input"
                value={form.examType}
                onChange={e => set('examType', e.target.value)}
                aria-label="Target exam"
              >
                {EXAM_TYPES.map(ex => <option key={ex} value={ex}>{ex}</option>)}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="s-phone">📞 Phone number (wellness calls ke liye)</label>
              <input
                id="s-phone"
                type="tel"
                className="input"
                placeholder="+91 9XXXXXXXXX"
                value={form.phone}
                onChange={e => set('phone', e.target.value)}
                aria-label="Phone number for Mitra calls"
              />
            </div>
            <div>
              <label className="label" htmlFor="s-lang">Language preference</label>
              <select
                id="s-lang"
                className="input"
                value={form.language}
                onChange={e => set('language', e.target.value)}
                aria-label="Language preference"
              >
                {LANG_OPTS.map(l => <option key={l.value} value={l.value}>{l.label}</option>)}
              </select>
            </div>
          </div>
        </section>

        {/* API Keys */}
        <section className="glass-card settings-section">
          <div className="flex justify-between items-center">
            <h3>🔑 API Keys</h3>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setShowKeys(!showKeys)}
              aria-pressed={showKeys}
            >
              {showKeys ? '🙈 Hide' : '👁️ Show'} Keys
            </button>
          </div>
          <p className="text-sm text-muted mb-4">
            Keys aapke browser mein safely store hoti hain. Kabhi share mat karo.
          </p>

          <div className="settings-fields">
            {[
              { key: 'groqKey', label: '🤖 Groq API Key', placeholder: 'gsk_...', link: 'https://console.groq.com' },
              { key: 'sarvamKey', label: '🎙️ Sarvam AI Key', placeholder: 'sk_...', link: 'https://sarvam.ai' },
            ].map(f => (
              <div key={f.key}>
                <div className="flex justify-between">
                  <label className="label" htmlFor={`s-${f.key}`}>{f.label}</label>
                  <a href={f.link} target="_blank" rel="noopener noreferrer" className="text-xs text-primary">Get key ↗</a>
                </div>
                <input
                  id={`s-${f.key}`}
                  type={showKeys ? 'text' : 'password'}
                  className="input"
                  placeholder={f.placeholder}
                  value={form[f.key]}
                  onChange={e => set(f.key, e.target.value)}
                  aria-label={f.label}
                  autoComplete="off"
                />
              </div>
            ))}

            <div className="divider" />
            <h4 className="text-muted text-sm">📞 Twilio (wellness calls ke liye)</h4>

            {[
              { key: 'twilioSid', label: 'Account SID', placeholder: 'ACxxxxx' },
              { key: 'twilioToken', label: 'Auth Token', placeholder: 'xxxxxxxx' },
              { key: 'twilioPhone', label: 'Twilio Phone', placeholder: '+1xxxxxxxxxx' },
            ].map(f => (
              <div key={f.key}>
                <label className="label" htmlFor={`s-${f.key}`}>{f.label}</label>
                <input
                  id={`s-${f.key}`}
                  type={showKeys ? 'text' : 'password'}
                  className="input"
                  placeholder={f.placeholder}
                  value={form[f.key]}
                  onChange={e => set(f.key, e.target.value)}
                  aria-label={f.label}
                  autoComplete="off"
                />
              </div>
            ))}
          </div>
        </section>

        {/* Data Management */}
        <section className="glass-card settings-section">
          <h3>🗂️ Data Management</h3>
          <p className="text-sm text-muted mb-4">
            Aapka data sirf aapke browser mein store hota hai. Koi server pe nahi jaata.
          </p>
          <div className="flex gap-3 flex-wrap">
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                const data = { journal: localStorage.getItem('mm_journal'), settings: localStorage.getItem('mm_settings') };
                const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url; a.download = 'mindmap-backup.json'; a.click();
                addToast('Data exported! 📦', 'success');
              }}
              aria-label="Export your data"
            >
              📦 Export Data
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              style={{ color: 'var(--danger)', borderColor: 'var(--danger)' }}
              onClick={() => {
                if (confirm('Sab clear ho jayega. Sure ho?')) {
                  localStorage.removeItem('mm_journal');
                  addToast('Journal data cleared', 'info');
                }
              }}
              aria-label="Clear journal data"
            >
              🗑️ Clear Journal
            </button>
          </div>
        </section>

        {/* About */}
        <section className="glass-card settings-section about-section">
          <div className="about-logo">🧠</div>
          <h3>MindMap — Aapka Wellness Companion</h3>
          <p className="text-muted text-sm text-center">
            NEET • JEE • CUET • CAT • GATE • UPSC ke liye<br/>
            Built with 💙 for Indian students
          </p>
          <div className="tech-badges">
            <span className="tech-badge">Groq LLaMA3</span>
            <span className="tech-badge">Sarvam AI</span>
            <span className="tech-badge">Twilio</span>
            <span className="tech-badge">React + Vite</span>
          </div>
        </section>

        <button type="submit" className="btn btn-primary btn-lg settings-save" aria-label="Save settings">
          {saved ? '✅ Saved!' : '💾 Settings Save Karo'}
        </button>
      </form>
    </div>
  );
}
