
import { NavLink } from 'react-router-dom';
import { Zap, LayoutDashboard, User, FileText, History, Settings, Shield } from 'lucide-react';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard',     icon: <LayoutDashboard size={16} /> },
  { to: '/profile',   label: 'Profile Vault', icon: <User size={16} /> },
  { to: '/documents', label: 'Documents',     icon: <FileText size={16} /> },
  { to: '/history',   label: 'Form History',  icon: <History size={16} /> },
  { to: '/settings',  label: 'Settings',      icon: <Settings size={16} /> },
  { to: '/privacy',   label: 'Privacy Policy', icon: <Shield size={16} /> },
];

export default function Sidebar() {
  return (
    <nav className="sidebar">
      <div className="sidebar-logo">
        <div className="sidebar-logo-icon">
          <Zap size={20} color="white" fill="white" />
        </div>
        <div>
          <div className="sidebar-logo-text">AutoFormFiller</div>
          <div className="sidebar-logo-version">v1.0.0 — Production</div>
        </div>
      </div>

      <span className="nav-section-label">Navigation</span>

      {NAV_ITEMS.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          id={`nav-${item.to.replace('/', '')}`}
          className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
        >
          <span className="nav-item-icon">{item.icon}</span>
          {item.label}
        </NavLink>
      ))}

      <div className="sidebar-footer">
        <div style={{ fontSize: '11px', color: 'var(--text-muted)', padding: '0 12px', lineHeight: 1.8 }}>
          🔒 All data stored locally.<br />
          No cloud sync. No LLM calls.
        </div>
      </div>
    </nav>
  );
}
