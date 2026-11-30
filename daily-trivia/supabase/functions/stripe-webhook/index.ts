// TenFold: Stripe tells this function when someone buys Unlimited (a one-off payment, recorded as
// status 'lifetime'), when a payment is refunded, and, for any monthly subscriptions, when they renew,
// cancel or stop paying. It records that in public.subscriptions; the app reads it back through get_me().
//
// Secrets it needs (Supabase: Edge Functions -> Secrets; never put them in the website):
//   STRIPE_SECRET_KEY       your Stripe secret key (sk_live_... or a restricted key with read access to subscriptions)
//   STRIPE_WEBHOOK_SECRET   the signing secret of the webhook endpoint you add in Stripe (whsec_...)
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided by Supabase automatically.
//
// It must be deployed with "Verify JWT" switched OFF (Stripe can't send a Supabase login);
// instead every request is checked against Stripe's signature.
import Stripe from 'npm:stripe@17.7.0';
import { createClient } from 'npm:@supabase/supabase-js@2.49.1';

const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY') ?? '', { httpClient: Stripe.createFetchHttpClient() });
const cryptoProvider = Stripe.createSubtleCryptoProvider();
const db = createClient(Deno.env.get('SUPABASE_URL') ?? '', Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '', {
  auth: { persistSession: false },
});
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Newer Stripe API versions keep the paid-up date on the subscription's items.
function periodEnd(sub: Stripe.Subscription): string | null {
  // deno-lint-ignore no-explicit-any
  const s = sub as any;
  const t = s.current_period_end ?? s.items?.data?.[0]?.current_period_end ?? null;
  return t ? new Date(t * 1000).toISOString() : null;
}
const custId = (c: string | Stripe.Customer | Stripe.DeletedCustomer | null) => (typeof c === 'string' ? c : c?.id ?? null);

async function record(sub: Stripe.Subscription, playerId?: string | null) {
  const row = {
    customer: custId(sub.customer),
    subscription: sub.id,
    status: sub.status,
    period_end: periodEnd(sub),
    cancelling: !!sub.cancel_at_period_end || !!sub.cancel_at,
    updated_at: new Date().toISOString(),
  };
  if (playerId) {
    const { error } = await db.from('subscriptions').upsert({ player_id: playerId, ...row }, { onConflict: 'player_id' });
    if (error) throw error;
    return;
  }
  const { data, error } = await db.from('subscriptions').update(row).eq('customer', row.customer).select('player_id');
  if (error) throw error;
  // Not seen this customer yet (events can arrive out of order): the checkout event will fill it in.
  if (!data || !data.length) console.log('no player yet for customer', row.customer);
}

// A one-off purchase: Unlimited for good, until refunded.
async function recordPurchase(s: Stripe.Checkout.Session, playerId: string) {
  const pi = typeof s.payment_intent === 'string' ? s.payment_intent : s.payment_intent?.id ?? s.id;
  const { error } = await db.from('subscriptions').upsert({
    player_id: playerId, customer: custId(s.customer), subscription: pi, status: 'lifetime',
    period_end: null, cancelling: false, updated_at: new Date().toISOString(),
  }, { onConflict: 'player_id' });
  if (error) throw error;
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('ok');
  const body = await req.text();
  let event: Stripe.Event;
  try {
    event = await stripe.webhooks.constructEventAsync(
      body, req.headers.get('stripe-signature') ?? '', Deno.env.get('STRIPE_WEBHOOK_SECRET') ?? '', undefined, cryptoProvider);
  } catch (e) {
    console.log('bad signature', (e as Error).message);
    return new Response('Bad signature', { status: 400 });
  }
  try {
    switch (event.type) {
      case 'checkout.session.completed':
      case 'checkout.session.async_payment_succeeded': {
        const s = event.data.object as Stripe.Checkout.Session;
        const playerId = s.client_reference_id;
        if (!playerId || !UUID.test(playerId)) {
          console.log('checkout without a TenFold player', s.id);
          break;
        }
        if (s.mode === 'payment') {
          // Bank payments can arrive later (async_payment_succeeded); cards are paid straight away.
          if (s.payment_status === 'paid') await recordPurchase(s, playerId);
          break;
        }
        if (!s.subscription) break;
        const sub = await stripe.subscriptions.retrieve(typeof s.subscription === 'string' ? s.subscription : s.subscription.id);
        await record(sub, playerId);
        break;
      }
      case 'charge.refunded': {
        // A full refund of a one-off purchase takes Unlimited away again.
        const ch = event.data.object as Stripe.Charge;
        const pi = typeof ch.payment_intent === 'string' ? ch.payment_intent : ch.payment_intent?.id;
        if (!pi || !ch.refunded) break;
        const { error } = await db.from('subscriptions').update({ status: 'refunded', updated_at: new Date().toISOString() })
          .eq('subscription', pi).eq('status', 'lifetime');
        if (error) throw error;
        break;
      }
      case 'charge.dispute.created':
      case 'charge.dispute.closed': {
        // A chargeback takes Unlimited away; it comes back only if the dispute is won.
        const d = event.data.object as Stripe.Dispute;
        const pi = typeof d.payment_intent === 'string' ? d.payment_intent : d.payment_intent?.id;
        if (!pi) break;
        const won = event.type === 'charge.dispute.closed' && d.status === 'won';
        if (event.type === 'charge.dispute.closed' && !won) break;
        const { error } = await db.from('subscriptions').update({ status: won ? 'lifetime' : 'disputed', updated_at: new Date().toISOString() })
          .eq('subscription', pi).eq('status', won ? 'disputed' : 'lifetime');
        if (error) throw error;
        break;
      }
      case 'customer.subscription.created':
      case 'customer.subscription.updated':
      case 'customer.subscription.deleted':
      case 'customer.subscription.paused':
      case 'customer.subscription.resumed': {
        // Read it fresh so a late, out-of-order event never overwrites newer news.
        const sub = event.data.object as Stripe.Subscription;
        const fresh = event.type === 'customer.subscription.deleted' ? sub : await stripe.subscriptions.retrieve(sub.id);
        await record(fresh);
        break;
      }
      case 'invoice.paid':
      case 'invoice.payment_failed': {
        // deno-lint-ignore no-explicit-any
        const inv = event.data.object as any;
        const subId = inv.subscription ?? inv.parent?.subscription_details?.subscription;
        if (subId) await record(await stripe.subscriptions.retrieve(typeof subId === 'string' ? subId : subId.id));
        break;
      }
    }
  } catch (e) {
    console.error('webhook failed', event.type, (e as Error).message);
    return new Response('Try again', { status: 500 }); // Stripe retries
  }
  return new Response(JSON.stringify({ received: true }), { headers: { 'Content-Type': 'application/json' } });
});
