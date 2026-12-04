import { isSolvedByClues, lineClues } from './src/logic.js';

// Parse input from stdin
async function readInput() {
  let input = '';
  for await (const chunk of process.stdin) {
    input += chunk.toString();
  }
  return input;
}

// Parse puzzle format: width, height, row clues, then column clues
function parsePuzzle(text) {
  const lines = text.trim().split('\n');
  if (lines.length < 2) throw new Error('Invalid puzzle format');
  
  const [width, height] = lines[0].split(' ').map(Number);
  if (!width || !height) throw new Error('Invalid dimensions');
  
  const rowClues = [];
  for (let i = 0; i < height; i++) {
    const clue = lines[1 + i].trim() === '' ? [] : lines[1 + i].split(' ').map(Number);
    rowClues.push(clue);
  }
  
  const colClues = [];
  for (let i = 0; i < width; i++) {
    const clue = lines[1 + height + i].trim() === '' ? [] : lines[1 + height + i].split(' ').map(Number);
    colClues.push(clue);
  }
  
  return { width, height, rowClues, colClues };
}

// Solve using constraint propagation and backtracking
function solvePuzzle(rowClues, colClues, width, height) {
  const UNKNOWN = -1;
  const FILLED = 1;
  const EMPTY = 0;

  function lineCandidates(clue, length) {
    const out = [];
    const runs = clue.filter((n) => n > 0);
    if (runs.length === 0) {
      out.push(new Array(length).fill(0));
      return out;
    }

    const used = runs.reduce((sum, n) => sum + n, 0) + runs.length - 1;
    if (used > length) return out;

    const build = (index, position, current) => {
      if (index === runs.length) {
        out.push(current.concat(new Array(length - current.length).fill(0)));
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

  const grid = new Int8Array(width * height).fill(UNKNOWN);
  const rowOptions = rowClues.map((clue) => lineCandidates(clue, width));
  const colOptions = colClues.map((clue) => lineCandidates(clue, height));
  let nodes = 0;
  const budget = 60000000; // Large budget for solving

  const fixLine = (candidates, offset, stride, len) => {
    if (candidates.length === 0) return -1;
    let changed = false;
    for (let i = 0; i < len; i += 1) {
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
      if (nodes > budget) return false;
      changed = false;
      for (let r = 0; r < height; r += 1) {
        const candidates = rowOptions[r].filter((line) => lineMatches(line, grid, r * width, 1, width));
        const state = fixLine(candidates, r * width, 1, width);
        if (state === -1) return false;
        if (state === 1) changed = true;
      }
      for (let c = 0; c < width; c += 1) {
        const candidates = colOptions[c].filter((line) => lineMatches(line, grid, c, width, height));
        const state = fixLine(candidates, c, width, height);
        if (state === -1) return false;
        if (state === 1) changed = true;
      }
    }
    return true;
  };

  if (!propagate()) return null;
  
  // Check if fully solved
  for (let i = 0; i < grid.length; i += 1) {
    if (grid[i] === UNKNOWN) return null;
  }
  
  return grid;
}

// Format solution as 0s and 1s
function formatSolution(grid) {
  let result = '';
  for (const cell of grid) {
    result += cell === 1 ? '1' : '0';
  }
  return result;
}

// Main entry point
async function main() {
  try {
    const input = await readInput();
    const puzzle = parsePuzzle(input);
    
    const solution = solvePuzzle(puzzle.rowClues, puzzle.colClues, puzzle.width, puzzle.height);
    
    if (!solution) {
      console.error('No solution found');
      process.exit(1);
    }
    
    const formatted = formatSolution(solution);
    console.log(formatted);
  } catch (error) {
    console.error('Error:', error.message);
    process.exit(1);
  }
}

main().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
