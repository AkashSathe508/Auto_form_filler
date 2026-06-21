import React, { useState } from 'react';
import { Upload, FileText, Trash2, Lock, AlertTriangle } from 'lucide-react';
import { saveDocument, loadProfile, saveProfile, deleteDocument } from '../../storage/vault';
import type { DocumentType, UserProfile } from '../../shared/types';

const DOC_TYPES: { value: DocumentType; label: string }[] = [
  { value: 'aadhaar',              label: 'Aadhaar Card' },
  { value: 'pan',                  label: 'PAN Card' },
  { value: 'marksheet_10',         label: '10th Marksheet' },
  { value: 'marksheet_12',         label: '12th Marksheet' },
  { value: 'transfer_certificate', label: 'Transfer Certificate' },
  { value: 'income_certificate',   label: 'Income Certificate' },
  { value: 'caste_certificate',    label: 'Caste Certificate' },
  { value: 'photo',                label: 'Passport Photo' },
  { value: 'signature',            label: 'Signature' },
  { value: 'other',                label: 'Other' },
];

const EMPTY_PROFILE: UserProfile = {
  id: crypto.randomUUID(),
  createdAt: Date.now(),
  updatedAt: Date.now(),
  personal: {
    fullName: '', firstName: '', middleName: '', lastName: '',
    dob: '', gender: 'prefer_not_to_say', category: '',
    nationality: 'Indian', religion: '', motherTongue: '',
    aadhaarNumber: '',
  },
  contact:  { email: '', phone: '', alternatePhone: '' },
  address:  { line1: '', line2: '', city: '', district: '', state: '', pincode: '', country: 'India' },
  parents:  { fatherName: '', fatherOccupation: '', motherName: '', motherOccupation: '', annualIncome: '' },
  education: [],
  documents: [],
  subjects: {
    physics: '', chemistry: '', mathematics: '', biology: '',
    cs: '', english: '', commerce: '', arts: ''
  },
  preferences: {
    preference1: '', preference2: '', preference3: '',
    universityPreference1: '', universityPreference2: '', universityPreference3: '',
    examCentre: '', examMedium: ''
  },
  declarations: {
    agreeDeclaration: 'true'
  }
};

import { useVault } from '../context/VaultContext';

export default function DocumentsPage() {
  const { passphrase, setPassphrase, profile, setProfile, unlocked, setUnlocked } = useVault();
  const docs = profile?.documents || [];
  const [selectedType, setSelectedType] = useState<DocumentType>('marksheet_10');
  const [uploading, setUploading] = useState(false);
  const [msg, setMsg]             = useState('');
  const [showAadhaarConsent, setShowAadhaarConsent] = useState(false);
  const [pendingFile, setPendingFile] = useState<File | null>(null);

  const handleLoad = async () => {
    if (!passphrase) { setMsg('Please enter a passphrase.'); return; }
    try {
      const loaded = await loadProfile(passphrase);
      if (loaded) {
        setProfile(loaded);
        setUnlocked(true);
        setMsg('Vault unlocked ✓');
      } else {
        const newProfile = { ...EMPTY_PROFILE };
        setProfile(newProfile);
        setUnlocked(true);
        setMsg('No profile found. Created a new vault to hold your documents.');
      }
    } catch {
      setMsg('Wrong passphrase. Try again.');
      setUnlocked(false);
    }
  };

  const handleUpload = async (file: File) => {
    if (selectedType === 'aadhaar') {
      setPendingFile(file);
      setShowAadhaarConsent(true);
      return;
    }
    await doUpload(file);
  };

  const doUpload = async (file: File) => {
    if (!passphrase || !profile) { setMsg('Unlock the vault first.'); return; }
    setUploading(true);
    try {
      const ref = await saveDocument(file, selectedType, passphrase);
      const updatedDocs = [...docs, ref];
      const updatedProfile = {
        ...profile,
        documents: updatedDocs,
        updatedAt: Date.now(),
      };
      await saveProfile(updatedProfile, passphrase);
      setProfile(updatedProfile);
      setMsg(`"${file.name}" encrypted and stored ✓`);
    } catch (e) {
      setMsg(`Upload failed: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setUploading(false);
      setPendingFile(null);
      setShowAadhaarConsent(false);
    }
  };

  const handleDelete = async (docId: string) => {
    if (!passphrase || !profile) { setMsg('Unlock the vault first.'); return; }
    try {
      await deleteDocument(docId);
      const updatedDocs = docs.filter((d) => d.id !== docId);
      const updatedProfile = {
        ...profile,
        documents: updatedDocs,
        updatedAt: Date.now(),
      };
      await saveProfile(updatedProfile, passphrase);
      setProfile(updatedProfile);
      setMsg('Document removed.');
    } catch (e) {
      setMsg(`Failed to delete document: ${e instanceof Error ? e.message : String(e)}`);
    }
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file) void handleUpload(file);
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">Documents</h1>
        <p className="page-subtitle">All documents are encrypted at rest — never stored as plain files.</p>
      </div>

      {/* Aadhaar Consent Dialog */}
      {showAadhaarConsent && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100,
        }}>
          <div className="glass-card" style={{ maxWidth: '500px', padding: '32px', margin: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
              <AlertTriangle size={24} color="var(--clr-warning)" />
              <h2 style={{ fontSize: '18px', fontWeight: 700 }}>Aadhaar OCR Consent</h2>
            </div>
            <p style={{ fontSize: '14px', color: 'var(--text-secondary)', lineHeight: 1.8, marginBottom: '16px' }}>
              {"You're about to upload an Aadhaar card. AutoFormFiller:"}
            </p>
            <ul style={{ fontSize: '14px', color: 'var(--text-secondary)', lineHeight: 2, paddingLeft: '20px', marginBottom: '20px' }}>
              <li>📵 <strong>Never transmits</strong> Aadhaar data anywhere</li>
              <li>🔒 Stores only the <strong>last 4 digits</strong> of your Aadhaar number (XXXX-XXXX-1234)</li>
              <li>🛡️ The full Aadhaar number is <strong>never stored</strong> on disk</li>
              <li>⚙️ OCR runs <strong>locally</strong> in an offscreen browser context</li>
            </ul>
            <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '20px' }}>
              This complies with UIDAI guidelines. You may opt out and upload a non-Aadhaar document instead.
            </p>
            <div style={{ display: 'flex', gap: '12px' }}>
              <button id="btn-aadhaar-consent-accept" className="btn-primary" onClick={() => pendingFile && doUpload(pendingFile)}>
                I Consent — Proceed
              </button>
              <button id="btn-aadhaar-consent-reject" className="btn-secondary" onClick={() => { setShowAadhaarConsent(false); setPendingFile(null); }}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Passphrase Unlock */}
      {!unlocked && (
        <div className="glass-card" style={{ padding: '24px', marginBottom: '24px' }}>
          <div className="form-section-title"><Lock size={14} /> Unlock Vault</div>
          <div style={{ display: 'flex', gap: '12px', marginTop: '12px' }}>
            <input
              id="doc-passphrase"
              type="password"
              className="input"
              placeholder="Enter your vault passphrase to access documents"
              value={passphrase}
              onChange={(e) => setPassphrase(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleLoad()}
            />
            <button id="btn-unlock-docs" className="btn-primary" onClick={handleLoad} style={{ whiteSpace: 'nowrap' }}>
              Unlock
            </button>
          </div>
          {msg && <p style={{ marginTop: '8px', fontSize: '13px', color: 'var(--clr-error)' }}>{msg}</p>}
        </div>
      )}

      {unlocked && (
        <>
          {msg && (
            <div style={{ padding: '12px 16px', background: 'rgba(16,185,129,0.1)', borderRadius: 'var(--radius-md)', marginBottom: '16px', fontSize: '13px', color: 'var(--clr-success)', border: '1px solid rgba(16,185,129,0.2)' }}>
              {msg}
            </div>
          )}

          {/* Upload Zone */}
          <div className="glass-card" style={{ padding: '24px', marginBottom: '24px' }}>
            <div style={{ marginBottom: '16px' }}>
              <label className="label" htmlFor="doc-type">Document Type</label>
              <select
                id="doc-type"
                className="input"
                value={selectedType}
                onChange={(e) => setSelectedType(e.target.value as DocumentType)}
                style={{ maxWidth: '300px' }}
              >
                {DOC_TYPES.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
              </select>
            </div>

            <div
              className="doc-upload-zone"
              onDrop={onDrop}
              onDragOver={(e) => e.preventDefault()}
              onClick={() => document.getElementById('doc-file-input')?.click()}
            >
              <Upload size={32} color="var(--clr-accent)" />
              <div style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-primary)' }}>
                Drop a file here or click to upload
              </div>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                PDF, JPG, PNG — Encrypted with AES-256-GCM before storage
              </div>
              {uploading && <div style={{ fontSize: '13px', color: 'var(--clr-accent)' }}>Encrypting…</div>}
            </div>
            <input
              id="doc-file-input"
              type="file"
              accept=".pdf,.jpg,.jpeg,.png"
              style={{ display: 'none' }}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleUpload(file);
              }}
            />
          </div>

          {/* Document List */}
          {docs.length > 0 && (
            <div className="doc-grid">
              {docs.map((doc) => (
                <div key={doc.id} className="glass-card doc-card">
                  <FileText size={24} color="var(--clr-accent)" />
                  <div style={{ fontWeight: 600, fontSize: '13px', color: 'var(--text-primary)' }}>{doc.fileName}</div>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                    {DOC_TYPES.find((d) => d.value === doc.type)?.label}
                  </div>
                  <span className="badge badge-success">Encrypted</span>
                  <button
                    id={`btn-delete-doc-${doc.id}`}
                    className="btn-ghost"
                    onClick={() => handleDelete(doc.id)}
                    style={{ color: 'var(--clr-error)', fontSize: '12px' }}
                  >
                    <Trash2 size={12} /> Remove
                  </button>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
