import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle } from 'lucide-react';

interface ToastProps {
  message: string | null;
  onDismiss: () => void;
}

export default function Toast({ message, onDismiss }: ToastProps) {
  return (
    <AnimatePresence>
      {message && (
        <motion.div
          initial={{ opacity: 0, y: -20, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -20, scale: 0.9 }}
          transition={{ type: 'spring', stiffness: 400, damping: 25 }}
          className="fixed top-20 left-1/2 -translate-x-1/2 z-[80] pointer-events-auto"
          onClick={onDismiss}
        >
          <div className="relative bg-white/[0.06] backdrop-blur-2xl border border-acid-green/30 rounded-2xl px-5 py-3.5 shadow-2xl shadow-acid-green/10 overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-acid-green/60 to-transparent" />
            <div className="absolute -inset-4 bg-acid-green/5 blur-2xl -z-10" />
            <div className="flex items-center gap-3">
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 500, damping: 15, delay: 0.1 }}
                className="w-8 h-8 rounded-full bg-acid-green/20 flex items-center justify-center shrink-0"
              >
                <CheckCircle className="w-5 h-5 text-acid-green" />
              </motion.div>
              <span className="text-white text-sm font-mono tracking-wider">{message}</span>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
