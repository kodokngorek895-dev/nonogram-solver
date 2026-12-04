
import { findSolutions, cluesFromGrid, mulberry32 } from './src/logic.js';

function randomGrid(size, random, density) {
  const grid = new Uint8Array(size * size);
  const half = Math.ceil(size / 2);
  for (let r = 0; r < size; r++) for (let c = 0; c < half; c++) {
    const v = random() < density ? 1 : 0;
    grid[r*size+c] = v; grid[r*size+(size-1-c)] = v;
  }
  return grid;
}
function filled(g){let n=0;for(const x of g)n+=x?1:0;return n;}
for (const size of [5,10]) {
  const random = mulberry32(1234);
  let sol = randomGrid(size, random, 0.62);
  console.log('--- size', size, 'start filled', filled(sol));
  for (let step=0; step<8; step++) {
    const {rowClues, colClues} = cluesFromGrid(sol, size);
    const r = findSolutions(rowClues, colClues, size, 2, 26000);
    console.log('step', step, 'sols', r.solutions.length, 'exhausted', r.exhausted, 'filled', filled(sol));
    if (r.solutions.length < 2) break;
    const alt = r.solutions[1];
    const diffs=[]; for(let i=0;i<sol.length;i++) if(sol[i]!==alt[i]) diffs.push(i);
    sol[diffs[Math.floor(random()*diffs.length)]] = alt[diffs[Math.floor(random()*diffs.length)]] ?? 0;
  }
}
