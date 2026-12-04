
import { generatePuzzle, countSolutions } from './src/logic.js';
for (const size of [5, 10, 15]) {
  let logic = 0, unique = 0, multi = 0;
  const t0 = performance.now();
  const runs = 6;
  for (let i = 0; i < runs; i++) {
    const p = generatePuzzle({ size, seed: 1000 * size + i });
    if (p.method === 'logic') logic++;
    else if (p.method === 'unique') unique++;
    else multi++;
  }
  console.log(size, 'avg ms', Math.round((performance.now() - t0) / runs), { logic, unique, multi });
}
