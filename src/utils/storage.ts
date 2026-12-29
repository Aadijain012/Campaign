import type {
  AwardEvent,
  Campaign,
  EmailLogItem,
  ReviewItem,
  ThemeMode,
} from '../types/campaign';
import {
  SEED_AWARD_EVENTS,
  SEED_CAMPAIGNS,
  SEED_EMAILS,
  SEED_REVIEWS,
} from '../data/seedData';

const STORAGE_KEY = 'campaigns_admin_panel_v2';
const THEME_KEY = 'campaigns_admin_theme_v1';

export interface PersistedState {
  campaigns: Campaign[];
  awardEvents: AwardEvent[];
  reviews: ReviewItem[];
  emails: EmailLogItem[];
}

export function getInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      const validCampaigns =
        Array.isArray(parsed.campaigns) &&
        parsed.campaigns.every((c) => typeof c.signupCredits === 'number');
      if (
        validCampaigns &&
        Array.isArray(parsed.awardEvents) &&
        Array.isArray(parsed.reviews) &&
        Array.isArray(parsed.emails)
      ) {
        return {
          campaigns: parsed.campaigns!,
          awardEvents: parsed.awardEvents,
          reviews: parsed.reviews,
          emails: parsed.emails,
        };
      }
    }
  } catch {
    // Fall back to seed state if storage is unreadable
  }
  return cloneSeedState();
}

export function cloneSeedState(): PersistedState {
  return {
    campaigns: structuredClone(SEED_CAMPAIGNS),
    awardEvents: structuredClone(SEED_AWARD_EVENTS),
    reviews: structuredClone(SEED_REVIEWS),
    emails: structuredClone(SEED_EMAILS),
  };
}

export function saveState(state: PersistedState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors gracefully
  }
}

export function loadThemeMode(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'light' || saved === 'dark' || saved === 'system') {
      return saved;
    }
  } catch {
    // Ignore
  }
  return 'dark';
}

export function saveThemeMode(mode: ThemeMode): void {
  try {
    localStorage.setItem(THEME_KEY, mode);
  } catch {
    // Ignore
  }
}
