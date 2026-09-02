import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Users, Plus, Trash2, QrCode, Link2, Copy, Check, CreditCard } from 'lucide-react';
import type { SplitContact } from '@/lib/notifications';

interface SplitPayModalProps {
  open: boolean;
  onClose: () => void;
  totalAmount: number;
  cardTitle: string;
}

export default function SplitPayModal({ open, onClose, totalAmount, cardTitle }: SplitPayModalProps) {
  const [contacts, setContacts] = useState<SplitContact[]>([
    { id: 'c1', name: '', email: '', share: 50 },
  ]);
  const [splitMode, setSplitMode] = useState<'even' | 'custom'>('even');
  const [showQR, setShowQR] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);

  const addContact = () => {
    if (contacts.length >= 3) return;
    setContacts((prev) => [...prev, { id: `c${Date.now()}`, name: '', email: '', share: 0 }]);
  };

  const removeContact = (id: string) => {
    setContacts((prev) => prev.filter((c) => c.id !== id));
  };

  const updateContact = (id: string, field: 'name' | 'email', value: string) => {
    setContacts((prev) => prev.map((c) => (c.id === id ? { ...c, [field]: value } : c)));
  };

  const totalPeople = contacts.length + 1;
  const evenShare = totalAmount / totalPeople;
  const yourShare = splitMode === 'even' ? evenShare : totalAmount - contacts.reduce((s, c) => s + c.share, 0);

  const handleCopyLink = () => {
    const link = `https://aether.app/split/${Math.random().toString(36).slice(2, 10)}`;
    try {
      navigator.clipboard?.writeText(link);
    } catch {
      // ignore
    }
    setLinkCopied(true);
    setTimeout(() => setLinkCopied(false), 2000);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/80 backdrop-blur-xl"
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
              {/* Header */}
              <div className="flex items-center gap-3 mb-5">
                <div className="w-10 h-10 rounded-xl bg-cyan-400/10 border border-cyan-400/20 flex items-center justify-center">
                  <Users className="w-5 h-5 text-cyan-400" />
                </div>
                <div>
                  <h2 className="text-white font-bold text-base">Spatial Split-Pay</h2>
                  <p className="text-white/40 text-[10px] font-mono tracking-[0.15em]">
                    £{totalAmount.toFixed(2)} · {cardTitle}
                  </p>
                </div>
              </div>

              {showQR ? (
                <div className="flex flex-col items-center py-4">
                  <div className="w-40 h-40 rounded-2xl bg-white p-3 flex items-center justify-center">
                    <div className="grid grid-cols-8 gap-0.5 w-full h-full">
                      {Array.from({ length: 64 }).map((_, i) => (
                        <div
                          key={i}
                          className={`rounded-sm ${Math.random() > 0.45 ? 'bg-black' : 'bg-white'}`}
                        />
                      ))}
                    </div>
                  </div>
                  <p className="text-white/40 text-xs font-mono mt-4 text-center">
                    Scan to join split payment
                  </p>
                  <button
                    onClick={() => setShowQR(false)}
                    className="mt-4 px-5 py-2.5 rounded-xl bg-white/5 border border-white/10 hover:border-white/20 text-white/70 text-xs font-mono tracking-[0.15em] transition-all"
                  >
                    BACK TO SPLIT
                  </button>
                </div>
              ) : (
                <>
                  {/* Split mode toggle */}
                  <div className="flex gap-1 p-1 bg-black/40 rounded-xl mb-4 border border-white/5">
                    <button
                      onClick={() => setSplitMode('even')}
                      className={`flex-1 py-2.5 rounded-lg text-xs font-mono font-bold tracking-[0.15em] transition-all ${
                        splitMode === 'even' ? 'bg-cyan-400/15 text-cyan-400' : 'text-white/40 hover:text-white/60'
                      }`}
                    >
                      EVEN SPLIT
                    </button>
                    <button
                      onClick={() => setSplitMode('custom')}
                      className={`flex-1 py-2.5 rounded-lg text-xs font-mono font-bold tracking-[0.15em] transition-all ${
                        splitMode === 'custom' ? 'bg-violet-500/15 text-violet-400' : 'text-white/40 hover:text-white/60'
                      }`}
                    >
                      CUSTOM
                    </button>
                  </div>

                  {/* Your share */}
                  <div className="bg-acid-green/5 border border-acid-green/20 rounded-xl p-3.5 mb-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-white/40 text-[10px] font-mono tracking-[0.15em]">YOUR SHARE</p>
                        <p className="text-acid-green font-bold text-xl mt-0.5">
                          £{yourShare.toFixed(2)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-white/30 text-[10px] font-mono">SPLIT {totalPeople} WAYS</p>
                        <p className="text-white/50 text-xs font-mono mt-0.5">
                          {splitMode === 'even' ? `${(100 / totalPeople).toFixed(0)}% each` : 'Custom'}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Contacts */}
                  <div className="space-y-2.5 mb-4">
                    {contacts.map((contact) => (
                      <div key={contact.id} className="bg-white/[0.025] border border-white/10 rounded-xl p-3">
                        <div className="flex items-center gap-2 mb-2">
                          <div className="w-7 h-7 rounded-lg bg-white/5 flex items-center justify-center shrink-0">
                            <Users className="w-3.5 h-3.5 text-white/40" />
                          </div>
                          <input
                            type="text"
                            value={contact.name}
                            onChange={(e) => updateContact(contact.id, 'name', e.target.value)}
                            placeholder="Contact name"
                            className="flex-1 bg-transparent text-white text-sm placeholder-white/20 outline-none"
                          />
                          {contacts.length > 1 && (
                            <button
                              onClick={() => removeContact(contact.id)}
                              className="w-6 h-6 rounded-lg bg-red-500/10 hover:bg-red-500/20 flex items-center justify-center transition-colors"
                            >
                              <Trash2 className="w-3 h-3 text-red-400/60" />
                            </button>
                          )}
                        </div>
                        <input
                          type="email"
                          value={contact.email}
                          onChange={(e) => updateContact(contact.id, 'email', e.target.value)}
                          placeholder="email@example.com"
                          className="w-full bg-black/30 rounded-lg px-3 py-2 text-white/60 text-xs placeholder-white/20 outline-none focus:bg-black/50 transition-colors"
                        />
                        {splitMode === 'custom' && (
                          <div className="flex items-center gap-2 mt-2">
                            <span className="text-white/30 text-[10px] font-mono">£</span>
                            <input
                              type="number"
                              value={contact.share}
                              onChange={(e) => {
                                const val = Number(e.target.value);
                                setContacts((prev) => prev.map((c) => (c.id === contact.id ? { ...c, share: val } : c)));
                              }}
                              className="flex-1 bg-black/30 rounded-lg px-2 py-1.5 text-white text-xs outline-none focus:bg-black/50 transition-colors"
                              step="0.01"
                            />
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  {contacts.length < 3 && (
                    <button
                      onClick={addContact}
                      className="w-full border border-dashed border-white/15 rounded-xl py-3 flex items-center justify-center gap-2 text-white/40 hover:text-white/60 hover:border-white/30 transition-all mb-4"
                    >
                      <Plus className="w-4 h-4" />
                      <span className="text-xs font-mono tracking-[0.15em]">ADD CONTACT ({3 - contacts.length} LEFT)</span>
                    </button>
                  )}

                  {/* Share buttons */}
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => setShowQR(true)}
                      className="flex items-center justify-center gap-2 py-3 rounded-xl bg-cyan-400/10 border border-cyan-400/20 hover:border-cyan-400/40 text-cyan-400 text-xs font-mono tracking-[0.15em] active:scale-95 transition-all"
                    >
                      <QrCode className="w-4 h-4" />
                      QR CODE
                    </button>
                    <button
                      onClick={handleCopyLink}
                      className="flex items-center justify-center gap-2 py-3 rounded-xl bg-violet-500/10 border border-violet-500/20 hover:border-violet-500/40 text-violet-400 text-xs font-mono tracking-[0.15em] active:scale-95 transition-all"
                    >
                      {linkCopied ? <Check className="w-4 h-4" /> : <Link2 className="w-4 h-4" />}
                      {linkCopied ? 'COPIED' : 'COPY LINK'}
                    </button>
                  </div>

                  <button
                    onClick={onClose}
                    className="mt-3 w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-gradient-to-r from-cyan-400 to-violet-500 text-black text-sm font-bold tracking-[0.15em] active:scale-[0.98] transition-all"
                  >
                    <CreditCard className="w-4 h-4" />
                    CONFIRM SPLIT & PAY
                  </button>
                </>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
