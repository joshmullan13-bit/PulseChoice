import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Shield, FileText, Cookie, X, Check } from 'lucide-react';

type LegalDoc = 'privacy' | 'terms' | null;

export function CookieConsent() {
  const [accepted, setAccepted] = useState(() => {
    try {
      return localStorage.getItem('aether_cookie_consent') === 'true';
    } catch {
      return false;
    }
  });

  const handleAccept = () => {
    try {
      localStorage.setItem('aether_cookie_consent', 'true');
    } catch {
      // ignore
    }
    setAccepted(true);
  };

  return (
    <AnimatePresence>
      {!accepted && (
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 40 }}
          transition={{ type: 'spring', stiffness: 200, damping: 25 }}
          className="fixed bottom-24 left-4 right-4 z-50 max-w-2xl mx-auto"
        >
          <div className="relative bg-white/[0.05] backdrop-blur-2xl border border-cyan-400/20 rounded-2xl p-4 shadow-2xl overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-cyan-400/40 to-transparent" />
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-cyan-400/10 border border-cyan-400/20 flex items-center justify-center shrink-0">
                <Cookie className="w-5 h-5 text-cyan-400" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-white font-semibold text-sm">Cookie Consent</h3>
                <p className="text-white/50 text-xs leading-relaxed mt-1">
                  AETHER stores local data on your device for authentication, preferences, and telemetry. No third-party tracking cookies are used.
                </p>
                <button
                  onClick={handleAccept}
                  className="mt-3 flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-400 to-violet-500 text-black text-xs font-bold tracking-wider hover:shadow-[0_0_20px_rgba(34,211,238,0.2)] active:scale-95 transition-all"
                >
                  <Check className="w-3.5 h-3.5" />
                  ACCEPT & CONTINUE
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function ComplianceFooter() {
  const [openDoc, setOpenDoc] = useState<LegalDoc>(null);

  return (
    <>
      <footer className="pb-2 pt-6 px-4">
        <div className="max-w-2xl mx-auto">
          <div className="flex items-center justify-center gap-4 text-white/20">
            <button
              onClick={() => setOpenDoc('privacy')}
              className="flex items-center gap-1.5 hover:text-white/40 transition-colors"
            >
              <Shield className="w-3 h-3" />
              <span className="text-[10px] font-mono tracking-[0.15em]">PRIVACY</span>
            </button>
            <span className="w-1 h-1 rounded-full bg-white/10" />
            <button
              onClick={() => setOpenDoc('terms')}
              className="flex items-center gap-1.5 hover:text-white/40 transition-colors"
            >
              <FileText className="w-3 h-3" />
              <span className="text-[10px] font-mono tracking-[0.15em]">TERMS</span>
            </button>
            <span className="w-1 h-1 rounded-full bg-white/10" />
            <span className="text-[10px] font-mono tracking-[0.15em]">v3.0.0</span>
          </div>
          <p className="text-center text-white/15 text-[9px] font-mono tracking-[0.2em] mt-2">
            AETHER NEURAL ENGINE © 2050 · ALL RIGHTS RESERVED
          </p>
        </div>
      </footer>

      <LegalModal doc={openDoc} onClose={() => setOpenDoc(null)} />
    </>
  );
}

function LegalModal({ doc, onClose }: { doc: LegalDoc; onClose: () => void }) {
  const content = doc === 'privacy' ? privacyContent : doc === 'terms' ? termsContent : null;

  return (
    <AnimatePresence>
      {content && (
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
            className="w-full max-w-md max-h-[80vh] bg-white/[0.04] backdrop-blur-2xl border border-white/15 rounded-3xl overflow-hidden shadow-2xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-cyan-400/60 to-transparent" />
            <button
              onClick={onClose}
              className="absolute top-4 right-4 z-10 w-8 h-8 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center transition-colors"
            >
              <X className="w-4 h-4 text-white/50" />
            </button>

            <div className="p-6 overflow-y-auto">
              <div className="flex items-center gap-3 mb-5">
                <div className="w-10 h-10 rounded-xl bg-cyan-400/10 border border-cyan-400/20 flex items-center justify-center">
                  {doc === 'privacy' ? <Shield className="w-5 h-5 text-cyan-400" /> : <FileText className="w-5 h-5 text-cyan-400" />}
                </div>
                <div>
                  <h2 className="text-white font-bold text-base">
                    {doc === 'privacy' ? 'Privacy Policy' : 'Terms of Service'}
                  </h2>
                  <p className="text-white/40 text-[10px] font-mono tracking-[0.2em]">LAST UPDATED: 2050-09-01</p>
                </div>
              </div>

              <div className="space-y-4 text-white/60 text-xs leading-relaxed">
                {content.map((section, i) => (
                  <div key={i}>
                    <h3 className="text-white/80 text-sm font-semibold mb-1.5">{section.heading}</h3>
                    <p>{section.body}</p>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

const privacyContent = [
  { heading: 'Local-First Data', body: 'AETHER stores all user data — authentication credentials, execution history, agent configurations, and interaction telemetry — locally in your browser via localStorage. No data is transmitted to external servers unless you explicitly connect a webhook endpoint.' },
  { heading: 'Authentication', body: 'Passwords are hashed using a lightweight algorithm and stored locally. This is sufficient for a local demo but not cryptographically secure. Do not reuse passwords from other services.' },
  { heading: 'Webhook Data', body: 'When connected to a Make.com webhook, the app transmits your user ID, card details, and execution timestamps to that endpoint. This data is governed by the webhook provider\u2019s privacy policy.' },
  { heading: 'No Tracking', body: 'AETHER does not use third-party analytics, advertising cookies, or tracking pixels. The only cookies/localStorage entries are for app functionality.' },
  { heading: 'Your Rights', body: 'You can clear all local data at any time via Settings > Clear Local Cache. This permanently removes all stored information from your device.' },
];

const termsContent = [
  { heading: 'Acceptance', body: 'By using AETHER, you agree to these terms. The app is provided as a demonstration of neural execution interfaces and is not intended for production financial transactions.' },
  { heading: 'License', body: 'AETHER is licensed for personal, non-commercial use. You may not redistribute, resell, or modify the source code without explicit permission.' },
  { heading: 'Limitation of Liability', body: 'The app is provided "as is" without warranties. The developers are not liable for any damages arising from use, including lost savings, missed bookings, or data loss.' },
  { heading: 'Acceptable Use', body: 'You agree not to abuse the webhook endpoint, attempt to access other users\u2019 data, or use the app for any illegal activity.' },
  { heading: 'Changes', body: 'These terms may be updated at any time. Continued use after changes constitutes acceptance of the new terms.' },
];
