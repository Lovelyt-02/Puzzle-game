export const generateLevel = (level: number) => {
  const size = Math.min(4 + Math.floor(level / 10), 8);
  const grid = Array(size)
    .fill(null)
    .map(() => Array(size).fill('obstacle'));

  const visited = new Set<string>();
  let finalPath: { r: number; c: number }[] = [];

  // DFS to carve a path from (0,0) to (size-1, size-1)
  const carve = (r: number, c: number, currentPath: { r: number; c: number }[]): boolean => {
    if (r < 0 || r >= size || c < 0 || c >= size || visited.has(`${r},${c}`)) return false;

    visited.add(`${r},${c}`);
    currentPath.push({ r, c });

    // Target: reaching the bottom-right corner
    if (r === size - 1 && c === size - 1) {
      // Ensure the path is sufficiently long for the level difficulty
      const minLength = Math.min(size * size - 2, 5 + Math.floor(level / 2));
      if (currentPath.length >= minLength) {
        finalPath = [...currentPath];
        return true;
      }
    }

    // Randomize directions to get different paths each time
    const dirs = [[0, 1], [1, 0], [0, -1], [-1, 0]].sort(() => Math.random() - 0.5);

    for (const [dr, dc] of dirs) {
      if (carve(r + dr, c + dc, currentPath)) return true;
    }

    // Backtrack
    visited.delete(`${r},${c}`);
    currentPath.pop();
    return false;
  };

  carve(0, 0, []);

  // Determine how many numbers to place (e.g., 2 to 6 numbers based on level)
  const numCheckpoints = Math.min(2 + Math.floor(level / 4), 6);
  const checkpointIndices = new Set<number>();
  for (let i = 0; i < numCheckpoints; i++) {
    checkpointIndices.add(Math.floor((i * (finalPath.length - 1)) / (numCheckpoints - 1)));
  }

  // Fill the grid based on the carved path
  let numberCounter = 1;
  finalPath.forEach((pos, index) => {
    if (checkpointIndices.has(index)) {
      grid[pos.r][pos.c] = numberCounter.toString();
      numberCounter++;
    } else {
      grid[pos.r][pos.c] = 'empty';
    }
  });

  return {
    gridSize: size,
    grid,
    walkableCount: finalPath.length,
    maxNumber: numCheckpoints,
  };
};