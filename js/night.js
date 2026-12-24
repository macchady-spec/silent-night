// Tonight's route, families and the Naughty or Nice list. All families are fictional.
export const START_MIN = 60, SUNRISE_MIN = 390;     // 1:00 a.m. → 6:30 a.m.
export const CLOCK_RATE = 0.45;                      // game minutes per real second
export const HOUSE_ENTRY_MIN = 4, BUSTED_PENALTY_MIN = 25, SLED_TRAVEL_MIN = 35;

export function fmtClock(min) {
  const h = Math.floor(min / 60) % 24, m = Math.floor(min % 60);
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${h < 12 ? 'a.m.' : 'p.m.'}`;
}
export function fmtLeft(min) {
  const l = Math.max(0, SUNRISE_MIN - min), h = Math.floor(l / 60), m = Math.floor(l % 60);
  return h ? `${h}h ${String(m).padStart(2, '0')}m` : `${m}m`;
}

export const GIFTS = [
  { what: 'Telescope', wrap: 'Blue paper, silver ribbon', col: '#1a4ab0' },
  { what: 'Hockey stick', wrap: 'Red paper, gold ribbon', col: '#b01020' },
  { what: 'Dinosaur dig kit', wrap: 'Green paper, red bow', col: '#1a6a30' },
  { what: 'Art set', wrap: 'Yellow stripes', col: '#d0a020' },
  { what: 'Figure skates', wrap: 'White paper, red string', col: '#e0e0d8' },
  { what: 'Chemistry set', wrap: 'Orange paper, blue bow', col: '#d06018' },
  { what: 'Toy drone', wrap: 'Purple paper, silver stars', col: '#6a2a8a' },
  { what: 'Castle building set', wrap: 'Gold foil', col: '#c8a040' },
  { what: 'Stuffed seal pup', wrap: 'Pink paper, white bow', col: '#e07a9a' },
  { what: 'Fiddle', wrap: 'Brown kraft paper, plaid ribbon', col: '#8a5a30' },
];

const K = (name, age, nice, reason, wish, look) => ({ name, age, nice, reason, wish, ...look });

export const STREETS = [
  {
    town: 'Halifax', street: 'Lighthouse Lane',
    houses: [
      { family: 'MacLeod', spy: ['decorate'], mission: null, tasks: ['letters', 'gifts', 'stockings', 'cookies'],  layout: 0, mirror: false, cat: null, color: 0x41566e, dog: { name: 'Biscuit', color: 0xc98a3c }, parents: ['Mom', 'Dad'],
        kids: [K('Maya', 7, true, 'Reads to her little brother every night', 0, { pj: 0x5a7fc0, style: 'pony', hair: 0x5a3018, teddy: true }),
               K('Leo', 5, false, 'Fed his broccoli to the dog. Every. Single. Night.', 1, { pj: 0x3a8a4a, style: 'short', hair: 0x5a3018 })] },
      { family: 'Arsenault', spy: ['wreath'], mission: 'tree', tasks: ['gifts', 'cookies'],  layout: 3, mirror: true, cat: { name: 'Mitaine', color: 0xe8e2d8 }, color: 0x8a2a22, dog: null, parents: ['Mom'],
        kids: [K('Chloé', 9, true, 'Shovelled the neighbour\'s steps without being asked', 4, { pj: 0xb04a7a, style: 'long', hair: 0x2a1a10 })] },
      { family: 'Nguyen', spy: ['elfwrap'], mission: 'simon', tasks: ['letters', 'gifts', 'stockings'],  layout: 5, mirror: false, cat: null, color: 0xc9a24a, dog: { name: 'Pepper', color: 0x2a2420 }, parents: ['Mom', 'Dad'],
        kids: [K('Minh', 10, false, 'Put a snowball in the mailbox. In July. (It was a freezer snowball.)', 6, { pj: 0x2a4a7a, style: 'short', hair: 0x101010 }),
               K('Lan', 6, true, 'Gave her mittens to a kid at recess', 8, { pj: 0xe0a0c0, style: 'bob', hair: 0x101010 }),
               K('Bao', 4, true, 'Says "thank you" to the bus driver', 2, { pj: 0x5aa0a0, style: 'curly', hair: 0x101010 })] },
      { family: 'Doucet', spy: ['stringlights'], mission: 'remotes', tasks: ['stockings', 'cookies'],  layout: 1, mirror: true, cat: { name: 'Captain', color: 0xd07a30 }, color: 0x3c5e48, dog: { name: 'Moose', color: 0xe8e0d0 }, parents: ['Dad', 'Papa'],
        kids: [K('Sam', 8, false, 'Hid every TV remote in the house "for science"', 5, { pj: 0x8a6a2a, style: 'curly', hair: 0xc08040 })] },
    ],
  },
  {
    town: 'Moncton', street: 'Magnetic Hill Road',
    houses: [
      { family: 'LeBlanc', spy: ['decorate'], mission: 'lock', tasks: ['letters', 'gifts'],  layout: 2, mirror: false, cat: { name: 'Poutine', color: 0x3a3a3a }, color: 0x6a3a5a, dog: { name: 'Tuque', color: 0x8a6a4a }, parents: ['Mom', 'Dad'],
        kids: [K('Émile', 7, true, 'Learned the fiddle to play for his mémère', 9, { pj: 0x7a2a2a, style: 'short', hair: 0x8a5a2a }),
               K('Rose', 5, false, 'Drew on the walls. With Dad\'s permanent marker.', 3, { pj: 0xd08ab0, style: 'pony', hair: 0x8a5a2a })] },
      { family: 'Singh', spy: ['stringlights', 'wreath'], mission: 'lights', tasks: ['gifts', 'cookies'],  layout: 4, mirror: false, cat: null, color: 0xd8d4c8, dog: null, parents: ['Mom', 'Dad'],
        kids: [K('Arjun', 9, true, 'Tutored his friend in math every lunch', 5, { pj: 0x2a6a8a, style: 'short', hair: 0x101010 }),
               K('Priya', 11, true, 'Started a mitten drive at school', 0, { pj: 0x8a3a8a, style: 'long', hair: 0x101010 })] },
      { family: 'Cormier', spy: ['elfwrap'], mission: 'believe', tasks: ['gifts', 'stockings'],  layout: 1, mirror: false, cat: { name: 'Pickles', color: 0x9a9a9a }, color: 0x2a3a5a, dog: { name: 'Rocket', color: 0xb05a20 }, parents: ['Dad'],
        kids: [K('Jake', 12, false, 'Told his sister Santa isn\'t real', 6, { pj: 0x3a3a3a, style: 'short', hair: 0xc8a060 }),
               K('Ella', 6, true, 'Still believes. Left Rudolph a carrot.', 8, { pj: 0xe8b8d0, style: 'bun', hair: 0xc8a060, teddy: true })] },
      { family: 'Boudreau', spy: ['wreath'], mission: 'train', tasks: ['stockings', 'cookies'],  layout: 3, mirror: false, cat: { name: 'Muffin', color: 0xd07a30 }, color: 0x7a5a3a, dog: { name: 'Gravy', color: 0x6a4a2a }, parents: ['Grandma', 'Grandpa'],
        kids: [K('Noah', 6, false, 'Licked a frozen pole. Twice. On purpose.', 1, { pj: 0x2a5a2a, style: 'curly', hair: 0x3a2010 })] },
    ],
  },
];

// Flight legs (Santa). from = where the sleigh starts, target = the street's landing spot.
export const LEGS = [
  { name: 'Halifax · Lighthouse Lane', from: [0, 55, 160], yaw: 0, target: [-110, 2, -820] },
  { name: 'Moncton · Magnetic Hill Road', from: [-110, 70, -860], yaw: 0, target: [40, 2, -1620] },
];

export function newNight(mode) {
  return { mode, clock: START_MIN, street: 0, houses: {}, stats: { visited: 0, delivered: 0, rightGifts: 0, wrongGifts: 0, listRight: 0, listWrong: 0, believers: 0, busted: 0, canesEarned: 0 } };
}

// Elf Workshop upgrades: bought with candy canes on the street, kept for the whole night.
export const UPGRADES = [
  { id: 'boots', icon: '🥾', name: 'Soft Boots', cost: 40, desc: 'Footsteps and creaky boards are half as loud' },
  { id: 'pockets', icon: '🧥', name: 'Deep Pockets', cost: 60, desc: '+1 free of every spy gadget in every house' },
  { id: 'hands', icon: '🧤', name: 'Quick Hands', cost: 35, desc: 'Cookies and trap-disarming go 40% faster' },
  { id: 'spyglass', icon: '🔭', name: 'Elf Spyglass', cost: 30, desc: 'See every Santa trap and the golden candy cane from anywhere' },
  { id: 'tin', icon: '🦴', name: 'Biscuit Tin', cost: 20, desc: '4 dog treats per house instead of 2' },
];
