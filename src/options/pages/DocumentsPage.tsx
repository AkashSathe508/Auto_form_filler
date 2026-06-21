import React, { useState } from 'react';
import { Upload, FileText, Trash2, Lock, AlertTriangle, Eye, ZoomIn, ZoomOut, X } from 'lucide-react';
import { saveDocument, loadProfile, saveProfile, deleteDocument, loadDocumentBlob } from '../../storage/vault';
import type { DocumentType, UserProfile, DocumentRef } from '../../shared/types';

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

const OTHER_DOC_OPTIONS = [
  'Income Certificate',
  'Domicile Certificate',
  'Caste Certificate',
  'EWS Certificate',
  'Disability Certificate',
  'Aadhaar Card',
  'PAN Card',
  'Birth Certificate',
  'Passport',
  'Driving License',
  'Marksheet',
  'Transfer Certificate',
  'Character Certificate',
  'Custom/Other'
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
  const [showDuplicateModal, setShowDuplicateModal] = useState(false);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  
  // Other Document Prompt
  const [showOtherPrompt, setShowOtherPrompt] = useState(false);
  const [otherDocType, setOtherDocType] = useState('Income Certificate');
  const [otherDocCustomName, setOtherDocCustomName] = useState('');
  
  // Preview State
  const [previewDoc, setPreviewDoc] = useState<DocumentRef | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [previewSize, setPreviewSize] = useState<number>(0);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState('');
  const [zoom, setZoom] = useState(1);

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
    if (selectedType !== 'other') {
      const typeExists = docs.some((d) => d.type === selectedType);
      if (typeExists) {
        setShowDuplicateModal(true);
        return;
      }
    }

    if (selectedType === 'aadhaar') {
      setPendingFile(file);
      setShowAadhaarConsent(true);
      return;
    }
    if (selectedType === 'other') {
      setPendingFile(file);
      setShowOtherPrompt(true);
      return;
    }
    await doUpload(file);
  };

  const doUpload = async (file: File, customName?: string) => {
    if (!passphrase || !profile) { setMsg('Unlock the vault first.'); return; }
    setUploading(true);
    try {
      const ref = await saveDocument(file, selectedType, passphrase, customName);
      const updatedDocs = [...docs, ref];
      const updatedProfile = {
        ...profile,
        documents: updatedDocs,
        updatedAt: Date.now(),
      };
      await saveProfile(updatedProfile, passphrase);
      setProfile(updatedProfile);
      setMsg(`"${customName || file.name}" encrypted and stored ✓`);
    } catch (e) {
      setMsg(`Upload failed: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setUploading(false);
      setPendingFile(null);
      setShowAadhaarConsent(false);
      setShowOtherPrompt(false);
      setOtherDocType('Income Certificate');
      setOtherDocCustomName('');
    }
  };

  const handleView = async (doc: DocumentRef) => {
    if (!passphrase) return;
    setPreviewDoc(doc);
    setPreviewLoading(true);
    setPreviewError('');
    setPreviewUrl('');
    setZoom(1);

    try {
      const buffer = await loadDocumentBlob(doc.id, passphrase);
      const blob = new Blob([buffer], { type: doc.mimeType });
      setPreviewSize(blob.size);
      setPreviewUrl(URL.createObjectURL(blob));
    } catch (e) {
      setPreviewError(`Failed to load document: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setPreviewLoading(false);
    }
  };

  const closePreview = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewDoc(null);
    setPreviewUrl('');
    setPreviewError('');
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

      {/* Duplicate Document Modal */}
      {showDuplicateModal && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100,
        }}>
          <div className="glass-card" style={{ maxWidth: '500px', padding: '32px', margin: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
              <AlertTriangle size={24} color="var(--clr-danger)" />
              <h2 style={{ fontSize: '18px', fontWeight: 700 }}>Document Already Exists</h2>
            </div>
            <p style={{ fontSize: '14px', color: 'var(--text-secondary)', lineHeight: 1.8, marginBottom: '24px' }}>
              This document type has already been uploaded. Please remove the existing document before uploading a new one.
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button className="btn-primary" onClick={() => setShowDuplicateModal(false)}>
                Acknowledge
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Other Document Type Prompt */}
      {showOtherPrompt && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100,
        }}>
          <div className="glass-card" style={{ width: '400px', maxWidth: '90%', padding: '32px' }}>
            <h2 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '16px', color: 'var(--text-primary)' }}>
              Specify Document Type
            </h2>
            <div style={{ marginBottom: '16px' }}>
              <label className="label">What kind of document is this?</label>
              <select
                className="input"
                value={otherDocType}
                onChange={(e) => setOtherDocType(e.target.value)}
              >
                {OTHER_DOC_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>{opt}</option>
                ))}
              </select>
            </div>
            
            {otherDocType === 'Custom/Other' && (
              <div style={{ marginBottom: '16px' }}>
                <label className="label">Enter Custom Name</label>
                <input
                  type="text"
                  className="input"
                  placeholder="e.g. Scholarship Approval Letter"
                  value={otherDocCustomName}
                  onChange={(e) => setOtherDocCustomName(e.target.value)}
                />
              </div>
            )}
            
            <div style={{ display: 'flex', gap: '12px', marginTop: '24px' }}>
              <button
                className="btn-primary"
                onClick={() => {
                  const nameToSave = otherDocType === 'Custom/Other' ? otherDocCustomName.trim() : otherDocType;
                  if (!nameToSave && otherDocType === 'Custom/Other') {
                    alert('Please enter a custom name');
                    return;
                  }

                  const nameExists = docs.some((d) => d.type === 'other' && d.customName === nameToSave);
                  if (nameExists) {
                    setShowDuplicateModal(true);
                    setShowOtherPrompt(false);
                    setPendingFile(null);
                    return;
                  }

                  if (pendingFile) doUpload(pendingFile, nameToSave);
                }}
              >
                Upload Document
              </button>
              <button
                className="btn-secondary"
                onClick={() => {
                  setShowOtherPrompt(false);
                  setPendingFile(null);
                }}
              >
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
                  <div style={{ fontWeight: 600, fontSize: '13px', color: 'var(--text-primary)', wordBreak: 'break-word', textAlign: 'center' }}>
                    {doc.customName || doc.fileName}
                  </div>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                    {DOC_TYPES.find((d) => d.value === doc.type)?.label}
                  </div>
                  <span className="badge badge-success" style={{ marginBottom: '8px' }}>Encrypted</span>
                  <div style={{ display: 'flex', gap: '8px', marginTop: 'auto', width: '100%' }}>
                    <button
                      id={`btn-view-doc-${doc.id}`}
                      className="btn-ghost"
                      onClick={() => handleView(doc)}
                      style={{ color: 'var(--clr-accent)', fontSize: '12px', flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}
                    >
                      <Eye size={12} /> View
                    </button>
                    <button
                      id={`btn-delete-doc-${doc.id}`}
                      className="btn-ghost"
                      onClick={() => handleDelete(doc.id)}
                      style={{ color: 'var(--clr-error)', fontSize: '12px', flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}
                    >
                      <Trash2 size={12} /> Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* Document Preview Modal */}
      {previewDoc && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.85)',
          display: 'flex', flexDirection: 'column', zIndex: 1000,
        }}>
          {/* Header */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 24px', background: 'var(--surface-1)', borderBottom: '1px solid var(--border-subtle)' }}>
            <div>
              <h2 style={{ fontSize: '16px', fontWeight: 600, color: 'var(--text-primary)' }}>{previewDoc.customName || previewDoc.fileName}</h2>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>
                Uploaded: {new Date(previewDoc.uploadedAt).toLocaleString()} • Size: {previewSize ? (previewSize / 1024).toFixed(1) + ' KB' : previewDoc.fileSize ? (previewDoc.fileSize / 1024).toFixed(1) + ' KB' : '...'}
              </div>
            </div>
            <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
              {previewDoc.mimeType.startsWith('image/') && previewUrl && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'var(--surface-2)', padding: '4px 8px', borderRadius: 'var(--radius-sm)' }}>
                  <button onClick={() => setZoom(z => Math.max(0.5, z - 0.25))} style={{ background: 'transparent', border: 'none', color: 'var(--text-primary)', cursor: 'pointer', padding: '4px' }}><ZoomOut size={16} /></button>
                  <span style={{ fontSize: '12px', width: '40px', textAlign: 'center', color: 'var(--text-primary)' }}>{Math.round(zoom * 100)}%</span>
                  <button onClick={() => setZoom(z => Math.min(3, z + 0.25))} style={{ background: 'transparent', border: 'none', color: 'var(--text-primary)', cursor: 'pointer', padding: '4px' }}><ZoomIn size={16} /></button>
                </div>
              )}
              <button onClick={closePreview} style={{ background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', padding: '8px' }}>
                <X size={24} />
              </button>
            </div>
          </div>

          {/* Body */}
          <div style={{ flex: 1, overflow: 'auto', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px' }}>
            {previewLoading && <div style={{ color: 'var(--text-muted)' }}>Decrypting document...</div>}
            {previewError && <div style={{ color: 'var(--clr-error)' }}>{previewError}</div>}
            
            {!previewLoading && !previewError && previewUrl && previewDoc.mimeType.startsWith('image/') && (
              <img src={previewUrl} alt={previewDoc.fileName} style={{ transform: `scale(${zoom})`, transformOrigin: 'center center', transition: 'transform 0.2s ease', maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} />
            )}
            
            {!previewLoading && !previewError && previewUrl && previewDoc.mimeType === 'application/pdf' && (
              <iframe src={previewUrl} style={{ width: '100%', height: '100%', border: 'none', backgroundColor: 'white', borderRadius: 'var(--radius-md)' }} title={previewDoc.fileName} />
            )}
            
            {!previewLoading && !previewError && previewUrl && !previewDoc.mimeType.startsWith('image/') && previewDoc.mimeType !== 'application/pdf' && (
              <div style={{ color: 'var(--text-muted)' }}>Preview not available for this file type ({previewDoc.mimeType}).</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
