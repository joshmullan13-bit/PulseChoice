// TenFold settings. This is the only file you need to edit to go live.
window.TENFOLD_CONFIG = {
  // Online leaderboards (Supabase: Project Settings -> API). Leave empty to play offline only.
  supabaseUrl: 'https://uztbgtmssptzcuhgtorf.supabase.co',
  supabaseAnonKey: 'sb_publishable_pWyJ6uMR2UY5ZcFtBT04fw_bWdCd5C4',  // publishable key (safe to be public)

  // TenFold Unlimited: one payment, everything unlocked for good
  paymentLink: '',          // your Stripe Payment Link, e.g. 'https://buy.stripe.com/...'  (see GO-LIVE.md, "Payments")
  portalLink: '',           // your Stripe customer portal login link, e.g. 'https://billing.stripe.com/p/login/...'
  price: '£3.99',

  // Added to shared results once the site is live, e.g. 'https://tenfoldonline.com'
  shareUrl: 'https://tenfoldonline.com',
};
