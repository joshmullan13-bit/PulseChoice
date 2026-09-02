import { motion } from 'framer-motion';
import { Leaf, Wind, TreePine, Battery, Trash2 } from 'lucide-react';
import { CARBON_METRICS } from '@/lib/predictive';

const iconMap: Record<string, typeof Leaf> = {
  'CO₂ Saved (Auto-Commute)': Wind,
  'Trees Equivalent': TreePine,
  'Energy Reclaimed': Battery,
  'Waste Prevented': Trash2,
};

const colors = ['text-acid-green', 'text-cyan-400', 'text-violet-400', 'text-amber-400'];

export default function CarbonImpact() {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Leaf className="w-4 h-4 text-acid-green" />
        <div>
          <h3 className="text-white font-bold text-base">Carbon Impact</h3>
          <p className="text-white/40 text-xs font-mono tracking-wider mt-0.5">
            AUTONOMOUS ENVIRONMENTAL FOOTPRINT
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {CARBON_METRICS.map((metric, i) => {
          const Icon = iconMap[metric.label] ?? Leaf;
          const pct = (metric.value / metric.max) * 100;
          return (
            <motion.div
              key={metric.label}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: i * 0.1 }}
              className="relative bg-[#0D0E15] border border-acid-green/10 rounded-2xl p-4 overflow-hidden"
            >
              <div className="absolute -top-8 -right-8 w-24 h-24 bg-acid-green/5 rounded-full blur-2xl" />
              <div className="relative">
                <Icon className={`w-5 h-5 ${colors[i]} mb-2`} />
                <p className="text-white font-bold text-xl">
                  {metric.value}
                  <span className="text-white/40 text-xs font-mono ml-1">{metric.unit}</span>
                </p>
                <p className="text-white/40 text-[10px] font-mono tracking-wider mt-0.5 mb-2">
                  {metric.label.toUpperCase()}
                </p>
                <div className="h-1 bg-white/5 rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${pct}%` }}
                    transition={{ delay: i * 0.1 + 0.3, duration: 0.8 }}
                    className="h-full bg-gradient-to-r from-acid-green/40 to-acid-green rounded-full"
                  />
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Total impact badge */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="relative bg-gradient-to-r from-acid-green/10 to-cyan-400/5 border border-acid-green/20 rounded-2xl p-4 overflow-hidden"
      >
        <div className="absolute -top-12 -right-12 w-32 h-32 bg-acid-green/10 rounded-full blur-3xl" />
        <div className="relative flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-acid-green/20 border border-acid-green/30 flex items-center justify-center">
              <Leaf className="w-5 h-5 text-acid-green" />
            </div>
            <div>
              <p className="text-white font-semibold text-sm">Net Positive Impact</p>
              <p className="text-white/40 text-xs font-mono">Equivalent to 7 trees planted</p>
            </div>
          </div>
          <p className="text-acid-green font-bold text-2xl">+142</p>
        </div>
      </motion.div>
    </div>
  );
}
