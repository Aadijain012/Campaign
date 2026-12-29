import { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus, RefreshCw } from 'lucide-react';
import type {
  AdminTab,
  AwardEvent,
  Campaign,
  CampaignStatus,
  FilterState,
  NavSection,
  ThemeMode,
  ToastMessage,
  UserRole,
} from './types/campaign';
import {
  cloneSeedState,
  getInitialState,
  loadThemeMode,
  saveState,
  saveThemeMode,
} from './utils/storage';
import {
  formatCredits,
  formatValidity,
  generateId,
  getPeriodBounds,
  getReferenceNow,
} from './utils/format';
import { Sidebar } from './components/Sidebar';
import { Topbar } from './components/Topbar';
import { KpiCards } from './components/KpiCards';
import { FilterBar } from './components/FilterBar';
import { CampaignsTable } from './components/CampaignsTable';
import { CampaignDetailsDrawer } from './components/CampaignDetailsDrawer';
import { CreateCampaignModal } from './components/CreateCampaignModal';
import { ShareModal } from './components/ShareModal';
import { ConfirmModal } from './components/ConfirmModal';
import { ResultsTab } from './components/ResultsTab';
import { ReviewsTab } from './components/ReviewsTab';
import { EmailStatusTab } from './components/EmailStatusTab';
import { ToastHost } from './components/ToastHost';

const DEFAULT_FILTERS: FilterState = {
  search: '',
  status: 'all',
  period: '30d',
  timezone: 'America/Chicago',
  customStart: '2026-11-30',
  customEnd: '2026-12-29',
};

export default function App() {
  const [data, setData] = useState(() => getInitialState());
  const [theme, setTheme] = useState<ThemeMode>(() => loadThemeMode());
  const [role, setRole] = useState<UserRole>('Admin');
  const [sidebarExpanded, setSidebarExpanded] = useState(false);
  const [activeNav, setActiveNav] = useState<NavSection>('campaigns');
  const [activeTab, setActiveTab] = useState<AdminTab>('campaigns');

  // Filter state (staged filters auto-sync to live filtering + Apply confirms snapshot)
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Drawer / Modals
  const [selectedCampaignId, setSelectedCampaignId] = useState<string | null>(null);
  const [drawerEditMode, setDrawerEditMode] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [shareCampaign, setShareCampaign] = useState<Campaign | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Campaign | null>(null);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  // Toasts
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const isAdmin = role === 'Admin';

  const pushToast = useCallback(
    (message: string, tone: ToastMessage['tone'] = 'success') => {
      const id = generateId('toast');
      setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3200);
    },
    []
  );

  // Persist app state to localStorage
  useEffect(() => {
    saveState(data);
  }, [data]);

  // Apply light/dark/system theme cleanly
  useEffect(() => {
    saveThemeMode(theme);
    const apply = () => {
      const resolved =
        theme === 'system'
          ? window.matchMedia('(prefers-color-scheme: dark)').matches
            ? 'dark'
            : 'light'
          : theme;
      document.documentElement.setAttribute('data-theme', resolved);
    };
    apply();
    if (theme === 'system') {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      mq.addEventListener('change', apply);
      return () => mq.removeEventListener('change', apply);
    }
  }, [theme]);

  const selectedCampaign = useMemo(
    () => data.campaigns.find((c) => c.id === selectedCampaignId) ?? null,
    [data.campaigns, selectedCampaignId]
  );

  const hasActiveFilters = useMemo(() => {
    return (
      filters.search.trim() !== '' ||
      filters.status !== DEFAULT_FILTERS.status ||
      filters.period !== DEFAULT_FILTERS.period ||
      filters.timezone !== DEFAULT_FILTERS.timezone
    );
  }, [filters]);

  const filteredCampaigns = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    return data.campaigns.filter((c) => {
      if (filters.status !== 'all' && c.status !== filters.status) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q)
      );
    });
  }, [data.campaigns, filters.search, filters.status]);

  // KPI calculations strictly synced with campaigns, awardEvents & reviews
  const kpis = useMemo(() => {
    const bounds = getPeriodBounds(filters.period, filters.customStart, filters.customEnd);
    const activeCount = data.campaigns.filter((c) => c.status === 'Active').length;
    const creditsAwardedInPeriod = data.awardEvents.reduce((sum, ev) => {
      const ts = new Date(ev.date).getTime();
      if (bounds.start && ts < bounds.start.getTime()) return sum;
      if (bounds.end && ts > bounds.end.getTime()) return sum;
      return sum + ev.amount;
    }, 0);
    const reservedCredits = data.campaigns.reduce((sum, c) => sum + c.reservedCredits, 0);
    const needsReviewCount = data.reviews.filter((r) => r.status === 'pending').length;
    return { activeCount, creditsAwardedInPeriod, reservedCredits, needsReviewCount };
  }, [data, filters.period, filters.customStart, filters.customEnd]);

  const nowIso = () => getReferenceNow().toISOString();

  // Handlers
  const handleSelectNav = (section: NavSection) => {
    setActiveNav(section);
    if (section !== 'campaigns') {
      pushToast(`Switched to ${section} preview — returning to Campaigns for full admin controls`, 'info');
      setActiveNav('campaigns');
    }
  };

  const handleRefresh = () => {
    setIsRefreshing(true);
    setTimeout(() => {
      const fresh = getInitialState();
      setData(fresh);
      setIsRefreshing(false);
      pushToast('Campaign metrics synced', 'info');
    }, 450);
  };

  const handleSelectRow = (id: string, editMode = false) => {
    setSelectedCampaignId(id);
    setDrawerEditMode(editMode);
  };

  const allCodes = useMemo(
    () => data.campaigns.map((c) => ({ id: c.id, code: c.code })),
    [data.campaigns]
  );

  const handleCreateCampaign = (payload: {
    name: string;
    code: string;
    description: string;
    signupCredits: number;
    validityDays: number | null;
    totalBudget: number;
    startDate: string;
    endDate: string;
    timezone: string;
    status: CampaignStatus;
  }) => {
    const ts = nowIso();
    const newCampaign: Campaign = {
      id: generateId('camp'),
      ...payload,
      awardedCredits: 0,
      reservedCredits: 0,
      createdAt: ts,
      updatedAt: ts,
      activity: [
        {
          id: generateId('act'),
          timestamp: ts,
          actor: 'Sathvik G',
          action: `Created code ${payload.code} (${formatCredits(payload.signupCredits)} credits on signup)`,
        },
      ],
    };
    setData((prev) => ({
      ...prev,
      campaigns: [newCampaign, ...prev.campaigns],
    }));
    setCreateOpen(false);
    setActiveTab('campaigns');
    setSelectedCampaignId(newCampaign.id);
    setDrawerEditMode(false);
    pushToast(`Created "${newCampaign.name}" (${newCampaign.code})`);
  };

  const handleInlineUpdateName = (id: string, name: string) => {
    const ts = nowIso();
    setData((prev) => ({
      ...prev,
      campaigns: prev.campaigns.map((c) => {
        if (c.id !== id || c.name === name) return c;
        return {
          ...c,
          name,
          updatedAt: ts,
          activity: [
            {
              id: generateId('act'),
              timestamp: ts,
              actor: 'Sathvik G',
              action: `Renamed campaign to "${name}"`,
            },
            ...c.activity,
          ],
        };
      }),
      reviews: prev.reviews.map((r) =>
        r.campaignId === id ? { ...r, campaignName: name } : r
      ),
      emails: prev.emails.map((e) =>
        e.campaignId === id ? { ...e, campaignName: name } : e
      ),
    }));
    pushToast(`Renamed campaign to "${name}"`);
  };

  const handleInlineUpdateCode = (id: string, code: string) => {
    const ts = nowIso();
    setData((prev) => ({
      ...prev,
      campaigns: prev.campaigns.map((c) => {
        if (c.id !== id || c.code === code) return c;
        return {
          ...c,
          code,
          updatedAt: ts,
          activity: [
            {
              id: generateId('act'),
              timestamp: ts,
              actor: 'Sathvik G',
              action: `Updated campaign code to ${code}`,
            },
            ...c.activity,
          ],
        };
      }),
      reviews: prev.reviews.map((r) =>
        r.campaignId === id ? { ...r, campaignCode: code } : r
      ),
    }));
    pushToast(`Updated campaign code to ${code}`);
  };

  const handleInlineUpdateReward = (
    id: string,
    signupCredits: number,
    validityDays: number | null
  ) => {
    const ts = nowIso();
    setData((prev) => ({
      ...prev,
      campaigns: prev.campaigns.map((c) => {
        if (c.id !== id) return c;
        return {
          ...c,
          signupCredits,
          validityDays,
          updatedAt: ts,
          activity: [
            {
              id: generateId('act'),
              timestamp: ts,
              actor: 'Sathvik G',
              action: `Updated signup reward to ${formatCredits(signupCredits)} credits (${formatValidity(validityDays)})`,
            },
            ...c.activity,
          ],
        };
      }),
    }));
    pushToast('Signup credits updated');
  };

  const handleSaveCampaignDetails = (
    id: string,
    updates: {
      name: string;
      code: string;
      description: string;
      signupCredits: number;
      validityDays: number | null;
      totalBudget: number;
      startDate: string;
      endDate: string;
      timezone: string;
    }
  ) => {
    const ts = nowIso();
    setData((prev) => ({
      ...prev,
      campaigns: prev.campaigns.map((c) => {
        if (c.id !== id) return c;
        const changes: string[] = [];
        if (c.name !== updates.name) changes.push('name');
        if (c.code !== updates.code) changes.push('campaign code');
        if (c.signupCredits !== updates.signupCredits) changes.push('signup credits');
        if (c.totalBudget !== updates.totalBudget) changes.push('budget cap');
        if (c.validityDays !== updates.validityDays) changes.push('validity');
        if (c.startDate !== updates.startDate || c.endDate !== updates.endDate || c.timezone !== updates.timezone) {
          changes.push('schedule');
        }
        const summary =
          changes.length > 0
            ? `Updated ${changes.join(', ')}`
            : 'Updated campaign details';
        return {
          ...c,
          ...updates,
          updatedAt: ts,
          activity: [
            {
              id: generateId('act'),
              timestamp: ts,
              actor: 'Sathvik G',
              action: summary,
            },
            ...c.activity,
          ],
        };
      }),
      reviews: prev.reviews.map((r) =>
        r.campaignId === id
          ? { ...r, campaignName: updates.name, campaignCode: updates.code }
          : r
      ),
      emails: prev.emails.map((e) =>
        e.campaignId === id ? { ...e, campaignName: updates.name } : e
      ),
    }));
    pushToast(`Saved changes to "${updates.name}"`);
  };

  const handleChangeStatus = (id: string, nextStatus: CampaignStatus) => {
    const ts = nowIso();
    const target = data.campaigns.find((c) => c.id === id);
    if (!target || target.status === nextStatus) return;
    setData((prev) => ({
      ...prev,
      campaigns: prev.campaigns.map((c) => {
        if (c.id !== id) return c;
        return {
          ...c,
          status: nextStatus,
          updatedAt: ts,
          activity: [
            {
              id: generateId('act'),
              timestamp: ts,
              actor: 'Sathvik G',
              action: `Changed status from ${c.status} to ${nextStatus}`,
            },
            ...c.activity,
          ],
        };
      }),
    }));
    pushToast(`"${target.name}" is now ${nextStatus}`);
  };

  const handleDuplicate = (id: string) => {
    const source = data.campaigns.find((c) => c.id === id);
    if (!source) return;
    const ts = nowIso();
    let copyCode = `${source.code}2`.slice(0, 24);
    let suffix = 2;
    while (data.campaigns.some((c) => c.code.toUpperCase() === copyCode.toUpperCase())) {
      suffix += 1;
      copyCode = `${source.code.slice(0, 20)}${suffix}`;
    }
    const copy: Campaign = {
      ...structuredClone(source),
      id: generateId('camp'),
      name: `${source.name} (Copy)`,
      code: copyCode,
      status: 'Draft',
      awardedCredits: 0,
      reservedCredits: 0,
      createdAt: ts,
      updatedAt: ts,
      activity: [
        {
          id: generateId('act'),
          timestamp: ts,
          actor: 'Sathvik G',
          action: `Duplicated from "${source.name}" (${source.code})`,
        },
      ],
    };
    setData((prev) => ({ ...prev, campaigns: [copy, ...prev.campaigns] }));
    setSelectedCampaignId(copy.id);
    setDrawerEditMode(true);
    pushToast(`Duplicated "${source.name}" as Draft`);
  };

  const handleSimulateSignup = (id: string) => {
    const target = data.campaigns.find((c) => c.id === id);
    if (!target) return;
    const remaining = target.totalBudget - target.awardedCredits;
    if (remaining <= 0) {
      pushToast(`"${target.name}" has reached its full budget cap`, 'warning');
      return;
    }
    const awardAmount = Math.min(target.signupCredits, remaining);
    const ts = nowIso();
    const newEvent: AwardEvent = {
      id: generateId('ev'),
      campaignId: target.id,
      date: ts,
      amount: awardAmount,
      signups: 1,
    };
    setData((prev) => ({
      ...prev,
      awardEvents: [...prev.awardEvents, newEvent],
      campaigns: prev.campaigns.map((c) => {
        if (c.id !== id) return c;
        const nextAwarded = c.awardedCredits + awardAmount;
        const reachedCap = nextAwarded >= c.totalBudget;
        return {
          ...c,
          awardedCredits: nextAwarded,
          status: reachedCap ? 'Completed' : c.status,
          updatedAt: ts,
          activity: [
            {
              id: generateId('act'),
              timestamp: ts,
              actor: 'Sathvik G',
              action: `Recorded 1 signup using ${c.code} (+${formatCredits(awardAmount)} credits)${
                reachedCap ? ' · Budget cap reached' : ''
              }`,
            },
            ...c.activity,
          ],
        };
      }),
    }));
    pushToast(`Recorded +${formatCredits(awardAmount)} credits via ${target.code}`);
  };

  const handleDeleteConfirm = () => {
    if (!deleteTarget) return;
    const deletedName = deleteTarget.name;
    const deletedId = deleteTarget.id;
    setData((prev) => ({
      ...prev,
      campaigns: prev.campaigns.filter((c) => c.id !== deletedId),
      awardEvents: prev.awardEvents.filter((e) => e.campaignId !== deletedId),
      reviews: prev.reviews.filter((r) => r.campaignId !== deletedId),
      emails: prev.emails.filter((e) => e.campaignId !== deletedId),
    }));
    if (selectedCampaignId === deletedId) setSelectedCampaignId(null);
    setDeleteTarget(null);
    pushToast(`Deleted "${deletedName}"`, 'info');
  };

  const handleApproveReview = (reviewId: string) => {
    const rev = data.reviews.find((r) => r.id === reviewId);
    if (!rev || rev.status !== 'pending') return;
    const ts = nowIso();
    const newEvent: AwardEvent = {
      id: generateId('ev'),
      campaignId: rev.campaignId,
      date: ts,
      amount: rev.creditsAtStake,
      signups: 1,
    };
    setData((prev) => ({
      ...prev,
      awardEvents: [...prev.awardEvents, newEvent],
      reviews: prev.reviews.map((r) =>
        r.id === reviewId
          ? {
              ...r,
              status: 'approved',
              resolutionNote: 'Approved by admin',
              resolvedAt: ts,
            }
          : r
      ),
      campaigns: prev.campaigns.map((c) => {
        if (c.id !== rev.campaignId) return c;
        return {
          ...c,
          awardedCredits: c.awardedCredits + rev.creditsAtStake,
          reservedCredits: Math.max(0, c.reservedCredits - rev.creditsAtStake),
          updatedAt: ts,
          activity: [
            {
              id: generateId('act'),
              timestamp: ts,
              actor: 'Sathvik G',
              action: `Approved signup for ${rev.userName} (${rev.campaignCode}, +${formatCredits(rev.creditsAtStake)} credits)`,
            },
            ...c.activity,
          ],
        };
      }),
    }));
    pushToast(`Approved review · awarded ${formatCredits(rev.creditsAtStake)} credits`);
  };

  const handleRejectReview = (reviewId: string, note: string) => {
    const rev = data.reviews.find((r) => r.id === reviewId);
    if (!rev || rev.status !== 'pending') return;
    const ts = nowIso();
    setData((prev) => ({
      ...prev,
      reviews: prev.reviews.map((r) =>
        r.id === reviewId
          ? {
              ...r,
              status: 'rejected',
              resolutionNote: note,
              resolvedAt: ts,
            }
          : r
      ),
      campaigns: prev.campaigns.map((c) => {
        if (c.id !== rev.campaignId) return c;
        return {
          ...c,
          reservedCredits: Math.max(0, c.reservedCredits - rev.creditsAtStake),
          updatedAt: ts,
          activity: [
            {
              id: generateId('act'),
              timestamp: ts,
              actor: 'Sathvik G',
              action: `Rejected signup for ${rev.userName} · released ${formatCredits(rev.creditsAtStake)} reserved credits`,
            },
            ...c.activity,
          ],
        };
      }),
    }));
    pushToast(`Rejected review · released ${formatCredits(rev.creditsAtStake)} reserved credits`, 'info');
  };

  const handleResendEmail = (emailId: string) => {
    const ts = nowIso();
    setData((prev) => ({
      ...prev,
      emails: prev.emails.map((em) =>
        em.id === emailId
          ? {
              ...em,
              status: 'Delivered',
              sentAt: ts,
              attempts: em.attempts + 1,
            }
          : em
      ),
    }));
    pushToast('Notification resent and delivered');
  };

  const handleResetDemoData = () => {
    const fresh = cloneSeedState();
    setData(fresh);
    setFilters(DEFAULT_FILTERS);
    setSelectedCampaignId(null);
    setResetConfirmOpen(false);
    pushToast('Demo campaigns restored', 'info');
  };

  return (
    <div className="app-shell">
      <Sidebar
        expanded={sidebarExpanded}
        activeSection={activeNav}
        onToggleExpand={() => setSidebarExpanded((prev) => !prev)}
        onSelectSection={handleSelectNav}
      />

      <div className="main-column">
        <Topbar
          theme={theme}
          role={role}
          onChangeTheme={setTheme}
          onChangeRole={(next) => {
            setRole(next);
            if (next === 'Viewer') setDrawerEditMode(false);
            pushToast(`Switched preview role to ${next}`, 'info');
          }}
          onResetDemoData={() => setResetConfirmOpen(true)}
        />

        <div className="workspace-split">
          <main className="content-area">
            {!isAdmin && (
              <div className="readonly-banner">
                <span>
                  Viewing in <strong>Viewer (read-only)</strong> mode. Switch to Admin from the
                  profile menu to create or edit campaigns.
                </span>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setRole('Admin')}
                >
                  Switch to Admin
                </button>
              </div>
            )}

            {/* Page header */}
            <header className="page-header">
              <div>
                <div className="page-eyebrow">Growth</div>
                <h1 className="page-title">Campaigns</h1>
                <p className="page-subtitle">
                  Create campaign codes. Configure signup credits. Track results.
                </p>
              </div>

              <div className="page-actions">
                {isAdmin && (
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => setCreateOpen(true)}
                  >
                    <Plus size={16} />
                    <span>Create Campaign</span>
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={handleRefresh}
                  disabled={isRefreshing}
                >
                  <RefreshCw size={15} className={isRefreshing ? 'spin' : ''} />
                  <span>Refresh</span>
                </button>
              </div>
            </header>

            {/* KPI Summary Cards */}
            <KpiCards
              activeCount={kpis.activeCount}
              creditsAwardedInPeriod={kpis.creditsAwardedInPeriod}
              reservedCredits={kpis.reservedCredits}
              needsReviewCount={kpis.needsReviewCount}
              onClickActive={() => {
                setActiveTab('campaigns');
                setFilters((p) => ({ ...p, status: p.status === 'Active' ? 'all' : 'Active' }));
              }}
              onClickAwarded={() => setActiveTab('results')}
              onClickNeedsReview={() => setActiveTab('reviews')}
            />

            {/* Tabs */}
            <nav className="tabs-bar" aria-label="Campaign views">
              <button
                type="button"
                className={`tab-btn ${activeTab === 'campaigns' ? 'active' : ''}`}
                onClick={() => setActiveTab('campaigns')}
              >
                Campaigns
              </button>
              <button
                type="button"
                className={`tab-btn ${activeTab === 'results' ? 'active' : ''}`}
                onClick={() => setActiveTab('results')}
              >
                Results
              </button>
              <button
                type="button"
                className={`tab-btn ${activeTab === 'reviews' ? 'active' : ''}`}
                onClick={() => setActiveTab('reviews')}
              >
                Reviews
                {kpis.needsReviewCount > 0 && (
                  <span className="tab-badge">{kpis.needsReviewCount}</span>
                )}
              </button>
              <button
                type="button"
                className={`tab-btn ${activeTab === 'emails' ? 'active' : ''}`}
                onClick={() => setActiveTab('emails')}
              >
                Email status
              </button>
            </nav>

            {/* Filter Bar (shown on Campaigns and Results) */}
            {(activeTab === 'campaigns' || activeTab === 'results') && (
              <FilterBar
                filters={filters}
                hasActiveFilters={hasActiveFilters}
                onChange={(patch) => setFilters((prev) => ({ ...prev, ...patch }))}
                onApply={() => pushToast('Filters applied', 'info')}
                onClear={() => {
                  setFilters(DEFAULT_FILTERS);
                  pushToast('Filters cleared', 'info');
                }}
              />
            )}

            {/* Active Tab Body */}
            {activeTab === 'campaigns' && (
              <CampaignsTable
                campaigns={filteredCampaigns}
                allCodes={allCodes}
                reportingTimezone={filters.timezone}
                selectedId={selectedCampaignId}
                isAdmin={isAdmin}
                hasActiveFilters={hasActiveFilters}
                onSelectRow={handleSelectRow}
                onInlineUpdateName={handleInlineUpdateName}
                onInlineUpdateCode={handleInlineUpdateCode}
                onInlineUpdateReward={handleInlineUpdateReward}
                onChangeStatus={handleChangeStatus}
                onShare={setShareCampaign}
                onCopiedCode={(code) => pushToast(`Copied code ${code}`)}
                onDuplicate={handleDuplicate}
                onSimulateSignup={handleSimulateSignup}
                onRequestDelete={setDeleteTarget}
                onClearFilters={() => setFilters(DEFAULT_FILTERS)}
                onOpenCreate={() => setCreateOpen(true)}
              />
            )}

            {activeTab === 'results' && (
              <ResultsTab
                campaigns={filteredCampaigns}
                awardEvents={data.awardEvents}
                filters={filters}
                onSelectCampaign={(id) => handleSelectRow(id, false)}
                onExportSuccess={() => pushToast('Exported results CSV')}
              />
            )}

            {activeTab === 'reviews' && (
              <ReviewsTab
                reviews={data.reviews}
                isAdmin={isAdmin}
                onApprove={handleApproveReview}
                onReject={handleRejectReview}
              />
            )}

            {activeTab === 'emails' && (
              <EmailStatusTab
                emails={data.emails}
                reportingTimezone={filters.timezone}
                isAdmin={isAdmin}
                onResend={handleResendEmail}
              />
            )}
          </main>

          {/* Right Docked Campaign Details Drawer */}
          {selectedCampaign && (
            <CampaignDetailsDrawer
              campaign={selectedCampaign}
              allCodes={allCodes}
              reportingTimezone={filters.timezone}
              initialEditMode={drawerEditMode}
              isAdmin={isAdmin}
              onClose={() => setSelectedCampaignId(null)}
              onCopiedCode={(code) => pushToast(`Copied code ${code}`)}
              onSave={handleSaveCampaignDetails}
              onChangeStatus={handleChangeStatus}
              onShare={setShareCampaign}
            />
          )}
        </div>
      </div>

      {/* Modals */}
      {createOpen && (
        <CreateCampaignModal
          existingCodes={allCodes.map((entry) => entry.code)}
          defaultTimezone={filters.timezone}
          onClose={() => setCreateOpen(false)}
          onCreate={handleCreateCampaign}
        />
      )}

      {shareCampaign && (
        <ShareModal
          campaign={shareCampaign}
          onClose={() => setShareCampaign(null)}
          onCopied={(label) => pushToast(label)}
        />
      )}

      {deleteTarget && (
        <ConfirmModal
          title="Delete Campaign"
          description={`Are you sure you want to permanently delete "${deleteTarget.name}"? Its reward rules, results history, and associated review records will be removed.`}
          confirmLabel="Delete Campaign"
          onCancel={() => setDeleteTarget(null)}
          onConfirm={handleDeleteConfirm}
        />
      )}

      {resetConfirmOpen && (
        <ConfirmModal
          title="Reset Demo Data"
          description="This will restore the default sample campaigns, reviews, awards, and email delivery logs. Any local edits will be replaced."
          confirmLabel="Reset Data"
          onCancel={() => setResetConfirmOpen(false)}
          onConfirm={handleResetDemoData}
        />
      )}

      <ToastHost
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </div>
  );
}
