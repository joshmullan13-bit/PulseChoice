import { motion } from 'framer-motion';
import { Atom } from 'lucide-react';
import { QUANTUM_CHOICES } from '@/lib/predictive';

export default function QuantumDecision() {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Atom className="w-4 h-4 text-cyan-400" />
        <div>
          <h3 className="text-white font-bold text-base">Quantum Decision Matrix</h3>
          <p className="text-white/40 text-xs font-mono tracking-wider mt-0.5">
            SUPERPOSITION ANALYSIS · NEXT ACTION
          </p>
        </div>
      </div>

      <div className="relative bg-[#0D0E15] border border-cyan-400/15 rounded-2xl p-5 overflow-hidden">
        <div className="absolute -top-16 -right-16 w-40 h-40 bg-cyan-400/5 rounded-full blur-3xl" />

        {/* Quantum visualization */}
        <div className="relative flex items-center justify-center mb-5">
          <div className="relative w-40 h-40">
            {/* Outer rings */}
            {[0, 1, 2].map((ring) => (
              <motion.div
                key={ring}
                className="absolute rounded-full border border-cyan-400/20"
                style={{
                  inset: `${ring * 12}%`,
                }}
                animate={{ rotate: ring % 2 === 0 ? 360 : -360 }}
                transition={{ duration: 10 + ring * 5, repeat: Infinity, ease: 'linear' }}
              />
            ))}

            {/* Probability arcs */}
            <svg className="absolute inset-0 w-full h-full -rotate-90" viewBox="0 0 160 160">
              {QUANTUM_CHOICES.map((choice, i) => {
                const startAngle = i * 120;
                const arcLength = (choice.probability / 100) * 120;
                return (
                  <motion.circle
                    key={choice.id}
                    cx="80"
                    cy="80"
                    r="60"
                    fill="none"
                    stroke={choice.color}
                    strokeWidth="4"
                    strokeLinecap="round"
                    strokeDasharray={`${(arcLength / 360) * 377} 377`}
                    initial={{ strokeDashoffset: 377, opacity: 0 }}
                    animate={{ strokeDashoffset: 0, opacity: 0.8 }}
                    transition={{ delay: i * 0.2, duration: 1 }}
                    style={{
                      transform: `rotate(${startAngle}deg)`,
                      transformOrigin: 'center',
                    }}
                  />
                );
              })}
            </svg>

            {/* Center */}
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="text-center">
                <motion.div
                  animate={{ scale: [1, 1.1, 1] }}
                  transition={{ duration: 2, repeat: Infinity }}
                  className="w-12 h-12 rounded-full bg-gradient-to-br from-cyan-400/20 to-violet-600/20 border border-cyan-400/30 flex items-center justify-center mx-auto"
                >
                  <Atom className="w-6 h-6 text-cyan-400" />
                </motion.div>
                <p className="text-white/40 text-[9px] font-mono tracking-widest mt-1">SUPERPOSED</p>
              </div>
            </div>
          </div>
        </div>

        {/* Probability breakdown */}
        <div className="relative space-y-2.5">
          {QUANTUM_CHOICES.map((choice, i) => (
            <motion.div
              key={choice.id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.3 + i * 0.1 }}
              className="flex items-center gap-3"
            >
              <div
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: choice.color, boxShadow: `0 0 8px ${choice.color}` }}
              />
              <span className="text-white/70 text-sm flex-1">{choice.label}</span>
              <div className="flex items-center gap-2">
                <div className="w-24 h-1.5 bg-white/5 rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${choice.probability}%` }}
                    transition={{ delay: 0.5 + i * 0.1, duration: 0.8 }}
                    className="h-full rounded-full"
                    style={{ backgroundColor: choice.color }}
                  />
                </div>
                <span className="text-white font-bold text-sm w-8 text-right" style={{ color: choice.color }}>
                  {choice.probability}%
                </span>
              </div>
            </motion.div>
          ))}
        </div>

        <p className="relative text-white/30 text-[10px] font-mono tracking-wider text-center mt-4">
          COLLAPSES ON USER OBSERVATION
        </p>
      </div>
    </div>
  );
}
