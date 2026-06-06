/** @fileoverview Desktop sidebar + Mobile bottom navigation */
import { NavLink, useLocation } from 'react-router-dom';
import './Navigation.css';

const NAV_ITEMS = [
  { to: '/', icon: '🏠', label: 'Home', desc: 'Daily Check-in' },
  { to: '/chat', icon: '💬', label: 'Mitra Chat', desc: 'AI Companion' },
  { to: '/insights', icon: '📊', label: 'Insights', desc: 'Your Patterns' },
  { to: '/toolkit', icon: '🧘', label: 'Toolkit', desc: 'Coping Tools' },
  { to: '/journal', icon: '📓', label: 'Journal', desc: 'Reflect & Write' },
];

export default function Navigation() {
  const location = useLocation();

  return (
    <>
      {/* ── Desktop Sidebar ─────────────────────── */}
      <aside className="sidebar" aria-label="Main navigation">
        <div className="sidebar-logo">
          <div className="logo-icon">🧠</div>
          <div>
            <div className="logo-title">MindMap</div>
            <div className="logo-sub">Wellness Companion</div>
          </div>
        </div>

        <nav className="sidebar-nav">
          {NAV_ITEMS.map(item => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
              aria-label={item.label}
            >
              <span className="nav-icon">{item.icon}</span>
              <div className="nav-text">
                <span className="nav-label">{item.label}</span>
                <span className="nav-desc">{item.desc}</span>
              </div>
              {location.pathname === item.to && <div className="nav-indicator" />}
            </NavLink>
          ))}
        </nav>

        <NavLink
          to="/settings"
          className={({ isActive }) => `sidebar-link settings-link ${isActive ? 'active' : ''}`}
          aria-label="Settings"
        >
          <span className="nav-icon">⚙️</span>
          <div className="nav-text">
            <span className="nav-label">Settings</span>
            <span className="nav-desc">API Keys & Profile</span>
          </div>
        </NavLink>
      </aside>

      {/* ── Mobile Bottom Nav ────────────────────── */}
      <nav className="bottom-nav" aria-label="Mobile navigation">
        {NAV_ITEMS.map(item => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className={({ isActive }) => `bottom-nav-item ${isActive ? 'active' : ''}`}
            aria-label={item.label}
          >
            <span className="bottom-nav-icon">{item.icon}</span>
            <span className="bottom-nav-label">{item.label.split(' ')[0]}</span>
          </NavLink>
        ))}
      </nav>
    </>
  );
}
