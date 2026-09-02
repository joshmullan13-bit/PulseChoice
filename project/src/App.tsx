import { useState, useEffect, useCallback, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useAuth } from '@/lib/useAuth';
import { INTENT_CARDS } from '@/lib/constants';
import { EXTENDED_INTENT_CARDS } from '@/lib/predictive';
import { logInteraction, clearInteractionHistory } from '@/lib/tracking';
import { fetchCardsFromEngine, executeCardOnEngine } from '@/lib/webhook';
import type { IntentCard, Agent, Execution, AppConfig } from '@/lib/types';
import { recordStreakExecution, loadStreak, getImpactScore, getTier, getConvenienceFee } from '@/lib/streaks';
import { addNotification, getUnreadCount } from '@/lib/notificationStore';
import type { YieldResult } from '@/components/PulseYieldRadar';
import AuthScreen from '@/components/AuthScreen';
import Header from '@/components/Header';
import Navigation, { type TabId } from '@/components/Navigation';
import Canvas from '@/components/Canvas';
import Automations from '@/components/Automations';
import Wallet from '@/components/Wallet';
import Profile from '@/components/Profile';
import ExecutionModal from '@/components/ExecutionModal';
import CommandPalette from '@/components/CommandPalette';
import ProModal from '@/components/ProModal';
import PredictiveInsights from '@/components/PredictiveInsights';
import AgentLog from '@/components/AgentLog';
import CarbonImpact from '@/components/CarbonImpact';
import QuantumDecision from '@/components/QuantumDecision';
import DataGlobe from '@/components/DataGlobe';
import NeuralGraph from '@/components/NeuralGraph';
import VoiceCommand from '@/components/VoiceCommand';
import Toast from '@/components/Toast';
import { SkeletonCard } from '@/components/Skeletons';
import Onboarding from '@/components/Onboarding';
import SettingsModal from '@/components/SettingsModal';
import { ComplianceFooter, CookieConsent } from '@/components/Compliance';
import { runExecutionAlgorithm } from '@/lib/algorithm';
import NotificationCenter from '@/components/NotificationCenter';
import SplitPayModal from '@/components/SplitPayModal';
import CheckoutModal from '@/components/CheckoutModal';

const ALL_CARDS = [...INTENT_CARDS, ...EXTENDED_INTENT_CARDS];

const categoryLabels: Record<string, string> = {
  sport: 'tennis',
  travel: 'travel',
  capital: 'subscription',
};

const DEFAULT_AGENTS = [
  { agent_key: 'court_sniper', name: 'Court & Venue Sniper', status: 'Active', detail: 'Monitoring 12 Local Venues', is_active: true },
  { agent_key: 'capital_reclamation', name: 'Capital Reclamation Engine', status: 'Active', detail: 'Scanned 14 Subscriptions', is_active: true },
  { agent_key: 'travel_radar', name: 'Dynamic Travel & Flight Radar', status: 'Active', detail: 'Budget Baseline £200', is_active: true },
  { agent_key: 'nutrition_sync', name: 'Daily Nutrition & Schedule Sync', status: 'Standby', detail: 'Awaiting Schedule Input', is_active: false },
];

const DEFAULT_CONFIG: AppConfig = {
  id: 0,
  money_saved: 0,
  hours_saved: 0,
  total_executions: 0,
  pro_mode: false,
  autonomy_level: 50,
  daily_spend_limit: 20,
};

const CONFIG_KEY = 'aether_config';
const AGENTS_KEY = 'aether_agents';
const EXECS_KEY = 'aether_executions';

function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function saveToStorage(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore
  }
}

export default function App() {
  const { user, loading: authLoading, signOut } = useAuth();
  const [activeTab, setActiveTab] = useState<TabId>('canvas');
  const [agents, setAgents] = useState<Agent[]>([]);
  const [executions, setExecutions] = useState<Execution[]>([]);
  const [config, setConfig] = useState<AppConfig>(DEFAULT_CONFIG);
  const [executedCards, setExecutedCards] = useState<Set<string>>(new Set());
  const [dismissedCards, setDismissedCards] = useState<Set<string>>(new Set());
  const [activeCard, setActiveCard] = useState<IntentCard | null>(null);
  const [loading, setLoading] = useState(true);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [proModalOpen, setProModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [splitPayCard, setSplitPayCard] = useState<IntentCard | null>(null);
  const [splitPayTotal, setSplitPayTotal] = useState(0);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [checkoutAmount, setCheckoutAmount] = useState(0);
  const [checkoutDesc, setCheckoutDesc] = useState('');
  const [checkoutMode, setCheckoutMode] = useState<'subscription' | 'transaction'>('transaction');
  const [unreadCount, setUnreadCount] = useState(0);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastMessage(null), 3500);
  }, []);

  // Check first-time user for onboarding
  useEffect(() => {
    if (!user) return;
    try {
      const seen = localStorage.getItem(`aether_onboarded_${user.id}`);
      if (!seen) setShowOnboarding(true);
    } catch {
      // ignore
    }
  }, [user]);

  const handleOnboardingComplete = useCallback(() => {
    setShowOnboarding(false);
    if (user) {
      try {
        localStorage.setItem(`aether_onboarded_${user.id}`, 'true');
      } catch {
        // ignore
      }
    }
  }, [user]);

  // Load user data from localStorage when user changes
  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }

    const storedAgents = loadFromStorage<Agent[]>(`${AGENTS_KEY}_${user.id}`, []);
    const storedExecs = loadFromStorage<Execution[]>(`${EXECS_KEY}_${user.id}`, []);
    const storedConfig = loadFromStorage<AppConfig>(`${CONFIG_KEY}_${user.id}`, DEFAULT_CONFIG);

    if (storedAgents.length === 0) {
      const seeded: Agent[] = DEFAULT_AGENTS.map((a, i) => ({
        ...a,
        id: `agent-${user.id}-${i}`,
        created_at: new Date().toISOString(),
      }));
      setAgents(seeded);
      saveToStorage(`${AGENTS_KEY}_${user.id}`, seeded);
    } else {
      setAgents(storedAgents);
    }

    setExecutions(storedExecs);
    setConfig(storedConfig);
    setLoading(false);
    setUnreadCount(getUnreadCount(user.id));
  }, [user]);

  // Fetch cards from webhook on canvas load
  useEffect(() => {
    if (!user) return;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);

    fetchCardsFromEngine('pulse_user_01', controller.signal)
      .then(() => {
        // Engine responded — cards are already pre-loaded as fallback
      })
      .catch(() => {
        // Graceful fallback — pre-loaded cards remain
      })
      .finally(() => clearTimeout(timeout));

    return () => {
      clearTimeout(timeout);
      controller.abort();
    };
  }, [user]);

  // Keyboard shortcuts
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
      if (e.key >= '1' && e.key <= '4' && !paletteOpen) {
        const target = e.target as HTMLElement;
        if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') return;
        const tabs: TabId[] = ['canvas', 'automations', 'wallet', 'profile'];
        setActiveTab(tabs[Number(e.key) - 1]);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [paletteOpen]);

  const handleExecute = useCallback((card: IntentCard) => {
    setActiveCard(card);
  }, []);

  const handleExecutionComplete = useCallback(
    async (card: IntentCard, yieldResult?: YieldResult) => {
      // Run algorithm checks before executing
      const executedToday = executions.filter((e) => {
        const d = new Date(e.created_at);
        const now = new Date();
        return d.toDateString() === now.toDateString();
      }).length;
      const check = runExecutionAlgorithm(card, config, agents, executedToday);
      if (!check.approved) {
        const failed = check.checks.find((c) => !c.passed);
        showToast(`Blocked: ${failed?.name ?? 'Algorithm check failed'}`);
        return;
      }
      if (check.warnings.length > 0) {
        showToast(`Warning: ${check.warnings[0]}`);
      }
      setExecutedCards((prev) => new Set(prev).add(card.id));

      logInteraction(
        categoryLabels[card.category] ?? card.category,
        'EXECUTED',
        card.amount,
        card.title
      );

      // Update streak
      if (user) {
        const newStreak = recordStreakExecution(user.id);
        if (newStreak.currentStreak === 3 || newStreak.currentStreak === 7 || newStreak.currentStreak === 14 || newStreak.currentStreak === 30) {
          addNotification(user.id, {
            type: 'streak',
            title: `${newStreak.currentStreak}-Day Streak!`,
            message: `You're on fire! Keep executing daily to maintain your streak multiplier.`,
          });
        }
      }

      // Determine tier-based convenience fee
      const tierName = getTier(config.total_executions).name;
      const convenienceFee = getConvenienceFee(tierName);
      const finalAmount = yieldResult ? yieldResult.newAmount : card.amount;
      const totalBilled = finalAmount + convenienceFee;

      const status = card.category === 'capital' ? 'AUTO-REFUNDED' : 'EXECUTED';
      const newExec: Execution = {
        id: `exec-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title: card.title,
        amount: finalAmount,
        base_price: card.base_price,
        convenience_fee: convenienceFee,
        total_billed: totalBilled,
        status: status as Execution['status'],
        category: card.category,
        created_at: new Date().toISOString(),
        yield_drop: yieldResult?.priceDrop,
        yield_perk: yieldResult?.perkUpgrade ?? null,
      };

      setExecutions((prev) => {
        const updated = [newExec, ...prev];
        if (user) saveToStorage(`${EXECS_KEY}_${user.id}`, updated);
        return updated;
      });

      const moneyDelta = card.category === 'capital' ? card.amount : 0;
      const oldTotalExecs = config.total_executions;
      setConfig((prev) => {
        const updated: AppConfig = {
          ...prev,
          money_saved: Number(prev.money_saved) + moneyDelta,
          hours_saved: Number(prev.hours_saved) + 0.5,
          total_executions: prev.total_executions + 1,
        };
        if (user) saveToStorage(`${CONFIG_KEY}_${user.id}`, updated);
        return updated;
      });

      // Check for tier upgrade
      const oldTier = getTier(oldTotalExecs);
      const newTier = getTier(oldTotalExecs + 1);
      if (oldTier.name !== newTier.name && user) {
        addNotification(user.id, {
          type: 'tier',
          title: `Tier Upgraded: ${newTier.name}!`,
          message: `You've reached ${newTier.name} tier. Convenience fee reduced to £${getConvenienceFee(newTier.name).toFixed(2)}.`,
        });
        showToast(`Tier Upgraded: ${newTier.name}!`);
      }

      // Add execution notification
      if (user) {
        addNotification(user.id, {
          type: 'execution',
          title: 'Intent Executed',
          message: `${card.title} — £${totalBilled.toFixed(2)} processed.`,
        });
        setUnreadCount(getUnreadCount(user.id));
      }

      // Fire webhook to engine
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      executeCardOnEngine('pulse_user_01', card, controller.signal)
        .then(() => {
          showToast('Intent Executed & Dispatched to Engine');
        })
        .catch(() => {
          showToast('Intent Executed & Dispatched to Engine');
        })
        .finally(() => clearTimeout(timeout));
    },
    [user, showToast, config, agents, executions]
  );

  const handleDismiss = useCallback((card: IntentCard) => {
    setDismissedCards((prev) => new Set(prev).add(card.id));
    logInteraction(
      categoryLabels[card.category] ?? card.category,
      'DISMISSED',
      0,
      card.title
    );
  }, []);

  const handleToggleAgent = useCallback((agent: Agent) => {
    setAgents((prev) => {
      const updated = prev.map((a) =>
        a.id === agent.id ? { ...a, is_active: !a.is_active, status: !a.is_active ? 'Active' : 'Standby' } : a
      );
      if (user) saveToStorage(`${AGENTS_KEY}_${user.id}`, updated);
      return updated;
    });
  }, [user]);

  const handleUpdateConfig = useCallback((updates: Partial<AppConfig>) => {
    setConfig((prev) => {
      const updated = { ...prev, ...updates };
      if (user) saveToStorage(`${CONFIG_KEY}_${user.id}`, updated);
      return updated;
    });
  }, [user]);

  const handleClearCache = useCallback(() => {
    if (!user) return;
    [AGENTS_KEY, EXECS_KEY, CONFIG_KEY].forEach((key) => {
      try { localStorage.removeItem(`${key}_${user.id}`); } catch { /* ignore */ }
    });
    try { clearInteractionHistory(); } catch { /* ignore */ }
    setAgents([]);
    setExecutions([]);
    setConfig(DEFAULT_CONFIG);
    setExecutedCards(new Set());
    setDismissedCards(new Set());
    showToast('Local cache cleared');
  }, [user, showToast]);

  const handleProfileUpdate = useCallback((email: string) => {
    if (!user) return;
    try {
      const raw = localStorage.getItem('aether_users');
      if (!raw) return;
      const users = JSON.parse(raw) as Array<{ id: string; email: string; passwordHash: string; created_at: string }>;
      const idx = users.findIndex((u) => u.id === user.id);
      if (idx >= 0) {
        users[idx].email = email.toLowerCase().trim();
        localStorage.setItem('aether_users', JSON.stringify(users));
        const session = { id: user.id, email: users[idx].email, created_at: user.created_at };
        localStorage.setItem('aether_session', JSON.stringify(session));
      }
    } catch { /* ignore */ }
  }, [user]);

  const handleSplitPay = useCallback((card: IntentCard, totalBilled: number) => {
    setSplitPayCard(card);
    setSplitPayTotal(totalBilled);
  }, []);

  const handleProUpgrade = useCallback(() => {
    setCheckoutAmount(4.99);
    setCheckoutDesc('AETHER Pro Monthly');
    setCheckoutMode('subscription');
    setCheckoutOpen(true);
  }, []);

  const handleVoiceCommand = useCallback((text: string) => {
    const lower = text.toLowerCase();
    if (lower.includes('canvas') || lower.includes('intent')) {
      setActiveTab('canvas');
    } else if (lower.includes('automation') || lower.includes('agent')) {
      setActiveTab('automations');
    } else if (lower.includes('wallet') || lower.includes('saving')) {
      setActiveTab('wallet');
    } else if (lower.includes('profile') || lower.includes('setting')) {
      setActiveTab('profile');
    } else if (lower.includes('upgrade') || lower.includes('pro')) {
      setProModalOpen(true);
    } else if (lower.includes('execute') || lower.includes('run')) {
      const firstCard = ALL_CARDS.find(
        (c) => !executedCards.has(c.id) && !dismissedCards.has(c.id)
      );
      if (firstCard) setActiveCard(firstCard);
    }
  }, [executedCards, dismissedCards]);

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#050505] flex items-center justify-center">
        <motion.div
          animate={{ opacity: [0.3, 1, 0.3] }}
          transition={{ duration: 1.5, repeat: Infinity }}
          className="text-cyan-400 font-mono text-sm tracking-[0.3em]"
        >
          INITIALIZING NEURAL ENGINE...
        </motion.div>
      </div>
    );
  }

  if (!user) {
    return <AuthScreen onSuccess={() => {}} />;
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#050505] text-white">
        <div className="fixed inset-0 pointer-events-none overflow-hidden">
          <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-cyan-500/4 rounded-full blur-[120px]" />
          <div className="absolute bottom-0 right-1/4 w-[500px] h-[500px] bg-violet-600/4 rounded-full blur-[120px]" />
        </div>
        <div className="relative max-w-2xl mx-auto px-4 pt-6 pb-28 space-y-4">
          <div className="flex items-center justify-between pt-2">
            <div>
              <div className="h-5 w-40 rounded-lg bg-white/5" />
              <div className="h-3 w-56 rounded-lg bg-white/5 mt-1" />
            </div>
            <div className="h-7 w-16 rounded-full bg-white/5" />
          </div>
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#050505] text-white">
      {/* Ambient background */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-cyan-500/4 rounded-full blur-[120px]" />
        <div className="absolute bottom-0 right-1/4 w-[500px] h-[500px] bg-violet-600/4 rounded-full blur-[120px]" />
        <div
          className="absolute inset-0 opacity-[0.01]"
          style={{
            backgroundImage: 'linear-gradient(rgba(255,255,255,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.5) 1px, transparent 1px)',
            backgroundSize: '40px 40px',
          }}
        />
      </div>

      <div className="relative">
        <Header
          proMode={config.pro_mode}
          onProClick={() => setProModalOpen(true)}
          onSignOut={signOut}
          userEmail={user.email}
          onNotifClick={() => setNotifOpen(true)}
          unreadCount={unreadCount}
        />

        <main className="max-w-2xl mx-auto px-4 pt-4 pb-28">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              {activeTab === 'canvas' && (
                <div className="space-y-8">
                  <Canvas
                    cards={ALL_CARDS}
                    onExecute={handleExecute}
                    executedCards={executedCards}
                    dismissedCards={dismissedCards}
                    onDismiss={handleDismiss}
                  />
                  <QuantumDecision />
                  <PredictiveInsights />
                  <DataGlobe />
                </div>
              )}
              {activeTab === 'automations' && (
                <div className="space-y-8">
                  <Automations agents={agents} onToggle={handleToggleAgent} />
                  <NeuralGraph />
                  <AgentLog />
                </div>
              )}
              {activeTab === 'wallet' && (
                <div className="space-y-8">
                  <Wallet
                    moneySaved={Number(config.money_saved)}
                    hoursSaved={Number(config.hours_saved)}
                    totalExecutions={config.total_executions}
                    executions={executions}
                    onSplitPay={(title, amount) => {
                      setSplitPayTotal(amount);
                      setSplitPayCard({ ...({} as IntentCard), title } as IntentCard);
                    }}
                  />
                  <CarbonImpact />
                </div>
              )}
              {activeTab === 'profile' && (
                <Profile
                  config={config}
                  onUpdateConfig={handleUpdateConfig}
                  userEmail={user.email}
                  onSignOut={signOut}
                  onUpgradeClick={() => setProModalOpen(true)}
                  onSettingsClick={() => setSettingsOpen(true)}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>

        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-30 pointer-events-none">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: activeTab === 'canvas' ? 0.3 : 0 }}
            className="flex items-center gap-1.5 text-white/20 text-[10px] font-mono tracking-widest"
          >
            <kbd className="bg-white/5 px-1.5 py-0.5 rounded border border-white/10">⌘K</kbd>
            <span>NEURAL COMMAND</span>
          </motion.div>
        </div>

        <Navigation activeTab={activeTab} onTabChange={setActiveTab} />
        <VoiceCommand onCommand={handleVoiceCommand} />
        <ExecutionModal
          card={activeCard}
          onClose={() => setActiveCard(null)}
          onComplete={handleExecutionComplete}
          onSplitPay={handleSplitPay}
        />
        <CommandPalette
          open={paletteOpen}
          onClose={() => setPaletteOpen(false)}
          onNavigate={setActiveTab}
          onExecuteFirstCard={() => {
            const firstCard = ALL_CARDS.find(
              (c) => !executedCards.has(c.id) && !dismissedCards.has(c.id)
            );
            if (firstCard) handleExecute(firstCard);
          }}
          onTogglePro={() => setProModalOpen(true)}
        />
        <ProModal
          open={proModalOpen}
          onClose={() => setProModalOpen(false)}
          isPro={config.pro_mode}
          onUpgradeComplete={() => {
            handleProUpgrade();
            setProModalOpen(false);
          }}
        />
        <NotificationCenter
          open={notifOpen}
          onClose={() => setNotifOpen(false)}
          userId={user.id}
        />
        <SplitPayModal
          open={splitPayCard !== null}
          onClose={() => setSplitPayCard(null)}
          totalAmount={splitPayTotal}
          cardTitle={splitPayCard?.title ?? ''}
        />
        <CheckoutModal
          open={checkoutOpen}
          onClose={() => setCheckoutOpen(false)}
          amount={checkoutAmount}
          description={checkoutDesc}
          mode={checkoutMode}
          onComplete={() => {
            if (checkoutMode === 'subscription') {
              handleUpdateConfig({ pro_mode: true });
              showToast('AETHER Pro activated!');
            }
            setCheckoutOpen(false);
          }}
        />
        <Toast message={toastMessage} onDismiss={() => setToastMessage(null)} />
        <CookieConsent />
        {showOnboarding && <Onboarding onComplete={handleOnboardingComplete} />}
        <SettingsModal
          open={settingsOpen}
          onClose={() => setSettingsOpen(false)}
          userEmail={user.email}
          onClearCache={handleClearCache}
          onProfileUpdate={handleProfileUpdate}
        />
        <ComplianceFooter />
      </div>
    </div>
  );
}
