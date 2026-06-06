/** @fileoverview Global app context — settings, user prefs, toast notifications */
import { createContext, useContext, useState, useEffect, useCallback } from 'react';

const AppContext = createContext(null);

const DEFAULT_SETTINGS = {
  name: '',
  examType: 'JEE',
  language: 'hinglish',
  phone: '',
  groqKey: '',
  sarvamKey: '',
  twilioSid: '',
  twilioToken: '',
  twilioPhone: '',
};

export function AppProvider({ children }) {
  const [settings, setSettings] = useState(() => {
    try {
      return { ...DEFAULT_SETTINGS, ...JSON.parse(localStorage.getItem('mm_settings') || '{}') };
    } catch { return DEFAULT_SETTINGS; }
  });

  const [toasts, setToasts] = useState([]);

  const updateSettings = useCallback((updates) => {
    setSettings((prev) => {
      const next = { ...prev, ...updates };
      localStorage.setItem('mm_settings', JSON.stringify(next));
      return next;
    });
  }, []);

  const addToast = useCallback((message, type = 'info', duration = 3500) => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), duration);
  }, []);

  // Register service worker
  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }
  }, []);

  return (
    <AppContext.Provider value={{ settings, updateSettings, toasts, addToast }}>
      {children}
    </AppContext.Provider>
  );
}

export const useApp = () => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
};
