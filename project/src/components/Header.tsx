import { motion } from 'framer-motion';
import { MapPin, CloudSun, HeartPulse, Wallet, LogOut, Bell } from 'lucide-react';
import NeuralPulse from './NeuralPulse';

interface HeaderProps {
  proMode: boolean;
  onProClick: () => void;
  onSignOut: () => void;
  userEmail: string;
  onNotifClick: () => void;
  unreadCount: number;
}

const telemetryItems = [
  { icon: MapPin, label: 'London, UK', value: '51.5074°N' },
  { icon: CloudSun, label: '28°C Clear', value: 'Micro-Climate' },
  { icon: HeartPulse, label: 'Biometric: 72 BPM', value: 'Optimal' },
  { icon: Wallet, label: 'Wallet Balance', value: '£1,248.30' },
];

export default function Header({ proMode, onProClick, onSignOut, userEmail, onNotifClick, unreadCount }: HeaderProps) {
  return (
    <header className="sticky top-0 z-40">
      <div className="bg-[#050505]/70 backdrop-blur-2xl border-b border-white/5">
        <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-cyan-400/20 to-transparent" />
        <div className="max-w-7xl mx-auto px-4 py-2.5 flex items-center justify-between gap-4">
          {/* Logo */}
          <div className="flex items-center gap-2.5 shrink-0">
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              className="relative"
            >
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-400 to-violet-600 flex items-center justify-center">
                <span className="text-black font-bold text-sm">Æ</span>
              </div>
              <motion.div
                className="absolute inset-0 rounded-lg bg-cyan-400/30 blur-md -z-10"
                animate={{ opacity: [0.3, 0.6, 0.3] }}
                transition={{ duration: 2, repeat: Infinity }}
              />
            </motion.div>
            <div className="hidden sm:block">
              <h1 className="text-white font-bold text-sm tracking-[0.2em]">AETHER</h1>
              <p className="text-cyan-400/50 text-[10px] font-mono tracking-[0.3em]">
                v3.0 // NEURAL ENGINE
              </p>
            </div>
          </div>

          {/* Neural pulse waveform */}
          <div className="hidden md:block shrink-0">
            <NeuralPulse />
          </div>

          {/* Telemetry ticker */}
          <div className="flex-1 overflow-hidden">
            <div className="flex gap-6 animate-marquee whitespace-nowrap">
              {[...telemetryItems, ...telemetryItems].map((item, i) => (
                <div key={i} className="flex items-center gap-2 shrink-0">
                  <item.icon className="w-3.5 h-3.5 text-cyan-400/60" />
                  <span className="text-white/40 text-xs font-mono">{item.label}</span>
                  <span className="text-cyan-400/80 text-xs font-mono font-semibold">
                    {item.value}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* User + Notifications + Pro */}
          <div className="flex items-center gap-2 shrink-0">
            <span className="hidden lg:block text-white/30 text-[10px] font-mono max-w-[120px] truncate">
              {userEmail}
            </span>
            {/* Notification bell */}
            <button
              onClick={onNotifClick}
              className="relative w-8 h-8 rounded-full bg-white/5 hover:bg-cyan-500/20 flex items-center justify-center transition-all hover:shadow-[0_0_15px_rgba(34,211,238,0.15)]"
              title="Notifications"
            >
              <Bell className="w-3.5 h-3.5 text-white/40 hover:text-cyan-400" />
              {unreadCount > 0 && (
                <motion.span
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="absolute -top-0.5 -right-0.5 min-w-[14px] h-3.5 px-1 rounded-full bg-cyan-400 text-black text-[8px] font-bold flex items-center justify-center"
                >
                  {unreadCount > 9 ? '9+' : unreadCount}
                </motion.span>
              )}
            </button>
            <button
              onClick={onSignOut}
              className="w-8 h-8 rounded-full bg-white/5 hover:bg-red-500/20 flex items-center justify-center transition-all hover:shadow-[0_0_15px_rgba(239,68,68,0.15)]"
              title="Sign out"
            >
              <LogOut className="w-3.5 h-3.5 text-white/40 hover:text-red-400" />
            </button>
            <button onClick={onProClick} className="cursor-pointer">
              {proMode ? (
                <div className="px-3 py-1 rounded-full bg-gradient-to-r from-acid-green/20 to-cyan-400/20 border border-acid-green/40 shadow-[0_0_15px_rgba(163,230,53,0.15)]">
                  <span className="text-acid-green text-[10px] font-mono font-bold tracking-[0.2em]">
                    PRO ACTIVE
                  </span>
                </div>
              ) : (
                <div className="px-3 py-1 rounded-full bg-white/5 border border-white/10 hover:border-violet-400/40 transition-colors">
                  <span className="text-white/40 text-[10px] font-mono tracking-[0.2em]">
                    FREE TIER
                  </span>
                </div>
              )}
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
