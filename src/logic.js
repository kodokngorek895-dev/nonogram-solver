const UNKNOWN = -1;
const FILLED = 1;
const EMPTY = 0;

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function random() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashString(text) {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function lineClues(line) {
  const clues = [];
  let run = 0;
  for (const cell of line) {
    if (cell) {
      run += 1;
    } else if (run > 0) {
      clues.push(run);
      run = 0;
    }
  }
  if (run > 0) clues.push(run);
  return clues;
}

function fitsKnown(line, known, offset, stride) {
  if (!known) return true;
  for (let i = 0; i < line.length; i += 1) {
    const want = known[offset + i * stride];
    if (want !== UNKNOWN && want !== line[i]) return false;
  }
  return true;
}

export function lineCandidates(clue, length, known, offset = 0, stride = 1) {
  const out = [];
  const runs = clue.filter((n) => n > 0);
  if (runs.length === 0) {
    const line = new Array(length).fill(0);
    if (fitsKnown(line, known, offset, stride)) out.push(line);
    return out;
  }

  const used = runs.reduce((sum, n) => sum + n, 0) + runs.length - 1;
  if (used > length) return out;

  const build = (index, position, current) => {
    if (index === runs.length) {
      const line = current.concat(new Array(length - current.length).fill(0));
      if (fitsKnown(line, known, offset, stride)) out.push(line);
      return;
    }
    const run = runs[index];
    const rest = runs.slice(index + 1);
    const restLength = rest.reduce((sum, n) => sum + n, 0) + Math.max(0, rest.length - 1);
    const lastStart = length - run - restLength;
    for (let start = position; start <= lastStart; start += 1) {
      build(
        index + 1,
        start + run + 1,
        current.concat(new Array(start - current.length).fill(0), new Array(run).fill(1)),
      );
    }
  };

  build(0, 0, []);
  return out;
}

function lineMatches(line, grid, offset, stride, length) {
  for (let i = 0; i < length; i += 1) {
    const value = grid[offset + i * stride];
    if (value !== UNKNOWN && value !== line[i]) return false;
  }
  return true;
}

function createSolver(rowClues, colClues, size, budget) {
  const grid = new Int8Array(size * size).fill(UNKNOWN);
  const rowOptions = rowClues.map((clue) => lineCandidates(clue, size));
  const colOptions = colClues.map((clue) => lineCandidates(clue, size));
  let nodes = 0;
  let exhausted = false;

  const fixLine = (candidates, offset, stride) => {
    if (candidates.length === 0) return -1;
    let changed = false;
    for (let i = 0; i < size; i += 1) {
      let ones = 0;
      for (const line of candidates) ones += line[i] ? 1 : 0;
      const index = offset + i * stride;
      const value = grid[index];
      if (value === UNKNOWN) {
        if (ones === candidates.length) {
          grid[index] = FILLED;
          changed = true;
        } else if (ones === 0) {
          grid[index] = EMPTY;
          changed = true;
        }
      } else if ((value === FILLED && ones === 0) || (value === EMPTY && ones === candidates.length)) {
        return -1;
      }
    }
    return changed ? 1 : 0;
  };

  const propagate = () => {
    let changed = true;
    while (changed) {
      nodes += 1;
      if (nodes > budget) {
        exhausted = true;
        return false;
      }
      changed = false;
      for (let r = 0; r < size; r += 1) {
        const candidates = rowOptions[r].filter((line) => lineMatches(line, grid, r * size, 1, size));
        const state = fixLine(candidates, r * size, 1);
        if (state === -1) return false;
        if (state === 1) changed = true;
      }
      for (let c = 0; c < size; c += 1) {
        const candidates = colOptions[c].filter((line) => lineMatches(line, grid, c, size, size));
        const state = fixLine(candidates, c, size);
        if (state === -1) return false;
        if (state === 1) changed = true;
      }
    }
    return true;
  };

  return {
    grid,
    get exhausted() {
      return exhausted;
    },
    propagate,
  };
}

export function findSolutions(rowClues, colClues, size, limit = 2, budget = 60000) {
  const solver = createSolver(rowClues, colClues, size, budget);
  const { grid } = solver;
  const solutions = [];

  const search = () => {
    if (solutions.length >= limit || solver.exhausted) return;
    const snapshot = grid.slice();
    if (!solver.propagate()) {
      grid.set(snapshot);
      return;
    }
    let target = -1;
    for (let i = 0; i < grid.length; i += 1) {
      if (grid[i] === UNKNOWN) {
        target = i;
        break;
      }
    }
    if (target === -1) {
      solutions.push(Int8Array.from(grid));
      grid.set(snapshot);
      return;
    }
    for (const value of [FILLED, EMPTY]) {
      grid[target] = value;
      search();
      grid.set(snapshot);
      if (solutions.length >= limit || solver.exhausted) return;
    }
  };

  search();
  return { solutions, exhausted: solver.exhausted };
}

export function countSolutions(rowClues, colClues, size, limit = 2, budget = 60000) {
  const { solutions, exhausted } = findSolutions(rowClues, colClues, size, limit, budget);
  return exhausted ? limit : solutions.length;
}

export function solveByLogic(rowClues, colClues, size, budget = 40000) {
  const solver = createSolver(rowClues, colClues, size, budget);
  if (!solver.propagate()) return null;
  for (let i = 0; i < solver.grid.length; i += 1) {
    if (solver.grid[i] === UNKNOWN) return null;
  }
  return Int8Array.from(solver.grid);
}

function cluesOf(grid, size) {
  const rowClues = [];
  const colClues = [];
  for (let r = 0; r < size; r += 1) {
    rowClues.push(lineClues(grid.slice(r * size, r * size + size)));
  }
  for (let c = 0; c < size; c += 1) {
    const column = [];
    for (let r = 0; r < size; r += 1) column.push(grid[r * size + c]);
    colClues.push(lineClues(column));
  }
  return { rowClues, colClues };
}

export { cluesOf as cluesFromGrid };

function randomGrid(size, random, density) {
  const grid = new Uint8Array(size * size);
  const half = Math.ceil(size / 2);
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < half; c += 1) {
      const value = random() < density ? 1 : 0;
      grid[r * size + c] = value;
      grid[r * size + (size - 1 - c)] = value;
    }
  }
  return grid;
}

function filledCount(grid) {
  let count = 0;
  for (const cell of grid) count += cell ? 1 : 0;
  return count;
}

function buildPuzzle(size, seed, solution) {
  const { rowClues, colClues } = cluesOf(solution, size);
  const byLogic = solveByLogic(rowClues, colClues, size);
  const method = byLogic ? 'logic' : 'unique';
  return { size, seed, rowClues, colClues, solution: Array.from(solution), method };
}

export function generatePuzzle(options = {}) {
  const {
    size = 10,
    seed = Math.floor(Math.random() * 4294967296),
    repairBudget = 26000,
    restarts = 6,
    steps = 120,
  } = options;

  let attemptSeed = seed >>> 0;

  for (let restart = 0; restart < restarts; restart += 1) {
    const random = mulberry32(attemptSeed);
    let solution = randomGrid(size, random, 0.62);
    let solved = false;

    for (let step = 0; step < steps; step += 1) {
      const { rowClues, colClues } = cluesOf(solution, size);
      const { solutions, exhausted } = findSolutions(rowClues, colClues, size, 2, repairBudget);

      if (!exhausted && solutions.length === 1) {
        const filled = filledCount(solution);
        if (filled >= size * size * 0.3 && filled <= size * size * 0.72) {
          solved = true;
          break;
        }
        break;
      }
      if (solutions.length < 2) break;

      const alternative = solutions[1];
      const differences = [];
      for (let i = 0; i < solution.length; i += 1) {
        if (solution[i] !== alternative[i]) differences.push(i);
      }
      if (differences.length === 0) break;

      const removable = differences.filter((index) => solution[index] === FILLED);
      const pool = removable.length > 0 ? removable : differences;
      const pick = pool[Math.floor(random() * pool.length)];
      solution[pick] = alternative[pick];
    }

    if (solved) return buildPuzzle(size, attemptSeed, solution);
    attemptSeed = (Math.imul(attemptSeed, 1664525) + 1013904223) >>> 0;
  }

  // Last resort: a fresh random pattern, flagged so the game accepts any
  // arrangement that produces the same clues.
  const random = mulberry32(attemptSeed);
  const solution = randomGrid(size, random, 0.6);
  return { ...buildPuzzle(size, attemptSeed, solution), method: 'multi' };
}

export function isSolvedByClues(grid, size, rowClues, colClues) {
  for (let r = 0; r < size; r += 1) {
    const row = [];
    for (let c = 0; c < size; c += 1) row.push(grid[r * size + c] ? 1 : 0);
    const clue = lineClues(row);
    if (clue.length !== rowClues[r].length || clue.some((n, i) => n !== rowClues[r][i])) return false;
  }
  for (let c = 0; c < size; c += 1) {
    const column = [];
    for (let r = 0; r < size; r += 1) column.push(grid[r * size + c] ? 1 : 0);
    const clue = lineClues(column);
    if (clue.length !== colClues[c].length || clue.some((n, i) => n !== colClues[c][i])) return false;
  }
  return true;
}
