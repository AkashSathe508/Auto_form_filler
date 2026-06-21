// ============================================================
//  AutoFormFiller — Shared Types
//  Central type contracts used across ALL layers.
//  Never import from a specific layer here; keep this pure.
// ============================================================

// ── Form Scanner ─────────────────────────────────────────────

export type FieldType =
  | 'text'
  | 'email'
  | 'tel'
  | 'number'
  | 'date'
  | 'select'
  | 'checkbox'
  | 'radio'
  | 'textarea'
  | 'file';

export type FrameworkHint = 'react' | 'angular' | 'vue' | 'vanilla';

export interface FormField {
  /** Stable CSS selector path for this element */
  id: string;
  label: string;
  placeholder: string;
  ariaLabel: string;
  /** Visible text within ~100px radius in the DOM */
  nearbyText: string;
  type: FieldType;
  required: boolean;
  frameworkHint?: FrameworkHint;
  /** Options for select / radio */
  options?: string[];
  /** Raw DOM element reference — NOT serialised over messages */
  element?: HTMLElement;
}

// ── Rule Engine ───────────────────────────────────────────────

export interface RuleMatch {
  fieldId: string;
  profileKey: string;
  confidence: 1.0;
  method: 'rule';
}

// ── Fuzzy Matching ────────────────────────────────────────────

export interface FuzzyMatch {
  fieldId: string;
  profileKey: string;
  /** 0-1 where 1 = perfect match */
  confidence: number;
  method: 'fuzzy';
}

// ── Autofill Engine ───────────────────────────────────────────

export type FillStatus = 'filled' | 'skipped' | 'review' | 'blocked';

export interface FillResult {
  fieldId: string;
  status: FillStatus;
  value?: string;
  reason?: string;
}

// ── Status Feed Events ────────────────────────────────────────

export type FeedEventType =
  | 'scan_start'
  | 'scan_complete'
  | 'rule_match'
  | 'fuzzy_match'
  | 'no_match'
  | 'fill_success'
  | 'fill_review'
  | 'fill_blocked'
  | 'nav_next'
  | 'ocr_start'
  | 'ocr_complete'
  | 'error';

export interface FeedEvent {
  id: string;
  type: FeedEventType;
  timestamp: number;
  message: string;
  /** Optional payload for UI detail panels */
  payload?: Record<string, unknown>;
}

// ── Profile Vault ─────────────────────────────────────────────

export interface PersonalInfo {
  fullName: string;
  firstName: string;
  middleName?: string;
  lastName: string;
  dob: string;           // ISO 8601 YYYY-MM-DD
  gender: '' | 'male' | 'female' | 'other' | 'prefer_not_to_say';
  category: string;      // General, OBC, SC, ST, EWS …
  nationality: string;
  religion?: string;
  motherTongue?: string;
  aadhaarNumber?: string;
}

export interface ContactInfo {
  email: string;
  phone: string;
  alternatePhone?: string;
}

export interface AddressInfo {
  line1: string;
  line2?: string;
  city: string;
  district: string;
  state: string;
  pincode: string;
  country: string;
}

export interface ParentInfo {
  fatherName: string;
  fatherOccupation?: string;
  motherName: string;
  motherOccupation?: string;
  annualIncome?: string;
}

export interface EducationRecord {
  level: '10th' | '12th' | 'diploma' | 'ug' | 'pg';
  board?: string;
  school?: string;
  college?: string;
  percentage?: string;
  cgpa?: string;
  year: string;
  stream?: string;
  rollNumber?: string;
}

/** Reference to an encrypted document blob stored separately */
export interface DocumentRef {
  id: string;
  type: DocumentType;
  fileName: string;
  mimeType: string;
  /** sha256 of plaintext content for integrity check */
  hash: string;
  uploadedAt: number;
  /** NEVER store raw Aadhaar number — store masked version only */
  maskedId?: string;
  /** User-defined name for 'other' document types */
  customName?: string;
  /** Size of the original file in bytes */
  fileSize?: number;
}

export type DocumentType =
  | 'aadhaar'
  | 'pan'
  | 'marksheet_10'
  | 'marksheet_12'
  | 'transfer_certificate'
  | 'income_certificate'
  | 'caste_certificate'
  | 'photo'
  | 'signature'
  | 'other';

export interface UserProfile {
  id: string;
  createdAt: number;
  updatedAt: number;
  personal: PersonalInfo;
  contact: ContactInfo;
  address: AddressInfo;
  parents: ParentInfo;
  education: EducationRecord[];
  documents: DocumentRef[];
  subjects?: Record<string, string>;
  preferences?: Record<string, string>;
  declarations?: Record<string, string>;
}

// ── Storage / Encryption ──────────────────────────────────────

export interface EncryptedPayload {
  /** base64-encoded ciphertext */
  ciphertext: string;
  /** base64-encoded IV (12 bytes for AES-GCM) */
  iv: string;
  /** base64-encoded salt used in PBKDF2 key derivation */
  salt: string;
  /** PBKDF2 iteration count — increase over time for key stretching */
  iterations: number;
}

// ── Background ↔ Content Script Messages ─────────────────────

export type MessageType =
  | 'SCAN_FORM'
  | 'FILL_FORM'
  | 'FILL_RESULT'
  | 'NAV_NEXT'
  | 'FEED_EVENT'
  | 'OCR_REQUEST'
  | 'OCR_RESULT'
  | 'PROFILE_REQUEST'
  | 'PROFILE_RESPONSE'
  | 'PING';

export interface ExtensionMessage<T = unknown> {
  type: MessageType;
  payload?: T;
  requestId?: string;
}

export interface MessageResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
}
