import { useMemo } from 'react';
import { Download } from 'lucide-react';
import type { AwardEvent, Campaign, FilterState } from '../types/campaign';
import {
  formatCredits,
  formatShortDate,
  getPeriodBounds,
} from '../utils/format';

interface ResultsTabProps {
  campaigns: Campaign[];
  awardEvents: AwardEvent[];
  filters: FilterState;
  onSelectCampaign: (id: string) => void;
  onExportSuccess: () => void;
}

export function ResultsTab({
  campaigns,
  awardEvents,
  filters,
  onSelectCampaign,
  onExportSuccess,
}: ResultsTabProps) {
  const bounds = useMemo(
    () => getPeriodBounds(filters.period, filters.customStart, filters.customEnd),
    [filters.period, filters.customStart, filters.customEnd]
  );

  const periodEvents = useMemo(() => {
    return awardEvents.filter((ev) => {
      const ts = new Date(ev.date).getTime();
      if (bounds.start && ts < bounds.start.getTime()) return false;
      if (bounds.end && ts > bounds.end.getTime()) return false;
      if (filters.status !== 'all') {
        const camp = campaigns.find((c) => c.id === ev.campaignId);
        if (!camp || camp.status !== filters.status) return false;
      }
      return true;
    });
  }, [awardEvents, bounds, campaigns, filters.status]);

  const timelineBars = useMemo(() => {
    const bucket = new Map<string, { label: string; sortKey: string; amount: number; signups: number }>();
    for (const ev of periodEvents) {
      const dayKey = ev.date.slice(0, 10);
      const label = formatShortDate(ev.date, filters.timezone);
      const existing = bucket.get(dayKey);
      if (existing) {
        existing.amount += ev.amount;
        existing.signups += ev.signups;
      } else {
        bucket.set(dayKey, { label, sortKey: dayKey, amount: ev.amount, signups: ev.signups });
      }
    }
    return [...bucket.values()].sort((a, b) => a.sortKey.localeCompare(b.sortKey)).slice(-12);
  }, [periodEvents, filters.timezone]);

  const maxBar = Math.max(1, ...timelineBars.map((b) => b.amount));

  const campaignBreakdown = useMemo(() => {
    const totals = new Map<string, { credits: number; signups: number }>();
    for (const ev of periodEvents) {
      const prev = totals.get(ev.campaignId) ?? { credits: 0, signups: 0 };
      totals.set(ev.campaignId, {
        credits: prev.credits + ev.amount,
        signups: prev.signups + ev.signups,
      });
    }
    return campaigns
      .map((c) => {
        const stat = totals.get(c.id) ?? { credits: 0, signups: 0 };
        const utilization = c.totalBudget > 0 ? (c.awardedCredits / c.totalBudget) * 100 : 0;
        return {
          campaign: c,
          periodCredits: stat.credits,
          periodSignups: stat.signups,
          utilization,
        };
      })
      .sort((a, b) => b.periodCredits - a.periodCredits);
  }, [campaigns, periodEvents]);

  const totalPeriodCredits = periodEvents.reduce((sum, e) => sum + e.amount, 0);
  const totalPeriodSignups = periodEvents.reduce((sum, e) => sum + e.signups, 0);

  const exportCsv = () => {
    const header = [
      'Campaign',
      'Campaign Code',
      'Credits Per Signup',
      'Status',
      `Awarded (${bounds.label})`,
      `Signups (${bounds.label})`,
      'All-Time Awarded',
      'Reserved',
      'Total Budget',
      'Utilization %',
    ];
    const rows = campaignBreakdown.map((item) => [
      `"${item.campaign.name.replace(/"/g, '""')}"`,
      item.campaign.code,
      item.campaign.signupCredits,
      item.campaign.status,
      item.periodCredits,
      item.periodSignups,
      item.campaign.awardedCredits,
      item.campaign.reservedCredits,
      item.campaign.totalBudget,
      item.utilization.toFixed(1),
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `campaign-results-${filters.period}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onExportSuccess();
  };

  return (
    <div>
      <div className="panel-header" style={{ marginBottom: 14 }}>
        <div>
          <span className="panel-sub">
            Showing results for <strong style={{ color: 'var(--text-primary)' }}>{bounds.label}</strong> ({filters.timezone}) ·{' '}
            {formatCredits(totalPeriodCredits)} credits across {formatCredits(totalPeriodSignups)} signups
          </span>
        </div>
        <button type="button" className="btn btn-secondary btn-sm" onClick={exportCsv}>
          <Download size={14} />
          <span>Export CSV</span>
        </button>
      </div>

      <div className="results-grid">
        <div className="panel-card">
          <div className="panel-header">
            <div>
              <h3 className="panel-title">Credits Awarded Over Time</h3>
              <span className="panel-sub">Grouped by award date in selected period</span>
            </div>
          </div>

          {timelineBars.length === 0 ? (
            <div className="empty-state" style={{ padding: '44px 16px' }}>
              <p className="empty-sub">No credit awards recorded for this date range.</p>
            </div>
          ) : (
            <>
              <div className="bar-chart" role="img" aria-label="Credits awarded bar chart">
                {timelineBars.map((bar) => {
                  const pct = Math.max(4, (bar.amount / maxBar) * 100);
                  return (
                    <div
                      className="bar-col"
                      key={bar.sortKey}
                      title={`${bar.label}: ${formatCredits(bar.amount)} credits (${bar.signups} signups)`}
                    >
                      <span className="bar-value-label">
                        {bar.amount >= 1000 ? `${(bar.amount / 1000).toFixed(1)}k` : bar.amount}
                      </span>
                      <div className="bar-rect" style={{ height: `${pct}%` }} />
                    </div>
                  );
                })}
              </div>
              <div className="bar-x-labels">
                {timelineBars.map((bar) => (
                  <span className="bar-x-label" key={bar.sortKey}>
                    {bar.label}
                  </span>
                ))}
              </div>
            </>
          )}
        </div>

        <div className="panel-card">
          <div className="panel-header">
            <div>
              <h3 className="panel-title">Share by Campaign</h3>
              <span className="panel-sub">Distribution within {bounds.label.toLowerCase()}</span>
            </div>
          </div>

          <div className="share-breakdown">
            {campaignBreakdown.slice(0, 5).map(({ campaign, periodCredits }) => {
              const share =
                totalPeriodCredits > 0 ? (periodCredits / totalPeriodCredits) * 100 : 0;
              return (
                <div key={campaign.id}>
                  <div className="breakdown-item-head">
                    <span style={{ fontWeight: 500 }}>{campaign.name}</span>
                    <span style={{ color: 'var(--text-secondary)', fontVariantNumeric: 'tabular-nums' }}>
                      {formatCredits(periodCredits)} ({share.toFixed(0)}%)
                    </span>
                  </div>
                  <div className="progress-track" style={{ marginBottom: 0 }}>
                    <div
                      className={`progress-fill ${campaign.status.toLowerCase()}`}
                      style={{ width: `${share}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="table-scroll">
          <table className="campaigns-table" aria-label="Campaign performance results">
            <thead>
              <tr>
                <th>Campaign</th>
                <th>Period Credits</th>
                <th>Period Signups</th>
                <th>Lifetime Budget Used</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {campaignBreakdown.map(({ campaign, periodCredits, periodSignups, utilization }) => (
                <tr key={campaign.id} onClick={() => onSelectCampaign(campaign.id)}>
                  <td>
                    <div className="cell-title">{campaign.name}</div>
                    <div className="cell-sub" style={{ fontFamily: 'ui-monospace, monospace' }}>
                      {campaign.code}
                    </div>
                  </td>
                  <td style={{ fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
                    {formatCredits(periodCredits)} credits
                  </td>
                  <td style={{ fontVariantNumeric: 'tabular-nums' }}>
                    {formatCredits(periodSignups)}
                  </td>
                  <td className="budget-cell">
                    <div className="budget-top">{utilization.toFixed(1)}% utilized</div>
                    <div className="progress-track" style={{ marginBottom: 0 }}>
                      <div
                        className={`progress-fill ${campaign.status.toLowerCase()}`}
                        style={{ width: `${Math.min(100, utilization)}%` }}
                      />
                    </div>
                  </td>
                  <td>
                    <span className={`status-pill ${campaign.status.toLowerCase()}`}>
                      {campaign.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
