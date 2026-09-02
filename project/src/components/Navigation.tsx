import { motion } from 'framer-motion';
import { LayoutGrid, Cpu, Wallet, User } from 'lucide-react';

export type TabId = 'canvas' | 'automations' | 'wallet' | 'profile';

interface NavigationProps {
  activeTab: TabId;
  onTabChange: (tab: TabId) => void;
}

const tabs: { id: TabId; label: string; icon: typeof LayoutGrid }[] = [
  { id: 'canvas', label: 'CANVAS', icon: LayoutGrid },
  { id: 'automations', label: 'AUTOMATIONS', icon: Cpu },
  { id: 'wallet', label: 'WALLET', icon: Wallet },
  { id: 'profile', label: 'PROFILE', icon: User },
];

export default function Navigation({ activeTab, onTabChange }: NavigationProps) {
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 px-4 pb-4 pt-2">
      <div className="max-w-2xl mx-auto">
        <div className="relative bg-white/[0.04] backdrop-blur-2xl border border-white/10 rounded-2xl shadow-2xl shadow-black/50 overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-cyan-400/30 to-transparent" />
          <div className="grid grid-cols-4 gap-1 p-2">
            {tabs.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => onTabChange(tab.id)}
                  className="relative flex flex-col items-center gap-1 py-2.5 px-2 rounded-xl transition-colors"
                >
                  {isActive && (
                    <motion.div
                      layoutId="nav-active"
                      className="absolute inset-0 rounded-xl bg-gradient-to-b from-cyan-400/15 to-violet-600/10 border border-cyan-400/30 shadow-[0_0_20px_rgba(34,211,238,0.1)]"
                      transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                    />
                  )}
                  <tab.icon
                    className={`w-5 h-5 relative z-10 transition-colors ${
                      isActive ? 'text-cyan-400' : 'text-white/40'
                    }`}
                  />
                  <span
                    className={`text-[9px] font-mono tracking-[0.2em] relative z-10 transition-colors ${
                      isActive ? 'text-cyan-400 font-semibold' : 'text-white/40'
                    }`}
                  >
                    {tab.label}
                  </span>
                  {isActive && (
                    <motion.div
                      className="absolute -bottom-0.5 w-1 h-1 rounded-full bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.6)]"
                      layoutId="nav-dot"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </nav>
  );
}
