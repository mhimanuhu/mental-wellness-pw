/** @fileoverview Insights — Weekly Dashboard with mood charts, patterns, and AI analysis */
import { useState, useEffect } from 'react';
import { apiGet, apiPost } from '../hooks/useApi';
import { useApp } from '../context/AppContext';
import { getMoodByValue, animateCount } from '../utils/helpers';
import CircularProgress from '../components/ui/CircularProgress';
import { SkeletonCard } from '../components/ui/Skeleton';
import './Insights.css';

const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export default function Insights() {
  const { addToast } = useApp();
  const [history, setHistory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [analysis, setAnalysis] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [streak, setStreak] = useState(0);
  const [displayStreak, setDisplayStreak] = useState(0);

  useEffect(() => {
    apiGet('/wellness/history', { days: 7 })
      .then(d => {
        setHistory(d);
        setStreak(d.streak || 0);
        animateCount(setDisplayStreak, d.streak || 0);
      })
      .catch(() => addToast('History load nahi ho paya', 'error'))
      .finally(() => setLoading(false));
  }, [addToast]);

  const handleAnalyze = async () => {
    if (!history?.entries?.length) {
      addToast('Pehle kuch mood logs add karo!', 'warning');
      return;
    }
    setAnalyzing(true);
    try {
      const weeklyMoodData = history.entries.map(e => e.mood);
      const triggers = history.mostCommonTriggers;
      const res = await apiPost('/ai/analyze', { weeklyMoodData, triggers, journalEntries: [] });
      setAnalysis(res);
    } catch (err) {
      addToast('Analysis fail ho gaya. Backend check karo!', 'error');
    } finally {
      setAnalyzing(false);
    }
  };

  // Build 7-day mood chart data
  const buildChartData = () => {
    if (!history?.entries) return DAY_LABELS.map(d => ({ day: d, mood: 0 }));
    const map = {};
    history.entries.forEach(e => {
      const dayIdx = new Date(e.timestamp).getDay();
      const dayName = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][dayIdx];
      if (!map[dayName] || new Date(e.timestamp) > new Date(map[dayName].timestamp)) {
        map[dayName] = e;
      }
    });
    return DAY_LABELS.map(d => ({ day: d, mood: map[d]?.mood || 0 }));
  };

  const chartData = buildChartData();
  const maxMood = 5;
  const avgMood = history?.averageMood || 0;
  const weeklyScore = Math.round((avgMood / 5) * 100);
  const mostCommon = history?.entries?.length > 0
    ? getMoodByValue(Math.round(avgMood))
    : null;

  if (loading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {[1,2,3].map(i => <SkeletonCard key={i} rows={3} />)}
      </div>
    );
  }

  return (
    <div className="insights-page animate-fade-up">
      <div className="section-header">
        <h1>📊 Aapki Weekly Insights</h1>
        <p>Apne moods aur patterns ko samjho</p>
      </div>

      {/* Top stats */}
      <div className="insights-top">
        {/* Streak */}
        <div className="glass-card stat-card">
          <div className="stat-icon">🔥</div>
          <div className="stat-num text-warning">{displayStreak}</div>
          <div className="stat-label">Day Streak</div>
        </div>

        {/* Weekly score */}
        <div className="glass-card stat-card score-card">
          <CircularProgress
            value={weeklyScore}
            size={120}
            color={weeklyScore >= 70 ? 'var(--accent)' : weeklyScore >= 40 ? 'var(--warning)' : 'var(--danger)'}
            label="Weekly wellness score"
          />
          <div className="stat-label mt-2">Weekly Score</div>
        </div>

        {/* Most common mood */}
        <div className="glass-card stat-card">
          <div className="stat-icon">{mostCommon?.emoji || '😐'}</div>
          <div className="stat-sub devanagari">{mostCommon?.label || 'No data'}</div>
          <div className="stat-label">Most Common</div>
        </div>
      </div>

      {/* 7-Day Mood Chart */}
      <div className="glass-card insight-card">
        <h3 className="mb-4">📅 7-Day Mood Chart</h3>
        <div className="mood-chart" aria-label="7-day mood bar chart">
          {chartData.map((d, i) => {
            const pct = d.mood ? (d.mood / maxMood) * 100 : 0;
            const mood = getMoodByValue(d.mood || 3);
            return (
              <div key={i} className="chart-col">
                <div className="chart-bar-wrap" title={`${d.day}: ${d.mood || 'No data'}`}>
                  {d.mood > 0 ? (
                    <div
                      className="chart-bar animate-fade-up"
                      style={{
                        height: `${pct}%`,
                        background: mood.color,
                        animationDelay: `${i * 0.08}s`,
                      }}
                      aria-label={`${d.day}: mood ${d.mood}`}
                    />
                  ) : (
                    <div className="chart-bar-empty" />
                  )}
                </div>
                <span className="chart-day">{d.day}</span>
                {d.mood > 0 && <span className="chart-emoji">{mood.emoji}</span>}
              </div>
            );
          })}
        </div>
      </div>

      {/* Top Triggers */}
      {history?.mostCommonTriggers?.length > 0 && (
        <div className="glass-card insight-card">
          <h3 className="mb-4">⚡ Top Triggers This Week</h3>
          <div className="trigger-list">
            {history.mostCommonTriggers.map((t, i) => (
              <div key={t} className="trigger-item animate-fade-up" style={{ animationDelay: `${i * 0.1}s` }}>
                <span className="trigger-rank">#{i + 1}</span>
                <span className="trigger-name">{t}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* AI Analysis */}
      <div className="glass-card insight-card">
        <div className="flex justify-between items-center mb-4">
          <h3>🧠 AI Pattern Analysis</h3>
          <button
            className="btn btn-primary btn-sm"
            onClick={handleAnalyze}
            disabled={analyzing}
            aria-label="Analyze this week's patterns with AI"
          >
            {analyzing ? '⏳ Analyzing…' : '✨ Analyse My Week'}
          </button>
        </div>

        {!analysis && !analyzing && (
          <div className="analysis-placeholder">
            <p className="text-muted text-center devanagari">
              "Analyse My Week" button dabaao — Mitra aapke week ka full analysis karega! 🔍
            </p>
          </div>
        )}

        {analyzing && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {[1,2,3].map(i => (
              <div key={i} className="skeleton" style={{ height: 18, width: `${90 - i*10}%`, borderRadius: 6 }} />
            ))}
          </div>
        )}

        {analysis && (
          <div className="analysis-result animate-fade-up">
            <div className="analysis-risk">
              <span className={`badge badge-${analysis.riskLevel}`}>
                {analysis.riskLevel === 'low' ? '🟢' : analysis.riskLevel === 'medium' ? '🟡' : '🔴'} Risk: {analysis.riskLevel}
              </span>
            </div>
            <p className="analysis-summary devanagari">{analysis.patternSummary}</p>
            {analysis.recommendations?.length > 0 && (
              <div className="recommendations">
                <h4 className="mb-2">💡 Recommendations:</h4>
                {analysis.recommendations.map((r, i) => (
                  <div key={i} className="rec-item">
                    <span className="text-accent">▸</span> {r}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
