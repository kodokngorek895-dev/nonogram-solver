# Nonogram Solver

A web-based [nonogram](https://en.wikipedia.org/wiki/Nonogram) puzzle game. Solve grid-based logic puzzles by interpreting number clues and submit your solutions.

## Quick Start

```bash
npm run dev
```

Then open **http://localhost:5173** in your browser.

## How to Play

1. **Read the clues** — Numbers on the top and left indicate consecutive filled cells in that row/column
2. **Click cells** to toggle between filled, empty, and unknown states
3. **Solve the puzzle** by logic alone
4. **Submit** your solution when complete

## Features

- 10×10 nonogram grid with procedurally generated puzzles
- Real-time timer and completion detection
- Light/dark mode toggle
- Sound toggle (optional)
- Submit solutions to the server for scoring
- Responsive design

## Project Structure

- `server.js` — Node.js HTTP server + API endpoints
- `src/game.js` — Game controller and UI renderer
- `src/logic.js` — Puzzle engine and solver
- `index.html` — Single-page app entry
- `styles.css` — Layout and themes
- `package.json` — Project config

## API

### POST /api/submit

Submit a completed or partial solution.

**Request:**
```json
{
  "solution": "1010101010...",
  "width": 10,
  "height": 10,
  "time": 125,
  "seed": 1234567890
}
```

**Response (success):**
```json
{
  "success": true,
  "score": 118,
  "id": 1
}
```

**Response (error):**
```json
{
  "success": false,
  "message": "Missing required fields"
}
```

## Development

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start dev server |
| `npm test` | Run tests |
| `npm start` | Alias for dev |

## Browser Support

Modern browsers with ES6 module support (Chrome 61+, Firefox 67+, Safari 11+, Edge 79+).

