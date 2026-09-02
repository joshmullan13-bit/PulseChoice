import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, CreditCard, Crown, Check, Loader2, Shield, Zap } from 'lucide-react';

interface CheckoutModalProps {
  open: boolean;
  onClose: () => void;
  amount: number;
  description: string;
  mode: 'subscription' | 'transaction';
  onComplete: () => void;
}

export default function CheckoutModal({ open, onClose, amount, description, mode, onComplete }: CheckoutModalProps) {
  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvc, setCvc] = useState('');
  const [processing, setProcessing] = useState(false);
  const [success, setSuccess] = useState(false);

  const handlePay = () => {
    setProcessing(true);
    setTimeout(() => {
      setProcessing(false);
      setSuccess(true);
      setTimeout(() => {
        onComplete();
        setSuccess(false);
        setCardNumber('');
        setExpiry('');
        setCvc('');
      }, 1500);
    }, 1500);
  };

  const formatCardNumber = (val: string) => {
    const digits = val.replace(/\D/g, '').slice(0, 16);
    return digits.replace(/(.{4})/g, '$1 ').trim();
  };

  const formatExpiry = (val: string) => {
    const digits = val.replace(/\D/g, '').slice(0, 4);
    if (digits.length >= 3) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
    return digits;
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[75] flex items-center justify-center p-4 bg-black/85 backdrop-blur-xl"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.9, y: 30, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.9, y: 30, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 25 }}
            className="w-full max-w-sm bg-white/[0.04] backdrop-blur-2xl border border-cyan-400/20 rounded-3xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-cyan-400/60 to-transparent" />
            <div className="absolute -top-20 left-1/2 -translate-x-1/2 w-48 h-48 bg-cyan-400/8 rounded-full blur-3xl" />

            <button
              onClick={onClose}
              className="absolute top-4 right-4 z-10 w-8 h-8 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center transition-colors"
            >
              <X className="w-4 h-4 text-white/50" />
            </button>

            <div className="relative p-6">
              {success ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="flex flex-col items-center py-8"
                >
                  <motion.div
                    initial={{ scale: 0, rotate: -180 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{ type: 'spring', stiffness: 200, damping: 15 }}
                    className="w-16 h-16 rounded-2xl bg-acid-green/10 border border-acid-green/30 flex items-center justify-center mb-4"
                  >
                    <Check className="w-8 h-8 text-acid-green" />
                  </motion.div>
                  <p className="text-acid-green font-bold text-lg">
                    {mode === 'subscription' ? 'Subscription Active!' : 'Payment Complete!'}
                  </p>
                  <p className="text-white/40 text-sm mt-1">£{amount.toFixed(2)} processed securely</p>
                </motion.div>
              ) : (
                <>
                  {/* Header */}
                  <div className="flex items-center gap-3 mb-5">
                    <div className="w-10 h-10 rounded-xl bg-cyan-400/10 border border-cyan-400/20 flex items-center justify-center">
                      {mode === 'subscription' ? <Crown className="w-5 h-5 text-violet-400" /> : <CreditCard className="w-5 h-5 text-cyan-400" />}
                    </div>
                    <div>
                      <h2 className="text-white font-bold text-base">
                        {mode === 'subscription' ? 'AETHER Pro' : 'Checkout'}
                      </h2>
                      <p className="text-white/40 text-[10px] font-mono tracking-[0.15em]">{description}</p>
                    </div>
                  </div>

                  {/* Amount */}
                  <div className="bg-black/40 rounded-xl p-4 mb-5 border border-white/5">
                    <div className="flex items-baseline justify-between">
                      <span className="text-white/40 text-xs font-mono tracking-[0.15em]">
                        {mode === 'subscription' ? 'MONTHLY' : 'TOTAL'}
                      </span>
                      <span className="text-white font-bold text-2xl">£{amount.toFixed(2)}</span>
                    </div>
                    {mode === 'subscription' && (
                      <p className="text-white/30 text-[10px] font-mono mt-1">Billed monthly · Cancel anytime</p>
                    )}
                  </div>

                  {/* Card form */}
                  <div className="space-y-3">
                    <div>
                      <label className="text-white/40 text-[10px] font-mono tracking-[0.2em] mb-1.5 block">CARD NUMBER</label>
                      <div className="relative">
                        <CreditCard className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30 pointer-events-none" />
                        <input
                          type="text"
                          value={cardNumber}
                          onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
                          placeholder="4242 4242 4242 4242"
                          maxLength={19}
                          inputMode="numeric"
                          autoComplete="cc-number"
                          className="w-full bg-black/50 border border-white/10 rounded-xl pl-11 pr-4 py-3 text-white text-base sm:text-sm placeholder-white/20 outline-none focus:border-cyan-400/40 transition-all font-mono"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-white/40 text-[10px] font-mono tracking-[0.2em] mb-1.5 block">EXPIRY</label>
                        <input
                          type="text"
                          value={expiry}
                          onChange={(e) => setExpiry(formatExpiry(e.target.value))}
                          placeholder="MM/YY"
                          maxLength={5}
                          inputMode="numeric"
                          autoComplete="cc-exp"
                          className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-white text-base sm:text-sm placeholder-white/20 outline-none focus:border-cyan-400/40 transition-all font-mono"
                        />
                      </div>
                      <div>
                        <label className="text-white/40 text-[10px] font-mono tracking-[0.2em] mb-1.5 block">CVC</label>
                        <input
                          type="text"
                          value={cvc}
                          onChange={(e) => setCvc(e.target.value.replace(/\D/g, '').slice(0, 3))}
                          placeholder="123"
                          maxLength={3}
                          inputMode="numeric"
                          autoComplete="cc-csc"
                          className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-white text-base sm:text-sm placeholder-white/20 outline-none focus:border-cyan-400/40 transition-all font-mono"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Pay button */}
                  <button
                    onClick={handlePay}
                    disabled={processing || cardNumber.length < 19}
                    className="mt-5 w-full py-3.5 rounded-xl bg-gradient-to-r from-cyan-400 to-violet-500 text-black font-bold text-sm tracking-[0.15em] hover:shadow-[0_0_30px_rgba(34,211,238,0.25)] active:scale-[0.98] transition-all disabled:opacity-40 flex items-center justify-center gap-2"
                  >
                    {processing ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        PROCESSING...
                      </>
                    ) : (
                      <>
                        <Zap className="w-4 h-4" />
                        PAY £{amount.toFixed(2)}
                      </>
                    )}
                  </button>

                  <div className="flex items-center justify-center gap-1.5 mt-3 text-white/20">
                    <Shield className="w-3 h-3" />
                    <span className="text-[9px] font-mono tracking-[0.2em]">SECURED · 256-BIT ENCRYPTION</span>
                  </div>
                </>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
