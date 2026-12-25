# Bolt & Sprout

Bolt & Sprout is a friendly, calm helper-robot puzzle garden. Guide Bolt across a tile grid, pick up power cells, and deliver them to sleeping garden bots so they wake up and sprout.

Every puzzle is self-contained. There are no enemies, no jump scares, and no forced timers. Play at your own pace.

The game is plain HTML, CSS, and JavaScript. It has zero dependencies and no build step, so it can be hosted on GitHub Pages as-is.

## Play locally

From this folder, start any static server:

```bash
python3 -m http.server 8000
```

Then open [http://localhost:8000](http://localhost:8000).

You can also open `index.html` directly in a browser. A local server is closer to GitHub Pages.

## Controls

| Action | Keyboard | Other ways |
| --- | --- | --- |
| Move | Arrow keys or `W` `A` `S` `D` | Large on-screen pad, or tap a reachable floor tile to auto-walk |
| Undo | `Z` or `U` | Undo button |
| Hint | `H` | Hint button |
| Reset | `R` | Reset button |
| Choose a control | `Tab` / `Shift+Tab` | Click or tap |
| One-button play | `Space` or `Enter` while scan mode is on | Tap anywhere except the accessibility bar |

Clicking or tapping a reachable tile walks Bolt along the shortest safe path. That keeps play comfortable when repeated directional input is tiring.

### Pace modes

Pace can be switched at any time from the accessibility bar.

- **Calm** — unlimited undo, gentle step-by-step hints, and no par display.
- **Standard** — hand-crafted gardens with optional move-par star goals.
- **Challenge** — conveyor belts, floor switches with matching gates, and multi-bot deliveries.

Progress is saved in `localStorage`: completion for every garden, plus stars and best move counts for Standard and Challenge.

## Accessibility checklist

- Keyboard play for the whole game, with visible focus indicators and `Tab` order through every control
- Mouse and touch auto-pathing to reduce repetitive input
- Large labelled directional pad plus Undo, Hint, and Reset
- One-button scan mode with Slow, Medium, and Fast speeds
- Colour-blind-safe tiles: every entity has a distinct SVG icon and silhouette, not colour alone
- Default, Dark, and High-Contrast themes
- Reduced-motion toggle that also honours `prefers-reduced-motion`
- Optional synthesised Web Audio chimes with a Mute toggle and matching on-screen status text
- Semantic HTML and an `aria-live="polite"` region for moves, pickups, deliveries, hints, and level completion

## Deploy to GitHub Pages in about a minute

1. Create a GitHub repository and push this folder to the `main` branch.
2. On GitHub, open **Settings → Pages**.
3. Under **Build and deployment**, set **Source** to **Deploy from a branch**.
4. Choose branch **main** and folder **/ (root)**, then save.
5. Wait for the Pages URL, then open it. `index.html` is the site root, so no extra config is required.

## Add a new level

1. Open `levels.js`.
2. Copy an existing level object and give it a unique `id`.
3. Set `pace` to `"calm"`, `"standard"`, or `"challenge"`.
4. Draw the map with equal-length strings. Every row must be the same width.
5. For Standard and Challenge, add a `par` that is at least as large as a shortest solution.
6. Reload the game. The new garden appears in the matching list.

Map legend:

| Symbol | Meaning |
| --- | --- |
| `#` | Wall |
| `.` | Floor |
| `S` | Bolt's start |
| `P` | Power cell |
| `G` | Sleeping garden bot |
| `>` `<` `^` `v` | Conveyor belt |
| `1` `2` `3` | Floor switch |
| `A` `B` `C` | Gate opened by the matching switch |

Bolt carries one power cell at a time. Walking onto a cell picks it up if Bolt's hands are free. Walking onto a sleeping garden bot while carrying a cell wakes that bot. A conveyor slides Bolt one extra tile after a move, if that tile is open. A switch latches its matching gate open.

Keep maps small enough to read at a glance, and leave at least one legal path from the start tile to every cell and bot.

## Project files

- `index.html` — board, control pad, level selector, and accessibility bar
- `style.css` — layout, themes, reduced motion, and touch targets
- `game.js` — engine, undo, auto-pathing, hint solver, audio, and scanner
- `levels.js` — hand-crafted puzzle maps
- `CONTRIBUTING.md` — how to propose changes
- `LICENSE` — MIT License

## License

MIT © 2026 Ollie Leech
