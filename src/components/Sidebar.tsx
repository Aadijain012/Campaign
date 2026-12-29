import {
  Database,
  Users,
  Headphones,
  Mic,
  Heart,
  AlertCircle,
  FileText,
  Bell,
  Monitor,
  Gift,
  Megaphone,
  ChevronRight,
  ChevronLeft,
} from 'lucide-react';
import type { NavSection } from '../types/campaign';

interface SidebarProps {
  expanded: boolean;
  activeSection: NavSection;
  onToggleExpand: () => void;
  onSelectSection: (section: NavSection) => void;
}

const NAV_ITEMS: Array<{ id: NavSection; label: string; icon: typeof Database }> = [
  { id: 'overview', label: 'Overview', icon: Database },
  { id: 'users', label: 'Community', icon: Users },
  { id: 'support', label: 'Support', icon: Headphones },
  { id: 'calls', label: 'Voice Desk', icon: Mic },
  { id: 'engagement', label: 'Engagement', icon: Heart },
  { id: 'alerts', label: 'Incidents', icon: AlertCircle },
  { id: 'docs', label: 'Content', icon: FileText },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'system', label: 'System', icon: Monitor },
  { id: 'rewards', label: 'Rewards', icon: Gift },
  { id: 'campaigns', label: 'Campaigns', icon: Megaphone },
];

export function Sidebar({
  expanded,
  activeSection,
  onToggleExpand,
  onSelectSection,
}: SidebarProps) {
  return (
    <aside className={`sidebar ${expanded ? 'expanded' : ''}`} aria-label="Main navigation">
      <div className="sidebar-brand">
        <div className="brand-mark" aria-hidden="true">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
            <rect x="4" y="3" width="9" height="8" rx="1.5" fill="#0b1423" />
            <rect x="13" y="5" width="5" height="6" rx="1" fill="#2563eb" />
            <rect x="4" y="13" width="11" height="8" rx="1.5" fill="#0b1423" />
            <rect x="15" y="14" width="5" height="6" rx="1" fill="#2563eb" />
            <rect x="7" y="5.5" width="3" height="3" fill="#ffffff" />
            <rect x="7" y="15.5" width="4" height="3" fill="#ffffff" />
          </svg>
        </div>
        {expanded && <span className="brand-title">GrowthOS</span>}
      </div>

      <nav className="sidebar-nav">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const active = activeSection === id;
          return (
            <button
              key={id}
              type="button"
              className={`sidebar-item ${active ? 'active' : ''}`}
              title={label}
              aria-current={active ? 'page' : undefined}
              onClick={() => onSelectSection(id)}
            >
              <Icon size={18} strokeWidth={1.8} />
              {expanded && <span>{label}</span>}
            </button>
          );
        })}
      </nav>

      <div className="sidebar-footer">
        <button
          type="button"
          className="sidebar-toggle"
          onClick={onToggleExpand}
          aria-label={expanded ? 'Collapse sidebar' : 'Expand sidebar'}
          title={expanded ? 'Collapse sidebar' : 'Expand sidebar'}
        >
          {expanded ? <ChevronLeft size={18} /> : <ChevronRight size={18} />}
        </button>
      </div>
    </aside>
  );
}
