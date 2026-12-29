# Over the Top

A trench war for your phone. Send soldiers to your front trench, hold it, then order everyone over the top to take the next one. The front runs from left to right: drag to look along it, or turn the phone sideways to see all of it. Take every trench to capture the sector, and work your way across the map to the enemy Citadel. Lose three battles and the campaign is over, but medals buy new units and training for the next one.

Play: https://davidbarrette00.github.io/base-defense/ (add it to the home screen; it works offline).

Plain JavaScript, no dependencies. `js/data.js` holds every number, `js/engine.js` the rules, `js/view.js` the battlefield, `js/main.js` the screens.

- `npm start` serves it on port 8080, `npm test` runs the checks.
- `npm run balance` plays campaigns with poor, average and good bots: `node tools/balance.mjs RUNS LEVEL KIT`.
- `npm run bake` renders the art from the models in `tools/toys.mjs` (about 4 minutes), `node tools/icons.mjs` the app icons.
- To release: raise `RELEASE` in `js/version.js`, run `npm run build`, push to `main`.

The first version, Sandbox Siege, is in the history before release 2.
