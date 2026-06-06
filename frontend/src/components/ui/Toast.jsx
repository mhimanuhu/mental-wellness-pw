/** @fileoverview Toast notification renderer */
import { useApp } from '../../context/AppContext';

const ICONS = { success: '✅', error: '❌', info: 'ℹ️', warning: '⚠️' };
const COLORS = {
  success: 'var(--accent)',
  error: 'var(--danger)',
  info: 'var(--primary)',
  warning: 'var(--warning)',
};

export default function ToastContainer() {
  const { toasts } = useApp();
  return (
    <div className="toast-container" role="status" aria-live="polite">
      {toasts.map(t => (
        <div
          key={t.id}
          className="toast"
          style={{ borderLeft: `3px solid ${COLORS[t.type] || COLORS.info}` }}
        >
          {ICONS[t.type]} {t.message}
        </div>
      ))}
    </div>
  );
}
