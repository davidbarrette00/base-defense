# Sandbox Siege

Toy soldiers against everything else in the toy box. A base defense roguelike for phones: buy, place, throw, and see how many waves your wall survives.

**Play:** https://davidbarrette00.github.io/base-defense/

## Add it to your phone

- **iPhone:** open the link in Safari, tap Share, then Add to Home Screen.
- **Android:** open the link in Chrome, open the menu, then Add to Home screen.

After the first visit it works offline. Runs and medals are saved on that phone only.

## How it plays

- **Shop between waves.** Soldiers go behind the wall, wire, mines, tar and sandbags on the sand. Two of the same toy stack into a stronger one.
- **Throw things yourself.** Molotovs, grenades and more recharge during a wave. Fire lights tar.
- **Tap enemies** to focus fire, and tap a boss while its red ring fills to interrupt it.
- **Perks and dares.** A perk every few waves, and optional dares for extra cash or medals.
- **Medals** last between runs and buy new toys, starting squads and a better start.

## Working on it

Plain JavaScript, no dependencies. Content and balance numbers are in `js/data.js`, the rules in `js/engine.js` (no DOM), drawing in `js/view.js`, and the interface in `js/main.js`. The toys are small 3D models in `tools/toys.mjs`, rendered to `art/toys.webp` by `npm run bake`.

```
npm start          # serve locally
npm test           # rules and full simulated runs
npm run balance    # how far poor, average and good players get
npm run build      # raise RELEASE in js/version.js, then run after every change: stamps sw.js so phones pick up the update
```

Fonts: Anybody and Figtree, under the SIL Open Font License (see `fonts/`).
