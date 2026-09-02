export interface Execution {
  id: string;
  title: string;
  amount: number;
  base_price: number;
  convenience_fee: number;
  total_billed: number;
  status: 'SUCCESS' | 'AUTO-REFUNDED' | 'EXECUTED';
  category: string;
  created_at: string;
  yield_drop?: number;
  yield_perk?: string | null;
}

export interface Agent {
  id: string;
  agent_key: string;
  name: string;
  status: string;
  detail: string;
  is_active: boolean;
  created_at: string;
}

export interface AppConfig {
  id: number;
  money_saved: number;
  hours_saved: number;
  total_executions: number;
  pro_mode: boolean;
  autonomy_level: number;
  daily_spend_limit: number;
}

export interface IntentCard {
  id: string;
  title: string;
  telemetry: string;
  description: string;
  amount: number;
  base_price: number;
  category: 'sport' | 'travel' | 'capital';
  icon: string;
  actionLabel: string;
  holdToExecute: boolean;
}
