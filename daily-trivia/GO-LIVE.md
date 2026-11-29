# Putting TenFold live

About an hour of clicking, no coding. You need accounts at Supabase (free to start) and Stripe (takes a cut of each payment).
The only file you edit is `public/config.js`.

## 1. Get the domain
Domain: `tenfoldonline.com` (bought at Fasthosts).
roughly $35–60 a year. If it's taken, pick another name (for example `playtenfold.com` or `tenfold.quiz`) and swap it in
wherever `tenfoldonline.com` appears: `public/index.html`, `public/robots.txt`, `public/sitemap.xml` and `public/_redirects`.

## 2. Set up the leaderboard database (Supabase)
1. Create a project at [supabase.com](https://supabase.com) (the free plan is fine to start).
2. **Authentication → Sign In / Providers**: turn on **Allow anonymous sign-ins**. Players get an account
   automatically, with no email or password.
3. **SQL Editor → New query**: paste and run each file in `supabase/`, in order:
   `01_schema.sql`, then `02_…`, `03_…`, `04_…`, `05_…` (these load two years of daily questions).
   Then `06_accounts.sql`, `07_answer_stats.sql`, `08_cases.sql`, `09_social.sql` (duels, leagues, events, name reports) `10_modes.sql` (Rare Answers), `11_daily.sql` (twist rounds, golden question, live answer stats) and `12_launch.sql` (subscriptions, account deletion, usage stats).
4. **Project Settings → API**: copy the **Project URL** and the **anon public** key into `public/config.js`:
   ```js
   supabaseUrl: 'https://abcdefghijkl.supabase.co',
   supabaseAnonKey: 'eyJ...',
   ```
   The anon key is meant to be public. Never put the `service_role` key in the site.

## 3. Put the site online
The site is on GitHub Pages: every push to `main` deploys it (`.github/workflows/deploy-tenfold.yml`), with
`tenfoldonline.com` pointed at GitHub Pages from Fasthosts.

## 4. Payments, accounts and stats
Do all of this in Stripe's **test mode** first (pay with card `4242 4242 4242 4242`, any future date, any CVC), check
Unlimited switches on, then repeat steps B2–B6 in live mode with the live link, webhook and key.
**Secret keys only ever go in Supabase's Edge Function secrets. Never in `config.js`, the website, GitHub or a chat.**

### A. Supabase
1. **SQL Editor**: run `supabase/12_launch.sql`.
2. **Authentication → URL Configuration**: Site URL `https://tenfoldonline.com`, and add `https://tenfoldonline.com/**`
   to Redirect URLs (password reset links land there).
3. **Authentication → Emails → SMTP Settings**: set up your own email sender, for example [Resend](https://resend.com)
   (free for 3,000 emails a month) with a `noreply@tenfoldonline.com` address. Supabase's built-in sender only
   emails your own team and only a few an hour, so players would never get their reset links.
4. Keep **Confirm email** off (Authentication → Sign In / Providers → Email). The game makes accounts without it.
5. In the game, make your own account (Settings → Account) with your email. Then in the **SQL Editor**, run this with
   your email to see **Owner stats** in Settings:
   ```sql
   insert into public.owners select id from auth.users where email = 'YOUR EMAIL HERE';
   ```

### B. Stripe
1. Make a [Stripe](https://dashboard.stripe.com) account and fill in your business and bank details.
   In **Settings → Business → Public details** add `https://tenfoldonline.com/terms.html` as your terms of service
   and `https://tenfoldonline.com/privacy.html` as your privacy policy.
2. **Product catalogue → Add product**: "TenFold Unlimited", **Recurring**, **£3.99**, **Monthly**.
3. **Payment Links → New** for that product:
   - **After payment**: "Don't show confirmation page", redirect to `https://tenfoldonline.com/?paid=1`.
   - Tick **Require customers to accept your terms of service**.
   - Copy the link (`https://buy.stripe.com/...`) into `paymentLink` in `public/config.js`.
4. **Settings → Billing → Customer portal**: turn it on; allow cancelling (at the end of the billing period) and updating
   payment methods. Copy its **login link** (`https://billing.stripe.com/p/login/...`) into `portalLink` in `public/config.js`.
5. **The webhook function** (Supabase → **Edge Functions → Deploy a new function → Via editor**):
   name it `stripe-webhook`, paste in `supabase/functions/stripe-webhook/index.ts`, and **Deploy**. Then open the
   function's settings and switch **Enforce JWT verification** (Verify JWT) **off**: Stripe signs its requests instead.
   Its URL is `https://<your-project>.supabase.co/functions/v1/stripe-webhook`.
6. **Stripe → Developers → Webhooks → Add endpoint** (or Workbench → Webhooks → Add destination): that URL, with these events:
   `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated`,
   `customer.subscription.deleted`, `customer.subscription.paused`, `customer.subscription.resumed`,
   `invoice.paid`, `invoice.payment_failed`. Copy its **signing secret** (`whsec_...`).
7. **Stripe → Developers → API keys → Create restricted key**: name it "TenFold webhook", with **Subscriptions: Read**
   (nothing else needed). Copy it (`rk_...`).
8. **Supabase → Edge Functions → Secrets**: add `STRIPE_SECRET_KEY` = the restricted key, and
   `STRIPE_WEBHOOK_SECRET` = the signing secret.
9. Push `config.js` (or ask Claude to) so the site picks up the links. Then subscribe yourself in test mode: you
   should land back on the game with "Welcome to Unlimited", and see the row in **Table Editor → subscriptions**.
   Stripe's webhook page shows each delivery; a red one means a secret or setting above is wrong.

### C. Your details
Fill in `[add your contact email here]` and `[your name or business name...]` in `public/privacy.html` and
`public/terms.html`. Use an email you'll answer, such as `hello@tenfoldonline.com`.

### D. Tagging your posts
Add `?utm_source=` to every link you post, so Owner stats shows which ones bring players who come back:
`https://tenfoldonline.com/?utm_source=tiktok`, `?utm_source=insta-reel3`, `?utm_source=facebook-ad1`.

## 5. Check it works
Open the site on your phone, pick a name, play the daily ten, and look for yourself under 🏆 Rankings.
In Supabase, **Table Editor → daily_runs** shows every run.

## Running it
- **Moderating names**: Table Editor → `players`. Edit or delete a row; deleting a player removes their scores.
- **Questions run out on 26 Nov 2028** (day 730). Before then, rebuild the bank and the daily files
  (see the README) and run the new `02_…`–`05_…` files.
- **Free plan limits**: Supabase pauses free projects after a week with no activity and has usage caps. Once you have
  regular players, the Pro plan ($25/month) removes the pause.
- **Fake accounts**: anyone can make new anonymous accounts. Supabase limits sign-ups per IP address; if it becomes a
  problem, turn on CAPTCHA under Authentication → Attack Protection.
