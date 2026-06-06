/** @fileoverview Root App component — router, layout, error boundaries */
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import { AppProvider } from './context/AppContext';
import Navigation from './components/layout/Navigation';
import ParticleBackground from './components/ui/ParticleBackground';
import ToastContainer from './components/ui/Toast';
import ErrorBoundary from './components/ui/ErrorBoundary';

import Home from './pages/Home';
import Chat from './pages/Chat';
import Insights from './pages/Insights';
import Toolkit from './pages/Toolkit';
import Journal from './pages/Journal';
import Settings from './pages/Settings';

function PageWrapper({ children }) {
  const location = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [location.pathname]);
  return <div className="animate-fade-up" style={{ animationDuration: '0.3s' }}>{children}</div>;
}

function AppLayout() {
  return (
    <div className="app-layout">
      <Navigation />
      <main className="main-content">
        <ErrorBoundary>
          <Routes>
            <Route path="/" element={<PageWrapper><Home /></PageWrapper>} />
            <Route path="/chat" element={<PageWrapper><Chat /></PageWrapper>} />
            <Route path="/insights" element={<PageWrapper><Insights /></PageWrapper>} />
            <Route path="/toolkit" element={<PageWrapper><Toolkit /></PageWrapper>} />
            <Route path="/journal" element={<PageWrapper><Journal /></PageWrapper>} />
            <Route path="/settings" element={<PageWrapper><Settings /></PageWrapper>} />
            <Route path="*" element={
              <div style={{ textAlign: 'center', padding: '80px 20px' }}>
                <div style={{ fontSize: '4rem' }}>🗺️</div>
                <h2>404 — Page nahi mila</h2>
                <p style={{ color: 'var(--muted)' }}>Yeh page exist nahi karta!</p>
              </div>
            } />
          </Routes>
        </ErrorBoundary>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <ParticleBackground />
        <AppLayout />
        <ToastContainer />
      </BrowserRouter>
    </AppProvider>
  );
}
