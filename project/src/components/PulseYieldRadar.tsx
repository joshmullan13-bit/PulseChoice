import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Radar, TrendingDown, Sparkles, Check } from 'lucide-react';

interface PulseYieldRadarProps {
  onComplete: (result: YieldResult) => void;
  cardTitle: string;
  baseAmount: number;
}

export interface YieldResult {
  priceDrop: number;
  perkUpgrade: string | null;
  newAmount: number;
}

const PERKS = [
  'Free seat upgrade to 12A',
  'Complimentary airport lounge access',
  'Priority boarding included',
  'Free court-side towel & drink service',
  'Extra 15 min court time',
  'Waived cancellation fee',
  'Premium support concierge',
  'Double loyalty points',
];

export default function PulseYieldRadar({ onComplete, cardTitle, baseAmount }: PulseYieldRadarProps) {
  const [phase, setPhase] = useState<'scanning' | 'result'>('scanning');
  const [scanAngle, setScanAngle] = useState(0);
  const [blips, setBlips] = useState<{ angle: number; radius: number; intensity: number }[]>([]);
  const [result, setResult] = useState<YieldResult | null>(null);
  const rafRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);
  const SCAN_DURATION = 3000;

  useEffect(() => {
    startTimeRef.current = Date.now();

    const tick = () => {
      const elapsed = Date.now() - startTimeRef.current;
      const pct = Math.min(elapsed / SCAN_DURATION, 1);
      setScanAngle(pct * 720);

      if (Math.random() < 0.08 && blips.length < 5) {
        setBlips((prev) => [
          ...prev,
          {
            angle: Math.random() * 360,
            radius: 20 + Math.random() * 60,
            intensity: 0.5 + Math.random() * 0.5,
          },
        ]);
      }

      if (pct >= 1) {
        const priceDrop = Math.random() < 0.6 ? Math.round(Math.random() * 15 * 100) / 100 : 0;
        const perkUpgrade = Math.random() < 0.4 ? PERKS[Math.floor(Math.random() * PERKS.length)] : null;
        const newAmount = Math.max(0, baseAmount - priceDrop);
        const yieldResult: YieldResult = { priceDrop, perkUpgrade, newAmount };
        setResult(yieldResult);
        setPhase('result');
        setTimeout(() => onComplete(yieldResult), 1800);
        return;
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="flex flex-col items-center justify-center py-6">
      <AnimatePresence mode="wait">
        {phase === 'scanning' ? (
          <motion.div
            key="scanning"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex flex-col items-center"
          >
            {/* Radar */}
            <div className="relative w-48 h-48">
              {/* Rings */}
              {[0.3, 0.55, 0.8, 1].map((r) => (
                <div
                  key={r}
                  className="absolute rounded-full border border-cyan-400/15"
                  style={{ width: `${r * 100}%`, height: `${r * 100}%`, top: `${(1 - r) * 50}%`, left: `${(1 - r) * 50}%` }}
                />
              ))}
              {/* Crosshairs */}
              <div className="absolute top-1/2 left-0 right-0 h-px bg-cyan-400/10" />
              <div className="absolute left-1/2 top-0 bottom-0 w-px bg-cyan-400/10" />

              {/* Sweep */}
              <motion.div
                className="absolute inset-0"
                style={{
                  background: `conic-gradient(from 0deg, transparent 0deg, rgba(34,211,238,0.15) 40deg, transparent 80deg)`,
                  borderRadius: '50%',
                }}
                animate={{ rotate: scanAngle }}
                transition={{ duration: 0.05 }}
              />

              {/* Blips */}
              {blips.map((blip, i) => {
                const rad = (blip.angle * Math.PI) / 180;
                const x = 50 + Math.cos(rad) * blip.radius * 0.5;
                const y = 50 + Math.sin(rad) * blip.radius * 0.5;
                return (
                  <motion.div
                    key={i}
                    initial={{ scale: 0, opacity: 0 }}
                    animate={{ scale: 1, opacity: blip.intensity }}
                    className="absolute w-2 h-2 rounded-full bg-acid-green shadow-[0_0_8px_rgba(163,230,53,0.6)]"
                    style={{ left: `${x}%`, top: `${y}%`, transform: 'translate(-50%, -50%)' }}
                  />
                );
              })}

              {/* Center icon */}
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-10 h-10 rounded-xl bg-cyan-400/10 border border-cyan-400/30 flex items-center justify-center">
                <Radar className="w-5 h-5 text-cyan-400" />
              </div>
            </div>

            <motion.p
              animate={{ opacity: [0.4, 1, 0.4] }}
              transition={{ duration: 1, repeat: Infinity }}
              className="text-cyan-400 text-xs font-mono tracking-[0.25em] mt-6"
            >
              PULSE YIELD SCANNING...
            </motion.p>
            <p className="text-white/30 text-[10px] font-mono tracking-[0.2em] mt-1.5 text-center max-w-[200px]">
              Searching live price drops & perk upgrades for {cardTitle}
            </p>
          </motion.div>
        ) : (
          <motion.div
            key="result"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex flex-col items-center"
          >
            <motion.div
              initial={{ scale: 0, rotate: -180 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: 'spring', stiffness: 200, damping: 15 }}
              className="w-16 h-16 rounded-2xl bg-acid-green/10 border border-acid-green/30 flex items-center justify-center mb-4"
            >
              <Check className="w-8 h-8 text-acid-green" />
            </motion.div>

            {result && result.priceDrop > 0 ? (
              <>
                <div className="flex items-center gap-2 mb-2">
                  <TrendingDown className="w-4 h-4 text-acid-green" />
                  <p className="text-acid-green font-bold text-lg">
                    £{result.priceDrop.toFixed(2)} PRICE DROP FOUND
                  </p>
                </div>
                <p className="text-white/60 text-sm">
                  New price: <span className="text-acid-green font-bold">£{result.newAmount.toFixed(2)}</span>
                  <span className="text-white/30 ml-2 line-through">£{baseAmount.toFixed(2)}</span>
                </p>
              </>
            ) : (
              <p className="text-white/60 font-bold text-base mb-2">NO PRICE DROPS DETECTED</p>
            )}

            {result?.perkUpgrade && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="mt-3 flex items-center gap-2 px-4 py-2 rounded-xl bg-violet-500/10 border border-violet-500/20"
              >
                <Sparkles className="w-4 h-4 text-violet-400" />
                <span className="text-violet-400 text-sm font-medium">{result.perkUpgrade}</span>
              </motion.div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
