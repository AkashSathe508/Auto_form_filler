import { useState, useEffect } from 'react';
import { Settings, Sliders, Trash2, Shield, Lock, AlertTriangle, Key } from 'lucide-react';
import { getConfig, setConfig, wipeAllData, changeVaultPassphrase, profileExists, type AppConfig } from '../../storage/vault';
import { useVault } from '../context/VaultContext';

export default function SettingsPage() {
  const [config, setLocalConfig] = useState<AppConfig | null>(null);
  const [hasProfile, setHasProfile] = useState(false);
  const [wiping, setWiping]      = useState(false);
  const [msg, setMsg]            = useState('');

  const { setPassphrase } = useVault();

  const [oldPassphrase, setOldPassphrase] = useState('');
  const [newPassphrase, setNewPassphrase] = useState('');
  const [confirmPassphrase, setConfirmPassphrase] = useState('');
  const [passphraseMsg, setPassphraseMsg] = useState<{ text: string, type: 'error' | 'success' } | null>(null);
  const [changingPassphrase, setChangingPassphrase] = useState(false);

  useEffect(() => {
    getConfig().then(setLocalConfig).catch(console.error);
    profileExists().then(setHasProfile).catch(console.error);
  }, []);

  const update = async (key: keyof AppConfig, value: AppConfig[keyof AppConfig]) => {
    if (!config) return;
    console.log(`[Theme Trace] Theme selection event fires. key=${key}, value=${value}`);
    const next = { ...config, [key]: value };
    console.log(`[Theme Trace] Theme state changes locally to: ${next.theme}`);
    setLocalConfig(next);
    await setConfig({ [key]: value });
  };

  const handleWipe = async () => {
    if (!confirm('⚠️ This will permanently delete ALL data — profile, documents, settings. This cannot be undone. Continue?')) return;
    setWiping(true);
    await wipeAllData();
    setMsg('All data wiped. Extension reset to factory defaults.');
    setWiping(false);
  };

  const handleChangePassphrase = async () => {
    setPassphraseMsg(null);
    if (!oldPassphrase) {
      setPassphraseMsg({ text: 'Current passphrase is required.', type: 'error' });
      return;
    }
    if (newPassphrase.length < 6) {
      setPassphraseMsg({ text: 'New passphrase must be at least 6 characters long.', type: 'error' });
      return;
    }
    if (newPassphrase !== confirmPassphrase) {
      setPassphraseMsg({ text: 'New passphrases do not match.', type: 'error' });
      return;
    }
    
    setChangingPassphrase(true);
    try {
      await changeVaultPassphrase(oldPassphrase, newPassphrase);
      setPassphraseMsg({ text: 'Passphrase changed successfully. All data re-encrypted.', type: 'success' });
      setOldPassphrase('');
      setNewPassphrase('');
      setConfirmPassphrase('');
      setPassphrase(newPassphrase); // Update context so the vault stays unlocked
    } catch (e) {
      setPassphraseMsg({ text: e instanceof Error ? e.message : 'Failed to change passphrase.', type: 'error' });
    } finally {
      setChangingPassphrase(false);
    }
  };

  if (!config) return null;

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">Settings</h1>
        <p className="page-subtitle">Configure AutoFormFiller behaviour</p>
      </div>

      {/* Fuzzy Threshold */}
      <div className="glass-card" style={{ padding: '24px', marginBottom: '20px' }}>
        <div className="form-section-title" style={{ paddingBottom: '12px', borderBottom: '1px solid var(--border-subtle)', marginBottom: '16px' }}>
          <Sliders size={14} /> Matching Engine
        </div>

        <div className="setting-row">
          <div className="setting-info">
            <div className="setting-title">Fuzzy Match Threshold</div>
            <div className="setting-desc">Fields below this confidence score are flagged for review instead of auto-filled. Default: 0.3</div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px' }}>
            <input
              id="fuzzy-threshold"
              type="range"
              min="0.1"
              max="0.9"
              step="0.05"
              value={config.fuzzyThreshold}
              onChange={(e) => update('fuzzyThreshold', parseFloat(e.target.value))}
              style={{ width: '120px', accentColor: 'var(--clr-brand-purple)' }}
            />
            <span style={{ fontSize: '12px', color: 'var(--text-accent)', fontWeight: 600 }}>
              {config.fuzzyThreshold.toFixed(2)}
            </span>
          </div>
        </div>
      </div>

      {/* Theme */}
      <div className="glass-card" style={{ padding: '24px', marginBottom: '20px' }}>
        <div className="form-section-title" style={{ paddingBottom: '12px', borderBottom: '1px solid var(--border-subtle)', marginBottom: '16px' }}>
          <Settings size={14} /> Appearance
        </div>
        <div className="setting-row" style={{ borderBottom: 'none' }}>
          <div className="setting-info">
            <div className="setting-title">Theme</div>
            <div className="setting-desc">Choose colour scheme for the dashboard</div>
          </div>
          <select
            id="theme-select"
            className="input"
            style={{ width: '140px' }}
            value={config.theme}
            onChange={(e) => update('theme', e.target.value as AppConfig['theme'])}
          >
            <option value="dark">Dark</option>
            <option value="light">Light</option>
            <option value="system">System</option>
          </select>
        </div>
      </div>

      {/* Privacy / Security */}
      <div className="glass-card" style={{ padding: '24px', marginBottom: '20px' }}>
        <div className="form-section-title" style={{ paddingBottom: '12px', borderBottom: '1px solid var(--border-subtle)', marginBottom: '16px' }}>
          <Shield size={14} /> Privacy & Security
        </div>

        <div className="setting-row">
          <div className="setting-info">
            <div className="setting-title">Local Storage Only</div>
            <div className="setting-desc">Data is stored in chrome.storage.local — never synced to Google Account</div>
          </div>
          <span className="badge badge-success">Enforced</span>
        </div>

        <div className="setting-row">
          <div className="setting-info">
            <div className="setting-title">AES-256-GCM Encryption</div>
            <div className="setting-desc">Profile and documents encrypted at rest using Web Crypto API</div>
          </div>
          <span className="badge badge-success">Active</span>
        </div>

        <div className="setting-row">
          <div className="setting-info">
            <div className="setting-title">No Network Requests</div>
            <div className="setting-desc">Extension never makes outbound network calls — all matching is local</div>
          </div>
          <span className="badge badge-success">Verified</span>
        </div>

        <div className="setting-row" style={{ borderBottom: 'none' }}>
          <div className="setting-info">
            <div className="setting-title">No Submit Auto-Click</div>
            <div className="setting-desc">Submit/Finish/Pay buttons are blocked at code level — user must always submit manually</div>
          </div>
          <span className="badge badge-success">Hard-Blocked</span>
        </div>
      </div>

      {/* Change Passphrase */}
      {hasProfile && (
        <div className="glass-card" style={{ padding: '24px', marginBottom: '20px' }}>
          <div className="form-section-title" style={{ paddingBottom: '12px', borderBottom: '1px solid var(--border-subtle)', marginBottom: '16px' }}>
            <Key size={14} /> Change Passphrase
          </div>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', maxWidth: '400px' }}>
            <div>
              <label className="label">Current Passphrase</label>
              <input
                type="password"
                className="input"
                value={oldPassphrase}
                onChange={(e) => setOldPassphrase(e.target.value)}
                placeholder="Enter current passphrase"
              />
            </div>
            <div>
              <label className="label">New Passphrase</label>
              <input
                type="password"
                className="input"
                value={newPassphrase}
                onChange={(e) => setNewPassphrase(e.target.value)}
                placeholder="Min 6 characters"
              />
            </div>
            <div>
              <label className="label">Confirm New Passphrase</label>
              <input
                type="password"
                className="input"
                value={confirmPassphrase}
                onChange={(e) => setConfirmPassphrase(e.target.value)}
                placeholder="Retype new passphrase"
              />
            </div>
            
            <button
              className="btn-primary"
              style={{ alignSelf: 'flex-start', marginTop: '8px' }}
              onClick={handleChangePassphrase}
              disabled={changingPassphrase}
            >
              {changingPassphrase ? 'Migrating Vault...' : 'Update Passphrase'}
            </button>

            {passphraseMsg && (
              <p style={{ fontSize: '13px', color: passphraseMsg.type === 'error' ? 'var(--clr-error)' : 'var(--clr-success)', marginTop: '4px' }}>
                {passphraseMsg.text}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Danger Zone */}
      <div className="glass-card" style={{ padding: '24px', borderColor: 'rgba(239,68,68,0.2)', background: 'rgba(239,68,68,0.03)' }}>
        <div className="form-section-title" style={{ paddingBottom: '12px', borderBottom: '1px solid rgba(239,68,68,0.2)', marginBottom: '16px', color: 'var(--clr-error)' }}>
          <AlertTriangle size={14} /> Danger Zone
        </div>
        <div className="setting-row" style={{ borderBottom: 'none' }}>
          <div className="setting-info">
            <div className="setting-title" style={{ color: 'var(--clr-error)' }}>Wipe All Data</div>
            <div className="setting-desc">Permanently delete profile, documents, history, and settings. Irreversible.</div>
          </div>
          <button
            id="btn-wipe-data"
            className="btn-secondary"
            style={{ borderColor: 'rgba(239,68,68,0.4)', color: 'var(--clr-error)' }}
            onClick={handleWipe}
            disabled={wiping}
          >
            <Trash2 size={14} />
            {wiping ? 'Wiping…' : 'Wipe All'}
          </button>
        </div>

        {msg && (
          <p style={{ fontSize: '13px', color: 'var(--clr-error)', marginTop: '12px' }}>{msg}</p>
        )}
      </div>

      {/* Lock Icon Watermark */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '20px 0', color: 'var(--text-muted)', fontSize: '12px' }}>
        <Lock size={12} />
        AutoFormFiller v1.0.0 — Zero cloud, zero LLM, zero data exfiltration.
      </div>
    </div>
  );
}
