import { useEffect, useRef, useState } from 'react';
import { Sun, Moon, Monitor, ChevronDown, Shield, Eye, RotateCcw } from 'lucide-react';
import type { ThemeMode, UserRole } from '../types/campaign';

interface TopbarProps {
  theme: ThemeMode;
  role: UserRole;
  onChangeTheme: (mode: ThemeMode) => void;
  onChangeRole: (role: UserRole) => void;
  onResetDemoData: () => void;
}

export function Topbar({
  theme,
  role,
  onChangeTheme,
  onChangeRole,
  onResetDemoData,
}: TopbarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  return (
    <header className="topbar">
      <div className="topbar-title">Admin Panel</div>

      <div className="topbar-controls">
        <div className="theme-toggle" role="group" aria-label="Color theme">
          <button
            type="button"
            className={`theme-btn ${theme === 'light' ? 'active' : ''}`}
            onClick={() => onChangeTheme('light')}
            aria-pressed={theme === 'light'}
          >
            <Sun size={14} />
            <span>Light</span>
          </button>
          <button
            type="button"
            className={`theme-btn ${theme === 'dark' ? 'active' : ''}`}
            onClick={() => onChangeTheme('dark')}
            aria-pressed={theme === 'dark'}
          >
            <Moon size={14} />
            <span>Dark</span>
          </button>
          <button
            type="button"
            className={`theme-btn ${theme === 'system' ? 'active' : ''}`}
            onClick={() => onChangeTheme('system')}
            aria-pressed={theme === 'system'}
          >
            <Monitor size={14} />
            <span>System</span>
          </button>
        </div>

        <div className="profile-menu-wrap" ref={wrapRef}>
          <button
            type="button"
            className="profile-pill"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-haspopup="menu"
          >
            <span className="profile-avatar">SG</span>
            <span className="profile-meta">
              <span className="profile-name">Sathvik G</span>
              <span className="profile-role">{role}</span>
            </span>
            <ChevronDown size={14} style={{ color: 'var(--text-muted)' }} />
          </button>

          {menuOpen && (
            <div className="popover-menu" role="menu" style={{ minWidth: 220 }}>
              <div
                style={{
                  padding: '6px 10px 8px',
                  fontSize: 11,
                  color: 'var(--text-muted)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.06em',
                  fontWeight: 600,
                }}
              >
                Preview Role
              </div>
              <button
                type="button"
                className="popover-item"
                role="menuitem"
                onClick={() => {
                  onChangeRole('Admin');
                  setMenuOpen(false);
                }}
              >
                <Shield size={15} style={{ color: role === 'Admin' ? 'var(--text-accent)' : undefined }} />
                <span style={{ flex: 1 }}>Admin (full edit)</span>
                {role === 'Admin' && <span style={{ color: 'var(--text-accent)', fontSize: 12 }}>Active</span>}
              </button>
              <button
                type="button"
                className="popover-item"
                role="menuitem"
                onClick={() => {
                  onChangeRole('Viewer');
                  setMenuOpen(false);
                }}
              >
                <Eye size={15} style={{ color: role === 'Viewer' ? 'var(--text-accent)' : undefined }} />
                <span style={{ flex: 1 }}>Viewer (read-only)</span>
                {role === 'Viewer' && <span style={{ color: 'var(--text-accent)', fontSize: 12 }}>Active</span>}
              </button>
              <div className="popover-divider" />
              <button
                type="button"
                className="popover-item danger"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  onResetDemoData();
                }}
              >
                <RotateCcw size={15} />
                <span>Reset demo data</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
