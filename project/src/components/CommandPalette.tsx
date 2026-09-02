import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Zap, Cpu, Wallet, User, ArrowRight, CornerDownLeft } from 'lucide-react';
import type { TabId } from './Navigation';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (tab: TabId) => void;
  onExecuteFirstCard: () => void;
  onTogglePro: () => void;
}

interface Command {
  id: string;
  label: string;
  description: string;
  icon: typeof Search;
  action: () => void;
  shortcut?: string;
}

export default function CommandPalette({
  open,
  onClose,
  onNavigate,
  onExecuteFirstCard,
  onTogglePro,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const commands: Command[] = [
    {
      id: 'go-canvas',
      label: 'Go to Canvas',
      description: 'View daily intent stream',
      icon: Zap,
      action: () => onNavigate('canvas'),
      shortcut: '1',
    },
    {
      id: 'go-automations',
      label: 'Go to Automations',
      description: 'Manage background agents',
      icon: Cpu,
      action: () => onNavigate('automations'),
      shortcut: '2',
    },
    {
      id: 'go-wallet',
      label: 'Go to Wallet',
      description: 'View savings & activity',
      icon: Wallet,
      action: () => onNavigate('wallet'),
      shortcut: '3',
    },
    {
      id: 'go-profile',
      label: 'Go to Neural Profile',
      description: 'View preferences & Pro mode',
      icon: User,
      action: () => onNavigate('profile'),
      shortcut: '4',
    },
    {
      id: 'exec-first',
      label: 'Execute Top Intent Node',
      description: 'Run the highest-priority action now',
      icon: Zap,
      action: onExecuteFirstCard,
    },
    {
      id: 'toggle-pro',
      label: 'Toggle Pro Mode',
      description: 'Enable/disable AETHER Pro (£4.99/mo)',
      icon: ArrowRight,
      action: onTogglePro,
    },
  ];

  const filtered = commands.filter((c) =>
    c.label.toLowerCase().includes(query.toLowerCase()) ||
    c.description.toLowerCase().includes(query.toLowerCase())
  );

  useEffect(() => {
    if (open) {
      setQuery('');
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [open]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((i) => Math.min(i + 1, filtered.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filtered[selectedIndex]) {
        filtered[selectedIndex].action();
        onClose();
      }
    } else if (e.key === 'Escape') {
      onClose();
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[60] flex items-start justify-center pt-[15vh] px-4 bg-black/70 backdrop-blur-md"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.95, y: -10, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.95, y: -10, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 400, damping: 30 }}
            className="w-full max-w-lg bg-white/[0.04] backdrop-blur-2xl border border-cyan-400/20 rounded-2xl overflow-hidden shadow-2xl shadow-cyan-500/10"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-cyan-400/60 to-transparent" />

            {/* Search input */}
            <div className="flex items-center gap-3 px-4 py-3.5 border-b border-white/5">
              <Search className="w-4 h-4 text-cyan-400/60" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Type a command or search..."
                className="flex-1 bg-transparent text-white text-sm placeholder-white/30 outline-none"
              />
              <kbd className="text-[10px] font-mono text-white/30 bg-white/5 px-2 py-1 rounded border border-white/10">
                ESC
              </kbd>
            </div>

            {/* Results */}
            <div className="max-h-80 overflow-y-auto p-2">
              {filtered.length === 0 ? (
                <p className="text-white/30 text-sm text-center py-6 font-mono">No commands found</p>
              ) : (
                filtered.map((cmd, i) => (
                  <button
                    key={cmd.id}
                    onClick={() => {
                      cmd.action();
                      onClose();
                    }}
                    onMouseEnter={() => setSelectedIndex(i)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-colors text-left ${
                      i === selectedIndex ? 'bg-cyan-400/10 border border-cyan-400/20' : 'border border-transparent'
                    }`}
                  >
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                      i === selectedIndex ? 'bg-cyan-400/20' : 'bg-white/5'
                    }`}>
                      <cmd.icon className={`w-4 h-4 ${i === selectedIndex ? 'text-cyan-400' : 'text-white/50'}`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm font-medium ${i === selectedIndex ? 'text-white' : 'text-white/70'}`}>
                        {cmd.label}
                      </p>
                      <p className="text-white/30 text-xs truncate">{cmd.description}</p>
                    </div>
                    {cmd.shortcut && (
                      <kbd className="text-[10px] font-mono text-white/30 bg-white/5 px-1.5 py-0.5 rounded">
                        {cmd.shortcut}
                      </kbd>
                    )}
                    {i === selectedIndex && (
                      <CornerDownLeft className="w-3.5 h-3.5 text-cyan-400/60 shrink-0" />
                    )}
                  </button>
                ))
              )}
            </div>

            {/* Footer */}
            <div className="px-4 py-2 border-t border-white/5 flex items-center justify-between">
              <span className="text-white/20 text-[10px] font-mono tracking-[0.2em]">
                AETHER NEURAL COMMAND
              </span>
              <div className="flex items-center gap-2">
                <kbd className="text-[10px] font-mono text-white/30 bg-white/5 px-1.5 py-0.5 rounded">↑↓</kbd>
                <span className="text-white/20 text-[10px]">navigate</span>
                <kbd className="text-[10px] font-mono text-white/30 bg-white/5 px-1.5 py-0.5 rounded">↵</kbd>
                <span className="text-white/20 text-[10px]">select</span>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
