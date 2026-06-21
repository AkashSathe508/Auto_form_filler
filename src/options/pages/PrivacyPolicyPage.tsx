
import { Shield, Lock, Eye, Server, FileCheck, AlertTriangle } from 'lucide-react';

export default function PrivacyPolicyPage() {
  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">Privacy Policy</h1>
        <p className="page-subtitle">Last updated: June 2025 · AutoFormFiller v1.0.0</p>
      </div>

      <div className="privacy-content">

        {/* Key commitments */}
        <div className="glass-card" style={{ padding: '24px', marginBottom: '24px', background: 'linear-gradient(135deg, rgba(16,185,129,0.08) 0%, rgba(59,130,246,0.05) 100%)', borderColor: 'rgba(16,185,129,0.2)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontWeight: 700, fontSize: '16px', marginBottom: '16px', color: 'var(--text-primary)' }}>
            <Shield size={18} color="var(--clr-success)" /> Key Privacy Commitments
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            {[
              { icon: <Lock size={14} />, text: 'All data encrypted locally with AES-256-GCM' },
              { icon: <Server size={14} />, text: 'Zero network calls — extension works 100% offline' },
              { icon: <Eye size={14} />, text: 'No analytics, no tracking, no crash reporting' },
              { icon: <FileCheck size={14} />, text: 'Never auto-submits — you always click Submit' },
            ].map((item, i) => (
              <div key={i} style={{ display: 'flex', gap: '8px', alignItems: 'flex-start', fontSize: '13px', color: 'var(--text-secondary)', padding: '10px', borderRadius: 'var(--radius-sm)', background: 'rgba(255,255,255,0.03)' }}>
                <span style={{ color: 'var(--clr-success)', flexShrink: 0, marginTop: '2px' }}>{item.icon}</span>
                {item.text}
              </div>
            ))}
          </div>
        </div>

        <h2>1. What We Collect</h2>
        <p>
          AutoFormFiller collects <strong>only the information you explicitly provide</strong> when creating your profile — name, date of birth, address, contact details, education records, and document images. This information is stored <strong>exclusively on your local device</strong> using the browser&apos;s <code>chrome.storage.local</code> API.
        </p>
        <p>
          We do <strong>not</strong> collect: browsing history, visited URLs, form contents you fill, device identifiers, or any analytics data.
        </p>

        <h2>2. How We Store It</h2>
        <p>
          All profile data and document images are encrypted using <strong>AES-256-GCM</strong> via the Web Crypto API before being written to disk. The encryption key is derived from your passphrase using <strong>PBKDF2 (SHA-256, 310,000 iterations)</strong> and is <strong>never stored anywhere</strong> — it exists only in memory while you have the vault unlocked.
        </p>
        <p>
          We never use <code>chrome.storage.sync</code>, which would synchronise data to your Google Account. All storage is device-local only.
        </p>

        <h2>3. Aadhaar Data</h2>
        <div className="privacy-highlight">
          <div style={{ display: 'flex', gap: '8px', marginBottom: '8px', alignItems: 'center', fontWeight: 600, color: 'var(--text-primary)' }}>
            <AlertTriangle size={14} color="var(--clr-warning)" /> Aadhaar-Specific Handling
          </div>
          <ul>
            <li>Aadhaar OCR runs entirely locally in an offscreen browser context — the image is <strong>never sent to any server</strong>.</li>
            <li>After OCR extraction, the full Aadhaar number is <strong>immediately masked</strong> (stored as XXXX-XXXX-1234 format — last 4 digits only).</li>
            <li>The full Aadhaar number is <strong>never written to disk</strong> under any circumstances.</li>
            <li>You must explicitly consent to Aadhaar OCR via a one-time dialog before it runs.</li>
            <li>You may opt out of Aadhaar OCR at any time in Settings.</li>
          </ul>
          <p style={{ marginTop: '8px', fontSize: '12px' }}>
            This handling is designed to comply with the Aadhaar Act and UIDAI guidelines. AutoFormFiller is not an Authentication User Agency (AUA) and does not perform Aadhaar authentication.
          </p>
        </div>

        <h2>4. Permissions Used</h2>
        <p>The extension requests the following Chrome permissions and for the following reasons:</p>
        <ul>
          <li><strong>storage</strong> — to save your encrypted profile and documents to local storage</li>
          <li><strong>activeTab</strong> — to read form field labels and fill fields on the tab you are currently viewing</li>
          <li><strong>scripting</strong> — to inject the form-filling content script when you click the extension button</li>
          <li><strong>offscreen</strong> — to run Tesseract.js OCR in a sandboxed context (service workers lack DOM/canvas access)</li>
          <li><strong>contextMenus</strong> — to add a &quot;Fill form&quot; right-click option for convenience</li>
        </ul>
        <p>We request <strong>no</strong> <code>host_permissions</code> beyond the active tab. The extension cannot access pages you&apos;re not currently viewing.</p>

        <h2>5. Data Sharing</h2>
        <p>
          We share <strong>no data with anyone</strong>. There are no third-party analytics, no crash-reporting SDKs, no CDN-loaded resources, and no outbound HTTP requests made by this extension at any time.
        </p>

        <h2>6. Data Retention & Deletion</h2>
        <p>
          Your data remains on your device until you choose to delete it. You can wipe all data at any time via <strong>Settings → Danger Zone → Wipe All Data</strong>. Uninstalling the extension also removes all stored data.
        </p>

        <h2>7. Security</h2>
        <p>
          The extension&apos;s Content Security Policy blocks all remote script execution. No external scripts, stylesheets, or resources are loaded from the internet. All assets are bundled at build time.
        </p>
        <p>
          The extension cannot programmatically submit forms. Submit, Finish, Pay, and Confirm-Application buttons are blocked at the code level — not just by policy.
        </p>

        <h2>8. Contact</h2>
        <p>
          AutoFormFiller is an open-source project. If you have privacy concerns or questions, please open an issue on the project&apos;s GitHub repository.
        </p>

        <div style={{ marginTop: '32px', padding: '16px', background: 'rgba(255,255,255,0.03)', borderRadius: 'var(--radius-md)', fontSize: '12px', color: 'var(--text-muted)' }}>
          This privacy policy applies to the AutoFormFiller Chrome Extension v1.0.0. It is provided as required for the Chrome Web Store listing.
        </div>
      </div>
    </div>
  );
}
