import { motion } from 'framer-motion';
import { TrendingUp, Plane, Layers, Moon, Brain } from 'lucide-react';
import { PREDICTIVE_INSIGHTS } from '@/lib/predictive';

const iconMap: Record<string, typeof TrendingUp> = {
  TrendingUp,
  Plane,
  Layers,
  Moon,
};

export default function PredictiveInsights() {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Brain className="w-4 h-4 text-violet-400" />
        <div>
          <h3 className="text-white font-bold text-base">Predictive Insights</h3>
          <p className="text-white/40 text-xs font-mono tracking-wider mt-0.5">
            NEURAL FORECAST · PATTERN RECOGNITION ACTIVE
          </p>
        </div>
      </div>

      <div className="space-y-3">
        {PREDICTIVE_INSIGHTS.map((insight, i) => {
          const Icon = iconMap[insight.icon] ?? TrendingUp;
          return (
            <motion.div
              key={insight.id}
              initial={{ opacity: 0, x: -15 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.1 }}
              className="relative bg-[#0D0E15] border border-violet-500/15 rounded-2xl p-4 overflow-hidden"
            >
              <div className="absolute -top-10 -right-10 w-28 h-28 bg-violet-500/5 rounded-full blur-2xl" />
              <div className="relative">
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-lg bg-violet-500/15 border border-violet-500/20 flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4 text-violet-400" />
                    </div>
                    <h4 className="text-white font-semibold text-sm">{insight.title}</h4>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-violet-400 font-bold text-lg leading-none">
                      {insight.probability}%
                    </p>
                    <p className="text-white/30 text-[9px] font-mono tracking-widest mt-0.5">
                      CONFIDENCE
                    </p>
                  </div>
                </div>

                <p className="text-white/50 text-xs leading-relaxed mb-3">{insight.description}</p>

                {/* Probability bar */}
                <div className="flex items-center gap-2">
                  <div className="flex-1 h-1.5 bg-white/5 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${insight.probability}%` }}
                      transition={{ delay: i * 0.1 + 0.3, duration: 0.8, ease: 'easeOut' }}
                      className="h-full bg-gradient-to-r from-violet-500/50 to-violet-400 rounded-full"
                    />
                  </div>
                  <span className="text-white/30 text-[10px] font-mono shrink-0">
                    {insight.timeframe}
                  </span>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
