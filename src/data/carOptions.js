export const MODELS = [
  {
    id: 'rahayu', name: 'Rahayu', sub: 'VW Golf MK1 Classic',
    note: 'Hatchback retro, lampu bulat klasik', style: 'hatch', price: 385e6, def: 'yellow', round: true,
    // Proporsi Golf MK1 (foto: kuning, 3-pintu, hidung pendek, kap datar, overhang belakang pendek)
    L: 3.71, W: 1.61, H: 1.41, gc: .14, wb: 2.40, wr: .285, tw: .165,
    belt: .90, nose: .58, hood: .84, tail: .86,
    cf: .60, rf: .22, rr: -1.02, cr: -1.68,
    hoodSlope: .03, roofArc: .045, greenhouseInset: .09, tailCut: .12,
    wheelArchStyle: 'round', headlightStyle: 'round-chrome', grilleStyle: 'horizontal',
    chromeBumper: true, separateBumper: true, hoodCrease: true, sideTrim: true,
    doors: [[.55, -.35]], extras: []
  },
  {
    id: 'caravelle', name: 'Caravelle Camper', sub: 'Adventure Van',
    note: 'Atap tinggi, roof rack & awning', style: 'van', price: 620e6, def: 'sand',
    // Proporsi VW T4 Caravelle (foto: teal, moncong berundak, kaca depan lebar & tegak)
    L: 4.90, W: 1.84, H: 1.96, gc: .19, wb: 3.00, wr: .335, tw: .20,
    belt: 1.03, nose: .80, hood: .98, tail: 1.00,
    cf: 2.06, rf: 1.84, rr: -2.28, cr: -2.40,
    hoodSlope: .00, roofArc: .018, greenhouseInset: .05, tailCut: .03,
    wheelArchStyle: 'round', headlightStyle: 'rect', grilleStyle: 'van',
    stepNose: .07, sideTrim: true,
    doors: [[1.55, .30], [.15, -.95]], extras: ['rack', 'awning']
  },
  {
    id: 'jimny', name: 'Jimny 5-Door', sub: 'Survival / Anti-Zombie Spec',
    note: 'SUV 5-pintu, ban kasar, bull bar', style: 'suv', price: 540e6, def: 'olive', tough: true,
    // Proporsi Jimny 5-door (foto: hitam survival, boxy, overfender tegas, ban BFGoodrich)
    L: 3.99, W: 1.65, H: 1.73, gc: .23, wb: 2.59, wr: .35, tw: .225,
    belt: 1.02, nose: .70, hood: .98, tail: 1.00,
    cf: 1.18, rf: .94, rr: -1.78, cr: -1.96,
    hoodSlope: .01, roofArc: .012, greenhouseInset: .04, tailCut: .02,
    wheelArchStyle: 'boxy', headlightStyle: 'round-dark', grilleStyle: 'slat',
    overfender: true, snorkel: true, sideStep: true,
    doors: [[.95, .20], [.15, -.70]], extras: ['rack', 'bar', 'spare']
  },
  {
    id: 'crx', name: 'CRX Sport', sub: 'Sport Coupe',
    note: 'Coupe rendah, kamm tail, spoiler', style: 'coupe', price: 450e6, def: 'crimson', round: true,
    // Proporsi Honda CRX (foto: merah, hidung rendah, kaca sangat miring, kamm-tail, spoiler)
    L: 3.75, W: 1.62, H: 1.26, gc: .12, wb: 2.30, wr: .27, tw: .19,
    belt: .80, nose: .46, hood: .56, tail: .72,
    cf: .50, rf: -.12, rr: -.86, cr: -1.72,
    hoodSlope: .24, roofArc: .06, greenhouseInset: .10, tailCut: .15,
    wheelArchStyle: 'round', headlightStyle: 'popup', grilleStyle: 'sport',
    sideSkirt: true,
    doors: [[.50, -.55]], extras: ['spoiler']
  },
  {
    id: 'hiace', name: 'HiAce Custom', sub: 'Custom Van',
    note: 'Van panjang untuk build custom', style: 'van', price: 710e6, def: 'black',
    // Proporsi Toyota HiAce (foto: hitam, moncong miring panjang, lampu bulat + sein oranye)
    L: 5.30, W: 1.88, H: 2.10, gc: .18, wb: 3.10, wr: .335, tw: .20,
    belt: 1.06, nose: .70, hood: .86, tail: 1.10,
    cf: 2.32, rf: 2.04, rr: -2.50, cr: -2.62,
    hoodSlope: .16, roofArc: .028, greenhouseInset: .05, tailCut: .04,
    wheelArchStyle: 'round', headlightStyle: 'round-twin', grilleStyle: 'toyota-van',
    sideTrim: true, bullbar: true,
    doors: [[1.75, .60], [.45, -1.00]], extras: ['rack']
  },
];

export const PAINTS = [
  { id: 'yellow', name: 'Rahayu Yellow', hex: '#F2C230', metal: .2, rough: .25, price: 0 },
  { id: 'gold', name: 'Pergijauh Gold', hex: '#C9A25E', metal: .85, rough: .28, price: 18e6 },
  { id: 'black', name: 'Obsidian Black', hex: '#0C0C0E', metal: .6, rough: .18, price: 12e6 },
  { id: 'olive', name: 'Forest Olive', hex: '#4A5230', metal: .3, rough: .4, price: 0 },
  { id: 'crimson', name: 'Torch Crimson', hex: '#A3141C', metal: .5, rough: .2, price: 10e6 },
  { id: 'slate', name: 'Slate Blue', hex: '#3B4E66', metal: .6, rough: .25, price: 10e6 },
  { id: 'sand', name: 'Warm Sand', hex: '#CBB48F', metal: .25, rough: .35, price: 0 },
  { id: 'ivory', name: 'Ivory White', hex: '#EDE8DD', metal: .15, rough: .22, price: 5e6 },
];
export const WHEELS = [
  { id: 'sport5', name: 'Sport 5-Spoke', n: 5, sw: .07, lip: .012, price: 12e6 },
  { id: 'mesh', name: 'Mesh 14', n: 14, sw: .025, lip: .016, price: 18e6 },
  { id: 'steel', name: 'Retro Steelie', n: 0, sw: 0, lip: .01, price: 6e6 },
  { id: 'deep', name: 'Deep Dish 6', n: 6, sw: .055, lip: .035, price: 24e6 },
];
export const WHEEL_COLORS = [
  { id: 'chrome', name: 'Chrome', hex: '#d8d8dc', metal: 1, rough: .1, price: 0 },
  { id: 'gold', name: 'Brushed Gold', hex: '#D4AF6A', metal: 1, rough: .3, price: 4e6 },
  { id: 'gunmetal', name: 'Gunmetal', hex: '#3a3d42', metal: .9, rough: .35, price: 2e6 },
  { id: 'white', name: 'Gloss White', hex: '#f1f1ee', metal: .2, rough: .2, price: 2e6 },
];
export const STANCES = [
  { id: 'street', name: 'Standard Street', dy: 0, cam: 0, track: 0, price: 0 },
  { id: 'low', name: 'Lowered Flush', dy: -.06, cam: .07, track: .03, price: 15e6 },
  { id: 'lift', name: 'Adventure Lift', dy: .08, cam: 0, track: 0, price: 22e6 },
];
export const INTERIORS = [
  { id: 'black', name: 'Obsidian Leather', hex: '#1c1a19', price: 0 },
  { id: 'cognac', name: 'Cognac', hex: '#8a5a34', price: 6e6 },
  { id: 'ivory', name: 'Ivory', hex: '#d9cfbd', price: 6e6 },
  { id: 'olive', name: 'Moss Canvas', hex: '#59603f', price: 4e6 },
];
export const PLATE_PRICE = 2.5e6;