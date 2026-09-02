import { motion } from 'framer-motion';
import { WifiOff, SearchX, Ghost, RefreshCw } from 'lucide-react';

interface EmptyStateProps {
  variant: 'no-cards' | 'offline' | 'not-found';
  onRetry?: () => void;
}

const configs = {
  'no-cards': {
    icon: SearchX,
    title: 'No Cards Found',
    message: 'Your agents haven\u2019t detected any opportunities yet. New intent nodes will appear as the neural engine scans for actions.',
    accent: 'text-cyan-400',
    bg: 'bg-cyan-400/10',
    border: 'border-cyan-400/20',
  },
  offline: {
    icon: WifiOff,
    title: 'Network Offline',
    message: 'You\u2019re currently offline. AETHER is running in local mode — all executions are saved locally and will sync when connectivity returns.',
    accent: 'text-amber-400',
    bg: 'bg-amber-400/10',
    border: 'border-amber-400/20',
  },
  'not-found': {
    icon: Ghost,
    title: '404 — Page Not Found',
    message: 'This neural pathway doesn\u2019t exist. The page you\u2019re looking for may have been relocated or decommissioned.',
    accent: 'text-violet-400',
    bg: 'bg-violet-500/10',
    border: 'border-violet-500/20',
  },
};

export function EmptyState({ variant, onRetry }: EmptyStateProps) {
  const config = configs[variant];
  const Icon = config.icon;

  return (
    <div className="flex flex-col items-center justify-center py-20 px-4 text-center">
      <motion.div
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 200, damping: 15 }}
        className={`relative w-20 h-20 rounded-3xl ${config.bg} border ${config.border} flex items-center justify-center mb-6`}
      >
        <Icon className={`w-10 h-10 ${config.accent}`} />
        {/* Animated rings */}
        <motion.div
          className={`absolute inset-0 rounded-3xl ${config.border} border`}
          animate={{ scale: [1, 1.3], opacity: [0.5, 0] }}
          transition={{ duration: 2, repeat: Infinity, ease: 'easeOut' }}
        />
      </motion.div>

      <h3 className="text-white font-bold text-lg mb-2">{config.title}</h3>
      <p className="text-white/40 text-sm leading-relaxed max-w-xs">{config.message}</p>

      {onRetry && (
        <button
          onClick={onRetry}
          className="mt-6 flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/5 border border-white/10 hover:border-white/20 hover:bg-white/10 active:scale-95 transition-all"
        >
          <RefreshCw className="w-4 h-4 text-white/50" />
          <span className="text-white/60 text-xs font-mono tracking-[0.15em]">RETRY</span>
        </button>
      )}
    </div>
  );
}
