// TenFold: sends the evening streak reminders (web push) to players who played yesterday but not yet
// today. On Sundays it also tells them where they stand in their weekly league.
// Schedule it once a day at about 7pm UK time (Supabase: Integrations → Cron → a job that calls this
// Edge Function, e.g. "30 18 * * *" in UTC). Keep "Enforce JWT verification" ON: the scheduler signs its calls.
//
// It makes its own VAPID key pair the first time it runs and keeps it in public.push_config, so there
// are no keys to copy anywhere. SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided by Supabase.
import webpush from 'npm:web-push@3.6.7';
import { createClient } from 'npm:@supabase/supabase-js@2.49.1';

const db = createClient(Deno.env.get('SUPABASE_URL') ?? '', Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '', {
  auth: { persistSession: false },
});
const DIVISIONS = ['Bronze', 'Silver', 'Gold', 'Platinum', 'Emerald', 'Diamond', 'Champion', 'Legend'];
const SITE = Deno.env.get('TENFOLD_SITE') ?? 'https://tenfoldonline.com';

type Due = { endpoint: string; p256dh: string; auth: string; streak: number; division: number | null; rank: number | null };

async function keys() {
  const { data, error } = await db.from('push_config').select('public_key, private_key').eq('id', 1).maybeSingle();
  if (error) throw error;
  if (data) return data;
  const k = webpush.generateVAPIDKeys();
  const row = { id: 1, public_key: k.publicKey, private_key: k.privateKey };
  const ins = await db.from('push_config').upsert(row, { onConflict: 'id', ignoreDuplicates: true });
  if (ins.error) throw ins.error;
  const again = await db.from('push_config').select('public_key, private_key').eq('id', 1).single(); // in case two runs raced
  if (again.error) throw again.error;
  return again.data;
}

export function message(d: Due, sunday: boolean) {
  if (sunday && d.rank != null && d.division != null) {
    const league = `${DIVISIONS[d.division] ?? 'Your'} League`;
    return { title: `🏆 Your ${league} ends tonight`, body: `You're #${d.rank}. Play today's ten and climb before midnight!` };
  }
  if (d.streak >= 2) return { title: `🔥 Your ${d.streak}-day streak ends at midnight`, body: "Today's TenFold show is waiting. Don't lose it now!" };
  return { title: "🎬 Today's TenFold show is live", body: 'Ten new questions. Play now to start a streak!' };
}

export async function run(now = new Date()) {
  const k = await keys();
  webpush.setVapidDetails(SITE, k.public_key, k.private_key);
  const { data, error } = await db.rpc('reminders_due');
  if (error) throw error;
  const due = (data ?? []) as Due[];
  const sunday = now.getUTCDay() === 0;
  const sent: string[] = [], gone: string[] = [];
  for (const d of due) {
    const m = message(d, sunday);
    try {
      await webpush.sendNotification({ endpoint: d.endpoint, keys: { p256dh: d.p256dh, auth: d.auth } },
        JSON.stringify({ ...m, url: `${SITE}/?utm_source=reminder` }), { TTL: 6 * 3600, urgency: 'normal' });
      sent.push(d.endpoint);
    } catch (e) {
      const code = (e as { statusCode?: number }).statusCode;
      if (code === 404 || code === 410) gone.push(d.endpoint); // the phone unsubscribed
      else console.log('push failed', code, (e as Error).message);
    }
  }
  const done = await db.rpc('reminders_sent', { p_sent: sent, p_gone: gone });
  if (done.error) throw done.error;
  return { due: due.length, sent: sent.length, gone: gone.length };
}

if (import.meta.main) {
  Deno.serve(async () => {
    try {
      return new Response(JSON.stringify(await run()), { headers: { 'Content-Type': 'application/json' } });
    } catch (e) {
      console.error('reminders failed', (e as Error).message);
      return new Response('failed', { status: 500 });
    }
  });
}
