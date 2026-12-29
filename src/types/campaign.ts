export type CampaignStatus = 'Active' | 'Draft' | 'Paused' | 'Completed';

export type AdminTab = 'campaigns' | 'results' | 'reviews' | 'emails';

export type ThemeMode = 'light' | 'dark' | 'system';

export type ResultsPeriod = '7d' | '30d' | '90d' | 'ytd' | 'all' | 'custom';

export type UserRole = 'Admin' | 'Viewer';

export type NavSection =
  | 'overview'
  | 'users'
  | 'support'
  | 'calls'
  | 'engagement'
  | 'alerts'
  | 'docs'
  | 'notifications'
  | 'system'
  | 'rewards'
  | 'campaigns';

export interface AwardEvent {
  id: string;
  campaignId: string;
  date: string; // ISO string
  amount: number;
  referrals: number;
}

export interface ActivityLogEntry {
  id: string;
  timestamp: string; // ISO string
  actor: string;
  action: string;
}

export interface Campaign {
  id: string;
  name: string;
  code: string;
  description: string;
  inviterCredits: number;
  friendCredits: number;
  validityDays: number | null; // null => No expiration
  totalBudget: number;
  awardedCredits: number;
  reservedCredits: number;
  startDate: string; // ISO timestamp
  endDate: string; // ISO timestamp
  timezone: string;
  status: CampaignStatus;
  createdAt: string;
  updatedAt: string;
  activity: ActivityLogEntry[];
}

export type ReviewStatus = 'pending' | 'approved' | 'rejected';

export interface ReviewItem {
  id: string;
  campaignId: string;
  campaignName: string;
  inviterName: string;
  inviterEmail: string;
  friendName: string;
  friendEmail: string;
  creditsAtStake: number;
  reason: string;
  riskLevel: 'high' | 'medium' | 'low';
  submittedAt: string;
  status: ReviewStatus;
  resolutionNote?: string;
  resolvedAt?: string;
}

export type EmailDeliveryStatus = 'Delivered' | 'Opened' | 'Pending' | 'Bounced';

export interface EmailLogItem {
  id: string;
  campaignId: string;
  campaignName: string;
  recipient: string;
  type: 'Invite Sent' | 'Reward Awarded' | 'Expiry Reminder' | 'Welcome Credit';
  subject: string;
  status: EmailDeliveryStatus;
  sentAt: string;
  attempts: number;
}

export interface FilterState {
  search: string;
  status: CampaignStatus | 'all';
  period: ResultsPeriod;
  timezone: string;
  customStart: string; // YYYY-MM-DD
  customEnd: string; // YYYY-MM-DD
}

export interface ToastMessage {
  id: string;
  message: string;
  tone: 'success' | 'info' | 'warning' | 'error';
}
