// TenFold settings. This is the only file you need to edit to go live.
window.TENFOLD_CONFIG = {
  // Online leaderboards (Supabase: Project Settings -> API). Leave empty to play offline only.
  supabaseUrl: 'https://uztbgtmssptzcuhgtorf.supabase.co',
  supabaseAnonKey: 'sb_publishable_pWyJ6uMR2UY5ZcFtBT04fw_bWdCd5C4',  // publishable key (safe to be public)

  // TenFold Unlimited: one payment, everything unlocked for good. Use PayPal (paypalClientId) or Stripe (paymentLink).
  paypalClientId: '',       // your PayPal app's Client ID (public), from developer.paypal.com -> Apps & Credentials (GO-LIVE.md, "PayPal")
  paypalEnv: 'sandbox',     // 'sandbox' while testing, 'live' for real payments (must match PAYPAL_ENV in Supabase)
  paymentLink: 'https://buy.stripe.com/cNi28rdT65dM8GC8z2eQM02',          // or a Stripe Payment Link, e.g. 'https://buy.stripe.com/...'  (see GO-LIVE.md, "Payments")
  portalLink: '',           // Stripe customer portal login link, only for old Stripe subscriptions
  price: '£3.99',

  // Added to shared results once the site is live, e.g. 'https://tenfoldonline.com'
  shareUrl: 'https://tenfoldonline.com',
};
