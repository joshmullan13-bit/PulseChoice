const WEBHOOK_URL = 'https://hook.eu1.make.com/ual2uo1h5w3hdmbp2dbm5p4r9y2h1esv';

export interface FetchCardsPayload {
  action: 'FETCH_CARDS';
  user_id: string;
}

export interface ExecuteCardPayload {
  action: 'EXECUTE_CARD';
  user_id: string;
  card_id: string;
  card_title: string;
  base_price: number;
  convenience_fee: number;
  total_billed: number;
  timestamp: string;
}

export async function fetchCardsFromEngine(userId: string, signal?: AbortSignal): Promise<unknown> {
  const payload: FetchCardsPayload = { action: 'FETCH_CARDS', user_id: userId };
  const res = await fetch(WEBHOOK_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal,
  });
  if (!res.ok) throw new Error(`Engine responded ${res.status}`);
  return res.json();
}

export async function executeCardOnEngine(
  userId: string,
  card: { id: string; title: string; amount: number },
  signal?: AbortSignal,
): Promise<unknown> {
  const convenienceFee = 2.5;
  const payload: ExecuteCardPayload = {
    action: 'EXECUTE_CARD',
    user_id: userId,
    card_id: card.id,
    card_title: card.title,
    base_price: card.amount,
    convenience_fee: convenienceFee,
    total_billed: card.amount + convenienceFee,
    timestamp: new Date().toISOString(),
  };
  const res = await fetch(WEBHOOK_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal,
  });
  if (!res.ok) throw new Error(`Engine responded ${res.status}`);
  return res.json();
}
