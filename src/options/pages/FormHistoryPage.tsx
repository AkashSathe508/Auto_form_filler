import { useEffect, useState } from 'react';
import { History, ExternalLink, Trash2 } from 'lucide-react';
import { getFormHistory, type FormHistoryEntry } from '../../storage/vault';

export default function FormHistoryPage() {
  const [history, setHistory] = useState<FormHistoryEntry[]>([]);

  useEffect(() => {
    getFormHistory().then(setHistory).catch(console.error);
  }, []);

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">Form History</h1>
        <p className="page-subtitle">Recent forms AutoFormFiller has interacted with</p>
      </div>

      <div className="glass-card" style={{ overflow: 'hidden' }}>
        <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--border-subtle)', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <History size={16} color="var(--clr-accent)" />
          <span style={{ fontWeight: 700, fontSize: '15px' }}>All Forms</span>
          <span className="badge badge-purple" style={{ marginLeft: 'auto' }}>{history.length} entries</span>
        </div>

        {history.length === 0 ? (
          <div style={{ padding: '60px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '14px' }}>
            No form history yet. Fill a form to see it here.
          </div>
        ) : (
          <table className="history-table">
            <thead>
              <tr>
                <th>Form Title / URL</th>
                <th>Fields Filled</th>
                <th>For Review</th>
                <th>Date</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {history.map((h) => (
                <tr key={h.id}>
                  <td>
                    <div style={{ fontWeight: 600, color: 'var(--text-primary)', marginBottom: '2px' }}>{h.title || 'Untitled Form'}</div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', maxWidth: '320px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{h.url}</div>
                  </td>
                  <td><span className="badge badge-success">{h.fieldCount}</span></td>
                  <td><span className="badge badge-warning">{h.reviewCount}</span></td>
                  <td style={{ color: 'var(--text-muted)', fontSize: '12px' }}>
                    {new Date(h.filledAt).toLocaleString()}
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button className="btn-ghost" data-tooltip="Open URL">
                        <ExternalLink size={12} />
                      </button>
                      <button
                        className="btn-ghost"
                        style={{ color: 'var(--clr-error)' }}
                        onClick={() => setHistory((prev) => prev.filter((e) => e.id !== h.id))}
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
