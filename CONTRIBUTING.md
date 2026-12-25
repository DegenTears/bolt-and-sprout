# Contributing to Bolt & Sprout

Thank you for helping keep this garden calm, clear, and playable for everyone.

## Ways to help

- Add a new hand-crafted level in `levels.js`
- Improve a hint, label, or piece of help text
- Tighten keyboard, touch, or screen-reader behaviour
- Report a puzzle that feels confusing, unfair, or impossible

## Ground rules

- Keep the game dependency-free. No bundler, no framework, and no external audio or image files.
- Preserve the three files the browser loads: `index.html`, `style.css`, and `game.js`, plus `levels.js`.
- Do not add timers, enemies, fail states, or sudden sensory shocks.
- Every tile and character must stay readable without colour. If you add a new object, give it its own SVG silhouette.
- New controls must work with keyboard, pointer, and one-button scan mode.

## Adding a level

1. Copy a level in `levels.js`.
2. Use a new `id`, a short `name`, a `pace`, and a `blurb`.
3. Draw a rectangular map with the legend in the `levels.js` comment and in `README.md`.
4. Play the level yourself in Calm pace first.
5. If the level is Standard or Challenge, set `par` to a move count a careful player can reach. A shortest solution is a good starting point.
6. Check that undo, reset, click-to-walk, and the hint button still make sense on the new map.

Please keep Calm gardens gentle and small. Save conveyors, switches, and gates for Challenge unless the level is teaching one of those ideas on purpose.

## Checking your change

```bash
python3 -m http.server 8000
```

Open the game and try:

- Keyboard movement, undo, hint, and reset
- Tapping a floor tile to auto-walk
- All three themes
- Scan mode with Space or Enter
- A screen reader or at least the live status line under the board

If a level cannot be finished, it is not ready to merge.

## Pull requests

Describe what changed and why. If you added a level, include its name, pace, and intended par. Small, readable diffs are easier to review than large rewrites.

By contributing, you agree that your work is released under the MIT License.
