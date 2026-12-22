[Türkçe](README.md) · **English**

# Last One Standing

![Last One Standing](assets/img/cover.webp)

Short rounds on platforms in the sky. The floor drops, the arms spin and your friends shove. The last one standing takes the round, the most points take the match.

## Games

- **Honeycomb:** Every tile you touch falls half a second later. Three floors, then nothing.
- **Colours:** A colour is called and you run to it. The other tiles drop, and each call gives you less time.
- **Sumo:** Dash into the others and shove them off a ring that keeps shrinking.
- **Spinner:** Jump the low arm, stay down for the high one.

## Controls

- **Keyboard:** WASD or arrows to run, Space to jump, Shift or E to dash.
- **Gamepad:** Left stick to run, A to jump, X or B to dash.
- **Touch:** Drag on the left to run, use the buttons on the right to jump and dash.

## Who with

- On your own against bots, with three difficulty levels.
- Up to 4 people on one device. The second player uses the arrow keys, the others use gamepads.
- Up to 8 people in online rooms. You can join while a match is running.

Endurance gives you three lives and stages that never end. New outfits unlock as you play.

## For developers

No build step, just static files. On game.cayadev.com the SDK comes from the site itself. Without it the game runs offline only.

To run it locally, serve the folder: `npx serve .`

Tests (Node 20+): `npm test`. If `GAMECAYADEV_PATH` points to the site repository, `cayagame.json` is also checked with the site's own validator.

| File | Purpose |
|---|---|
| `js/data.js` | Round types, colours, outfits |
| `js/sim.js` | Rules, movement, shoving, bots, snapshots |
| `js/view.js` | Arenas, camera, effects |
| `js/game.js` | Options, HUD, stats, achievements |
| `js/kit/` | Shared base: menus, network, input, sound, 3D stage |

All art and sound is made in code. Uses [three.js](https://threejs.org) (MIT) and [Geist](https://vercel.com/font) (SIL OFL 1.1).

## Licence

MIT. See `LICENSE`.
