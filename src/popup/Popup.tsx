import React, { useState, useEffect, useRef } from 'react';
import { Zap, Lock, Unlock, Settings, ExternalLink, RotateCcw, SkipForward, CheckCircle2, AlertTriangle, Info, XCircle, Cpu } from 'lucide-react';
import type { FeedEvent, FeedEventType } from '../../src/shared/types';
import '../../src/styles/globals.css';
import '../../src/styles/popup.css';

// ── Feed Event Rendering ──────────────────────────────────────

const FEED_ICON_MAP: Record<FeedEventType, React.ReactElement> = {
  scan_start:    <Info size={14} color="var(--clr-info)" />,
  scan_complete: <CheckCircle2 size={14} color="var(--clr-success)" />,
  rule_match:    <Cpu size={14} color="var(--clr-accent)" />,
  fuzzy_match:   <Cpu size={14} color="var(--clr-warning)" />,
  no_match:      <AlertTriangle size={14} color="var(--clr-warning)" />,
  fill_success:  <CheckCircle2 size={14} color="var(--clr-success)" />,
  fill_review:   <AlertTriangle size={14} color="var(--clr-warning)" />,
  fill_blocked:  <XCircle size={14} color="var(--clr-error)" />,
  nav_next:      <ExternalLink size={14} color="var(--clr-info)" />,
  ocr_start:     <Info size={14} color="var(--clr-info)" />,
  ocr_complete:  <CheckCircle2 size={14} color="var(--clr-success)" />,
  error:         <XCircle size={14} color="var(--clr-error)" />,
};

const FEED_CLASS_MAP: Record<FeedEventType, string> = {
  scan_start:    'feed-event--info',
  scan_complete: 'feed-event--success',
  rule_match:    'feed-event--rule',
  fuzzy_match:   'feed-event--warning',
  no_match:      'feed-event--warning',
  fill_success:  'feed-event--success',
  fill_review:   'feed-event--warning',
  fill_blocked:  'feed-event--error',
  nav_next:      'feed-event--info',
  ocr_start:     'feed-event--info',
  ocr_complete:  'feed-event--success',
  error:         'feed-event--error',
};

// ── Popup Component ───────────────────────────────────────────

export default function Popup() {
  const [passphrase, setPassphrase]   = useState('');
  const [unlocked, setUnlocked]       = useState(false);
  const [events, setEvents]           = useState<FeedEvent[]>([]);
  const [filling, setFilling]         = useState(false);
  const [stats, setStats]             = useState({ filled: 0, review: 0, blocked: 0 });
  const feedRef                       = useRef<HTMLDivElement>(null);

  // Count stats from events
  useEffect(() => {
    setStats({
      filled:  events.filter((e) => e.type === 'fill_success').length,
      review:  events.filter((e) => e.type === 'fill_review').length,
      blocked: events.filter((e) => e.type === 'fill_blocked').length,
    });
  }, [events]);

  // Auto-scroll feed
  useEffect(() => {
    feedRef.current?.scrollTo({ top: feedRef.current.scrollHeight, behavior: 'smooth' });
  }, [events]);

  // Listen for feed events from content script
  useEffect(() => {
    const listener = (message: { type: string; payload?: FeedEvent }) => {
      if (message.type === 'FEED_EVENT' && message.payload) {
        setEvents((prev) => [...prev.slice(-99), message.payload!]);
        if (
          message.payload.type === 'scan_complete' ||
          message.payload.type === 'error'
        ) {
          setFilling(false);
        }
      }
    };
    chrome.runtime.onMessage.addListener(listener);
    return () => chrome.runtime.onMessage.removeListener(listener);
  }, []);

  const handleFill = async () => {
    if (!unlocked || filling) return;
    setFilling(true);
    setEvents([]);
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!tab?.id) {
        throw new Error('No active tab found.');
      }
      if (tab.url && (tab.url.startsWith('chrome://') || tab.url.startsWith('https://chromewebstore.google.com'))) {
        throw new Error('Cannot run on internal browser pages. Navigate to a form page.');
      }
      await chrome.tabs.sendMessage(tab.id, {
        type: 'FILL_FORM',
        payload: { passphrase },
      });
    } catch (e) {
      setFilling(false);
      const errMsg = e instanceof Error ? e.message : String(e);
      let userFriendlyMsg = `Error: ${errMsg}`;
      if (errMsg.includes('Could not establish connection')) {
        userFriendlyMsg = 'Could not communicate with page. Please refresh the page and try again.';
      }
      setEvents([{
        id: crypto.randomUUID(),
        type: 'error',
        timestamp: Date.now(),
        message: userFriendlyMsg
      }]);
    }
  };

  const handleUnlock = () => {
    if (!passphrase.trim()) return;
    setUnlocked(true);
  };

  const openOptions = () => {
    chrome.runtime.openOptionsPage();
  };

  return (
    <div className="popup-root">
      {/* Header */}
      <header className="popup-header">
        <div className="popup-logo">
          <div className="popup-logo-icon">
            <Zap size={18} color="white" fill="white" />
          </div>
          <div>
            <div className="popup-logo-text">AutoFormFiller</div>
            <div className="popup-tagline">Fill Once. Apply Everywhere.</div>
          </div>
        </div>
        <button id="btn-open-options" className="btn-ghost" onClick={openOptions} data-tooltip="Dashboard">
          <Settings size={16} />
        </button>
      </header>

      {/* Vault Lock */}
      {!unlocked ? (
        <div className="lock-banner">
          <div className="lock-banner-title">
            <Lock size={14} color="var(--clr-accent)" />
            Unlock Your Vault
          </div>
          <input
            id="passphrase-input"
            type="password"
            className="input"
            placeholder="Enter your passphrase…"
            value={passphrase}
            onChange={(e) => setPassphrase(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleUnlock()}
            autoFocus
          />
          <button id="btn-unlock" className="btn-primary" onClick={handleUnlock} style={{ justifyContent: 'center' }}>
            <Unlock size={14} />
            Unlock
          </button>
        </div>
      ) : (
        /* Stats Row */
        <div className="stats-row">
          <div className="stat-item">
            <span className="stat-value">{stats.filled}</span>
            <span className="stat-label">Filled</span>
          </div>
          <div className="stat-item">
            <span className="stat-value" style={{ WebkitTextFillColor: 'var(--clr-warning)' }}>{stats.review}</span>
            <span className="stat-label">Review</span>
          </div>
          <div className="stat-item">
            <span className="stat-value" style={{ WebkitTextFillColor: 'var(--clr-error)' }}>{stats.blocked}</span>
            <span className="stat-label">Blocked</span>
          </div>
        </div>
      )}

      {/* Status Feed */}
      <div className="feed-container" ref={feedRef}>
        {events.length === 0 ? (
          <div className="feed-empty">
            <div className="feed-empty-icon">
              <Zap size={28} color="white" fill="white" />
            </div>
            <div className="feed-empty-title">Ready to fill</div>
            <div className="feed-empty-sub">
              {unlocked
                ? 'Click "Fill Page" to scan and fill form fields automatically.'
                : 'Unlock your vault above, then click Fill Page.'}
            </div>
          </div>
        ) : (
          events.map((event, i) => (
            <div
              key={event.id}
              className={`feed-event ${FEED_CLASS_MAP[event.type]}`}
              style={{ animationDelay: `${i * 20}ms` }}
            >
              <span className="feed-icon">{FEED_ICON_MAP[event.type]}</span>
              <span className="feed-message">{event.message}</span>
            </div>
          ))
        )}
      </div>

      {/* Action Bar */}
      {unlocked && (
        <div className="popup-action-bar">
          <button
            id="btn-fill-page"
            className="btn-primary"
            onClick={handleFill}
            disabled={filling}
          >
            {filling ? (
              <>
                <Cpu size={14} style={{ animation: 'spin 1s linear infinite' }} />
                Filling…
              </>
            ) : (
              <>
                <Zap size={14} />
                Fill Page
              </>
            )}
          </button>
          <button
            id="btn-retry"
            className="btn-secondary"
            onClick={() => setEvents([])}
            data-tooltip="Clear log"
          >
            <RotateCcw size={14} />
          </button>
          <button
            id="btn-skip"
            className="btn-secondary"
            data-tooltip="Skip field"
          >
            <SkipForward size={14} />
          </button>
        </div>
      )}
    </div>
  );
}
