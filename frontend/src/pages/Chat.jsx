/** @fileoverview Chat page — Mitra AI voice + text companion */
import { useState, useRef, useEffect, useCallback } from 'react';
import { useApp } from '../context/AppContext';
import { apiPost } from '../hooks/useApi';
import { useVoice } from '../hooks/useVoice';
import { formatTime } from '../utils/helpers';
import './Chat.css';

const QUICK_PROMPTS = [
  { text: 'Mock mein fail ho gaya 😭', icon: '😭' },
  { text: 'Focus nahi ho raha 😤', icon: '😤' },
  { text: 'Dosto se peeche hoon 😔', icon: '😔' },
  { text: 'Relax karna hai 🧘', icon: '🧘' },
  { text: 'Mummy papa pressure de rahe hain 😥', icon: '😥' },
];

const LANG_OPTIONS = [
  { value: 'hinglish', label: 'Hinglish' },
  { value: 'hi', label: 'हिंदी' },
  { value: 'en', label: 'English' },
];

export default function Chat() {
  const { settings, addToast } = useApp();
  const { isRecording, isSpeaking, transcript, setTranscript, startRecording, stopRecording, speak } = useVoice();

  const [messages, setMessages] = useState([
    {
      id: 1, role: 'assistant', timestamp: new Date().toISOString(),
      text: `Namaste${settings.name ? ` ${settings.name}` : ''}! 🙏 Main Mitra hun — aapka dost aur wellness companion. Aaj kaise ho? Baat karo, main yahan hun.`,
    }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [lang, setLang] = useState(settings.language || 'hinglish');
  const bottomRef = useRef(null);
  const inputRef = useRef(null);
  const voiceStatusRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  // Fill input from voice transcript
  useEffect(() => {
    if (transcript) { setInput(transcript); setTranscript(''); }
  }, [transcript, setTranscript]);

  const sendMessage = useCallback(async (text = input) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    const userMsg = { id: Date.now(), role: 'user', text: trimmed, timestamp: new Date().toISOString() };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const context = messages.slice(-4).map(m => `${m.role}: ${m.text}`).join('\n');
      const res = await apiPost('/ai/chat', {
        message: trimmed,
        context,
        examType: settings.examType,
        moodHistory: [],
      });

      const aiMsg = {
        id: Date.now() + 1,
        role: 'assistant',
        text: res.reply,
        actions: res.suggestedActions,
        timestamp: new Date().toISOString(),
      };
      setMessages(prev => [...prev, aiMsg]);

      // Auto-speak response
      speak(res.reply, lang === 'hinglish' ? 'hi' : lang);
    } catch (err) {
      addToast('Mitra se connect nahi ho paya. Backend check karo!', 'error');
    } finally {
      setLoading(false);
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [input, loading, messages, settings.examType, lang, speak, addToast]);

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); }
  };

  const handleVoiceToggle = () => {
    if (isRecording) { stopRecording(); }
    else { startRecording(); }
  };

  return (
    <div className="chat-page">
      {/* Header */}
      <div className="chat-header glass-card">
        <div className="mitra-avatar" aria-hidden="true">M</div>
        <div className="flex-1">
          <div className="font-semibold">Mitra (मित्र)</div>
          <div className="text-sm text-accent flex items-center gap-2">
            <span className="online-dot" /> AI Wellness Companion
            {isSpeaking && (
              <span className="sound-wave" aria-label="Mitra is speaking">
                <span/><span/><span/><span/><span/>
              </span>
            )}
          </div>
        </div>
        <div className="lang-toggle" role="group" aria-label="Language selector">
          {LANG_OPTIONS.map(l => (
            <button
              key={l.value}
              className={`lang-btn ${lang === l.value ? 'active' : ''}`}
              onClick={() => setLang(l.value)}
              aria-pressed={lang === l.value}
            >
              {l.label}
            </button>
          ))}
        </div>
      </div>

      {/* Voice status */}
      <div ref={voiceStatusRef} aria-live="polite" className="sr-only">
        {isRecording ? 'Recording started' : ''}
        {isSpeaking ? 'Mitra is speaking' : ''}
      </div>

      {/* Messages */}
      <div className="chat-messages" role="log" aria-label="Conversation with Mitra">
        {messages.map(msg => (
          <div key={msg.id} className={`chat-bubble-wrap ${msg.role}`} style={{ animationDelay: '0.05s' }}>
            {msg.role === 'assistant' && (
              <div className="mitra-avatar-sm" aria-hidden="true">M</div>
            )}
            <div className={`chat-bubble glass-card ${msg.role}`}>
              <p className="bubble-text devanagari">{msg.text}</p>
              {msg.actions?.length > 0 && (
                <div className="action-chips">
                  {msg.actions.map((a, i) => (
                    <div key={i} className="action-chip">⚡ {a}</div>
                  ))}
                </div>
              )}
              <span className="bubble-time">{formatTime(msg.timestamp)}</span>
            </div>
          </div>
        ))}

        {loading && (
          <div className="chat-bubble-wrap assistant">
            <div className="mitra-avatar-sm">M</div>
            <div className="chat-bubble glass-card assistant">
              <div className="typing-dots" aria-label="Mitra is typing">
                <span /><span /><span />
              </div>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Quick Prompts */}
      <div className="quick-prompts" role="list" aria-label="Quick message suggestions">
        {QUICK_PROMPTS.map(p => (
          <button
            key={p.text}
            className="quick-chip"
            onClick={() => sendMessage(p.text)}
            role="listitem"
            disabled={loading}
            aria-label={p.text}
          >
            {p.text}
          </button>
        ))}
      </div>

      {/* Input */}
      <div className="chat-input-area glass-card">
        {isRecording && (
          <div className="recording-indicator">
            <div className="sound-wave">
              <span/><span/><span/><span/><span/>
            </div>
            <span className="text-sm text-danger">Recording… tap to stop</span>
          </div>
        )}
        <div className="input-row">
          <button
            className={`btn btn-icon voice-btn ${isRecording ? 'recording' : ''}`}
            onClick={handleVoiceToggle}
            aria-label={isRecording ? 'Stop recording' : 'Start voice input'}
            aria-pressed={isRecording}
          >
            🎤
          </button>
          <textarea
            ref={inputRef}
            className="input chat-input"
            placeholder="Kuch bhi pucho Mitra se… 💬"
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            rows={1}
            aria-label="Message input"
          />
          <button
            className="btn btn-primary send-btn"
            onClick={() => sendMessage()}
            disabled={!input.trim() || loading}
            aria-label="Send message"
          >
            ➤
          </button>
        </div>
      </div>
    </div>
  );
}
