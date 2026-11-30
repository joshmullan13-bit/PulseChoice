# TenFold: the daily trivia challenge

Ten general-knowledge questions a day, the same ten for everyone, one attempt, with online rankings.
To put it live at tenfoldonline.com, follow **[GO-LIVE.md](GO-LIVE.md)**.

- **Speed bonus**: up to +50% points for answering fast (20 s per question; the clock keeps running if you leave).
- **Combos**: consecutive right answers multiply points ×1.2 → ×1.5 → ×2 → ×2.5.
- **3D game show**: a host sits you at a lit table, talks you through the round (speech bubbles and voice), and reacts
  to every answer. Built with Three.js (`public/stage.js`); if WebGL or the library isn't available the game stays 2D.
- **Mystery cases**: before question 10 you pick one of four cases hiding 25%, 50%, 75% or 100% of your score.
  Online, the server shuffles the cases and opens yours (`supabase/08_cases.sql`).
- **Studio production**: soft shadows, studio reflections, glow (bloom) in the studio views, moving-head light beams,
  a video wall behind the host, confetti cannons for a perfect ten, and game-show beats: a drumroll "final answer?" pause
  with the lights dropping before every reveal, crowd applause, cheers and "aww"s, musical stings and a heartbeat on the
  final question. The sounds are synthesised (no audio files). Heavy effects switch off on slow phones, or in Settings.
- **The card table** (3D): you walk on and sit down, the host holds the question up on a whiteboard, four answer cards are
  dealt to you, and you pick one up to look at it before locking it in. Without WebGL the same game shows as normal buttons.
- **The daily ten, season 2** (`public/twists.js`, `supabase/11_daily.sql`): from day #3, questions 3, 6 and 9 are twist
  rounds (emoji riddles, odd one out, which came first, closest guess, who said it), one question a day is the golden
  question (triple points), and after each answer players see how many others got it right. After editing
  `public/twists.js`, run `node tools/export_twists_sql.js` and run the new `supabase/11_daily.sql`.
- **Free plan = the daily ten.** Everything else needs Unlimited (£3.99/month), including the modes below.
- **Unlimited modes**: Quick Ten, Survival, Pick a topic, **Type It** (no options; typos forgiven), **Rare Answers** (five open
  questions a day; rarer right answers score more, counted across all players by `supabase/10_modes.sql`), **List Rush**
  (name as many as you can in 60 seconds; lists in `public/lists.js`) and **Clue Word** (a five-letter answer to a trivia
  clue in six tries; `public/words.js`). Code in `public/modes.js`.
- **Social modes** (`supabase/09_social.sql`): 1v1 duels by link, friend leagues with a weekly table and a crown
  for last week's winner, "beat my score" links, a Christmas advent quiz (`public/advent.js`, 1 to 24 December) and
  Friday Pub Quiz Night (8pm to 10pm UK time, live leaderboard). Duel and event scores come from the player's device.
- **Daily missions**, a picture share card for stories, calendar reminders, and a rude-name filter with player reports.
- **Big screens**: on laptops and desktops the host fills the left of the screen and the game sits in a panel on the right.
- **Host voice**: an Irish host recorded as audio clips (`public/voice/`). His lines are in `public/host-lines.js`;
  after changing them, re-record with `tools/voice/make_voice.py` (setup steps at the top of that file).
- **Lifelines** (once per day each): 50:50, Freeze the clock, Double or nothing.
- **Rankings**: today, this week, all time and streaks, plus your rank after every daily.
- Shareable results, answer review, sound and vibration, light theme, installable offline web app.

## Layout
| Folder | What's in it |
| --- | --- |
| `public/` | The website. This is the folder you host. Settings are in `public/config.js`. |
| `supabase/` | The leaderboard database: schema and two years of daily questions, to run in Supabase. |
| `tools/` | Scripts that build the question bank, the daily files and the images, plus tests. |

## Run locally
```
cd daily-trivia/public && python3 -m http.server 8080
```
Without Supabase settings in `config.js` the game runs fully offline, keeping scores on the device.

## Online rankings: how they stay fair
The server runs the daily ten (`supabase/01_schema.sql`). It sends one question at a time and never sends an answer
before the player has answered. It times each answer on its own clock (20 seconds plus 1.5 seconds for the network)
and works out the score with the same rules as the app. A player can't submit a score, replay a day, take extra time
or see an answer early. Players sign in anonymously (no email) and pick a unique leaderboard name.

What it can't stop: the whole question bank ships with the game for Unlimited and offline play, so a determined cheater
could build a tool that looks answers up within the 20 seconds. Keeping every daily question off the device would
close that gap, at the cost of Unlimited losing those questions.

If the server can't be reached, players can play the daily offline; that round isn't ranked.

### Tests
- `tools/test/test_backend.js`: 87 checks of the database rules against a local PostgreSQL with
  `tools/test/supabase_shim.sql` (a stand-in for Supabase's auth schema and roles) and `supabase/*.sql` loaded.
- `tools/test/fake_supabase.js`: a small stand-in for the Supabase API on top of that database, so the real app
  (with the real Supabase client library) can be played end to end in a browser.

## Game modes
- **Daily ten** (free): the same ten questions for everyone, one attempt a day, easy to hard.
- **Unlimited** (£3.99/month, first Quick Ten free):
  - **Quick Ten**: ten fresh questions with the final wager.
  - **Survival**: keep answering until you lose three lives; easy for 5, medium until 15, then hard. Free players get
    one free run a day, and surviving 30 questions wins 24 hours of Unlimited (subscribers win a streak shield).
  - **Pick a topic**: ten questions from one of 23 categories (flags, capitals, movies, science, ...).
- **Progress**: daily streak and shields, XP levels, 20 badges, personal bests per mode, accuracy.
- Players can report a bad question from the answer review; it's hidden for them, and Settings can copy the list.

## Payments, accounts and stats
Settings live in `public/config.js` (`paymentLink`, `price`, `shareUrl`; `portalLink` only for old monthly subscribers). Setup steps are in `GO-LIVE.md`, section 4.
Unlimited is a one-off £3.99 purchase.

- **Buying:** the "Unlock everything" button asks for a free account first (so Unlimited follows the player to any device),
  then opens the Stripe Payment Link with `client_reference_id` set to the player's account ID and their email filled in.
  Stripe sends them back to `/?paid=1`. Until `paymentLink` is set, the button says subscriptions aren't open yet.
- **Recording it:** `supabase/functions/stripe-webhook` (a Supabase Edge Function) checks Stripe's signature and writes
  a `lifetime` row to `public.subscriptions` (`supabase/12_launch.sql`); a full refund (`charge.refunded`) marks it `refunded`.
  Monthly subscriptions are still understood, in case you ever offer one. Players can't read or
  write that table; `get_me()` tells the app whether their Unlimited is paid up. Cancelling, renewals, failed payments
  and refunds all arrive the same way. Test it with `tools/test/test_webhook.ts` (Deno).
- **Managing:** Settings shows "Manage subscription", which opens the Stripe customer portal (`portalLink`).
  "Already subscribed? Sign in" brings Unlimited to a new device.
- **Owner code:** a hash in `CODE_HASHES` at the top of `public/app.js` unlocks Unlimited on one device for the owner.
- **Accounts:** email and password, with "Forgot your password?" (Supabase sends the reset link; needs custom SMTP).
  Settings, "Your data", Delete removes the account and everything linked to it (`delete_my_account()`).
- **Usage stats:** first-party only. `track()` records visits, games started and finished, shares, paywall views,
  checkouts, sign-ups and errors, with where new players came from (`?utm_source=`, the referring site, or a
  challenge/duel/league link). Players can switch it off in Settings. Owners (rows in `public.owners`) see
  Settings, "Owner stats": daily players, new players, plays, shares, sales funnel, sources and retention.

## Weekly leagues and streak reminders
- **Weekly League** (free, `supabase/13_engage.sql`): finish a daily ten and you join a group of up to 30 players in
  your division (Bronze, Silver, Gold, Platinum, Emerald, Diamond, Champion, Legend). Points are the week's
  daily-ten scores from the server. Weeks run Monday to Sunday; the top 5 move up and the bottom 5 move down (groups of
  10 or more). Groups are settled the first time anyone opens the league after the week ends, and each player sees
  their result once. Private friend leagues (`09_social.sql`) are separate and part of Unlimited.
- **Streak reminders** (web push): players opt in after a daily ten or in Settings. `supabase/functions/send-reminders`
  runs once a day from Supabase Cron, sends to players who played yesterday but not today (on Sundays it mentions their
  league), and removes dead subscriptions. It makes and stores its own VAPID keys. Tested by `tools/test/test_reminders.ts`.

## Questions
`public/questions.js` holds about 13,600 questions plus a two-year daily schedule. It is generated; don't edit it by hand.

| Source | Questions | Notes |
| --- | --- | --- |
| Hand-written (`tools/curated_questions.js`) | 249 | |
| Fact tables (`tools/authored.py`) | ~950 | Authors, directors, artists, landmarks, rivers, state capitals, gods, Olympics, units, food, languages... |
| Generated from data (`tools/generated.py`) | ~1,300 | Capitals, flags, borders, currencies, languages, areas, elements, Roman numerals |
| OpenTriviaQA, filtered (`tools/otqa.py`) | ~11,150 | Dated, broken, obscure, offensive and picture questions removed; difficulty estimated |

The first three groups are "checked" (right by construction or hand-checked). The daily ten use mostly checked
questions: 3 easy, 3 medium and 2 hard checked, plus 2 approachable community questions. Unlimited mixes in more
community questions. Community questions weren't individually verified, so expect the occasional dated or wrong one;
the report button exists for that.

### Rebuilding the bank
```
git clone --depth 1 https://github.com/uberspot/OpenTriviaQA.git /tmp/otqa
cd /tmp && npm pack wordlist-english world-countries periodic-table && for f in *.tgz; do mkdir -p "${f%.tgz}" && tar xzf "$f" -C "${f%.tgz}"; done
python3 tools/build_questions.py --otqa /tmp/otqa --words /tmp/wordlist-english-*/package \
  --countries /tmp/world-countries-*/package/countries.json --elements /tmp/periodic-table-*/package/data.json
node tools/export_daily_sql.js   # rewrites supabase/02_... to 05_... for the online daily
node tools/export_daily_index.js # rewrites public/daily.js, the small file the game loads first
```
To add questions, add rows to `tools/authored.py` or `tools/curated_questions.js` and rebuild. Rebuilding changes
the daily schedule, so run the new `supabase/02_`–`05_` files in Supabase right after deploying the new site.

### Licences
- OpenTriviaQA questions: CC BY-SA 4.0. The adapted questions in `public/questions.js` and `supabase/02_`–`05_` are therefore also CC BY-SA 4.0,
  and the game must credit the source (it does, in How to play). Selling the game is allowed.
- Host voices (`public/voice/michael/`, `public/voice/santa/`): synthesised with Kokoro-82M (Apache 2.0), voices am_michael and
  am_santa, by `tools/voice/make_voice.py` from `public/host-lines.js`. Michael hosts all year, Santa all December. Credited in How to play and the terms.
- Country data: ODbL 1.0 (mledoze/countries). Element data: ISC (periodic-table).
