# Putting TenFold live

About an hour of clicking, no coding. You need accounts at a domain registrar, Supabase (free) and Netlify (free).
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
   Then `06_accounts.sql`, `07_answer_stats.sql`, `08_cases.sql`, `09_social.sql` (duels, leagues, events, name reports) `10_modes.sql` (Rare Answers) and `11_daily.sql` (twist rounds, golden question, live answer stats).
4. **Project Settings → API**: copy the **Project URL** and the **anon public** key into `public/config.js`:
   ```js
   supabaseUrl: 'https://abcdefghijkl.supabase.co',
   supabaseAnonKey: 'eyJ...',
   ```
   The anon key is meant to be public. Never put the `service_role` key in the site.

## 3. Put the site online (Netlify)
Easiest: go to [app.netlify.com/drop](https://app.netlify.com/drop) and drag the **`public`** folder onto the page.
Or connect the GitHub repository with **base directory** `daily-trivia` so every push deploys automatically.

Then **Domain management → Add a domain** → `tenfoldonline.com`, and follow Netlify's instructions to point the domain
at it from your registrar. HTTPS is set up for you. `www.tenfoldonline.com` redirects to `tenfoldonline.com`.

## 4. Turn on sharing and payments
In `public/config.js`:
- `shareUrl: 'https://tenfoldonline.com'`, so shared results link back to the game.
- `paymentLink`: your Stripe Payment Link for the £3.99/month subscription. In the Payment Link's
  confirmation message, show subscribers the unlock code (see the README).

Add your contact email where it says `[add your contact email here]` in `public/privacy.html` and `public/terms.html`.
Redeploy after any change (drag the folder again, or push to GitHub).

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
