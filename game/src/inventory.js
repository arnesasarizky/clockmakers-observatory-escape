// inventory.js — the items of the observatory, what they are, and how
// they combine. Icons are drawn procedurally in render.js from `icon`.

var ITEMS = {
  windingKey: {
    name: 'Brass Winding Key', glyph: '🗝', icon: 'windingKey',
    inspect: 'A heavy brass key with a square socket — made for winding, not for doors. ' +
      'The bow is worn smooth where a thumb has turned it ten thousand times.',
    useHint: 'Something in this room has run down and wants winding.'
  },
  tornNote: {
    name: 'Torn Note', glyph: '✉', icon: 'note',
    inspect: 'Her handwriting, hurried: "Hang them as I taught you — first the wanderer, ' +
      'then the watcher, then the spark. The door remembers the order even if you don\'t."',
    useHint: 'Wanderer, watcher, spark. Look up: the mobiles still hang in her order.'
  },
  silverGear: {
    name: 'Silver Gear', glyph: '⚙', icon: 'gear',
    inspect: 'A silver gear, twelve teeth, one tooth painted gold. It was hidden inside the ' +
      'grandfather clock, which means it belongs to a different machine entirely.',
    useHint: 'A gear wants an axle. The orrery on the table is missing exactly this.'
  },
  lens: {
    name: 'Telescope Lens', glyph: '◎', icon: 'lens',
    inspect: 'A thick disc of polished glass in a brass ring. Held to the light it bends the ' +
      'room into a bright rim. Someone hid it where only a plant would be watered.',
    useHint: 'The telescope by the window is blind without this.'
  },
  crank: {
    name: 'Iron Crank Handle', glyph: '⌁', icon: 'crank',
    inspect: 'An iron crank with a wooden grip, soot in its corners. It lived behind the ' +
      'fireplace tools, where nobody looks in summer.',
    useHint: 'It fits a square socket on a machine that turns planets.'
  },
  crankedGear: {
    name: 'Gear on its Crank', glyph: '⚙', icon: 'crankedGear',
    inspect: 'Silver gear mounted on the iron crank — a little machine in your hand, ' +
      'ready to drop into the orrery as one piece.',
    useHint: 'Use it on the orrery table.'
  },
  doorKey: {
    name: 'Brass Door Key', glyph: '🔑', icon: 'doorKey',
    inspect: 'The real door key, long-toothed and warm from its hiding place. ' +
      'Lock 3 has been waiting for exactly this shape.',
    useHint: 'Select it, then click the door — or just click the door while you carry it.'
  },
  starChart: {
    name: 'Star Chart', glyph: '✦', icon: 'chart',
    inspect: 'Her hand-drawn chart of tonight\'s sky, signed in the corner: "For whoever ' +
      'stays long enough to look up. — E." Taking it feels like accepting an invitation.',
    useHint: 'Optional — but the night may reward whoever carries this out.'
  }
};

// Which pairs combine, and into what. Combining is a convenience, never a gate.
var COMBINATIONS = {
  'silverGear+crank': 'crankedGear',
  'crank+silverGear': 'crankedGear'
};

function itemName(id) { return ITEMS[id] ? ITEMS[id].name : id; }
function hasItem(id) { return G.inventory.indexOf(id) !== -1; }

function giveItem(id, silent) {
  if (!hasItem(id)) G.inventory.push(id);
  if (!silent) {
    say('Taken: ' + itemName(id) + '.');
    AudioEngine.pickup();
  }
  refreshPanels();
}

function removeItem(id) {
  var i = G.inventory.indexOf(id);
  if (i !== -1) G.inventory.splice(i, 1);
  if (G.selectedItem === id) G.selectedItem = null;
}

function selectInventoryItem(id) {
  if (G.selectedItem === id) { G.selectedItem = null; say('You put the ' + itemName(id) + ' back in your pocket.'); }
  else {
    G.selectedItem = id;
    say(itemName(id) + ' in hand — now click where it belongs. (Double-click to inspect.)');
    AudioEngine.click();
  }
  refreshPanels();
}

function inspectItem(id) {
  var item = ITEMS[id];
  if (!item) return;
  document.getElementById('inspectGlyph').textContent = item.glyph;
  document.getElementById('inspectName').textContent = item.name;
  document.getElementById('inspectText').textContent = item.inspect;
  document.getElementById('inspectUse').textContent = item.useHint;
  openPanel('inspect');
  AudioEngine.page();
}

function tryCombineItems(firstId, secondId) {
  var result = COMBINATIONS[firstId + '+' + secondId];
  if (!result) {
    say('The ' + itemName(firstId) + ' and the ' + itemName(secondId) + ' have nothing to say to each other.');
    AudioEngine.click();
    return false;
  }
  removeItem(firstId); removeItem(secondId);
  G.inventory.push(result);
  G.selectedItem = result;
  G.moves++;
  say('Combined: ' + itemName(result) + '. One piece, ready for the orrery.');
  addJournal('A machine in miniature', 'Gear seated on crank. The orrery will take it whole.');
  AudioEngine.gear();
  markProgress();
  refreshPanels();
  return true;
}

// Inventory bar geometry — shared by render.js (drawing) and input.js (clicks).
var INVENTORY_SLOTS = 8;
function inventorySlotRect(index) {
  var slotW = 118, gap = 10, totalW = INVENTORY_SLOTS * slotW + (INVENTORY_SLOTS - 1) * gap;
  var x0 = (1280 - totalW) / 2;
  return { x: x0 + index * (slotW + gap), y: 636, w: slotW, h: 72 };
}
function inventorySlotAt(px, py) {
  for (var i = 0; i < INVENTORY_SLOTS; i++) {
    var r = inventorySlotRect(i);
    if (px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h) return i;
  }
  return -1;
}
