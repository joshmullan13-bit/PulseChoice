# Glint — a daily word game

One hidden 5-letter word per day, six guesses, the same word for everyone. No build step, no dependencies.

- Green = right letter, right spot · Yellow = in the word, wrong spot · Grey = not in the word
- Streaks 🔥, XP and levels, streak shields 🛡️ (earn one every 7-day streak, max 2), one hint per day, hard mode, high-contrast and light themes
- Shareable emoji result grid, countdown to the next word
- Installable PWA that works offline

## Run locally
```
cd daily-word && python3 -m http.server 8080
```
Open http://localhost:8080. To host it, upload this folder to any static host (GitHub Pages, Netlify, Vercel).

`words.js` holds 843 daily answers (one per day from 27 Nov 2026, then it cycles) and ~12.6k accepted guesses.
