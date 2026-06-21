import { NavLink, useNavigate } from 'react-router-dom';
import { Zap, LayoutDashboard, User, FileText, History, Settings, ShieldCheck, CheckCircle2 } from 'lucide-react';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard',      icon: <LayoutDashboard size={18} /> },
  { to: '/profile',   label: 'My Profile',     icon: <User size={18} /> },
  { to: '/documents', label: 'Document Vault', icon: <FileText size={18} /> },
  { to: '/history',   label: 'Activity',       icon: <History size={18} /> },
  { to: '/settings',  label: 'Settings',       icon: <Settings size={18} /> },
];

export default function Sidebar() {
  const navigate = useNavigate();
  const timeString = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  return (
    /* .sidebar from options.css guarantees: width:240px, height:100vh, sticky, overflow-y:auto, flex-col */
    <nav className="sidebar" style={{ background: '#09090B', borderRight: '1px solid rgba(255,255,255,0.05)', color: '#F8FAFC', padding: '24px 12px', gap: 0 }}>

      {/* Logo */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '0 8px', marginBottom: '36px' }}>
        <div style={{
          width: 40, height: 40, borderRadius: 12,
          background: '#7C3AED',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          boxShadow: '0 0 20px rgba(124,58,237,0.3)',
          flexShrink: 0,
        }}>
          <Zap size={22} color="white" fill="white" />
        </div>
        <div>
          <div style={{ fontSize: 17, fontWeight: 700, letterSpacing: '-0.01em', color: '#F8FAFC' }}>AutoFormFiller</div>
          <div style={{ fontSize: 11, color: '#94A3B8' }}>Fill Once. Apply Everywhere.</div>
        </div>
      </div>

      {/* Navigation */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.label}
            to={item.to}
            id={`nav-${item.label.replace(/\s+/g, '-').toLowerCase()}`}
            style={({ isActive }) => ({
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              padding: '10px 12px',
              borderRadius: 12,
              fontSize: 14,
              fontWeight: 500,
              textDecoration: 'none',
              transition: 'all 0.2s ease',
              border: isActive && item.to !== '#' ? '1px solid rgba(255,255,255,0.06)' : '1px solid transparent',
              background: isActive && item.to !== '#' ? '#111827' : 'transparent',
              color: isActive && item.to !== '#' ? '#F8FAFC' : '#94A3B8',
            })}
          >
            {({ isActive }) => (
              <>
                <span style={{ color: isActive && item.to !== '#' ? '#7C3AED' : '#94A3B8', display: 'flex' }}>
                  {item.icon}
                </span>
                {item.label}
              </>
            )}
          </NavLink>
        ))}
      </div>

      {/* Spacer */}
      <div style={{ flex: 1, minHeight: 16 }} />

      {/* Security Card */}
      <div style={{
        background: '#111827',
        border: '1px solid rgba(255,255,255,0.06)',
        borderRadius: 16,
        padding: 20,
      }}>
        {/* Title */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600, fontSize: 14, marginBottom: 16, color: '#F8FAFC' }}>
          <ShieldCheck size={18} color="#7C3AED" /> Your data is safe
        </div>

        {/* Checkmarks */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 20 }}>
          {['AES-256 Encryption', 'Local Storage Only', 'No Cloud. No Sync.'].map((label) => (
            <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: '#94A3B8' }}>
              <CheckCircle2 size={14} color="#22C55E" style={{ flexShrink: 0 }} />
              {label}
            </div>
          ))}
        </div>

        {/* Divider + last unlocked */}
        <div style={{ borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: 16, marginBottom: 14 }}>
          <div style={{ fontSize: 11, color: '#94A3B8', marginBottom: 4 }}>Last unlocked</div>
          <div style={{ fontSize: 12, fontWeight: 500, color: '#F8FAFC' }}>Today, {timeString}</div>
        </div>

        {/* Button */}
        <button
          onClick={() => navigate('/settings')}
          style={{
            width: '100%',
            padding: '10px 0',
            borderRadius: 12,
            border: '1px solid rgba(124,58,237,0.35)',
            background: 'transparent',
            color: '#7C3AED',
            fontSize: 13,
            fontWeight: 600,
            cursor: 'pointer',
            transition: 'background 0.2s ease',
          }}
          onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(124,58,237,0.1)')}
          onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
        >
          Change Passphrase
        </button>
      </div>
    </nav>
  );
}
