import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Crown, Check, X, Zap, Cpu, Brain, Shield, Loader2 } from 'lucide-react';

interface ProModalProps {
  open: boolean;
  onClose: () => void;
  isPro: boolean;
  onUpgradeComplete: () => void;
}

const features = [
  { icon: Cpu, label: 'Unlimited background agents' },
  { icon: Brain, label: 'Predictive neural forecasting' },
  { icon: Zap, label: '1-tap autonomous execution' },
  { icon: Shield, label: 'Biometric-secured transactions' },
];

export default function ProModal({ open, onClose, isPro, onUpgradeComplete }: ProModalProps) {
  const [loading, setLoading] = useState(false);

  const handleUpgrade = () => {
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      onUpgradeComplete();
    }, 800);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/80 backdrop-blur-xl"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.85, y: 30, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.85, y: 30, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 25 }}
            className="w-full max-w-sm bg-white/[0.04] backdrop-blur-2xl border border-violet-500/30 rounded-3xl overflow-hidden shadow-2xl shadow-violet-500/20"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-violet-400/60 to-transparent" />
            <div className="absolute -top-20 left-1/2 -translate-x-1/2 w-48 h-48 bg-violet-500/10 rounded-full blur-3xl" />

            <button
              onClick={onClose}
              className="absolute top-4 right-4 z-10 w-8 h-8 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center transition-colors"
            >
              <X className="w-4 h-4 text-white/50" />
            </button>

            <div className="relative p-6">
              <div className="flex justify-center mb-4">
                <motion.div
                  initial={{ scale: 0, rotate: -180 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: 'spring', stiffness: 200, damping: 15, delay: 0.1 }}
                  className="w-16 h-16 rounded-2xl bg-gradient-to-br from-violet-500/30 to-cyan-400/20 border border-violet-400/40 flex items-center justify-center"
                >
                  <Crown className="w-8 h-8 text-violet-400" />
                </motion.div>
              </div>

              <h2 className="text-white font-bold text-xl text-center tracking-wide">AETHER Pro</h2>
              <p className="text-white/40 text-sm text-center mt-1">Unlock full neural execution power</p>

              <div className="flex items-baseline justify-center gap-1 mt-4">
                <span className="text-white font-bold text-4xl">£4.99</span>
                <span className="text-white/40 text-sm">/month</span>
              </div>

              <div className="mt-5 space-y-2.5">
                {features.map((f, i) => (
                  <motion.div
                    key={f.label}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.15 + i * 0.08 }}
                    className="flex items-center gap-3"
                  >
                    <div className="w-7 h-7 rounded-lg bg-acid-green/10 border border-acid-green/20 flex items-center justify-center shrink-0">
                      <Check className="w-3.5 h-3.5 text-acid-green" />
                    </div>
                    <f.icon className="w-4 h-4 text-white/40" />
                    <span className="text-white/70 text-sm">{f.label}</span>
                  </motion.div>
                ))}
              </div>

              <button
                onClick={handleUpgrade}
                disabled={isPro || loading}
                className="mt-6 w-full py-3.5 rounded-xl bg-gradient-to-r from-violet-500 to-cyan-400 text-black font-bold text-sm tracking-[0.15em] hover:shadow-[0_0_30px_rgba(139,92,246,0.25)] transition-all disabled:opacity-40 flex items-center justify-center gap-2"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : isPro ? (
                  'PRO ACTIVE'
                ) : (
                  'UPGRADE NOW'
                )}
              </button>

              <p className="text-white/30 text-[10px] font-mono text-center mt-3 tracking-[0.15em]">
                SECURED · CANCEL ANYTIME
              </p>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
