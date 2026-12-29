import { useMemo, useState } from 'react';
import { Check, X, Search, ShieldCheck } from 'lucide-react';
import type { ReviewItem, ReviewStatus } from '../types/campaign';
import { formatCredits, formatRelativeTime } from '../utils/format';

interface ReviewsTabProps {
  reviews: ReviewItem[];
  isAdmin: boolean;
  onApprove: (id: string) => void;
  onReject: (id: string, note: string) => void;
}

export function ReviewsTab({ reviews, isAdmin, onApprove, onReject }: ReviewsTabProps) {
  const [statusFilter, setStatusFilter] = useState<'all' | ReviewStatus>('all');
  const [query, setQuery] = useState('');
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const counts = useMemo(() => {
    return {
      all: reviews.length,
      pending: reviews.filter((r) => r.status === 'pending').length,
      approved: reviews.filter((r) => r.status === 'approved').length,
      rejected: reviews.filter((r) => r.status === 'rejected').length,
    };
  }, [reviews]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return reviews.filter((r) => {
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (!q) return true;
      return (
        r.campaignName.toLowerCase().includes(q) ||
        r.campaignCode.toLowerCase().includes(q) ||
        r.userName.toLowerCase().includes(q) ||
        r.userEmail.toLowerCase().includes(q) ||
        r.reason.toLowerCase().includes(q)
      );
    });
  }, [reviews, statusFilter, query]);

  return (
    <div>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          flexWrap: 'wrap',
          marginBottom: 16,
        }}
      >
        <div className="sub-filter-pills">
          {(['all', 'pending', 'approved', 'rejected'] as const).map((st) => (
            <button
              key={st}
              type="button"
              className={`filter-pill-btn ${statusFilter === st ? 'active' : ''}`}
              onClick={() => setStatusFilter(st)}
            >
              {st.charAt(0).toUpperCase() + st.slice(1)} ({counts[st]})
            </button>
          ))}
        </div>

        <div className="input-with-icon" style={{ minWidth: 240 }}>
          <Search size={15} className="leading-icon" />
          <input
            type="text"
            className="input"
            style={{ height: 36 }}
            placeholder="Search reviews..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>

      <div className="card">
        {filtered.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">
              <ShieldCheck size={22} />
            </div>
            <h3 className="empty-title">No review items found</h3>
            <p className="empty-sub">All matching signup checks have been processed.</p>
          </div>
        ) : (
          <div className="table-scroll">
            <table className="campaigns-table" aria-label="Pending signup reviews">
              <thead>
                <tr>
                  <th>User Signup</th>
                  <th>Campaign & Code</th>
                  <th>Flag Reason</th>
                  <th>Reserved Credits</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item) => (
                  <tr key={item.id} style={{ cursor: 'default' }}>
                    <td>
                      <div className="cell-title">{item.userName}</div>
                      <div className="cell-sub">
                        {item.userEmail} · {formatRelativeTime(item.submittedAt)}
                      </div>
                    </td>
                    <td>
                      <div className="cell-title" style={{ fontSize: 13 }}>
                        {item.campaignName}
                      </div>
                      <div className="cell-sub" style={{ fontFamily: 'ui-monospace, monospace' }}>
                        {item.campaignCode}
                      </div>
                    </td>
                    <td style={{ maxWidth: 280 }}>
                      <div style={{ marginBottom: 4 }}>
                        <span className={`risk-badge ${item.riskLevel}`}>
                          {item.riskLevel.toUpperCase()} RISK
                        </span>
                      </div>
                      <div className="cell-sub">{item.reason}</div>
                      {item.resolutionNote && (
                        <div className="cell-sub" style={{ color: 'var(--text-secondary)', marginTop: 3 }}>
                          Note: {item.resolutionNote}
                        </div>
                      )}
                    </td>
                    <td style={{ fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
                      {formatCredits(item.creditsAtStake)} credits
                    </td>
                    <td>
                      <span
                        className={`status-pill ${
                          item.status === 'approved'
                            ? 'active'
                            : item.status === 'rejected'
                              ? 'paused'
                              : 'draft'
                        }`}
                      >
                        {item.status.charAt(0).toUpperCase() + item.status.slice(1)}
                      </span>
                    </td>
                    <td>
                      {item.status === 'pending' && isAdmin ? (
                        rejectingId === item.id ? (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, minWidth: 190 }}>
                            <input
                              type="text"
                              className="input"
                              style={{ height: 30, fontSize: 12 }}
                              placeholder="Reason (optional)"
                              value={rejectReason}
                              autoFocus
                              onChange={(e) => setRejectReason(e.target.value)}
                            />
                            <div style={{ display: 'flex', gap: 6 }}>
                              <button
                                type="button"
                                className="btn btn-danger-outline btn-sm"
                                style={{ height: 28 }}
                                onClick={() => {
                                  onReject(item.id, rejectReason.trim() || 'Flagged by admin review');
                                  setRejectingId(null);
                                  setRejectReason('');
                                }}
                              >
                                Confirm Reject
                              </button>
                              <button
                                type="button"
                                className="btn btn-ghost btn-sm"
                                style={{ height: 28 }}
                                onClick={() => {
                                  setRejectingId(null);
                                  setRejectReason('');
                                }}
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="actions-cell">
                            <button
                              type="button"
                              className="btn btn-success-outline btn-sm"
                              style={{ height: 30 }}
                              onClick={() => onApprove(item.id)}
                            >
                              <Check size={13} />
                              <span>Approve</span>
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger-outline btn-sm"
                              style={{ height: 30 }}
                              onClick={() => setRejectingId(item.id)}
                            >
                              <X size={13} />
                              <span>Reject</span>
                            </button>
                          </div>
                        )
                      ) : (
                        <span className="cell-sub">
                          {item.status === 'pending' ? 'Read-only' : 'Resolved'}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
