import { useEffect, useState } from 'react';
import { X, Copy, Check } from 'lucide-react';
import type { Campaign } from '../types/campaign';
import { formatCredits, formatValidity } from '../utils/format';

interface ShareModalProps {
  campaign: Campaign;
  onClose: () => void;
  onCopied: (label: string) => void;
}

export function ShareModal({ campaign, onClose, onCopied }: ShareModalProps) {
  const [copiedKey, setCopiedKey] = useState<'link' | 'code' | 'msg' | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'https://app.growthos.io';
  const shareUrl = `${origin}/refer?campaign=${encodeURIComponent(campaign.code)}`;
  const shareMessage = `Join via "${campaign.name}" with code ${campaign.code}! You get ${formatCredits(
    campaign.friendCredits
  )} credits and I get ${formatCredits(campaign.inviterCredits)} credits (${formatValidity(
    campaign.validityDays
  )}). ${shareUrl}`;

  const copyText = async (text: string, key: 'link' | 'code' | 'msg', label: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopiedKey(key);
    onCopied(label);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div
        className="modal-card compact"
        role="dialog"
        aria-modal="true"
        aria-labelledby="share-modal-title"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            <h2 className="modal-title" id="share-modal-title">
              Share Campaign
            </h2>
            <div className="field-hint">{campaign.name}</div>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={onClose}
            aria-label="Close share dialog"
          >
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          <div className="field-group">
            <label className="field-label" htmlFor="share-link-input">
              Referral Link
            </label>
            <div className="copy-box">
              <input id="share-link-input" className="input" value={shareUrl} readOnly />
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => copyText(shareUrl, 'link', 'Referral link copied')}
              >
                {copiedKey === 'link' ? <Check size={15} /> : <Copy size={15} />}
                <span>{copiedKey === 'link' ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="share-code-input">
              Campaign Code
            </label>
            <div className="copy-box">
              <input id="share-code-input" className="input" value={campaign.code} readOnly />
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => copyText(campaign.code, 'code', 'Campaign code copied')}
              >
                {copiedKey === 'code' ? <Check size={15} /> : <Copy size={15} />}
                <span>{copiedKey === 'code' ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="share-msg-input">
              Ready-to-Share Message
            </label>
            <textarea
              id="share-msg-input"
              className="textarea"
              value={shareMessage}
              readOnly
              style={{ minHeight: 82 }}
            />
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              style={{ alignSelf: 'flex-end' }}
              onClick={() => copyText(shareMessage, 'msg', 'Share message copied')}
            >
              {copiedKey === 'msg' ? <Check size={14} /> : <Copy size={14} />}
              <span>{copiedKey === 'msg' ? 'Message copied' : 'Copy message'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
