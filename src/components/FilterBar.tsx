import { Search, Plus, X } from 'lucide-react';
import type { CampaignStatus, FilterState, ResultsPeriod } from '../types/campaign';
import { PERIOD_OPTIONS, TIMEZONES } from '../utils/format';

interface FilterBarProps {
  filters: FilterState;
  hasActiveFilters: boolean;
  onChange: (patch: Partial<FilterState>) => void;
  onApply: () => void;
  onClear: () => void;
}

export function FilterBar({
  filters,
  hasActiveFilters,
  onChange,
  onApply,
  onClear,
}: FilterBarProps) {
  return (
    <div>
      <form
        className="filter-row"
        onSubmit={(e) => {
          e.preventDefault();
          onApply();
        }}
      >
        <div className="filter-field grow">
          <label className="filter-label" htmlFor="filter-search">
            Find a campaign
          </label>
          <div className="input-with-icon">
            <Search size={15} className="leading-icon" />
            <input
              id="filter-search"
              type="text"
              className="input"
              placeholder="Search campaigns..."
              value={filters.search}
              onChange={(e) => onChange({ search: e.target.value })}
            />
          </div>
        </div>

        <div className="filter-field select">
          <label className="filter-label" htmlFor="filter-status">
            Status
          </label>
          <select
            id="filter-status"
            className="select"
            value={filters.status}
            onChange={(e) =>
              onChange({ status: e.target.value as CampaignStatus | 'all' })
            }
          >
            <option value="all">All statuses</option>
            <option value="Active">Active</option>
            <option value="Draft">Draft</option>
            <option value="Paused">Paused</option>
            <option value="Completed">Completed</option>
          </select>
        </div>

        <div className="filter-field select">
          <label className="filter-label" htmlFor="filter-period">
            Results period
          </label>
          <select
            id="filter-period"
            className="select"
            value={filters.period}
            onChange={(e) => onChange({ period: e.target.value as ResultsPeriod })}
          >
            {PERIOD_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-field select">
          <label className="filter-label" htmlFor="filter-timezone">
            Reporting time zone
          </label>
          <select
            id="filter-timezone"
            className="select"
            value={filters.timezone}
            onChange={(e) => onChange({ timezone: e.target.value })}
          >
            {TIMEZONES.map((tz) => (
              <option key={tz} value={tz}>
                {tz}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-actions">
          <button type="submit" className="btn btn-primary" style={{ height: 40 }}>
            Apply
          </button>
          <button
            type="button"
            className={`clear-filters-btn ${hasActiveFilters ? 'has-filters' : ''}`}
            onClick={onClear}
            disabled={!hasActiveFilters}
            title="Reset all filters to defaults"
          >
            {hasActiveFilters ? <X size={14} /> : <Plus size={14} />}
            <span>Clear Filters</span>
          </button>
        </div>
      </form>

      {filters.period === 'custom' && (
        <div className="custom-range-bar">
          <span style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--text-secondary)' }}>
            Custom dates:
          </span>
          <input
            type="date"
            className="input"
            aria-label="Start date"
            value={filters.customStart}
            onChange={(e) => onChange({ customStart: e.target.value })}
          />
          <span style={{ color: 'var(--text-muted)' }}>to</span>
          <input
            type="date"
            className="input"
            aria-label="End date"
            value={filters.customEnd}
            onChange={(e) => onChange({ customEnd: e.target.value })}
          />
        </div>
      )}

      <p className="filter-note">
        Awarded credits and results follow the selected dates. Budgets, reservations and pending
        reviews cover the full campaign.
      </p>
    </div>
  );
}
