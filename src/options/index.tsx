import { useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import '../../src/styles/globals.css';
import './options.css';
import Sidebar from './components/Sidebar';
import DashboardPage from './pages/DashboardPage';
import ProfilePage from './pages/ProfilePage';
import DocumentsPage from './pages/DocumentsPage';
import FormHistoryPage from './pages/FormHistoryPage';
import SettingsPage from './pages/SettingsPage';
import PrivacyPolicyPage from './pages/PrivacyPolicyPage';
import { getConfig } from '../storage/vault';

import { VaultProvider } from './context/VaultContext';

function App() {
  useEffect(() => {
    const applyTheme = (theme: 'dark' | 'light' | 'system') => {
      let activeTheme = theme;
      if (theme === 'system') {
        activeTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
      }
      document.documentElement.setAttribute('data-theme', activeTheme);
    };

    getConfig().then(config => applyTheme(config.theme));

    const handleStorage = (changes: { [key: string]: chrome.storage.StorageChange }, areaName: string) => {
      if (areaName === 'local' && changes['aff_config'] && changes['aff_config'].newValue) {
        applyTheme(changes['aff_config'].newValue.theme);
      }
    };
    chrome.storage.onChanged.addListener(handleStorage);

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleSystemChange = () => {
      getConfig().then(config => {
        if (config.theme === 'system') applyTheme('system');
      });
    };
    mediaQuery.addEventListener('change', handleSystemChange);

    return () => {
      chrome.storage.onChanged.removeListener(handleStorage);
      mediaQuery.removeEventListener('change', handleSystemChange);
    };
  }, []);

  return (
    <VaultProvider>
      <HashRouter>
        <div className="app-layout">
          <Sidebar />
          <main className="app-main">
            <Routes>
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/documents" element={<DocumentsPage />} />
              <Route path="/history" element={<FormHistoryPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="/privacy" element={<PrivacyPolicyPage />} />
            </Routes>
          </main>
        </div>
      </HashRouter>
    </VaultProvider>
  );
}

const root = document.getElementById('root');
if (root) createRoot(root).render(<App />);
