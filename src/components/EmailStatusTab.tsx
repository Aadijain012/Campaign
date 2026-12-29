import { useMemo, useState } from 'react';
import { RefreshCw, Search, Mail } from 'lucide-react';
import type { EmailDeliveryStatus, EmailLogItem } from '../types/campaign';
import { formatDateTimeInZone } from '../utils/format';

interface EmailStatusTabProps {
  emails: EmailLogItem[];
  reportingTimezone: string;
  isAdmin: boolean;
  onResend: (id: string) => void;
}

export function EmailStatusTab({
  emails,
  reportingTimezone,
  isAdmin,
  onResend,
}: EmailStatusTabProps) {
  const [statusFilter, setStatusFilter] = useState<'all' | EmailDeliveryStatus>('all');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return emails.filter((em) => {
      if (statusFilter !== 'all' && em.status !== statusFilter) return false;
      if (!q) return true;
      return (
        em.recipient.toLowerCase().includes(q) ||
        em.campaignName.toLowerCase().includes(q) ||
        em.subject.toLowerCase().includes(q)
      );
    });
  }, [emails, statusFilter, query]);

  const statusBadgeClass = (st: EmailDeliveryStatus) => {
    if (st === 'Opened') return 'active';
    if (st === 'Delivered') return 'completed';
    if (st === 'Pending') return 'draft';
    return 'paused';
  };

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
          {(['all', 'Opened', 'Delivered', 'Pending', 'Bounced'] as const).map((st) => {
            const count =
              st === 'all' ? emails.length : emails.filter((e) => e.status === st).length;
            return (
              <button
                key={st}
                type="button"
                className={`filter-pill-btn ${statusFilter === st ? 'active' : ''}`}
                onClick={() => setStatusFilter(st)}
              >
                {st === 'all' ? 'All' : st} ({count})
              </button>
            );
          })}
        </div>

        <div className="input-with-icon" style={{ minWidth: 240 }}>
          <Search size={15} className="leading-icon" />
          <input
            type="text"
            className="input"
            style={{ height: 36 }}
            placeholder="Search recipient or subject..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>

      <div className="card">
        {filtered.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">
              <Mail size={22} />
            </div>
            <h3 className="empty-title">No email logs match</h3>
            <p className="empty-sub">Try clearing the filter to see all campaign notifications.</p>
          </div>
        ) : (
          <div className="table-scroll">
            <table className="campaigns-table" aria-label="Campaign email delivery status">
              <thead>
                <tr>
                  <th>Recipient & Subject</th>
                  <th>Campaign</th>
                  <th>Type</th>
                  <th>Sent At</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((em) => (
                  <tr key={em.id} style={{ cursor: 'default' }}>
                    <td>
                      <div className="cell-title" style={{ fontSize: 13 }}>
                        {em.recipient}
                      </div>
                      <div className="cell-sub">{em.subject}</div>
                    </td>
                    <td>{em.campaignName}</td>
                    <td>
                      <span className="cell-sub" style={{ color: 'var(--text-secondary)' }}>
                        {em.type}
                      </span>
                    </td>
                    <td className="cell-sub">
                      {formatDateTimeInZone(em.sentAt, reportingTimezone)}
                      {em.attempts > 1 && <div>Attempt #{em.attempts}</div>}
                    </td>
                    <td>
                      <span className={`status-pill ${statusBadgeClass(em.status)}`}>
                        {em.status}
                      </span>
                    </td>
                    <td>
                      {(em.status === 'Bounced' || em.status === 'Pending') && isAdmin ? (
                        <button
                          type="button"
                          className="action-btn"
                          onClick={() => onResend(em.id)}
                        >
                          <RefreshCw size={13} />
                          <span>Resend</span>
                        </button>
                      ) : (
                        <span className="cell-sub">—</span>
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
