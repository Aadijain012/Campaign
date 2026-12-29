import { formatCredits } from '../utils/format';

interface KpiCardsProps {
  activeCount: number;
  creditsAwardedInPeriod: number;
  reservedCredits: number;
  needsReviewCount: number;
  onClickActive: () => void;
  onClickAwarded: () => void;
  onClickNeedsReview: () => void;
}

export function KpiCards({
  activeCount,
  creditsAwardedInPeriod,
  reservedCredits,
  needsReviewCount,
  onClickActive,
  onClickAwarded,
  onClickNeedsReview,
}: KpiCardsProps) {
  return (
    <section className="kpi-grid" aria-label="Campaign summary metrics">
      <div
        className="kpi-card clickable"
        role="button"
        tabIndex={0}
        onClick={onClickActive}
        onKeyDown={(e) => e.key === 'Enter' && onClickActive()}
        title="Filter to active campaigns"
      >
        <div className="kpi-label">Active campaigns</div>
        <div className="kpi-value">{formatCredits(activeCount)}</div>
      </div>

      <div
        className="kpi-card clickable"
        role="button"
        tabIndex={0}
        onClick={onClickAwarded}
        onKeyDown={(e) => e.key === 'Enter' && onClickAwarded()}
        title="View results breakdown"
      >
        <div className="kpi-label">Credits awarded</div>
        <div className="kpi-value">{formatCredits(creditsAwardedInPeriod)}</div>
      </div>

      <div className="kpi-card">
        <div className="kpi-label">Reserved credits</div>
        <div className="kpi-value">{formatCredits(reservedCredits)}</div>
      </div>

      <div
        className="kpi-card clickable"
        role="button"
        tabIndex={0}
        onClick={onClickNeedsReview}
        onKeyDown={(e) => e.key === 'Enter' && onClickNeedsReview()}
        title="Open pending review queue"
      >
        <div className="kpi-label">Needs review</div>
        <div className="kpi-value">{formatCredits(needsReviewCount)}</div>
      </div>
    </section>
  );
}
