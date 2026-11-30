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
Unlimited switches on, then repeat it in live mode (step B9).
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

**Then run `supabase/14_server_access.sql`** in the SQL Editor. Newer Supabase projects don't let the server functions
use new tables until you do ("permission denied for table subscriptions" in a function's logs means this step is missing).
Secret names must match exactly (capitals and underscores), e.g. `STRIPE_SECRET_KEY`, not a name of your own.

### B. PayPal (recommended)
Players pay £3.99 once with their PayPal account, or with a debit or credit card (no PayPal account needed).
1. Make a **PayPal Business** account at paypal.com/uk/business (free; you can upgrade a personal account). Confirm
   your email and link your bank account.
2. Go to **developer.paypal.com**, log in with that account, and open **Apps & Credentials**.
   Start on the **Sandbox** tab (test money) and click **Create App** (name: TenFold, type: Merchant).
   You'll see a **Client ID** and a **Secret**.
3. **Supabase → Edge Functions → Secrets**: add `PAYPAL_CLIENT_ID` = the Client ID, `PAYPAL_SECRET` = the Secret,
   and `PAYPAL_ENV` = `sandbox`. **Never put the Secret anywhere else.**
4. **Supabase → Edge Functions → Deploy a new function → Via editor**: name it `paypal`, paste in
   `supabase/functions/paypal/index.ts`, **Deploy**. Leave **Enforce JWT verification** ON.
5. Put the **Client ID** (not the secret) in `paypalClientId` in `public/config.js`, or send it to Claude. It's public.
6. Test: make an account in the game, tap Unlock everything, and pay with a sandbox test buyer
   (developer.paypal.com → Testing tools → Sandbox accounts lists a "Personal" buyer with a password).
   Unlimited should switch on, and a row with status `lifetime` appears in **Table Editor → subscriptions**.
7. Going live: switch to the **Live** tab in Apps & Credentials, create the app there, and replace the three secrets
   (`PAYPAL_ENV` = `live`) and the Client ID in config.js with the live ones.
Refunds: refund in PayPal as normal, then in the **SQL Editor** run
`update subscriptions set status = 'refunded' where subscription = 'THE-PAYPAL-CAPTURE-ID';` to take Unlimited away.

**Google Pay and Apple Pay** (optional, shown above the PayPal buttons on phones that support them):
1. In **developer.paypal.com → Apps & Credentials**, open your app and, under **Features**, tick **Google Pay** and
   **Apple Pay**, then Save. Do this on the Sandbox app first, then the Live app. On Live, PayPal may ask you to apply for
   **Advanced/Expanded Checkout** first; it's free and usually quick.
2. Google Pay then just works: the button appears on Android phones and in Chrome when the player has a card saved.
3. Apple Pay needs the domain checked: in PayPal, **Apple Pay → Manage → Add domain** → `tenfoldonline.com`, and download
   the **domain association file** PayPal gives you. Save it as
   `public/.well-known/apple-developer-merchantid-domain-association` (no file extension), or send it to Claude,
   then click **Register** in PayPal once it's live. The button appears in Safari on iPhone, iPad and Mac.
No code changes are needed for either: they use the same `paypal` function and the same £3.99 check.

### B2. Stripe (alternative)
Unlimited is **one payment of £3.99**, kept for good: no subscription.
1. Make a [Stripe](https://dashboard.stripe.com) account and fill in your business and bank details.
   In **Settings → Business → Public details** add `https://tenfoldonline.com/terms.html` as your terms of service
   and `https://tenfoldonline.com/privacy.html` as your privacy policy.
2. **Product catalogue → Add product**: "TenFold Unlimited", **One-off**, **£3.99**.
3. **Payment Links → New** for that product:
   - **After payment**: "Don't show confirmation page", redirect to `https://tenfoldonline.com/?paid=1`.
   - Tick **Require customers to accept your terms of service**.
   - Leave the quantity fixed at 1.
   - Copy the link (`https://buy.stripe.com/...`) into `paymentLink` in `public/config.js` (or send it to Claude).
4. **The webhook function** (Supabase → **Edge Functions → Deploy a new function → Via editor**):
   name it `stripe-webhook`, paste in `supabase/functions/stripe-webhook/index.ts`, and **Deploy**. Then open the
   function's settings and switch **Enforce JWT verification** (Verify JWT) **off**: Stripe signs its requests instead.
   Its URL is `https://<your-project>.supabase.co/functions/v1/stripe-webhook`.
5. **Stripe → Developers → Webhooks → Add endpoint** (or Workbench → Webhooks → Add destination): that URL, with these events:
   `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `charge.refunded`,
   `charge.dispute.created` and `charge.dispute.closed` (a chargeback takes Unlimited away until the dispute is won).
   Copy its **signing secret** (`whsec_...`).
6. **Stripe → Developers → API keys → Create restricted key**: name it "TenFold webhook" and give it read-only access to
   **Checkout Sessions** and **Subscriptions** (everything else **None**). Copy it (`rk_...`).
7. **Supabase → Edge Functions → Secrets**: add `STRIPE_SECRET_KEY` = the restricted key, and
   `STRIPE_WEBHOOK_SECRET` = the signing secret.
8. Buy it yourself in test mode: you should land back on the game with "Welcome to Unlimited", and see a row with
   status `lifetime` in **Table Editor → subscriptions**. Stripe's webhook page shows each delivery; a red one means a
   secret or setting above is wrong. A full refund in Stripe takes Unlimited away again.
9. Then switch Stripe to live mode and repeat steps 2–7 with the live link, webhook and key.

### E. Weekly leagues and streak reminders
1. **SQL Editor**: run `supabase/13_engage.sql` (weekly leagues and reminders). Leagues work straight away.
2. **Edge Functions → Deploy a new function → Via editor**: type the name `send-reminders` first (otherwise Supabase
   makes one up), replace all the example code with `supabase/functions/send-reminders/index.ts`, and **Deploy**.
   Then switch **Enforce JWT verification** OFF: the Cron job can't sign in with the new-style keys. It's safe, as a
   player never gets more than one reminder a day however often it runs.
   It makes its own notification keys the first time it runs, so there's nothing to copy.
3. **Integrations → Cron → Create job**: name it `tenfold-reminders`, schedule `30 18 * * *` (6:30pm UTC, which is
   6:30pm in winter and 7:30pm in summer in the UK), type **Supabase Edge Function**, function `send-reminders`, method POST.
4. Run the job once by hand (**Run now**) so it makes its keys; players can then turn reminders on.
   On iPhone, reminders need TenFold added to the home screen (Share → Add to Home Screen) and opened from there.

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
