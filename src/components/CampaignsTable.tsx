import { useEffect, useRef, useState } from 'react';
import {
  Pencil,
  Check,
  X,
  Share2,
  MoreHorizontal,
  ArrowUpDown,
  Eye,
  Copy,
  PauseCircle,
  PlayCircle,
  Trash2,
  PlusCircle,
  RotateCcw,
  Megaphone,
} from 'lucide-react';
import type { Campaign, CampaignStatus } from '../types/campaign';
import {
  VALIDITY_OPTIONS,
  formatCredits,
  formatDateTimeInZone,
  formatValidity,
} from '../utils/format';

type SortKey = 'name' | 'budget' | 'status';
type SortDir = 'asc' | 'desc';

interface CampaignsTableProps {
  campaigns: Campaign[];
  allCodes: Array<{ id: string; code: string }>;
  reportingTimezone: string;
  selectedId: string | null;
  isAdmin: boolean;
  hasActiveFilters: boolean;
  onSelectRow: (id: string, editMode?: boolean) => void;
  onInlineUpdateName: (id: string, name: string) => void;
  onInlineUpdateCode: (id: string, code: string) => void;
  onInlineUpdateReward: (
    id: string,
    signupCredits: number,
    validityDays: number | null
  ) => void;
  onChangeStatus: (id: string, status: CampaignStatus) => void;
  onShare: (campaign: Campaign) => void;
  onCopiedCode: (code: string) => void;
  onDuplicate: (id: string) => void;
  onSimulateSignup: (id: string) => void;
  onRequestDelete: (campaign: Campaign) => void;
  onClearFilters: () => void;
  onOpenCreate: () => void;
}

const ALL_STATUSES: CampaignStatus[] = ['Active', 'Draft', 'Paused', 'Completed'];

export function CampaignsTable({
  campaigns,
  allCodes,
  reportingTimezone,
  selectedId,
  isAdmin,
  hasActiveFilters,
  onSelectRow,
  onInlineUpdateName,
  onInlineUpdateCode,
  onInlineUpdateReward,
  onChangeStatus,
  onShare,
  onCopiedCode,
  onDuplicate,
  onSimulateSignup,
  onRequestDelete,
  onClearFilters,
  onOpenCreate,
}: CampaignsTableProps) {
  const [editingNameId, setEditingNameId] = useState<string | null>(null);
  const [nameDraft, setNameDraft] = useState('');

  const [editingCodeId, setEditingCodeId] = useState<string | null>(null);
  const [codeDraft, setCodeDraft] = useState('');
  const [codeError, setCodeError] = useState('');

  const [editingRewardId, setEditingRewardId] = useState<string | null>(null);
  const [creditsDraft, setCreditsDraft] = useState('0');
  const [validityDraft, setValidityDraft] = useState<string>('30');

  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [openStatusId, setOpenStatusId] = useState<string | null>(null);

  const [sortKey, setSortKey] = useState<SortKey | null>(null);
  const [sortDir, setSortDir] = useState<SortDir>('asc');

  const tableRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const closePopovers = (e: MouseEvent) => {
      if (tableRef.current && !tableRef.current.contains(e.target as Node)) {
        setOpenMenuId(null);
        setOpenStatusId(null);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenMenuId(null);
        setOpenStatusId(null);
        setEditingNameId(null);
        setEditingCodeId(null);
        setEditingRewardId(null);
      }
    };
    document.addEventListener('mousedown', closePopovers);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', closePopovers);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
  };

  const sortedCampaigns = [...campaigns].sort((a, b) => {
    if (!sortKey) return 0;
    const factor = sortDir === 'asc' ? 1 : -1;
    if (sortKey === 'name') return a.name.localeCompare(b.name) * factor;
    if (sortKey === 'status') return a.status.localeCompare(b.status) * factor;
    const pctA = a.totalBudget > 0 ? a.awardedCredits / a.totalBudget : 0;
    const pctB = b.totalBudget > 0 ? b.awardedCredits / b.totalBudget : 0;
    return (pctA - pctB) * factor;
  });

  const startEditName = (campaign: Campaign) => {
    setEditingCodeId(null);
    setEditingRewardId(null);
    setOpenMenuId(null);
    setOpenStatusId(null);
    setEditingNameId(campaign.id);
    setNameDraft(campaign.name);
  };

  const saveEditName = (id: string) => {
    const trimmed = nameDraft.trim();
    if (trimmed.length < 2) return;
    onInlineUpdateName(id, trimmed);
    setEditingNameId(null);
  };

  const startEditCode = (campaign: Campaign) => {
    setEditingNameId(null);
    setEditingRewardId(null);
    setOpenMenuId(null);
    setOpenStatusId(null);
    setEditingCodeId(campaign.id);
    setCodeDraft(campaign.code);
    setCodeError('');
  };

  const saveEditCode = (id: string) => {
    const cleaned = codeDraft.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    if (cleaned.length < 3) {
      setCodeError('Min 3 chars (A-Z, 0-9, -, _)');
      return;
    }
    const duplicate = allCodes.some(
      (entry) => entry.id !== id && entry.code.toUpperCase() === cleaned
    );
    if (duplicate) {
      setCodeError('Code already in use');
      return;
    }
    onInlineUpdateCode(id, cleaned);
    setEditingCodeId(null);
    setCodeError('');
  };

  const startEditReward = (campaign: Campaign) => {
    setEditingNameId(null);
    setEditingCodeId(null);
    setOpenMenuId(null);
    setOpenStatusId(null);
    setEditingRewardId(campaign.id);
    setCreditsDraft(String(campaign.signupCredits));
    setValidityDraft(campaign.validityDays === null ? 'none' : String(campaign.validityDays));
  };

  const saveEditReward = (id: string) => {
    const credits = Math.max(0, Math.round(Number(creditsDraft) || 0));
    const validityDays = validityDraft === 'none' ? null : Number(validityDraft);
    onInlineUpdateReward(id, credits, validityDays);
    setEditingRewardId(null);
  };

  const copyCode = async (campaign: Campaign) => {
    try {
      await navigator.clipboard.writeText(campaign.code);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = campaign.code;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopiedId(campaign.id);
    onCopiedCode(campaign.code);
    setTimeout(() => setCopiedId(null), 1500);
  };

  if (campaigns.length === 0) {
    return (
      <div className="card">
        <div className="empty-state">
          <div className="empty-icon">
            <Megaphone size={22} />
          </div>
          <h3 className="empty-title">
            {hasActiveFilters ? 'No campaigns match your filters' : 'No campaigns yet'}
          </h3>
          <p className="empty-sub">
            {hasActiveFilters
              ? 'Try adjusting your search query, status filter, or clearing active filters to view all campaigns.'
              : 'Create your first campaign code and configure how many credits users receive on signup.'}
          </p>
          <div style={{ display: 'flex', gap: 10, marginTop: 4 }}>
            {hasActiveFilters && (
              <button type="button" className="btn btn-secondary" onClick={onClearFilters}>
                Clear Filters
              </button>
            )}
            {isAdmin && (
              <button type="button" className="btn btn-primary" onClick={onOpenCreate}>
                + Create Campaign
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="card" ref={tableRef}>
      <div className="table-scroll">
        <table className="campaigns-table" aria-label="Campaigns list">
          <thead>
            <tr>
              <th className="sortable" onClick={() => toggleSort('name')}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  Campaign
                  <ArrowUpDown size={12} style={{ opacity: sortKey === 'name' ? 1 : 0.45 }} />
                </span>
              </th>
              <th>Campaign Code</th>
              <th>Signup Credits</th>
              <th className="sortable" onClick={() => toggleSort('budget')}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  Budget
                  <ArrowUpDown size={12} style={{ opacity: sortKey === 'budget' ? 1 : 0.45 }} />
                </span>
              </th>
              <th className="sortable" onClick={() => toggleSort('status')}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  Status
                  <ArrowUpDown size={12} style={{ opacity: sortKey === 'status' ? 1 : 0.45 }} />
                </span>
              </th>
              <th>Actions</th>
            </tr>
          </thead>

          <tbody>
            {sortedCampaigns.map((campaign) => {
              const isSelected = selectedId === campaign.id;
              const remaining = Math.max(0, campaign.totalBudget - campaign.awardedCredits);
              const awardedPct =
                campaign.totalBudget > 0
                  ? Math.min(100, (campaign.awardedCredits / campaign.totalBudget) * 100)
                  : 0;
              const reservedPct =
                campaign.totalBudget > 0
                  ? Math.min(
                      Math.max(0, 100 - awardedPct),
                      (campaign.reservedCredits / campaign.totalBudget) * 100
                    )
                  : 0;
              const statusClass = campaign.status.toLowerCase();

              return (
                <tr
                  key={campaign.id}
                  className={isSelected ? 'selected' : ''}
                  onClick={() => onSelectRow(campaign.id, false)}
                  title="Click to view campaign details"
                >
                  {/* Campaign column */}
                  <td>
                    {editingNameId === campaign.id ? (
                      <div
                        className="inline-edit-wrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <input
                          type="text"
                          className="inline-edit-input"
                          value={nameDraft}
                          autoFocus
                          maxLength={80}
                          onChange={(e) => setNameDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') saveEditName(campaign.id);
                            if (e.key === 'Escape') setEditingNameId(null);
                          }}
                        />
                        <button
                          type="button"
                          className="inline-pencil-btn"
                          style={{ color: 'var(--success-text)' }}
                          title="Save name"
                          onClick={() => saveEditName(campaign.id)}
                        >
                          <Check size={14} />
                        </button>
                        <button
                          type="button"
                          className="inline-pencil-btn"
                          title="Cancel"
                          onClick={() => setEditingNameId(null)}
                        >
                          <X size={14} />
                        </button>
                      </div>
                    ) : (
                      <div className="cell-title-row">
                        <span className="cell-title">{campaign.name}</span>
                        {isAdmin && (
                          <button
                            type="button"
                            className="inline-pencil-btn"
                            title="Rename campaign"
                            aria-label={`Edit name of ${campaign.name}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              startEditName(campaign);
                            }}
                          >
                            <Pencil size={13} />
                          </button>
                        )}
                      </div>
                    )}
                    <div className="cell-sub">
                      {formatDateTimeInZone(campaign.startDate, reportingTimezone)} –{' '}
                      {formatDateTimeInZone(campaign.endDate, reportingTimezone)}
                    </div>
                    <div className="cell-sub">{reportingTimezone}</div>
                  </td>

                  {/* Campaign Code column */}
                  <td onClick={(e) => e.stopPropagation()}>
                    {editingCodeId === campaign.id ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                        <div className="inline-edit-wrap" style={{ marginBottom: 0 }}>
                          <input
                            type="text"
                            className="inline-edit-input"
                            style={{
                              minWidth: 112,
                              width: 126,
                              fontFamily: 'ui-monospace, monospace',
                            }}
                            value={codeDraft}
                            autoFocus
                            maxLength={24}
                            onChange={(e) => {
                              setCodeDraft(e.target.value.toUpperCase());
                              setCodeError('');
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') saveEditCode(campaign.id);
                              if (e.key === 'Escape') setEditingCodeId(null);
                            }}
                          />
                          <button
                            type="button"
                            className="inline-pencil-btn"
                            style={{ color: 'var(--success-text)' }}
                            title="Save code"
                            onClick={() => saveEditCode(campaign.id)}
                          >
                            <Check size={14} />
                          </button>
                          <button
                            type="button"
                            className="inline-pencil-btn"
                            title="Cancel"
                            onClick={() => setEditingCodeId(null)}
                          >
                            <X size={14} />
                          </button>
                        </div>
                        {codeError && <span className="field-error">{codeError}</span>}
                      </div>
                    ) : (
                      <div className="cell-title-row" style={{ marginBottom: 0 }}>
                        <span className="code-chip">{campaign.code}</span>
                        <button
                          type="button"
                          className="inline-pencil-btn"
                          title="Copy campaign code"
                          aria-label={`Copy code ${campaign.code}`}
                          onClick={() => copyCode(campaign)}
                        >
                          {copiedId === campaign.id ? (
                            <Check size={13} style={{ color: 'var(--success-text)' }} />
                          ) : (
                            <Copy size={12.5} />
                          )}
                        </button>
                        {isAdmin && (
                          <button
                            type="button"
                            className="inline-pencil-btn"
                            title="Edit campaign code"
                            aria-label={`Edit code of ${campaign.name}`}
                            onClick={() => startEditCode(campaign)}
                          >
                            <Pencil size={12.5} />
                          </button>
                        )}
                      </div>
                    )}
                  </td>

                  {/* Signup Credits column */}
                  <td>
                    {editingRewardId === campaign.id ? (
                      <div
                        className="inline-reward-editor"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div>
                          <label className="inline-mini-label">Credits on Signup</label>
                          <input
                            type="number"
                            min={0}
                            className="input"
                            value={creditsDraft}
                            autoFocus
                            onChange={(e) => setCreditsDraft(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') saveEditReward(campaign.id);
                              if (e.key === 'Escape') setEditingRewardId(null);
                            }}
                          />
                        </div>
                        <div>
                          <label className="inline-mini-label">Validity</label>
                          <select
                            className="select"
                            value={validityDraft}
                            onChange={(e) => setValidityDraft(e.target.value)}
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
                        <div className="inline-editor-actions">
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            style={{ height: 26, padding: '0 8px' }}
                            onClick={() => setEditingRewardId(null)}
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            style={{ height: 26, padding: '0 10px' }}
                            onClick={() => saveEditReward(campaign.id)}
                          >
                            Save
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="cell-title-row">
                          <span className="cell-title">
                            {formatCredits(campaign.signupCredits)} credits
                          </span>
                          {isAdmin && (
                            <button
                              type="button"
                              className="inline-pencil-btn"
                              title="Edit signup credits"
                              aria-label={`Edit signup credits for ${campaign.name}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                startEditReward(campaign);
                              }}
                            >
                              <Pencil size={13} />
                            </button>
                          )}
                        </div>
                        <div className="cell-sub">{formatValidity(campaign.validityDays)}</div>
                      </>
                    )}
                  </td>

                  {/* Budget column */}
                  <td className="budget-cell">
                    <div className="budget-top">
                      {formatCredits(campaign.awardedCredits)} /{' '}
                      {formatCredits(campaign.totalBudget)} credits
                    </div>
                    <div
                      className="progress-track"
                      title={`Awarded: ${formatCredits(campaign.awardedCredits)} | Reserved: ${formatCredits(campaign.reservedCredits)} | Remaining: ${formatCredits(remaining)}`}
                    >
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
                    <div className="budget-meta">
                      {formatCredits(campaign.reservedCredits)} reserved ·{' '}
                      {formatCredits(remaining)} remaining
                    </div>
                  </td>

                  {/* Status column */}
                  <td onClick={(e) => e.stopPropagation()}>
                    <div className="status-wrap">
                      <button
                        type="button"
                        className={`status-pill ${statusClass} ${isAdmin ? 'clickable' : ''}`}
                        onClick={() => {
                          if (!isAdmin) return;
                          setOpenMenuId(null);
                          setOpenStatusId((prev) =>
                            prev === campaign.id ? null : campaign.id
                          );
                        }}
                        title={isAdmin ? 'Click to change status' : campaign.status}
                        aria-haspopup={isAdmin ? 'menu' : undefined}
                        aria-expanded={openStatusId === campaign.id}
                      >
                        {campaign.status}
                      </button>

                      {openStatusId === campaign.id && isAdmin && (
                        <div className="popover-menu left" style={{ minWidth: 150 }} role="menu">
                          {ALL_STATUSES.map((st) => (
                            <button
                              key={st}
                              type="button"
                              className="popover-item"
                              role="menuitem"
                              onClick={() => {
                                onChangeStatus(campaign.id, st);
                                setOpenStatusId(null);
                              }}
                            >
                              <span
                                style={{
                                  width: 8,
                                  height: 8,
                                  borderRadius: 999,
                                  background:
                                    st === 'Active'
                                      ? 'var(--success-text)'
                                      : st === 'Paused'
                                        ? 'var(--warning-text)'
                                        : st === 'Completed'
                                          ? 'var(--info-text)'
                                          : 'var(--draft-text)',
                                }}
                              />
                              <span style={{ flex: 1 }}>{st}</span>
                              {campaign.status === st && <Check size={13} />}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </td>

                  {/* Actions column */}
                  <td onClick={(e) => e.stopPropagation()}>
                    <div className="actions-cell">
                      <button
                        type="button"
                        className="action-btn"
                        onClick={() => onShare(campaign)}
                      >
                        <Share2 size={13} />
                        <span>Share</span>
                      </button>

                      {isAdmin && (
                        <button
                          type="button"
                          className="action-btn"
                          onClick={() => onSelectRow(campaign.id, true)}
                        >
                          <Pencil size={13} />
                          <span>Edit</span>
                        </button>
                      )}

                      <button
                        type="button"
                        className="action-btn icon-only"
                        aria-label={`More actions for ${campaign.name}`}
                        aria-haspopup="menu"
                        aria-expanded={openMenuId === campaign.id}
                        onClick={() => {
                          setOpenStatusId(null);
                          setOpenMenuId((prev) =>
                            prev === campaign.id ? null : campaign.id
                          );
                        }}
                      >
                        <MoreHorizontal size={15} />
                      </button>

                      {openMenuId === campaign.id && (
                        <div className="popover-menu" role="menu">
                          <button
                            type="button"
                            className="popover-item"
                            role="menuitem"
                            onClick={() => {
                              setOpenMenuId(null);
                              onSelectRow(campaign.id, false);
                            }}
                          >
                            <Eye size={14} />
                            <span>View Details</span>
                          </button>

                          {isAdmin && (
                            <>
                              <button
                                type="button"
                                className="popover-item"
                                role="menuitem"
                                onClick={() => {
                                  setOpenMenuId(null);
                                  onSelectRow(campaign.id, true);
                                }}
                              >
                                <Pencil size={14} />
                                <span>Edit Campaign</span>
                              </button>
                              <button
                                type="button"
                                className="popover-item"
                                role="menuitem"
                                onClick={() => {
                                  setOpenMenuId(null);
                                  onDuplicate(campaign.id);
                                }}
                              >
                                <Copy size={14} />
                                <span>Duplicate</span>
                              </button>
                              <button
                                type="button"
                                className="popover-item"
                                role="menuitem"
                                onClick={() => {
                                  setOpenMenuId(null);
                                  onSimulateSignup(campaign.id);
                                }}
                              >
                                <PlusCircle size={14} />
                                <span>
                                  Record 1 Signup (+{formatCredits(campaign.signupCredits)})
                                </span>
                              </button>
                              <div className="popover-divider" />
                              {campaign.status === 'Active' ? (
                                <button
                                  type="button"
                                  className="popover-item"
                                  role="menuitem"
                                  onClick={() => {
                                    setOpenMenuId(null);
                                    onChangeStatus(campaign.id, 'Paused');
                                  }}
                                >
                                  <PauseCircle size={14} />
                                  <span>Pause Campaign</span>
                                </button>
                              ) : campaign.status === 'Completed' ? (
                                <button
                                  type="button"
                                  className="popover-item"
                                  role="menuitem"
                                  onClick={() => {
                                    setOpenMenuId(null);
                                    onChangeStatus(campaign.id, 'Active');
                                  }}
                                >
                                  <RotateCcw size={14} />
                                  <span>Reopen Campaign</span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  className="popover-item"
                                  role="menuitem"
                                  onClick={() => {
                                    setOpenMenuId(null);
                                    onChangeStatus(campaign.id, 'Active');
                                  }}
                                >
                                  <PlayCircle size={14} />
                                  <span>
                                    {campaign.status === 'Draft'
                                      ? 'Activate Campaign'
                                      : 'Resume Campaign'}
                                  </span>
                                </button>
                              )}
                              <button
                                type="button"
                                className="popover-item danger"
                                role="menuitem"
                                onClick={() => {
                                  setOpenMenuId(null);
                                  onRequestDelete(campaign);
                                }}
                              >
                                <Trash2 size={14} />
                                <span>Delete Campaign</span>
                              </button>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
