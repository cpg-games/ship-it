# Ship It!

A pocket roguelite about making video games. Wire your team's work together, ship milestones, and survive publishers all the way from a solo prototype to a AAAA blockbuster.

**Play:** open `index.html` in any browser (phone, portrait, works best). No install, no server, no dependencies.

## How it plays
- **Tiles** are disciplines: 💻 Code · 📐 Design · 🎨 Art · 🏃 Animation · 🔊 Sound, from ★1 Draft to ★5 Final.
- **Wire** up to 5 tiles in a sprint. Each tile links to the one before it by same colour, same ★, or one ★ up/down. Stars add up; every ★5 ships as a finished tile.
- **Score = Points × Synergy.** The mix of colours in a sprint is your combo.
- **Milestones:** Prototype → Vertical Slice → Alpha → Beta → Gold Master, across Solo, Indie, AA, AAA and AAAA stages, with publisher bosses and rules.
- **Shop:** Features (always-on bonuses), Patches, hires and your Backlog. Studio HQ upgrades carry between runs.
- Bugs 🐛, burnout 🔥, hacked tiles 🎰 and other hazards get in the way.

## Project layout
| Path | What it is |
|---|---|
| `index.html` | The built game, one self-contained file (what you upload or host) |
| `src/template.html` | Page shell and all CSS |
| `src/*.js` | Game code: `merge.js` scoring, `run.js` runs and meta, `ui.js` screens and input, `sfx.js` synth audio, `sprites.js` pixel art |
| `src/camp.js` | Balance simulator: a bot plays whole campaigns. `node src/camp.js 20 3` |
| `build.py` | Rebuilds `index.html` from `src/` |

Edit files in `src/`, then run `python3 build.py`.

## Host it
- **GitHub Pages:** Settings → Pages → deploy from branch `main`, folder `/ (root)`. The game is then at `https://cpg-games.github.io/ship-it/`.
- **itch.io:** zip `index.html` alone and upload as an HTML game played in the browser.

## Credits and notes
Design and direction by Carlos. Built with AI assistance (code, pixel art, sound and text were generated with Claude and edited by hand).

*Ship It! is a work of satire. All studios, publishers and people in it are fictional.*

© 2026 Carlos. All rights reserved.
