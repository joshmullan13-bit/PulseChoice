import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Fingerprint, Layers, ArrowRight, Check, Zap } from 'lucide-react';

interface OnboardingProps {
  onComplete: () => void;
}

const slides = [
  {
    icon: Layers,
    title: 'Spatial Intent Cards',
    description: 'Swipe through AI-detected opportunities — court slots, flight deals, subscription savings. Swipe left to dismiss, tap to expand.',
    accent: 'cyan',
  },
  {
    icon: Fingerprint,
    title: 'Hold to Execute',
    description: 'Press and hold the biometric button until the ring fills to 100%. This confirms your intent and dispatches the action to the neural engine.',
    accent: 'violet',
  },
  {
    icon: Zap,
    title: 'Autonomous Agents',
    description: 'Background agents continuously scan for opportunities. Toggle them on or off in the Automations tab to control what runs in the background.',
    accent: 'acid-green',
  },
];

export default function Onboarding({ onComplete }: OnboardingProps) {
  const [step, setStep] = useState(0);
  const isLast = step === slides.length - 1;
  const slide = slides[step];

  const accentColors: Record<string, { text: string; bg: string; border: string; glow: string }> = {
    cyan: { text: 'text-cyan-400', bg: 'bg-cyan-400/10', border: 'border-cyan-400/30', glow: 'shadow-cyan-400/20' },
    violet: { text: 'text-violet-400', bg: 'bg-violet-500/10', border: 'border-violet-500/30', glow: 'shadow-violet-500/20' },
    'acid-green': { text: 'text-acid-green', bg: 'bg-acid-green/10', border: 'border-acid-green/30', glow: 'shadow-acid-green/20' },
  };
  const c = accentColors[slide.accent];

  const handleNext = () => {
    if (isLast) {
      onComplete();
    } else {
      setStep((s) => s + 1);
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[65] flex items-center justify-center p-4 bg-black/85 backdrop-blur-xl"
      >
        <motion.div
          initial={{ scale: 0.9, y: 30, opacity: 0 }}
          animate={{ scale: 1, y: 0, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 300, damping: 25 }}
          className="w-full max-w-sm bg-white/[0.04] backdrop-blur-2xl border border-white/15 rounded-3xl overflow-hidden shadow-2xl"
        >
          <div className={`absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-${slide.accent === 'acid-green' ? 'acid-green' : slide.accent}-400/60 to-transparent`} />

          {/* Skip button */}
          <button
            onClick={onComplete}
            className="absolute top-4 right-4 z-10 text-white/30 hover:text-white/50 text-[10px] font-mono tracking-[0.2em] transition-colors"
          >
            SKIP
          </button>

          <div className="p-8 text-center">
            {/* Icon */}
            <motion.div
              key={step}
              initial={{ scale: 0, rotate: -90 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: 'spring', stiffness: 200, damping: 15 }}
              className={`w-20 h-20 rounded-3xl ${c.bg} border ${c.border} flex items-center justify-center mx-auto mb-6 shadow-lg ${c.glow}`}
            >
              <slide.icon className={`w-10 h-10 ${c.text}`} />
            </motion.div>

            {/* Content */}
            <AnimatePresence mode="wait">
              <motion.div
                key={step}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.2 }}
              >
                <h2 className="text-white font-bold text-lg mb-3">{slide.title}</h2>
                <p className="text-white/50 text-sm leading-relaxed">{slide.description}</p>
              </motion.div>
            </AnimatePresence>

            {/* Progress dots */}
            <div className="flex items-center justify-center gap-2 mt-8 mb-6">
              {slides.map((_, i) => (
                <div
                  key={i}
                  className={`h-1.5 rounded-full transition-all ${
                    i === step ? `w-6 ${c.bg.replace('/10', '/60')}` : 'w-1.5 bg-white/10'
                  }`}
                />
              ))}
            </div>

            {/* Action button */}
            <button
              onClick={handleNext}
              className={`w-full py-3.5 rounded-xl flex items-center justify-center gap-2 font-bold text-sm tracking-[0.15em] active:scale-[0.98] transition-all ${
                isLast
                  ? 'bg-gradient-to-r from-acid-green to-cyan-400 text-black hover:shadow-[0_0_30px_rgba(163,230,53,0.25)]'
                  : `bg-gradient-to-r from-${slide.accent === 'acid-green' ? 'acid-green' : slide.accent}-400 to-violet-500 text-black hover:shadow-[0_0_20px_rgba(34,211,238,0.2)]`
              }`}
            >
              {isLast ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>GET STARTED</span>
                </>
              ) : (
                <>
                  <span>NEXT</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
