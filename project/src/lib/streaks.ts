import type { StreakData, ImpactScore, TierBenefit } from './notifications';
import type { AppConfig } from './types';

const STREAK_KEY = 'aether_streak';

export const TIER_BENEFITS: TierBenefit[] = [
  { tier: 'Bronze', convenienceFee: 2.50, perks: ['Standard execution speed', 'Basic agent access'] },
  { tier: 'Silver', convenienceFee: 2.00, perks: ['Priority execution queue', '2 active agents', '5% cashback on reclaims'] },
  { tier: 'Gold', convenienceFee: 1.50, perks: ['Instant execution', 'Unlimited agents', '10% cashback on reclaims', 'Early access to luxury drops'] },
  { tier: 'Platinum', convenienceFee: 0.50, perks: ['Zero-latency execution', 'Exclusive luxury drops', '20% cashback on reclaims', 'Concierge AI agent', 'Split-pay with 5 contacts'] },
];

export const TIERS = [
  { name: 'Bronze', minExecutions: 0, icon: '🥉', color: 'text-amber-700', bgColor: 'from-amber-700/20 to-amber-900/5', borderColor: 'border-amber-700/30' },
  { name: 'Silver', minExecutions: 5, icon: '🥈', color: 'text-slate-300', bgColor: 'from-slate-300/20 to-slate-500/5', borderColor: 'border-slate-300/30' },
  { name: 'Gold', minExecutions: 15, icon: '🥇', color: 'text-amber-400', bgColor: 'from-amber-400/20 to-amber-600/5', borderColor: 'border-amber-400/30' },
  { name: 'Platinum', minExecutions: 30, icon: '💎', color: 'text-cyan-200', bgColor: 'from-cyan-200/20 to-cyan-400/5', borderColor: 'border-cyan-200/30' },
];

export function getTier(executions: number) {
  let tier = TIERS[0];
  for (const t of TIERS) {
    if (executions >= t.minExecutions) tier = t;
  }
  return tier;
}

export function getNextTier(executions: number) {
  for (const t of TIERS) {
    if (executions < t.minExecutions) return t;
  }
  return null;
}

export function getTierBenefit(tierName: string): TierBenefit {
  return TIER_BENEFITS.find((t) => t.tier === tierName) ?? TIER_BENEFITS[0];
}

export function getConvenienceFee(tierName: string): number {
  return getTierBenefit(tierName).convenienceFee;
}

export function getImpactScore(config: AppConfig): ImpactScore {
  const base = config.total_executions * 10;
  const savingsBonus = Math.floor(Number(config.money_saved) * 2);
  const hoursBonus = Math.floor(Number(config.hours_saved) * 5);
  const score = base + savingsBonus + hoursBonus;

  let level = 'Novice';
  let multiplier = 1.0;
  if (score >= 500) { level = 'Expert'; multiplier = 1.5; }
  if (score >= 1000) { level = 'Master'; multiplier = 2.0; }
  if (score >= 2000) { level = 'Visionary'; multiplier = 3.0; }
  if (score >= 5000) { level = 'Transcendent'; multiplier = 5.0; }

  return { score, level, multiplier };
}

export function loadStreak(userId: string): StreakData {
  try {
    const raw = localStorage.getItem(`${STREAK_KEY}_${userId}`);
    if (!raw) return { currentStreak: 0, longestStreak: 0, lastExecutionDate: null, totalDays: 0 };
    return JSON.parse(raw) as StreakData;
  } catch {
    return { currentStreak: 0, longestStreak: 0, lastExecutionDate: null, totalDays: 0 };
  }
}

export function recordStreakExecution(userId: string): StreakData {
  const streak = loadStreak(userId);
  const today = new Date().toISOString().split('T')[0];

  if (streak.lastExecutionDate === today) {
    return streak;
  }

  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = yesterday.toISOString().split('T')[0];

  let newCurrent: number;
  if (streak.lastExecutionDate === yesterdayStr) {
    newCurrent = streak.currentStreak + 1;
  } else {
    newCurrent = 1;
  }

  const updated: StreakData = {
    currentStreak: newCurrent,
    longestStreak: Math.max(newCurrent, streak.longestStreak),
    lastExecutionDate: today,
    totalDays: streak.totalDays + 1,
  };

  try {
    localStorage.setItem(`${STREAK_KEY}_${userId}`, JSON.stringify(updated));
  } catch {
    // ignore
  }

  return updated;
}

export function getStreakMultiplier(streak: number): number {
  if (streak >= 30) return 2.0;
  if (streak >= 14) return 1.5;
  if (streak >= 7) return 1.25;
  if (streak >= 3) return 1.1;
  return 1.0;
}
