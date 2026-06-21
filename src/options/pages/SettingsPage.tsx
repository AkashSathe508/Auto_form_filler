import { useState, useEffect } from 'react';
import { Sliders, Trash2, Shield, Lock, AlertTriangle, Key } from 'lucide-react';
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
    const next = { ...config, [key]: value };
    setLocalConfig(next);
    await setConfig({ [key]: value });
  };

  const handleWipe = async () => {
    if (!confirm('⚠️ This will permanently delete ALL data — profile, documents, history, and settings. This cannot be undone. Continue?')) return;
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
    <div className="w-full max-w-[1000px] mx-auto p-8 animate-fade-in text-[#F8FAFC]">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight mb-1">Settings</h1>
        <p className="text-[#94A3B8] text-sm">Configure AutoFormFiller behaviour</p>
      </div>

      {/* Matching Engine */}
      <div className="bg-[#111827] border border-white/5 rounded-2xl p-6 mb-6 shadow-sm">
        <h3 className="text-[15px] font-semibold flex items-center gap-2 mb-6 text-[#F8FAFC] pb-4 border-b border-white/5">
          <Sliders size={18} className="text-[#7C3AED]" /> Matching Engine
        </h3>

        <div className="flex justify-between items-start pt-2">
          <div className="flex-1">
            <div className="font-semibold text-[15px] text-[#F8FAFC]">Fuzzy Match Threshold</div>
            <div className="text-[#94A3B8] text-[13px] mt-1">Fields below this confidence score are flagged for review instead of auto-filled. Default: 0.3</div>
          </div>
          <div className="flex flex-col items-end gap-2 w-48 shrink-0">
            <input
              id="fuzzy-threshold"
              type="range"
              min="0.1"
              max="0.9"
              step="0.05"
              value={config.fuzzyThreshold}
              onChange={(e) => update('fuzzyThreshold', parseFloat(e.target.value))}
              className="w-full h-2 bg-white/10 rounded-lg appearance-none cursor-pointer accent-[#7C3AED]"
            />
            <span className="text-[13px] text-[#7C3AED] font-semibold">
              {config.fuzzyThreshold.toFixed(2)}
            </span>
          </div>
        </div>
      </div>

      {/* Privacy / Security */}
      <div className="bg-[#111827] border border-white/5 rounded-2xl p-6 mb-6 shadow-sm">
        <h3 className="text-[15px] font-semibold flex items-center gap-2 mb-2 text-[#F8FAFC] pb-4 border-b border-white/5">
          <Shield size={18} className="text-[#7C3AED]" /> Privacy & Security
        </h3>

        <div className="flex items-center justify-between py-5 border-b border-white/5">
          <div>
            <div className="font-semibold text-[15px] text-[#F8FAFC]">Local Storage Only</div>
            <div className="text-[#94A3B8] text-[13px] mt-1">Data is stored in chrome.storage.local — never synced to Google Account</div>
          </div>
          <div className="px-3 py-1 bg-[#10B981]/10 text-[#10B981] text-[11px] font-bold tracking-wider uppercase rounded-full shrink-0">
            Enforced
          </div>
        </div>

        <div className="flex items-center justify-between py-5 border-b border-white/5">
          <div>
            <div className="font-semibold text-[15px] text-[#F8FAFC]">AES-256-GCM Encryption</div>
            <div className="text-[#94A3B8] text-[13px] mt-1">Profile and documents encrypted at rest using Web Crypto API</div>
          </div>
          <div className="px-3 py-1 bg-[#10B981]/10 text-[#10B981] text-[11px] font-bold tracking-wider uppercase rounded-full shrink-0">
            Active
          </div>
        </div>

        <div className="flex items-center justify-between py-5 border-b border-white/5">
          <div>
            <div className="font-semibold text-[15px] text-[#F8FAFC]">No Network Requests</div>
            <div className="text-[#94A3B8] text-[13px] mt-1">Extension never makes outbound network calls — all matching is local</div>
          </div>
          <div className="px-3 py-1 bg-[#10B981]/10 text-[#10B981] text-[11px] font-bold tracking-wider uppercase rounded-full shrink-0">
            Verified
          </div>
        </div>

        <div className="flex items-center justify-between pt-5">
          <div>
            <div className="font-semibold text-[15px] text-[#F8FAFC]">No Submit Auto-Click</div>
            <div className="text-[#94A3B8] text-[13px] mt-1">Submit/Finish/Pay buttons are blocked at code level — user must always submit manually</div>
          </div>
          <div className="px-3 py-1 bg-[#10B981]/10 text-[#10B981] text-[11px] font-bold tracking-wider uppercase rounded-full shrink-0">
            Hard-Blocked
          </div>
        </div>
      </div>

      {/* Change Passphrase */}
      {hasProfile && (
        <div className="bg-[#111827] border border-white/5 rounded-2xl p-6 mb-6 shadow-sm">
          <h3 className="text-[15px] font-semibold flex items-center gap-2 mb-6 text-[#F8FAFC] pb-4 border-b border-white/5">
            <Key size={18} className="text-[#7C3AED]" /> Change Passphrase
          </h3>
          
          <div className="flex flex-col gap-5 max-w-[400px]">
            <div>
              <label className="block text-[12px] font-bold text-[#94A3B8] uppercase tracking-wider mb-2">Current Passphrase</label>
              <input
                type="password"
                className="w-full bg-[#09090B] border border-white/10 rounded-xl px-4 py-2.5 text-[14px] text-white outline-none focus:border-[#7C3AED] focus:ring-1 focus:ring-[#7C3AED]/50 transition-all placeholder:text-[#64748B]"
                value={oldPassphrase}
                onChange={(e) => setOldPassphrase(e.target.value)}
                placeholder="Enter current passphrase"
              />
            </div>
            <div>
              <label className="block text-[12px] font-bold text-[#94A3B8] uppercase tracking-wider mb-2">New Passphrase</label>
              <input
                type="password"
                className="w-full bg-[#09090B] border border-white/10 rounded-xl px-4 py-2.5 text-[14px] text-white outline-none focus:border-[#7C3AED] focus:ring-1 focus:ring-[#7C3AED]/50 transition-all placeholder:text-[#64748B]"
                value={newPassphrase}
                onChange={(e) => setNewPassphrase(e.target.value)}
                placeholder="Min 6 characters"
              />
            </div>
            <div>
              <label className="block text-[12px] font-bold text-[#94A3B8] uppercase tracking-wider mb-2">Confirm New Passphrase</label>
              <input
                type="password"
                className="w-full bg-[#09090B] border border-white/10 rounded-xl px-4 py-2.5 text-[14px] text-white outline-none focus:border-[#7C3AED] focus:ring-1 focus:ring-[#7C3AED]/50 transition-all placeholder:text-[#64748B]"
                value={confirmPassphrase}
                onChange={(e) => setConfirmPassphrase(e.target.value)}
                placeholder="Retype new passphrase"
              />
            </div>
            
            <button
              className="mt-2 inline-flex items-center justify-center bg-gradient-to-r from-[#7C3AED] to-[#2563EB] hover:-translate-y-0.5 hover:shadow-[0_8px_20px_rgba(124,58,237,0.3)] transition-all text-white text-[14px] font-semibold py-2.5 px-6 rounded-xl self-start disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none disabled:shadow-none"
              onClick={handleChangePassphrase}
              disabled={changingPassphrase}
            >
              {changingPassphrase ? 'Migrating Vault...' : 'Update Passphrase'}
            </button>

            {passphraseMsg && (
              <p className={`text-[13px] mt-1 ${passphraseMsg.type === 'error' ? 'text-[#EF4444]' : 'text-[#10B981]'}`}>
                {passphraseMsg.text}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Danger Zone */}
      <div className="bg-[#EF4444]/5 border border-[#EF4444]/20 rounded-2xl p-6 shadow-sm">
        <h3 className="text-[15px] font-semibold flex items-center gap-2 mb-6 text-[#EF4444] pb-4 border-b border-[#EF4444]/20">
          <AlertTriangle size={18} /> Danger Zone
        </h3>
        
        <div className="flex justify-between items-center pt-2">
          <div>
            <div className="font-semibold text-[15px] text-[#EF4444]">Wipe All Data</div>
            <div className="text-[#94A3B8] text-[13px] mt-1">Permanently delete profile, documents, history, and settings. Irreversible.</div>
          </div>
          <button
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl border border-[#EF4444]/40 text-[#EF4444] text-[14px] font-semibold hover:bg-[#EF4444]/10 hover:-translate-y-0.5 transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
            onClick={handleWipe}
            disabled={wiping}
          >
            <Trash2 size={16} />
            {wiping ? 'Wiping…' : 'Wipe All'}
          </button>
        </div>

        {msg && (
          <p className="text-[13px] text-[#EF4444] mt-4">{msg}</p>
        )}
      </div>

      {/* Lock Icon Watermark */}
      <div className="flex items-center gap-2 py-8 text-[#64748B] text-[12px]">
        <Lock size={14} />
        AutoFormFiller v1.0.0 — Zero cloud, zero LLM, zero data exfiltration.
      </div>
    </div>
  );
}
