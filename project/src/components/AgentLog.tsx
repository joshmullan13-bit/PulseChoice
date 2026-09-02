import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Radar, Recycle, Plane, Salad, Radio } from 'lucide-react';
import { AGENT_MESSAGES, type AgentMessage } from '@/lib/predictive';

const agentIcons: Record<string, typeof Radar> = {
  'Court Sniper': Radar,
  'Capital Reclamation': Recycle,
  'Travel Radar': Plane,
  'Nutrition Sync': Salad,
};

const typeColors: Record<string, string> = {
  scan: 'text-cyan-400',
  alert: 'text-amber-400',
  execute: 'text-acid-green',
  sync: 'text-violet-400',
};

const typeBg: Record<string, string> = {
  scan: 'bg-cyan-400/10',
  alert: 'bg-amber-400/10',
  execute: 'bg-acid-green/10',
  sync: 'bg-violet-400/10',
};

export default function AgentLog() {
  const [messages, setMessages] = useState<AgentMessage[]>(AGENT_MESSAGES);

  useEffect(() => {
    const templates: Omit<AgentMessage, 'id' | 'timestamp'>[] = [
      { agent: 'Court Sniper', message: 'Venue scan cycle complete. 3 new slots detected.', type: 'scan' },
      { agent: 'Capital Reclamation', message: 'Subscription audit: 2 new inactive services found.', type: 'alert' },
      { agent: 'Travel Radar', message: 'Price watch: Edinburgh route trending -18%.', type: 'scan' },
      { agent: 'Nutrition Sync', message: 'Macro targets recalculated based on activity data.', type: 'sync' },
      { agent: 'Court Sniper', message: 'Auto-reservation window opening in 15 minutes.', type: 'alert' },
    ];

    const interval = setInterval(() => {
      const template = templates[Math.floor(Math.random() * templates.length)];
      const newMsg: AgentMessage = {
        ...template,
        id: `live-${Date.now()}`,
        timestamp: 'just now',
      };
      setMessages((prev) => [newMsg, ...prev].slice(0, 12));
    }, 6000);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Radio className="w-4 h-4 text-cyan-400" />
        <div>
          <h3 className="text-white font-bold text-base tracking-wide">Agent Communication Log</h3>
          <p className="text-white/40 text-xs font-mono tracking-[0.15em] mt-0.5">
            LIVE INTER-AGENT MESSAGES · REAL-TIME
          </p>
        </div>
      </div>

      <div className="bg-white/[0.025] backdrop-blur-xl border border-white/10 rounded-2xl p-3 space-y-1 max-h-96 overflow-y-auto">
        <AnimatePresence initial={false}>
          {messages.map((msg) => {
            const Icon = agentIcons[msg.agent] ?? Radio;
            return (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, height: 0, marginBottom: 0 }}
                animate={{ opacity: 1, height: 'auto', marginBottom: 4 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="flex items-start gap-2.5 p-2 rounded-lg hover:bg-white/5 transition-colors"
              >
                <div className={`w-7 h-7 rounded-lg ${typeBg[msg.type] ?? 'bg-white/5'} flex items-center justify-center shrink-0`}>
                  <Icon className={`w-3.5 h-3.5 ${typeColors[msg.type] ?? 'text-white/50'}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className={`text-[11px] font-mono font-bold ${typeColors[msg.type] ?? 'text-white/50'}`}>
                      {msg.agent}
                    </span>
                    <span className="text-white/20 text-[9px] font-mono">{msg.timestamp}</span>
                  </div>
                  <p className="text-white/60 text-xs leading-relaxed mt-0.5">{msg.message}</p>
                </div>
                <span className={`text-[8px] font-mono tracking-[0.2em] uppercase ${typeColors[msg.type] ?? 'text-white/30'} shrink-0 mt-1`}>
                  {msg.type}
                </span>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </div>
  );
}
