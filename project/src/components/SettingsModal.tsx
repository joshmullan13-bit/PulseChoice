import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Settings, X, User, Vibrate, Volume2, Trash2, Check, Mail, Loader2 } from 'lucide-react';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  userEmail: string;
  onClearCache: () => void;
  onProfileUpdate: (email: string) => void;
}

export default function SettingsModal({ open, onClose, userEmail, onClearCache, onProfileUpdate }: SettingsModalProps) {
  const [email, setEmail] = useState(userEmail);
  const [haptics, setHaptics] = useState(() => loadPref('aether_haptics', true));
  const [sound, setSound] = useState(() => loadPref('aether_sound', false));
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSaved, setProfileSaved] = useState(false);
  const [cacheCleared, setCacheCleared] = useState(false);

  const toggleHaptics = () => {
    const next = !haptics;
    setHaptics(next);
    savePref('aether_haptics', next);
    if (next && 'vibrate' in navigator) navigator.vibrate(50);
  };

  const toggleSound = () => {
    const next = !sound;
    setSound(next);
    savePref('aether_sound', next);
  };

  const handleSaveProfile = () => {
    if (!email.trim() || !email.includes('@')) return;
    setSavingProfile(true);
    setTimeout(() => {
      setSavingProfile(false);
      setProfileSaved(true);
      onProfileUpdate(email);
      setTimeout(() => setProfileSaved(false), 2000);
    }, 600);
  };

  const handleClearCache = () => {
    onClearCache();
    setCacheCleared(true);
    setTimeout(() => setCacheCleared(false), 2000);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[65] flex items-center justify-center p-4 bg-black/80 backdrop-blur-xl"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.9, y: 30, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.9, y: 30, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 25 }}
            className="w-full max-w-sm bg-white/[0.04] backdrop-blur-2xl border border-cyan-400/20 rounded-3xl overflow-hidden shadow-2xl max-h-[85vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-cyan-400/60 to-transparent" />

            <button
              onClick={onClose}
              className="absolute top-4 right-4 z-10 w-8 h-8 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center transition-colors"
            >
              <X className="w-4 h-4 text-white/50" />
            </button>

            <div className="p-6">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 rounded-xl bg-cyan-400/10 border border-cyan-400/20 flex items-center justify-center">
                  <Settings className="w-5 h-5 text-cyan-400" />
                </div>
                <div>
                  <h2 className="text-white font-bold text-base">Settings</h2>
                  <p className="text-white/40 text-[10px] font-mono tracking-[0.2em]">APP PREFERENCES & DATA</p>
                </div>
              </div>

              {/* Profile edit */}
              <section className="mb-6">
                <div className="flex items-center gap-2 mb-3">
                  <User className="w-3.5 h-3.5 text-cyan-400" />
                  <h3 className="text-white/70 text-xs font-mono tracking-[0.15em]">PROFILE</h3>
                </div>
                <label htmlFor="settings-email" className="text-white/40 text-[10px] font-mono tracking-[0.2em] mb-1.5 block">
                  EMAIL
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30 pointer-events-none" />
                  <input
                    id="settings-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoComplete="email"
                    className="w-full bg-black/50 border border-white/10 rounded-xl pl-11 pr-4 py-3 text-white text-base sm:text-sm placeholder-white/20 outline-none focus:border-cyan-400/40 transition-all"
                  />
                </div>
                <button
                  onClick={handleSaveProfile}
                  disabled={savingProfile || email === userEmail}
                  className="mt-2 w-full py-2.5 rounded-xl bg-white/5 border border-white/10 hover:border-cyan-400/30 hover:bg-cyan-400/5 active:scale-[0.98] transition-all disabled:opacity-40 flex items-center justify-center gap-2"
                >
                  {savingProfile ? (
                    <Loader2 className="w-4 h-4 animate-spin text-cyan-400" />
                  ) : profileSaved ? (
                    <>
                      <Check className="w-4 h-4 text-acid-green" />
                      <span className="text-acid-green text-xs font-mono tracking-[0.15em]">SAVED</span>
                    </>
                  ) : (
                    <span className="text-white/60 text-xs font-mono tracking-[0.15em]">SAVE PROFILE</span>
                  )}
                </button>
              </section>

              {/* Haptics toggle */}
              <section className="mb-4">
                <button
                  onClick={toggleHaptics}
                  className="w-full flex items-center justify-between p-4 rounded-xl bg-white/[0.025] border border-white/10 hover:border-white/20 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-white/5 flex items-center justify-center">
                      <Vibrate className="w-4 h-4 text-white/50" />
                    </div>
                    <div className="text-left">
                      <p className="text-white/80 text-sm font-medium">Haptic Feedback</p>
                      <p className="text-white/30 text-[10px] font-mono tracking-[0.15em]">VIBRATION ON EXECUTE</p>
                    </div>
                  </div>
                  <div className={`relative w-11 h-6 rounded-full transition-colors ${haptics ? 'bg-acid-green/30' : 'bg-white/10'}`}>
                    <motion.div
                      layout
                      transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                      className={`absolute top-1 w-4 h-4 rounded-full ${haptics ? 'left-6 bg-acid-green' : 'left-1 bg-white/40'}`}
                    />
                  </div>
                </button>
              </section>

              {/* Sound toggle */}
              <section className="mb-6">
                <button
                  onClick={toggleSound}
                  className="w-full flex items-center justify-between p-4 rounded-xl bg-white/[0.025] border border-white/10 hover:border-white/20 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-white/5 flex items-center justify-center">
                      <Volume2 className="w-4 h-4 text-white/50" />
                    </div>
                    <div className="text-left">
                      <p className="text-white/80 text-sm font-medium">Sound Effects</p>
                      <p className="text-white/30 text-[10px] font-mono tracking-[0.15em]">AUDIO ON EXECUTE</p>
                    </div>
                  </div>
                  <div className={`relative w-11 h-6 rounded-full transition-colors ${sound ? 'bg-cyan-400/30' : 'bg-white/10'}`}>
                    <motion.div
                      layout
                      transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                      className={`absolute top-1 w-4 h-4 rounded-full ${sound ? 'left-6 bg-cyan-400' : 'left-1 bg-white/40'}`}
                    />
                  </div>
                </button>
              </section>

              {/* Clear cache */}
              <section>
                <div className="flex items-center gap-2 mb-3">
                  <Trash2 className="w-3.5 h-3.5 text-red-400/60" />
                  <h3 className="text-white/70 text-xs font-mono tracking-[0.15em]">DATA MANAGEMENT</h3>
                </div>
                <button
                  onClick={handleClearCache}
                  className="w-full flex items-center justify-between p-4 rounded-xl bg-red-500/5 border border-red-500/15 hover:border-red-500/30 hover:bg-red-500/10 active:scale-[0.98] transition-all"
                >
                  <div className="text-left">
                    <p className="text-red-400/80 text-sm font-medium">Clear Local Cache</p>
                    <p className="text-white/30 text-[10px] font-mono tracking-[0.15em]">REMOVES ALL LOCAL DATA</p>
                  </div>
                  {cacheCleared ? (
                    <Check className="w-4 h-4 text-acid-green" />
                  ) : (
                    <Trash2 className="w-4 h-4 text-red-400/60" />
                  )}
                </button>
                <p className="text-white/20 text-[10px] font-mono mt-2 leading-relaxed">
                  This will clear executions, agents, config, and interaction history. Your account will remain.
                </p>
              </section>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function loadPref(key: string, fallback: boolean): boolean {
  try {
    const v = localStorage.getItem(key);
    return v === null ? fallback : v === 'true';
  } catch {
    return fallback;
  }
}

function savePref(key: string, value: boolean): void {
  try {
    localStorage.setItem(key, String(value));
  } catch {
    // ignore
  }
}
