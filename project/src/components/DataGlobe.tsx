import { motion } from 'framer-motion';
import { Globe } from 'lucide-react';

interface DataPoint {
  label: string;
  x: number;
  y: number;
  value: string;
  color: string;
}

const dataPoints: DataPoint[] = [
  { label: 'London', x: 48, y: 35, value: '12 venues', color: '#00F0FF' },
  { label: 'Alicante', x: 47, y: 52, value: '£38 flight', color: '#7000FF' },
  { label: 'Lisbon', x: 43, y: 55, value: '62% drop', color: '#00FF66' },
  { label: 'Edinburgh', x: 47, y: 28, value: '-18%', color: '#00F0FF' },
  { label: 'New York', x: 25, y: 38, value: 'synced', color: '#7000FF' },
  { label: 'Tokyo', x: 82, y: 40, value: 'monitoring', color: '#00FF66' },
];

export default function DataGlobe() {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Globe className="w-4 h-4 text-cyan-400" />
        <div>
          <h3 className="text-white font-bold text-base">Holographic Data Globe</h3>
          <p className="text-white/40 text-xs font-mono tracking-wider mt-0.5">
            GLOBAL NEURAL NETWORK · REAL-TIME NODES
          </p>
        </div>
      </div>

      <div className="relative bg-[#0D0E15] border border-white/10 rounded-2xl p-6 overflow-hidden">
        <div className="absolute -top-20 left-1/2 -translate-x-1/2 w-48 h-48 bg-cyan-400/5 rounded-full blur-3xl" />

        {/* Globe */}
        <div className="relative w-full aspect-square max-w-[280px] mx-auto">
          {/* Sphere */}
          <motion.div
            className="absolute inset-0 rounded-full border-2 border-cyan-400/20"
            animate={{ rotate: 360 }}
            transition={{ duration: 60, repeat: Infinity, ease: 'linear' }}
            style={{
              background: 'radial-gradient(circle at 35% 35%, rgba(0,240,255,0.08) 0%, rgba(8,8,12,0.8) 70%)',
            }}
          >
            {/* Latitude lines */}
            {[20, 40, 60, 80].map((h) => (
              <div
                key={h}
                className="absolute left-0 right-0 border-t border-cyan-400/10"
                style={{ top: `${h}%` }}
              />
            ))}
            {/* Longitude lines */}
            {[20, 40, 60, 80].map((w) => (
              <div
                key={w}
                className="absolute top-0 bottom-0 border-l border-cyan-400/10"
                style={{ left: `${w}%` }}
              />
            ))}
          </motion.div>

          {/* Orbiting ring */}
          <motion.div
            className="absolute inset-0 rounded-full border border-violet-500/20"
            animate={{ rotate: -360 }}
            transition={{ duration: 30, repeat: Infinity, ease: 'linear' }}
            style={{ transform: 'rotateX(75deg)' }}
          />

          {/* Data points */}
          {dataPoints.map((point, i) => (
            <div key={point.label} className="absolute" style={{ left: `${point.x}%`, top: `${point.y}%` }}>
              <motion.div
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: i * 0.15, type: 'spring', stiffness: 200 }}
                className="relative"
              >
                {/* Pulse ring */}
                <motion.div
                  className="absolute -inset-2 rounded-full"
                  style={{ backgroundColor: point.color, opacity: 0.2 }}
                  animate={{ scale: [1, 2], opacity: [0.3, 0] }}
                  transition={{ duration: 2, repeat: Infinity, delay: i * 0.3 }}
                />
                {/* Dot */}
                <div
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: point.color, boxShadow: `0 0 8px ${point.color}` }}
                />
                {/* Label */}
                <div className="absolute left-3 top-1/2 -translate-y-1/2 whitespace-nowrap">
                  <span className="text-white/60 text-[9px] font-mono">{point.label}</span>
                  <span className="text-white/30 text-[9px] font-mono ml-1">{point.value}</span>
                </div>
              </motion.div>
            </div>
          ))}

          {/* Center crosshair */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
            <motion.div
              animate={{ opacity: [0.3, 0.8, 0.3] }}
              transition={{ duration: 2, repeat: Infinity }}
              className="w-1 h-1 rounded-full bg-cyan-400"
            />
          </div>
        </div>

        {/* Stats */}
        <div className="mt-4 grid grid-cols-3 gap-2">
          <div className="text-center">
            <p className="text-cyan-400 font-bold text-lg">6</p>
            <p className="text-white/30 text-[9px] font-mono tracking-widest">ACTIVE NODES</p>
          </div>
          <div className="text-center">
            <p className="text-acid-green font-bold text-lg">14</p>
            <p className="text-white/30 text-[9px] font-mono tracking-widest">REGIONS</p>
          </div>
          <div className="text-center">
            <p className="text-violet-400 font-bold text-lg">99.9%</p>
            <p className="text-white/30 text-[9px] font-mono tracking-widest">UPTIME</p>
          </div>
        </div>
      </div>
    </div>
  );
}
