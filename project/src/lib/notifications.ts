export interface AppNotification {
  id: string;
  type: 'execution' | 'deal' | 'streak' | 'tier' | 'system';
  title: string;
  message: string;
  timestamp: number;
  read: boolean;
}

export interface SplitContact {
  id: string;
  name: string;
  email: string;
  share: number;
}

export interface StreakData {
  currentStreak: number;
  longestStreak: number;
  lastExecutionDate: string | null;
  totalDays: number;
}

export interface ImpactScore {
  score: number;
  level: string;
  multiplier: number;
}

export interface TierBenefit {
  tier: string;
  convenienceFee: number;
  perks: string[];
}
