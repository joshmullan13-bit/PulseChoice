import { motion } from 'framer-motion';
import { TrendingUp, Clock, Zap, ArrowUpRight, Users } from 'lucide-react';
import type { Execution } from '@/lib/types';

interface WalletProps {
  moneySaved: number;
  hoursSaved: number;
  totalExecutions: number;
  executions: Execution[];
  onSplitPay?: (title: string, amount: number) => void;
}

const statusStyles: Record<string, string> = {
  SUCCESS: 'text-acid-green bg-acid-green/10 border-acid-green/20',
  'AUTO-REFUNDED': 'text-cyan-400 bg-cyan-400/10 border-cyan-400/20',
  EXECUTED: 'text-violet-400 bg-violet-400/10 border-violet-400/20',
};

const categoryIcons: Record<string, string> = {
  sport: '🎾',
  travel: '✈️',
  capital: '♻️',
  nutrition: '🥤',
};

export default function Wallet({
  moneySaved,
  hoursSaved,
  totalExecutions,
  executions,
  onSplitPay,
}: WalletProps) {
  const metrics = [
    {
      label: 'Money Reclaimed',
      value: `£${moneySaved.toFixed(2)}`,
      icon: TrendingUp,
      color: 'text-acid-green',
      glow: 'from-acid-green/8',
    },
    {
      label: 'Hours Saved',
      value: `${hoursSaved.toFixed(1)} hrs`,
      icon: Clock,
      color: 'text-cyan-400',
      glow: 'from-cyan-400/8',
    },
    {
      label: 'Total Executions',
      value: totalExecutions.toString(),
      icon: Zap,
      color: 'text-violet-400',
      glow: 'from-violet-500/8',
    },
  ];

  return (
    <div className="space-y-5 pt-2">
      <div>
        <h2 className="text-white font-bold text-lg tracking-wide">Wallet & Savings</h2>
        <p className="text-white/40 text-xs font-mono tracking-[0.15em] mt-0.5">
          AUTONOMOUS RECLAMATION LEDGER
        </p>
      </div>

      {/* Metric cards */}
      <div className="grid grid-cols-1 gap-3">
        {metrics.map((m, i) => (
          <motion.div
            key={m.label}
            initial={{ opacity: 0, x: -15 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.1 }}
            className="relative bg-white/[0.025] backdrop-blur-xl border border-white/10 rounded-2xl p-4 overflow-hidden"
          >
            <div
              className={`absolute -top-10 -right-10 w-32 h-32 bg-gradient-to-br ${m.glow} to-transparent rounded-full blur-2xl`}
            />
            <div className="relative flex items-center justify-between">
              <div>
                <p className="text-white/40 text-[11px] font-mono tracking-[0.15em]">{m.label}</p>
                <p className={`text-2xl font-bold mt-1 ${m.color}`}>{m.value}</p>
              </div>
              <div className={`w-12 h-12 rounded-xl bg-white/5 flex items-center justify-center`}>
                <m.icon className={`w-6 h-6 ${m.color}`} />
              </div>
            </div>
            <div className="relative mt-2 flex items-center gap-1 text-white/30 text-[10px] font-mono">
              <ArrowUpRight className="w-3 h-3" />
              <span>+12% this week</span>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Activity log */}
      <div>
        <h3 className="text-white/60 text-xs font-mono tracking-[0.2em] mb-3">
          ACTIVITY LOG
        </h3>
        <div className="space-y-2">
          {executions.length === 0 ? (
            <p className="text-white/30 text-sm text-center py-8">No executions yet.</p>
          ) : (
            executions.slice(0, 20).map((exec, i) => (
              <motion.div
                key={exec.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(i * 0.04, 0.5) }}
                className="bg-white/[0.02] backdrop-blur-xl border border-white/5 rounded-xl p-3 flex items-center gap-3"
              >
                <span className="text-lg">{categoryIcons[exec.category] ?? '⚡'}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-white/80 text-sm truncate">{exec.title}</p>
                  <p className="text-white/30 text-[10px] font-mono">
                    {new Date(exec.created_at).toLocaleDateString('en-GB', {
                      day: '2-digit',
                      month: 'short',
                    })}{' '}
                    · £{Number(exec.amount).toFixed(2)}
                  </p>
                </div>
                <span
                  className={`px-2 py-1 rounded-full text-[9px] font-mono font-bold tracking-[0.15em] border shrink-0 ${
                    statusStyles[exec.status] ?? statusStyles.SUCCESS
                  }`}
                >
                  {exec.status}
                </span>
                {onSplitPay && exec.status !== 'AUTO-REFUNDED' && (
                  <button
                    onClick={() => onSplitPay(exec.title, exec.total_billed || exec.amount)}
                    className="w-7 h-7 rounded-lg bg-cyan-400/10 hover:bg-cyan-400/20 flex items-center justify-center transition-all active:scale-90 shrink-0"
                    title="Split payment"
                  >
                    <Users className="w-3.5 h-3.5 text-cyan-400/60" />
                  </button>
                )}
              </motion.div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
