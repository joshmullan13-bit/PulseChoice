import { motion } from 'framer-motion';

export function SkeletonCard() {
  return (
    <div className="relative bg-white/[0.025] backdrop-blur-xl border border-white/10 rounded-2xl p-5 overflow-hidden">
      <div className="flex items-start gap-3 mb-3">
        <div className="w-11 h-11 rounded-xl bg-white/5 shrink-0" />
        <div className="flex-1 space-y-2">
          <div className="h-3 w-3/4 rounded-lg bg-white/5" />
          <div className="h-2.5 w-1/2 rounded-lg bg-white/5" />
        </div>
      </div>
      <div className="space-y-2 mb-4">
        <div className="h-3 w-full rounded-lg bg-white/5" />
        <div className="h-3 w-5/6 rounded-lg bg-white/5" />
      </div>
      <div className="h-11 rounded-xl bg-white/5" />
      <ShimmerOverlay />
    </div>
  );
}

export function SkeletonMetric() {
  return (
    <div className="relative bg-white/[0.025] backdrop-blur-xl border border-white/10 rounded-2xl p-4 overflow-hidden">
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <div className="h-2.5 w-24 rounded-lg bg-white/5" />
          <div className="h-6 w-20 rounded-lg bg-white/5" />
        </div>
        <div className="w-12 h-12 rounded-xl bg-white/5" />
      </div>
      <ShimmerOverlay />
    </div>
  );
}

export function SkeletonAgent() {
  return (
    <div className="relative bg-white/[0.025] backdrop-blur-xl border border-white/10 rounded-2xl p-4 overflow-hidden">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 flex-1">
          <div className="w-10 h-10 rounded-xl bg-white/5 shrink-0" />
          <div className="space-y-2 flex-1">
            <div className="h-3 w-2/3 rounded-lg bg-white/5" />
            <div className="h-2.5 w-1/2 rounded-lg bg-white/5" />
          </div>
        </div>
        <div className="w-12 h-7 rounded-full bg-white/5" />
      </div>
      <ShimmerOverlay />
    </div>
  );
}

function ShimmerOverlay() {
  return (
    <motion.div
      className="absolute inset-0 pointer-events-none"
      style={{
        background: 'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.03) 50%, transparent 100%)',
      }}
      animate={{ x: ['-100%', '100%'] }}
      transition={{ duration: 1.5, repeat: Infinity, ease: 'linear' }}
    />
  );
}
