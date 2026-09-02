import type { IntentCard } from './types';

export const INTENT_CARDS: IntentCard[] = [
  {
    id: 'card-1',
    title: 'Optimal Recovery & Court Slot',
    telemetry: '28°C Weather Window | 18:30 Prime Time',
    description: 'Indoor Court #2 open at local facility (£12). Auto-route shuttle & pre-order electrolyte drink.',
    amount: 12.0,
    base_price: 12.0,
    category: 'sport',
    icon: 'Activity',
    actionLabel: 'BIOMETRIC HOLD TO EXECUTE',
    holdToExecute: true,
  },
  {
    id: 'card-2',
    title: 'Alicante Sunset Flight Drop',
    telemetry: '42% Price Drop Detected | Matching Weekend Window',
    description: 'Seats dropped to £38. Auto-reserves seat 12A and syncs calendar.',
    amount: 38.0,
    base_price: 38.0,
    category: 'travel',
    icon: 'Plane',
    actionLabel: 'ONE-TAP AUTO-RESERVE',
    holdToExecute: false,
  },
  {
    id: 'card-3',
    title: 'Unused Streaming Reclamation',
    telemetry: '38 Days Inactive | Waste Detected',
    description: 'Direct API cancellation payload drafted. Reclaims £14.99/mo instantly.',
    amount: 14.99,
    base_price: 14.99,
    category: 'capital',
    icon: 'TrendingUp',
    actionLabel: 'ONE-TAP AUTO-CANCEL',
    holdToExecute: false,
  },
];

export const TERMINAL_LOGS = [
  '[+] Intercepting API Gateway...',
  '[+] Verifying Biometric Key...',
  '[+] Establishing Secure Tunnel...',
  '[+] Executing Payload via Merchant Endpoint...',
  '[+] Confirming Transaction Hash...',
  '[✓] TRANSACTION COMPLETE',
];
