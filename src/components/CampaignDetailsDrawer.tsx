import { useEffect, useMemo, useState } from 'react';
import { Pencil, X, Share2 } from 'lucide-react';
import type { Campaign, CampaignStatus } from '../types/campaign';
import {
  TIMEZONES,
  VALIDITY_OPTIONS,
  datetimeLocalToIso,
  formatCredits,
  formatDateTimeInZone,
  formatRelativeTime,
  formatValidity,
  isoToDatetimeLocal,
} from '../utils/format';

interface CampaignDetailsDrawerProps {
  campaign: Campaign;
  reportingTimezone: string;
  initialEditMode: boolean;
  isAdmin: boolean;
  onClose: () => void;
  onSave: (
    id: string,
    updates: {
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
    }
  ) => void;
  onChangeStatus: (id: string, status: CampaignStatus) => void;
  onShare: (campaign: Campaign) => void;
}

interface DraftValues {
  name: string;
  code: string;
  description: string;
  inviterCredits: string;
  friendCredits: string;
  validityDays: string;
  totalBudget: string;
  startLocal: string;
  endLocal: string;
  timezone: string;
}

function buildDraft(c: Campaign): DraftValues {
  return {
    name: c.name,
    code: c.code,
    description: c.description,
    inviterCredits: String(c.inviterCredits),
    friendCredits: String(c.friendCredits),
    validityDays: c.validityDays === null ? 'none' : String(c.validityDays),
    totalBudget: String(c.totalBudget),
    startLocal: isoToDatetimeLocal(c.startDate, c.timezone),
    endLocal: isoToDatetimeLocal(c.endDate, c.timezone),
    timezone: c.timezone,
  };
}

export function CampaignDetailsDrawer({
  campaign,
  reportingTimezone,
  initialEditMode,
  isAdmin,
  onClose,
  onSave,
  onChangeStatus,
  onShare,
}: CampaignDetailsDrawerProps) {
  const [editMode, setEditMode] = useState(isAdmin && initialEditMode);
  const [draft, setDraft] = useState<DraftValues>(() => buildDraft(campaign));

  useEffect(() => {
    setDraft(buildDraft(campaign));
    setEditMode(isAdmin && initialEditMode);
  }, [campaign.id, initialEditMode, isAdmin]);

  // Keep read-only fields fresh if updated externally (e.g. inline edit or review approval)
  useEffect(() => {
    if (!editMode) {
      setDraft(buildDraft(campaign));
    }
  }, [campaign, editMode]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const parsedBudget = Number(draft.totalBudget);
  const parsedInviter = Number(draft.inviterCredits);
  const parsedFriend = Number(draft.friendCredits);

  const liveBudget = Number.isFinite(parsedBudget) ? Math.max(0, parsedBudget) : 0;
  const remainingCredits = Math.max(0, liveBudget - campaign.awardedCredits);
  const unreservedCredits = Math.max(
    0,
    liveBudget - campaign.awardedCredits - campaign.reservedCredits
  );

  const errors = useMemo(() => {
    const e: Record<string, string> = {};
    if (draft.name.trim().length < 2) {
      e.name = 'Campaign name must be at least 2 characters.';
    }
    if (!Number.isFinite(parsedInviter) || parsedInviter < 0) {
      e.inviter = 'Enter 0 or more credits.';
    }
    if (!Number.isFinite(parsedFriend) || parsedFriend < 0) {
      e.friend = 'Enter 0 or more credits.';
    }
    if (!Number.isFinite(parsedBudget) || parsedBudget < campaign.awardedCredits) {
      e.budget = `Cannot be less than already awarded (${formatCredits(campaign.awardedCredits)} credits).`;
    }
    if (draft.startLocal && draft.endLocal) {
      const s = new Date(datetimeLocalToIso(draft.startLocal, draft.timezone)).getTime();
      const end = new Date(datetimeLocalToIso(draft.endLocal, draft.timezone)).getTime();
      if (end <= s) {
        e.schedule = 'End date & time must be after Start date & time.';
      }
    }
    return e;
  }, [draft, parsedInviter, parsedFriend, parsedBudget, campaign.awardedCredits]);

  const hasErrors = Object.keys(errors).length > 0;

  const isDirty = useMemo(() => {
    const orig = buildDraft(campaign);
    return JSON.stringify(draft) !== JSON.stringify(orig);
  }, [draft, campaign]);

  const handleTimezoneSwitch = (newTz: string) => {
    const currentStartIso = draft.startLocal
      ? datetimeLocalToIso(draft.startLocal, draft.timezone)
      : campaign.startDate;
    const currentEndIso = draft.endLocal
      ? datetimeLocalToIso(draft.endLocal, draft.timezone)
      : campaign.endDate;
    setDraft((prev) => ({
      ...prev,
      timezone: newTz,
      startLocal: isoToDatetimeLocal(currentStartIso, newTz),
      endLocal: isoToDatetimeLocal(currentEndIso, newTz),
    }));
  };

  const handleSave = () => {
    if (!isAdmin || hasErrors) return;
    onSave(campaign.id, {
      name: draft.name.trim(),
      code: draft.code.trim().toUpperCase() || campaign.code,
      description: draft.description.trim(),
      inviterCredits: Math.round(parsedInviter),
      friendCredits: Math.round(parsedFriend),
      validityDays: draft.validityDays === 'none' ? null : Number(draft.validityDays),
      totalBudget: Math.round(parsedBudget),
      startDate: datetimeLocalToIso(draft.startLocal, draft.timezone),
      endDate: datetimeLocalToIso(draft.endLocal, draft.timezone),
      timezone: draft.timezone,
    });
    setEditMode(false);
  };

  const handleCancel = () => {
    setDraft(buildDraft(campaign));
    if (editMode) {
      setEditMode(false);
    } else {
      onClose();
    }
  };

  const statusClass = campaign.status.toLowerCase();
  const awardedPct =
    liveBudget > 0 ? Math.min(100, (campaign.awardedCredits / liveBudget) * 100) : 0;
  const reservedPct =
    liveBudget > 0
      ? Math.min(Math.max(0, 100 - awardedPct), (campaign.reservedCredits / liveBudget) * 100)
      : 0;

  const statusAction =
    campaign.status === 'Active'
      ? { label: 'Pause Campaign', next: 'Paused' as CampaignStatus, style: 'btn-danger-outline' }
      : campaign.status === 'Draft'
        ? {
            label: 'Activate Campaign',
            next: 'Active' as CampaignStatus,
            style: 'btn-success-outline',
          }
        : campaign.status === 'Paused'
          ? {
              label: 'Resume Campaign',
              next: 'Active' as CampaignStatus,
              style: 'btn-success-outline',
            }
          : {
              label: 'Reopen Campaign',
              next: 'Active' as CampaignStatus,
              style: 'btn-secondary',
            };

  return (
    <>
      <div className="drawer-backdrop" onClick={onClose} />
      <aside className="details-drawer" aria-label="Campaign Details">
        <div className="drawer-header">
          <div className="drawer-title-group">
            <h2 className="drawer-title">Campaign Details</h2>
            <span className={`status-pill ${statusClass}`} style={{ padding: '2px 10px' }}>
              {campaign.status}
            </span>
          </div>

          <div className="drawer-header-actions">
            {isAdmin && (
              <button
                type="button"
                className={`btn btn-sm ${editMode ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setEditMode((prev) => !prev)}
              >
                <Pencil size={13} />
                <span>{editMode ? 'Editing' : 'Edit'}</span>
              </button>
            )}
            <button
              type="button"
              className="btn btn-ghost btn-icon"
              onClick={onClose}
              aria-label="Close campaign details"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="drawer-body">
          {/* Campaign Name & Code */}
          <div className="drawer-section">
            <div className="field-group">
              <label className="drawer-section-title" htmlFor="drawer-camp-name">
                Campaign Name
              </label>
              {editMode ? (
                <>
                  <input
                    id="drawer-camp-name"
                    type="text"
                    className={`input ${errors.name ? 'error' : ''}`}
                    value={draft.name}
                    maxLength={80}
                    onChange={(e) => setDraft((p) => ({ ...p, name: e.target.value }))}
                  />
                  {errors.name && <span className="field-error">{errors.name}</span>}
                </>
              ) : (
                <div className="field-static-box">{campaign.name}</div>
              )}
            </div>

            <div className="field-grid-2">
              <div className="field-group">
                <label className="field-label" htmlFor="drawer-camp-code">
                  Referral Code
                </label>
                {editMode ? (
                  <input
                    id="drawer-camp-code"
                    type="text"
                    className="input"
                    value={draft.code}
                    onChange={(e) =>
                      setDraft((p) => ({ ...p, code: e.target.value.toUpperCase() }))
                    }
                    style={{ fontFamily: 'ui-monospace, monospace' }}
                  />
                ) : (
                  <div
                    className="field-static-box"
                    style={{
                      fontFamily: 'ui-monospace, monospace',
                      fontSize: 12.5,
                      justifyContent: 'space-between',
                    }}
                  >
                    <span>{campaign.code}</span>
                    <button
                      type="button"
                      className="inline-pencil-btn"
                      title="Share link & code"
                      onClick={() => onShare(campaign)}
                    >
                      <Share2 size={13} />
                    </button>
                  </div>
                )}
              </div>

              <div className="field-group">
                <span className="field-label">Total Per Referral</span>
                <div className="field-static-box" style={{ color: 'var(--text-accent)' }}>
                  {formatCredits(
                    editMode
                      ? (Number.isFinite(parsedInviter) ? parsedInviter : 0) +
                          (Number.isFinite(parsedFriend) ? parsedFriend : 0)
                      : campaign.inviterCredits + campaign.friendCredits
                  )}{' '}
                  credits
                </div>
              </div>
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="drawer-camp-desc">
                Description
              </label>
              {editMode ? (
                <textarea
                  id="drawer-camp-desc"
                  className="textarea"
                  value={draft.description}
                  placeholder="Optional internal summary or eligibility note..."
                  onChange={(e) => setDraft((p) => ({ ...p, description: e.target.value }))}
                />
              ) : (
                <div className="field-hint" style={{ fontSize: 12.5, lineHeight: 1.5 }}>
                  {campaign.description || 'No description added yet.'}
                </div>
              )}
            </div>
          </div>

          {/* Reward Credits */}
          <div className="drawer-section">
            <div className="drawer-section-title">Reward Credits</div>

            <div className="field-grid-2">
              <div className="field-group">
                <label className="field-label" htmlFor="drawer-inviter">
                  Inviter Gets
                </label>
                {editMode ? (
                  <>
                    <div className="input-suffix-wrap">
                      <input
                        id="drawer-inviter"
                        type="number"
                        min={0}
                        className={`input ${errors.inviter ? 'error' : ''}`}
                        value={draft.inviterCredits}
                        onChange={(e) =>
                          setDraft((p) => ({ ...p, inviterCredits: e.target.value }))
                        }
                      />
                      <span className="input-suffix">credits</span>
                    </div>
                    {errors.inviter && <span className="field-error">{errors.inviter}</span>}
                  </>
                ) : (
                  <div className="field-static-box">
                    {formatCredits(campaign.inviterCredits)} credits
                  </div>
                )}
              </div>

              <div className="field-group">
                <label className="field-label" htmlFor="drawer-friend">
                  Friend Gets
                </label>
                {editMode ? (
                  <>
                    <div className="input-suffix-wrap">
                      <input
                        id="drawer-friend"
                        type="number"
                        min={0}
                        className={`input ${errors.friend ? 'error' : ''}`}
                        value={draft.friendCredits}
                        onChange={(e) =>
                          setDraft((p) => ({ ...p, friendCredits: e.target.value }))
                        }
                      />
                      <span className="input-suffix">credits</span>
                    </div>
                    {errors.friend && <span className="field-error">{errors.friend}</span>}
                  </>
                ) : (
                  <div className="field-static-box">
                    {formatCredits(campaign.friendCredits)} credits
                  </div>
                )}
              </div>
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="drawer-validity">
                Validity
              </label>
              {editMode ? (
                <select
                  id="drawer-validity"
                  className="select"
                  value={draft.validityDays}
                  onChange={(e) => setDraft((p) => ({ ...p, validityDays: e.target.value }))}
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
              ) : (
                <div className="field-static-box">{formatValidity(campaign.validityDays)}</div>
              )}
            </div>
          </div>

          {/* Budget & Allocation */}
          <div className="drawer-section">
            <div className="drawer-section-title">Budget & Allocation</div>

            <div className="field-grid-2">
              <div className="field-group">
                <label className="field-label" htmlFor="drawer-budget">
                  Total Budget Cap
                </label>
                {editMode ? (
                  <>
                    <div className="input-suffix-wrap">
                      <input
                        id="drawer-budget"
                        type="number"
                        min={0}
                        className={`input ${errors.budget ? 'error' : ''}`}
                        value={draft.totalBudget}
                        onChange={(e) =>
                          setDraft((p) => ({ ...p, totalBudget: e.target.value }))
                        }
                      />
                      <span className="input-suffix">credits</span>
                    </div>
                    {errors.budget && <span className="field-error">{errors.budget}</span>}
                  </>
                ) : (
                  <div className="field-static-box">
                    {formatCredits(campaign.totalBudget)} credits
                  </div>
                )}
              </div>

              <div className="field-group">
                <span className="field-label">Reserved</span>
                <div className="field-static">
                  {formatCredits(campaign.reservedCredits)} credits
                </div>
              </div>
            </div>

            <div className="field-group">
              <span className="field-label">Remaining</span>
              <div className="field-static" style={{ fontSize: 16 }}>
                {formatCredits(remainingCredits)} credits
              </div>
              <div className="progress-track">
                <div
                  className={`progress-fill ${statusClass}`}
                  style={{ width: `${awardedPct}%` }}
                />
                {reservedPct > 0 && (
                  <div
                    className="progress-fill-reserved"
                    style={{ width: `${reservedPct}%` }}
                  />
                )}
              </div>
              <span className="field-hint">
                Awarded: {formatCredits(campaign.awardedCredits)} · Unreserved available:{' '}
                {formatCredits(unreservedCredits)}
              </span>
              {liveBudget < campaign.awardedCredits + campaign.reservedCredits &&
                !errors.budget && (
                  <span className="field-warning">
                    Budget cap is below awarded + reserved credits.
                  </span>
                )}
            </div>
          </div>

          {/* Schedule */}
          <div className="drawer-section">
            <div className="drawer-section-title">Schedule</div>

            <div className="field-grid-2">
              <div className="field-group">
                <label className="field-label" htmlFor="drawer-start">
                  Start
                </label>
                {editMode ? (
                  <input
                    id="drawer-start"
                    type="datetime-local"
                    className="input"
                    value={draft.startLocal}
                    onChange={(e) => setDraft((p) => ({ ...p, startLocal: e.target.value }))}
                  />
                ) : (
                  <div className="field-static-box" style={{ fontSize: 12.5 }}>
                    {formatDateTimeInZone(campaign.startDate, reportingTimezone)}
                  </div>
                )}
              </div>

              <div className="field-group">
                <label className="field-label" htmlFor="drawer-end">
                  End
                </label>
                {editMode ? (
                  <input
                    id="drawer-end"
                    type="datetime-local"
                    className="input"
                    value={draft.endLocal}
                    onChange={(e) => setDraft((p) => ({ ...p, endLocal: e.target.value }))}
                  />
                ) : (
                  <div className="field-static-box" style={{ fontSize: 12.5 }}>
                    {formatDateTimeInZone(campaign.endDate, reportingTimezone)}
                  </div>
                )}
              </div>
            </div>
            {errors.schedule && <span className="field-error">{errors.schedule}</span>}

            <div className="field-group">
              <label className="field-label" htmlFor="drawer-tz">
                Timezone
              </label>
              {editMode ? (
                <select
                  id="drawer-tz"
                  className="select"
                  value={draft.timezone}
                  onChange={(e) => handleTimezoneSwitch(e.target.value)}
                >
                  {TIMEZONES.map((tz) => (
                    <option key={tz} value={tz}>
                      {tz}
                    </option>
                  ))}
                </select>
              ) : (
                <div className="field-static">
                  {campaign.timezone}
                  {reportingTimezone !== campaign.timezone && (
                    <span className="field-hint" style={{ marginLeft: 8 }}>
                      (shown in {reportingTimezone})
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Activity Log */}
          <div className="drawer-section">
            <div className="drawer-section-title">Recent Activity</div>
            <div className="activity-list">
              {campaign.activity.slice(0, 5).map((entry) => (
                <div className="activity-item" key={entry.id}>
                  <div>
                    <div className="activity-text">{entry.action}</div>
                    <div className="field-hint">{entry.actor}</div>
                  </div>
                  <div className="activity-time">{formatRelativeTime(entry.timestamp)}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Sticky footer */}
        <div className="drawer-footer">
          <div className="drawer-footer-left">
            {isAdmin && editMode ? (
              <>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={!isDirty || hasErrors}
                  onClick={handleSave}
                >
                  Save Changes
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={handleCancel}
                >
                  Cancel
                </button>
              </>
            ) : (
              <>
                {isAdmin && (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => setEditMode(true)}
                  >
                    Edit Details
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={onClose}
                >
                  Close
                </button>
              </>
            )}
          </div>

          {isAdmin && (
            <button
              type="button"
              className={`btn btn-sm ${statusAction.style}`}
              onClick={() => onChangeStatus(campaign.id, statusAction.next)}
            >
              {statusAction.label}
            </button>
          )}
        </div>
      </aside>
    </>
  );
}
