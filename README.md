# 圣诞大调查 Christmas Big Survey

A two-team survey game for Year 9 Chinese. The teacher's screen (projector) runs the game; students join
on their phones with a 5-digit code or QR code. Static files for GitHub Pages, with Firebase Realtime
Database as the live backend.

- `index.html`: student page (phones)
- `host.html`: teacher page (projector)
- `content.js`: the 10 survey boards and the 5 speed-round questions (edit freely)
- `firebase-config.js`: paste your Firebase config here
- `database.rules.json`: security rules to paste into Firebase

## Firebase setup (about 5 minutes)

1. Go to console.firebase.google.com, then **Add project** (Google Analytics is not needed).
2. **Build > Realtime Database > Create database**. Pick a location (e.g. europe-west1), start in **locked mode**.
3. On the **Rules** tab, replace everything with the contents of `database.rules.json` and press **Publish**.
4. **Build > Authentication > Get started > Sign-in method > Anonymous > Enable**.
5. **Project settings (gear) > Your apps > Web (</>)**: register an app, then copy the `firebaseConfig` values
   (apiKey, authDomain, databaseURL, projectId, appId) into `firebase-config.js`.
   These values are designed to be public; the rules are what protect the data.
6. **Authentication > Settings > Authorised domains**: add your GitHub Pages domain (e.g. `yourname.github.io`).

Until `apiKey` is filled in, the game runs in **demo mode** inside one browser: open `host.html`, then use
"Open a student screen" to try it in other tabs. "Add 4 practice bots" lets you rehearse on your own.

## Lesson plan (55 minutes)

| Time | What happens |
| --- | --- |
| 0-5 | Students join (code or QR). Teams are balanced automatically; tap *Move* or ✕ to fix them. |
| 5-45 | 8 boards, about 5 minutes each. Boards 1-4 show English on the tiles (×1 points), 5-6 pinyin only (×2), 7-8 characters only (×3). |
| 45-52 | Speed round: everyone answers alone, 5 questions. Each team gets its players' average. |
| 52-55 | Final scores, top 5 players, 圣诞快乐! |

Running late? Use **End this board** or **Skip to speed round**. The lesson clock is in the bottom corner.

## How a board works

1. **Intro**: the question and its 12 word tiles are shown. Read them together.
2. **Face-off**: one player from each team gets a BUZZ button. The first to buzz picks a tile; if it isn't the
   top answer, the other player tries to beat it. The better answer wins control of the board.
3. **Play**: the controlling team votes on their phones; the most popular vote is played. Wrong answers are strikes.
4. **Three strikes**: the other team gets one vote to steal all the points.
5. **Reveal**: remaining answers flip over; read them aloud before moving on.

Players earn personal points when their vote finds an answer; the top 5 are shown at the end.

## Notes

- The survey numbers are made up for the game.
- The answers are in `content.js`, which anyone could open in the browser. Fine for a class game, but it is not secret.
- If the teacher's tab reloads, open the same `host.html?g=CODE` link in the same browser to carry on.
- Students who reload rejoin automatically.
- Sounds are generated in the browser (no audio files). Each screen has a Sound on/off button.
