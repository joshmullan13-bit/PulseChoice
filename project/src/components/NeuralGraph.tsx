import { motion } from 'framer-motion';
import { Network } from 'lucide-react';

interface Node {
  id: number;
  x: number;
  y: number;
  label: string;
  color: string;
}

const nodes: Node[] = [
  { id: 0, x: 50, y: 15, label: 'CORE', color: '#00F0FF' },
  { id: 1, x: 20, y: 40, label: 'Agent 01', color: '#00FF66' },
  { id: 2, x: 80, y: 40, label: 'Agent 02', color: '#7000FF' },
  { id: 3, x: 15, y: 70, label: 'Agent 03', color: '#00F0FF' },
  { id: 4, x: 50, y: 55, label: 'Router', color: '#00FF66' },
  { id: 5, x: 85, y: 70, label: 'Agent 04', color: '#7000FF' },
  { id: 6, x: 50, y: 85, label: 'Output', color: '#00FF66' },
];

const edges: [number, number][] = [
  [0, 1], [0, 2], [0, 4],
  [1, 3], [1, 4],
  [2, 4], [2, 5],
  [3, 6], [4, 6], [5, 6],
];

export default function NeuralGraph() {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Network className="w-4 h-4 text-violet-400" />
        <div>
          <h3 className="text-white font-bold text-base">Neural Network Graph</h3>
          <p className="text-white/40 text-xs font-mono tracking-wider mt-0.5">
            LIVE SYNAPTIC PATHWAYS · 7 NODES · 10 CONNECTIONS
          </p>
        </div>
      </div>

      <div className="relative bg-[#0D0E15] border border-white/10 rounded-2xl p-4 overflow-hidden">
        <div className="absolute -top-16 -right-16 w-32 h-32 bg-violet-500/5 rounded-full blur-3xl" />

        <div className="relative w-full aspect-[4/3] max-w-[320px] mx-auto">
          {/* Edges */}
          <svg className="absolute inset-0 w-full h-full">
            {edges.map(([from, to], i) => {
              const n1 = nodes[from];
              const n2 = nodes[to];
              return (
                <g key={i}>
                  <line
                    x1={`${n1.x}%`}
                    y1={`${n1.y}%`}
                    x2={`${n2.x}%`}
                    y2={`${n2.y}%`}
                    stroke="rgba(255,255,255,0.08)"
                    strokeWidth="1"
                  />
                  {/* Animated pulse along edge */}
                  <motion.circle
                    r="2"
                    fill={n1.color}
                    initial={{ cx: `${n1.x}%`, cy: `${n1.y}%` }}
                    animate={{
                      cx: [`${n1.x}%`, `${n2.x}%`],
                      cy: [`${n1.y}%`, `${n2.y}%`],
                    }}
                    transition={{
                      duration: 1.5 + i * 0.2,
                      repeat: Infinity,
                      delay: i * 0.3,
                      ease: 'linear',
                    }}
                  />
                </g>
              );
            })}
          </svg>

          {/* Nodes */}
          {nodes.map((node, i) => (
            <motion.div
              key={node.id}
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: i * 0.1, type: 'spring', stiffness: 200 }}
              className="absolute -translate-x-1/2 -translate-y-1/2"
              style={{ left: `${node.x}%`, top: `${node.y}%` }}
            >
              {/* Pulse */}
              <motion.div
                className="absolute -inset-2 rounded-full"
                style={{ backgroundColor: node.color, opacity: 0.15 }}
                animate={{ scale: [1, 1.5], opacity: [0.2, 0] }}
                transition={{ duration: 2, repeat: Infinity, delay: i * 0.2 }}
              />
              {/* Node */}
              <div
                className="relative w-7 h-7 rounded-full flex items-center justify-center"
                style={{
                  backgroundColor: `${node.color}20`,
                  border: `1px solid ${node.color}40`,
                  boxShadow: `0 0 10px ${node.color}30`,
                }}
              >
                <div
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: node.color }}
                />
              </div>
              {/* Label */}
              <span className="absolute top-8 left-1/2 -translate-x-1/2 whitespace-nowrap text-[8px] font-mono text-white/40">
                {node.label}
              </span>
            </motion.div>
          ))}
        </div>

        {/* Legend */}
        <div className="mt-3 flex items-center justify-center gap-4">
          <div className="flex items-center gap-1.5">
            <div className="w-2 h-2 rounded-full bg-cyan-400" />
            <span className="text-white/30 text-[9px] font-mono tracking-widest">SCANNING</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-2 h-2 rounded-full bg-acid-green" />
            <span className="text-white/30 text-[9px] font-mono tracking-widest">ACTIVE</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-2 h-2 rounded-full bg-violet-500" />
            <span className="text-white/30 text-[9px] font-mono tracking-widest">PROCESSING</span>
          </div>
        </div>
      </div>
    </div>
  );
}
