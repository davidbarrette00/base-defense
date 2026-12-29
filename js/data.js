// All content and balance numbers. Distances are in grid cells, times in seconds.
export const COLS = 7, TOP = 2, WALL = 10, ROWS = 8, POST = [10.8, 11.75], WAVES = 20;
export const LV = [0, 1, 2.05, 3.5]; // how much harder a level 1, 2, 3 toy hits

// kind: unit (behind the wall), work (on the sand), gear (thrown by you), wall (bought at once)
export const ITEMS = {
  rifle: { kind: 'unit', n: 'Rifleman', price: 40, w: 10, dmg: 10, every: .85, range: 6.6, d: 'Steady shots at whoever is closest to the wall.', top: 'Bullets pass through to a second enemy.' },
  gren: { kind: 'unit', n: 'Grenadier', price: 60, w: 8, dmg: 17, every: 2.5, range: 6.6, rad: .9, zone: 2.4, d: 'Lobs grenades into crowds. The ground stays dangerous for a moment.', top: 'Hot ground lasts twice as long.' },
  mg: { kind: 'unit', n: 'Machine gunner', price: 75, w: 7, dmg: 4.4, every: .15, range: 5.7, d: 'A storm of small bullets that slows what it hits. Weak against armor.', top: 'Slows enemies much more.' },
  radio: { kind: 'unit', n: 'Radio operator', price: 55, w: 5, boost: .25, d: 'Soldiers next to them shoot 25% faster.', top: 'Neighbours also see further.' },
  sniper: { kind: 'unit', n: 'Sniper', price: 80, w: 6, dmg: 62, every: 2.7, range: 14, lock: 1, d: 'Picks off the toughest enemy anywhere. Ignores armor.', top: 'Double damage to bosses.' },
  flame: { kind: 'unit', n: 'Flamethrower', price: 70, w: 6, dmg: 26, every: .1, range: 3, lock: 1, d: 'Burns everything close. Belongs in the front row.', top: 'Reaches one cell further.' },
  engineer: { kind: 'unit', n: 'Engineer', price: 55, w: 5, lock: 1, d: 'Your wire, mines and sandbags are 50% stronger, and the wall gets 8 back every wave.', top: 'Mines go off twice a wave.' },
  mortar: { kind: 'unit', n: 'Mortar', price: 90, w: 5, dmg: 44, every: 4.6, range: 14, min: 3.6, rad: 1.35, lock: 1, d: 'Big blasts far away. Can\'t hit enemies near the wall.', top: 'Fires two shells.' },
  wire: { kind: 'work', n: 'Barbed wire', price: 24, w: 9, dps: 6, slow: [0, .5, .42, .34], d: 'Halves the speed of enemies crossing it and scratches them.' },
  bags: { kind: 'work', n: 'Sandbags', price: 26, w: 7, hp: 130, d: 'Blocks a lane until it is broken. Survivors are repaired after every wave.' },
  mine: { kind: 'work', n: 'Land mine', price: 30, w: 7, dmg: 125, rad: 1.1, d: 'Blows up under the first enemy. Ready again next wave.' },
  tar: { kind: 'work', n: 'Tar pit', price: 26, w: 6, dps: 28, slow: [0, .52, .45, .38], d: 'Slows enemies. Fire sets it ablaze.' },
  flag: { kind: 'work', n: 'Kill zone', price: 42, w: 5, rad: 1.6, boost: .35, lock: 1, d: 'Enemies around the flag take 35% more damage.' },
  molotov: { kind: 'gear', n: 'Molotov', price: 42, w: 4, dps: 21, rad: 1.05, last: 4.2, cd: 13, d: 'You throw it. Sets the ground on fire.' },
  frag: { kind: 'gear', n: 'Hand grenade', price: 40, w: 5, dmg: 62, rad: 1.15, cd: 11, d: 'You throw it. A blast that knocks enemies back.' },
  strike: { kind: 'gear', n: 'Air strike', price: 75, w: 4, dmg: 135, cd: 24, lock: 1, d: 'Paper planes bomb a whole lane from top to bottom.' },
  hose: { kind: 'gear', n: 'Garden hose', price: 44, w: 4, rad: 1.7, push: 2.6, cd: 17, lock: 1, d: 'Washes a crowd back up the field and leaves them slow.' },
  decoy: { kind: 'gear', n: 'Rubber duck', price: 42, w: 4, hp: 170, rad: 2.3, last: 7, cd: 19, lock: 1, d: 'Enemies nearby can\'t resist it and attack the duck instead.' },
  wall: { kind: 'wall', n: 'Reinforced wall', price: 50, w: 6, hp: 40, d: 'The wall gets 40 stronger, for good.' },
  spikes: { kind: 'wall', n: 'Wall spikes', price: 40, w: 4, dps: 9, max: 3, d: 'Hurts enemies while they hit the wall.' },
};
export const KEYS = Object.keys(ITEMS);

// hp, spd (cells a second), hit + every (against walls), cost (wave budget), from (first wave)
export const FOES = {
  grunt: { n: 'Foot soldier', hp: 32, spd: .6, hit: 4, every: 1, cost: 1, from: 1 },
  runner: { n: 'Runner', hp: 20, spd: 1.25, hit: 3, every: .8, cost: 1, from: 2, d: 'Fast and fragile.' },
  mouse: { n: 'Wind-up mouse', hp: 9, spd: .95, hit: 1.5, every: .7, cost: .4, from: 4, pack: 5, d: 'Comes in swarms.' },
  shield: { n: 'Shield bearer', hp: 46, spd: .5, hit: 4, every: 1, cost: 2.2, from: 5, armor: 8, d: 'Bullets mostly bounce off. Use fire, blasts or a sniper.' },
  brute: { n: 'Heavy', hp: 175, spd: .38, hit: 13, every: 1.4, cost: 4, from: 6, d: 'Slow, very tough.' },
  sapper: { n: 'Demolition man', hp: 42, spd: .82, hit: 26, every: 1, cost: 2, from: 7, boom: 1, d: 'Runs at the first thing in the way and blows up.' },
  gunner: { n: 'Bazooka', hp: 40, spd: .55, hit: 5, every: 2, cost: 2.2, from: 8, stop: 5.6, d: 'Stops halfway and shoots the wall.' },
  chute: { n: 'Paratrooper', hp: 34, spd: .5, hit: 4, every: 1, cost: 2, from: 9, fly: 1, d: 'Floats over wire, mines and sandbags.' },
  medic: { n: 'Medic', hp: 55, spd: .5, hit: 2, every: 1, cost: 2.6, from: 11, d: 'Heals everyone nearby.' },
  drummer: { n: 'Drummer', hp: 65, spd: .55, hit: 3, every: 1, cost: 2.6, from: 12, d: 'Everyone nearby marches faster.' },
  robot: { n: 'Tin Robot', hp: 520, spd: .62, hit: 16, every: 1.1, boss: 1, d: 'Runs down every few seconds. Hits hurt it more while it stands still.' },
  tank: { n: 'Toy Tank', hp: 760, spd: .2, hit: 15, every: 1, boss: 1, armor: 5, act: 5, wind: 1.3, d: 'Shells the wall from afar and flattens whatever it drives over. Tap it as it aims to spoil the shot.' },
  rex: { n: 'Rex', hp: 1080, spd: .4, hit: 20, every: 1.1, boss: 1, act: 7, wind: 1.2, d: 'Its roar stuns your soldiers. Tap it as it breathes in to shut it up.' },
  king: { n: 'The Nutcracker', hp: 1700, spd: .2, hit: 30, every: 1.3, boss: 1, act: 6.5, wind: 1.4, d: 'Calls for more soldiers. Tap him as he raises his baton to stop him.' },
};
export const BOSS = { 5: 'robot', 10: 'tank', 15: 'rex', 20: 'king' };

export const PERKS = {
  hollow: { n: 'Sharpshooters', d: 'Riflemen and snipers hit 35% harder.', i: 'rifle' },
  ember: { n: 'Hot shells', d: 'Grenadiers and mortars set enemies on fire.', i: 'gren' },
  belt: { n: 'Longer belts', d: 'Machine gunners shoot 30% faster.', i: 'mg' },
  rust: { n: 'Rusty wire', d: 'Barbed wire does three times the damage.', i: 'wire' },
  chill: { n: 'Easy targets', d: 'Slowed enemies take 25% more damage.', i: 'tar' },
  quick: { n: 'Quick hands', d: 'Everything you throw is ready 30% sooner.', i: 'molotov' },
  boom: { n: 'Bigger bangs', d: 'Every blast is 25% wider and hits 15% harder.', i: 'frag' },
  burn: { n: 'Slow burn', d: 'Fire does 40% more damage and lasts longer.', i: 'flame' },
  bonds: { n: 'War bonds', d: 'After each wave, earn 15% on the cash you kept, up to $30.', i: 'crate' },
  loot: { n: 'Scavengers', d: 'Enemies drop 40% more cash.', i: 'crate' },
  front: { n: 'Front line', d: 'The front row shoots 20% faster.', i: 'mg' },
  high: { n: 'High ground', d: 'The back row hits 25% harder and sees further.', i: 'sniper' },
  crew: { n: 'Mixed squad', d: 'All soldiers hit 5% harder for every different kind you have.', i: 'radio' },
  last: { n: 'Last stand', d: 'While the wall is below half, soldiers shoot 35% faster.', i: 'wall' },
  mason: { n: 'Night shift', d: 'The wall gets 12 back after every wave.', i: 'repair' },
  rearm: { n: 'Double charge', d: 'Mines hit 60% harder over a wider area.', i: 'mine' },
  deal: { n: 'Good suppliers', d: 'The first restock in every shop is free, and prices drop 8%.', i: 'crate' },
  tap: { n: 'Pointed finger', d: 'Enemies you tap take 35% more damage instead of 15%.', i: 'flag' },
};
export const DARES = {
  fast: { n: 'they move 25% faster', cash: 26 }, tough: { n: 'they are 30% tougher', cash: 30 }, more: { n: '40% more enemies', cash: 28 }, hands: { n: 'you can\'t throw anything', cash: 22 }, heavy: { n: 'three extra Heavies join in', medal: 1 },
};
export const KITS = {
  recruit: { n: 'Rifle squad', d: 'Two riflemen and a Molotov.', i: 'rifle', units: [['rifle', 2, 0], ['rifle', 4, 0]], gear: ['molotov'] },
  trapper: { n: 'Trappers', d: 'Works on the sand cost 20% less. Starts with wire and a mine.', i: 'wire', cost: 4, units: [['rifle', 3, 0]], works: [['wire', 3, 7], ['wire', 4, 7], ['mine', 3, 5]], gear: ['frag'] },
  fire: { n: 'Firebugs', d: 'Fire does 30% more damage. Starts with tar.', i: 'molotov', cost: 6, units: [['rifle', 2, 0], ['gren', 4, 0]], works: [['tar', 3, 6]], gear: ['molotov'] },
  brass: { n: 'The officers', d: 'A machine gunner and a radio operator, but a weaker wall.', i: 'radio', cost: 8, units: [['mg', 3, 0], ['radio', 4, 0]], gear: ['frag'], wall: -25 },
};
export const LEVELS = { easy: { n: 'Easy', hp: .78, wall: 30, medal: 1, d: 'Softer enemies and a stronger wall.' }, normal: { n: 'Normal', hp: 1, wall: 0, medal: 1, d: 'The way it is meant to be.' }, hard: { n: 'Hard', hp: 1.3, wall: 0, medal: 1.5, d: 'Tougher enemies, half again as many medals.' } };
// Permanent, bought with medals.
export const META = {
  wall: { n: 'Thicker planks', d: '+12 wall strength', i: 'wall', cost: [2, 3, 4, 6, 8] },
  drill: { n: 'Drill practice', d: '+6% soldier damage', i: 'rifle', cost: [2, 3, 5, 7, 9] },
  purse: { n: 'Pocket money', d: '+$15 to start with', i: 'crate', cost: [2, 3, 5, 7] },
  arm: { n: 'Throwing arm', d: 'Throws are ready 6% sooner', i: 'frag', cost: [2, 4, 6] },
  shelf: { n: 'Bigger shelf', d: 'One more thing in every shop', i: 'crate', cost: [8] },
};
export const UNLOCK = { sniper: 3, hose: 3, flag: 3, flame: 4, decoy: 4, engineer: 5, strike: 6, mortar: 6 };
