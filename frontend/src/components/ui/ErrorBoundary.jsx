/** @fileoverview Error boundary component for graceful error handling */
import { Component } from 'react';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    console.error('MindMap Error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          minHeight: '60vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 16,
          padding: 32,
          textAlign: 'center',
        }}>
          <div style={{ fontSize: '4rem' }}>😵</div>
          <h2>Kuch toh gadbad hai!</h2>
          <p style={{ color: 'var(--muted)' }}>Page mein koi error aa gayi. Refresh karo!</p>
          <pre style={{
            background: 'var(--card)',
            padding: '12px 20px',
            borderRadius: 8,
            fontSize: '0.78rem',
            color: 'var(--danger)',
            maxWidth: 400,
            overflow: 'auto',
          }}>
            {this.state.error?.message}
          </pre>
          <button
            className="btn btn-primary"
            onClick={() => window.location.reload()}
          >
            🔄 Reload Karo
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
