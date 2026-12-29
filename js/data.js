// All content and balance numbers. The battlefield is 9 wide and 16 tall, your side at the bottom. Distances are in those units, times in seconds.
export const W = 9, H = 16, ROWS = 8, HEARTS = 3, MAXCARDS = 6, CAP = 30;
export const FRONT = { home: 14.7, last: 2, near: 1.85, wide: 4.7 }; // where the first and last trench lie, and how close or far apart two trenches can be
export const LV = [0, 1, 1.35, 1.8]; // health and damage at level 1, 2, 3

// Cards you can send in during a battle. men: how many arrive. set: fires only when standing still, and waits in the trench while others charge.
export const CARDS = {
  rifle: { n: 'Riflemen', men: 4, cost: 40, cd: 5, hp: 30, dmg: 9, every: 1.5, range: 3.5, acc: .6, spd: .62, shop: 45, w: 9, d: 'Four men with rifles. Good at holding, fine at charging.', top: 'Five men instead of four.' },
  assault: { n: 'Grenadiers', men: 3, cost: 45, cd: 7, hp: 40, dmg: 12, every: 1.1, range: 1.9, acc: .7, spd: .86, nade: { every: 4.2, dmg: 26, rad: .75, range: 2.3 }, shop: 50, w: 9, d: 'Fast. Their grenades clear a trench before they jump in.', top: 'Four men instead of three.' },
  mg: { n: 'Machine gun', men: 1, cost: 55, cd: 12, hp: 95, dmg: 10, every: .17, range: 4.1, acc: .42, spd: .5, set: 1, shop: 60, w: 8, d: 'Mows down anyone crossing open ground. Stays behind as cover when you attack.', top: 'Slows everyone it shoots at.' },
  sniper: { n: 'Sniper', men: 1, cost: 45, cd: 10, hp: 36, dmg: 48, every: 2.3, range: 6.4, acc: .85, spd: .6, set: 1, pierce: .6, lock: 1, shop: 60, w: 6, d: 'Hits men in trenches from very far away, officers first.', top: 'Shoots 40% faster.' },
  mortar: { n: 'Mortar', men: 1, cost: 65, cd: 16, hp: 45, dmg: 38, every: 3.8, range: 7.6, min: 1.8, rad: 1.1, spd: .45, set: 1, lock: 1, shop: 75, w: 5, d: 'Drops shells into crowded trenches, one or two lines ahead.', top: 'Two shells at a time.' },
  flame: { n: 'Flamethrower', men: 1, cost: 60, cd: 13, hp: 95, dmg: 7, every: .2, range: 1.7, spd: .6, lock: 1, shop: 65, w: 5, d: 'Trenches are no protection against it. Needs help to get there.', top: 'Reaches much further.' },
  officer: { n: 'Officer', men: 1, cost: 40, cd: 14, hp: 70, dmg: 14, every: .9, range: 2.6, acc: .7, spd: .66, aura: 2.3, shop: 60, w: 6, d: 'Men nearby shoot 40% faster and run 20% faster.', top: 'They also take 20% less damage.' },
  medic: { n: 'Medic', men: 1, cost: 40, cd: 13, hp: 40, dmg: 0, every: 1, range: 0, spd: .7, heal: 7, aura: 1.5, shop: 50, w: 6, d: 'Patches up the men around them, in the trench and out of it.', top: 'Heals twice as fast.' },
  engineer: { n: 'Engineer', men: 1, cost: 45, cd: 15, hp: 45, dmg: 9, every: 1.6, range: 2.6, acc: .5, spd: .68, lock: 1, shop: 55, w: 5, d: 'Lays wire and sandbags at your front trench, and cuts enemy wire in a charge.', top: 'Also puts down a mine.' },
  tank: { n: 'Tank', men: 1, cost: 160, cd: 40, hp: 420, armor: 7, dmg: 30, every: 2.4, range: 3.8, rad: .7, spd: .3, big: 1, lock: 1, shop: 110, w: 3, d: 'Never stops in a trench. Crushes wire and shrugs off rifles, but grenades and fire hurt it.', top: 'Adds a machine gun.' },
  wire: { n: 'Barbed wire', work: 1, cost: 25, cd: 9, shop: 30, w: 7, d: 'Goes in front of your front trench. Slows and cuts attackers, not your own men.', top: 'Up to four rolls at each trench.' },
  bags: { n: 'Sandbags', work: 1, cost: 30, cd: 12, shop: 30, w: 6, d: 'Reinforces your front trench. Bullets hit your men there far less.', top: 'Holds against shells too.' },
};
// Support, aimed by you. Recharges during the battle.
export const SUPPORT = {
  barrage: { n: 'Artillery', cd: 26, rad: 1.5, dmg: 27, shells: 9, shop: 55, w: 7, d: 'Shells an area. Tears up wire and shakes men out of their trenches.' },
  smoke: { n: 'Smoke screen', cd: 21, rad: 1.8, last: 8, shop: 45, w: 7, d: 'Bullets fired into or out of smoke mostly miss. Perfect ahead of a charge.' },
  molotov: { n: 'Molotovs', cd: 20, rad: .95, last: 5, dps: 15, shop: 45, w: 6, d: 'Sets the ground on fire. Nobody can stay in a burning trench.' },
  strafe: { n: 'Air raid', cd: 32, dmg: 38, rad: .6, lock: 1, shop: 70, w: 5, d: 'A plane bombs a whole trench from end to end.' },
  aid: { n: 'Medical drop', cd: 25, rad: 1.8, heal: .5, lock: 1, shop: 45, w: 5, d: 'Heals your men in an area for half their health.' },
};
// Bought once, for the rest of the campaign.
export const STORES = { chest: { n: 'Extra supplies', shop: 40, w: 5, d: 'Start every battle with 30 more supplies.' }, rail: { n: 'Railway', shop: 60, w: 4, d: 'Supplies arrive 12% faster.' }, spirit: { n: 'Letters from home', shop: 70, w: 3, d: 'Gives back one lost morale.' } };
export const info = k => CARDS[k] || SUPPORT[k] || STORES[k], FOE_NAME = { bunker: 'Bunker', landship: 'Landship' };
export const FOE = { bunker: { n: 'Bunker', hp: 380, armor: 6, dmg: 6, every: .2, range: 4, acc: .42, spd: 0, set: 1, big: 1, d: 'A machine gun behind concrete. Shells, grenades and tanks crack it.' }, landship: { n: 'The Landship', hp: 520, armor: 7, dmg: 40, every: 2.6, range: 4, rad: .85, spd: .17, big: 1, d: 'A rolling fortress. Rifles barely scratch it.' } };

export const PERKS = {
  drill: { n: 'Bayonet drill', d: 'Your men do twice the damage hand to hand.', i: 'rifle' },
  storm: { n: 'Storm tactics', d: 'Charging men run 20% faster and are hit 15% less.', i: 'assault' },
  marks: { n: 'Marksmanship', d: 'Riflemen and snipers do 30% more damage.', i: 'sniper' },
  dug: { n: 'Dug in', d: 'Your trenches protect a quarter better.', i: 'bags' },
  belts: { n: 'Longer belts', d: 'Machine guns shoot 30% faster.', i: 'mg' },
  barbs: { n: 'Razor wire', d: 'Your wire does three times the damage.', i: 'wire' },
  bang: { n: 'Heavy charges', d: 'Grenades, mortars, tanks and artillery hit 25% harder and wider.', i: 'barrage' },
  tins: { n: 'Hot meals', d: 'All your men have 15% more health.', i: 'medic' },
  loot: { n: 'Captured stores', d: 'Taking a trench gives 35 more supplies.', i: 'chest' },
  quick: { n: 'Field telephone', d: 'Support recharges 25% faster.', i: 'smoke' },
  cheap: { n: 'Volunteers', d: 'Riflemen and grenadiers cost 20% less.', i: 'rifle' },
  rush: { n: 'Reserves', d: 'All cards are ready 25% sooner.', i: 'officer' },
  grit: { n: 'Last ditch', d: 'Men defending your last two trenches do 40% more damage.', i: 'flag' },
  pay: { n: 'War bonds', d: 'Earn 20 more after every victory.', i: 'chest' },
};
export const KITS = {
  line: { n: 'The infantry', d: 'Riflemen, grenadiers and barbed wire, with artillery behind them.', i: 'rifle', cards: ['rifle', 'assault', 'wire'], gear: ['barrage'] },
  storm: { n: 'Stormtroopers', d: 'Grenadiers, an officer and smoke. Thin on defense.', i: 'assault', cost: 4, cards: ['rifle', 'assault', 'officer'], gear: ['smoke'], perk: 'storm' },
  dig: { n: 'The diggers', d: 'Machine guns, wire and sandbags. Let them come first.', i: 'mg', cost: 6, cards: ['rifle', 'mg', 'wire', 'bags'], gear: ['molotov'] },
  iron: { n: 'Iron company', d: 'Riflemen and a tank. Supplies come 10% slower.', i: 'tank', cost: 9, cards: ['rifle', 'tank'], gear: ['smoke'], slow: .9 },
};
export const LEVELS = { easy: { n: 'Easy', foe: .82, medal: 1, d: 'Weaker enemies who attack less often.' }, normal: { n: 'Normal', foe: 1, medal: 1, d: 'The way it is meant to be.' }, hard: { n: 'Hard', foe: 1.2, medal: 1.5, d: 'Stronger enemies, half again as many medals.' } };
// Permanent, bought with medals.
export const META = {
  hp: { n: 'Better training', d: '+7% health for all your men', i: 'rifle', cost: [2, 3, 4, 6, 8] }, dmg: { n: 'Better rifles', d: '+7% damage for all your men', i: 'sniper', cost: [2, 3, 5, 7, 9] }, start: { n: 'Full depots', d: '+15 supplies at the start of a battle', i: 'chest', cost: [2, 3, 5, 7] }, purse: { n: 'War fund', d: '+$20 at the start of a campaign', i: 'crate', cost: [2, 4, 6] }, shelf: { n: 'Quartermaster', d: 'One more thing in every shop', i: 'chest', cost: [8] },
};
export const UNLOCK = { sniper: 3, engineer: 3, aid: 3, flame: 4, mortar: 5, strafe: 6, tank: 8 };
export const PLACES = ['Crow Wood', 'Mill Ridge', 'Hill 60', 'Black Farm', 'Dead Oak', 'Long Meadow', 'The Quarry', 'Fox Hollow', 'Stone Bridge', 'Chapel Road', 'Brick Works', 'Windmill Hill', 'Marsh Lane', 'The Sunken Road', 'Potter\'s Field', 'Iron Gate', 'Cold Brook', 'Beggar\'s Wood', 'Red House', 'The Orchard', 'Signal Hill', 'Ferry Crossing', 'Ash Copse', 'Old Station'];
export const TYPES = { front: { n: 'Front line', d: 'An ordinary stretch of trenches.' }, strong: { n: 'Stronghold', d: 'Bunkers and more men. Pays better, with a new tactic and a medal.' }, depot: { n: 'Supply depot', d: 'Lightly wired. Taking it pays $45 extra.' }, aid: { n: 'Field hospital', d: 'Taking it gives back one lost morale.' }, boss: { n: 'Fortress', d: '' } };
