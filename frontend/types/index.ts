// TypeScript-типы приложения StartupPulse (зеркалят схемы backend).

export type UserRole = "admin" | "investor" | "startup";

export type StartupStatus = "active" | "pivot" | "paused" | "closed";

export type FreshnessLevel = "fresh" | "stale" | "outdated";

export type StatusUpdateEvent = "launch" | "pivot" | "freeze" | "team_change" | "close";

export interface User {
  id: string;
  email: string;
  role: UserRole;
  created_at: string;
}

export interface TeamMember {
  id: string;
  name: string;
  role: string;
  contacts: string;
  description: string;
}
export interface StartupMetrics {
  unique_impressions: number;
  unique_visits: number;
  updates: number;
  daily: { day: string; impressions: number; visits: number; updates: number }[];
  next_status_at: string | null;
  next_pet_at: string | null;
  last_activity_at: string;
  status_cooldown_days: number;
  pet_cooldown_hours: number;
}
export interface Startup {
  id: string;
  owner_id: string;
  name: string;
  description: string;
  industry: string;
  contacts: string;
  team_members: TeamMember[];
  team_size: number;
  funding_ask: number;
  traction: string;
  last_updated: string;
  status: StartupStatus;
  is_approved: boolean;
  created_at: string;
  freshness_level: FreshnessLevel;
  owner_email?: string | null;
}

export interface StatusLogEntry {
  id: string;
  event_type: StatusUpdateEvent;
  comment: string | null;
  created_at: string;
}

export interface LoginResponse {
  session_id: string;
  user: User;
}
