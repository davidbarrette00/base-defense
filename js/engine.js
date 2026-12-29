// The rules. No drawing and no DOM, so the tests and the balance tool can play whole runs.
import * as D from './data.js';
export const DT = 1 / 30; const I = D.ITEMS, clamp = (v, a, b) => v < a ? a : v > b ? b : v, dist = (a, b, x, y) => Math.hypot(a - x, b - y);
export function rnd(S) { let t = S.rng = (S.rng + 0x6D2B79F5) | 0; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
const pick = (S, a) => a[Math.floor(rnd(S) * a.length)], has = (S, k) => S.perks.includes(k), ev = (S, e) => { S.fx.push(e); };
const weigh = (S, a, w) => { let t = a.reduce((s, x) => s + w(x), 0) * rnd(S); for (const x of a) if ((t -= w(x)) <= 0) return x; return a[a.length - 1]; };

export function newRun({ seed = Date.now() | 0, kit = 'recruit', level = 'normal', meta = {} } = {}) {
  const K = D.KITS[kit], up = k => meta.up?.[k] || 0, max = 100 + up('wall') * 12 + D.LEVELS[level].wall + (K.wall || 0);
  const S = { v: 1, seed, rng: seed, kit, level, up: { ...meta.up }, open: [...meta.open || []], wave: 1, phase: 'build', cash: 70 + up('purse') * 15, wall: max, max, tier: 0, spikes: 0, units: [], works: [], gear: [], perks: [], perkDue: null, shop: null, dare: null, dared: false, medals: 0, id: 1, stats: { kills: 0, by: {}, bosses: 0, crates: 0, tap: 0 }, fx: [] };
  for (const [k, c, r] of K.units) S.units.push(unit(S, k, c, r)); for (const [k, c, r] of K.works || []) S.works.push(work(S, k, c, r)); for (const k of K.gear) S.gear.push({ k, lv: 1, cd: 0 });
  prepare(S); return S;
}
const unit = (S, k, c, r) => ({ id: S.id++, k, lv: 1, c, r, cd: 0, stun: 0, ang: 0, paid: I[k].price }), work = (S, k, c, r) => ({ id: S.id++, k, lv: 1, c, r, hp: 1, paid: I[k].price });
export const engineers = S => S.units.reduce((s, u) => s + (u.k === 'engineer' ? [0, 1, 1.6, 2.2][u.lv] : 0), 0), workBoost = S => 1 + .5 * engineers(S), bagMax = (S, w) => I.bags.hp * D.LV[w.lv] * workBoost(S);
export const price = (S, k) => { const x = I[k], own = x.kind === 'work' ? S.works.reduce((s, w) => s + (w.k === k ? w.lv : 0), 0) * .07 : 0; return Math.round(x.price * (1 + .035 * (S.wave - 1) + own + (k === 'wall' ? S.tier * .2 : 0)) * (x.kind === 'work' && S.kit === 'trapper' ? .8 : 1) * (has(S, 'deal') ? .92 : 1)); };

/* ---------- between waves ---------- */
function prepare(S) {
  for (const w of S.works) { w.used = 0; w.lit = 0; w.cool = 0; if (w.k === 'bags') w.hp = bagMax(S, w); } for (const u of S.units) { u.stun = 0; u.cd = 0; u.ang = 0; }
  S.plan = planWave(S, S.wave); S.dared = false; S.dare = S.wave > 2 && !D.BOSS[S.wave] && rnd(S) < .6 ? pick(S, Object.keys(D.DARES)) : null; S.rolls = 0; stock(S);
}
const canOffer = (S, k) => { const x = I[k]; if (x.lock && !S.open.includes(k)) return false; if (x.kind === 'gear') { const g = S.gear.find(g => g.k === k); return g ? g.lv < 3 : S.gear.length < 3; } if (k === 'spikes') return S.spikes < x.max; return true; };
export function stock(S) {
  const n = 4 + (S.up.shelf || 0), all = D.KEYS.filter(k => canOffer(S, k)), o = []; const owned = k => S.units.some(u => u.k === k && u.lv < 3) ? 1.35 : 1;
  while (o.length < n) { const need = !o.some(k => I[k].kind === 'unit') && o.length === n - 1, pool = all.filter(k => !o.includes(k) && (!need || I[k].kind === 'unit')); o.push(weigh(S, pool, k => I[k].w * owned(k))); }
  S.shop = o.sort((a, b) => D.KEYS.indexOf(a) - D.KEYS.indexOf(b)).map(k => ({ k, sold: false }));
}
export const rollCost = S => has(S, 'deal') && !S.rolls ? 0 : 8 + 5 * (S.rolls - (has(S, 'deal') ? 1 : 0));
export function reroll(S) { const c = rollCost(S); if (S.cash < c) return false; S.cash -= c; S.rolls++; stock(S); return true; }
export const mendCost = S => Math.ceil(Math.min(25, S.max - S.wall) * .8);
export function mend(S) { const c = mendCost(S); if (c < 1 || S.cash < c) return false; S.cash -= c; S.wall = Math.min(S.max, S.wall + 25); return true; }
export const at = (S, kind, c, r) => (kind === 'unit' ? S.units : S.works).find(u => u.c === c && u.r === r);
export const inside = (kind, c, r) => c >= 0 && c < D.COLS && (kind === 'unit' ? r === 0 || r === 1 : r >= D.TOP && r < D.TOP + D.ROWS);
// What happens if this lands here: 'new', 'up' (same toy gets a level) or false.
export function fits(S, k, c, r) { const kind = I[k].kind; if (!inside(kind, c, r)) return false; const o = at(S, kind, c, r); return !o ? 'new' : o.k === k && o.lv < 3 && k !== 'flag' ? 'up' : false; }
export function buy(S, i, c, r) {
  const o = S.shop[i], k = o?.k; if (!o || o.sold || S.phase !== 'build') return false; const x = I[k], p = price(S, k); if (S.cash < p) return false; let how = 'new';
  if (x.kind === 'unit' || x.kind === 'work') { how = fits(S, k, c, r); if (!how) return false; if (how === 'up') { const u = at(S, x.kind, c, r); u.lv++; u.paid += p; if (k === 'bags') u.hp = bagMax(S, u); } else { const u = (x.kind === 'unit' ? unit : work)(S, k, c, r); u.paid = p; (x.kind === 'unit' ? S.units : S.works).push(u); if (k === 'bags') u.hp = bagMax(S, u); } }
  else if (x.kind === 'gear') { const g = S.gear.find(g => g.k === k); if (g) { if (g.lv > 2) return false; g.lv++; how = 'up'; } else if (S.gear.length < 3) S.gear.push({ k, lv: 1, cd: 0 }); else return false; }
  else if (k === 'wall') { S.tier++; S.max += x.hp; S.wall += x.hp; } else if (k === 'spikes') S.spikes++;
  S.cash -= p; o.sold = true; return how;
}
// Same kind can swap places; two of the same toy at the same level merge into the next level.
export function move(S, a, c, r) { const kind = I[a.k].kind; if (!inside(kind, c, r) || (a.c === c && a.r === r)) return false; const b = at(S, kind, c, r); if (b && b.k === a.k && b.lv === a.lv && b.lv < 3 && a.k !== 'flag') { b.lv++; b.paid += a.paid; const L = kind === 'unit' ? S.units : S.works; L.splice(L.indexOf(a), 1); if (b.k === 'bags') b.hp = bagMax(S, b); return 'up'; } if (b) { b.c = a.c; b.r = a.r; } a.c = c; a.r = r; return 'move'; }
export const refund = u => Math.floor(u.paid * .6);
export function sell(S, u) { const L = I[u.k].kind === 'unit' ? S.units : S.works, i = L.indexOf(u); if (i < 0 || (I[u.k].kind === 'unit' && S.units.length < 2)) return false; L.splice(i, 1); S.cash += refund(u); return true; }

/* ---------- waves ---------- */
export const tough = (S, w) => (1 + .17 * (w - 1) + .027 * (w - 1) ** 2) * (w > D.WAVES ? 1.12 ** (w - D.WAVES) : 1) * D.LEVELS[S.level].hp;
export function planWave(S, w) {
  const boss = D.BOSS[w] || (w > 20 && w % 5 === 0 ? pick(S, Object.values(D.BOSS)) : null); let left = (6 + 3.5 * w + .24 * w * w) * (boss ? .55 : 1); const kinds = Object.keys(D.FOES).filter(k => D.FOES[k].from <= w), fresh = kinds.filter(k => D.FOES[k].from === w && w > 1), n = Math.min(kinds.length, w < 3 ? 2 : w < 9 ? 3 : 4), use = new Set(fresh); if (w < 4 || rnd(S) < .55) use.add('grunt'); while (use.size < n) use.add(pick(S, kinds));
  const all = [0, 1, 2, 3, 4, 5, 6], lanes = []; const m = w < 2 ? 2 : w < 5 ? 3 : w < 10 ? 4 : w < 15 ? 5 : 6; let c0 = w === 1 ? [2, 4] : null; while (lanes.length < m) { const c = c0 ? c0.pop() : pick(S, all.filter(x => !lanes.includes(x))); lanes.push(c); } const heavy = lanes.slice(0, Math.max(1, m >> 1));
  const L = [], U = [...use], dur = Math.min(30, 13 + w * .9); let t = .6; const packs = []; while (left > .3) { const k = weigh(S, U, k => k === 'grunt' ? 1.4 : k === 'medic' || k === 'drummer' ? .5 : 1), F = D.FOES[k], c = rnd(S) < .65 ? pick(S, heavy) : pick(S, lanes), q = F.pack || (k === 'grunt' && rnd(S) < .4 ? 2 : 1); packs.push([k, c, q]); left -= F.cost * q; }
  const gap = dur / packs.length; for (const [k, c, q] of packs) { for (let i = 0; i < q; i++) L.push({ t: t + i * .22, k, c }); t += gap * (.6 + rnd(S) * .8); } if (boss) L.push({ t: 3, k: boss, c: 3 }); return L.sort((a, b) => a.t - b.t);
}
export const summary = plan => { const m = {}; for (const p of plan) m[p.k] = (m[p.k] || 0) + 1; return Object.entries(m).sort((a, b) => (D.FOES[b[0]].boss || 0) - (D.FOES[a[0]].boss || 0) || b[1] - a[1]); };
export const lanes = plan => { const o = Array(D.COLS).fill(0); for (const p of plan) o[p.c] += D.FOES[p.k].boss ? 12 : D.FOES[p.k].cost; return o; };
export function begin(S) {
  if (S.phase !== 'build' || S.perkDue) return false; let P = S.plan; const d = S.dared ? S.dare : null; if (d === 'more') { const e = P.filter((p, i) => i % 5 < 2 && !D.FOES[p.k].boss).map(p => ({ ...p, t: p.t + 1.3, c: clamp(p.c + (rnd(S) < .5 ? -1 : 1), 0, 6) })); P = [...P, ...e]; } if (d === 'heavy') P = [...P, ...[2, 7, 12].map(t => ({ t, k: 'brute', c: Math.floor(rnd(S) * 7) }))]; P = [...P].sort((a, b) => a.t - b.t);
  Object.assign(S, { phase: 'fight', t: 0, queue: P, total: P.length, foes: [], shots: [], zones: [], mark: null, duck: null, crate: null, crateAt: S.wave > 1 ? 5 + rnd(S) * 9 : 0, mod: d, earned: 0, startWall: S.wall }); for (const g of S.gear) g.cd = 0; return true;
}
export const crew = S => new Set(S.units.map(u => u.k)).size;
export function power(S, u) { const x = I[u.k]; let d = D.LV[u.lv] * (1 + .06 * (S.up.drill || 0)), v = 1, range = x.range || 0; if (has(S, 'hollow') && (u.k === 'rifle' || u.k === 'sniper')) d *= 1.35; if (has(S, 'crew')) d *= 1 + .05 * crew(S); if (has(S, 'belt') && u.k === 'mg') v *= 1.3; if (has(S, 'front') && !u.r) v *= 1.2; if (has(S, 'high') && u.r) { d *= 1.25; range += 1; } if (has(S, 'last') && S.wall < S.max / 2) v *= 1.35; let b = 0; for (const o of S.units) if (o.k === 'radio' && o !== u && !(o.stun > 0) && Math.abs(o.c - u.c) < 2) { b = Math.max(b, [0, .25, .42, .6][o.lv]); if (o.lv > 2) range += u.k === 'flame' ? .5 : 1; } if (u.k === 'flame' && u.lv > 2) range += 1; return { d, v: v * (1 + b), range }; }

/* ---------- the fight ---------- */
function spawn(S, k, c, y = -.4) { const F = D.FOES[k], hp = F.hp * tough(S, S.wave) * (S.mod === 'tough' ? 1.3 : 1), j = F.boss ? 0 : (rnd(S) - .5) * .56; const f = { id: S.id++, k, x: c + .5 + j, y, hp, max: hp, armor: F.armor || 0, spd: F.spd * (.94 + rnd(S) * .12) * (S.mod === 'fast' ? 1.25 : 1), stop: D.WALL - .12 - (F.boss ? .25 : rnd(S) * .3), hitT: F.every * .5, burn: 0, burnD: 0, wet: 0, slowT: 0, slowV: 1, hop: rnd(S) * 6, act: F.act || 0, wind: 0, hurt: 0 }; S.foes.push(f); if (F.boss) ev(S, { k: 'boss', f: k }); return f; }
function hurt(S, f, d, type, src) {
  if (f.hp <= 0) return; if (f.k === 'robot' && f.rest > 0) d *= 1.5; if (S.mark === f.id) d *= has(S, 'tap') ? 1.35 : 1.15; if (has(S, 'chill') && f.slowed) d *= 1.25; if (f.zone) d *= 1 + I.flag.boost; if (type === 'fire') d *= (has(S, 'burn') ? 1.4 : 1) * (S.kit === 'fire' ? 1.3 : 1); if (type === 'bullet' && f.armor) d = Math.max(d * .25, d - f.armor);
  const got = Math.min(d, f.hp); f.hp -= d; f.hurt = .12; if (src) S.stats.by[src] = (S.stats.by[src] || 0) + got;
  if (f.hp <= 0) { const F = D.FOES[f.k]; S.stats.kills++; const c = (F.boss ? 30 + S.wave * 2 : F.cost * .8) * (has(S, 'loot') ? 1.4 : 1); S.earned += c; if (F.boss) { S.stats.bosses++; S.medals += 2; } if (S.mark === f.id) S.mark = null; ev(S, { k: 'die', f: f.k, x: f.x, y: f.y, how: type, id: f.id }); if (f.k === 'sapper') blast(S, f.x, f.y, .9, 45, 'sapper'); }
}
function blast(S, x, y, r, d, src, o = {}) { if (has(S, 'boom')) { r *= 1.25; d *= 1.15; } ev(S, { k: 'boom', x, y, r, src }); for (const f of [...S.foes]) { const q = dist(f.x, f.y, x, y) - (D.FOES[f.k].boss ? .45 : .12); if (q > r) continue; hurt(S, f, d * (1 - .4 * clamp(q / r, 0, 1)), 'blast', src); if (o.burn) ignite(S, f, o.burn, src); if (o.push && !D.FOES[f.k].boss) f.y = Math.max(0, f.y - o.push * (f.k === 'brute' ? .4 : 1)); } if (o.light) light(S, x, y, r); }
function ignite(S, f, d, src) { if (f.wet > 0) return; if (!f.burn) ev(S, { k: 'lit', x: f.x, y: f.y }); f.burn = has(S, 'burn') ? 3 : 1.8; if (d >= f.burnD) { f.burnD = d; f.burnS = src; } }
function light(S, x, y, r) { for (const w of S.works) if (w.k === 'tar' && !(w.lit > 0) && !(w.cool > 0) && dist(w.c + .5, w.r + .5, x, y) < r + .45) { w.lit = has(S, 'burn') ? 7 : 5; w.cool = 9; ev(S, { k: 'whoosh', x: w.c + .5, y: w.r + .5 }); } }
const ahead = (f, t) => Math.min(f.stop, f.y + (f.blocked ? 0 : f.v || 0) * t);
function crowd(S, r, ok) { let best = null, bs = 0; for (const f of S.foes) { if (!ok(f)) continue; let s = f.y * .05; for (const g of S.foes) if (dist(f.x, f.y, g.x, g.y) < r) s += Math.min(3, g.hp / 40) + (g.id === S.mark ? 4 : 0); if (s > bs) { bs = s; best = f; } } return best; }

export function step(S, dt = DT) {
  if (S.phase !== 'fight') return; S.t += dt; while (S.queue.length && S.queue[0].t <= S.t) { const p = S.queue.shift(); spawn(S, p.k, p.c); }
  if (S.crateAt && S.t > S.crateAt) { S.crateAt = 0; S.crate = { x: .8 + rnd(S) * 5.4, y: 2.5 + rnd(S) * 5, t: 6.5 }; ev(S, { k: 'crate' }); } if (S.crate && (S.crate.t -= dt) <= 0) S.crate = null;
  for (const g of S.gear) if (g.cd > 0 && (g.cd -= dt) <= 0) { g.cd = 0; ev(S, { k: 'ready', g: g.k }); }
  const boost = workBoost(S), burnK = has(S, 'rust') ? 3 : 1, flags = S.works.filter(w => w.k === 'flag'), drums = S.foes.filter(f => f.k === 'drummer'); if (S.duck && ((S.duck.t -= dt) <= 0 || S.duck.hp <= 0)) { ev(S, { k: 'pop', x: S.duck.x, y: S.duck.y }); S.duck = null; }
  for (const w of S.works) { if (w.lit > 0) w.lit -= dt; else if (w.cool > 0) w.cool -= dt; }

  /* enemies */
  for (const f of [...S.foes]) { if (f.hp <= 0) continue; const F = D.FOES[f.k]; let v = f.spd, low = 1; f.hurt = Math.max(0, f.hurt - dt); f.zone = flags.some(w => dist(w.c + .5, w.r + .5, f.x, f.y) < I.flag.rad);
    if (f.burn > 0) { hurt(S, f, f.burnD * dt, 'fire', f.burnS); f.burn -= dt; if (f.burn <= 0) { f.burn = 0; f.burnD = 0; } if (f.hp <= 0) continue; } if (f.wet > 0) { f.wet -= dt; low = Math.min(low, .6); } if (f.slowT > 0) { f.slowT -= dt; low = Math.min(low, f.slowV); }
    const c = Math.floor(f.x), ground = !F.fly; f.blocked = false; let foeAt = null;
    if (ground) for (const w of S.works) { if (w.hp <= 0) continue; const near = w.c === c && f.y > w.r - .05 && f.y < w.r + 1; if (!near) { if (!(w.k === 'mine' && F.boss && Math.abs(w.c + .5 - f.x) < .95 && f.y > w.r && f.y < w.r + 1)) continue; }
      if (f.k === 'tank' && w.k !== 'mine' && w.k !== 'tar' && f.y > w.r + .1) { w.hp = 0; ev(S, { k: 'crush', x: w.c + .5, y: w.r + .5, w: w.k }); continue; }
      if (w.k === 'wire') { low = Math.min(low, F.boss ? .75 : I.wire.slow[w.lv]); hurt(S, f, I.wire.dps * D.LV[w.lv] * boost * burnK * dt, 'wire', 'wire'); } else if (w.k === 'tar') { low = Math.min(low, F.boss ? .8 : I.tar.slow[w.lv]); if (w.lit > 0) ignite(S, f, I.tar.dps * D.LV[w.lv], 'tar'); else if (f.burn > 0) light(S, f.x, f.y, .1); }
      else if (w.k === 'mine') { const q = S.units.some(u => u.k === 'engineer' && u.lv > 2) ? 2 : 1; if ((w.used || 0) < q && !(w.cool > 0) && f.y > w.r + .3) { w.used = (w.used || 0) + 1; w.cool = 3; blast(S, w.c + .5, w.r + .5, I.mine.rad * (has(S, 'rearm') ? 1.3 : 1), I.mine.dmg * D.LV[w.lv] * boost * (has(S, 'rearm') ? 1.6 : 1), 'mine', { light: 1 }); } }
      else if (w.k === 'bags' && f.y > w.r + .1 && f.y < w.r + .6) foeAt = w; if (f.hp <= 0) break; }
    if (f.hp <= 0) continue; const duck = ground && S.duck && !F.boss && Math.abs(S.duck.x - f.x) < I.decoy.rad && f.y < S.duck.y + .2 && f.y > S.duck.y - 4.5 ? S.duck : null; if (duck) { const dx = duck.x - f.x; if (Math.abs(dx) > .35) f.x += Math.sign(dx) * v * low * dt; if (f.y > duck.y - .45 && Math.abs(dx) < .7) foeAt = duck; }
    f.slowed = low < .99; v *= low; if (drums.some(d => d !== f && d.hp > 0 && dist(d.x, d.y, f.x, f.y) < 1.7)) v *= 1.35;
    if (f.k === 'robot') { f.gait = (f.gait || 0) + dt; f.rest = f.gait % 5 > 3 ? 1 : 0; if (f.rest) v = 0; }
    if (f.k === 'medic') { f.act -= dt; if (f.act <= 0) { f.act = 1; for (const g of S.foes) if (g !== f && g.k !== 'medic' && g.hp > 0 && g.hp < g.max && dist(g.x, g.y, f.x, f.y) < 1.7) { g.hp = Math.min(g.max, g.hp + Math.min(9 + g.max * .03, g.max * .2)); ev(S, { k: 'heal', x: g.x, y: g.y }); } } }
    if (F.wind) { if (f.wind > 0) { v = 0; if ((f.wind -= dt) <= 0) { f.wind = 0; act(S, f); } } else if (f.y > .8 && (f.act -= dt) <= 0) { f.act = F.act; f.wind = F.wind; ev(S, { k: 'wind', f: f.k }); } }
    const stop = F.stop ? Math.min(f.stop, F.stop + (f.id % 5) * .12 + Math.max(0, S.t - 42) * .12) : f.stop, wall = f.y >= stop; f.v = v; f.blocked = !!foeAt || wall; if (!f.blocked) { f.y = Math.min(stop, f.y + v * dt); f.hop += v * dt * 7; continue; }
    if (wall && S.spikes && !F.stop) hurt(S, f, I.spikes.dps * S.spikes * dt, 'wire', 'spikes'); if (f.hp <= 0 || f.rest || f.wind) continue; f.hitT -= dt; if (f.hitT > 0) continue; f.hitT = F.every; f.lunge = .18; const hit = F.hit * (1 + .035 * (S.wave - 1)) * (1 + Math.max(0, S.t - 60) / 15);
    if (F.boom) { f.hp = 0; ev(S, { k: 'boom', x: f.x, y: f.y + .3, r: .9, src: 'foe' }); ev(S, { k: 'die', f: f.k, x: f.x, y: f.y, how: 'blast', id: f.id }); S.stats.kills++; S.earned += 1; if (foeAt) foeAt.hp -= hit * 5; else wound(S, hit, f.x); } else if (foeAt) { foeAt.hp -= hit; ev(S, { k: 'thud', x: f.x, y: f.y + .3 }); } else if (F.stop) S.shots.push({ k: 'rocket', x: f.x, y: f.y, tx: f.x, ty: D.WALL, t: 0, d: .7, dmg: hit }); else wound(S, hit, f.x);
    if (foeAt && foeAt !== S.duck && foeAt.hp <= 0) ev(S, { k: 'crush', x: foeAt.c + .5, y: foeAt.r + .5, w: 'bags' }); }
  if (S.phase !== 'fight') return; S.works = S.works.filter(w => w.hp > 0);

  /* soldiers */
  for (const u of S.units) { if (u.kick > 0) u.kick -= dt; if (u.stun > 0) { u.stun -= dt; continue; } const x = I[u.k]; if (!x.dmg) continue; if (u.cd > 0 && (u.cd -= dt) > 0) continue; const p = power(S, u), ux = u.c + .5, uy = D.POST[u.r], near = f => f.hp > 0 && f.y > .05 && dist(f.x, f.y, ux, uy) <= p.range && (!x.min || uy - f.y > x.min); let f = null; const m = S.mark && S.foes.find(f => f.id === S.mark); if (m && near(m) && !x.rad) f = m; if (!f) { if (x.rad) f = crowd(S, x.rad, near); else if (u.k === 'sniper') { for (const g of S.foes) if (near(g) && (!f || g.hp > f.hp)) f = g; } else for (const g of S.foes) if (near(g) && (!f || g.y > f.y)) f = g; }
    if (!f) { u.cd = .12; continue; } u.cd += x.every / p.v; u.ang = Math.atan2(f.x - ux, uy - f.y) * 57.3; u.kick = .12; const dmg = x.dmg * p.d;
    if (u.k === 'rifle' || u.k === 'mg' || u.k === 'sniper') { ev(S, { k: 'shot', u: u.k, x: ux, y: uy, tx: f.x, ty: f.y }); hurt(S, f, dmg * (u.k === 'sniper' && u.lv > 2 && D.FOES[f.k].boss ? 2 : 1), u.k === 'sniper' ? 'pierce' : 'bullet', u.k); if (u.k === 'mg') { f.slowT = .5; f.slowV = D.FOES[f.k].boss ? .9 : u.lv > 2 ? .6 : .82; } if (u.k === 'rifle' && u.lv > 2) { const g = S.foes.filter(g => g !== f && g.hp > 0 && g.y < f.y + .3 && near(g)).sort((a, b) => dist(a.x, a.y, f.x, f.y) - dist(b.x, b.y, f.x, f.y))[0]; if (g) hurt(S, g, dmg, 'bullet', 'rifle'); } }
    else if (u.k === 'flame') { const a = Math.atan2(f.x - ux, uy - f.y); ev(S, { k: 'flame', x: ux, y: uy, a, r: p.range }); for (const g of [...S.foes]) if (near(g) && Math.abs(Math.atan2(g.x - ux, uy - g.y) - a) < .42) { hurt(S, g, dmg * x.every, 'fire', 'flame'); ignite(S, g, 7 * p.d, 'flame'); } for (const w of S.works) if (w.k === 'tar' && dist(w.c + .5, w.r + .5, ux, uy) < p.range) light(S, w.c + .5, w.r + .5, .1); }
    else { const n = u.k === 'mortar' && u.lv > 2 ? 2 : 1; for (let i = 0; i < n; i++) { const d = u.k === 'mortar' ? 1.25 + i * .25 : .75; S.shots.push({ k: u.k, x: ux, y: uy, tx: clamp(f.x + (i ? (rnd(S) - .5) * 1.6 : 0), .2, 6.8), ty: ahead(f, d), t: 0, d, dmg, r: x.rad, lv: u.lv, pw: p.d }); } } }

  /* things in the air, burning ground */
  for (const s of S.shots) { s.t += dt; if (s.t < s.d) continue; s.done = 1; if (s.k === 'rocket') { ev(S, { k: 'boom', x: s.tx, y: s.ty, r: .5, src: 'foe' }); wound(S, s.dmg, s.tx); continue; } if (s.k === 'bomb') { ev(S, { k: 'boom', x: s.tx, y: s.ty, r: .8, src: 'foe' }); wound(S, s.dmg, s.tx); continue; }
    if (s.k === 'gren') { blast(S, s.tx, s.ty, s.r, s.dmg, 'gren', { burn: has(S, 'ember') ? 8 * s.pw : 0, light: has(S, 'ember') }); S.zones.push({ k: 'hot', x: s.tx, y: s.ty, r: s.r * .85, t: I.gren.zone * (s.lv > 2 ? 2 : 1), dps: s.dmg * .5, src: 'gren' }); } else if (s.k === 'mortar') blast(S, s.tx, s.ty, s.r, s.dmg, 'mortar', { burn: has(S, 'ember') ? 10 * s.pw : 0, light: has(S, 'ember') }); else land(S, s); }
  S.shots = S.shots.filter(s => !s.done && s.t < s.d); for (const z of S.zones) { z.t -= dt; for (const f of S.foes) if (f.hp > 0 && !D.FOES[f.k].fly && dist(f.x, f.y, z.x, z.y) < z.r + (D.FOES[f.k].boss ? .4 : .1)) z.k === 'fire' ? ignite(S, f, z.dps, z.src) : hurt(S, f, z.dps * dt, 'blast', z.src); } S.zones = S.zones.filter(z => z.t > 0);
  S.foes = S.foes.filter(f => f.hp > 0); if (S.phase === 'fight' && !S.queue.length && !S.foes.length && !S.shots.some(s => s.k === 'rocket' || s.k === 'bomb')) won(S);
}
function act(S, f) {
  if (f.k === 'tank') S.shots.push({ k: 'bomb', x: f.x, y: f.y + .8, tx: clamp(f.x + (rnd(S) - .5) * 3, .5, 6.5), ty: D.WALL, t: 0, d: .8, dmg: 14 * (1 + .03 * (S.wave - 10)) });
  if (f.k === 'rex') { const L = [...S.units].sort((a, b) => dist(a.c + .5, D.POST[a.r], f.x, f.y) - dist(b.c + .5, D.POST[b.r], f.x, f.y)).slice(0, 5); for (const u of L) u.stun = 3; ev(S, { k: 'roar', x: f.x, y: f.y }); }
  if (f.k === 'king') { for (const [k, c] of [['grunt', -1.6], ['grunt', 1.6], [rnd(S) < .5 ? 'shield' : 'runner', -.8], ['runner', .8]]) spawn(S, k, clamp(f.x - .5 + c, 0, 6), Math.max(-.2, f.y - .3)); ev(S, { k: 'call', x: f.x, y: f.y }); }
}
function wound(S, d, x) { if (S.phase !== 'fight') return; S.wall -= d; ev(S, { k: 'wall', x, d }); if (S.wall <= 0) { S.wall = 0; S.phase = 'over'; S.end = 'lost'; S.medals += Math.floor((S.wave - 1) / 2); settle(S); ev(S, { k: 'lost' }); } }
const settle = S => { S.paid = Math.max(S.wave > 1 ? 1 : 0, Math.round(S.medals * D.LEVELS[S.level].medal)); };
function won(S) {
  const pay = Math.round(30 + S.wave * 3.4), loot = Math.round(S.earned), dare = S.mod ? D.DARES[S.mod].cash || 0 : 0, bonds = has(S, 'bonds') ? Math.min(30, Math.round(S.cash * .15)) : 0, fix = Math.min(S.max - S.wall, 8 * engineers(S) + (has(S, 'mason') ? 12 : 0)); S.cash += pay + loot + dare + bonds; S.wall += fix; const medal = S.mod ? D.DARES[S.mod].medal || 0 : 0; S.medals += medal;
  S.report = { wave: S.wave, pay, loot, dare, bonds, fix: Math.round(fix), medal, lost: Math.round(S.startWall - S.wall + fix) }; const w = S.wave++; Object.assign(S, { foes: [], shots: [], zones: [], duck: null, crate: null, mark: null, mod: null, queue: [] });
  if (w === D.WAVES) { S.medals += Math.floor(w / 2) + 8; S.phase = 'over'; S.end = 'won'; settle(S); ev(S, { k: 'won' }); return; } S.phase = 'build'; if (w % 3 === 0 || w % 5 === 0) duePerk(S); prepare(S); ev(S, { k: 'clear' });
}
function duePerk(S) { const L = Object.keys(D.PERKS).filter(k => !has(S, k)), useful = k => { const i = D.PERKS[k].i; return S.units.some(u => u.k === i) || S.works.some(w => w.k === i) || S.gear.some(g => g.k === i) || k === 'crew' || k === 'front' || k === 'high' ? 3 : (I[i]?.lock && !S.open.includes(i) && k !== 'high' && k !== 'tap') ? .2 : 1; }, o = []; while (o.length < 3 && L.length) { const k = weigh(S, L, useful); o.push(k); L.splice(L.indexOf(k), 1); } S.perkDue = o.length ? o : null; }
export function takePerk(S, k) { if (!S.perkDue?.includes(k)) return false; S.perks.push(k); S.perkDue = null; for (const w of S.works) if (w.k === 'bags') w.hp = bagMax(S, w); return true; }
export function quit(S) { S.phase = 'over'; S.end = 'lost'; S.medals += Math.floor((S.wave - 1) / 2); settle(S); }
export function endless(S) { if (S.end !== 'won') return false; S.phase = 'build'; S.end = null; S.banked = (S.banked || 0) + S.paid; S.medals = 0; S.paid = 0; duePerk(S); prepare(S); return true; }

/* ---------- your own hands ---------- */
export const gearCd = (S, g) => I[g.k].cd * [0, 1, .88, .76][g.lv] * (has(S, 'quick') ? .7 : 1) * (1 - .06 * (S.up.arm || 0));
export function toss(S, i, x, y) { const g = S.gear[i]; if (S.phase !== 'fight' || !g || g.cd > 0 || S.mod === 'hands') return false; x = clamp(x, .2, 6.8); y = clamp(y, .2, D.WALL - .3); g.cd = gearCd(S, g); ev(S, { k: 'toss', g: g.k }); if (g.k === 'strike') { const c = Math.floor(x) + .5; for (let j = 0; j < 6; j++) S.shots.push({ k: 'strike', x: c, y: -1, tx: c, ty: .9 + j * 1.6, t: -j * .13, d: .5, lv: g.lv, first: !j }); } else S.shots.push({ k: g.k, x, y: 12.6, tx: x, ty: y, t: 0, d: .42, lv: g.lv, mine: 1 }); return true; }
function land(S, s) { const x = I[s.k], m = [0, 1, 1.6, 2.4][s.lv];
  if (s.k === 'molotov') { S.zones.push({ k: 'fire', x: s.tx, y: s.ty, r: x.rad * (1 + .12 * (s.lv - 1)), t: x.last * (has(S, 'burn') ? 1.4 : 1), max: x.last, dps: x.dps * m, src: 'molotov' }); light(S, s.tx, s.ty, x.rad); ev(S, { k: 'whoosh', x: s.tx, y: s.ty }); }
  if (s.k === 'frag') blast(S, s.tx, s.ty, x.rad, x.dmg * m, 'frag', { push: .8 }); if (s.k === 'strike') blast(S, s.tx, s.ty, .95, x.dmg * m * .62, 'strike', { light: 1 });
  if (s.k === 'hose') { ev(S, { k: 'splash', x: s.tx, y: s.ty, r: x.rad }); for (const f of S.foes) if (dist(f.x, f.y, s.tx, s.ty) < x.rad) { const b = D.FOES[f.k].boss; f.y = Math.max(0, f.y - x.push * (b ? .25 : f.k === 'brute' ? .6 : 1) * (1 + .15 * (s.lv - 1))); f.wet = 4 + s.lv; f.burn = 0; f.burnD = 0; } }
  if (s.k === 'decoy') { S.duck = { x: s.tx, y: s.ty, hp: x.hp * m, max: x.hp * m, t: x.last + s.lv }; ev(S, { k: 'quack' }); } }
// Tapping an enemy: soldiers go for it, and a boss caught winding up is interrupted.
export function tap(S, x, y) {
  if (S.phase !== 'fight') return false; if (S.crate && dist(x, y, S.crate.x, S.crate.y - .2) < .85) { const c = 8 + S.wave; S.earned += c; S.stats.crates++; ev(S, { k: 'got', x: S.crate.x, y: S.crate.y, c }); S.crate = null; return 'crate'; }
  let b = null, bd = 9; for (const f of S.foes) { const big = D.FOES[f.k].boss, d = Math.hypot(f.x - x, (f.y - (big ? .9 : .45)) - y) - (big ? .7 : 0); if (d < .75 && d < bd) { b = f; bd = d; } } if (!b) return false; S.mark = b.id; if (b.wind > 0) { b.wind = 0; b.act = D.FOES[b.k].act; S.stats.tap++; hurt(S, b, b.max * .03, 'pierce', 'tap'); ev(S, { k: 'stop', x: b.x, y: b.y }); return 'stop'; } ev(S, { k: 'mark' }); return 'mark';
}
export const save = S => JSON.stringify({ ...S, fx: [] }); export function load(s) { try { const S = JSON.parse(s); if (S?.v !== 1 || S.phase !== 'build') return null; for (const u of [...S.units, ...S.works]) if (!I[u.k]) return null; if (!S.shop || !S.plan) return null; S.fx = []; return S; } catch { return null; } }
