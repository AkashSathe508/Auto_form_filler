import { useEffect, useState } from 'react';
import { Zap, Shield, Clock, FileText, TrendingUp, ChevronRight } from 'lucide-react';
import { getFormHistory, type FormHistoryEntry } from '../../storage/vault';

export default function DashboardPage() {
  const [history, setHistory] = useState<FormHistoryEntry[]>([]);

  useEffect(() => {
    getFormHistory().then(setHistory).catch(console.error);
  }, []);

  const totalFilled  = history.reduce((s, h) => s + h.fieldCount, 0);
  const totalReviews = history.reduce((s, h) => s + h.reviewCount, 0);

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">Your AutoFormFiller activity at a glance</p>
      </div>

      {/* Hero Banner */}
      <div
        className="glass-card"
        style={{
          padding: '32px',
          marginBottom: '24px',
          background: 'linear-gradient(135deg, rgba(124,58,237,0.2) 0%, rgba(37,99,235,0.1) 100%)',
          borderColor: 'rgba(124,58,237,0.3)',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <div style={{
          position: 'absolute', top: '-60px', right: '-60px',
          width: '200px', height: '200px',
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(124,58,237,0.15) 0%, transparent 70%)',
        }} />
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '16px' }}>
          <div style={{
            width: '56px', height: '56px', borderRadius: '14px',
            background: 'var(--gradient-brand)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 8px 32px rgba(124,58,237,0.4)',
          }}>
            <Zap size={28} color="white" fill="white" />
          </div>
          <div>
            <h2 style={{ fontSize: '22px', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '6px' }}>
              Fill Once. Apply Everywhere.
            </h2>
            <p style={{ fontSize: '14px', color: 'var(--text-secondary)', maxWidth: '520px', lineHeight: 1.7 }}>
              AutoFormFiller uses a local Rule Engine + Fuzzy Matching to fill JEE, NEET, CET, CUET, Scholarship and Government forms — all on-device. No cloud. No LLM. No data leaves your browser.
            </p>
          </div>
        </div>
      </div>

      {/* Metrics */}
      <div className="cards-grid" style={{ marginBottom: '24px' }}>
        {[
          { label: 'Forms Filled', value: history.length, icon: <TrendingUp size={20} color="var(--clr-accent)" />, cls: 'purple' },
          { label: 'Fields Auto-Filled', value: totalFilled, icon: <Zap size={20} color="var(--clr-info)" />, cls: 'blue' },
          { label: 'Manual Reviews', value: totalReviews, icon: <Clock size={20} color="var(--clr-success)" />, cls: 'green' },
          { label: 'Data Stays Local', value: '100%', icon: <Shield size={20} color="var(--clr-warning)" />, cls: 'yellow' },
        ].map((m) => (
          <div key={m.label} className={`glass-card metric-card animate-slide-up`}>
            <div className={`metric-card-icon metric-card-icon--${m.cls}`}>{m.icon}</div>
            <div className="metric-value">{m.value}</div>
            <div className="metric-label">{m.label}</div>
          </div>
        ))}
      </div>

      {/* Recent History */}
      <div className="glass-card" style={{ overflow: 'hidden' }}>
        <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--border-subtle)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, fontSize: '15px' }}>
            <FileText size={16} color="var(--clr-accent)" />
            Recent Forms
          </div>
          <a href="#/history" style={{ fontSize: '12px', color: 'var(--text-accent)', display: 'flex', alignItems: 'center', gap: '4px', textDecoration: 'none' }}>
            View all <ChevronRight size={12} />
          </a>
        </div>

        {history.length === 0 ? (
          <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '14px' }}>
            No forms filled yet. Click the extension on any form to get started.
          </div>
        ) : (
          <table className="history-table">
            <thead>
              <tr>
                <th>Form / URL</th>
                <th>Filled</th>
                <th>Review</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {history.slice(0, 5).map((h) => (
                <tr key={h.id}>
                  <td style={{ color: 'var(--text-primary)', fontWeight: 500, maxWidth: '300px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {h.title || h.url}
                  </td>
                  <td><span className="badge badge-success">{h.fieldCount}</span></td>
                  <td><span className="badge badge-warning">{h.reviewCount}</span></td>
                  <td style={{ color: 'var(--text-muted)' }}>{new Date(h.filledAt).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
