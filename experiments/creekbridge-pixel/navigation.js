const CELL = 8;
const NEIGHBORS = [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]];

class Frontier {
  constructor() { this.nodes = []; }
  push(index, priority) {
    const entry = {index, priority};
    const heap = this.nodes;
    let i = heap.length;
    heap.push(entry);
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (heap[parent].priority <= priority) break;
      heap[i] = heap[parent];
      i = parent;
    }
    heap[i] = entry;
  }
  pop() {
    const heap = this.nodes;
    const result = heap[0].index;
    const tail = heap.pop();
    if (heap.length === 0) return result;
    let i = 0;
    while (i * 2 + 1 < heap.length) {
      let child = i * 2 + 1;
      if (child + 1 < heap.length && heap[child+1].priority < heap[child].priority) child++;
      if (heap[child].priority >= tail.priority) break;
      heap[i] = heap[child];
      i = child;
    }
    heap[i] = tail;
    return result;
  }
}

export class Navigator {
  constructor(width, height, canWalk) {
    this.cols = Math.ceil(width / CELL);
    this.rows = Math.ceil(height / CELL);
    this.canWalk = canWalk;
    this.free = new Int8Array(this.cols * this.rows);
  }

  point(index) {
    return {x: (index % this.cols + .5) * CELL, y: (Math.floor(index / this.cols) + .5) * CELL};
  }

  clear(a, b) {
    const count = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 2));
    for (let step = 1; step <= count; step++) {
      const fraction = step / count;
      if (!this.canWalk(a.x + (b.x - a.x) * fraction, a.y + (b.y - a.y) * fraction)) return false;
    }
    return true;
  }

  openCell(col, row) {
    if (col < 0 || row < 0 || col >= this.cols || row >= this.rows) return -1;
    const index = row * this.cols + col;
    if (!this.free[index]) {
      const point = this.point(index);
      this.free[index] = this.canWalk(point.x, point.y) ? 1 : -1;
    }
    return this.free[index] === 1 ? index : -1;
  }

  nearest(point, radius, checkLine) {
    const col = Math.floor(point.x / CELL);
    const row = Math.floor(point.y / CELL);
    const n = Math.ceil(radius / CELL);
    let best = -1;
    let distance = radius;
    for (let y = row - n; y <= row + n; y++) {
      for (let x = col - n; x <= col + n; x++) {
        const index = this.openCell(x, y);
        if (index < 0) continue;
        const next = this.point(index);
        const d = Math.hypot(point.x - next.x, point.y - next.y);
        if (d < distance && (!checkLine || this.clear(point, next))) {
          best = index;
          distance = d;
        }
      }
    }
    return best;
  }

  path(start, end, snapRadius = 30) {
    const exact = this.canWalk(end.x, end.y);
    if (exact && this.clear(start, end)) return [{x: end.x, y: end.y}];
    const from = this.nearest(start, 16, true);
    const to = this.nearest(end, snapRadius, exact);
    if (from < 0 || to < 0) return null;
    const target = this.point(to);
    const count = this.free.length;
    const costs = new Float32Array(count).fill(Infinity);
    const prev = new Int32Array(count).fill(-1);
    const visited = new Uint8Array(count);
    const frontier = new Frontier();
    frontier.push(from, 0);
    costs[from] = 0;
    while (frontier.nodes.length) {
      const at = frontier.pop();
      if (visited[at]) continue;
      if (at === to) {
        const points = exact ? [{x:end.x, y:end.y}] : [];
        for (let i = at; i !== -1; i = prev[i]) points.push(this.point(i));
        return this.smooth(start, points.reverse());
      }
      visited[at] = 1;
      const col = at % this.cols;
      const row = Math.floor(at / this.cols);
      const a = this.point(at);
      for (const [dx,dy] of NEIGHBORS) {
        const next = this.openCell(col + dx, row + dy);
        if (next < 0 || visited[next]) continue;
        if (dx && dy && (this.openCell(col + dx, row) < 0 || this.openCell(col, row + dy) < 0)) continue;
        const cost = costs[at] + (dx && dy ? 11.314 : 8);
        if (cost >= costs[next]) continue;
        const b = this.point(next);
        if (!this.clear(a, b)) continue;
        costs[next] = cost;
        prev[next] = at;
        frontier.push(next, cost + Math.hypot(target.x - b.x, target.y - b.y));
      }
    }
    return null;
  }

  smooth(start, input) {
    const result = [];
    let previous = start;
    for (let i = 0; i < input.length; i++) {
      if (i < input.length - 1 && this.clear(previous, input[i + 1])) continue;
      result.push(input[i]);
      previous = input[i];
    }
    return result;
  }
}
