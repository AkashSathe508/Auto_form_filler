import { useState, useEffect } from 'react';
import { Save, User, Phone, MapPin, Users, GraduationCap, Lock, BookOpen, Settings2, CheckSquare } from 'lucide-react';
import { saveProfile, loadProfile } from '../../storage/vault';
import type { UserProfile } from '../../shared/types';
import { useVault } from '../context/VaultContext';
import { INDIA_STATES, INDIA_STATES_DISTRICTS } from '../../shared/indiaStatesDistricts';


const EMPTY_PROFILE: UserProfile = {
  id: crypto.randomUUID(),
  createdAt: Date.now(),
  updatedAt: Date.now(),
  personal: {
    fullName: '', firstName: '', middleName: '', lastName: '',
    dob: '', gender: '', category: '',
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
    examState: '',
    examCentre1: '', examCentre2: '', examCentre3: '', examCentre4: '', examCentre5: '',
    examMedium: ''
  },
  declarations: {
    agreeDeclaration: 'true'
  }
};

function Field({ id, label, value, onChange, type = 'text', placeholder = '', error, maxLength, pattern }: {
  id: string; label: string; value: string; onChange: (v: string) => void;
  type?: string; placeholder?: string; error?: string; maxLength?: number; pattern?: string;
}) {
  return (
    <div className="form-group">
      <label className="label" htmlFor={id} style={error ? { color: 'var(--clr-danger, #ef4444)' } : {}}>{label}</label>
      <input
        id={id} type={type} className={`input ${error ? 'input-error' : ''}`}
        value={value} onChange={(e) => {
          if (pattern && e.target.value !== '' && !new RegExp(pattern).test(e.target.value)) return;
          onChange(e.target.value);
        }}
        placeholder={placeholder}
        maxLength={maxLength}
        style={error ? { borderColor: 'var(--clr-danger, #ef4444)' } : {}}
      />
      {error && <span style={{ color: 'var(--clr-danger, #ef4444)', fontSize: '12px', marginTop: '4px', display: 'block' }}>{error}</span>}
    </div>
  );
}

function SelectField({ id, label, value, onChange, options, error }: {
  id: string; label: string; value: string; onChange: (v: string) => void;
  options: { value: string; label: string }[]; error?: string;
}) {
  return (
    <div className="form-group">
      <label className="label" htmlFor={id} style={error ? { color: 'var(--clr-danger, #ef4444)' } : {}}>{label}</label>
      <select id={id} className={`input ${error ? 'input-error' : ''}`} value={value} onChange={(e) => onChange(e.target.value)} style={error ? { borderColor: 'var(--clr-danger, #ef4444)' } : {}}>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
      {error && <span style={{ color: 'var(--clr-danger, #ef4444)', fontSize: '12px', marginTop: '4px', display: 'block' }}>{error}</span>}
    </div>
  );
}

export default function ProfilePage() {
  const { passphrase, setPassphrase, profile, setProfile, unlocked, setUnlocked } = useVault();
  const [saving, setSaving]       = useState(false);
  const [msg, setMsg]             = useState('');
  const [msgType, setMsgType]     = useState<'success' | 'error'>('success');
  const [errors, setErrors]       = useState<Record<string, string>>({});
  const [activeTab, setActiveTab] = useState<'personal' | 'contact' | 'academics' | 'preferences'>('personal');
  const [showSuccessToast, setShowSuccessToast] = useState(false);

  const getValidationErrors = (prof: UserProfile | null) => {
    const errs: Record<string, string> = {};
    if (!prof) return errs;
    const p = prof.personal || {};
    const c = prof.contact || {};
    const a = prof.address || {};

    if (!p.fullName?.trim()) errs.fullName = 'Full Name is required';
    if (!p.dob?.trim()) errs.dob = 'Date of Birth is required';
    if (!p.gender?.trim()) errs.gender = 'Gender is required';
    
    if (!c.email?.trim()) {
      errs.email = 'Email Address is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.email.trim())) {
      errs.email = 'Please enter a valid email address.';
    }
    
    if (!c.phone?.trim()) errs.phone = 'Mobile Number is required';
    else if (!/^\d{10}$/.test(c.phone)) errs.phone = 'Mobile Number must be exactly 10 digits';
    
    if (!a.line1?.trim()) errs.line1 = 'Address Line 1 is required';
    if (!a.state?.trim()) errs.state = 'State is required';
    if (!a.district?.trim()) errs.district = 'District is required';
    if (!p.category?.trim()) errs.category = 'Category is required';
    
    if (!p.aadhaarNumber?.trim()) errs.aadhaarNumber = 'Identity Number is required';
    else if (!/^\d{12}$/.test(p.aadhaarNumber)) errs.aadhaarNumber = 'Aadhaar Number must be exactly 12 digits';

    const edu12Validate = prof.education?.find((e) => e.level === '12th') || { level: '12th' as const, board: '', percentage: '', year: '' };
    if (edu12Validate.percentage) {
      const pVal = parseFloat(edu12Validate.percentage);
      if (isNaN(pVal) || pVal < 0 || pVal > 100) errs.percentage = 'Percentage must be between 0 and 100';
    }
    
    if (edu12Validate.year) {
      const year = parseInt(edu12Validate.year);
      const currYear = new Date().getFullYear();
      if (!/^\d{4}$/.test(edu12Validate.year) || isNaN(year) || year < 1950 || year > currYear) {
        errs.year = `Year of Passing must be between 1950 and ${currYear}`;
      }
    }

    const prefs = prof.preferences || {};
    const centres = [prefs.examCentre1, prefs.examCentre2, prefs.examCentre3, prefs.examCentre4, prefs.examCentre5].filter(Boolean);
    const uniqueCentres = new Set(centres);
    if (uniqueCentres.size !== centres.length) {
      errs.examCentres = 'Please select unique exam centres. Duplicate selections are not allowed.';
    }
    
    return errs;
  };

  useEffect(() => {
    if (Object.keys(errors).length === 0) return;
    const currentErrors = getValidationErrors(profile);
    const remainingErrors: Record<string, string> = {};
    let changed = false;
    for (const key in errors) {
      if (currentErrors[key]) {
        remainingErrors[key] = errors[key];
      } else {
        changed = true;
      }
    }
    if (changed) {
      setErrors(remainingErrors);
      if (Object.keys(remainingErrors).length === 0 && msgType === 'error') {
        setMsg('');
      }
    }
  }, [profile, errors, msgType]);

  const up = (section: 'personal' | 'contact' | 'address' | 'parents', key: string, value: string) => {
    if (!profile) return;
    setProfile({
      ...profile,
      [section]: { ...(profile[section] as unknown as Record<string, unknown>), [key]: value },
    });
  };

  const upRecord = (section: 'subjects' | 'preferences' | 'declarations', key: string, value: string) => {
    if (!profile) return;
    setProfile({
      ...profile,
      [section]: { ...(profile[section] || {}), [key]: value },
    });
  };

  const handleLoad = async () => {
    try {
      const loaded = await loadProfile(passphrase);
      if (loaded) {
        // Merge with empty structures to ensure nested properties exist
        const merged: UserProfile = {
          ...EMPTY_PROFILE,
          ...loaded,
          personal: { ...EMPTY_PROFILE.personal, ...loaded.personal },
          contact: { ...EMPTY_PROFILE.contact, ...loaded.contact },
          address: { ...EMPTY_PROFILE.address, ...loaded.address },
          parents: { ...EMPTY_PROFILE.parents, ...loaded.parents },
          subjects: { ...EMPTY_PROFILE.subjects, ...loaded.subjects },
          preferences: { ...EMPTY_PROFILE.preferences, ...loaded.preferences },
          declarations: { ...EMPTY_PROFILE.declarations, ...loaded.declarations },
          education: loaded.education || [],
        };
        setProfile(merged);
        setUnlocked(true);
        setMsg('Profile loaded ✓');
        setMsgType('success');
      }
      else {
        setProfile({ ...EMPTY_PROFILE });
        setUnlocked(true);
        setMsg('No profile yet — fill in your details below.');
        setMsgType('info' as 'success');
      }
    } catch {
      setMsg('Wrong passphrase. Try again.');
      setMsgType('error');
    }
  };

  const handleSave = async () => {
    if (!passphrase) { setMsg('Set a passphrase to encrypt your profile.'); setMsgType('error'); return; }
    if (!profile) return;

    // Validation
    const newErrors = getValidationErrors(profile);

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      setMsg('Please fix the highlighted errors before saving.');
      setMsgType('error');
      // Auto-switch to the tab with the first error to help user
      if (newErrors.fullName || newErrors.dob || newErrors.gender || newErrors.category || newErrors.aadhaarNumber) {
        setActiveTab('personal');
      } else if (newErrors.email || newErrors.phone || newErrors.line1 || newErrors.state || newErrors.district) {
        setActiveTab('contact');
      } else if (newErrors.percentage || newErrors.year) {
        setActiveTab('academics');
      } else if (newErrors.examCentres) {
        setActiveTab('preferences');
        setMsg(newErrors.examCentres);
        setMsgType('error');
      }
      
      // Auto-focus the first invalid field
      setTimeout(() => {
        const firstErrorElement = document.querySelector('.input-error') as HTMLElement;
        if (firstErrorElement) {
          firstErrorElement.focus();
        }
      }, 100);
      
      return;
    }

    setErrors({});
    setSaving(true);
    try {
      await saveProfile({ ...profile, updatedAt: Date.now() }, passphrase);
      setMsg(''); // clear top message to prioritize toast
      setShowSuccessToast(true);
      setTimeout(() => setShowSuccessToast(false), 3000);
    } catch (e) {
      setMsg(`Save failed: ${e instanceof Error ? e.message : String(e)}`);
      setMsgType('error');
    } finally { setSaving(false); }
  };

  const upEdu12 = (key: 'board' | 'percentage' | 'year', value: string) => {
    if (!profile) return;
    const currentEdu = [...(profile.education || [])];
    const index = currentEdu.findIndex((e) => e.level === '12th');
    const updatedRecord = index >= 0
      ? { ...currentEdu[index], [key]: value }
      : { level: '12th' as const, board: '', percentage: '', year: '', [key]: value };

    if (index >= 0) {
      currentEdu[index] = updatedRecord;
    } else {
      currentEdu.push(updatedRecord);
    }
    setProfile({
      ...profile,
      education: currentEdu,
    });
  };

  const currentProfile = profile || EMPTY_PROFILE;
  const g = currentProfile.personal;
  const c = currentProfile.contact;
  const a = currentProfile.address;
  const par = currentProfile.parents;
  const sub = currentProfile.subjects || {};
  const pref = currentProfile.preferences || {};
  const dec = currentProfile.declarations || {};
  const edu12 = currentProfile.education?.find((e) => e.level === '12th') || { level: '12th' as const, board: '', percentage: '', year: '' };

  const autoState = INDIA_STATES.includes(a.state) ? a.state : '';
  const currentExamState = pref.examState || autoState;
  const availableDistricts = currentExamState ? INDIA_STATES_DISTRICTS[currentExamState] || [] : [];
  const districtOptions = [{ value: '', label: 'Select Centre' }, ...availableDistricts.map(d => ({ value: d, label: d }))];

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">Profile Vault</h1>
        <p className="page-subtitle">Your data is encrypted with AES-256-GCM and never leaves your device.</p>
      </div>

      {!unlocked && (
        <div className="glass-card" style={{ padding: '24px', marginBottom: '24px' }}>
          <div className="form-section-title"><Lock size={14} /> Unlock Vault</div>
          <div style={{ display: 'flex', gap: '12px', marginTop: '12px' }}>
            <input
              id="profile-passphrase"
              type="password"
              className="input"
              placeholder="Enter your passphrase (or set a new one)"
              value={passphrase}
              onChange={(e) => setPassphrase(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleLoad()}
            />
            <button id="btn-unlock-profile" className="btn-primary" onClick={handleLoad} style={{ whiteSpace: 'nowrap' }}>
              Unlock / Create
            </button>
          </div>
          {msg && <p style={{ marginTop: '8px', fontSize: '13px', color: 'var(--clr-success)' }}>{msg}</p>}
        </div>
      )}

      {unlocked && (
        <>
          {/* Success Toast */}
          {showSuccessToast && (
            <div style={{
              position: 'fixed', bottom: '24px', right: '24px', zIndex: 1000,
              background: 'var(--surface-1)', border: '1px solid var(--border-glow)',
              boxShadow: '0 8px 32px rgba(124,58,237,0.2)', padding: '16px 24px', borderRadius: 'var(--radius-md)',
              display: 'flex', alignItems: 'center', gap: '12px',
              animation: 'fade-in var(--dur-med) var(--ease-spring)'
            }}>
              <CheckSquare size={20} color="var(--clr-success)" />
              <span style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)' }}>Profile saved successfully.</span>
            </div>
          )}

          {msg && !showSuccessToast && (
            <div style={{
              padding: '12px 16px',
              background: msgType === 'error' ? 'rgba(239,68,68,0.1)' : 'rgba(16,185,129,0.1)',
              borderRadius: 'var(--radius-md)',
              marginBottom: '16px',
              fontSize: '13px',
              color: msgType === 'error' ? 'var(--clr-danger)' : 'var(--clr-success)',
              border: `1px solid ${msgType === 'error' ? 'rgba(239,68,68,0.2)' : 'rgba(16,185,129,0.2)'}`
            }}>
              {msg}
            </div>
          )}

          {/* Navigation Tabs */}
          <div className="tabs-container" style={{ display: 'flex', gap: '8px', marginBottom: '24px', background: 'rgba(0,0,0,0.2)', padding: '6px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)', overflowX: 'auto' }}>
            {[
              { id: 'personal', label: 'Personal & Parents', icon: <User size={16} /> },
              { id: 'contact', label: 'Contact & Address', icon: <Phone size={16} /> },
              { id: 'academics', label: 'Academics & Marks', icon: <BookOpen size={16} /> },
              { id: 'preferences', label: 'Preferences & Consent', icon: <Settings2 size={16} /> },
            ].map((tab) => (
              <button
                key={tab.id}
                className={`tab-btn ${activeTab === tab.id ? 'active' : ''}`}
                onClick={() => setActiveTab(tab.id as 'personal' | 'contact' | 'academics' | 'preferences')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '10px 16px',
                  border: 'none',
                  borderRadius: 'var(--radius-sm)',
                  fontSize: '13px',
                  fontWeight: 600,
                  color: activeTab === tab.id ? 'var(--text-primary)' : 'var(--text-secondary)',
                  background: activeTab === tab.id ? 'var(--gradient-brand)' : 'transparent',
                  cursor: 'pointer',
                  transition: 'all var(--dur-fast) var(--ease-smooth)',
                  boxShadow: activeTab === tab.id ? '0 4px 12px rgba(124,58,237,0.3)' : 'none',
                  whiteSpace: 'nowrap',
                }}
              >
                {tab.icon}
                {tab.label}
              </button>
            ))}
          </div>

          {/* Tab Contents */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', marginBottom: '24px' }}>
            {activeTab === 'personal' && (
              <>
                {/* Personal */}
                <div className="glass-card form-section">
                  <div className="form-section-title"><User size={14} /> Personal Information</div>
                  <div className="form-grid">
                    <Field id="firstName"  label="First Name"   value={g.firstName}  onChange={(v) => up('personal', 'firstName', v)} />
                    <Field id="middleName" label="Middle Name"  value={g.middleName ?? ''} onChange={(v) => up('personal', 'middleName', v)} />
                    <Field id="lastName"   label="Last Name"    value={g.lastName}   onChange={(v) => up('personal', 'lastName', v)} />
                    <Field id="fullName"   label="Full Name *"  value={g.fullName}   onChange={(v) => up('personal', 'fullName', v)} placeholder="As per Aadhaar / Marksheet" error={errors.fullName} />
                    <Field id="dob"        label="Date of Birth *" value={g.dob}       onChange={(v) => up('personal', 'dob', v)} type="date" error={errors.dob} />
                    <SelectField id="gender" label="Gender *" value={g.gender} onChange={(v) => up('personal', 'gender', v)} error={errors.gender}
                      options={[
                        { value: '', label: 'Select Gender' },
                        { value: 'male', label: 'Male' },
                        { value: 'female', label: 'Female' },
                        { value: 'other', label: 'Other' },
                        { value: 'prefer_not_to_say', label: 'Prefer not to say' },
                      ]} />
                    <Field id="category"  label="Category (General/OBC/SC/ST/EWS) *" value={g.category}  onChange={(v) => up('personal', 'category', v)} error={errors.category} />
                    <Field id="nationality" label="Nationality" value={g.nationality} onChange={(v) => up('personal', 'nationality', v)} />
                    <Field id="aadhaarNumber" label="Aadhaar Number *" value={g.aadhaarNumber ?? ''} onChange={(v) => up('personal', 'aadhaarNumber', v)} placeholder="12-digit number" error={errors.aadhaarNumber} maxLength={12} pattern="^\d*$" />
                  </div>
                </div>

                {/* Parents */}
                <div className="glass-card form-section">
                  <div className="form-section-title"><Users size={14} /> Parent / Guardian Info</div>
                  <div className="form-grid">
                    <Field id="fatherName"       label="Father's Name"       value={par.fatherName}           onChange={(v) => up('parents', 'fatherName', v)} />
                    <Field id="fatherOccupation" label="Father's Occupation" value={par.fatherOccupation ?? ''} onChange={(v) => up('parents', 'fatherOccupation', v)} />
                    <Field id="motherName"       label="Mother's Name"       value={par.motherName}           onChange={(v) => up('parents', 'motherName', v)} />
                    <Field id="motherOccupation" label="Mother's Occupation" value={par.motherOccupation ?? ''} onChange={(v) => up('parents', 'motherOccupation', v)} />
                    <Field id="annualIncome"     label="Annual Family Income" value={par.annualIncome ?? ''}  onChange={(v) => up('parents', 'annualIncome', v)} />
                  </div>
                </div>
              </>
            )}

            {activeTab === 'contact' && (
              <>
                {/* Contact */}
                <div className="glass-card form-section">
                  <div className="form-section-title"><Phone size={14} /> Contact Information</div>
                  <div className="form-grid">
                    <Field id="email"          label="Email Address *"    value={c.email}          onChange={(v) => up('contact', 'email', v.trim())} type="email" error={errors.email} />
                    <Field id="phone"          label="Mobile Number *"    value={c.phone}          onChange={(v) => up('contact', 'phone', v)} type="tel" error={errors.phone} maxLength={10} pattern="^\d*$" />
                    <Field id="alternatePhone" label="Alternate Mobile" value={c.alternatePhone ?? ''} onChange={(v) => up('contact', 'alternatePhone', v)} type="tel" maxLength={10} pattern="^\d*$" />
                  </div>
                </div>

                {/* Address */}
                <div className="glass-card form-section">
                  <div className="form-section-title"><MapPin size={14} /> Address</div>
                  <div className="form-grid">
                    <Field id="addr-line1"   label="Address Line 1 *" value={a.line1}    onChange={(v) => up('address', 'line1', v)} error={errors.line1} />
                    <Field id="addr-line2"   label="Address Line 2" value={a.line2 ?? ''} onChange={(v) => up('address', 'line2', v)} />
                    <Field id="addr-city"    label="City"           value={a.city}     onChange={(v) => up('address', 'city', v)} />
                    <Field id="addr-dist"    label="District *"       value={a.district} onChange={(v) => up('address', 'district', v)} error={errors.district} />
                    <Field id="addr-state"   label="State *"          value={a.state}    onChange={(v) => up('address', 'state', v)} error={errors.state} />
                    <Field id="addr-pin"     label="Pincode"        value={a.pincode}  onChange={(v) => up('address', 'pincode', v)} />
                    <Field id="addr-country" label="Country"        value={a.country}  onChange={(v) => up('address', 'country', v)} />
                  </div>
                </div>
              </>
            )}

            {activeTab === 'academics' && (
              <>
                {/* Academic Profile (12th Standard) */}
                <div className="glass-card form-section">
                  <div className="form-section-title"><GraduationCap size={14} /> Academic Profile (12th Standard)</div>
                  <div className="form-grid">
                    <Field
                      id="edu-board-12"
                      label="12th Board"
                      value={edu12.board ?? ''}
                      onChange={(v) => upEdu12('board', v)}
                      placeholder="e.g. State Board, CBSE, ICSE"
                    />
                    <Field
                      id="edu-percent-12"
                      label="12th Percentage (%)"
                      value={edu12.percentage ?? ''}
                      onChange={(v) => upEdu12('percentage', v)}
                      placeholder="e.g. 90.5"
                      error={errors.percentage}
                      pattern="^[0-9.]*$"
                      maxLength={6}
                    />
                    <Field
                      id="edu-year-12"
                      label="Year of Passing"
                      value={edu12.year ?? ''}
                      onChange={(v) => upEdu12('year', v)}
                      placeholder="e.g. 2024"
                      error={errors.year}
                      maxLength={4}
                      pattern="^\d*$"
                    />
                  </div>
                </div>

                {/* Subject Scores */}
                <div className="glass-card form-section">
                  <div className="form-section-title"><BookOpen size={14} /> Subject Marks / Percentages (12th / CUET)</div>
                  <div className="form-grid">
                    <Field id="sub-physics" label="Physics Score" value={sub.physics ?? ''} onChange={(v) => upRecord('subjects', 'physics', v)} placeholder="e.g. 95" />
                    <Field id="sub-chemistry" label="Chemistry Score" value={sub.chemistry ?? ''} onChange={(v) => upRecord('subjects', 'chemistry', v)} placeholder="e.g. 92" />
                    <Field id="sub-mathematics" label="Mathematics Score" value={sub.mathematics ?? ''} onChange={(v) => upRecord('subjects', 'mathematics', v)} placeholder="e.g. 98" />
                    <Field id="sub-biology" label="Biology Score" value={sub.biology ?? ''} onChange={(v) => upRecord('subjects', 'biology', v)} placeholder="e.g. 89" />
                    <Field id="sub-cs" label="Computer Science (CS) Score" value={sub.cs ?? ''} onChange={(v) => upRecord('subjects', 'cs', v)} placeholder="e.g. 96" />
                    <Field id="sub-english" label="English Score" value={sub.english ?? ''} onChange={(v) => upRecord('subjects', 'english', v)} placeholder="e.g. 90" />
                    <Field id="sub-commerce" label="Commerce Score" value={sub.commerce ?? ''} onChange={(v) => upRecord('subjects', 'commerce', v)} placeholder="e.g. 94" />
                    <Field id="sub-arts" label="Arts Score" value={sub.arts ?? ''} onChange={(v) => upRecord('subjects', 'arts', v)} placeholder="e.g. 91" />
                  </div>
                </div>
              </>
            )}

            {activeTab === 'preferences' && (
              <>
                {/* Exam Preferences */}
                <div className="glass-card form-section">
                  <div className="form-section-title"><Settings2 size={14} /> Exam & College Preferences</div>
                  <div className="form-grid">
                    <Field id="pref-1" label="Course Preference 1" value={pref.preference1 ?? ''} onChange={(v) => upRecord('preferences', 'preference1', v)} placeholder="e.g. B.Tech Computer Science" />
                    <Field id="pref-2" label="Course Preference 2" value={pref.preference2 ?? ''} onChange={(v) => upRecord('preferences', 'preference2', v)} placeholder="e.g. B.Tech Information Technology" />
                    <Field id="pref-3" label="Course Preference 3" value={pref.preference3 ?? ''} onChange={(v) => upRecord('preferences', 'preference3', v)} placeholder="e.g. B.Sc Electronics" />
                    <Field id="univ-pref-1" label="University Preference 1" value={pref.universityPreference1 ?? ''} onChange={(v) => upRecord('preferences', 'universityPreference1', v)} placeholder="e.g. Delhi University" />
                    <Field id="univ-pref-2" label="University Preference 2" value={pref.universityPreference2 ?? ''} onChange={(v) => upRecord('preferences', 'universityPreference2', v)} placeholder="e.g. BHU" />
                    <Field id="univ-pref-3" label="University Preference 3" value={pref.universityPreference3 ?? ''} onChange={(v) => upRecord('preferences', 'universityPreference3', v)} placeholder="e.g. JNU" />
                    
                    <SelectField id="pref-exam-state" label="Exam State" value={currentExamState} onChange={(v) => upRecord('preferences', 'examState', v)}
                      options={[{ value: '', label: 'Select State' }, ...INDIA_STATES.map(s => ({ value: s, label: s }))]} />
                    
                    <SelectField id="pref-centre-1" label="Exam Centre Preference 1" value={pref.examCentre1 ?? ''} onChange={(v) => upRecord('preferences', 'examCentre1', v)} options={districtOptions} error={errors.examCentres && [pref.examCentre1, pref.examCentre2, pref.examCentre3, pref.examCentre4, pref.examCentre5].filter(c => c === pref.examCentre1).length > 1 ? "Duplicate" : ""} />
                    <SelectField id="pref-centre-2" label="Exam Centre Preference 2" value={pref.examCentre2 ?? ''} onChange={(v) => upRecord('preferences', 'examCentre2', v)} options={districtOptions} error={errors.examCentres && [pref.examCentre1, pref.examCentre2, pref.examCentre3, pref.examCentre4, pref.examCentre5].filter(c => c === pref.examCentre2).length > 1 ? "Duplicate" : ""} />
                    <SelectField id="pref-centre-3" label="Exam Centre Preference 3" value={pref.examCentre3 ?? ''} onChange={(v) => upRecord('preferences', 'examCentre3', v)} options={districtOptions} error={errors.examCentres && [pref.examCentre1, pref.examCentre2, pref.examCentre3, pref.examCentre4, pref.examCentre5].filter(c => c === pref.examCentre3).length > 1 ? "Duplicate" : ""} />
                    <SelectField id="pref-centre-4" label="Exam Centre Preference 4" value={pref.examCentre4 ?? ''} onChange={(v) => upRecord('preferences', 'examCentre4', v)} options={districtOptions} error={errors.examCentres && [pref.examCentre1, pref.examCentre2, pref.examCentre3, pref.examCentre4, pref.examCentre5].filter(c => c === pref.examCentre4).length > 1 ? "Duplicate" : ""} />
                    <SelectField id="pref-centre-5" label="Exam Centre Preference 5" value={pref.examCentre5 ?? ''} onChange={(v) => upRecord('preferences', 'examCentre5', v)} options={districtOptions} error={errors.examCentres && [pref.examCentre1, pref.examCentre2, pref.examCentre3, pref.examCentre4, pref.examCentre5].filter(c => c === pref.examCentre5).length > 1 ? "Duplicate" : ""} />

                    <Field id="pref-medium" label="Medium of Exam" value={pref.examMedium ?? ''} onChange={(v) => upRecord('preferences', 'examMedium', v)} placeholder="e.g. English" />
                  </div>
                </div>

                {/* Declarations */}
                <div className="glass-card form-section">
                  <div className="form-section-title"><CheckSquare size={14} /> Declaration & Consent Rules</div>
                  <div className="form-grid">
                    <SelectField id="dec-agree" label="Auto-check Declaration Checkboxes?" value={dec.agreeDeclaration ?? 'true'} onChange={(v) => upRecord('declarations', 'agreeDeclaration', v)}
                      options={[
                        { value: 'true', label: 'Yes (Recommended)' },
                        { value: 'false', label: 'No' },
                      ]} />
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Save */}
          <div style={{ display: 'flex', gap: '12px', alignItems: 'center', marginTop: '16px' }}>
            <button id="btn-save-profile" className="btn-primary" onClick={handleSave} disabled={saving}>
              <Save size={14} />
              {saving ? 'Encrypting & Saving…' : 'Save Profile'}
            </button>
            <GraduationCap size={14} color="var(--text-muted)" />
            <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
              Encrypted with AES-256-GCM · Stored locally only
            </span>
          </div>
        </>
      )}
    </div>
  );
}
