import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Bell, X, Check, Trash2, Zap, TrendingDown, Flame, Crown, Cpu } from 'lucide-react';
import { getNotifications, markAllRead, clearNotifications } from '@/lib/notificationStore';
import type { AppNotification } from '@/lib/notifications';

interface NotificationCenterProps {
  open: boolean;
  onClose: () => void;
  userId: string;
}

const typeConfig: Record<string, { icon: typeof Zap; color: string; bg: string; border: string }> = {
  execution: { icon: Zap, color: 'text-acid-green', bg: 'bg-acid-green/10', border: 'border-acid-green/20' },
  deal: { icon: TrendingDown, color: 'text-cyan-400', bg: 'bg-cyan-400/10', border: 'border-cyan-400/20' },
  streak: { icon: Flame, color: 'text-amber-400', bg: 'bg-amber-400/10', border: 'border-amber-400/20' },
  tier: { icon: Crown, color: 'text-violet-400', bg: 'bg-violet-500/10', border: 'border-violet-500/20' },
  system: { icon: Cpu, color: 'text-white/60', bg: 'bg-white/5', border: 'border-white/10' },
};

function timeAgo(ts: number): string {
  const diff = Date.now() - ts;
  if (diff < 60000) return 'just now';
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
  return `${Math.floor(diff / 86400000)}d ago`;
}

export default function NotificationCenter({ open, onClose, userId }: NotificationCenterProps) {
  const [notifications, setNotifications] = useState<AppNotification[]>([]);

  const refresh = useCallback(() => {
    setNotifications(getNotifications(userId));
  }, [userId]);

  useEffect(() => {
    if (open) refresh();
  }, [open, refresh]);

  const handleMarkAllRead = () => {
    markAllRead(userId);
    refresh();
  };

  const handleClear = () => {
    clearNotifications(userId);
    refresh();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[65] flex items-center justify-end p-0 sm:p-4 bg-black/60 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ x: '100%', opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: '100%', opacity: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            className="w-full max-w-sm h-full sm:h-auto sm:max-h-[85vh] bg-white/[0.04] backdrop-blur-2xl border-l sm:border border-white/15 sm:rounded-3xl overflow-hidden shadow-2xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-cyan-400/60 to-transparent" />

            {/* Header */}
            <div className="flex items-center justify-between p-5 border-b border-white/5">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-cyan-400/10 border border-cyan-400/20 flex items-center justify-center">
                  <Bell className="w-4.5 h-4.5 text-cyan-400" />
                </div>
                <div>
                  <h2 className="text-white font-bold text-sm">Notifications</h2>
                  <p className="text-white/40 text-[10px] font-mono tracking-[0.15em]">
                    {notifications.filter((n) => !n.read).length} UNREAD
                  </p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="w-8 h-8 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center transition-colors"
              >
                <X className="w-4 h-4 text-white/50" />
              </button>
            </div>

            {/* Actions */}
            {notifications.length > 0 && (
              <div className="flex items-center gap-2 px-5 py-2 border-b border-white/5">
                <button
                  onClick={handleMarkAllRead}
                  className="flex items-center gap-1.5 text-white/40 hover:text-acid-green text-[10px] font-mono tracking-[0.15em] transition-colors"
                >
                  <Check className="w-3 h-3" />
                  MARK ALL READ
                </button>
                <span className="w-1 h-1 rounded-full bg-white/10" />
                <button
                  onClick={handleClear}
                  className="flex items-center gap-1.5 text-white/40 hover:text-red-400 text-[10px] font-mono tracking-[0.15em] transition-colors"
                >
                  <Trash2 className="w-3 h-3" />
                  CLEAR ALL
                </button>
              </div>
            )}

            {/* List */}
            <div className="flex-1 overflow-y-auto p-3 space-y-2">
              {notifications.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20 text-center">
                  <Bell className="w-10 h-10 text-white/10 mb-3" />
                  <p className="text-white/30 text-sm font-mono tracking-[0.15em]">NO NOTIFICATIONS</p>
                  <p className="text-white/20 text-xs mt-1">Execution alerts will appear here</p>
                </div>
              ) : (
                <AnimatePresence mode="popLayout">
                  {notifications.map((notif) => {
                    const cfg = typeConfig[notif.type] ?? typeConfig.system;
                    const Icon = cfg.icon;
                    return (
                      <motion.div
                        key={notif.id}
                        layout
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -20 }}
                        className={`relative rounded-xl border ${cfg.border} ${notif.read ? 'bg-white/[0.02]' : cfg.bg} p-3.5`}
                      >
                        {!notif.read && (
                          <div className="absolute top-3 right-3 w-1.5 h-1.5 rounded-full bg-cyan-400 shadow-[0_0_6px_rgba(34,211,238,0.6)]" />
                        )}
                        <div className="flex items-start gap-3">
                          <div className={`w-8 h-8 rounded-lg ${cfg.bg} border ${cfg.border} flex items-center justify-center shrink-0`}>
                            <Icon className={`w-4 h-4 ${cfg.color}`} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-white/80 text-sm font-medium">{notif.title}</p>
                            <p className="text-white/40 text-xs leading-relaxed mt-0.5">{notif.message}</p>
                            <p className="text-white/20 text-[10px] font-mono mt-1.5">{timeAgo(notif.timestamp)}</p>
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
