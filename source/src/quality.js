// ============================================================================
// quality level
// ============================================================================
// The scene always runs at the highest detail (LV 0). THIN/SHADOW/AA/WATER/RAYN below follow from LV.
// localStorage.abyssal = "level,pixels,detail"; only pixels and detail are read back.
const mob = matchMedia('(pointer:coarse)').matches;
const keep = (k, v) => { try { localStorage[k] = v; } catch {} };
let SV = [];
try { SV = (localStorage.abyssal || '').split(','); } catch {}
const LV = 0, THIN = 1 << LV, SHADOW = 4096, AA = 4, WATER = 512, RAYN = 34;
