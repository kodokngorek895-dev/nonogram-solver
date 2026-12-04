# Nonogram Solver

A web-based nonogram puzzle game with submission system. Players solve logic puzzles and submit solutions for scoring.

**Stack:** Node.js, ES6 modules, vanilla JavaScript + CSS

## Status

Updated 2026-12-04: ==App complete with submit endpoint==. Dev server runs locally with `npm run dev`. Game generates random puzzles, provides UI with timer, and /api/submit endpoint accepts solutions with scoring.

## Run

```bash
npm run dev        # Start dev server at http://localhost:5173
npm test           # Run tests (node --test)
```

## Map

**src/logic.js** — Puzzle generation engine
- `mulberry32(seed)` — Deterministic RNG
- `lineClues(line)` — Extract clues from a line
- `lineCandidates(clues, length)` — Generate valid line patterns
- `solveNonogram(clues)` — Full puzzle solver

**src/game.js** — Game controller + UI
- `NonogramGame` — Game state (board, clues, timer)
- `GameUI` — Rendering and interaction
- `submitSolution()` — POST to /api/submit

**server.js** — HTTP server + API
- GET / → index.html + static files (css, js, svg, json)
- POST /api/submit → Validate + score + store + return {success, score, id}

**index.html** — Entry point
- Topbar with theme/sound toggles
- Main game container
- Modal root for completion feedback

**styles.css** — Theme + layout
- Light/dark mode (prefers-color-scheme)
- Grid layout with clues
- Responsive buttons + controls

**favicon.svg** — 4-cell nonogram icon

## Decisions

Puzzle generation uses mulberry32 PRNG with 60% fill rate — solvable but varied. Scoring: 100 base + (300 - time) / 10 capped at 300s. Submissions stored in-memory for demo (no persistence). Submit endpoint accepts any solution format; front-end sends '1', '0', 'X' string.

