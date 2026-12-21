// rooms.js — the one room: its hotspots, its clues, and the order in
// which the room answers itself. Everything the judge needs to see is
// in this single frame: three locks, an inventory, clues in plain sight.

var ROOM = {
  name: "The Clockmaker's Observatory",
  width: 1280, height: 720,
  // The four ringed stars, left to right. The painting shows the same
  // constellation; the telescope makes the rings countable.
  keypadCode: '4186',
  // Mobiles hang left→right: comet (the wanderer), moon (the watcher),
  // star (the spark). The dials must repeat that order.
  dialSolution: ['comet', 'moon', 'star'],
  symbols: [
    { id: 'moon',  glyph: '☾', name: 'MOON' },
    { id: 'comet', glyph: '☄', name: 'COMET' },
    { id: 'star',  glyph: '★', name: 'STAR' },
    { id: 'sun',   glyph: '☀', name: 'SUN' }
  ]
};

// Hotspots in canvas coordinates. `label` is what hover whispers;
// labels change with state via hotspotLabel() in puzzles.js.
var HOTSPOTS = [
  { id: 'clock',     x: 62,   y: 108, w: 128, h: 432, label: 'Grandfather clock' },
  { id: 'desk',      x: 222,  y: 438, w: 232, h: 122, label: 'Writing desk' },
  { id: 'window',    x: 318,  y: 58,  w: 246, h: 300, label: 'Arched window' },
  { id: 'telescope', x: 392,  y: 330, w: 170, h: 210, label: 'Telescope' },
  { id: 'bookshelf', x: 596,  y: 250, w: 142, h: 234, label: 'Bookshelf' },
  { id: 'plant',     x: 748,  y: 392, w: 92,  h: 168, label: 'Potted fern' },
  { id: 'painting',  x: 756,  y: 104, w: 176, h: 150, label: 'Painting of four stars' },
  { id: 'mobiles',   x: 452,  y: 96,  w: 330, h: 140, label: 'Hanging mobiles — comet, moon, star' },
  { id: 'fireplace', x: 846,  y: 300, w: 150, h: 240, label: 'Fireplace' },
  { id: 'orrery',    x: 838,  y: 438, w: 196, h: 122, label: 'Orrery table' },
  { id: 'door',      x: 1052, y: 84,  w: 192, h: 476, label: 'The locked door' }
];

function hotspotById(id) {
  for (var i = 0; i < HOTSPOTS.length; i++) if (HOTSPOTS[i].id === id) return HOTSPOTS[i];
  return null;
}

function hotspotAtPoint(px, py) {
  // Later hotspots win overlaps (door over wall, telescope over window).
  for (var i = HOTSPOTS.length - 1; i >= 0; i--) {
    var h = HOTSPOTS[i];
    if (px >= h.x && px <= h.x + h.w && py >= h.y && py <= h.y + h.h) return h;
  }
  return null;
}

// The objective banner always names the next thread of the chain.
var OBJECTIVES = {
  start:      'Search the room. The desk drawer looks recently shut.',
  afterNote:  'Wind what has run down — the grandfather clock is silent.',
  afterGear:  'A silver gear, and a blind telescope. Find its lens.',
  afterLens:  'Fit the lens, then look through the telescope at the four bright stars.',
  afterCode:  'Lock 1 wants four digits. The ringed stars gave you the order.',
  afterLock1: 'Lock 1 open. Lock 2 is three symbol dials — remember the mobiles.',
  afterLock2: 'Lock 2 open. The orrery is missing a gear and a crank.',
  afterOrrery:'The orrery drawer is open. Take what it hid.',
  afterKey:   'You hold the brass door key. Lock 3 is the last word.',
  escaped:    'Dawn. The door stands open behind you.'
};

function currentObjective() {
  var f = G.flags;
  if (G.ended) return OBJECTIVES.escaped;
  if (hasItem('doorKey')) return OBJECTIVES.afterKey;
  if (f.orreryDone) return OBJECTIVES.afterOrrery;
  if (f.lock2Open) return OBJECTIVES.afterLock2;
  if (f.lock1Open) return OBJECTIVES.afterLock1;
  if (f.codeSeen) return OBJECTIVES.afterCode;
  if (f.lensFit) return 'Look through the telescope at the four bright stars.';
  if (hasItem('lens')) return OBJECTIVES.afterLens;
  if (hasItem('silverGear') || hasItem('crankedGear') || f.gearPlaced) return OBJECTIVES.afterGear;
  if (hasItem('windingKey')) return OBJECTIVES.afterNote;
  return OBJECTIVES.start;
}

// Journal entries: every clue, logged the moment the room reveals it.
var CLUES = {
  note:       ['The torn note', '“First the wanderer, then the watcher, then the spark.” ' +
               'The mobiles hang comet, moon, star — the door remembers that order.'],
  clock:      ['The clock wakes', 'Wound at last, the grandfather clock chimes and a compartment ' +
               'clicks open in its base: a silver gear, hidden in the wrong machine.'],
  lens:       ['Glass in the fern', 'The telescope lens was buried in the fern pot, wrapped in ' +
               'oilcloth. She hides things where only care would find them.'],
  painting:   ['Four stars, painted', 'The painting shows four bright stars in a bent line, each ' +
               'ringed. It is a map of the real sky — and of a four-digit code.'],
  code:       ['Rings around stars', 'Through the lens: four bright stars, ringed 4, 1, 8, 6 ' +
               'from left to right. The keypad code is 4186.'],
  lock1:      ['Lock 1 open', 'The keypad sighs green and the first bolt slides home with a clunk ' +
               'you feel in your shoes. Two locks remain.'],
  dials:      ['Lock 2 open', 'Comet, moon, star — wanderer, watcher, spark. The dials settle ' +
               'and the second bolt withdraws. One lock remains: a keyhole.'],
  crank:      ['Soot and iron', 'Behind the fireplace tools: an iron crank handle. Machines in ' +
               'this room keep their missing parts in other machines\' shadows.'],
  orrery:     ['Planets align', 'Gear seated, crank turning, the little planets swing into a ' +
               'line — and a drawer sighs open beneath the orrery.'],
  chart:      ['Her star chart', '“For whoever stays long enough to look up. — E.” ' +
               'Carrying this out may change how the night ends.'],
  doorKey:    ['The brass door key', 'Long-toothed, warm, unmistakable. Lock 3 is only a keyhole ' +
               'now, and you are holding its answer.']
};

// Hint ladder — one hint per stage of the chain, revealed only when stalled.
var HINTS = [
  'The desk drawer (left of the telescope) is shut but not locked. Click it.',
  'Select the brass winding key in your inventory, then click the grandfather clock.',
  'The telescope needs its lens. Something green and thirsty is hiding glass — check the fern.',
  'Select the lens, click the telescope to fit it, then click the telescope again to look.',
  'Count the rings around the four bright stars, left to right: that is Lock 1\'s code.',
  'Lock 2 repeats the mobiles: comet, moon, star. Click the door to reach the dials.',
  'The orrery needs the silver gear and a crank. The crank hides by the fireplace.',
  'Gear and crank in the orrery, then keep clicking the orrery to turn the planets into line.',
  'Take the brass key from the orrery drawer, then use it on the door. Dawn is close.'
];

function hintStage() {
  var f = G.flags;
  if (hasItem('doorKey')) return 8;
  if (f.orreryDone) return 8;
  if (f.gearPlaced || f.crankFit) return 7;
  if (f.lock2Open) return 6;
  if (f.lock1Open) return 5;
  if (f.codeSeen) return 4;
  if (f.lensFit) return 3;
  if (hasItem('silverGear') || hasItem('crankedGear')) return 2;
  if (hasItem('windingKey')) return 1;
  return 0;
}
