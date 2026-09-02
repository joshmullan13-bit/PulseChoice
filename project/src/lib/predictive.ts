import type { IntentCard } from './types';

export interface PredictiveInsight {
  id: string;
  title: string;
  description: string;
  probability: number;
  category: string;
  timeframe: string;
  icon: string;
}

export const PREDICTIVE_INSIGHTS: PredictiveInsight[] = [
  {
    id: 'pi-1',
    title: 'Gym Membership Waste Prediction',
    description: 'Neural model detects 89% likelihood your gym membership is unused for 30+ days. Cancellation window opens in 4 days.',
    probability: 89,
    category: 'capital',
    timeframe: '4 days',
    icon: 'TrendingUp',
  },
  {
    id: 'pi-2',
    title: 'Price Drop Imminent — Lisbon',
    description: 'Flight radar predicts 62% chance of sub-£45 Lisbon fares within 72h based on historical load factor patterns.',
    probability: 62,
    category: 'travel',
    timeframe: '72 hours',
    icon: 'Plane',
  },
  {
    id: 'pi-3',
    title: 'Subscription Overlap Detected',
    description: 'You have 3 streaming services with 71% content overlap. Consolidating to 1 saves £31.97/mo.',
    probability: 71,
    category: 'capital',
    timeframe: 'Immediate',
    icon: 'Layers',
  },
  {
    id: 'pi-4',
    title: 'Optimal Sleep Window Drift',
    description: 'Circadian analysis shows your optimal sleep window has shifted 47 minutes later. Adjusting automations.',
    probability: 94,
    category: 'wellness',
    timeframe: 'Tonight',
    icon: 'Moon',
  },
];

export interface AgentMessage {
  id: string;
  agent: string;
  message: string;
  type: 'scan' | 'alert' | 'execute' | 'sync';
  timestamp: string;
}

export const AGENT_MESSAGES: AgentMessage[] = [
  { id: 'm1', agent: 'Court Sniper', message: 'Scanning 12 venues within 8km radius...', type: 'scan', timestamp: '2s ago' },
  { id: 'm2', agent: 'Capital Reclamation', message: 'Netflix Premium: 38 days inactive. Drafting cancellation payload.', type: 'alert', timestamp: '14s ago' },
  { id: 'm3', agent: 'Travel Radar', message: 'Alicante route price drop confirmed: -42%. Holding reservation window.', type: 'execute', timestamp: '31s ago' },
  { id: 'm4', agent: 'Nutrition Sync', message: 'Syncing with calendar API... next meal window: 19:45 GMT.', type: 'sync', timestamp: '52s ago' },
  { id: 'm5', agent: 'Court Sniper', message: 'Court #2 availability confirmed for 18:30 slot. Shuttle route calculated.', type: 'alert', timestamp: '1m ago' },
  { id: 'm6', agent: 'Capital Reclamation', message: 'Spotify Family: £16.99/mo reclamation ready. Awaiting user confirmation.', type: 'alert', timestamp: '2m ago' },
];

export interface CarbonMetric {
  label: string;
  value: number;
  unit: string;
  max: number;
}

export const CARBON_METRICS: CarbonMetric[] = [
  { label: 'CO₂ Saved (Auto-Commute)', value: 142.3, unit: 'kg', max: 200 },
  { label: 'Trees Equivalent', value: 7, unit: 'trees', max: 12 },
  { label: 'Energy Reclaimed', value: 89.4, unit: 'kWh', max: 150 },
  { label: 'Waste Prevented', value: 23.1, unit: 'kg', max: 50 },
];

export interface QuantumChoice {
  id: string;
  label: string;
  probability: number;
  color: string;
}

export const QUANTUM_CHOICES: QuantumChoice[] = [
  { id: 'q1', label: 'Execute Now', probability: 73, color: '#00FF66' },
  { id: 'q2', label: 'Defer 24h', probability: 18, color: '#00F0FF' },
  { id: 'q3', label: 'Dismiss', probability: 9, color: '#7000FF' },
];

export const EXTENDED_INTENT_CARDS: IntentCard[] = [
  {
    id: 'card-4',
    title: 'Circadian Meal Optimization',
    telemetry: '19:45 Window | Calorie Deficit On Track',
    description: 'Your nutrition agent recommends a high-protein post-workout meal. Auto-orders from preferred vendor (£8.50).',
    amount: 8.5,
    base_price: 8.5,
    category: 'sport',
    icon: 'Activity',
    actionLabel: 'AUTO-ORDER MEAL',
    holdToExecute: false,
  },
  {
    id: 'card-5',
    title: 'Smart Energy Grid Rebalance',
    telemetry: 'Off-Peak Window | 23% Tariff Drop',
    description: 'Shifting heavy appliance load to 02:00-05:00 window. Estimated savings £6.20/mo on electricity.',
    amount: 6.2,
    base_price: 6.2,
    category: 'capital',
    icon: 'TrendingUp',
    actionLabel: 'AUTO-REBALANCE GRID',
    holdToExecute: false,
  },
];
