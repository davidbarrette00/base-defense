// The rules. No drawing and no DOM, so the tests and the balance tool can play whole campaigns.
// S is the campaign; S.b is the battle being fought. Side 1 is the player (moving up, towards y 0), side -1 the enemy.
import * as D from './data.js';
export const DT = 1 / 30; const clamp = (v, a, b) => v < a ? a : v > b ? b : v, dist = (a, b, x, y) => Math.hypot(a - x, b - y);
export function rnd(S) { let t = S.rng = (S.rng + 0x6D2B79F5) | 0; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
const pick = (S, a) => a[Math.floor(rnd(S) * a.length)], has = (S, k) => S.perks.includes(k), ev = (S, e) => { S.fx.push(e); };
const weigh = (S, a, w) => { let t = a.reduce((s, x) => s + w(x), 0) * rnd(S); for (const x of a) if ((t -= w(x)) <= 0) return x; return a[a.length - 1]; };

/* ---------- the campaign ---------- */
export function newRun({ seed = Date.now() | 0, kit = 'line', level = 'normal', meta = {} } = {}) {
  const K = D.KITS[kit]; const S = { v: 3, seed, rng: seed, kit, level, up: { ...meta.up }, open: [...meta.open || []], phase: 'map', cash: 45 + (meta.up?.purse || 0) * 20, hearts: D.HEARTS, row: 0, col: 2, taken: [[0, 2]], lost: [], cards: K.cards.map(k => ({ k, lv: 1 })), gear: K.gear.map(k => ({ k, lv: 1 })), stores: {}, perks: K.perk ? [K.perk] : [], perkDue: null, shop: null, rolls: 0, medals: 0, id: 1, stats: { wins: 0, kills: 0, men: 0, trenches: 0, by: {} }, fx: [] };
  S.map = makeMap(S); stock(S); return S;
}
// Rows 1..8 of the map, up to five sectors wide. You can attack the sectors that touch yours in the next row.
function makeMap(S) { const names = [...D.PLACES], M = [[null, null, { type: 'home', n: 'Your lines' }, null, null]]; for (let r = 1; r <= D.ROWS; r++) { const row = Array(5).fill(null); if (r === 4 || r === 8) { const b = { type: 'boss', n: r === 8 ? 'The Citadel' : 'Fort Hammer' }; for (let c = 0; c < 5; c++) row[c] = c === 2 ? b : null; } else for (let c = 0; c < 5; c++) { if (r === 1 && (c === 0 || c === 4)) continue; if ((r === 3 || r === 7) && (c === 0 || c === 4)) continue; const type = r === 1 ? c === 2 ? 'front' : pick(S, ['front', 'depot']) : weigh(S, ['front', 'strong', 'depot', 'aid'], k => ({ front: 4, strong: r > 1 ? 2.6 : 0, depot: 2, aid: 1.3 })[k]); row[c] = { type, n: names.splice(Math.floor(rnd(S) * names.length), 1)[0] }; } M.push(row); } return M; }
export const reach = S => { const r = S.row + 1, o = [], here = S.map[S.row][S.col].type, wide = t => t === 'boss' || t === 'home'; if (r > D.ROWS) return o; for (let c = 0; c < 5; c++) { const q = S.map[r][c]; if (q && (wide(q.type) || wide(here) || Math.abs(c - S.col) <= 1)) o.push([r, c]); } return o; };
export const hard = (S, r, c) => r + (S.map[r][c].type === 'strong' ? 1 : S.map[r][c].type === 'depot' ? -.5 : S.map[r][c].type === 'boss' ? .2 : 0);
export const reward = (S, r, c) => 42 + r * 7 + ({ depot: 45, strong: 25, boss: 50 }[S.map[r][c].type] || 0) + (has(S, 'pay') ? 20 : 0);
const mult = (S, h) => (.9 + .06 * (h - 1) + .008 * (h - 1) ** 2) * (1 + (D.LEVELS[S.level].foe - 1) * .5);
// What waits in a sector: how many lines, who mans them and what the enemy can send.
export function scout(S, r, c) { const t = S.map[r][c], h = Math.max(1, Math.round(hard(S, r, c))), mix = ['rifle', 'assault']; if (h > 1) mix.push('mg'); if (h > 2) mix.push('sniper'); if (h > 3) mix.push('officer'); if (h > 4) mix.push('mortar', 'flame'); if (h > 5) mix.push('medic'); if (h > 6) mix.push('tank'); return { mix, lines: t.type === 'strong' || r > 5 ? 6 : 5, bunkers: t.type === 'strong' ? r > 4 ? 2 : 1 : r === 8 ? 2 : 0, ship: r === 4 || r === 8, wire: t.type === 'depot' ? 0 : Math.min(3, 1 + (h >> 2)) }; }

const canOffer = (S, k) => { const x = D.info(k); if (x.lock && !S.open.includes(k)) return false; if (D.CARDS[k]) { const o = S.cards.find(q => q.k === k); return o ? o.lv < 3 : S.cards.length < D.MAXCARDS; } if (D.SUPPORT[k]) { const o = S.gear.find(q => q.k === k); return o ? o.lv < 3 : S.gear.length < 3; } return k === 'spirit' ? S.hearts < D.HEARTS : (S.stores[k] || 0) < 3; };
export const KEYS = [...Object.keys(D.CARDS), ...Object.keys(D.SUPPORT), ...Object.keys(D.STORES)], level = (S, k) => (S.cards.find(q => q.k === k) || S.gear.find(q => q.k === k))?.lv || 0;
export function stock(S) { const n = Math.min(5, 4 + (S.up.shelf || 0)), all = KEYS.filter(k => canOffer(S, k)), o = []; while (o.length < n && o.length < all.length) o.push(weigh(S, all.filter(k => !o.includes(k)), k => D.info(k).w * (level(S, k) ? 1.25 : 1))); S.shop = o.sort((a, b) => KEYS.indexOf(a) - KEYS.indexOf(b)).map(k => ({ k, sold: false })); }
export const price = (S, k) => Math.round(D.info(k).shop * (level(S, k) ? level(S, k) === 1 ? 1.1 : 1.6 : 1) * (1 + .04 * S.row) * (1 + .3 * (S.stores[k] || 0)));
export const rollCost = S => 10 + 5 * S.rolls;
export function reroll(S) { const c = rollCost(S); if (S.cash < c) return false; S.cash -= c; S.rolls++; stock(S); return true; }
export function buy(S, i) { const o = S.shop[i], k = o?.k; if (!o || o.sold || S.phase !== 'map' || !canOffer(S, k)) return false; const p = price(S, k); if (S.cash < p) return false; S.cash -= p; o.sold = true; if (D.STORES[k]) { if (k === 'spirit') S.hearts++; else S.stores[k] = (S.stores[k] || 0) + 1; return 'new'; } const L = D.CARDS[k] ? S.cards : S.gear, q = L.find(q => q.k === k); if (q) { q.lv++; return 'up'; } L.push({ k, lv: 1 }); return 'new'; }
export const drop = (S, k) => { if (S.cards.length < 3 || !S.cards.some(c => c.k === k && c.k !== 'rifle')) return false; S.cards = S.cards.filter(c => c.k !== k); S.cash += 15; return true; };

/* ---------- setting up a battle ---------- */
// No two fronts look alike: some trenches nearly touch, others face each other across a wide stretch of mud.
export function layTrenches(S, n) { const F = D.FRONT, spare = F.home - F.last - F.near * (n - 1); for (let t = 0; ; t++) { const w = Array.from({ length: n - 1 }, () => .06 + rnd(S) ** 1.6), sum = w.reduce((a, b) => a + b, 0), g = w.map(v => F.near + v / sum * spare); if (Math.max(...g) > F.wide && t < 40) continue; let y = F.home; return [y, ...g.map(v => y -= v)]; } }
export function attack(S, r, c) {
  if (S.phase !== 'map' || S.perkDue || !reach(S).some(q => q[0] === r && q[1] === c)) return false; const I = scout(S, r, c), h = hard(S, r, c), Y = layTrenches(S, I.lines), n = Y.length, boss = S.map[r][c].type === 'boss';
  const B = S.b = { r, c, type: S.map[r][c].type, n: S.map[r][c].n, t: 0, h, m: mult(S, h), mix: I.mix, lines: Y.map((y, i) => ({ y, own: i < 2 ? 1 : i >= n - 2 ? -1 : 0, wire: 0, bags: 0, mine: 0, lock: i === 0, bend: [rnd(S), rnd(S), rnd(S), rnd(S)] })), men: [], shots: [], zones: [], sup: 70 + 30 * (S.stores.chest || 0) + 15 * (S.up.start || 0), foe: 50 + h * 10, wait: 26 + rnd(S) * 6, whistle: 0, ship: I.ship ? 40 : 0, crate: null, crateAt: 14 + rnd(S) * 12, mark: null, cards: S.cards.map(k => ({ ...k, cd: 0 })), gear: S.gear.map(g => ({ ...g, cd: g.k === 'aid' ? 0 : 6 })), dead: 0, kills: 0 };
  S.phase = 'fight'; B.lines[n - 2].wire = I.wire; if (I.lines === 6) { B.lines[n - 3].own = -1; B.lines[n - 3].wire = Math.max(0, I.wire - 1); } if (boss) B.lines[n - 1].wire = 2;
  send(S, 1, 'rifle', 1, true); const g = 2 + Math.round(h * .7); for (let i = 0; i < g; i++) one(S, -1, i % 5 === 3 && h > 1 ? 'mg' : i % 3 === 2 ? 'assault' : 'rifle', n - 2 - (I.lines === 6 && i % 2 ? 1 : 0), true); for (let i = 0; i < 2 + (h >> 2); i++) one(S, -1, 'rifle', n - 1, true); for (let i = 0; i < I.bunkers; i++) { const f = one(S, -1, 'bunker', r === 8 ? n - 1 : n - 2, true); f.x = f.tx = I.bunkers > 1 ? i ? 7 : 2 : 4.5; }
  return true;
}
const X = k => D.CARDS[k] || D.FOE[k], yOf = (B, i) => B.lines[i].y;
export const front = (B, s) => { const L = B.lines; if (s > 0) { let i = 0; while (i + 1 < L.length && L[i + 1].own === 1) i++; return i; } let i = L.length - 1; while (i > 0 && L[i - 1].own === -1) i--; return i; };
const ahead = (B, i, s) => { const n = i + s; return n >= 0 && n < B.lines.length ? n : -1; };
function slot(S, s, line, big) { const B = S.b, used = B.men.filter(m => m.s === s && m.to === line).map(m => m.tx); let best = 4.5, bd = -1; for (let i = 0; i < 9; i++) { const x = .7 + rnd(S) * 7.6, d = Math.min(9, ...used.map(u => Math.abs(u - x))) * (big ? 1 : 1); if (d > bd) { bd = d; best = x; } } return best; }
function one(S, s, k, line, there) {
  const B = S.b, x = X(k), lv = s > 0 ? S.cards.find(c => c.k === k)?.lv || 1 : 1, f = D.LV[lv] * (s > 0 ? 1 + .07 * (S.up.hp || 0) : B.m) * (s > 0 && has(S, 'tins') ? 1.15 : 1), tx = slot(S, s, line, x.big), m = { id: S.id++, s, k, lv, x: tx + (rnd(S) - .5) * 1.2, y: there ? yOf(B, line) : s > 0 ? 16.4 + rnd(S) * .5 : -.5 - rnd(S) * .5, tx, to: line, ch: 0, hp: x.hp * f, max: x.hp * f, dm: D.LV[lv] * (s > 0 ? 1 + .07 * (S.up.dmg || 0) : B.m), cd: rnd(S) * x.every, nd: 1 + rnd(S) * 3, dir: s > 0 ? Math.PI : 0, walk: rnd(S) * 6, spd: x.spd * (.93 + rnd(S) * .14), hurt: 0, slow: 0 }; if (there) { m.x = tx; m.hold = line; } m.x = clamp(m.x, .3, 8.7); B.men.push(m); return m;
}
const count = (B, s) => B.men.reduce((n, m) => n + (m.s === s && m.k !== 'bunker' ? 1 : 0), 0);
function send(S, s, k, lv, there) { const n = X(k).men + (lv > 2 && (k === 'rifle' || k === 'assault') ? 1 : 0), L = s > 0 && !there ? 0 : front(S.b, s); for (let i = 0; i < n; i++) one(S, s, k, L, there); }
export const cost = (S, k) => Math.round(D.CARDS[k].cost * (has(S, 'cheap') && (k === 'rifle' || k === 'assault') ? .8 : 1)), cardCd = (S, k) => D.CARDS[k].cd * (has(S, 'rush') ? .75 : 1);
export const income = S => { const B = S.b, held = B.lines.filter(l => l.own === 1).length - 2; return (3.1 + .45 * Math.max(-1, held)) * (1 + .12 * (S.stores.rail || 0)) * (D.KITS[S.kit].slow || 1); };
const wireMax = lv => lv > 2 ? 4 : 1 + lv, laid = (S, L, lv) => { L.wire = Math.min(wireMax(lv), L.wire + 1); };
export function play(S, i) {
  const B = S.b, c = B?.cards[i]; if (S.phase !== 'fight' || !c) return 'no'; const x = D.CARDS[c.k], p = cost(S, c.k); if (c.cd > 0) return 'wait'; if (B.sup < p) return 'poor'; const L = B.lines[front(B, 1)];
  if (x.work) { if (c.k === 'wire' ? L.wire >= wireMax(c.lv) : L.bags >= c.lv) return 'full'; if (c.k === 'wire') laid(S, L, c.lv); else L.bags = c.lv; ev(S, { k: 'lay', w: c.k, y: L.y }); } else { if (count(B, 1) + x.men > D.CAP) return 'cap'; send(S, 1, c.k, c.lv); S.stats.men += x.men; ev(S, { k: 'muster', w: c.k }); }
  B.sup -= p; c.cd = cardCd(S, c.k); return 'ok';
}

/* ---------- orders ---------- */
// Your tanks take no orders: they never stop in a trench, locked or open, and never fall back
const rolls = m => m.s > 0 && m.k === 'tank';
const stays = m => X(m.k).set || m.k === 'medic' && 0;
// Men who are holding a trench and would leave it on a charge order. Guns only move up into trenches that are already yours.
const ready = (B, i, s) => { const n = ahead(B, i, s), safe = n >= 0 && B.lines[n].own === s; return n < 0 ? [] : B.men.filter(m => m.s === s && m.to === i && !m.ch && !rolls(m) && (safe || !stays(m)) && Math.abs(m.y - yOf(B, i)) < .5); };
// Men still running up to trench i, also those who have locked trenches to pass first. An order to leave it takes them along, or they would stop there and stay behind.
const coming = (B, i) => { const n = ahead(B, i, 1), safe = n >= 0 && B.lines[n].own === 1, y = yOf(B, i); let j = i; while (j > 0 && B.lines[j - 1].lock) j--; return n < 0 ? [] : B.men.filter(m => m.s === 1 && !m.ch && !rolls(m) && (safe || !stays(m)) && (m.to === i ? Math.abs(m.y - y) >= .5 : m.to >= j && m.to < i && m.hold !== m.to)); };
export const waiting = (B, i = front(B, 1)) => ready(B, i, 1).length;
// A locked trench is one your men run past. Those already holding it stay until they get a charge order.
export function lock(S, i) { const L = S.b.lines[i]; if (S.phase !== 'fight' || !L || L.own < 0 || i >= S.b.lines.length - 1) return false; L.lock = !L.lock; ev(S, { k: 'lock', on: L.lock }); return true; }
export const charging = (B, s = 1) => B.men.filter(m => m.s === s && m.ch && !rolls(m)).length;
export function charge(S, s = 1, i = front(S.b, s)) { const B = S.b; if (S.phase !== 'fight') return 0; const n = ahead(B, i, s), go = ready(B, i, s); if (!go.length) return 0; const safe = B.lines[n].own === s, late = s > 0 ? coming(B, i) : []; go.push(...late); for (const m of go) { m.sent = n; m.ch = safe ? 0 : 1; m.hold = null; m.to = n; m.tx = safe ? slot(S, s, n, X(m.k).big) : clamp(m.x + (rnd(S) - .5) * 1.4, .4, 8.6); m.wait = late.includes(m) ? 0 : rnd(S) * .5; } ev(S, { k: safe ? 'muster' : s > 0 ? 'charge' : 'rushed', c: go.length }); return go.length; }
export function fallBack(S) { const B = S.b; if (S.phase !== 'fight') return 0; const f = front(B, 1); let c = 0; for (const m of B.men) if (m.s === 1 && m.ch && !rolls(m)) { m.ch = m.sent = 0; m.to = f; m.tx = slot(S, 1, f); c++; } if (c) ev(S, { k: 'back' }); return c; }

/* ---------- fighting ---------- */
const inTrench = (B, m) => !X(m.k).big && B.lines.findIndex(l => Math.abs(l.y - m.y) < .42);
const cover = (S, m) => { const B = S.b; if (m.k === 'bunker') return 1; const i = inTrench(B, m); if (i === false || i < 0) return 1; const L = B.lines[i]; if (L.own !== m.s) return .75; return Math.max(.12, .36 - .07 * L.bags) * (m.s > 0 && has(S, 'dug') ? .75 : 1); };
const smoky = (B, x, y) => B.zones.some(z => z.k === 'smoke' && dist(z.x, z.y, x, y) < z.r);
function hurt(S, m, d, how, by) {
  if (m.hp <= 0) return; const B = S.b, x = X(m.k); if (how === 'bullet' && x.armor) d = Math.max(d * .12, d - x.armor); if (how === 'blast' && x.big) d *= 1.35; if (how === 'fire' && x.big) d *= 1.6; if (how === 'blade' && x.big) d *= .5; if (m.led > 2) d *= .8; if (B.mark === m.id) d *= 1.2; const got = Math.min(d, m.hp); m.hp -= d; m.hurt = .12; if (by && m.s < 0) S.stats.by[by] = (S.stats.by[by] || 0) + got;
  if (m.hp <= 0) { if (m.s < 0) { S.stats.kills++; B.kills++; B.sup += x.big ? 25 : 2; } else B.dead++; if (B.mark === m.id) B.mark = null; ev(S, { k: 'die', w: m.k, s: m.s, x: m.x, y: m.y, how, dir: m.dir }); if (x.big) ev(S, { k: 'boom', x: m.x, y: m.y, r: 1.1, big: 1 }); }
}
// side: who fired it, so nobody is hurt by their own shells
function blast(S, x, y, r, d, side, by) { const B = S.b; if (side > 0 && has(S, 'bang')) { r *= 1.25; d *= 1.25; } ev(S, { k: 'boom', x, y, r }); for (const m of B.men) { if (m.s === side || m.hp <= 0) continue; const q = dist(m.x, m.y, x, y) - (X(m.k).big ? .5 : .1); if (q > r) continue; const i = inTrench(B, m), L = i !== false && i >= 0 ? B.lines[i] : null; hurt(S, m, d * (1 - .5 * clamp(q / r, 0, 1)) * (L ? L.bags > 2 ? .55 : .8 : 1), 'blast', by); } }
const rip = (S, x, y, r, side, chance) => { for (const L of S.b.lines) if (L.wire > 0 && L.own !== side && Math.abs(L.y + (L.own > 0 ? -.8 : .8) - y) < r && rnd(S) < chance) { L.wire--; ev(S, { k: 'rip', y: L.y }); } };

export function step(S, dt = DT) {
  if (S.phase !== 'fight') return; const B = S.b; B.t += dt; B.sup = Math.min(400, B.sup + income(S) * dt); for (const c of B.cards) c.cd = Math.max(0, c.cd - dt); for (const g of B.gear) if (g.cd > 0 && (g.cd -= dt) <= 0) { g.cd = 0; ev(S, { k: 'ready' }); }
  if (B.crateAt && B.t > B.crateAt) { B.crateAt = B.t + 26 + rnd(S) * 16; const y = yOf(B, front(B, 1)) - 1.2; B.crate = { x: 1 + rnd(S) * 7, y: Math.max(1, y - rnd(S)), t: 7 }; ev(S, { k: 'crate' }); } if (B.crate && (B.crate.t -= dt) <= 0) B.crate = null;
  general(S, dt); const F = { 1: front(B, 1), [-1]: front(B, -1) }, end = B.lines.length - 1, live = B.men;
  const officers = live.filter(m => m.k === 'officer'), medics = live.filter(m => m.k === 'medic');
  for (const m of live) { if (m.hp <= 0) continue; const x = X(m.k), L = B.lines; m.hurt = Math.max(0, m.hurt - dt); if (m.kick > 0) m.kick -= dt; if (m.slow > 0) m.slow -= dt; if (m.burn > 0) { m.burn -= dt; hurt(S, m, m.burnD * dt, 'fire', m.burnS); if (m.hp <= 0) continue; }
    if (m.stun > 0) { m.stun -= dt; continue; } if (m.s < 0 && !m.ch && m.to > F[-1]) { m.to = F[m.s]; m.tx = slot(S, m.s, m.to, x.big); } 
    // the trench they were ordered to fell to the enemy on the way: they attack it instead of turning back
    if (m.s > 0 && !m.ch && m.sent === m.to && m.to > F[1]) { F[1] = front(B, 1); if (m.to === F[1] + 1 && !stays(m)) m.ch = 1; }
    if (!m.ch && (m.s > 0 ? m.to > F[1] : m.to < F[-1])) { F[m.s] = front(B, m.s); if (m.s > 0 ? m.to > F[1] : m.to < F[-1]) m.to = F[m.s]; }
    m.led = 0; for (const o of officers) if (o.s === m.s && o !== m && o.hp > 0 && dist(o.x, o.y, m.x, m.y) < D.CARDS.officer.aura) m.led = Math.max(m.led, o.lv); let v = m.spd * (m.led ? 1.2 : 1) * (m.ch && m.s > 0 && has(S, 'storm') ? 1.2 : 1) * (m.slow > 0 ? .6 : 1), pow = m.dm * (m.s > 0 && has(S, 'grit') && F[1] < 2 && !m.ch ? 1.4 : 1), quick = (m.led ? 1.4 : 1);
    // barbed wire belongs to the trench behind it
    for (const l of L) if (l.wire > 0 && l.own && l.own !== m.s && Math.abs(m.y - (l.y - l.own * .8)) < .32) { if (x.big) { l.wire = 0; ev(S, { k: 'rip', y: l.y }); } else if (m.k === 'engineer') { v *= .7; if (rnd(S) < dt * .9) { l.wire = Math.max(0, l.wire - 1); ev(S, { k: 'rip', y: l.y }); } } else { v *= [1, .46, .36, .29, .24][l.wire]; hurt(S, m, 2.2 * l.wire * (l.own > 0 && has(S, 'barbs') ? 3 : 1) * dt * (l.own < 0 ? B.m : 1), 'wire', 'wire'); } } if (m.hp <= 0) continue;
    if (m.k !== 'bunker') for (const l of L) if (l.mine && l.own === 1 && m.s < 0 && Math.abs(m.y - (l.y - 1.25)) < .1) { l.mine = 0; blast(S, m.x, m.y, 1, 60, 1, 'engineer'); } if (m.hp <= 0) continue;
    const ty = L[m.to].y, dx = m.tx - m.x, dy = ty - m.y; let foe = null, fd = 9, close = null, cd = .62;
    for (const e of live) { if (e.s === m.s || e.hp <= 0) continue; const d = dist(e.x, e.y, m.x, m.y) - (X(e.k).big ? .35 : 0); if (d < cd) { close = e; cd = d; } if (d < fd) { fd = d; foe = e; } }
    const home = Math.abs(dy) < .12, trench = home && !m.ch;
    // hand to hand
    if (close && m.k !== 'bunker' && !x.big && m.k !== 'medic') { m.dir = Math.atan2(close.x - m.x, close.y - m.y); m.mel = 1; if ((m.cd -= dt * quick) <= 0) { m.cd = .75; m.kick = .2; hurt(S, close, 11 * pow * (m.s > 0 && has(S, 'drill') ? 2 : 1) * (m.k === 'assault' ? 1.35 : 1), 'blade', m.k); ev(S, { k: 'clash', x: (m.x + close.x) / 2, y: (m.y + close.y) / 2 }); } if (m.ch && Math.abs(dy) > .3) m.y += Math.sign(dy) * v * .25 * dt; continue; } m.mel = 0;
    // a charge ends when the trench is cleared
    if (m.ch && Math.abs(dy) < .3 && !x.big) { const rest = live.filter(e => e.s !== m.s && e.hp > 0 && e.k !== 'bunker' && Math.abs(e.y - ty) < .5), any = rest.sort((a, b) => Math.abs(a.x - m.x) - Math.abs(b.x - m.x))[0], bk = live.find(e => e.s !== m.s && e.hp > 0 && e.k === 'bunker' && Math.abs(e.y - ty) < .5); if (any || bk) { const t = any || bk; m.x += Math.sign(t.x - m.x) * v * dt; m.walk += v * dt * 11; m.dir = Math.atan2(t.x - m.x, 0); if (m.k !== 'flame' && m.k !== 'assault') continue; } else { take(S, m.to, m.s); if (S.phase !== 'fight') return; continue; } }
    // your men stop in every trench they reach, except the locked ones; tanks roll on
    if (m.s > 0 && !m.ch && m.hold !== m.to && Math.abs(dy) < .14) { const n = m.to + 1, l = L[m.to]; if ((l.lock || rolls(m)) && l.own > 0 && n <= end && (L[n].own > 0 || !stays(m))) { m.ch = L[n].own > 0 ? 0 : 1; m.to = n; m.tx = slot(S, 1, n, x.big); continue; } m.hold = m.to; m.sent = 0; }
    // moving
    let going = !home || Math.abs(dx) > .15; if (m.wait > 0) { m.wait -= dt; going = false; } if (x.big && m.k !== 'bunker' && m.ch && foe && fd < 1.3) going = false; if (m.k === 'bunker') going = false;
    if (going) { const d = Math.hypot(dx * .5, dy) || .01, n = Math.min(v * dt, Math.hypot(dx, dy)); if (Math.abs(dy) > .12) { m.y += dy / d * n * .98; m.x += dx * .5 / d * n; } else m.x += Math.sign(dx) * n; m.dir = Math.atan2(dx * .5, dy); m.walk += n * 11; } else if (trench) m.dir = m.s > 0 ? Math.PI : 0; m.move = going; if (x.big && m.ch && Math.abs(dy) < .15) { if (L[m.to].own === m.s || !live.some(e => e.s !== m.s && e.hp > 0 && Math.abs(e.y - ty) < .5)) { take(S, m.to, m.s); if (S.phase !== 'fight') return; } }
    if (m.k === 'engineer' && trench && m.s > 0 && m.dug !== m.to) { m.dug = m.to; const l = L[m.to]; if (l.wire < 3) l.wire++; l.bags = Math.max(l.bags, 1); if (m.lv > 2) l.mine = 1; ev(S, { k: 'lay', w: 'bags', y: l.y }); }
    if (m.k === 'medic') continue; if (x.set && m.move) continue; if (m.nd > 0) m.nd -= dt; if ((m.cd -= dt * quick * (m.move && !x.big && m.k !== 'flame' ? .5 : 1)) > 0) { grenade(S, m, x, pow, live); continue; }
    fire(S, m, x, pow, live); grenade(S, m, x, pow, live); }
  for (const d of medics) if (d.hp > 0) for (const m of live) if (m.s === d.s && m.hp > 0 && m.hp < m.max && dist(m.x, m.y, d.x, d.y) < D.CARDS.medic.aura) { m.hp = Math.min(m.max, m.hp + D.CARDS.medic.heal * (d.lv > 2 ? 2 : 1) * D.LV[d.lv] * dt); if (rnd(S) < dt * .8) ev(S, { k: 'heal', x: m.x, y: m.y }); }
  for (const s of B.shots) { s.t += dt; if (s.t < s.d) continue; s.done = 1; if (s.k === 'aid') continue; blast(S, s.tx, s.ty, s.r, s.dmg, s.s, s.by); if (s.rip) rip(S, s.tx, s.ty, s.r + .2, s.s, s.rip); } B.shots = B.shots.filter(s => !s.done);
  for (const z of B.zones) { z.t -= dt; if (z.k === 'fire') for (const m of live) if (m.hp > 0 && m.s !== z.s && m.k !== 'bunker' && dist(m.x, m.y, z.x, z.y) < z.r) { if (!(m.burn > 0)) ev(S, { k: 'lit' }); m.burn = 1.2; m.burnD = z.dps; m.burnS = 'molotov'; } } B.zones = B.zones.filter(z => z.t > 0);
  B.men = live.filter(m => m.hp > 0); // spread out a little
  const A = B.men; for (let i = 0; i < A.length; i++) for (let j = i + 1; j < A.length; j++) { const a = A[i], b = A[j]; if (a.s !== b.s || a.k === 'bunker' || b.k === 'bunker') continue; const dx = b.x - a.x, dy = b.y - a.y, r = .36; if (Math.abs(dx) > r || Math.abs(dy) > r) continue; const p = (r - Math.abs(dx)) * .5 * Math.min(1, dt * 4) * (dx < 0 ? -1 : 1); a.x = clamp(a.x - p, .3, 8.7); b.x = clamp(b.x + p, .3, 8.7); if (!a.ch) a.tx = clamp(a.tx - p, .3, 8.7); if (!b.ch) b.tx = clamp(b.tx + p, .3, 8.7); }
  // an undefended last line falls to whoever stands in it
}
function chance(S, m, e, x) { const B = S.b; let c = x.acc, k = cover(S, e); if (x.pierce) k = Math.max(k, x.pierce); c *= k; if (smoky(B, e.x, e.y) || smoky(B, m.x, m.y)) c *= .25; if (e.ch && e.s > 0 && has(S, 'storm')) c *= .85; return c; }
function fire(S, m, x, pow, live) {
  const B = S.b; if (!x.dmg) return; let t = null, best = -9; const mk = m.s > 0 && B.mark; for (const e of live) { if (e.s === m.s || e.hp <= 0) continue; const d = dist(e.x, e.y, m.x, m.y) - (X(e.k).big ? .35 : 0), R = x.range * (m.k === 'flame' && m.lv > 2 ? 1.5 : 1); if (d > R || (x.min && d < x.min) || e.y < -.2 || e.y > 16.2) continue; let v = -d; if (m.k !== 'mortar' && m.k !== 'flame') v += cover(S, e) * 2.5; if (e.ch) v += 1.5; if (m.k === 'sniper' && (e.k === 'officer' || e.k === 'mg')) v += 4; if (m.k === 'mortar') v = live.filter(q => q.s === e.s && dist(q.x, q.y, e.x, e.y) < x.rad).length + rnd(S); if (e.id === mk) v += 6; if (X(e.k).big && !x.rad && m.k !== 'flame') v -= 3; if (v > best) { best = v; t = e; } }
  if (!t) { m.cd = .15; return; } m.cd = x.every / (m.k === 'mg' && m.s > 0 && has(S, 'belts') ? 1.3 : 1) / (m.k === 'sniper' && m.lv > 2 ? 1.4 : 1) * (.9 + rnd(S) * .2); m.kick = .14; if (!m.move) m.dir = Math.atan2(t.x - m.x, t.y - m.y); const d = x.dmg * pow * (m.s > 0 && has(S, 'marks') && (m.k === 'rifle' || m.k === 'sniper') ? 1.3 : 1);
  if (m.k === 'flame') { ev(S, { k: 'flame', x: m.x, y: m.y, tx: t.x, ty: t.y }); const a = Math.atan2(t.x - m.x, t.y - m.y); for (const e of live) if (e.s !== m.s && e.hp > 0 && dist(e.x, e.y, m.x, m.y) < x.range * (m.lv > 2 ? 1.5 : 1) && Math.abs(Math.atan2(Math.sin(Math.atan2(e.x - m.x, e.y - m.y) - a), Math.cos(Math.atan2(e.x - m.x, e.y - m.y) - a))) < .5) { hurt(S, e, d, 'fire', 'flame'); e.burn = 1; e.burnD = 5 * pow; e.burnS = 'flame'; } return; }
  if (x.rad) { const n = m.k === 'mortar' && m.lv > 2 ? 2 : 1; for (let i = 0; i < n; i++) B.shots.push({ k: m.k, x: m.x, y: m.y, tx: t.x + (rnd(S) - .5) * (m.k === 'mortar' ? .9 : .5), ty: t.y + (rnd(S) - .5) * .3, t: -i * .25, d: m.k === 'mortar' ? 1.2 : .28, r: x.rad, dmg: d, s: m.s, by: m.k }); ev(S, { k: m.k === 'mortar' ? 'thump' : 'cannon', x: m.x, y: m.y }); if (m.k === 'tank' && m.lv > 2) { for (const e of live.filter(e => e.s !== m.s && dist(e.x, e.y, m.x, m.y) < 3).slice(0, 4)) hurt(S, e, 8 * pow, 'bullet', 'tank'); } return; }
  const hit = rnd(S) < chance(S, m, t, x) * (m.move ? .8 : 1); ev(S, { k: 'shot', s: m.s, u: m.k, x: m.x, y: m.y, tx: t.x + (hit ? 0 : (rnd(S) - .5) * .9), ty: t.y + (hit ? 0 : (rnd(S) - .5) * .9), hit }); if (hit) { hurt(S, t, d, 'bullet', m.k); if (m.k === 'mg' && m.lv > 2) t.slow = .5; }
}
function grenade(S, m, x, pow, live) { if (!x.nade || m.nd > 0) return; const N = x.nade; let t = null, n = 0; for (const e of live) if (e.s !== m.s && e.hp > 0 && dist(e.x, e.y, m.x, m.y) < N.range) { const c = live.filter(q => q.s === e.s && dist(q.x, q.y, e.x, e.y) < N.rad).length + (X(e.k).big ? 3 : 0); if (c > n) { n = c; t = e; } } if (!t) { m.nd = .2; return; } m.nd = N.every * (.8 + rnd(S) * .4); m.kick = .2; S.b.shots.push({ k: 'nade', x: m.x, y: m.y, tx: t.x + (rnd(S) - .5) * .4, ty: t.y, t: 0, d: .6, r: N.rad, dmg: N.dmg * pow, s: m.s, by: 'assault' }); }

function take(S, i, s) {
  const B = S.b, L = B.lines[i], was = L.own; if (was === s) { for (const m of B.men) if (m.s === s && m.to === i && m.ch) m.ch = 0; return; } L.own = s; if (was) { L.wire = 0; L.bags = 0; L.mine = 0; } if (s < 0) L.lock = false; for (const m of B.men) if (m.s === s && m.to === i) m.ch = 0;
  if (s > 0) { S.stats.trenches++; if (was < 0 || !L.got) { L.got = 1; const g = 20 + (has(S, 'loot') ? 35 : 0); B.sup += g; ev(S, { k: 'taken', y: L.y, g, last: i === B.lines.length - 1 }); } else ev(S, { k: 'taken', y: L.y, g: 0 }); B.wait = Math.max(B.wait, 9) + 3; B.foe += 18 + B.h * 3; if (i === B.lines.length - 1) finish(S, true); } else { ev(S, { k: 'lostline', y: L.y }); if (i === 0) finish(S, false); }
}
// The enemy commander: brings up men, waits until he has enough, blows the whistle, attacks.
function general(S, dt) {
  const B = S.b, lv = D.LEVELS[S.level].foe, f = front(B, -1); B.foe += (1.55 + .19 * B.h) * lv * (B.t < 170 ? 1 + B.t * .0022 : Math.max(.2, 1.37 - (B.t - 170) * .0055)) * dt; if (B.ship && B.t > B.ship) { B.ship = 0; const m = one(S, -1, 'landship', f); m.x = m.tx = 4.5; ev(S, { k: 'boss', w: 'landship' }); }
  if (!B.next) { const gun = B.men.filter(m => m.s < 0 && X(m.k).set && m.k !== 'bunker').length; B.next = weigh(S, B.mix, k => ({ rifle: 5, assault: 3.6, mg: gun > 2 ? 0 : 1.6, sniper: gun > 2 ? 0 : 1, officer: 1.2, mortar: gun > 3 ? 0 : 1, flame: 1, medic: .7, tank: .8 })[k]); } const x = D.CARDS[B.next]; if (B.foe >= x.cost && count(B, -1) + x.men <= 24) { B.foe -= x.cost; send(S, -1, B.next, 1); B.next = null; }
  if (B.whistle > 0) { if ((B.whistle -= dt) <= 0) { charge(S, -1); B.wait = 21 + rnd(S) * 12 - Math.min(8, B.h); } return; }
  const held = B.men.filter(m => m.s < 0 && !m.ch && m.to === f && !stays(m) && Math.abs(m.y - yOf(B, f)) < .5).length, against = B.men.filter(m => m.s > 0 && Math.abs(m.y - yOf(B, front(B, 1))) < .6).length; if ((B.wait -= dt) <= 0) { const empty = B.lines[f - 1] && !B.lines[f - 1].own; if (held >= (empty ? 3 : 4 + Math.min(4, B.h >> 1)) && (B.wait < -14 || empty || held > against * .8)) { B.whistle = 1.6; ev(S, { k: 'whistle' }); } }
}
function finish(S, won) {
  const B = S.b; S.phase = 'done'; const m = S.map[B.r][B.c]; S.res = { won, n: B.n, type: B.type, dead: B.dead, kills: B.kills, t: Math.round(B.t), cash: won ? reward(S, B.r, B.c) : 20, medals: 0 };
  if (won) { S.row = B.r; S.col = B.c; S.taken.push([B.r, B.c]); S.stats.wins++; S.res.medals = 1 + (B.type === 'strong' ? 1 : 0) + (B.type === 'boss' ? 2 : 0); if (B.type === 'aid' && S.hearts < D.HEARTS) { S.hearts++; S.res.heart = 1; } } else S.hearts--; S.cash += S.res.cash; S.medals += S.res.medals; ev(S, { k: won ? 'victory' : 'defeat' });
}
// Back to the map after the result has been shown
export function onward(S) { if (S.phase !== 'done') return; const w = S.res.won, B = S.b; S.b = null; S.phase = 'map'; if (S.hearts <= 0) return settle(S, 'lost'); if (w && B.r === D.ROWS) { S.medals += 8; return settle(S, 'won'); } if (w && (B.type === 'strong' || B.type === 'boss' || B.r % 2 === 0)) duePerk(S); S.rolls = 0; stock(S); }
function settle(S, end) { S.phase = 'over'; S.end = end; S.paid = Math.round(S.medals * D.LEVELS[S.level].medal); }
export const quit = S => { S.b = null; settle(S, 'lost'); };
function duePerk(S) { const L = Object.keys(D.PERKS).filter(k => !has(S, k)), own = k => { const i = D.PERKS[k].i; return level(S, i) ? 3 : D.CARDS[i] || D.SUPPORT[i] ? .5 : 1.5; }, o = []; while (o.length < 3 && L.length) { const k = weigh(S, L, own); o.push(k); L.splice(L.indexOf(k), 1); } S.perkDue = o.length ? o : null; }
export function takePerk(S, k) { if (!S.perkDue?.includes(k)) return false; S.perks.push(k); S.perkDue = null; return true; }

/* ---------- your own hands ---------- */
export const gearCd = (S, g) => D.SUPPORT[g.k].cd * [0, 1, .87, .75][g.lv] * (has(S, 'quick') ? .75 : 1);
export function call(S, i, x, y) {
  const B = S.b, g = B?.gear[i]; if (S.phase !== 'fight' || !g || g.cd > 0) return false; const q = D.SUPPORT[g.k], m = [0, 1, 1.35, 1.75][g.lv]; x = clamp(x, .3, 8.7); y = clamp(y, .3, 15.7); g.cd = gearCd(S, g); ev(S, { k: 'call', g: g.k });
  if (g.k === 'barrage') for (let j = 0; j < q.shells; j++) { const a = rnd(S) * 6.28, r = Math.sqrt(rnd(S)) * q.rad; B.shots.push({ k: 'shell', x: x + Math.cos(a) * r, y: y - 9, tx: clamp(x + Math.cos(a) * r, .1, 8.9), ty: y + Math.sin(a) * r * .8, t: -.6 - j * .26, d: .5, r: .85, dmg: q.dmg * m, s: 1, by: 'barrage', rip: .4 }); }
  if (g.k === 'smoke') { B.zones.push({ k: 'smoke', x, y, r: q.rad * (1 + .12 * (g.lv - 1)), t: q.last * (1 + .2 * (g.lv - 1)), max: q.last }); ev(S, { k: 'puff', x, y }); }
  if (g.k === 'molotov') { B.zones.push({ k: 'fire', x, y, r: q.rad * (1 + .1 * (g.lv - 1)), t: q.last, dps: q.dps * m, s: 1 }); ev(S, { k: 'whoosh', x, y }); }
  if (g.k === 'strafe') for (let j = 0; j < 9; j++) B.shots.push({ k: 'bomb', x: .5 + j, y: y - 1.4, tx: .5 + j, ty: y, t: -.5 - j * .12, d: .4, r: q.rad, dmg: q.dmg * m, s: 1, by: 'strafe', rip: .12, first: !j });
  if (g.k === 'aid') { for (const n of B.men) if (n.s > 0 && dist(n.x, n.y, x, y) < q.rad && !X(n.k).big) { n.hp = Math.min(n.max, n.hp + n.max * q.heal * m); n.burn = 0; ev(S, { k: 'heal', x: n.x, y: n.y }); } ev(S, { k: 'aid', x, y, r: q.rad }); }
  return true;
}
// Tapping: supply crates, or an enemy to concentrate fire on
export function tap(S, x, y) { const B = S.b; if (S.phase !== 'fight') return false; if (B.crate && dist(x, y, B.crate.x, B.crate.y - .25) < .95) { const c = 25 + S.row * 2; B.sup += c; ev(S, { k: 'got', x: B.crate.x, y: B.crate.y, c }); B.crate = null; return 'crate'; } let b = null, bd = .8; for (const m of B.men) if (m.s < 0) { const big = X(m.k).big, d = Math.hypot(m.x - x, m.y - (big ? .5 : .4) - y) - (big ? .5 : 0); if (d < bd) { bd = d; b = m; } } if (!b) return false; B.mark = b.id; ev(S, { k: 'mark' }); return 'mark'; }
export const save = S => JSON.stringify({ ...S, fx: [], b: null }); export function load(s) { try { const S = JSON.parse(s); if (S?.v !== 3 || S.phase !== 'map') return null; if ([...S.cards, ...S.gear, ...S.shop].some(q => !D.info(q.k)) || !S.map?.[8]) return null; S.fx = []; return S; } catch { return null; } }

// The first version of this game was about defending a sandbox. Whatever was bought there comes back as medals.
export function moveOver(old) { const UP = { wall: [2, 3, 4, 6, 8], drill: [2, 3, 5, 7, 9], purse: [2, 3, 5, 7], arm: [2, 4, 6], shelf: [8] }, OPEN = { sniper: 3, hose: 3, flag: 3, flame: 4, decoy: 4, engineer: 5, strike: 6, mortar: 6 }, KIT = { trapper: 4, fire: 6, brass: 8 }; let m = old.medals || 0; for (const k in old.up || {}) m += (UP[k] || []).slice(0, old.up[k]).reduce((a, b) => a + b, 0); for (const k of old.open || []) m += OPEN[k] || 0; for (const k of old.kits || []) m += KIT[k] || 0; return { medals: m, sound: old.sound !== false, level: D.LEVELS[old.level] ? old.level : 'normal' }; }
