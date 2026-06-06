/** @fileoverview Shared utility functions for MindMap */

/** Returns Hinglish time-aware greeting */
export function getGreeting() {
  const h = new Date().getHours();
  if (h < 5) return { text: 'Raat ka sukoon', sub: 'Neend lo, kal phir mehnat karenge' };
  if (h < 12) return { text: 'Subah ka Namaste!', sub: 'Aaj ka din achha rahega 🌅' };
  if (h < 17) return { text: 'Dopahar ka Namaste!', sub: 'Thoda paani piyo aur break lo ☀️' };
  if (h < 20) return { text: 'Shaam ka Namaste!', sub: 'Din kaisa raha? Baat karte hain 🌆' };
  return { text: 'Raat ka Namaste!', sub: 'Kal ki tayari ke baad rest zaroor lena 🌙' };
}

/** Mood emoji + label map */
export const MOODS = [
  { value: 1, emoji: '😰', label: 'Bahut Bura', color: 'var(--danger)' },
  { value: 2, emoji: '😟', label: 'Thoda Theek', color: '#FB923C' },
  { value: 3, emoji: '😐', label: 'Theek Hai', color: 'var(--warning)' },
  { value: 4, emoji: '😊', label: 'Acha Lag Raha', color: '#4ADE80' },
  { value: 5, emoji: '🌟', label: 'Ekdum Mast!', color: 'var(--accent)' },
];

/** Exam options */
export const EXAM_TYPES = ['NEET', 'JEE', 'CUET', 'CAT', 'GATE', 'UPSC', 'Board'];

/** Common stress triggers */
export const TRIGGERS = [
  { id: 'mock', label: 'Mock result 📊' },
  { id: 'rank', label: 'Rank anxiety 📈' },
  { id: 'syllabus', label: 'Syllabus pressure 📚' },
  { id: 'family', label: 'Family expectations 👨‍👩‍👦' },
  { id: 'peer', label: 'Peer comparison 👥' },
  { id: 'doubt', label: 'Self doubt 💭' },
  { id: 'time', label: 'Time management ⏰' },
];

/** Format date nicely */
export function formatDate(dateStr) {
  const d = new Date(dateStr);
  return d.toLocaleDateString('hi-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

/** Format time */
export function formatTime(dateStr) {
  return new Date(dateStr).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
}

/** Get mood object by value */
export function getMoodByValue(value) {
  return MOODS.find(m => m.value === value) || MOODS[2];
}

/** Interpolate color for stress slider */
export function stressColor(value) {
  if (value <= 3) return 'var(--accent)';
  if (value <= 6) return 'var(--warning)';
  return 'var(--danger)';
}

/** Generate random confetti pieces */
export function spawnConfetti(count = 60) {
  const colors = ['#818CF8', '#34D399', '#FBBF24', '#F87171', '#A78BFA', '#60A5FA'];
  const container = document.createElement('div');
  container.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:9999;overflow:hidden';
  document.body.appendChild(container);

  for (let i = 0; i < count; i++) {
    const piece = document.createElement('div');
    const size = Math.random() * 10 + 6;
    const x = Math.random() * 100;
    const duration = Math.random() * 2 + 2;
    const delay = Math.random() * 1;
    const color = colors[Math.floor(Math.random() * colors.length)];
    piece.style.cssText = `
      position:absolute;
      left:${x}%;
      top:-20px;
      width:${size}px;
      height:${size}px;
      background:${color};
      border-radius:${Math.random() > 0.5 ? '50%' : '2px'};
      animation:confetti-fall ${duration}s ${delay}s linear forwards;
    `;
    container.appendChild(piece);
  }

  setTimeout(() => container.remove(), 4000);
}

/** Animate number counting up */
export function animateCount(setter, target, duration = 1200) {
  const start = performance.now();
  const step = (now) => {
    const progress = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    setter(Math.round(eased * target));
    if (progress < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
