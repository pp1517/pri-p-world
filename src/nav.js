import { world } from './core.js';

// Grid A* for click / tap-to-walk, with line-of-sight smoothing.
export function createNav({ x0 = -38, x1 = 42, z0 = -22, z1 = 25, cell = 0.3, radius = 0.36 } = {}) {
  const W = Math.ceil((x1 - x0) / cell), H = Math.ceil((z1 - z0) / cell);
  const grid = new Uint8Array(W * H);
  const g = new Float32Array(W * H), f = new Float32Array(W * H);
  const came = new Int32Array(W * H), stamp = new Uint32Array(W * H), closed = new Uint32Array(W * H);
  let run = 1;

  const ci = (x) => Math.floor((x - x0) / cell), cj = (z) => Math.floor((z - z0) / cell);
  const wx = (i) => x0 + (i + 0.5) * cell, wz = (j) => z0 + (j + 0.5) * cell;
  const free = (i, j) => i >= 0 && j >= 0 && i < W && j < H && grid[j * W + i] === 0;

  function rebuild() {
    grid.fill(0);
    const block = (minX, maxX, minZ, maxZ, isCircle, cx, cz, cr) => {
      const i0 = Math.max(0, ci(minX - radius)), i1 = Math.min(W - 1, ci(maxX + radius));
      const j0 = Math.max(0, cj(minZ - radius)), j1 = Math.min(H - 1, cj(maxZ + radius));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const px = wx(i), pz = wz(j);
        let d2;
        if (isCircle) { const dx = px - cx, dz = pz - cz; const d = Math.max(0, Math.hypot(dx, dz) - cr); d2 = d * d; }
        else {
          const dx = px < minX ? minX - px : px > maxX ? px - maxX : 0;
          const dz = pz < minZ ? minZ - pz : pz > maxZ ? pz - maxZ : 0;
          d2 = dx * dx + dz * dz;
        }
        if (d2 < radius * radius) grid[j * W + i] = 1;
      }
    };
    for (const c of world.colliders) if (c.enabled) block(c.minX, c.maxX, c.minZ, c.maxZ, false);
    for (const c of world.circles) block(c.x - c.r, c.x + c.r, c.z - c.r, c.z + c.r, true, c.x, c.z, c.r);
  }

  function nearestFree(i, j, maxR = 14) {
    if (free(i, j)) return [i, j];
    for (let r = 1; r <= maxR; r++) {
      let best = null, bd = 1e9;
      for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) {
        if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue;
        if (free(i + di, j + dj)) { const d = di * di + dj * dj; if (d < bd) { bd = d; best = [i + di, j + dj]; } }
      }
      if (best) return best;
    }
    return null;
  }

  function lineFree(ax, az, bx, bz) {
    const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / (cell * 0.5));
    for (let k = 0; k <= n; k++) {
      const t = k / n;
      if (!free(ci(ax + (bx - ax) * t), cj(az + (bz - az) * t))) return false;
    }
    return true;
  }

  // binary heap on f
  let heap = [];
  const push = (n) => { heap.push(n); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (f[heap[p]] <= f[heap[i]]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => {
    const top = heap[0], last = heap.pop();
    if (heap.length) {
      heap[0] = last; let i = 0;
      for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && f[heap[l]] < f[heap[m]]) m = l; if (r < heap.length && f[heap[r]] < f[heap[m]]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; }
    }
    return top;
  };

  function findPath(sx, sz, tx, tz) {
    let s = nearestFree(ci(sx), cj(sz), 4), t = nearestFree(ci(tx), cj(tz));
    if (!s || !t) return null;
    run++;
    const S = s[1] * W + s[0], T = t[1] * W + t[0];
    const h = (n) => { const dx = Math.abs((n % W) - t[0]), dz = Math.abs(((n / W) | 0) - t[1]); return (dx + dz) + (Math.SQRT2 - 2) * Math.min(dx, dz); };
    heap = [];
    stamp[S] = run; g[S] = 0; f[S] = h(S); came[S] = -1; push(S);
    let found = false, iters = 0;
    while (heap.length && iters++ < 120000) {
      const n = pop();
      if (closed[n] === run) continue;
      closed[n] = run;
      if (n === T) { found = true; break; }
      const i = n % W, j = (n / W) | 0;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue;
        const ni = i + di, nj = j + dj;
        if (!free(ni, nj)) continue;
        if (di && dj && (!free(i + di, j) || !free(i, j + dj))) continue;
        const m = nj * W + ni;
        if (closed[m] === run) continue;
        const ng = g[n] + (di && dj ? Math.SQRT2 : 1);
        if (stamp[m] !== run || ng < g[m]) { stamp[m] = run; g[m] = ng; f[m] = ng + h(m); came[m] = n; push(m); }
      }
    }
    if (!found) return null;
    const cells = [];
    for (let n = T; n !== -1; n = came[n]) cells.push({ x: wx(n % W), z: wz((n / W) | 0) });
    cells.reverse();
    // final point: exact target if it's free, else the nearest free cell centre
    if (free(ci(tx), cj(tz))) cells[cells.length - 1] = { x: tx, z: tz };
    // string-pull
    const out = [];
    let a = { x: sx, z: sz }, k = 0;
    while (k < cells.length) {
      let far = k;
      for (let m = cells.length - 1; m > k; m--) if (lineFree(a.x, a.z, cells[m].x, cells[m].z)) { far = m; break; }
      out.push(cells[far]);
      a = cells[far];
      k = far + 1;
    }
    return out;
  }

  return { rebuild, findPath, isFree: (x, z) => free(ci(x), cj(z)), nearestFreePoint(x, z) {
    const c = nearestFree(ci(x), cj(z)); return c ? { x: wx(c[0]), z: wz(c[1]) } : null;
  } };
}
