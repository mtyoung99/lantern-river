# Lantern River

A calm puzzle game for the phone. Paper lanterns wait at the spring at the top of a night river. Turn the stones in the water so the current carries each lantern down to the house flying its colour. When every lantern is home, the river is lit, and a house in the village lights up.

There is no timer and no way to lose. If the water leads nowhere, the lantern just waits; if it reaches the wrong house, or you change its course, it drifts gently back. Everything saves as you go, so you can put the phone down in the middle of a river and pick it up later.

## Rivers
- **Village**: 60 rivers in six districts (Willow Bank, Mill Lane, Two Bridges, Lantern Market, Bell Tower, Harbour Lights). Each river you finish lights a house on the night map; finishing a district lights its landmark.
- **Daily River**: one new river a day, the same for everyone, with a day streak.
- **Drift**: endless new rivers, Small, Medium, Large or Mixed.

Along the way: crossing stones (two streams pass), tied stones (a vine makes two stones turn together), and up to three lanterns at once.

Undo, Hint (turns one stone for you) and Start over. Four short lessons. Results with turns against par, perfect flows, streaks and time, Copy CSV and Import. Five looks (Night, Dusk, Jade, Daybreak, High contrast), shapes on the lanterns so colour never matters alone, slow music, river sounds and soft effects. Works offline.

Play: https://mtyoung99.github.io/lantern-river/ (Samsung Internet: ≡ > Add page to > Apps screen; Chrome: Add to Home screen)

Android app: https://github.com/mtyoung99/lantern-river/releases/latest (download LanternRiver.apk on the phone and open it).

Everything here (name, rivers, art, sounds and music) is original to this game.

## How it's organised
```
index.html          page and styles
js/river.js         the puzzle: stones, following the current, the river maker, par and hints (no DOM)
js/levels.js        the 60 village rivers and 4 lesson rivers, made once by tools/freeze.js
js/draw.js          drawing the river: stones, lit water, lanterns, houses (canvas, no images)
js/village.js       the night map of the village
js/app.js           screens, playing a river, autosave, results, sync when run as a Claude artifact
js/coach.js         lesson and tip text
js/settings.js      saved settings and helpers
js/sound.js         music, river sounds and effects (Web Audio, no sound files)
sw.js               offline support (bump CACHE with every update)
android/            the Android app: shows the web app from inside the APK
test/               node test/engine.test.js checks every river; ui.js plays the app in a headless phone (serve on :8790)
tools/              icons.js draws the icons; freeze.js re-makes the village rivers (changes them!)
```
