/**
 * High-performance, zero-allocation Data Structures & Algorithms
 * for spatial particle lookup, bounded top-K selection, depth sorting,
 * and O(log n) scroll-spy binary search.
 */

export interface TopKCandidate {
  index: number;
  distSq: number;
}

/**
 * Flat-array Spatial Hash Grid using linked-list buckets (Int32Array head/next).
 * Eliminates per-frame object/array allocations during particle neighborhood queries.
 * - clear(): O(cells) via TypedArray.fill(-1)
 * - insert(): O(1)
 * - forEachInRadius(): O(1) amortized (inspects strictly the 3x3 cells around query point)
 */
export class SpatialHashGrid {
  private readonly cellSize: number;
  private readonly invCellSize: number;
  private cols = 1;
  private rows = 1;
  private cellHeads: Int32Array;
  private nodeNext: Int32Array;

  constructor(cellSize: number, maxNodes: number, width: number, height: number) {
    this.cellSize = Math.max(16, cellSize);
    this.invCellSize = 1 / this.cellSize;
    this.cols = Math.max(1, Math.ceil(width * this.invCellSize) + 2);
    this.rows = Math.max(1, Math.ceil(height * this.invCellSize) + 2);
    this.cellHeads = new Int32Array(this.cols * this.rows);
    this.nodeNext = new Int32Array(maxNodes);
    this.clear();
  }

  resize(maxNodes: number, width: number, height: number): void {
    const nextCols = Math.max(1, Math.ceil(width * this.invCellSize) + 2);
    const nextRows = Math.max(1, Math.ceil(height * this.invCellSize) + 2);
    const neededCells = nextCols * nextRows;
    this.cols = nextCols;
    this.rows = nextRows;

    if (this.cellHeads.length < neededCells) {
      this.cellHeads = new Int32Array(neededCells);
    }
    if (this.nodeNext.length < maxNodes) {
      this.nodeNext = new Int32Array(maxNodes);
    }
    this.clear();
  }

  clear(): void {
    this.cellHeads.fill(-1);
  }

  private cellIndex(x: number, y: number): number {
    let cx = Math.floor(x * this.invCellSize) + 1;
    let cy = Math.floor(y * this.invCellSize) + 1;
    if (cx < 0) cx = 0;
    else if (cx >= this.cols) cx = this.cols - 1;
    if (cy < 0) cy = 0;
    else if (cy >= this.rows) cy = this.rows - 1;
    return cy * this.cols + cx;
  }

  insert(nodeIndex: number, x: number, y: number): void {
    const bucket = this.cellIndex(x, y);
    this.nodeNext[nodeIndex] = this.cellHeads[bucket];
    this.cellHeads[bucket] = nodeIndex;
  }

  forEachInRadius(
    qx: number,
    qy: number,
    radius: number,
    visitor: (nodeIndex: number) => void
  ): void {
    const span = Math.ceil(radius * this.invCellSize);
    const baseCx = Math.floor(qx * this.invCellSize) + 1;
    const baseCy = Math.floor(qy * this.invCellSize) + 1;

    const minCx = Math.max(0, baseCx - span);
    const maxCx = Math.min(this.cols - 1, baseCx + span);
    const minCy = Math.max(0, baseCy - span);
    const maxCy = Math.min(this.rows - 1, baseCy + span);

    for (let cy = minCy; cy <= maxCy; cy += 1) {
      const rowOffset = cy * this.cols;
      for (let cx = minCx; cx <= maxCx; cx += 1) {
        let idx = this.cellHeads[rowOffset + cx];
        while (idx !== -1) {
          visitor(idx);
          idx = this.nodeNext[idx];
        }
      }
    }
  }
}

/**
 * Bounded Top-K insertion keeping `buffer[0..count-1]` sorted ascending by `distSq`.
 * Strictly O(K) per candidate with zero heap allocations.
 * Returns the updated active count (<= k).
 */
export function insertTopK(
  buffer: TopKCandidate[],
  count: number,
  k: number,
  nodeIndex: number,
  distSq: number
): number {
  if (k <= 0) return 0;
  if (count === k && distSq >= buffer[k - 1].distSq) {
    return count;
  }

  const nextCount = count < k ? count + 1 : k;
  let pos = nextCount - 1;

  while (pos > 0 && buffer[pos - 1].distSq > distSq) {
    buffer[pos].index = buffer[pos - 1].index;
    buffer[pos].distSq = buffer[pos - 1].distSq;
    pos -= 1;
  }

  buffer[pos].index = nodeIndex;
  buffer[pos].distSq = distSq;
  return nextCount;
}

/**
 * In-place descending insertion sort for depth buffers (painter's algorithm).
 * Optimal O(n) when geometry or obstacle arrays are nearly sorted frame-to-frame.
 */
export function insertionSortByZDesc<T extends { z: number }>(items: T[], length = items.length): void {
  for (let i = 1; i < length; i += 1) {
    const current = items[i];
    const currentZ = current.z;
    let j = i - 1;
    while (j >= 0 && items[j].z < currentZ) {
      items[j + 1] = items[j];
      j -= 1;
    }
    items[j + 1] = current;
  }
}

/**
 * Binary search returning the index of the last offset <= probe, or -1 if none.
 * Runs in O(log n) without reading DOM layout during scroll.
 */
export function binarySearchSectionIndex(offsets: readonly number[], probe: number): number {
  let lo = 0;
  let hi = offsets.length - 1;
  let answer = -1;

  while (lo <= hi) {
    const mid = (lo + hi) >>> 1;
    if (offsets[mid] <= probe) {
      answer = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }

  return answer;
}
