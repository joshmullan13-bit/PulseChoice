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

## Questions
`questions.js` has 99 easy, 75 medium and 75 hard questions: about 25 days before the pools come round again,
after which they are reshuffled into new daily combinations. Add more entries to extend the run.

## Tenfold Unlimited ($2.99/month)
The daily ten stay free. After finishing them, players can buy **Unlimited**: as many extra rounds as they like,
with random questions, extra XP and a separate Unlimited high score. Unlimited rounds never change the daily streak or stats.

- **Taking payments:** create a $2.99/month recurring Stripe Payment Link and paste its URL into `PAYMENT_LINK`
  at the top of `app.js`. Until then the Subscribe button says subscriptions aren't open yet.
- **Unlocking:** Unlimited turns on with an unlock code, typed in Settings or opened as a link ending in `#<code>`.
  Only SHA-256 hashes of the codes are in the source (`CODE_HASHES`). There is an owner code and a subscriber code;
  put the subscriber code on Stripe's "after payment" confirmation page.
- **Limits:** this is a static site, so the unlock lives in the player's browser. A shared subscriber code keeps working
  and isn't cancelled when a subscription ends. For real per-user subscriptions, add accounts and verify payments
  on a server (for example Supabase plus a Stripe webhook).
