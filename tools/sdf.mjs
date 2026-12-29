// A tiny ray marcher for moulded plastic toys. Units: one grid cell = 1, y is up, z points at the viewer.
export const V = { sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], norm: a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); } };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

/* ---------- shapes: each returns { f(x,y,z) -> distance, m: material } ---------- */
export const ball = (c, r, m) => ({ m, f: (x, y, z) => Math.hypot(x - c[0], y - c[1], z - c[2]) - r });
export const egg = (c, r, m) => ({ m, f: (x, y, z) => { const a = (x - c[0]) / r[0], b = (y - c[1]) / r[1], d = (z - c[2]) / r[2], k0 = Math.hypot(a, b, d), k1 = Math.hypot(a / r[0], b / r[1], d / r[2]); return k1 ? k0 * (k0 - 1) / k1 : -Math.min(...r); } });
export const rod = (a, b, r1, m, r2 = r1) => { const d = V.sub(b, a), L = V.dot(d, d) || 1e-9; return { m, f: (x, y, z) => { const px = x - a[0], py = y - a[1], pz = z - a[2], h = clamp((px * d[0] + py * d[1] + pz * d[2]) / L, 0, 1); return Math.hypot(px - d[0] * h, py - d[1] * h, pz - d[2] * h) - (r1 + (r2 - r1) * h); } }; };
// A box with rounded edges, turned by yaw (y), pitch (x) and roll (z), in degrees.
export const box = (c, s, m, { r = .02, yaw = 0, pitch = 0, roll = 0 } = {}) => { const R = rot(yaw, pitch, roll); return { m, f: (x, y, z) => { const p = R(x - c[0], y - c[1], z - c[2]), a = Math.abs(p[0]) - s[0] / 2 + r, b = Math.abs(p[1]) - s[1] / 2 + r, d = Math.abs(p[2]) - s[2] / 2 + r; return Math.hypot(Math.max(a, 0), Math.max(b, 0), Math.max(d, 0)) + Math.min(Math.max(a, b, d), 0) - r; } }; };
// A cylinder from a to b with flat, slightly rounded ends.
export const tube = (a, b, r, m, e = .015) => { const d = V.sub(b, a), L = Math.hypot(...d), u = d.map(v => v / L); return { m, f: (x, y, z) => { const px = x - a[0], py = y - a[1], pz = z - a[2], t = px * u[0] + py * u[1] + pz * u[2], q = Math.hypot(px - u[0] * t, py - u[1] * t, pz - u[2] * t) - r + e, h = Math.abs(t - L / 2) - L / 2 + e; return Math.min(Math.max(q, h), 0) + Math.hypot(Math.max(q, 0), Math.max(h, 0)) - e; } }; };
export const ring = (c, R, r, m, axis = 'y') => ({ m, f: (x, y, z) => { x -= c[0]; y -= c[1]; z -= c[2]; const [u, v, w] = axis === 'y' ? [x, z, y] : axis === 'x' ? [y, z, x] : [x, y, z]; return Math.hypot(Math.hypot(u, v) - R, w) - r; } });
export const cut = (a, b) => ({ m: a.m, f: (x, y, z) => Math.max(a.f(x, y, z), -b.f(x, y, z)) });
export const both = (a, b) => ({ m: a.m, f: (x, y, z) => Math.max(a.f(x, y, z), b.f(x, y, z)) });
function rot(yaw, pitch, roll) { const [a, b, c] = [yaw, pitch, roll].map(v => v * Math.PI / 180), [ca, sa, cb, sb, cc, sc] = [Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b), Math.cos(c), Math.sin(c)]; return (x, y, z) => { const x1 = x * ca - z * sa, z1 = x * sa + z * ca, y2 = y * cb + z1 * sb, z2 = -y * sb + z1 * cb; return [x1 * cc + y2 * sc, -x1 * sc + y2 * cc, z2]; }; }
export const place = (parts, { yaw = 0, pitch = 0, roll = 0, at = [0, 0, 0], size = 1 } = {}) => { const R = rot(yaw, pitch, roll); return parts.map(p => ({ m: p.m, f: (x, y, z) => { const q = R((x - at[0]) / size, (y - at[1]) / size, (z - at[2]) / size); return p.f(q[0], q[1], q[2]) * size; } })); };

/* ---------- rendering ---------- */
const hex = h => [1, 3, 5].map(i => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2), SUN = V.norm([-.55, .95, .5]);
export function render(parts, mats, { ppu = 150, pitch = 38, w = 1.2, up = 1.35, down = .4, ss = 3, k = .018, zoom = 1, shadow: cast = 1 } = {}) {
  const W = Math.round(w * ppu), H = Math.round((up + down) * ppu), P = pitch * Math.PI / 180, cs = Math.cos(P), sn = Math.sin(P), F = parts.map(p => p.f), M = parts.map(p => { if (!mats[p.m]) throw new Error('no material ' + p.m); return mats[p.m]; }), C = M.map(m => hex(m.c)), n = F.length;
  // Shapes that were far away a moment ago can't be near yet, so they are skipped until the ray has travelled enough.
  let hit = 0, go = 0, lx = 0, ly = 0, lz = 0; const until = new Float64Array(n).fill(-1), dist = (x, y, z) => { go += Math.hypot(x - lx, y - ly, z - lz) * 1.25; lx = x; ly = y; lz = z; let d = 9; for (let i = 0; i < n; i++) { const lb = until[i] - go; if (lb > d + k) continue; const v = F[i](x, y, z), h = k - Math.abs(d - v); until[i] = go + v; if (v < d) { hit = i; d = h > 0 ? v - h * h / (4 * k) : v; } else if (h > 0) d -= h * h / (4 * k); } return d; };
  const shade = (sx, sy) => { // sx right, sy up, both measured on the screen from the figure's foot point
    const D = [0, -sn, -cs]; let x = sx, y = sy * cs + 4 * sn, z = -sy * sn + 4 * cs, t = 0; // start well in front
    for (let i = 0; i < 90 && t < 8; i++) { const d = dist(x, y, z); if (d < .0012) { const m = hit, e = .003, nx = dist(x + e, y, z) - dist(x - e, y, z), ny = dist(x, y + e, z) - dist(x, y - e, z), nz = dist(x, y, z + e) - dist(x, y, z - e), l = Math.hypot(nx, ny, nz) || 1, N = [nx / l, ny / l, nz / l], q = M[m]; let c = C[m]; if (q.glow) return [c[0] * 1.7 + .08, c[1] * 1.7 + .06, c[2] * 1.5, 1]; if (q.tex) { const v = q.tex(x, y, z, N); c = [c[0] * v, c[1] * v, c[2] * v]; }
        let sh = 1; for (let s = .03, j = 0; j < 18 && s < 1.4; j++) { const v = dist(x + N[0] * .01 + SUN[0] * s, y + N[1] * .01 + SUN[1] * s, z + N[2] * .01 + SUN[2] * s); sh = Math.min(sh, 9 * v / s); if (sh < .01) { sh = 0; break; } s += clamp(v, .02, .15); }
        let ao = 0; for (let j = 1; j < 5; j++) { const s = .035 * j; ao += (s - Math.min(s, dist(x + N[0] * s, y + N[1] * s, z + N[2] * s), Math.max(0, y + N[1] * s))) / 2 ** j; } ao = clamp(1 - ao * 9, .25, 1);
        const dif = Math.max(0, V.dot(N, SUN)) * sh, sky = .5 + .5 * N[1], bounce = Math.max(0, .5 - .5 * N[1]), h = V.norm([SUN[0], SUN[1] + sn, SUN[2] + cs]), sp = Math.max(0, V.dot(N, h)) ** (q.g ?? 46) * (q.s ?? .55) * (.25 + .75 * sh), rim = (1 - Math.max(0, N[1] * sn + N[2] * cs)) ** 3 * .16;
        return [c[0] * (dif * 1.55 + sky * .42 * ao + bounce * .3 * ao) + sp + rim * .9 * ao, c[1] * (dif * 1.45 + sky * .44 * ao + bounce * .2 * ao) + sp * .97 + rim * ao, c[2] * (dif * 1.22 + sky * .56 * ao + bounce * .1 * ao) + sp * .88 + rim * ao, 1]; }
      if (y < -.02) break; const s = Math.max(d * .92, .0012); x += D[0] * s; y += D[1] * s; z += D[2] * s; t += s; }
    return null; };
  const body = new Uint8Array(W * H * 4), tone = v => 255 * clamp(v / (v * .22 + .86), 0, 1) ** (1 / 2.2);
  // which pixel corners come close to the toy: the rest need no colour
  const corner = new Uint8Array((W + 1) * (H + 1)); for (let j = 0; j <= H; j++) for (let i = 0; i <= W; i++) { const sx = (i / ppu - w / 2) / zoom, sy = (up - j / ppu) / zoom; let x = sx, y = sy * cs + 4 * sn, z = -sy * sn + 4 * cs, near = 9; for (let q = 0; q < 60 && y > -.03; q++) { const d = dist(x, y, z); near = Math.min(near, d); if (d < .012) break; y -= sn * d * .92; z -= cs * d * .92; } corner[j * (W + 1) + i] = near < .013 ? 1 : 0; }
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { let r = 0, g = 0, b = 0, a = 0; const quick = corner[j * (W + 1) + i] + corner[j * (W + 1) + i + 1] + corner[(j + 1) * (W + 1) + i] + corner[(j + 1) * (W + 1) + i + 1] === 0; if (!quick) for (let u = 0; u < ss; u++) for (let v = 0; v < ss; v++) { const c = shade(((i + (u + .5) / ss) / ppu - w / 2) / zoom, (up - (j + (v + .5) / ss) / ppu) / zoom); if (c) { r += c[0]; g += c[1]; b += c[2]; a++; } } const o = (j * W + i) * 4; if (a) { body[o] = tone(r / a); body[o + 1] = tone(g / a); body[o + 2] = tone(b / a); body[o + 3] = 255 * a / (ss * ss); }
  }
  if (cast === 0) return { ppu, W, H, body, SW: 0, SH: 0, shadow: new Uint8Array(0), ax: w / 2 * ppu, ay: up * ppu };
  // the shadow it throws on the ground, at half resolution with room on the right
  const sp = ppu / 2, SW = Math.round((w + .7) * sp), SH = Math.round((up + down) * sp), shadow = new Uint8Array(SW * SH * 4), HIGH = V.norm([-.5, 1.25, .3]);
  for (let j = 0; j < SH; j++) for (let i = 0; i < SW; i++) { const o = (j * SW + i) * 4, sx = ((i + .5) / sp - w / 2) / zoom, gz = -(up - (j + .5) / sp) / zoom / sn; let sh = 1; for (let s = .02, q = 0; q < 40 && s < 2.6; q++) { const v = dist(sx + HIGH[0] * s, HIGH[1] * s, gz + HIGH[2] * s); if (v < .002) { sh = 0; break; } sh = Math.min(sh, 13 * v / s); s += clamp(v, .015, .12); } const near = dist(sx, .01, gz), al = Math.max((1 - clamp(sh, 0, 1)) * .4, clamp(1 - near / .06, 0, 1) * .3); shadow[o] = 70; shadow[o + 1] = 34; shadow[o + 2] = 30; shadow[o + 3] = 255 * al; }
  return { ppu, W, H, body, SW, SH, shadow, ax: w / 2 * ppu, ay: up * ppu };
}
