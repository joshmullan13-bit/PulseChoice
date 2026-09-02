import { useState, useRef, useCallback, useEffect } from 'react';
import { motion, AnimatePresence, type PanInfo } from 'framer-motion';
import { Activity, Plane, TrendingUp, Fingerprint, Zap, Clock } from 'lucide-react';
import type { IntentCard } from '@/lib/types';

interface CanvasProps {
  cards: IntentCard[];
  onExecute: (card: IntentCard) => void;
  executedCards: Set<string>;
  dismissedCards: Set<string>;
  onDismiss: (card: IntentCard) => void;
}

const iconMap: Record<string, typeof Activity> = {
  Activity,
  Plane,
  TrendingUp,
};

const categoryStyles: Record<string, { glow: string; border: string; iconBg: string; accent: string }> = {
  sport: {
    glow: 'from-cyan-400/10',
    border: 'border-cyan-400/15 hover:border-cyan-400/30',
    iconBg: 'from-cyan-400/20 to-cyan-600/5',
    accent: 'text-cyan-400',
  },
  travel: {
    glow: 'from-violet-500/10',
    border: 'border-violet-500/15 hover:border-violet-500/30',
    iconBg: 'from-violet-500/20 to-violet-700/5',
    accent: 'text-violet-400',
  },
  capital: {
    glow: 'from-acid-green/10',
    border: 'border-acid-green/15 hover:border-acid-green/30',
    iconBg: 'from-acid-green/20 to-emerald-700/5',
    accent: 'text-acid-green',
  },
};

function HoldButton({
  card,
  onExecute,
  disabled,
}: {
  card: IntentCard;
  onExecute: () => void;
  disabled: boolean;
}) {
  const [holdProgress, setHoldProgress] = useState(0);
  const [isHolding, setIsHolding] = useState(false);
  const rafRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);
  const HOLD_DURATION = 1200;

  const tick = useCallback(() => {
    const elapsed = Date.now() - startTimeRef.current;
    const pct = Math.min((elapsed / HOLD_DURATION) * 100, 100);
    setHoldProgress(pct);
    if (pct >= 100) {
      stopHold();
      onExecute();
      return;
    }
    rafRef.current = requestAnimationFrame(tick);
  }, [onExecute]);

  const startHold = useCallback(() => {
    if (disabled) return;
    setIsHolding(true);
    startTimeRef.current = Date.now();
    rafRef.current = requestAnimationFrame(tick);
  }, [disabled, tick]);

  const stopHold = useCallback(() => {
    setIsHolding(false);
    setHoldProgress(0);
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  return (
    <button
      onPointerDown={startHold}
      onPointerUp={stopHold}
      onPointerLeave={stopHold}
      disabled={disabled}
      style={{ touchAction: 'none' }}
      className="relative w-full overflow-hidden rounded-xl border border-cyan-400/25 bg-gradient-to-r from-cyan-400/8 to-violet-600/8 py-3.5 px-4 group transition-all hover:border-cyan-400/40 active:scale-[0.98]"
    >
      {holdProgress > 0 && (
        <motion.div
          className="absolute inset-0 bg-gradient-to-r from-cyan-400/25 to-violet-500/25"
          style={{ width: `${holdProgress}%` }}
        />
      )}
      {/* Glowing ring effect while holding */}
      {isHolding && (
        <motion.div
          className="absolute inset-0 rounded-xl"
          animate={{
            boxShadow: [
              '0 0 20px rgba(34,211,238,0.2)',
              '0 0 40px rgba(34,211,238,0.4)',
              '0 0 20px rgba(34,211,238,0.2)',
            ],
          }}
          transition={{ duration: 0.8, repeat: Infinity }}
        />
      )}
      <div className="relative flex items-center justify-center gap-2.5">
        <Fingerprint
          className={`w-4 h-4 transition-colors ${
            isHolding ? 'text-acid-green' : 'text-cyan-400'
          }`}
        />
        <span
          className={`text-[11px] font-mono font-bold tracking-[0.2em] transition-colors ${
            disabled
              ? 'text-white/30'
              : isHolding
                ? 'text-acid-green'
                : 'text-cyan-400 group-hover:text-white'
          }`}
        >
          {disabled
            ? 'EXECUTED'
            : isHolding
              ? `HOLDING ${Math.round(holdProgress)}%`
              : `${card.actionLabel} (£${card.amount.toFixed(2)})`}
        </span>
      </div>
    </button>
  );
}

export default function Canvas({ cards, onExecute, executedCards, dismissedCards, onDismiss }: CanvasProps) {
  const visibleCards = cards.filter((c) => !dismissedCards.has(c.id));

  const handleDragEnd = (card: IntentCard, _event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (Math.abs(info.offset.x) > 120) {
      onDismiss(card);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between pt-2">
        <div>
          <h2 className="text-white font-bold text-lg tracking-wide">Daily Intent Stream</h2>
          <p className="text-white/40 text-xs font-mono tracking-[0.15em] mt-0.5">
            {visibleCards.length} ACTIVE NODES · SWIPE TO DISMISS
          </p>
        </div>
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-acid-green/10 border border-acid-green/20">
          <motion.span
            className="w-1.5 h-1.5 rounded-full bg-acid-green"
            animate={{ opacity: [1, 0.3, 1] }}
            transition={{ duration: 1.5, repeat: Infinity }}
          />
          <span className="text-acid-green text-[10px] font-mono tracking-[0.2em]">LIVE</span>
        </div>
      </div>

      <div className="space-y-4">
        <AnimatePresence mode="popLayout">
          {visibleCards.map((card) => {
            const Icon = iconMap[card.icon] ?? Zap;
            const style = categoryStyles[card.category] ?? categoryStyles.capital;
            const isExecuted = executedCards.has(card.id);

            return (
              <motion.div
                key={card.id}
                layout
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: 300, transition: { duration: 0.25 } }}
                transition={{ type: 'spring', stiffness: 200, damping: 20 }}
                drag="x"
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.7}
                onDragEnd={(e, info) => handleDragEnd(card, e, info)}
                whileDrag={{ scale: 0.98 }}
                className={`relative bg-white/[0.025] backdrop-blur-xl border ${style.border} rounded-2xl overflow-hidden cursor-grab active:cursor-grabbing transition-colors`}
              >
                <div
                  className={`absolute -top-20 -right-20 w-40 h-40 bg-gradient-to-br ${style.glow} to-transparent rounded-full blur-3xl pointer-events-none`}
                />

                <div className="relative p-5">
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-11 h-11 rounded-xl bg-gradient-to-br ${style.iconBg} border border-white/10 flex items-center justify-center shrink-0`}
                      >
                        <Icon className="w-5 h-5 text-white" />
                      </div>
                      <div>
                        <h3 className="text-white font-semibold text-sm leading-tight">
                          {card.title}
                        </h3>
                        <div className="flex items-center gap-1.5 mt-1">
                          <Clock className="w-3 h-3 text-white/30" />
                          <p className="text-white/40 text-[11px] font-mono">{card.telemetry}</p>
                        </div>
                      </div>
                    </div>
                    {isExecuted && (
                      <motion.div
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        className="px-2.5 py-1 rounded-full bg-acid-green/15 border border-acid-green/30 shrink-0"
                      >
                        <span className="text-acid-green text-[9px] font-mono font-bold tracking-[0.2em]">
                          DONE
                        </span>
                      </motion.div>
                    )}
                  </div>

                  <p className="text-white/50 text-sm leading-relaxed mb-4">{card.description}</p>

                  {card.holdToExecute ? (
                    <HoldButton card={card} onExecute={() => onExecute(card)} disabled={isExecuted} />
                  ) : (
                    <button
                      onClick={() => onExecute(card)}
                      disabled={isExecuted}
                      className="w-full rounded-xl border border-violet-500/25 bg-gradient-to-r from-violet-500/8 to-cyan-400/8 py-3.5 px-4 group transition-all hover:border-violet-500/40 active:scale-[0.98] disabled:opacity-40 disabled:active:scale-100"
                    >
                      <div className="flex items-center justify-center gap-2.5">
                        <Zap
                          className={`w-4 h-4 transition-colors ${
                            isExecuted ? 'text-white/30' : 'text-violet-400 group-hover:text-white'
                          }`}
                        />
                        <span
                          className={`text-[11px] font-mono font-bold tracking-[0.2em] transition-colors ${
                            isExecuted
                              ? 'text-white/30'
                              : 'text-violet-400 group-hover:text-white'
                          }`}
                        >
                          {isExecuted
                            ? 'EXECUTED'
                            : `${card.actionLabel} (£${card.amount.toFixed(2)})`}
                        </span>
                      </div>
                    </button>
                  )}

                  <div className="mt-2 flex items-center justify-center gap-1.5 text-white/15 text-[9px] font-mono tracking-[0.2em]">
                    <span>← SWIPE TO DISMISS →</span>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>

        {visibleCards.length === 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-16"
          >
            <p className="text-white/30 text-sm font-mono tracking-[0.15em]">
              ALL INTENT NODES PROCESSED
            </p>
            <p className="text-white/20 text-xs font-mono mt-1">
              New nodes will appear as agents detect opportunities
            </p>
          </motion.div>
        )}
      </div>
    </div>
  );
}
