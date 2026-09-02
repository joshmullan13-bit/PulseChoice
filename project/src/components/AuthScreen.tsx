import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Mail, Lock, Loader2, ArrowRight, Fingerprint, Sparkles } from 'lucide-react';
import { signUp, signIn } from '@/lib/auth';

interface AuthScreenProps {
  onSuccess: () => void;
}

export default function AuthScreen({ onSuccess }: AuthScreenProps) {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const switchMode = () => {
    setMode((m) => (m === 'signin' ? 'signup' : 'signin'));
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    setLoading(true);

    try {
      if (mode === 'signin') {
        signIn(email, password);
      } else {
        signUp(email, password);
      }
      onSuccess();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Authentication failed';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#050505] flex items-center justify-center p-4 relative overflow-hidden">
      {/* Ambient glows */}
      <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-cyan-500/8 rounded-full blur-[120px]" />
      <div className="absolute bottom-1/4 right-1/4 w-[500px] h-[500px] bg-violet-600/8 rounded-full blur-[120px]" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[700px] bg-white/[0.015] rounded-full blur-[100px]" />

      {/* Grid overlay */}
      <div
        className="absolute inset-0 opacity-[0.015]"
        style={{
          backgroundImage: 'linear-gradient(rgba(255,255,255,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.5) 1px, transparent 1px)',
          backgroundSize: '40px 40px',
        }}
      />

      <motion.div
        initial={{ opacity: 0, y: 30, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: 'spring', stiffness: 200, damping: 20 }}
        className="relative w-full max-w-sm"
      >
        {/* Logo */}
        <div className="text-center mb-8">
          <motion.div
            initial={{ scale: 0, rotate: -180 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: 'spring', stiffness: 200, damping: 15 }}
            className="relative w-16 h-16 rounded-2xl bg-gradient-to-br from-cyan-400 to-violet-600 flex items-center justify-center mx-auto mb-4"
          >
            <span className="text-black font-bold text-2xl">Æ</span>
            <motion.div
              className="absolute inset-0 rounded-2xl bg-cyan-400/40 blur-lg -z-10"
              animate={{ opacity: [0.3, 0.7, 0.3] }}
              transition={{ duration: 2.5, repeat: Infinity }}
            />
          </motion.div>
          <h1 className="text-white font-bold text-xl tracking-[0.3em]">AETHER</h1>
          <p className="text-cyan-400/50 text-[10px] font-mono tracking-[0.4em] mt-1.5">
            v3.0 // NEURAL ENGINE
          </p>
        </div>

        {/* Auth card */}
        <div className="relative bg-white/[0.025] border border-white/10 rounded-3xl p-6 backdrop-blur-2xl shadow-2xl">
          <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-cyan-400/60 to-transparent" />
          <div className="absolute -top-px left-1/2 -translate-x-1/2 w-20 h-px bg-cyan-400/80 blur-[2px]" />

          {/* Mode toggle */}
          <div className="flex gap-1 p-1 bg-black/40 rounded-xl mb-5 border border-white/5">
            <button
              type="button"
              onClick={() => { setMode('signin'); setError(null); }}
              className={`flex-1 py-2.5 rounded-lg text-xs font-mono font-bold tracking-[0.2em] transition-all ${
                mode === 'signin'
                  ? 'bg-cyan-400/15 text-cyan-400 shadow-[0_0_20px_rgba(34,211,238,0.15)]'
                  : 'text-white/40 hover:text-white/60'
              }`}
            >
              SIGN IN
            </button>
            <button
              type="button"
              onClick={() => { setMode('signup'); setError(null); }}
              className={`flex-1 py-2.5 rounded-lg text-xs font-mono font-bold tracking-[0.2em] transition-all ${
                mode === 'signup'
                  ? 'bg-violet-500/15 text-violet-400 shadow-[0_0_20px_rgba(139,92,246,0.15)]'
                  : 'text-white/40 hover:text-white/60'
              }`}
            >
              SIGN UP
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {/* Email */}
            <div>
              <label htmlFor="auth-email" className="text-white/40 text-[10px] font-mono tracking-[0.25em] mb-2 block">
                EMAIL
              </label>
              <div className="relative group">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30 group-focus-within:text-cyan-400/60 transition-colors pointer-events-none" />
                <input
                  id="auth-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="email"
                  autoCapitalize="none"
                  spellCheck={false}
                  placeholder="operator@aether.io"
                  className="w-full bg-black/50 border border-white/10 rounded-xl pl-11 pr-4 py-3.5 text-white text-base sm:text-sm placeholder-white/20 outline-none focus:border-cyan-400/40 focus:bg-black/60 focus:shadow-[0_0_20px_rgba(34,211,238,0.08)] transition-all"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label htmlFor="auth-password" className="text-white/40 text-[10px] font-mono tracking-[0.25em] mb-2 block">
                PASSWORD
              </label>
              <div className="relative group">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30 group-focus-within:text-cyan-400/60 transition-colors pointer-events-none" />
                <input
                  id="auth-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                  autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                  placeholder="••••••••"
                  className="w-full bg-black/50 border border-white/10 rounded-xl pl-11 pr-4 py-3.5 text-white text-base sm:text-sm placeholder-white/20 outline-none focus:border-cyan-400/40 focus:bg-black/60 focus:shadow-[0_0_20px_rgba(34,211,238,0.08)] transition-all"
                />
              </div>
            </div>

            {/* Error */}
            <AnimatePresence>
              {error && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3"
                >
                  <p className="text-red-400 text-xs">{error}</p>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className="relative w-full py-3.5 rounded-xl bg-gradient-to-r from-cyan-400 to-violet-500 text-black font-bold text-sm tracking-[0.15em] flex items-center justify-center gap-2 hover:shadow-[0_0_30px_rgba(34,211,238,0.25)] active:scale-[0.98] transition-all disabled:opacity-50 group overflow-hidden"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  <span>{mode === 'signin' ? 'AUTHENTICATE' : 'CREATE ACCOUNT'}</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </>
              )}
            </button>
          </form>

          {/* Biometric hint */}
          <div className="mt-5 flex items-center justify-center gap-2 text-white/20">
            <Fingerprint className="w-3.5 h-3.5" />
            <span className="text-[10px] font-mono tracking-[0.3em]">
              BIOMETRIC VERIFICATION READY
            </span>
          </div>
        </div>

        <button
          onClick={switchMode}
          className="w-full text-center text-white/20 hover:text-white/40 text-[10px] font-mono tracking-[0.2em] mt-5 transition-colors"
        >
          {mode === 'signin' ? 'NEW OPERATOR? SWITCH TO SIGN UP' : 'ALREADY REGISTERED? SWITCH TO SIGN IN'}
        </button>

        <div className="flex items-center justify-center gap-1.5 mt-3 text-white/15">
          <Sparkles className="w-3 h-3" />
          <span className="text-[9px] font-mono tracking-[0.3em]">SECURED · LOCAL VAULT</span>
        </div>
      </motion.div>
    </div>
  );
}
