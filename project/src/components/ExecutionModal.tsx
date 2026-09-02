import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Activity, Plane, TrendingUp, Fingerprint, Zap, CheckCircle, Users, Radar } from 'lucide-react';
import type { IntentCard } from '@/lib/types';
import { TERMINAL_LOGS } from '@/lib/constants';
import PulseYieldRadar, { type YieldResult } from './PulseYieldRadar';

interface ExecutionModalProps {
  card: IntentCard | null;
  onClose: () => void;
  onComplete: (card: IntentCard, yieldResult?: YieldResult) => void;
  onSplitPay?: (card: IntentCard, totalBilled: number) => void;
}

const iconMap: Record<string, typeof Activity> = {
  Activity,
  Plane,
  TrendingUp,
};

type Phase = 'radar' | 'executing' | 'complete';

export default function ExecutionModal({ card, onClose, onComplete, onSplitPay }: ExecutionModalProps) {
  const [phase, setPhase] = useState<Phase>('radar');
  const [logs, setLogs] = useState<string[]>([]);
  const [progress, setProgress] = useState(0);
  const [yieldResult, setYieldResult] = useState<YieldResult | null>(null);
  const logRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!card) return;
    setPhase('radar');
    setLogs([]);
    setProgress(0);
    setYieldResult(null);
  }, [card]);

  useEffect(() => {
    if (phase !== 'executing' || !card) return;

    let logIndex = 0;
    const logInterval = setInterval(() => {
      if (logIndex < TERMINAL_LOGS.length) {
        setLogs((prev) => [...prev, TERMINAL_LOGS[logIndex]]);
        logIndex++;
      } else {
        clearInterval(logInterval);
      }
    }, 500);

    const progressInterval = setInterval(() => {
      setProgress((p) => {
        if (p >= 100) {
          clearInterval(progressInterval);
          return 100;
        }
        return p + 4;
      });
    }, 50);

    const completeTimer = setTimeout(() => {
      setPhase('complete');
      onComplete(card, yieldResult ?? undefined);
    }, 3200);

    return () => {
      clearInterval(logInterval);
      clearInterval(progressInterval);
      clearTimeout(completeTimer);
    };
  }, [phase, card, onComplete, yieldResult]);

  useEffect(() => {
    if (logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight;
    }
  }, [logs]);

  if (!card) return null;

  const Icon = iconMap[card.icon] ?? Zap;
  const receiptId = `#${Math.floor(8000 + Math.random() * 2000)}-${String.fromCharCode(
    65 + Math.floor(Math.random() * 26)
  )}`;

  const handleRadarComplete = (result: YieldResult) => {
    setYieldResult(result);
    setPhase('executing');
  };

  const finalAmount = yieldResult ? yieldResult.newAmount : card.amount;
  const totalBilled = finalAmount + 2.5;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xl"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.85, y: 30, opacity: 0 }}
          animate={{ scale: 1, y: 0, opacity: 1 }}
          exit={{ scale: 0.85, y: 30, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 25 }}
          className="w-full max-w-md bg-white/[0.04] backdrop-blur-2xl border border-cyan-400/20 rounded-3xl overflow-hidden shadow-2xl shadow-cyan-500/10"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="relative px-6 pt-6 pb-4 border-b border-white/5">
            <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-cyan-400/60 to-transparent" />
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-400/20 to-violet-600/20 border border-cyan-400/30 flex items-center justify-center">
                <Icon className="w-5 h-5 text-cyan-400" />
              </div>
              <div>
                <h3 className="text-white font-bold text-sm">{card.title}</h3>
                <p className="text-white/40 text-[10px] font-mono tracking-[0.15em]">
                  EXECUTION PAYLOAD // {card.category.toUpperCase()}
                </p>
              </div>
            </div>
          </div>

          {/* Radar phase */}
          {phase === 'radar' && (
            <div className="px-6 py-2">
              <div className="flex items-center gap-2 mb-2">
                <Radar className="w-3.5 h-3.5 text-cyan-400" />
                <p className="text-cyan-400/60 text-[10px] font-mono tracking-[0.2em]">PULSE YIELD ENGINE</p>
              </div>
              <PulseYieldRadar
                onComplete={handleRadarComplete}
                cardTitle={card.title}
                baseAmount={card.amount}
              />
            </div>
          )}

          {/* Terminal log phase */}
          {phase === 'executing' && (
            <div className="px-6 py-4">
              <div
                ref={logRef}
                className="h-40 bg-black/50 rounded-xl border border-white/5 p-3 overflow-y-auto font-mono text-xs space-y-1.5"
              >
                <AnimatePresence mode="popLayout">
                  {logs.map((log, i) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      className={`flex items-center gap-2 ${
                        log.includes('[✓]') ? 'text-acid-green' : 'text-cyan-400/80'
                      }`}
                    >
                      {log.includes('[✓]') ? (
                        <CheckCircle className="w-3.5 h-3.5 shrink-0" />
                      ) : (
                        <span className="text-violet-400/60 shrink-0">{'>'}</span>
                      )}
                      <span>{log.replace(/^\[\+\]\s*/, '').replace(/^\[✓\]\s*/, '')}</span>
                    </motion.div>
                  ))}
                </AnimatePresence>
                <motion.span
                  animate={{ opacity: [1, 0] }}
                  transition={{ duration: 0.5, repeat: Infinity }}
                  className="text-cyan-400"
                >
                  _
                </motion.span>
              </div>

              <div className="mt-4">
                <div className="flex justify-between text-[10px] font-mono mb-1.5">
                  <span className="text-white/40">EXECUTING PAYLOAD</span>
                  <span className="text-cyan-400">{progress}%</span>
                </div>
                <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
                  <motion.div
                    className="h-full bg-gradient-to-r from-cyan-400 to-violet-500"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Success state */}
          {phase === 'complete' && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="px-6 pb-6"
            >
              <div className="bg-acid-green/5 border border-acid-green/20 rounded-xl p-4 flex items-center gap-3">
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', stiffness: 400, damping: 15 }}
                  className="w-10 h-10 rounded-full bg-acid-green/20 flex items-center justify-center shrink-0"
                >
                  <CheckCircle className="w-6 h-6 text-acid-green" />
                </motion.div>
                <div className="flex-1">
                  <p className="text-acid-green font-bold text-sm">Transaction Complete</p>
                  <p className="text-white/40 text-xs font-mono">
                    Receipt {receiptId} · £{totalBilled.toFixed(2)}
                  </p>
                </div>
                <Fingerprint className="w-5 h-5 text-acid-green/60" />
              </div>

              {/* Yield result */}
              {yieldResult && yieldResult.priceDrop > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-2 bg-cyan-400/5 border border-cyan-400/20 rounded-xl p-3 flex items-center gap-2"
                >
                  <Zap className="w-4 h-4 text-cyan-400 shrink-0" />
                  <p className="text-cyan-400 text-xs font-mono">
                    PULSE YIELD SAVED £{yieldResult.priceDrop.toFixed(2)}
                  </p>
                </motion.div>
              )}

              {yieldResult?.yield_perk && (
                <motion.div
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 }}
                  className="mt-2 bg-violet-500/5 border border-violet-500/20 rounded-xl p-3"
                >
                  <p className="text-violet-400 text-xs">{yieldResult.yield_perk}</p>
                </motion.div>
              )}

              {/* Split-pay button */}
              {onSplitPay && (
                <button
                  onClick={() => onSplitPay(card, totalBilled)}
                  className="mt-3 w-full py-2.5 rounded-xl bg-white/5 hover:bg-cyan-400/10 border border-white/10 hover:border-cyan-400/30 text-white/60 hover:text-cyan-400 text-xs font-mono tracking-[0.15em] flex items-center justify-center gap-2 transition-all"
                >
                  <Users className="w-3.5 h-3.5" />
                  SPLIT PAYMENT WITH CONTACTS
                </button>
              )}

              <button
                onClick={onClose}
                className="mt-3 w-full py-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white/70 text-sm font-mono tracking-[0.15em] transition-colors"
              >
                CLOSE
              </button>
            </motion.div>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
