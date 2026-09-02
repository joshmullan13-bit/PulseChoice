import { motion } from 'framer-motion';
import { Cpu, Plus, Radar, Recycle, Plane, Salad } from 'lucide-react';
import type { Agent } from '@/lib/types';

interface AutomationsProps {
  agents: Agent[];
  onToggle: (agent: Agent) => void;
}

const agentIcons: Record<string, typeof Cpu> = {
  court_sniper: Radar,
  capital_reclamation: Recycle,
  travel_radar: Plane,
  nutrition_sync: Salad,
};

export default function Automations({ agents, onToggle }: AutomationsProps) {
  return (
    <div className="space-y-4 pt-2">
      <div>
        <h2 className="text-white font-bold text-lg tracking-wide">Background Agents</h2>
        <p className="text-white/40 text-xs font-mono tracking-[0.15em] mt-0.5">
          {agents.filter((a) => a.is_active).length} ACTIVE · {agents.length} TOTAL NODES
        </p>
      </div>

      {/* Agent cards */}
      <div className="space-y-3">
        {agents.map((agent, i) => {
          const Icon = agentIcons[agent.agent_key] ?? Cpu;
          const active = agent.is_active;
          return (
            <motion.div
              key={agent.id}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.08 }}
              className="relative bg-white/[0.025] backdrop-blur-xl border border-white/10 rounded-2xl p-4 overflow-hidden"
            >
              {active && (
                <div className="absolute -top-10 -right-10 w-24 h-24 bg-acid-green/5 rounded-full blur-2xl" />
              )}
              <div className="relative flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                      active
                        ? 'bg-acid-green/15 border border-acid-green/30'
                        : 'bg-white/5 border border-white/10'
                    }`}
                  >
                    <Icon className={`w-5 h-5 ${active ? 'text-acid-green' : 'text-white/40'}`} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-white font-semibold text-sm truncate">
                      {agent.name}
                    </p>
                    <p
                      className={`text-[11px] font-mono truncate mt-0.5 ${
                        active ? 'text-acid-green/70' : 'text-white/30'
                      }`}
                    >
                      {active ? agent.detail : 'STANDBY'}
                    </p>
                  </div>
                </div>

                {/* Toggle */}
                <button
                  onClick={() => onToggle(agent)}
                  className={`relative w-12 h-7 rounded-full transition-colors shrink-0 active:scale-95 ${
                    active ? 'bg-acid-green/30' : 'bg-white/10'
                  }`}
                >
                  <motion.div
                    layout
                    transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                    className={`absolute top-1 w-5 h-5 rounded-full ${
                      active
                        ? 'left-6 bg-acid-green shadow-[0_0_10px_rgba(163,230,53,0.4)]'
                        : 'left-1 bg-white/40'
                    }`}
                  />
                </button>
              </div>

              {/* Status bar */}
              {active && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="relative mt-3 flex items-center gap-2"
                >
                  <div className="flex-1 h-1 bg-white/5 rounded-full overflow-hidden">
                    <motion.div
                      className="h-full bg-gradient-to-r from-acid-green/50 to-acid-green rounded-full"
                      animate={{ x: ['-100%', '100%'] }}
                      transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
                      style={{ width: '50%' }}
                    />
                  </div>
                  <span className="text-acid-green/60 text-[9px] font-mono tracking-[0.2em]">
                    SCANNING
                  </span>
                </motion.div>
              )}
            </motion.div>
          );
        })}
      </div>

      {/* Add custom agent */}
      <button className="w-full border border-dashed border-white/15 rounded-2xl py-4 flex items-center justify-center gap-2 text-white/40 hover:text-white/70 hover:border-white/30 active:scale-[0.98] transition-all">
        <Plus className="w-4 h-4" />
        <span className="text-xs font-mono tracking-[0.2em]">ADD CUSTOM AGENT NODE</span>
      </button>
    </div>
  );
}
