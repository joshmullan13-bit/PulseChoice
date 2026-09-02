import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { User, Zap, Sliders, Shield, Crown, Code2, Trash2, ChevronDown, ChevronUp, LogOut, CreditCard, Award, Settings as SettingsIcon, Flame, Target } from 'lucide-react';
import type { AppConfig } from '@/lib/types';
import { getInteractionHistory, clearInteractionHistory, type InteractionEvent } from '@/lib/tracking';
import { loadStreak, getImpactScore, getConvenienceFee, TIER_BENEFITS } from '@/lib/streaks';

interface ProfileProps {
  config: AppConfig | null;
  onUpdateConfig: (updates: Partial<AppConfig>) => void;
  userEmail: string;
  onSignOut: () => void;
  onUpgradeClick: () => void;
  onSettingsClick: () => void;
}

interface TierInfo {
  name: string;
  color: string;
  bgColor: string;
  borderColor: string;
  icon: string;
  minExecutions: number;
}

const TIERS: TierInfo[] = [
  { name: 'Bronze', color: 'text-amber-700', bgColor: 'from-amber-700/20 to-amber-900/5', borderColor: 'border-amber-700/30', icon: '🥉', minExecutions: 0 },
  { name: 'Silver', color: 'text-slate-300', bgColor: 'from-slate-300/20 to-slate-500/5', borderColor: 'border-slate-300/30', icon: '🥈', minExecutions: 5 },
  { name: 'Gold', color: 'text-amber-400', bgColor: 'from-amber-400/20 to-amber-600/5', borderColor: 'border-amber-400/30', icon: '🥇', minExecutions: 15 },
  { name: 'Platinum', color: 'text-cyan-200', bgColor: 'from-cyan-200/20 to-cyan-400/5', borderColor: 'border-cyan-200/30', icon: '💎', minExecutions: 30 },
];

function getTier(executions: number): TierInfo {
  let tier = TIERS[0];
  for (const t of TIERS) {
    if (executions >= t.minExecutions) tier = t;
  }
  return tier;
}

function getNextTier(executions: number): TierInfo | null {
  for (const t of TIERS) {
    if (executions < t.minExecutions) return t;
  }
  return null;
}

export default function Profile({ config, onUpdateConfig, userEmail, onSignOut, onUpgradeClick, onSettingsClick }: ProfileProps) {
  const [history, setHistory] = useState<InteractionEvent[]>([]);
  const [jsonExpanded, setJsonExpanded] = useState(false);
  const [streak, setStreak] = useState({ currentStreak: 0, longestStreak: 0, lastExecutionDate: null, totalDays: 0 });

  useEffect(() => {
    setHistory(getInteractionHistory());
    const userId = localStorage.getItem('aether_session');
    if (userId) {
      try {
        const session = JSON.parse(userId) as { id: string };
        setStreak(loadStreak(session.id));
      } catch { /* ignore */ }
    }
  }, []);

  const handleClear = () => {
    clearInteractionHistory();
    setHistory([]);
  };

  if (!config) {
    return (
      <div className="pt-2">
        <p className="text-white/40 text-sm">Loading profile...</p>
      </div>
    );
  }

  const totalExecs = config.total_executions;
  const currentTier = getTier(totalExecs);
  const nextTier = getNextTier(totalExecs);
  const progressToNext = nextTier
    ? Math.min(100, ((totalExecs - currentTier.minExecutions) / (nextTier.minExecutions - currentTier.minExecutions)) * 100)
    : 100;

  return (
    <div className="space-y-5 pt-2">
      <div>
        <h2 className="text-white font-bold text-lg tracking-wide">Neural Profile</h2>
        <p className="text-white/40 text-xs font-mono tracking-[0.15em] mt-0.5">
          USER TELEMETRY & PREFERENCES
        </p>
      </div>

      {/* Profile card */}
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative bg-white/[0.025] backdrop-blur-xl border border-white/10 rounded-2xl p-5 overflow-hidden"
      >
        <div className="absolute -top-16 -right-16 w-40 h-40 bg-gradient-to-br from-cyan-400/8 to-transparent rounded-full blur-3xl" />
        <div className="relative flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-cyan-400/20 to-violet-600/20 border border-cyan-400/30 flex items-center justify-center">
            <User className="w-8 h-8 text-cyan-400" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-white font-bold text-base truncate">{userEmail}</h3>
            <p className="text-white/40 text-xs font-mono mt-0.5">ID: 0x7F3A-2B8C-9D1E</p>
            <div className="flex items-center gap-2 mt-1.5">
              <Shield className="w-3 h-3 text-acid-green" />
              <span className="text-acid-green/70 text-[10px] font-mono tracking-[0.2em]">
                BIOMETRIC VERIFIED
              </span>
            </div>
          </div>
          <button
            onClick={onSettingsClick}
            className="w-9 h-9 rounded-xl bg-white/5 hover:bg-cyan-500/20 flex items-center justify-center transition-all hover:shadow-[0_0_15px_rgba(34,211,238,0.15)] active:scale-90 shrink-0"
            title="Settings"
          >
            <SettingsIcon className="w-4 h-4 text-white/40 hover:text-cyan-400" />
          </button>
          <button
            onClick={onSignOut}
            className="w-9 h-9 rounded-xl bg-white/5 hover:bg-red-500/20 flex items-center justify-center transition-all hover:shadow-[0_0_15px_rgba(239,68,68,0.15)] active:scale-90 shrink-0"
            title="Sign out"
          >
            <LogOut className="w-4 h-4 text-white/40 hover:text-red-400" />
          </button>
        </div>
      </motion.div>

      {/* Tier badge */}
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05 }}
        className={`relative bg-gradient-to-br ${currentTier.bgColor} backdrop-blur-xl border ${currentTier.borderColor} rounded-2xl p-5 overflow-hidden`}
      >
        <div className="absolute -top-12 -right-12 w-32 h-32 bg-white/5 rounded-full blur-3xl" />
        <div className="relative">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2.5">
              <Award className={`w-5 h-5 ${currentTier.color}`} />
              <h3 className="text-white/80 text-sm font-semibold">Execution Rank</h3>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-2xl">{currentTier.icon}</span>
              <span className={`text-lg font-bold ${currentTier.color} tracking-wide`}>
                {currentTier.name}
              </span>
            </div>
          </div>

          {/* Tier progress bar */}
          <div>
            <div className="flex justify-between text-[10px] font-mono mb-1.5">
              <span className="text-white/40">{totalExecs} executions</span>
              {nextTier ? (
                <span className="text-white/40">{nextTier.minExecutions} to {nextTier.name}</span>
              ) : (
                <span className="text-white/40">MAX TIER</span>
              )}
            </div>
            <div className="h-2 bg-black/40 rounded-full overflow-hidden">
              <motion.div
                className={`h-full bg-gradient-to-r ${currentTier.bgColor} rounded-full`}
                style={{ width: `${progressToNext}%` }}
                initial={{ width: 0 }}
                animate={{ width: `${progressToNext}%` }}
                transition={{ type: 'spring', stiffness: 100, damping: 20 }}
              />
            </div>
          </div>

          {/* All tier badges */}
          <div className="flex gap-2 mt-4">
            {TIERS.map((t) => {
              const achieved = totalExecs >= t.minExecutions;
              return (
                <div
                  key={t.name}
                  className={`flex-1 flex flex-col items-center gap-1 py-2.5 rounded-xl border transition-all ${
                    achieved
                      ? `bg-gradient-to-br ${t.bgColor} ${t.borderColor}`
                      : 'bg-black/30 border-white/5 opacity-30'
                  }`}
                >
                  <span className="text-lg">{t.icon}</span>
                  <span className={`text-[9px] font-mono tracking-[0.15em] ${achieved ? t.color : 'text-white/30'}`}>
                    {t.name.toUpperCase()}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </motion.div>

      {/* Streak & Impact Score */
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.07 }}
        className="grid grid-cols-2 gap-3"
      >
        <div className="relative bg-gradient-to-br from-amber-500/8 to-amber-700/4 border border-amber-500/20 rounded-2xl p-4 overflow-hidden">
          <div className="absolute -top-8 -right-8 w-24 h-24 bg-amber-500/8 rounded-full blur-2xl" />
          <div className="relative">
            <div className="flex items-center gap-2 mb-2">
              <Flame className="w-4 h-4 text-amber-400" />
              <span className="text-white/40 text-[10px] font-mono tracking-[0.15em]">STREAK</span>
            </div>
            <p className="text-amber-400 font-bold text-2xl">{streak.currentStreak}</p>
            <p className="text-white/30 text-[10px] font-mono mt-0.5">DAYS · BEST: {streak.longestStreak}</p>
          </div>
        </div>
        <div className="relative bg-gradient-to-br from-cyan-400/8 to-violet-600/4 border border-cyan-400/20 rounded-2xl p-4 overflow-hidden">
          <div className="absolute -top-8 -right-8 w-24 h-24 bg-cyan-400/8 rounded-full blur-2xl" />
          <div className="relative">
            <div className="flex items-center gap-2 mb-2">
              <Target className="w-4 h-4 text-cyan-400" />
              <span className="text-white/40 text-[10px] font-mono tracking-[0.15em]">IMPACT</span>
            </div>
            <p className="text-cyan-400 font-bold text-2xl">{getImpactScore(config).score}</p>
            <p className="text-white/30 text-[10px] font-mono mt-0.5">{getImpactScore(config).level.toUpperCase()}</p>
          </div>
        </div>
      </motion.div>

      {/* Tier Benefits */
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.08 }}
        className="bg-white/[0.025] backdrop-blur-xl border border-white/10 rounded-2xl p-5"
      >
        <div className="flex items-center gap-2 mb-3">
          <Award className="w-4 h-4 text-cyan-400" />
          <h3 className="text-white/80 text-sm font-semibold">Tier Benefits</h3>
        </div>
        <div className="flex items-center justify-between mb-3">
          <span className="text-white/40 text-xs">Current fee: <span className="text-acid-green font-bold">£{getConvenienceFee(currentTier.name).toFixed(2)}</span></span>
          <span className="text-white/30 text-[10px] font-mono">PER EXECUTION</span>
        </div>
        <div className="space-y-1.5">
          {TIER_BENEFITS.map((t) => {
            const isCurrent = t.tier === currentTier.name;
            return (
              <div
                key={t.tier}
                className={`flex items-center justify-between rounded-lg px-3 py-2 transition-all ${
                  isCurrent ? 'bg-cyan-400/10 border border-cyan-400/20' : 'bg-white/[0.02] border border-white/5'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className="text-white/60 text-xs font-medium">{t.tier}</span>
                  {isCurrent && <span className="text-cyan-400 text-[9px] font-mono tracking-[0.15em]">CURRENT</span>}
                </div>
                <span className="text-white/40 text-xs font-mono">£{t.convenienceFee.toFixed(2)}</span>
              </div>
            );
          })}
        </div>
      </motion.div>

      {/* Pro Mode card */}
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="relative bg-gradient-to-br from-violet-500/8 to-cyan-400/4 border border-violet-500/20 rounded-2xl p-5 overflow-hidden backdrop-blur-xl"
      >
        <div className="absolute -top-12 -right-12 w-32 h-32 bg-violet-500/8 rounded-full blur-3xl" />
        <div className="relative flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-violet-500/20 border border-violet-500/30 flex items-center justify-center">
              <Crown className="w-5 h-5 text-violet-400" />
            </div>
            <div>
              <h3 className="text-white font-semibold text-sm">AETHER Pro Mode</h3>
              <p className="text-white/40 text-xs font-mono">£4.99/month · Unlimited agents</p>
            </div>
          </div>
          {config.pro_mode ? (
            <div className="px-3 py-1.5 rounded-full bg-acid-green/15 border border-acid-green/30 shrink-0">
              <span className="text-acid-green text-[10px] font-mono font-bold tracking-[0.2em]">
                ACTIVE
              </span>
            </div>
          ) : (
            <button
              onClick={onUpgradeClick}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-violet-500 to-cyan-400 text-black text-xs font-bold tracking-wider hover:shadow-[0_0_25px_rgba(139,92,246,0.25)] active:scale-95 transition-all shrink-0"
            >
              <CreditCard className="w-3.5 h-3.5" />
              UPGRADE
            </button>
          )}
        </div>
        {config.pro_mode && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            className="relative mt-3 pt-3 border-t border-violet-500/15"
          >
            <p className="text-acid-green/70 text-[11px] font-mono tracking-wider">
              ✓ PRO TIER ACTIVE · All neural agents unlocked · Managed via Stripe
            </p>
          </motion.div>
        )}
      </motion.div>

      {/* Preference sliders */}
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15 }}
        className="bg-white/[0.025] backdrop-blur-xl border border-white/10 rounded-2xl p-5 space-y-6"
      >
        <div className="flex items-center gap-2 mb-1">
          <Sliders className="w-4 h-4 text-cyan-400" />
          <h3 className="text-white/80 text-sm font-semibold">Preference Tuning</h3>
        </div>

        <div>
          <div className="flex justify-between items-center mb-2">
            <label className="text-white/60 text-xs font-mono tracking-[0.15em]">
              AUTOMATION AUTONOMY LEVEL
            </label>
            <span className="text-cyan-400 text-xs font-mono font-bold">
              {config.autonomy_level}%
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-white/30 text-[10px] font-mono shrink-0">Conservative</span>
            <input
              type="range"
              min={0}
              max={100}
              value={config.autonomy_level}
              onChange={(e) => onUpdateConfig({ autonomy_level: Number(e.target.value) })}
              className="flex-1 min-w-0 accent-cyan-400 h-1.5"
            />
            <span className="text-white/30 text-[10px] font-mono shrink-0">Aggressive</span>
          </div>
        </div>

        <div>
          <div className="flex justify-between items-center mb-2">
            <label className="text-white/60 text-xs font-mono tracking-[0.15em]">
              DAILY SPEND LIMIT
            </label>
            <span className="text-acid-green text-xs font-mono font-bold">
              £{config.daily_spend_limit}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-white/30 text-[10px] font-mono shrink-0">£0</span>
            <input
              type="range"
              min={0}
              max={50}
              value={config.daily_spend_limit}
              onChange={(e) => onUpdateConfig({ daily_spend_limit: Number(e.target.value) })}
              className="flex-1 min-w-0 accent-acid-green h-1.5"
            />
            <span className="text-white/30 text-[10px] font-mono shrink-0">£50 max</span>
          </div>
        </div>
      </motion.div>

      {/* Stats summary */}
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="grid grid-cols-2 gap-3"
      >
        <div className="bg-white/[0.025] backdrop-blur-xl border border-white/10 rounded-xl p-4 text-center">
          <Zap className="w-5 h-5 text-violet-400 mx-auto mb-1" />
          <p className="text-white font-bold text-lg">{config.total_executions}</p>
          <p className="text-white/40 text-[10px] font-mono tracking-[0.15em]">EXECUTIONS</p>
        </div>
        <div className="bg-white/[0.025] backdrop-blur-xl border border-white/10 rounded-xl p-4 text-center">
          <Zap className="w-5 h-5 text-acid-green mx-auto mb-1" />
          <p className="text-white font-bold text-lg">£{Number(config.money_saved).toFixed(0)}</p>
          <p className="text-white/40 text-[10px] font-mono tracking-[0.15em]">RECLAIMED</p>
        </div>
      </motion.div>

      {/* Debug JSON interaction history */}
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.25 }}
        className="bg-white/[0.025] backdrop-blur-xl border border-white/10 rounded-2xl overflow-hidden"
      >
        <button
          onClick={() => setJsonExpanded(!jsonExpanded)}
          className="w-full flex items-center justify-between p-4 hover:bg-white/5 transition-colors"
        >
          <div className="flex items-center gap-2.5">
            <Code2 className="w-4 h-4 text-cyan-400" />
            <div className="text-left">
              <h3 className="text-white/80 text-sm font-semibold">Interaction History</h3>
              <p className="text-white/40 text-[10px] font-mono tracking-[0.15em] mt-0.5">
                {history.length} EVENTS LOGGED · LOCAL STORAGE
              </p>
            </div>
          </div>
          {jsonExpanded ? (
            <ChevronUp className="w-4 h-4 text-white/40" />
          ) : (
            <ChevronDown className="w-4 h-4 text-white/40" />
          )}
        </button>

        {jsonExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            className="border-t border-white/5"
          >
            <div className="p-4">
              {history.length === 0 ? (
                <p className="text-white/30 text-sm font-mono text-center py-6">
                  No interactions logged yet. Execute or dismiss cards to see events.
                </p>
              ) : (
                <>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-white/40 text-[10px] font-mono tracking-[0.2em]">
                      RAW JSON OUTPUT
                    </span>
                    <button
                      onClick={handleClear}
                      className="flex items-center gap-1.5 text-red-400/60 hover:text-red-400 text-[10px] font-mono tracking-[0.2em] transition-colors"
                    >
                      <Trash2 className="w-3 h-3" />
                      CLEAR
                    </button>
                  </div>
                  <pre className="bg-black/50 rounded-xl border border-white/5 p-3 overflow-x-auto text-[11px] font-mono leading-relaxed max-h-80 overflow-y-auto">
                    <code className="text-cyan-400/80">
                      {JSON.stringify(history, null, 2)}
                    </code>
                  </pre>

                  <div className="mt-3 grid grid-cols-3 gap-2">
                    <div className="bg-black/30 rounded-lg p-2 text-center">
                      <p className="text-acid-green text-lg font-bold">
                        {history.filter((e) => e.action_taken === 'EXECUTED').length}
                      </p>
                      <p className="text-white/30 text-[9px] font-mono tracking-[0.2em]">EXECUTED</p>
                    </div>
                    <div className="bg-black/30 rounded-lg p-2 text-center">
                      <p className="text-red-400 text-lg font-bold">
                        {history.filter((e) => e.action_taken === 'DISMISSED').length}
                      </p>
                      <p className="text-white/30 text-[9px] font-mono tracking-[0.2em]">DISMISSED</p>
                    </div>
                    <div className="bg-black/30 rounded-lg p-2 text-center">
                      <p className="text-cyan-400 text-lg font-bold">
                        £{history.reduce((sum, e) => sum + e.spend_amount, 0).toFixed(2)}
                      </p>
                      <p className="text-white/30 text-[9px] font-mono tracking-[0.2em]">TOTAL SPEND</p>
                    </div>
                  </div>
                </>
              )}
            </div>
          </motion.div>
        )}
      </motion.div>
    </div>
  );
}
