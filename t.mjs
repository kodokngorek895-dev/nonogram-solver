
import { generatePuzzle } from './src/logic.js';
for (const [size, seed] of [[5, 42],[10, 7],[15, 3]]) {
  const p = generatePuzzle({ size, seed });
  console.log('--- size', size, 'seed', seed, 'method', p.method);
  for (let r = 0; r < size; r++) {
    console.log(p.solution.slice(r*size, r*size+size).map(v => v ? '#' : '.').join(''));
  }
}
