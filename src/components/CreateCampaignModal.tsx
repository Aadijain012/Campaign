import { useEffect, useState } from 'react';
import { X, Sparkles } from 'lucide-react';
import type { CampaignStatus } from '../types/campaign';
import {
  TIMEZONES,
  VALIDITY_OPTIONS,
  datetimeLocalToIso,
  formatCredits,
  slugifyCode,
} from '../utils/format';

interface CreateCampaignModalProps {
  defaultTimezone: string;
  onClose: () => void;
  onCreate: (payload: {
    name: string;
    code: string;
    description: string;
    inviterCredits: number;
    friendCredits: number;
    validityDays: number | null;
    totalBudget: number;
    startDate: string;
    endDate: string;
    timezone: string;
    status: CampaignStatus;
  }) => void;
}

export function CreateCampaignModal({
  defaultTimezone,
  onClose,
  onCreate,
}: CreateCampaignModalProps) {
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [codeTouched, setCodeTouched] = useState(false);
  const [description, setDescription] = useState('');
  const [inviterCredits, setInviterCredits] = useState('250');
  const [friendCredits, setFriendCredits] = useState('500');
  const [validityDays, setValidityDays] = useState('30');
  const [totalBudget, setTotalBudget] = useState('100000');
  const [startLocal, setStartLocal] = useState('2026-12-30T10:00');
  const [endLocal, setEndLocal] = useState('2027-01-31T23:59');
  const [timezone, setTimezone] = useState(defaultTimezone);
  const [status, setStatus] = useState<CampaignStatus>('Draft');
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const inviterNum = Math.max(0, Math.round(Number(inviterCredits) || 0));
  const friendNum = Math.max(0, Math.round(Number(friendCredits) || 0));
  const budgetNum = Math.max(0, Math.round(Number(totalBudget) || 0));
  const perReferral = inviterNum + friendNum;
  const maxReferrals = perReferral > 0 ? Math.floor(budgetNum / perReferral) : 0;

  const startIso = datetimeLocalToIso(startLocal, timezone);
  const endIso = datetimeLocalToIso(endLocal, timezone);

  const errors: Record<string, string> = {};
  if (name.trim().length < 2) errors.name = 'Enter a campaign name (min 2 characters).';
  if (perReferral <= 0) errors.reward = 'At least one reward (inviter or friend) must be > 0.';
  if (budgetNum <= 0) errors.budget = 'Budget cap must be greater than 0.';
  if (new Date(endIso).getTime() <= new Date(startIso).getTime()) {
    errors.schedule = 'End date must be after start date.';
  }

  const handleNameChange = (val: string) => {
    setName(val);
    if (!codeTouched) {
      setCode(val.trim() ? slugifyCode(val) : '');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (Object.keys(errors).length > 0) return;
    onCreate({
      name: name.trim(),
      code: (code.trim() || slugifyCode(name)).toUpperCase(),
      description: description.trim(),
      inviterCredits: inviterNum,
      friendCredits: friendNum,
      validityDays: validityDays === 'none' ? null : Number(validityDays),
      totalBudget: budgetNum,
      startDate: startIso,
      endDate: endIso,
      timezone,
      status,
    });
  };

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div
        className="modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-modal-title"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h2 className="modal-title" id="create-modal-title">
            Create Campaign
          </h2>
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={onClose}
            aria-label="Close modal"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', minHeight: 0 }}>
          <div className="modal-body">
            <div className="field-grid-2">
              <div className="field-group">
                <label className="field-label" htmlFor="new-camp-name">
                  Campaign Name *
                </label>
                <input
                  id="new-camp-name"
                  type="text"
                  className={`input ${submitted && errors.name ? 'error' : ''}`}
                  placeholder="e.g., Republic Day Referral"
                  value={name}
                  autoFocus
                  maxLength={80}
                  onChange={(e) => handleNameChange(e.target.value)}
                />
                {submitted && errors.name && <span className="field-error">{errors.name}</span>}
              </div>

              <div className="field-group">
                <label className="field-label" htmlFor="new-camp-code">
                  Referral Code
                </label>
                <input
                  id="new-camp-code"
                  type="text"
                  className="input"
                  placeholder="AUTO-GENERATED"
                  value={code}
                  style={{ fontFamily: 'ui-monospace, monospace' }}
                  onChange={(e) => {
                    setCodeTouched(true);
                    setCode(e.target.value.toUpperCase());
                  }}
                />
              </div>
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="new-camp-desc">
                Description
              </label>
              <textarea
                id="new-camp-desc"
                className="textarea"
                style={{ minHeight: 62 }}
                placeholder="Briefly describe eligibility, goal, or promo rules..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div className="field-grid-2">
              <div className="field-group">
                <label className="field-label" htmlFor="new-inviter">
                  Inviter Gets
                </label>
                <div className="input-suffix-wrap">
                  <input
                    id="new-inviter"
                    type="number"
                    min={0}
                    className={`input ${submitted && errors.reward ? 'error' : ''}`}
                    value={inviterCredits}
                    onChange={(e) => setInviterCredits(e.target.value)}
                  />
                  <span className="input-suffix">credits</span>
                </div>
              </div>

              <div className="field-group">
                <label className="field-label" htmlFor="new-friend">
                  Friend Gets
                </label>
                <div className="input-suffix-wrap">
                  <input
                    id="new-friend"
                    type="number"
                    min={0}
                    className={`input ${submitted && errors.reward ? 'error' : ''}`}
                    value={friendCredits}
                    onChange={(e) => setFriendCredits(e.target.value)}
                  />
                  <span className="input-suffix">credits</span>
                </div>
              </div>
            </div>
            {submitted && errors.reward && <span className="field-error">{errors.reward}</span>}

            <div className="field-grid-2">
              <div className="field-group">
                <label className="field-label" htmlFor="new-budget">
                  Total Budget Cap *
                </label>
                <div className="input-suffix-wrap">
                  <input
                    id="new-budget"
                    type="number"
                    min={0}
                    className={`input ${submitted && errors.budget ? 'error' : ''}`}
                    value={totalBudget}
                    onChange={(e) => setTotalBudget(e.target.value)}
                  />
                  <span className="input-suffix">credits</span>
                </div>
                {submitted && errors.budget && (
                  <span className="field-error">{errors.budget}</span>
                )}
              </div>

              <div className="field-group">
                <label className="field-label" htmlFor="new-validity">
                  Validity
                </label>
                <select
                  id="new-validity"
                  className="select"
                  value={validityDays}
                  onChange={(e) => setValidityDays(e.target.value)}
                >
                  {VALIDITY_OPTIONS.map((opt) => (
                    <option
                      key={opt.value === null ? 'none' : opt.value}
                      value={opt.value === null ? 'none' : String(opt.value)}
                    >
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="preview-banner">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 600 }}>
                <Sparkles size={14} />
                Total per referral: {formatCredits(perReferral)} credits
              </span>
              <span>
                Budget supports ~{formatCredits(maxReferrals)} completed referrals
              </span>
            </div>

            <div className="field-grid-2">
              <div className="field-group">
                <label className="field-label" htmlFor="new-start">
                  Start Date & Time
                </label>
                <input
                  id="new-start"
                  type="datetime-local"
                  className="input"
                  value={startLocal}
                  onChange={(e) => setStartLocal(e.target.value)}
                />
              </div>

              <div className="field-group">
                <label className="field-label" htmlFor="new-end">
                  End Date & Time
                </label>
                <input
                  id="new-end"
                  type="datetime-local"
                  className="input"
                  value={endLocal}
                  onChange={(e) => setEndLocal(e.target.value)}
                />
              </div>
            </div>
            {submitted && errors.schedule && (
              <span className="field-error">{errors.schedule}</span>
            )}

            <div className="field-grid-2">
              <div className="field-group">
                <label className="field-label" htmlFor="new-tz">
                  Time Zone
                </label>
                <select
                  id="new-tz"
                  className="select"
                  value={timezone}
                  onChange={(e) => setTimezone(e.target.value)}
                >
                  {TIMEZONES.map((tz) => (
                    <option key={tz} value={tz}>
                      {tz}
                    </option>
                  ))}
                </select>
              </div>

              <div className="field-group">
                <label className="field-label" htmlFor="new-status">
                  Initial Status
                </label>
                <select
                  id="new-status"
                  className="select"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as CampaignStatus)}
                >
                  <option value="Draft">Draft</option>
                  <option value="Active">Active (Launch immediately)</option>
                </select>
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              + Create Campaign
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
