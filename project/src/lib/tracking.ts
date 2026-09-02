export interface InteractionEvent {
  id: string;
  category: string;
  action_taken: 'EXECUTED' | 'DISMISSED';
  time_of_day: string;
  spend_amount: number;
  timestamp: number;
  card_title: string;
}

const STORAGE_KEY = 'aether_interaction_history';

export function getInteractionHistory(): InteractionEvent[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as InteractionEvent[];
  } catch {
    return [];
  }
}

export function logInteraction(
  category: string,
  action_taken: 'EXECUTED' | 'DISMISSED',
  spend_amount: number,
  card_title: string
): InteractionEvent {
  const now = new Date();
  const event: InteractionEvent = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    category,
    action_taken,
    time_of_day: getTimeOfDay(now),
    spend_amount,
    timestamp: now.getTime(),
    card_title,
  };

  const history = getInteractionHistory();
  history.unshift(event);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(history));

  return event;
}

export function clearInteractionHistory(): void {
  localStorage.removeItem(STORAGE_KEY);
}

function getTimeOfDay(date: Date): string {
  const h = date.getHours();
  if (h < 6) return 'Late Night';
  if (h < 12) return 'Morning';
  if (h < 17) return 'Afternoon';
  if (h < 21) return 'Evening';
  return 'Night';
}
