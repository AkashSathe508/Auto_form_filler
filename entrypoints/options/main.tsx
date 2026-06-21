
import { createRoot } from 'react-dom/client';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import '../../src/styles/globals.css';
import '../../src/options/options.css';
import Sidebar from '../../src/options/components/Sidebar';
import DashboardPage from '../../src/options/pages/DashboardPage';
import ProfilePage from '../../src/options/pages/ProfilePage';
import DocumentsPage from '../../src/options/pages/DocumentsPage';
import FormHistoryPage from '../../src/options/pages/FormHistoryPage';
import SettingsPage from '../../src/options/pages/SettingsPage';
import PrivacyPolicyPage from '../../src/options/pages/PrivacyPolicyPage';
import { VaultProvider } from '../../src/options/context/VaultContext';

function App() {
  return (
    <VaultProvider>
      <HashRouter>
        <div className="app-layout">
          <Sidebar />
          <main className="app-main">
            <Routes>
              <Route path="/"           element={<Navigate to="/dashboard" replace />} />
              <Route path="/dashboard"  element={<DashboardPage />} />
              <Route path="/profile"    element={<ProfilePage />} />
              <Route path="/documents"  element={<DocumentsPage />} />
              <Route path="/history"    element={<FormHistoryPage />} />
              <Route path="/settings"   element={<SettingsPage />} />
              <Route path="/privacy"    element={<PrivacyPolicyPage />} />
            </Routes>
          </main>
        </div>
      </HashRouter>
    </VaultProvider>
  );
}

const root = document.getElementById('root');
if (root) createRoot(root).render(<App />);
