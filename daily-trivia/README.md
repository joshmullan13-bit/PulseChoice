# Tenfold: a daily general-knowledge game

Ten questions a day, the same ten for everyone, one attempt. Easy → medium → hard.

- **Speed bonus**: up to +50% points for answering fast (20 s per question; the clock keeps running if you leave).
- **Combos**: consecutive right answers multiply points ×1.2 → ×1.5 → ×2 → ×2.5.
- **Final wager**: before question 10 you see its category and bet 0 / 25 / 50 / 100% of your score.
- **Lifelines** (once per day each): 50:50, Freeze the clock, Double or nothing.
- **Progress**: daily streak 🔥, streak shields 🛡️ (one per 7-day streak, max 2), XP levels, personal best and average, last-7-days chart.
- Shareable result line, answer review, sound + vibration, light theme, installable offline PWA.

## Run locally
```
cd daily-trivia && python3 -m http.server 8080
```
No build step or dependencies. Host the folder on any static host (GitHub Pages, Netlify, Vercel).

## Game modes
- **Daily ten** (free): the same ten questions for everyone, one attempt a day, easy to hard.
- **Unlimited** ($2.99/month, first Quick Ten free):
  - **Quick Ten**: ten fresh questions with the final wager.
  - **Survival**: keep answering until you lose three lives; easy for 5, medium until 15, then hard.
  - **Pick a topic**: ten questions from one of 23 categories (flags, capitals, movies, science, ...).
- **Progress**: daily streak and shields, XP levels, 20 badges, personal bests per mode, accuracy.
- Players can report a bad question from the answer review; it's hidden for them, and Settings can copy the list.

## Payments and unlock codes
Settings live at the top of `app.js`: `PAYMENT_LINK`, `PRICE`, `SHARE_URL` and `CODE_HASHES`.

- **Taking payments:** create a $2.99/month recurring Stripe Payment Link and paste its URL into `PAYMENT_LINK`.
  Until then the Subscribe button says subscriptions aren't open yet.
- **Unlocking:** Unlimited turns on with an unlock code, typed in Settings or opened as a link ending in `#<code>`.
  Only SHA-256 hashes of the codes are in the source. There is an owner code and a subscriber code; put the
  subscriber code on Stripe's "after payment" confirmation page.
- **Limits:** this is a static site, so the unlock lives in the player's browser. A shared subscriber code keeps
  working and isn't cancelled when a subscription ends. For real per-user subscriptions, add accounts and verify
  payments on a server (for example Supabase plus a Stripe webhook).

## Questions
`questions.js` holds about 13,600 questions plus a two-year daily schedule. It is generated; don't edit it by hand.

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
```
To add questions, add rows to `tools/authored.py` or `tools/curated_questions.js` and rebuild.

### Licences
- OpenTriviaQA questions: CC BY-SA 4.0. The adapted questions in `questions.js` are therefore also CC BY-SA 4.0,
  and the game must credit the source (it does, in How to play). Selling the game is allowed.
- Country data: ODbL 1.0 (mledoze/countries). Element data: ISC (periodic-table).
