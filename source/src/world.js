// ============================================================================
// world layout + procedural content generation (load-time only)
// ============================================================================

// designed rock masses: ax, az, bx, bz, radius, top, overhang, waist
const MESAS = [
  [-37, -42, -33, -22, 9, -7, 3.5, 2], [-29, -15, -33, 5, 12, -14, 3, 2], [-36, 11, -30, 27, 9, -5, 4, 2],   // west wall of the main canyon
  [30, -45, 35, -27, 9, -9, 4, 2], [37, -20, 31, -3, 11, -16, 3, 2], [32, 5, 35, 9, 7, -8, 4, 2],          // east wall
  [19, -15, 19, -15, 4.4, -6, 2, 1.5],   // pillar with window
  [6, -88, 6, -88, 10, -34, 0, 0],       // mound in the kelp basin
  [0, -106, 0, -106, 8, 3, 2, 2],        // pillar reaching the surface
  [44, 6, 47, -8, 7, -17, 3, 1],         // ship supports
  [33, 29, 37, 12, 9, -19, -6.5, 0],     // sloped sunlit wall beside the wreck
  [74, 14, 74, 14, 8, -15, 3, 1],
  [-84, -34, -80, -12, 10, -7, 6, 2], [-78, -6, -83, 12, 12, -13, 5, 2], [-82, 18, -79, 32, 9, -8, 6, 2],   // sponge canyon west wall
  [-17, 62, -19, 78, 10, -6, 9, 3], [-21, 84, -18, 100, 11, -9, 8, 3],     // grotto overhang cliff
  [22, 67, 24, 80, 7, -11, 6, 2],        // grotto coral rock
  [-16, 122, 34, 122, 9, -27, 3, 2],     // grotto far wall
];
// vertical ring arches: cx, cy, cz, yaw, major radius, minor radius, y squash
const ARCHES = [
  [-23, -9.5, -16, 0.3, 4.2, 1.4, 1.2],
  [0, -45, -34, 1.57, 14, 2.7, 1.2],
  [-40, -45, 44, 1.57, 10, 2.2, 1.3],
];
// carved tunnels: ax, ay, az, radius, bx, by, bz
const HOLES = [
  [19, -21, -23, 2.5, 19, -21, -7],
  [9, -37, 108, 4.2, 9, -34, 136],
];
// regions kept free of random mesas: ax, az, bx, bz, radius, softness
const CLEARS = [
  [0, -45, 0, 35, 22, 10], [0, -86, 0, -86, 46, 12], [42, 24, 74, 6, 22, 10], [72, -26, 72, -26, 26, 10],
  [-60, -36, -60, 36, 13, 8], [-60, 42, -18, 46, 12, 8], [4, 58, 8, 100, 24, 10], [-34, -74, -56, -46, 11, 8],
];
const PURPLE = [6, 84];
const zoneP = (x, z) => sstep(44, 26, hypot(x - PURPLE[0], z - PURPLE[1]));
const MAGENTA = [[14, 6, 13], [-4, 20, 9], [6, 84, 30], [-58, 8, 10], [50, 30, 12], [8, -70, 10], [-12, -98, 9], [-36, 44, 9], [-46, -60, 9], [24, 42, 8], [-56, 26, 9], [-44, 38, 8], [-10, 44, 8], [12, 24, 8], [-50, -45, 8]];
const magAt = (x, z) => {
  let m = sstep(0.54, 0.66, fbm(x * 0.03, 7, z * 0.03, 3)) * 0.9;
  for (const p of MAGENTA) m = max(m, sstep(p[2], p[2] * 0.45, hypot(x - p[0], z - p[1])));
  return m * sstep(0.3, 0.55, fbm(x * 0.17, 1, z * 0.17, 2) + m * 0.25);
};

// ---------------------------------------------------------------- editable zone tables
// Kept at top level so the editor can read them and world.json can replace them.
const KELPZ = [[-32, -5, 13, 0.85], [0, -86, 46, 1], [72, -26, 27, 0.9], [-60, -4, 11, 0.8], [0, -36, 12, 0.55], [-17, -8, 6, 0.8], [15, -8, 6, 0.8], [-4, 120, 20, 0.4], [-45, -63, 15, 0.9], [62, -26, 12, 0.9], [-100, 70, 30, 0.8], [100, 60, 30, 0.8], [-95, -90, 32, 0.8], [105, -85, 30, 0.7]];
const HOT = [[0, 5, 30], [42, 30, 24], [6, 82, 34], [-58, 10, 24], [4, -88, 30], [-36, 44, 18], [-46, -60, 20]];
const ZS = [[-58, 8, 30, 1], [0, 0, 30, 0.7], [6, 84, 36, 0.9], [4, -88, 22, 0.6], [44, 20, 24, 0.5]];
const GARDENS = [[-68, -6, 9, 260], [-66, 6, 7, 160], [16, 72, 7, 200], [-6, 74, 6, 120], [-13, -2, 6, 80], [8, -88, 8, 160], [44, 12, 7, 120], [-62, 22, 6, 140], [-47, 40, 6, 140], [-30, 47, 6, 120], [-12, 48, 5, 100], [14, 28, 6, 140], [28, 45, 6, 120], [-36, -76, 6, 130], [-49, -58, 6, 130], [-58, -38, 6, 120]];

// ---------------------------------------------------------------- editable creature spawns
// fish school: cx, cy, cz, orbit radius, count, body scale, direction, seed, species
// species: 0 蓝刀, 1 鲢鱼, 2 鳙鱼, 3 草鱼, 4 青鱼, 5 鳜鱼, 6 翘嘴
const FISH_SCHOOLS = [
  [-2, -36, -10, 15, 520, .22, 1, .945, 0], [8, -30, -70, 22, 420, .22, -1, .30, 0],
  [95, -22, 70, 25, 300, .22, -1, .52, 0], [-90, -24, -70, 25, 280, .22, 1, .74, 0],
  [48, -24, 14, 18, 90, .45, 1, .11, 1], [0, -20, 20, 30, 80, .45, -1, .37, 1], [-70, -18, 30, 20, 70, .45, 1, .64, 1],
  [8, -22, 84, 16, 60, .55, 1, .61, 2], [-30, -24, -100, 18, 50, .55, 1, .83, 2], [70, -26, -50, 16, 45, .55, -1, .27, 2],
  [16, -32, 30, 12, 40, .55, 1, .29, 3], [-45, -33, 38, 14, 45, .55, -1, .47, 3], [30, -30, -20, 16, 40, .55, 1, .91, 3],
  [-58, -34, -8, 11, 30, .62, -1, .30, 4], [42, -36, -46, 9, 22, .62, 1, .55, 4], [-20, -37, 96, 10, 24, .62, -1, .77, 4],
  [-24, -34, 62, 8, 8, .45, 1, .66, 5], [66, -33, -22, 7, 6, .45, -1, .19, 5], [-84, -35, 8, 7, 6, .45, 1, .43, 5],
  [2, -8, 6, 26, 70, .48, 1, .41, 6], [-20, -8, -40, 30, 60, .48, -1, .88, 6], [60, -7, 46, 22, 50, .48, 1, .23, 6]];
// manta path: cx, cy, cz, orbit radius, phase, speed, size, wobble
const MANTA_PATHS = [[1, -28, 3.5, 14, 3.012, 0.085, 3.6, 0.1], [49, -31, 24.5, 5, 0.029, -0.08, 3.7, 0.4], [0, -14, -80, 34, 0.3, 0.06, 5.2, 0.7], [-50, -18, 20, 26, 5, -0.075, 3.8, 0.55], [10, -16, 86, 26, 2.2, 0.07, 4.4, 0.85], [20, -11, -20, 46, 4.2, -0.045, 5.6, 0.25]];
// jellyfish swarm: cx, cy, cz, count, spread
const JELLY_SWARM = [[-4, -25, -2, 6, 13], [54, -24, 8, 5, 11], [-1, -24, -98, 6, 14], [1, -24, 90, 3, 8]];

// ---------------------------------------------------------------- editor overrides
// build.mjs inlines editor/world.json here as WORLD_EDIT; the editor page itself has no WORLD_EDIT.
const CFG = { kelp: 1, kelpSize: 1, ground: 1, props: 1, reefCover: 0.5, reefHeight: 1, reefRing: 60 };
if (typeof WORLD_EDIT !== 'undefined') {
  const E = WORLD_EDIT;
  const fill = (a, b) => { if (!b) return; a.length = 0; a.push(...b); };
  if (E.terrain) { fill(MESAS, E.terrain.mesas); fill(ARCHES, E.terrain.arches); fill(HOLES, E.terrain.holes); fill(CLEARS, E.terrain.clears); }
  if (E.zones) { fill(HOT, E.zones.hot); fill(ZS, E.zones.zs); fill(MAGENTA, E.zones.magenta); fill(KELPZ, E.zones.kelp); fill(GARDENS, E.zones.gardens); }
  if (E.spawns) { fill(FISH_SCHOOLS, E.spawns.fish); fill(MANTA_PATHS, E.spawns.mantas); fill(JELLY_SWARM, E.spawns.jellies); }
  if (E.cfg) Object.assign(CFG, E.cfg);
}
// hard-coded decor (reef noise, framing kelp, boulders, rubble) follows the authored content
// unless world.json says otherwise: an emptied map must really be empty
{
  const authored = MESAS.length + ARCHES.length + HOLES.length || (typeof WORLD_EDIT !== 'undefined' && WORLD_EDIT.objects ? WORLD_EDIT.objects.length : 1);
  for (const k of ['noise', 'columns', 'boulders', 'debris']) if (CFG[k] == null) CFG[k] = authored ? 1 : 0;
}

function primBuffer() {
  const a = [];
  for (const m of MESAS) a.push(m[0], m[1], m[2], m[3], m[4], m[5], m[6], m[7]);
  for (const m of ARCHES) a.push(m[0], m[1], m[2], m[3], m[4], m[5], m[6], 0);
  for (const m of HOLES) a.push(m[0], m[1], m[2], m[3], m[4], m[5], m[6], 0);
  for (const m of CLEARS) a.push(m[0], m[1], m[2], m[3], m[4], m[5], 0, 0);
  return new Float32Array(a);
}

// ---------------------------------------------------------------- terrain mesh from the density grid
function buildTerrain(D) {
  const sn = surfaceNets(D, NX, NY, NZ), nv = sn.nv, gp = sn.pos;
  const smp = sampler3(D, NX, NY, NZ);
  const vb = new ArrayBuffer(nv * 16), vf = new Float32Array(vb), v8 = new Int8Array(vb);
  const wp = new Float32Array(nv * 3), wn = new Float32Array(nv * 3);
  for (let k = 0; k < nv; k++) {
    const x = gp[k * 3], y = gp[k * 3 + 1], z = gp[k * 3 + 2], e = 0.8;
    let nx = smp(x - e, y, z) - smp(x + e, y, z), ny = smp(x, y - e, z) - smp(x, y + e, z), nz = smp(x, y, z - e) - smp(x, y, z + e);
    const l = hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const X = OX + x * VS, Y = OY + y * VS, Z = OZ + z * VS;
    wp[k * 3] = vf[k * 4] = X; wp[k * 3 + 1] = vf[k * 4 + 1] = Y; wp[k * 3 + 2] = vf[k * 4 + 2] = Z;
    wn[k * 3] = nx; wn[k * 3 + 1] = ny; wn[k * 3 + 2] = nz;
    v8[k * 16 + 12] = round(nx * 127); v8[k * 16 + 13] = round(ny * 127); v8[k * 16 + 14] = round(nz * 127); v8[k * 16 + 15] = 127;
  }
  // bucket quads into the XZ culling grid
  const nq = sn.ni / 6, key = new Uint8Array(nq), cnt = new Uint32Array(CELLS * CELLS + 1);
  const lo = new Float32Array(CELLS * CELLS).fill(1e9), hi = new Float32Array(CELLS * CELLS).fill(-1e9);
  for (let q = 0; q < nq; q++) {
    const a = sn.idx[q * 6] * 3;
    const c = clamp(floor((wp[a] - OX) / CELLW), 0, CELLS - 1) + CELLS * clamp(floor((wp[a + 2] - OZ) / CELLW), 0, CELLS - 1);
    key[q] = c; cnt[c + 1]++;
    for (let j = 0; j < 6; j++) { const y = wp[sn.idx[q * 6 + j] * 3 + 1]; if (y < lo[c]) lo[c] = y; if (y > hi[c]) hi[c] = y; }
  }
  for (let c = 0; c < CELLS * CELLS; c++) cnt[c + 1] += cnt[c];
  const ib = new Uint32Array(sn.ni), fill = cnt.slice();
  for (let q = 0; q < nq; q++) { const o = fill[key[q]]++ * 6; for (let j = 0; j < 6; j++) ib[o + j] = sn.idx[q * 6 + j]; }
  return { vb, ib, nv, wp, wn, smp, start: cnt, lo, hi };
}

// ---------------------------------------------------------------- instance stores
function makeWorld(D, T, flyPts, POSES) {
  const gi = (x, y, z) => x + NX * (y + NY * z);
  const smp = T.smp;
  const Dw = (x, y, z) => smp((x - OX) / VS, (y - OY) / VS, (z - OZ) / VS);
  const nCells = CELLS * CELLS;
  const cellOf = (x, z) => clamp(floor((x - OX) / CELLW), 0, CELLS - 1) + CELLS * clamp(floor((z - OZ) / CELLW), 0, CELLS - 1);
  const big = Array.from({ length: nCells }, () => []), small = Array.from({ length: nCells }, () => []);
  // Medium and Low keep every 2nd / 4th leaf (but every kelp stem), made wider; the random stream is the same
  let nth = 0;
  const leaf = (L, x, y, z, len, yaw, tilt, wid, hA, type, s1, s2, bend) => { if (type === 1 || !(nth++ % THIN)) L[cellOf(x, z)].push(x, y, z, len, yaw, tilt, type === 1 ? wid : wid * (1 + LV / 2), hA, type, s1, s2, bend); };
  const glint = (...a) => { nth++ % THIN || glints.push(...a); };
  const solids = []; // per mesh id: arrays of 12 floats
  const props = Array.from({ length: 6 }, () => Array.from({ length: nCells }, () => []));
  const solid = (mesh, x, y, z, sc, q, mat, seed, ts = 1, bob = 0) => { (mesh > 3 && mesh < 10 ? props[mesh - 4][cellOf(x, z)] : (solids[mesh] ||= [])).push(x, y, z, sc, q[0], q[1], q[2], q[3], mat, seed, ts, bob); };
  const chunks = Array.from({ length: NCHUNK }, () => Array.from({ length: nCells }, () => []));
  const glints = [];
  const rel = (i, f, r) => { const p = POSES[i]; let fx = p[3] - p[0], fz = p[5] - p[2]; const l = hypot(fx, fz); fx /= l; fz /= l; return [p[0] + fx * f - fz * r, p[2] + fz * f + fx * r]; };
  const bubbles = [], kelpAbs = new Float32Array((NX / 2) * (NY / 2) * (NZ / 2));

  // --- surface queries
  const fl = [];
  const floorsAt = (x, z) => {
    const ix = clamp(round((x - OX) / VS), 1, NX - 2), iz = clamp(round((z - OZ) / VS), 1, NZ - 2);
    fl.length = 0; let ceil = 3;
    for (let gy = NY - 2; gy >= 0; gy--) {
      const d = D[gi(ix, gy, iz)], da = D[gi(ix, gy + 1, iz)];
      if (da <= 0 && d > 0) { const y = OY + (gy + d / (d - da)) * VS; fl.push(y, min(ceil, 0) - y); } else if (da > 0 && d <= 0) ceil = OY + (gy + 0.5) * VS;
    }
    return fl;
  };
  const grad = (x, y, z) => {
    const e = 0.6; let nx = Dw(x - e, y, z) - Dw(x + e, y, z), ny = Dw(x, y - e, z) - Dw(x, y + e, z), nz = Dw(x, y, z - e) - Dw(x, y, z + e);
    const l = hypot(nx, ny, nz) || 1; return [nx / l, ny / l, nz / l];
  };
  // march from outside along -n to the surface
  const snap = (x, y, z, n) => {
    let px = x + n[0] * 2.5, py = y + n[1] * 2.5, pz = z + n[2] * 2.5, prev = Dw(px, py, pz);
    if (prev > 0) return null;
    for (let i = 0; i < 24; i++) {
      const qx = px - n[0] * 0.25, qy = py - n[1] * 0.25, qz = pz - n[2] * 0.25, d = Dw(qx, qy, qz);
      if (d > 0) { const t = prev / (prev - d); const p = [mix(px, qx, t), mix(py, qy, t), mix(pz, qz, t)]; return p.concat(grad(p[0], p[1], p[2])); }
      px = qx; py = qy; pz = qz; prev = d;
    }
    return null;
  };
  const pickV = () => ((rnd() * T.nv) | 0) * 3;
  const tangent = (n) => { let t = abs(n[1]) < 0.9 ? [n[2], 0, -n[0]] : [1, 0, 0]; const l = hypot(...t); t = t.map((v) => v / l); return [t, [n[1] * t[2] - n[2] * t[1], n[2] * t[0] - n[0] * t[2], n[0] * t[1] - n[1] * t[0]]]; };
  const nearFly = (x, y, z, r) => { for (const p of flyPts) if (hypot(x - p[0], z - p[2]) < r && y < p[1] + 3 && y > p[1] - 13) return true; return false; };
  const nearPose = (x, z, r = 3) => { for (const p of POSES) if (hypot(x - p[0], z - p[2]) < r) return true; return false; };
  // --- charophyte clumps: a few roots with fronds radiating out low over the seabed, crossing each other
  const column = (x, y, z, kind, dens = 1) => {
    const sc = CFG.kelpSize, root = 2 + (rnd() < 0.55) + (rnd() < 0.3); // 2-4 源头
    const base = [];
    for (let s = 0; s < root; s++) { const a = rnd() * TAU, r = rr(0.04, 0.5) * sc; base.push([x + cos(a) * r, y + rr(-0.05, 0.05), z + sin(a) * r]); }
    const n = floor((14 + rnd() * 12) * dens);
    for (let i = 0; i < n; i++) {
      const p = base[(rnd() * root) | 0], a = rnd() * TAU;
      const L = rr(0.3, 0.95) * sc * (kind === 1 ? 1.15 : 1), w = L * rr(0.05, 0.09) + 0.012, t = kind === 1 && rnd() < 0.25 ? 2 : 0;
      leaf(big, p[0], p[1], p[2], L, a, rr(1.02, 1.5), w, 0, t, rnd(), rnd(), rr(0.35, 0.9));
      // a short side twig: makes the radiating fronds cross and interleave
      if (rnd() < 0.4) leaf(big, p[0] + cos(a) * L * 0.45, p[1] + 0.06 * sc, p[2] + sin(a) * L * 0.45, L * rr(0.25, 0.45), a + rr(1.2, 2.2), rr(0.9, 1.4), w * 0.8, 0, t, rnd(), rnd(), rr(0.3, 0.8));
    }
    for (let i = 0, m = 3 + (rnd() * 4 | 0); i < m; i++) {
      const p = base[(rnd() * root) | 0], L = rr(0.22, 0.65) * sc;
      leaf(big, p[0], p[1], p[2], L, rnd() * TAU, rr(0.2, 0.85), L * rr(0.05, 0.085) + 0.01, 0.3, 0, rnd(), rnd(), rr(0.4, 0.85));
    }
    const hh = 1.6 * sc;
    for (let i = 2 + (rnd() * 4 | 0); i > 0; i--) glint(x + rr(-0.5, 0.5) * sc, y + rr(0.1, hh), z + rr(-0.5, 0.5) * sc, rnd() * hh, rnd(), kind === 1 ? rnd() : rnd() * 0.6, rr(0.012, 0.03), 0);
    // light absorption footprint for the skylight bake
    const hx = round((x - OX) / VS / 2), hz = round((z - OZ) / VS / 2);
    for (let hy = floor((y - OY) / VS / 2); hy <= floor((y + hh - OY) / VS / 2); hy++) {
      if (hy >= 0 && hy < NY / 2 && hx > 0 && hx < NX / 2 - 1 && hz > 0 && hz < NZ / 2 - 1) kelpAbs[hx + NX / 2 * (hy + NY / 2 * hz)] += 0.17;
    }
  };
  const NOKELP = [[-5, -106.5, 8], [4.6, -109.4, 10], [14.2, -112.3, 12], [-26, -100, 6], [-20.5, -101.7, 4.5], [-14.8, -104.5, 6], [-7.5, -107.8, 7], [4, 112, 11], [2, 4, 15], [42, 22, 12], [6, 78, 19], [-58, -16, 8], [9, -66, 9], [8, -76, 8]];
  const kelpDens = (x, z) => {
    for (const p of NOKELP) if (hypot(x - p[0], z - p[1]) < p[2]) return 0;
    let d = KELPZ.length ? sstep(0.52, 0.64, fbm(x * 0.022, 4, z * 0.022, 3)) * 0.5 : 0;
    for (const p of KELPZ) d = max(d, p[3] * sstep(p[2], p[2] * 0.75, hypot(x - p[0], z - p[1])));
    return d;
  };
  const occ = new Set();
  rseed(1);
  const tryColumn = (x, z, kind, force, dens = 1) => {
    const key = floor(x / 2.3) * 4096 + floor(z / 2.3);
    if (occ.has(key)) return;
    const f = floorsAt(x, z); const c = [];
    for (let i = 0; i < f.length; i += 2) if (f[i + 1] > 1.6) c.push(i);
    if (!c.length) return;
    const i = c[(rnd() * c.length) | 0], y = f[i];
    if (grad(x, y, z)[1] < 0.55) return;
    if (!force && flyPts.some((p) => hypot(x - p[0], z - p[2]) < 5)) return;
    occ.add(key);
    column(x, y - 0.05, z, kind, dens);
  };
  // hand-placed charophyte patches framing the viewpoints: x, z, kind, density
  if (CFG.columns) for (const p of [[...rel(0, 11, -8.5), 0], [...rel(0, 16, -10.5), 0], [...rel(0, 21, -9), 0], [...rel(0, 9, 7), 0], [...rel(0, 14, 9.5), 0], [...rel(0, 19, 8), 0], [...rel(0, 26, 6), 0],
    [...rel(5, 6.5, 5.2), 1], [...rel(5, 12, 7), 1], [...rel(5, 15, -8), 0], [...rel(5, 22, -5), 1], [...rel(3, 12, -5.5), 0], [...rel(3, 16, 5.5), 0], [...rel(3, 20, -4.5), 0], [...rel(3, 25, 6), 0], [...rel(3, 13, 8), 0], [...rel(3, 30, -7), 0], [24, 62, 1], [-6, 96, 1], [20, 96, 2], [-10, 70, 0], [16, 52, 1],
    [...rel(4, 15, -9), 0, 1.2], [...rel(4, 19, -13), 0, 1.2], [...rel(4, 23, -8.5), 0, 1.2], [...rel(4, 25, -15), 0, 1.2],
    [...rel(4, 25, 0.5), 2, 1.2], [...rel(4, 27, -3), 2, 1.2], [...rel(4, 28, 3.5), 2, 1.2], [...rel(4, 31, 0), 0, 1.3], [...rel(4, 33, -5), 0, 1.3], [...rel(4, 33, 5), 0, 1.3], [...rel(4, 21, 9), 0, 1.2], [...rel(4, 27, 11), 0, 1.2],
    [...rel(2, 6.5, -5.5), 0, 1.5], [...rel(2, 9.5, -8), 0, 1.3], [...rel(2, 8, 6), 0, 1.4], [...rel(2, 12, 3.6), 0, 1.3], [...rel(2, 17, -2.5), 0, 1.2], [...rel(2, 21, 4), 0, 1.2], [...rel(2, 12, -4.5), 2, 1.2], [...rel(2, 27, -9), 0, 1.2], [...rel(2, 30, 8.5), 0, 1.2], [...rel(2, 37, -3), 0, 1.1],
    [...rel(2, 13.5, 6.5), 0, 1.3], [...rel(2, 14.5, -7), 0, 1.3], [...rel(2, 6.5, 6.5), 0, 1.3], [...rel(2, 9, -8), 2, 1.3]]) tryColumn(p[0], p[1], p[2], true, p[3]);
  // random columns across the world
  rseed(2);
  for (let i = 0; i < 15000; i++) {
    const a = rnd() * TAU, r = sqrt(rnd()) * 170, x = cos(a) * r, z = sin(a) * r;
    if (rnd() < kelpDens(x, z) * CFG.kelp) tryColumn(x, z, zoneP(x, z) > 0.5 && rnd() < 0.5 ? 1 : rnd() < 0.03 ? 2 : 0);
  }

  // --- named submerged plants: 苦草 / 金鱼藻 / 狐尾藻 / 眼子菜 / 睡莲 / 浮萍
  const absorbCol = (x, y, z, h, k = 0.06) => {
    const hx = round((x - OX) / VS / 2), hz = round((z - OZ) / VS / 2);
    for (let hy = floor((y - OY) / VS / 2); hy <= floor((y + h - OY) / VS / 2); hy++)
      if (hy >= 0 && hy < NY / 2 && hx > 0 && hx < NX / 2 - 1 && hz > 0 && hz < NZ / 2 - 1) kelpAbs[hx + NX / 2 * (hy + NY / 2 * hz)] += k;
  };
  const sprout = (x, y, z, kind, dens = 1) => {
    const sc = CFG.kelpSize;
    if (kind === 0) {                       // 苦草：白色匍匐茎上抽出成片的长带状叶
      const n = floor((10 + rnd() * 10) * dens);
      for (let i = 0; i < n; i++) {
        const a = rnd() * TAU, r = sqrt(rnd()) * 0.5 * sc, L = rr(1.0, 2.6) * sc;
        leaf(big, x + cos(a) * r, y, z + sin(a) * r, L, a, rr(0.08, 0.42), L * rr(0.03, 0.05), 0, 8, rnd(), rnd(), rr(0.6, 1.25));
      }
      absorbCol(x, y, z, 2.6 * sc);
    } else if (kind === 1 || kind === 2) {  // 金鱼藻 / 狐尾藻：细茎上密轮生，整株随水漂摆
      const H = rr(kind === 1 ? 0.6 : 1.2, kind === 1 ? 1.7 : 2.7) * sc;
      const ph = rnd() * TAU, lx = cos(ph) * rr(0, 0.25), lz = sin(ph) * rr(0, 0.25);
      const wh = kind === 1 ? 7 : 5, nw = max(3, floor(H / (kind === 1 ? 0.075 : 0.085)));
      for (let w = 0; w < nw; w++) {
        const t = (w + 0.5) / nw, h = t * H, px = x + lx * h, pz = z + lz * h;
        for (let k = 0; k < wh; k++) {
          const a = k * TAU / wh + w * 1.1 + rr(-0.2, 0.2);
          const L = rr(0.08, 0.2) * sc * (kind === 1 ? 1 : 1.4);
          leaf(big, px, y + h, pz, L, a, rr(1.15, 1.5), L * rr(0.06, 0.1), h, kind === 1 ? 9 : 10, rnd(), kind === 1 ? rnd() : rnd() * 0.85, rr(0.25, 0.6));
        }
      }
      absorbCol(x, y, z, H, 0.05);
    } else if (kind === 3) {                // 眼子菜：线形沉水叶，花梗把穗状花序顶出水面
      const n = floor((7 + rnd() * 6) * dens);
      for (let i = 0; i < n; i++) {
        const a = rnd() * TAU, r = rnd() * 0.3 * sc, L = rr(0.8, 1.6) * sc;
        leaf(big, x + cos(a) * r, y, z + sin(a) * r, L, a, rr(0.1, 0.55), L * rr(0.035, 0.06), 0, 11, rnd(), rnd(), rr(0.5, 1.05));
      }
      const up = -0.18 - y;
      if (up > 0.9) {
        for (let i = 0; i < 7; i++) { const h = (i + 1) / 7 * up; leaf(big, x, y + h, z, rr(0.05, 0.09), rnd() * TAU, 1.5, 0.01, h, 11, rnd(), rnd(), 0.08); }
        leaf(big, x, -0.12, z, 0.09, rnd() * TAU, 1.1, 0.018, up, 14, rnd(), rnd(), 0.05);
      }
    } else if (kind === 4) {                // 睡莲：平浮在水面的圆叶
      const n = 3 + (rnd() * 4 | 0);
      for (let i = 0; i < n; i++) {
        const a = rnd() * TAU, r = sqrt(rnd()) * 1.0 * sc;
        leaf(big, x + cos(a) * r, -0.07, z + sin(a) * r, rr(0.22, 0.4) * sc, rnd() * TAU, 1.54, 0.34 * sc, 0, 12, rnd(), rnd(), 0.04);
      }
      if (rnd() < 0.45) leaf(big, x, -0.06, z, 0.1, rnd() * TAU, 1.15, 0.06, 0, 14, rnd(), rnd(), 0.06);
    } else {                                // 浮萍：水面上的一小片绿色叶状体
      const n = floor((24 + rnd() * 26) * dens);
      for (let i = 0; i < n; i++) {
        const a = rnd() * TAU, r = sqrt(rnd()) * 0.9 * sc;
        leaf(small, x + cos(a) * r, -0.05, z + sin(a) * r, rr(0.015, 0.04), rnd() * TAU, 1.55, rr(0.018, 0.04), 0, 13, rnd(), rnd(), 0.02);
      }
    }
  };
  const plantAt = (x, z, kind) => {
    if (hypot(x, z) > 174) return;
    const f = floorsAt(x, z); if (!f.length) return;
    const y = f[0], depth = -y;
    if (depth < 0.5 || f[1] < depth * 0.75 + 0.3) return;      // 必须上有开阔水体
    if (grad(x, y, z)[1] < 0.5) return;
    if (kind === 4 || kind === 5) { if (depth < 0.9 || depth > 7) return; }        // 浮叶只在静水浅湾
    else if (kind === 0 || kind === 3) { if (depth < 0.6 || depth > 44) return; }
    else if (depth < 1.2 || depth > 46) return;
    if (flyPts.some((p) => hypot(x - p[0], z - p[2]) < 4.5)) return;
    const key = floor(x / 2.3) * 4096 + floor(z / 2.3); if (occ.has(key)) return;
    occ.add(key);
    sprout(x, y - 0.04, z, kind);
  };
  // hand-placed patches framing the viewpoints: x, z, kind
  rseed(6);
  for (const p of [[...rel(0, 9, 4.6), 0], [...rel(0, 12.5, 5.8), 0], [...rel(0, 15, -5.5), 3], [...rel(0, 10, 2.6), 4], [...rel(0, 13, -2.5), 1],
    [...rel(5, 7.5, 5.5), 1], [...rel(5, 10, -6.5), 2], [...rel(5, 13, 3.5), 0], [...rel(3, 8.5, -4.5), 1], [...rel(3, 12, 5), 2],
    [...rel(2, 7, 5), 3], [...rel(2, 10.5, -6), 0], [...rel(2, 14, 2.5), 4], [...rel(4, 8, -5), 1], [...rel(4, 11, 6), 2],
    [...rel(0, 11, 8), 0], [...rel(0, 16, 9), 0], [...rel(0, 20, 3), 0], [...rel(0, 18, -8), 0], [...rel(0, 22, -6), 2], [...rel(0, 24, 4), 1],
    [...rel(5, 9, 4), 0], [...rel(5, 14, -3), 2], [...rel(5, 17, 7), 0], [...rel(5, 20, -8), 1],
    [-46, 52, 4], [63, -18, 5], [12, -58, 4], [-70, -42, 5], [24, 62, 0], [-6, 96, 3], [20, 96, 1], [-10, 70, 2]]) plantAt(p[0], p[1], p[2]);
  // scattered into every corner
  rseed(8);
  for (let i = 0; i < 26000 * CFG.ground; i++) {
    const a = rnd() * TAU, r = sqrt(rnd()) * 172, x = cos(a) * r, z = sin(a) * r, u = rnd();
    plantAt(x, z, u < 0.24 ? 0 : u < 0.44 ? 1 : u < 0.62 ? 2 : u < 0.78 ? 3 : u < 0.93 ? 4 : 5);
  }
  // 金鱼藻没有真正的根：一小部分整株悬浮在水层中间
  rseed(9);
  for (let i = 0; i < 90; i++) {
    const a = rnd() * TAU, r = sqrt(rnd()) * 150, x = cos(a) * r, z = sin(a) * r;
    const f = floorsAt(x, z); if (!f.length) continue;
    const y0 = f[0], h = -y0 - 1.2; if (h < 3) continue;
    sprout(x, y0 + rr(1.2, min(h, 7)), z, rnd() < 0.5 ? 1 : 2, 0.7);
  }

  // --- clusters of ribbon leaves on the ground
  const cluster = (x, y, z, n, type, lmin, lmax, wmin, wmax, tmax, sway) => {
    for (let i = 0; i < n; i++) {
      const a = rnd() * TAU, r = rnd() * 0.5, L = rr(lmin, lmax);
      leaf(big, x + cos(a) * r, y - 0.15, z + sin(a) * r, L, a, rr(0.05, tmax), rr(wmin, wmax), sway, type, rnd(), rnd(), rr(0.3, 0.8));
    }
  };
  const hot = (x, z) => { let h = HOT.length ? 0.4 : 0; for (const p of HOT) h = max(h, sstep(p[2], p[2] * 0.4, hypot(x - p[0], z - p[1]))); return h; };
  rseed(3);
  for (let i = 0; i < 40000 * CFG.ground; i++) {
    const k = pickV(), x = T.wp[k], y = T.wp[k + 1], z = T.wp[k + 2], ny = T.wn[k + 1];
    if (hypot(x, z) > 172 || y > -6) continue;
    const h = hot(x, z), zp = HOT.length || ZS.length || MAGENTA.length || KELPZ.length || GARDENS.length ? zoneP(x, z) : 0, u = rnd();
    if (nearFly(x, y, z, 4) || hypot(x + 1, z - 2) < 9 || nearPose(x, z, 8)) continue;
    if (ny > 0.75 && u < 0.10 * h) cluster(x, y, z, 8 + rnd() * 14 | 0, 2, 1.0, 3.0, 0.13, 0.26, 0.6, 2.5);
    else if (ny > 0.6 && u < 0.10 * h + 0.07 * max(zp, h * 0.4)) cluster(x, y, z, 10 + rnd() * 18 | 0, rnd() < 0.8 ? 3 : 4, 0.9, 2.6, 0.14, 0.28, 0.9, 1.5);
    else if (ny < -0.35 && u < 0.5 * max(zp, 0.2)) { // hanging fronds
      const n = 12 + rnd() * 20 | 0;
      for (let j = 0; j < n; j++) leaf(big, x + rr(-0.6, 0.6), y + 0.2, z + rr(-0.6, 0.6), rr(0.8, 3.2), rnd() * TAU, PI - rr(0, 0.4), rr(0.08, 0.18), 0, zp > 0.3 || rnd() < 0.5 ? 6 : 0, rnd(), rnd(), rr(0.3, 0.6));
    } else if (ny > -0.2 && ny < 0.8 && u < 0.07) { // wall tufts
      const yaw = atan2(T.wn[k + 2], T.wn[k]), n = 5 + rnd() * 7 | 0;
      for (let j = 0; j < n; j++) leaf(big, x, y, z, rr(0.5, 1.4), yaw + rr(-0.9, 0.9), rr(0.3, 1.1), rr(0.06, 0.12), 0.5, zp > 0.4 && rnd() < 0.6 ? 3 : 0, rnd(), rnd(), rr(0.2, 0.6));
    }
  }
  // --- ground cover: dense carpets of small tufts in the magenta patches
  rseed(4);
  for (const p of MAGENTA) for (let i = p[2] * p[2] * PI * 45 * CFG.ground; i > 0; i--) {
    const a = rnd() * TAU, r = sqrt(rnd()) * p[2], x = p[0] + cos(a) * r, z = p[1] + sin(a) * r;
    if (rnd() > magAt(x, z) + 0.12 || nearPose(x, z)) continue;
    const f = floorsAt(x, z); if (!f.length) continue;
    const y = f[f.length - 2]; if (grad(x, y, z)[1] < 0.7) continue;
    const nl = 2 + (rnd() * 3 | 0), yw = rnd() * TAU;
    for (let j = 0; j < nl; j++) leaf(small, x, y - 0.03, z, rr(0.08, 0.26), yw + j * TAU / nl + rr(-0.4, 0.4), rr(0.15, 0.85), rr(0.035, 0.07), 0, 5, rnd(), rnd(), rr(0.3, 0.7));
    if (rnd() < 0.3) for (let j = 0; j < 2; j++) leaf(small, x + rr(-0.2, 0.2), y - 0.04, z + rr(-0.2, 0.2), rr(0.2, 0.55), rnd() * TAU, rr(0.05, 0.6), rr(0.03, 0.06), 0, 7, rnd(), rnd(), rr(0.3, 0.8));
    if (rnd() < 0.3) glint(x, y + rr(0.08, 0.22), z, 0, rnd(), 0.82 + rnd() * 0.18, rr(0.01, 0.02), 0);
  }
  rseed(5);
  for (let i = 0; i < 620000 * CFG.ground; i++) {
    const k = pickV(), ny = T.wn[k + 1];
    if (ny < 0.72) continue;
    const x = T.wp[k] + rr(-0.45, 0.45), z = T.wp[k + 2] + rr(-0.45, 0.45), y = T.wp[k + 1];
    if (hypot(x, z) > 170 || nearPose(x, z)) continue;
    const m = magAt(x, z), zp = zoneP(x, z), u = rnd();
    if (m > 0.3 && u < m * 0.9) for (let j = 0; j < 4; j++) leaf(small, x + rr(-0.1, 0.1), y - 0.05, z + rr(-0.1, 0.1), rr(0.12, 0.34), rnd() * TAU, rr(0.05, 0.75), rr(0.04, 0.08), 0, 5, rnd(), rnd(), rr(0.3, 0.7));
    else if (u < m * 0.9 + 0.5 * max(zp, hot(x, z)) * sstep(0.42, 0.6, fbm(x * 0.09, 9, z * 0.09, 2))) for (let j = 0; j < 3; j++) leaf(small, x + rr(-0.1, 0.1), y - 0.05, z + rr(-0.1, 0.1), rr(0.25, 0.7), rnd() * TAU, rr(0.1, 0.8), rr(0.05, 0.1), 0, 7, rnd(), rnd(), rr(0.3, 0.8));
  }

  // --- sponges and coral (clustered on rock)
  const spots = [];
  const zw = (x, z) => { let h = ZS.length || GARDENS.length ? 0.45 : 0; for (const p of ZS) h = max(h, p[3] * sstep(p[2], p[2] * 0.4, hypot(x - p[0], z - p[1]))); return h; };
  rseed(6);
  for (let i = 0; i < 13000 * CFG.props; i++) {
    const k = pickV(), x = T.wp[k], y = T.wp[k + 1], z = T.wp[k + 2];
    if (hypot(x, z) > 170 || y > -8 || T.wn[k + 1] < -0.15 || rnd() > zw(x, z) || nearFly(x, y, z, 3)) continue;
    const n0 = [T.wn[k], T.wn[k + 1], T.wn[k + 2]], [t1, t2] = tangent(n0), coral = T.wn[k + 1] > 0.85 || rnd() < 0.35, cnt = coral ? 2 + rnd() * 5 | 0 : 3 + rnd() * 9 | 0, sd = rnd();
    for (let j = 0; j < cnt; j++) {
      const a = rr(-1, 1) * (0.5 + cnt * 0.13), b = rr(-1, 1) * (0.5 + cnt * 0.13);
      const s = snap(x + t1[0] * a + t2[0] * b, y + t1[1] * a + t2[1] * b, z + t1[2] * a + t2[2] * b, n0);
      if (!s) continue;
      let ux = s[3], uy = s[4] + (coral ? 0.9 : 1.1), uz = s[5]; const l = hypot(ux, uy, uz); ux /= l; uy /= l; uz /= l;
      const q = qMul(qFromY(ux, uy, uz), qAxis(0, 1, 0, rnd() * TAU)), sc = coral ? rr(0.5, 1.5) : rr(0.35, 0.9) * (rnd() < 0.1 ? 1.6 : 1);
      solid(coral ? 7 + (rnd() * 3 | 0) : 4 + (rnd() * 3 | 0), s[0] - ux * 0.12 * sc, s[1] - uy * 0.12 * sc, s[2] - uz * 0.12 * sc, sc, q, coral ? 5 : 4, fract(sd + rr(-0.03, 0.03)), 1, 0);
    }
    if (!coral && rnd() < 0.3) spots.push([x + n0[0], y + n0[1] + 0.5, z + n0[2]]);
  }

  // dense sponge / coral gardens: x, z, radius, count
  rseed(7);
  for (const g of GARDENS) {
    let made = 0;
    for (let i = 0; i < 400000 && made < g[3] * CFG.props; i++) {
      const k = pickV(), x = T.wp[k], y = T.wp[k + 1], z = T.wp[k + 2];
      if (hypot(x - g[0], z - g[1]) > g[2] || y > -14 || T.wn[k + 1] < -0.1 || nearFly(x, y, z, 2.2)) continue;
      made++;
      const coral = T.wn[k + 1] > 0.85 || rnd() < 0.3, nx = T.wn[k], ny = T.wn[k + 1] + (coral ? 0.9 : 1.1), nz = T.wn[k + 2], l = hypot(nx, ny, nz);
      const sc = coral ? rr(0.5, 1.4) : rr(0.35, 0.9) * (rnd() < 0.15 ? 1.7 : 1);
      solid(coral ? 7 + (rnd() * 3 | 0) : 4 + (rnd() * 3 | 0), x - nx / l * 0.1 * sc, y - ny / l * 0.1 * sc, z - nz / l * 0.1 * sc, sc, qMul(qFromY(nx / l, ny / l, nz / l), qAxis(0, 1, 0, rnd() * TAU)), coral ? 5 : 4, rnd(), 1, 0);
    }
  }
  // --- rocks: floating boulder clusters + scattered ground rocks
  const BOULD = [[-11, -11, -105, 14, 5], [-56, -19, -18, 18, 6], [10, -13, -88, 22, 7], [24, -15, -24, 22, 7], [-18, -12, 4, 14, 6], [30, -14, 30, 16, 6], [36, -12, -70, 22, 8], [-30, -13, -84, 16, 7], [-58, -14, 0, 14, 6], [19, -13, 98, 18, 6], [62, -9, 34, 14, 6]];
  if (CFG.boulders) {
    rseed(8);
    for (let i = 0; i < 9; i++) { const a = rnd() * TAU, r = rr(60, 150); BOULD.push([cos(a) * r, rr(-20, -9), sin(a) * r, 10 + rnd() * 12 | 0, rr(5, 9)]); }
    for (const b of BOULD) for (let i = 0; i < b[3]; i++) {
      const sc = rnd() < 0.12 ? rr(1.8, 3.2) : rr(0.35, 1.5);
      const x = b[0] + rr(-1, 1) * b[4], y = b[1] + rr(-1, 1) * b[4] * 0.6, z = b[2] + rr(-1, 1) * b[4];
      if (Dw(x, y, z) > -sc) continue;
      const bob = rr(0.12, 0.4), sd = rnd();
      solid(rnd() * 4 | 0, x, min(y, -2 - sc), z, sc, qRand(), 1, sd, 1, bob);
      if (sc > 1.1) for (let j = 0; j < 7; j++) solid(rnd() * 4 | 0, x + rr(-1.6, 1.6) * sc, min(y, -2 - sc) + rr(-1.4, 1) * sc, z + rr(-1.6, 1.6) * sc, rr(0.1, 0.35), qRand(), 1, sd, 1, bob);
    }
  }
  if (CFG.debris) {
    rseed(9);
    for (let i = 0; i < 2600 * CFG.props; i++) {
      const k = pickV(); if (T.wn[k + 1] < 0.7 || hypot(T.wp[k], T.wp[k + 2]) > 170 || nearFly(T.wp[k], T.wp[k + 1], T.wp[k + 2], 6)) continue;
      const sc = rr(0.25, 1.3) * (rnd() < 0.1 ? 2 : 1);
      solid(rnd() * 4 | 0, T.wp[k], T.wp[k + 1] + sc * 0.2, T.wp[k + 2], sc, qRand(), 1, rnd(), 1, 0);
    }

    rseed(10);
    for (let i = 0; i < 60000 * CFG.props; i++) {
      const k = pickV(), x = T.wp[k], y = T.wp[k + 1], z = T.wp[k + 2], ny = T.wn[k + 1];
      if (hypot(x, z) > 172 || y > -3 || (ny > 0.8 && rnd() < 0.6) || nearFly(x, y, z, 3.5)) continue;
      const sc = (0.35 + 2.1 * pow(rnd(), 2.6)) * (ny > 0.8 ? 0.5 : 1), q = qRand();
      chunks[(sc > 1.15 ? 3 : 0) + (rnd() * 3 | 0)][cellOf(x, z)].push(x - T.wn[k] * sc * 0.3, y - ny * sc * 0.3, z - T.wn[k + 2] * sc * 0.3, sc, q[0], q[1], q[2], q[3], 1, rnd(), sc > 1.15 ? 0 : 96, 0);
    }
    rseed(11);
    for (let i = 0; i < 170000 * CFG.props; i++) { // pebbles and rubble on the sea floor
      const k = pickV(), x = T.wp[k] + rr(-0.4, 0.4), z = T.wp[k + 2] + rr(-0.4, 0.4), y = T.wp[k + 1];
      if (T.wn[k + 1] < 0.8 || hypot(x, z) > 170 || nearFly(x, y, z, 1.3)) continue;
      const sc = 0.05 + 0.3 * pow(rnd(), 2), q = qRand();
      nth++ % THIN || chunks[6][cellOf(x, z)].push(x, y - sc * 0.25, z, sc, q[0], q[1], q[2], q[3], 1, rnd(), 44, 0);
    }
  }
  // --- set pieces
  const gy = (x, z) => { const f = floorsAt(x, z); return f.length ? f[f.length - 2] : -45; };
  if (typeof WORLD_EDIT === 'undefined' || !WORLD_EDIT.objects) {
    solid(10, -5, gy(-5, -4) - 0.6, -4, 1, qMul(qAxis(0, 1, 0, 1.2), qMul(qAxis(0, 0, 1, 0.16), qAxis(1, 0, 0, -0.3))), 2, 0.3, 1, 0);          // whale fluke
    solid(11, 59.5, -23, 6, 1, qMul(qAxis(0, 1, 0, -PI / 2), qMul(qAxis(0, 0, 1, -0.1), qAxis(1, 0, 0, 0.32))), 3, 0.5, 1, 0); // ship hull
    solid(27, 6, gy(6, 26), 26, 1.15, qMul(qAxis(0, 1, 0, 0.21), qMul(qAxis(0, 0, 1, 0.03), qAxis(1, 0, 0, -0.02))), 3, 0.35, 1, 0); // ruined hut
  } else for (const o of WORLD_EDIT.objects) {
    const q = qMul(qAxis(0, 1, 0, (o.yaw || 0) * PI / 180), qMul(qAxis(0, 0, 1, (o.roll || 0) * PI / 180), qAxis(1, 0, 0, (o.pitch || 0) * PI / 180)));
    solid(o.mesh | 0, o.x, o.y == null ? gy(o.x, o.z) : o.y, o.z, o.scale == null ? 1 : o.scale, q, o.mat == null ? 1 : o.mat, o.seed == null ? 0 : o.seed, o.ts == null ? 1 : o.ts, o.bob || 0);
  }
  // barrel sponges in front of viewpoint 4, small sponges around the fluke base
  if (CFG.props && !(typeof WORLD_EDIT !== 'undefined' && !HOT.length && !ZS.length && !GARDENS.length)) {
    rseed(12);
    for (const b of [[7, 3.2, 1.3, 4], [8.4, 4.6, 1.0, 6], [9.6, 2.6, 1.5, 4], [11, 5, 1.1, 5], [8, -3.6, 1.2, 4], [12.5, 2, 1.2, 6], [9, 3.9, 0.8, 4]]) { const p = rel(3, b[0], b[1]), c = POSES[3]; let ux = (c[0] - p[0]) * 0.07, uz = (c[2] - p[1]) * 0.07; const l = hypot(ux, 1, uz); solid(b[3], p[0], gy(p[0], p[1]) - 0.1, p[1], b[2], qFromY(ux / l, 1 / l, uz / l), 4, rnd(), 1, 0); }
    for (let i = 0; i < 9; i++) { const a = rnd() * TAU; const x = -5 + cos(a) * rr(1.2, 2.6), z = -4 + sin(a) * rr(1.5, 4); solid(6, x, gy(x, z) + 0.05, z, rr(0.4, 0.9), qAxis(0, 1, 0, rnd() * 6), 4, rnd(), 1, 0); }
  }

  // --- bubbles
  const VENTS = [[4, -44, -3], [4.5, -44, -3.5], [-1, -44, 2], [2, -44, -1], [5.5, -44, -7], [3, -44, -9], [6, -44, -90], [8, -44, -84], [4, -44, -93], [-9, -44, 3], [5, -35, -86], [9, -37, -92], [40, -44, 20], [-56, -44, 12], [10, -44, 80], [-2, -44, 30], [0, -44, -30], [12, -44, 2], [6, -44, -2], [46, -44, 30], [-20, -44, -103], [-52, -44, -12], [4, -44, 70], [9, -44, -74], [4, -44, -78], [14, -44, 26], [26, -44, 40], [-45, -44, -64], [-55, -44, -40], [-58, -44, 22], [-40, -44, 40], [-14, -44, 45], [-1, -44, -9], [-7, -44, -6]];
  rseed(13);
  for (const s of spots) if (rnd() < 0.28) VENTS.push(s);
  for (const v of VENTS) {
    const n = 90 + rnd() * 70 | 0, y0 = v[1] === -44 ? gy(v[0], v[2]) : v[1];
    for (let i = 0; i < n; i++) {
      const sz = rnd() < 0.24 ? rr(0.1, 0.3) : rr(0.025, 0.08);
      bubbles.push(v[0] + rr(-0.3, 0.3), y0, v[2] + rr(-0.3, 0.3), sz, rnd(), rr(1.1, 2.4) * (0.6 + sz * 3), -y0 - 0.2, rr(0.05, 0.16));
    }
  }

  // --- pack leaves (36 bytes: 8 floats + 4 unorm8), sorted by culling cell
  const pack = (L, step = 1, wm = 1) => {
    let n = 0; const start = new Uint32Array(nCells + 1);
    for (let c = 0; c < nCells; c++) { start[c] = n; n += Math.ceil(L[c].length / 12 / step); }
    start[nCells] = n;
    const buf = new ArrayBuffer(n * 36), f = new Float32Array(buf), u8 = new Uint8Array(buf), lo = new Float32Array(nCells).fill(1e9), hi = new Float32Array(nCells).fill(-1e9);
    let k = 0;
    for (let c = 0; c < nCells; c++) { const a = L[c]; for (let i = 0; i < a.length; i += 12 * step, k++) {
      for (let j = 0; j < 8; j++) f[k * 9 + j] = a[i + j];
      f[k * 9 + 6] *= wm;
      u8[k * 36 + 32] = a[i + 8]; u8[k * 36 + 33] = a[i + 9] * 255; u8[k * 36 + 34] = a[i + 10] * 255; u8[k * 36 + 35] = a[i + 11] * 255;
      const y = a[i + 1], l = a[i + 3]; if (y - l < lo[c]) lo[c] = y - l; if (y + l > hi[c]) hi[c] = y + l;
    } }
    return { buf, n, start, lo, hi };
  };

  // --- half-res volume: r = openness, g = skylight
  const hx = NX / 2, hy = NY / 2, hz = NZ / 2, volD = new Uint8Array(hx * hy * hz * 2);
  let Lp = new Float32Array(hx * hz).fill(1), Ln = new Float32Array(hx * hz), tmp = new Float32Array(hx * hz);
  for (let y = hy - 1; y >= 0; y--) {
    for (let z = 0; z < hz; z++) for (let x = 0; x < hx; x++) { const i = x + hx * z; tmp[i] = (Lp[x > 0 ? i - 1 : i] + 2 * Lp[i] + Lp[x < hx - 1 ? i + 1 : i]) * 0.25; }
    for (let z = 0; z < hz; z++) for (let x = 0; x < hx; x++) {
      const i = x + hx * z, b = (tmp[z > 0 ? i - hx : i] + 2 * tmp[i] + tmp[z < hz - 1 ? i + hx : i]) * 0.25;
      const g0 = gi(x * 2, y * 2, z * 2);
      const d = (D[g0] + D[g0 + 1] + D[g0 + NX] + D[g0 + NX + 1] + D[g0 + NX * NY] + D[g0 + NX * NY + 1] + D[g0 + NX * NY + NX] + D[g0 + NX * NY + NX + 1]) * 0.125;
      const o = x + hx * (y + hy * z);
      const l = b * clamp(0.5 - d / 1.5, 0, 1) * (1 - min(kelpAbs[o], 0.5));
      Ln[i] = l;
      volD[o * 2] = clamp(0.5 - d / 12, 0, 1) * 255; volD[o * 2 + 1] = min(1, b) * 255;
    }
    const t = Lp; Lp = Ln; Ln = t;
  }

  // --- ground map: r magenta cover, b purple zone, a sand
  const gm = new Uint8Array(512 * 512 * 4);
  for (let j = 0; j < 512; j++) for (let i = 0; i < 512; i++) {
    const x = (i + 0.5) / 512 * 384 - 192, z = (j + 0.5) / 512 * 384 - 192, o = (i + 512 * j) * 4;
    gm[o] = magAt(x, z) * 255; gm[o + 2] = zoneP(x, z) * 255; gm[o + 3] = sstep(0.42, 0.6, fbm(x * 0.04, 3, z * 0.04, 3)) * 255;
  }

  // --- fish schools + mantas: instances are grouped by species so each group can use its own mesh
  const fish = [], fishGroups = [];
  rseed(14);
  // older saved schools carry no species field: spread those over the seven species round-robin
  const sch = FISH_SCHOOLS.map((s, i) => [s, s[8] === undefined ? i % 7 : clamp(s[8] | 0, 0, 6)]);
  for (let sp = 0; sp < 7; sp++) {
    const st = fish.length / 12;
    for (const [s, k] of sch) {
      if (k !== sp) continue;
      const ss = s[7] === undefined ? rnd() : s[7];
      for (let i = 0; i < s[4]; i++) fish.push(s[0], s[1], s[2], s[3], rnd(), s[6] * 1.9 / s[3], s[5], ss, sp, 0, 0, 0);
    }
    const n = fish.length / 12 - st;
    if (n) fishGroups.push([sp, st, n]);
  }
  const mantas = [];
  for (const m of MANTA_PATHS) mantas.push(...m);

  // --- jellyfish: loose swarms, but every member drifts on its own orbit, so a group gathers
  // without ever moving as one body
  const jellies = [];
  rseed(15);
  for (const s of JELLY_SWARM) {
    const [cx, cy, cz, n, sp] = s;
    for (let i = 0; i < n; i++) {
      const an = rnd() * TAU, r = sqrt(rnd()) * sp;
      const x = cx + cos(an) * r, z = cz + sin(an) * r, y = cy + (rnd() - .5) * 5;
      if (Dw(x, y, z) > -2) continue;
      jellies.push(x, y, z, 2.5 + rnd() * 5.5, rnd(), (rnd() - .5) * .24, .75 + rnd() * .6, rnd());
    }
  }

  // --- drifting particles
  const snow = new Float32Array(9000 * 4);
  for (let i = 0; i < snow.length; i++) snow[i] = rnd();

  const sol = { data: [], ranges: [] }; let si = 0;
  for (let m = 0; m < solids.length; m++) { const a = solids[m] || []; sol.ranges.push([si, a.length / 12]); si += a.length / 12; for (let i = 0; i < a.length; i++) sol.data.push(a[i]); }
  const packC = (L) => {
    let n = 0; const start = new Uint32Array(nCells + 1);
    for (let c = 0; c < nCells; c++) { start[c] = n; n += L[c].length / 12; }
    start[nCells] = n;
    const data = new Float32Array(n * 12), lo = new Float32Array(nCells).fill(1e9), hi = new Float32Array(nCells).fill(-1e9);
    let k = 0;
    for (let c = 0; c < nCells; c++) { const a = L[c]; for (let i = 0; i < a.length; i += 12) { for (let j = 0; j < 12; j++) data[k++] = a[i + j]; lo[c] = min(lo[c], a[i + 1] - 3); hi[c] = max(hi[c], a[i + 1] + 3); } }
    return { data, n, start, lo, hi };
  };
  return { gy, glints: new Float32Array(glints), chunks: chunks.map(packC), props: props.map(packC), big: pack(big), bigF: pack(big, 2, 1.5), small: pack(small), solids: { data: new Float32Array(sol.data), ranges: sol.ranges }, bubbles: new Float32Array(bubbles), volD, gm, fish: new Float32Array(fish), fishGroups, mantas: new Float32Array(mantas), jellies: new Float32Array(jellies), snow };
}
const fract = (x) => x - floor(x);

// ---------------------------------------------------------------- procedural meshes
function meshChunk(sd, sub = 2, det = sub > 2) {
  if (LV > 1 && sub > 1) sub--; // Low: a quarter of the triangles
  rseed(100 + sd);
  const pl = []; for (let i = 0; i < 4; i++) { const q = qRand(); pl.push([q[0], q[1], q[2], rr(0.8, 0.98)]); const l = hypot(q[0], q[1], q[2]) || 1; pl[i][0] /= l; pl[i][1] /= l; pl[i][2] /= l; }
  return icosphere(sub, (x, y, z) => {
    let r = 1 + (fbm(x * 1.6 + sd, y * 1.6, z * 1.6, 2) - 0.5) * 0.9 + (det ? (fbm(x * 4 + sd, y * 4, z * 4, 2) - 0.5) * 0.25 : 0);
    let px = x * r, py = y * r * 0.8, pz = z * r;
    for (const p of pl) { const d = px * p[0] + py * p[1] + pz * p[2] - p[3]; if (d > 0) { px -= p[0] * d; py -= p[1] * d; pz -= p[2] * d; } }
    return [px, py, pz];
  });
}
function meshLathe(prof, seg, lump, ribs = 0) {
  const m = new Mesh(), rings = [];
  for (const [r, h, ao] of prof) { const ring = []; for (let s = 0; s < seg; s++) { const a = s / seg * TAU, rl = r * (1 + lump * (fbm(cos(a) * 1.5 + h * 2, h * 3, sin(a) * 1.5, 2) - 0.5) + 0.07 * cos(ribs * a + h * 1.5)); ring.push(m.v(cos(a) * rl, h, sin(a) * rl, ao)); } rings.push(ring); }
  for (let k = 0; k < rings.length - 1; k++) for (let s = 0; s < seg; s++) { const s2 = (s + 1) % seg; m.quad(rings[k][s], rings[k + 1][s], rings[k + 1][s2], rings[k][s2]); }
  return m;
}
function meshCoral(fan, lo = LV > 1) {
  rseed(200 + fan);
  const m = new Mesh();
  const nrm = (v) => { const l = hypot(...v) || 1; return v.map((c) => c / l); };
  const br = (p, d, r, len, depth) => {
    const pts = [p]; let q = p;
    for (let i = 0; i < 3; i++) { d = nrm([d[0] + rr(-0.3, 0.3), d[1] + rr(-0.1, 0.3), d[2] + (fan ? rr(-0.05, 0.05) : rr(-0.3, 0.3))]); q = [q[0] + d[0] * len / 3, q[1] + d[1] * len / 3, q[2] + d[2] * len / 3]; pts.push(q); }
    if (!depth) pts.push([q[0] + d[0] * r * 1.6, q[1] + d[1] * r * 1.6, q[2] + d[2] * r * 1.6]);
    if (lo) m.tube(depth ? [pts[0], pts[3]] : [pts[0], pts[3], pts[4]], (k) => (k > 1 ? r * 0.36 : r * (1 - 0.22 * k)) * 1.25, 3, true, (k) => clamp(1 - (depth + 1 - k) / 5, 0, 1));
    else m.tube(pts, (k) => k > 3 ? r * 0.36 : r * (1 - 0.22 * k / 3), fan ? 5 : 6, true, (k) => clamp(1 - (depth + 1 - k / 3) / 5, 0, 1));
    if (depth > 0) { const n = 2 + (rnd() < 0.5); for (let i = 0; i < n; i++) br(q, nrm([d[0] + rr(-0.8, 0.8), d[1] + rr(-0.1, 0.5), d[2] + (fan ? rr(-0.08, 0.08) : rr(-0.8, 0.8))]), r * 0.78, len * 0.8, depth - 1); }
  };
  const n0 = fan ? 1 : 2 + (rnd() * 2 | 0);
  for (let i = 0; i < n0; i++) br([rr(-0.08, 0.08), 0, rr(-0.08, 0.08)], nrm([rr(-0.5, 0.5), 1, fan ? 0 : rr(-0.5, 0.5)]), fan ? 0.06 : 0.08, fan ? 0.5 : 0.45, 3);
  return m;
}
function meshTubes() {
  rseed(210);
  const m = new Mesh();
  for (let i = 0; i < 9; i++) {
    const a = rnd() * TAU, r0 = rr(0, 0.28), h = rr(0.45, 1.1), rad = rr(0.07, 0.12), lean = rr(0.05, 0.3), pts = [];
    for (let k = 0; k <= 4; k++) pts.push([cos(a) * (r0 + lean * k / 4 * h), h * k / 4, sin(a) * (r0 + lean * k / 4 * h)]);
    m.tube(pts, (k) => rad * (0.8 + 0.25 * k / 4), 12, false, (k) => 0.35 + 0.65 * k / 4);
    // rim + dark throat
    const e = pts[4], n = m.p.length / 3, c = m.v(e[0], e[1] - rad * 1.2, e[2], 0.05);
    for (let s2 = 0; s2 < 12; s2++) m.tri(n - 12 + s2, n - 12 + (s2 + 1) % 12, c);
  }
  return m;
}
// stone whale fluke: SDF of tapered capsules -> surface nets
function meshFluke() {
  const C = [];
  const chain = (pts, zs) => { for (let i = 0; i < pts.length - 1; i++) C.push([...pts[i], ...pts[i + 1], zs]); };
  chain([[0, -1.6, 3.7, 1.2], [0, 1.8, 2.35, 0.98], [0, 4.6, 1.0, 0.76], [0, 6.9, 0.1, 0.6]], 0.8);
  chain([[0, 6.6, 0.1, 0.72], [1.9, 7.9, 0, 0.98], [3.9, 8.8, -0.1, 0.9], [5.7, 9.8, -0.25, 0.64], [7.0, 11.2, -0.4, 0.38], [7.7, 12.8, -0.55, 0.2], [7.9, 14.1, -0.65, 0.1]], 0.18);
  chain([[0, 6.6, 0.1, 0.72], [-1.7, 8.3, 0.05, 0.96], [-3.3, 9.7, -0.05, 0.88], [-4.7, 11.2, -0.2, 0.64], [-5.6, 12.9, -0.4, 0.38], [-6.0, 14.6, -0.5, 0.2], [-5.9, 15.9, -0.6, 0.1]], 0.18);
  const sdf = (x, y, z) => {
    let d = 1e9;
    for (const c of C) {
      const zs = c[8], pz = z / zs, az = c[2] / zs, bz = c[6] / zs;
      const bax = c[4] - c[0], bay = c[5] - c[1], baz = bz - az, pax = x - c[0], pay = y - c[1], paz = pz - az;
      const h = clamp((pax * bax + pay * bay + paz * baz) / (bax * bax + bay * bay + baz * baz), 0, 1);
      const e = (hypot(pax - bax * h, pay - bay * h, paz - baz * h) - mix(c[3], c[7], h)) * zs;
      const k = 0.45, hh = max(k - abs(d - e), 0) / k;
      d = min(d, e) - hh * hh * k * 0.25;
    }
    return d;
  };
  const vs = 0.09, ox = -7.6, oy = -2.6, oz = -2.2, nx = 186, ny = 216, nz = 76, D = new Float32Array(nx * ny * nz);
  for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) D[x + nx * (y + ny * z)] = -sdf(ox + x * vs, oy + y * vs, oz + z * vs);
  const sn = surfaceNets(D, nx, ny, nz), smp = sampler3(D, nx, ny, nz);
  const vb = new ArrayBuffer(sn.nv * 16), f = new Float32Array(vb), s = new Int8Array(vb);
  for (let k = 0; k < sn.nv; k++) {
    const x = sn.pos[k * 3], y = sn.pos[k * 3 + 1], z = sn.pos[k * 3 + 2], e = 0.7;
    let ax = smp(x - e, y, z) - smp(x + e, y, z), ay = smp(x, y - e, z) - smp(x, y + e, z), az = smp(x, y, z - e) - smp(x, y, z + e);
    const l = hypot(ax, ay, az) || 1;
    f[k * 4] = ox + x * vs; f[k * 4 + 1] = oy + y * vs; f[k * 4 + 2] = oz + z * vs;
    s[k * 16 + 12] = round(ax / l * 127); s[k * 16 + 13] = round(ay / l * 127); s[k * 16 + 14] = round(az / l * 127); s[k * 16 + 15] = 127;
  }
  return { vb, ib: new Uint32Array(sn.idx), nv: sn.nv };
}
// sunken ship (bow at +x): keel with stem and stern posts, curved ribs, hull planking with a breach,
// raised stern castle with transom, deck remnants, two masts with yards, bowsprit
function meshShip() {
  rseed(220);
  const m = new Mesh(), Lh = 17, B = 5.6, Dp = 7.6;
  const hb = (x) => B * pow(max(1 - pow(abs(x / Lh), x < 0 ? 3.6 : 2.6), 0), 0.5);
  const dp = (x) => Dp * (1 - 0.36 * pow(abs(x / Lh), 2.5));
  const sheer = (x) => 0.5 + (x > 0 ? 3.0 : 3.8) * pow(abs(x / Lh), 2.2);
  const pt = (x, ph, off = 0) => { const b = hb(x) + off, d = dp(x) + off, s = sheer(x); return [x, s - (d + s) * pow(max(cos(ph), 0), 0.66), b * Math.sign(ph) * pow(abs(sin(ph)), 0.8)]; };
  const out = (p) => { const l = hypot(p[1] + 0.5, p[2] * 1.3) || 1; return [0, (p[1] + 0.5) / l, p[2] * 1.3 / l]; };
  const up = () => [0, 1, 0];
  const keel = [];
  for (let i = 0; i <= 44; i++) { const x = mix(-Lh - 1.0, Lh + 2.4, i / 44), e = max(abs(x) / Lh - 0.78, 0) * 4.2; keel.push([x, -dp(clamp(x, -Lh, Lh)) - 0.3 + e * e * e * 4.2, 0]); }
  m.sweep(keel, 0.55, 0.95, up);
  for (let x = -Lh + 0.7; x < Lh - 0.3; x += 0.8) {
    const a0 = rnd() < 0.1 ? rr(-0.9, -0.2) : -PI / 2, a1 = rnd() < 0.1 ? rr(0.2, 0.9) : PI / 2, pts = [];
    for (let i = 0; i <= 16; i++) pts.push(pt(x, mix(a0, a1, i / 16)));
    m.sweep(pts, 0.24, 0.3, out);
  }
  const holeX = rr(-6, 2), holeS = rnd() < 0.5 ? 1 : -1;
  const BR = [[holeX, holeS * 0.8, 3.2, 0.42], [7, -holeS * 0.95, 2.4, 0.34], [12, holeS * 0.5, 1.7, 0.28], [-11, -holeS * 0.55, 2.1, 0.3]];
  const holed = (x, ph) => { for (const h of BR) { const a = (x - h[0]) / h[2], b = (ph - h[1]) / h[3]; if (a * a + b * b < 1 + 0.45 * sin(x * 3.1 + ph * 9)) return true; } return false; };
  const NS = 14, xs = []; for (let x = -Lh + 0.35; x <= Lh - 0.3; x += 0.85) xs.push(x);
  for (let j = 0; j < NS; j++) {
    const p0 = mix(-1.5, 1.5, j / NS), p1 = mix(-1.5, 1.5, (j + 1) / NS), sg = p0 + p1 < 0 ? -1 : 1, lo = sg < 0 ? p1 : p0, hi = sg < 0 ? p0 : p1;
    let pv = null;
    for (const x of xs) {
      const cu = [m.v(...pt(x, lo, 0.27)), m.v(...pt(x, hi, 0.14)), m.v(...pt(x, lo, 0.1)), m.v(...pt(x, hi, 0.1))];
      if (pv && !holed(x - 0.42, (p0 + p1) / 2)) {
        if (sg > 0) { m.quad(pv[0], pv[1], cu[1], cu[0]); m.quad(pv[2], cu[2], cu[3], pv[3]); }
        else { m.quad(pv[0], cu[0], cu[1], pv[1]); m.quad(pv[2], pv[3], cu[3], cu[2]); }
      }
      pv = cu;
    }
  }
  for (const sgn of [-1, 1]) {
    let pts = []; for (let x = -Lh + 0.6; x <= Lh - 0.6; x += 1) pts.push(pt(x, sgn * PI / 2, 0.2)); m.sweep(pts, 0.3, 0.28, up);
    // stern castle bulwarks
    for (let j = 0; j < 3; j++) { pts = []; for (let x = -Lh + 0.4; x <= -Lh + 8.5 - j; x += 0.9) pts.push([x, sheer(x) + 0.55 + j * 0.86, sgn * (max(hb(x), 2.6) + 0.15)]); m.sweep(pts, 0.82, 0.09, () => [0, 0, sgn]); }
  }
  // transom
  for (let y = -3; y < sheer(-Lh) + 3; y += 0.86) { const w = max(1.2, 2.9 * sstep(-4.5, 1.5, y)); if (rnd() < 0.9) m.sweep([[-Lh + 0.35, y, -w], [-Lh + 0.35, y, w]], 0.82, 0.1, () => [1, 0, 0]); }
  for (let x = -Lh + 2; x < Lh - 2; x += rr(1.8, 3.2)) m.sweep([[x, sheer(x) - 0.25, -hb(x)], [x, sheer(x) - 0.2, 0], [x, sheer(x) - 0.25, hb(x)]], 0.26, 0.26, up);
  for (let z = -3.9; z <= 3.9; z += 0.62) { let x = -Lh + rr(1, 5); while (x < Lh - 4) { const x1 = min(x + rr(3, 9), Lh - 3.5); if (rnd() < 0.6) { const pts = []; for (let xx = x; xx <= x1; xx += 1) if (hb(xx) > abs(z) + 0.3) pts.push([xx, sheer(xx) - 0.05, z]); if (pts.length > 1) m.sweep(pts, 0.56, 0.07, up); } x = x1 + rr(0.5, 3); } }
  // foremast with yard, broken main mast, bowsprit
  m.sweep([[7, -Dp + 0.6, 0], [7.1, 1, 0], [7.4, 8, 0.3], [7.8, 15, 0.8]], (k) => 0.62 - k * 0.1, (k) => 0.62 - k * 0.1, () => [1, 0, 0]);
  m.sweep([[7.5, 9.5, -5.2], [7.5, 9.6, 0.3], [7.5, 9.2, 5.6]], 0.26, 0.26, up);
  m.sweep([[7.7, 13.2, -3.2], [7.7, 13.3, 3.6]], 0.2, 0.2, up);
  m.sweep([[-3, -Dp + 0.6, 0], [-3.2, 1, 0.2], [-3.9, 6, 1.0], [-5.2, 9.5, 2.6]], (k) => 0.74 - k * 0.1, (k) => 0.74 - k * 0.1, () => [1, 0, 0]);
  m.sweep([[Lh + 1.4, 2.6, 0], [Lh + 8, 5.2, 0.2]], 0.34, 0.34, up);
  return m;
}
// ruined hut (7 x 5 m): stone courses, two and a half walls still up, exposed timber frame, one
// side of the roof caved in, and a low broken wall around the plot — assembled like the wreck
function meshHouse() {
  rseed(230);
  const m = new Mesh(), up = () => [0, 1, 0];
  const block = (x, y, z, L, along) => {
    const dx = along ? 0 : L / 2, dz = along ? L / 2 : 0;
    m.sweep([[x - dx, y, z - dz], [x + dx, y, z + dz]], .40, .30, up);
  };
  // stone course wall: keeps a fraction of its length, leaves a doorway, top breaks unevenly
  const wall = (x0, z0, x1, z1, hMax, keep = 1, gap = null) => {
    const along = abs(x1 - x0) < abs(z1 - z0) ? 1 : 0;
    const n = max(1, round(hypot(x1 - x0, z1 - z0) / .66));
    for (let i = 0; i < n; i++) {
      const f = n > 1 ? i / (n - 1) : 0;
      if (f > keep) break;
      if (gap && f > gap[0] && f < gap[1]) continue;
      const hh = hMax * (.62 + .5 * fbm(i * .9 + x0 * .5, 3, z0 * .7, 2));
      for (let y = .15; y < hh; y += .31) {
        if (y > .45 && rnd() < .13) continue;
        block(mix(x0, x1, f) + (along ? rr(-.05, .05) : 0), y, mix(z0, z1, f) + (along ? 0 : rr(-.05, .05)), .62, along);
      }
    }
  };
  const beam = (a, b, w = .16) => m.sweep([a, b], w, w, up);
  // --- shell: back and right walls stand, the front one only reaches its left half, the left wall
  // is down to two stubs; a doorway is left open in the back wall
  wall(-4, -3.2, 4, -3.2, 2.5, 1, [.44, .6]);
  wall(4, -3.2, 4, 3.2, 2.3, .95);
  wall(-4, 3.2, 1.1, 3.2, 1.7, 1);
  wall(-4, -3.2, -4, -2.0, 2.2, 1);
  wall(-4, 2.6, -4, 3.2, 1.3, 1);
  // --- timber frame: corner posts, a sagging ridge beam, rafters
  for (const [x, z, h] of [[-4, -3.2, 2.9], [4, -3.2, 2.7], [-4, 3.2, 1.9], [4, 3.2, 2.4], [0, -3.2, 2.8]])
    m.sweep([[x, 0, z], [x, h, z]], .26, .26, () => [1, 0, 0]);
  beam([-4.4, 3.0, 0], [4.4, 2.85, 0], .22);
  const roofY = (z) => 2.05 + (z + 3.35) / 3.35 * .95;
  for (let x = -4.1; x <= 4.2; x += 1.15) {
    if (rnd() < .18) continue;
    beam([x, 3.0, 0], [x, 2.05, -3.35], .15);
  }
  // --- roof: the seaward half is still fully tiled, the other half has fallen into the room
  for (let z = -.04, row = 0; z > -3.42; z -= .27, row++) {
    const y = roofY(z) + .05, xo = (row & 1) ? .19 : 0;
    for (let x = -4.34 + xo; x + .39 < 4.37; x += .38)
      m.sweep([[x, y, z], [x + .39, y, z - .015]], .31, .06, up);   // one curved tile per slot
  }
  for (let x = -3.6; x < 4; x += 1.5) {
    if (rnd() < .35) continue;
    beam([x, 2.95, 0], [x * .82, 1.45 + rnd() * .5, 1.9], .14);      // broken rafters hanging in
  }
  for (let i = 0; i < 7; i++) {
    const x = rr(-3.5, 4.5), z = rr(2.4, 5.4), an = rr(-.6, .6);
    m.sweep([[x, .16, z], [x + cos(an) * rr(1.2, 2.4), .3 + rr(-.1, .15), z + sin(an) * rr(1.2, 2.4)]], .09, .34, up);
  }
  // --- fallen stones and rubble
  for (let i = 0; i < 24; i++) {
    const an = rnd() * TAU, r = rr(3.4, 5.6), x = cos(an) * r, z = sin(an) * r;
    if (abs(x) < 4.5 && abs(z) < 3.6) continue;
    block(x, rr(.06, .2), z, rr(.35, .7), rnd() < .5 ? 0 : 1);
  }
  return m;
}

// one 4 m section of ruined stone wall (local x is the length), so a fence is built by placing
// sections end to end at the yaw of the drawn line
function meshWall() {
  rseed(311);
  const m = new Mesh(), up = () => [0, 1, 0];
  for (let i = 0; i < 6; i++) {
    const x = mix(-2, 2, i / 5);
    const hh = .86 * (.55 + .5 * fbm(i * 1.3, 5, 2.1, 2));
    for (let y = .14; y < hh; y += .29) {
      if (y > .4 && rnd() < .1) continue;
      m.sweep([[x - .33, y, rr(-.04, .04)], [x + .33, y, rr(-.04, .04)]], .42, .28, up);
    }
  }
  for (let i = 0; i < 4; i++) {   // capstones knocked off the top
    const x = rr(-1.9, 1.9);
    m.sweep([[x, .1, rr(.6, 1.2)], [x + rr(.25, .45), rr(.12, .22), rr(.7, 1.4)]], .30, .20, up);
  }
  return m;
}
// shared stone-course kit for the ruined houses: courses, timber and rubble all follow the first hut
function houseKit(m) {
  const up = () => [0, 1, 0];
  const block = (x, y, z, L, along) => {
    const dx = along ? 0 : L / 2, dz = along ? L / 2 : 0;
    m.sweep([[x - dx, y, z - dz], [x + dx, y, z + dz]], .40, .30, up);
  };
  const wall = (x0, z0, x1, z1, hMax, keep = 1, gap = null) => {
    const along = abs(x1 - x0) < abs(z1 - z0) ? 1 : 0;
    const n = max(1, round(hypot(x1 - x0, z1 - z0) / .66));
    for (let i = 0; i < n; i++) {
      const f = n > 1 ? i / (n - 1) : 0;
      if (f > keep) break;
      if (gap && f > gap[0] && f < gap[1]) continue;
      const hh = hMax * (.62 + .5 * fbm(i * .9 + x0 * .5, 3, z0 * .7, 2));
      for (let y = .15; y < hh; y += .31) {
        if (y > .45 && rnd() < .13) continue;
        block(mix(x0, x1, f) + (along ? rr(-.05, .05) : 0), y, mix(z0, z1, f) + (along ? 0 : rr(-.05, .05)), .62, along);
      }
    }
  };
  const beam = (a, b, w = .16) => m.sweep([a, b], w, w, up);
  const rubble = (n, rx, rz) => {
    for (let i = 0; i < n; i++) {
      const an = rnd() * TAU, r = rr(.6, 1.35);
      block(cos(an) * rx * r, rr(.05, .16), sin(an) * rz * r, rr(.32, .7), rnd() < .5 ? 0 : 1);
    }
  };
  return { up, block, wall, beam, rubble };
}
// ruined hut B: an L of standing walls, a low sill where the rest has collapsed, all rafters down
function meshHouseB() {
  rseed(421);
  const m = new Mesh(), K = houseKit(m);
  K.wall(-3.2, -2.3, 3.2, -2.3, 2.5, 1, [.28, .4]);
  K.wall(-3.2, -2.3, -3.2, 2.3, 2.1, .92);
  K.wall(3.2, -2.3, 3.2, 2.3, .65, 1);
  K.wall(-3.2, 2.3, 2.9, 2.3, .5, 1);
  for (const [x, z, h] of [[-3.2, -2.3, 2.9], [3.2, -2.3, 2.4], [-3.2, 2.3, 1.6]]) K.beam([x, 0, z], [x, h, z], .24);
  K.beam([-3.4, 2.6, -2.3], [3.4, 2.15, -2.3], .2);
  for (let i = 0; i < 10; i++) {          // rafters lying across the floor, criss-crossing
    const x = rr(-2.9, 2.9), z = rr(-1.9, 1.9);
    K.beam([x, rr(.18, .5), z], [x + rr(-1.2, 1.2), rr(.07, .3), z + rr(-1.8, 1.8)], .12);
  }
  for (let i = 0; i < 12; i++) {          // tiles shed around the plot
    const an = rnd() * TAU, r = rr(3.5, 5.4), x = cos(an) * r, z = sin(an) * r * .85;
    m.sweep([[x, .12, z], [x + rr(.3, .45), .14, z + rr(-.1, .1)]], .3, .06, K.up);
  }
  K.rubble(22, 5.4, 4.3);
  return m;
}
// ruined hut C: three walls with a deep break, a chimney stub and one corner of the tiled roof left
function meshHouseC() {
  rseed(517);
  const m = new Mesh(), K = houseKit(m);
  K.wall(-2.7, -2.1, 2.7, -2.1, 2.9, 1, [.42, .56]);
  K.wall(2.7, -2.1, 2.7, 2.1, 2.6, 1);
  K.wall(-2.7, -2.1, -2.7, 2.1, 2.4, .38);
  K.wall(-2.7, 2.1, 1.1, 2.1, 1.35, 1);
  for (let y = .2; y < 3.5; y += .34) K.block(2.05, y, -2.1, .8, 0);   // chimney stack
  K.block(2.05, 3.5, -2.1, .5, 1);
  K.beam([-2.7, 2.75, -2.1], [2.7, 3.15, -2.1], .22);
  K.beam([2.7, 2.95, -2.1], [2.7, 2.65, 2.1], .22);
  for (let z = -2.0, row = 0; z > -1.05; z -= .28, row++)   // surviving corner of the tile roof
    for (let x = 1.2; x < 2.9; x += .4) m.sweep([[x, 2.9 - row * .05, z], [x + .4, 2.86 - row * .05, z - .02]], .31, .06, K.up);
  for (let i = 0; i < 5; i++) K.beam([rr(-2.4, 2.4), rr(1.4, 2.5), rr(-1.8, 1.8)], [rr(-2.6, 2.6), rr(.15, .5), rr(-1.9, 1.9)], .13);
  for (let i = 0; i < 7; i++) {           // roof tiles dropped into the room
    const x = rr(-2.2, 2.2), z = rr(-1.6, 1.8);
    m.sweep([[x, rr(.1, .4), z], [x + .4, rr(.1, .35), z - .02]], .31, .06, K.up);
  }
  K.rubble(20, 4.4, 3.6);
  return m;
}
// ruined shed D: low walls, a wide door gap, a flat stone roof with only its back slabs left
function meshHouseD() {
  rseed(613);
  const m = new Mesh(), K = houseKit(m);
  K.wall(-2.1, -1.7, 2.1, -1.7, 1.95, 1);
  K.wall(-2.1, -1.7, -2.1, 1.7, 1.75, 1, [.34, .5]);
  K.wall(2.1, -1.7, 2.1, 1.7, 1.55, .82);
  K.wall(-2.1, 1.7, 1.5, 1.7, 1.15, 1);
  for (let i = 0; i < 3; i++) m.sweep([[-1.85, 2.02 - i * .03, -1.5 + i * .58], [.3, 1.98 - i * .03, -1.5 + i * .58]], .55, .16, K.up);
  for (let i = 0; i < 4; i++) K.beam([-1.8 + i * 1.05, 1.9, -1.55], [-1.5 + i * 1.05, .45, .9], .12);
  for (let i = 0; i < 3; i++) {           // slabs that slid off and lean on the front wall
    const x = rr(-1.4, 1.4);
    m.sweep([[x, .25, 2.2], [x + rr(-.4, .4), 1.15, 2.0]], .5, .14, K.up);
  }
  K.rubble(16, 3.4, 3.0);
  return m;
}
// manta ray: span along x (half span = 1), nose +z; aux = span coordinate for the flap animation
function meshManta() {
  const m = new Mesh(), NU = 72, M = 22, rings = [];
  for (let j = 0; j <= NU; j++) {
    const u = j / NU * 2 - 1, au = abs(u);
    let zl = 0.52 - 0.74 * pow(au, 1.35) + 0.07 * exp(-pow((au - 0.13) / 0.05, 2)) - 0.05 * exp(-pow(au / 0.05, 2)) - 0.08 * pow(au, 5);
    const zt = -0.5 + 0.3 * pow(au, 0.8) + 0.02 - 0.08 * pow(au, 5);
    if (zl < zt + 0.004) zl = zt + 0.004;
    const th = 0.08 * pow(1 - au, 1.15) + 0.004 + 0.12 * exp(-pow(u / 0.2, 2)), ring = [];
    for (let k = 0; k < M; k++) { const a = k / M * TAU; ring.push(m.v(u, th * sin(a) * (0.62 + 0.38 * cos(a)), mix(zt, zl, 0.5 + 0.5 * cos(a)), u)); }
    rings.push(ring);
  }
  for (let j = 0; j < NU; j++) for (let k = 0; k < M; k++) { const k2 = (k + 1) % M; m.quad(rings[j][k], rings[j + 1][k], rings[j + 1][k2], rings[j][k2]); }
  const tail = []; for (let i = 0; i <= 8; i++) tail.push([0, 0, -0.42 - i * 0.19]);
  const n0 = m.p.length / 3;
  m.tube(tail, (k) => 0.016 * (1 - k / 9), 4, true);
  for (let k = n0; k < m.aux.length; k++) m.aux[k] = 0;
  for (const sx of [-1, 1]) { // cephalic fins
    const n1 = m.p.length / 3;
    m.tube([[sx * 0.12, -0.02, 0.48], [sx * 0.135, -0.05, 0.6], [sx * 0.115, -0.09, 0.69], [sx * 0.085, -0.125, 0.74]], (k) => 0.045 * (1 - k / 4.4), 6, true);
    for (let k = n1; k < m.aux.length; k++) m.aux[k] = sx * 0.1;
  }
  return m;
}
function meshFish() {
  const m = new Mesh();
  const X = [0.5, 0.3, 0.05, -0.22, -0.34], H = [0.01, 0.13, 0.17, 0.09, 0.035], Wd = [0.01, 0.05, 0.065, 0.03, 0.012], rings = [];
  for (let i = 0; i < 5; i++) { const r = []; for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; r.push(m.v(X[i], sin(a) * H[i], cos(a) * Wd[i])); } rings.push(r); }
  for (let i = 0; i < 4; i++) for (let k = 0; k < 6; k++) { const k2 = (k + 1) % 6; m.quad(rings[i][k], rings[i + 1][k], rings[i + 1][k2], rings[i][k2]); }
  const a = m.v(-0.33, 0, 0), b = m.v(-0.56, 0.2, 0), c = m.v(-0.47, 0, 0), d = m.v(-0.56, -0.2, 0);
  m.tri(a, b, c); m.tri(a, c, d);
  return m;
}
// generic fish: rings from nose (+x) to tail base (-x), plus a caudal fin and optional dorsal/anal fins
function meshFishForm(X, H, Wd, tail, dorsal, anal) {
  const m = new Mesh(), K = X.length, rings = [];
  for (let i = 0; i < K; i++) { const r = []; for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; r.push(m.v(X[i], sin(a) * H[i], cos(a) * Wd[i])); } rings.push(r); }
  for (let i = 0; i < K - 1; i++) for (let k = 0; k < 8; k++) { const k2 = (k + 1) % 8; m.quad(rings[i][k], rings[i + 1][k], rings[i + 1][k2], rings[i][k2]); }
  const tb = X[K - 1];
  const a = m.v(tb, 0, 0), b = m.v(tb - tail[0], tail[1], 0), c = m.v(tb - tail[0] * .55, 0, 0), d = m.v(tb - tail[0], -tail[1], 0);
  m.tri(a, b, c); m.tri(a, c, d);
  if (dorsal) {
    const p0 = m.v(X[dorsal[0]], H[dorsal[0]] * .92, 0), p1 = m.v(X[dorsal[1]], H[dorsal[1]] * .92, 0), p2 = m.v((X[dorsal[0]] + X[dorsal[1]]) * .5, dorsal[2], 0);
    m.tri(p0, p1, p2);
    const q0 = m.v(X[anal], -H[anal] * .9, 0), q1 = m.v(X[anal + 1], -H[anal + 1] * .9, 0), q2 = m.v((X[anal] + X[anal + 1]) * .5, -H[anal] * 1.7, 0);
    m.tri(q0, q1, q2);
  }
  return m;
}
// 0 蓝刀, 1 鲢鱼, 2 鳙鱼, 3 草鱼, 4 青鱼, 5 鳜鱼, 6 翘嘴
const FISH_FORMS = [
  [[.42, .28, .05, -.20, -.30], [.012, .09, .12, .07, .03], [.010, .035, .045, .025, .012], [.17, .13], [1, 2, .19], 3],
  [[.55, .35, .05, -.28, -.40], [.020, .20, .27, .14, .05], [.020, .070, .095, .050, .020], [.30, .22], [1, 3, .38], 3],
  [[.60, .42, .12, -.25, -.38], [.035, .24, .31, .15, .06], [.032, .095, .120, .060, .025], [.28, .24], [1, 3, .42], 3],
  [[.50, .30, .00, -.30, -.42], [.028, .125, .150, .090, .040], [.028, .080, .100, .055, .020], [.26, .19], [1, 3, .26], 3],
  [[.50, .30, .00, -.32, -.44], [.030, .135, .160, .095, .042], [.032, .090, .110, .058, .022], [.26, .19], [1, 3, .26], 3],
  [[.45, .25, .00, -.22, -.32], [.020, .175, .235, .115, .048], [.012, .048, .060, .030, .012], [.19, .20], [1, 3, .34], 3],
  [[.60, .35, .00, -.35, -.50], [.012, .080, .110, .058, .028], [.010, .032, .042, .024, .011], [.24, .17], [1, 3, .22], 3]
];
function meshFishKind(k) { const f = FISH_FORMS[k]; return meshFishForm(f[0], f[1], f[2], f[3], f[4], f[5]); }
// jellyfish: moon jelly — flat glassy bell, four amber horseshoe gonads, a fringe of short rim
// tentacles and four long frilly oral arms.
// aux (normal.w, kept inside [-1,1]) encodes the parts: 0..1 = bell profile, -0.06 = gonads,
// -0.25..-0.68 = oral arms, -0.75..-1 = rim tentacles; vsJelly and fsJelly read those bands.
function meshJelly() {
  const m = new Mesh(), SEG = 32, NR = 10, R0 = 0.70, H0 = 0.30;
  const bR = (u) => R0 * pow(sin(u * PI * .5), .55);
  const bH = (u) => H0 * cos(u * PI * .5) - .05 * u * u * u;
  const ring = (u, k, dy) => {
    const a = [];
    for (let s = 0; s < SEG; s++) {
      const an = s / SEG * TAU, sc = 1 + .035 * cos(8 * an) * u * u, r = bR(u) * k * sc;
      a.push(m.v(cos(an) * r, bH(u) + dy, sin(an) * r, u));
    }
    return a;
  };
  const out = [], inn = [];
  for (let i = 1; i <= NR; i++) out.push(ring(i / NR, 1, 0));
  const apex = m.v(0, H0, 0, 0);
  for (let s = 0; s < SEG; s++) m.tri(apex, out[0][s], out[0][(s + 1) % SEG]);
  for (let k = 0; k < out.length - 1; k++) for (let s = 0; s < SEG; s++) { const s2 = (s + 1) % SEG; m.quad(out[k][s], out[k + 1][s], out[k + 1][s2], out[k][s2]); }
  for (let i = NR; i >= 1; i--) inn.push(ring(i / NR, .95, .035 + .035 * (1 - i / NR)));
  for (let k = 0; k < inn.length - 1; k++) for (let s = 0; s < SEG; s++) { const s2 = (s + 1) % SEG; m.quad(inn[k][s], inn[k][s2], inn[k + 1][s2], inn[k + 1][s]); }
  for (let s = 0; s < SEG; s++) { const s2 = (s + 1) % SEG; m.quad(out[NR - 1][s], out[NR - 1][s2], inn[0][s2], inn[0][s]); }

  // four horseshoe gonads, just under the dome and glowing through it
  for (let g = 0; g < 4; g++) {
    const a0 = g * TAU / 4 + PI / 4, cx = cos(a0) * .20, cz = sin(a0) * .20, pts = [];
    for (let i = 0; i < 8; i++) {
      const an = a0 + (i / 7 - .5) * 4.6; // horseshoe opening faces the centre
      pts.push([cx + cos(an) * .062, .262 + .008 * sin(i * 2.1), cz + sin(an) * .062]);
    }
    m.tube(pts, .021, 5, true, () => -.06);
  }

  // four frilly oral arms hanging from the centre
  for (let g = 0; g < 4; g++) {
    const a0 = g * TAU / 4 + .35, n = 10, L = 1.15, A = [], B = [];
    for (let i = 0; i < n; i++) {
      const f = i / (n - 1), an = a0 + .45 * f;
      const rad = .09 + .17 * f + .035 * sin(f * 3.2 + a0), y = -.03 - L * f;
      const wd = (.05 + .085 * f) * (1 - .22 * sin(f * 11)), sx = -sin(an) * wd * .5, sz = cos(an) * wd * .5;
      const aux = -(0.25 + .43 * f), x = cos(an) * rad, z = sin(an) * rad;
      A.push(m.v(x + sx, y, z + sz, aux));
      B.push(m.v(x - sx, y, z - sz, aux));
    }
    for (let i = 0; i < n - 1; i++) m.quad(A[i], A[i + 1], B[i + 1], B[i]);
  }

  // fringe of short tentacles around the rim
  for (let t = 0; t < 40; t++) {
    const an = t / 40 * TAU, r0 = R0 * (1 + .035 * cos(8 * an)) * .995, len = .20 + .07 * sin(t * 2.3), pts = [];
    for (let i = 0; i < 4; i++) {
      const f = i / 3;
      pts.push([cos(an) * (r0 + .015 * f), -.055 - len * f, sin(an) * (r0 + .015 * f)]);
    }
    m.tube(pts, .0075, 3, false, (i) => -(0.75 + .25 * i / 3));
  }
  return m;
}
