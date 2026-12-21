// puzzles.js — the chain itself: desk → clock → lens → telescope →
// keypad (Lock 1) → symbol dials (Lock 2) → orrery → brass key (Lock 3).
// Every step answers the previous one; nothing is a dead end.

function say(message) {
  G.message = message;
  G.messageAt = performance.now();
}

function addJournal(title, body) {
  for (var i = 0; i < G.journal.length; i++) if (G.journal[i].title === title) return;
  G.journal.push({ title: title, body: body });
}

function logClue(key) {
  var clue = CLUES[key];
  if (clue) addJournal(clue[0], clue[1]);
}

function markProgress(points) {
  G.lastProgressAt = G.timeSec;
  G.stallFailures = 0;
  if (points) G.score += points;
  G.objective = currentObjective();
  SaveSystem.autosave(G);
}

function registerFailure(message) {
  G.failedAttempts++;
  G.stallFailures++;
  G.score = Math.max(0, G.score - 15);
  say(message);
  AudioEngine.buzz();
}

function hotspotLabel(h) {
  var f = G.flags;
  switch (h.id) {
    case 'desk': return f.drawerOpen ? 'Desk drawer (searched)' : 'Desk drawer — shut, not locked';
    case 'clock': return f.clockWound ? 'Grandfather clock — ticking' : 'Grandfather clock — silent, run down';
    case 'telescope': return f.lensFit ? 'Telescope — look through it' : 'Telescope — missing its lens';
    case 'plant': return f.lensTaken ? 'Potted fern' : 'Potted fern — soil disturbed';
    case 'fireplace': return f.crankTaken ? 'Fireplace' : 'Fireplace — tools in shadow';
    case 'orrery':
      if (f.orreryDone) return 'Orrery — planets aligned, drawer open';
      if (f.gearPlaced && f.crankFit) return 'Orrery — turn the crank!';
      return 'Orrery table — a machine missing parts';
    case 'door': {
      var open = (f.lock1Open ? 1 : 0) + (f.lock2Open ? 1 : 0) + (f.lock3Open ? 1 : 0);
      return 'The locked door — ' + open + ' of 3 locks open';
    }
    default: return h.label;
  }
}

// --- the desk: first thread of the chain ---
function searchDeskDrawer() {
  var f = G.flags;
  if (!f.drawerOpen) {
    f.drawerOpen = true;
    AudioEngine.drawer();
    giveItem('windingKey', true);
    giveItem('tornNote', true);
    logClue('note');
    say('In the drawer: a brass winding key and a torn note — “first the wanderer, ' +
        'then the watcher, then the spark.” Both are in your inventory now.');
    AudioEngine.pickup();
    markProgress(60);
    return;
  }
  say('The drawer holds only pencil stubs and a smell of cedar. You took what mattered.');
  AudioEngine.click();
}

// --- the clock: wind it, and it gives up the gear ---
function interactClock() {
  var f = G.flags;
  if (G.selectedItem === 'windingKey' && !f.clockWound) {
    f.clockWound = true;
    removeItem('windingKey');
    AudioEngine.keyTurn();
    setTimeout(function () { AudioEngine.chime(); }, 350);
    if (!f.gearTaken) {
      f.gearTaken = true;
      giveItem('silverGear', true);
      logClue('clock');
      say('The key turns, the pendulum swings, four chimes roll out — and a compartment ' +
          'clicks open in the clock\'s base. Inside: a silver gear.');
    } else {
      say('The clock ticks on, content.');
    }
    markProgress(80);
    return;
  }
  if (f.clockWound) {
    say('Tick. Tock. The clock is awake and keeping your time for you now.');
    AudioEngine.click();
  } else if (hasItem('windingKey')) {
    say('The clock has run down. Select the brass winding key, then click the clock.');
  } else {
    say('A grandfather clock, stopped at midnight. Its winding socket is empty and square.');
  }
}

// --- telescope & lens: the code hides in the sky ---
function interactPlant() {
  var f = G.flags;
  if (!f.lensTaken) {
    f.lensTaken = true;
    giveItem('lens', true);
    logClue('lens');
    say('Buried in the fern\'s soil, wrapped in oilcloth: the telescope lens. ' +
        'She hides things where only care would find them.');
    AudioEngine.pickup();
    markProgress(60);
  } else {
    say('The fern is just a fern now. It seems relieved.');
    AudioEngine.click();
  }
}

function interactTelescope() {
  var f = G.flags;
  if (G.selectedItem === 'lens' && !f.lensFit) {
    f.lensFit = true;
    removeItem('lens');
    AudioEngine.lens();
    say('The lens seats with a soft glassy click. The telescope can see again — click it to look.');
    markProgress(60);
    return;
  }
  if (!f.lensFit) {
    say(hasItem('lens')
      ? 'The telescope is blind without its lens. Select the lens, then click the telescope.'
      : 'A fine brass telescope, but its lens is missing. The tube points at four bright stars.');
    AudioEngine.click();
    return;
  }
  f.scopeUsed = true;
  drawTelescopeView();
  openPanel('scope');
  if (!f.codeSeen) {
    f.codeSeen = true;
    logClue('code');
    markProgress(80);
  }
  AudioEngine.page();
}

function interactPainting() {
  logClue('painting');
  say('The painting: four bright stars in a bent line, each ringed — the same four ' +
      'outside the window. A clue, hanging in plain sight. (Logged in your journal: J)');
  AudioEngine.page();
  markProgress(0);
}

function interactMobiles() {
  say('Three mobiles turn slowly overhead, left to right: a comet, a moon, a star. ' +
      'Wanderer, watcher, spark — just as her note said.');
  AudioEngine.click();
}

function interactBookshelf() {
  say('Star atlases, clock patents, a cookbook with a comet doodled in the margin. ' +
      'Nothing here unlocks anything, but she has good taste.');
  AudioEngine.page();
}

function interactWindow() {
  say('Moonlight, rooftops, and four bright stars in a bent line. The night is patient; ' +
      'dawn is not. (The telescope would show those stars properly.)');
  AudioEngine.click();
}

// --- fireplace & orrery: the machine that hides the key ---
function interactFireplace() {
  var f = G.flags;
  if (!f.crankTaken) {
    f.crankTaken = true;
    giveItem('crank', true);
    logClue('crank');
    say('Behind the poker and brush, in the soot: an iron crank handle with a wooden grip.');
    AudioEngine.pickup();
    markProgress(60);
  } else {
    say('Cold ash and a faint smell of pine. The fire is long out.');
    AudioEngine.click();
  }
}

function interactOrrery() {
  var f = G.flags;
  var sel = G.selectedItem;
  if (f.orreryDone) {
    if (!f.keyTaken) { takeOrreryDrawer(); return; }
    say('The little planets hold their line, turning very slowly, like they are proud.');
    AudioEngine.click();
    return;
  }
  if (sel === 'crankedGear') {
    f.gearPlaced = true; f.crankFit = true;
    removeItem('crankedGear');
    AudioEngine.gear();
    say('Gear and crank drop in as one piece. Now turn it — click the orrery, again and again.');
    markProgress(60);
    return;
  }
  if (sel === 'silverGear' && !f.gearPlaced) {
    f.gearPlaced = true;
    removeItem('silverGear');
    AudioEngine.gear();
    say('The silver gear seats on its axle, gold tooth up. It still needs a crank to turn.');
    markProgress(50);
    return;
  }
  if (sel === 'crank' && !f.crankFit) {
    f.crankFit = true;
    removeItem('crank');
    AudioEngine.gear();
    say('The crank slides onto its square socket. ' +
        (f.gearPlaced ? 'Now turn it — click the orrery.' : 'It spins freely: a gear is missing.'));
    markProgress(50);
    return;
  }
  if (f.gearPlaced && f.crankFit) { turnOrreryCrank(); return; }
  if (f.gearPlaced) { say('The gear waits for a crank. Something iron hides by the fireplace.'); return; }
  if (f.crankFit) { say('The crank spins freely — the orrery is missing its silver gear.'); return; }
  say('An orrery: brass planets on arms, one empty axle, one square socket. ' +
      'It is missing a gear and a crank. (Select a part, then click here.)');
  AudioEngine.click();
}

function turnOrreryCrank() {
  var f = G.flags;
  f.orreryTurns++;
  G.moves++;
  AudioEngine.crank();
  if (f.orreryTurns >= 5) {
    f.orreryDone = true;
    AudioEngine.clunk();
    setTimeout(function () { AudioEngine.chime(); }, 250);
    logClue('orrery');
    say('Click… click… click — the planets swing into a perfect line and a drawer ' +
        'sighs open beneath the orrery. Something brass glints inside.');
    markProgress(100);
  } else {
    say('The crank turns with a ratchet\'s song. The planets creep toward a line… (' +
        f.orreryTurns + ' of 5 turns)');
  }
  refreshPanels();
}

function takeOrreryDrawer() {
  var f = G.flags;
  f.keyTaken = true;
  giveItem('doorKey', true);
  logClue('doorKey');
  if (!f.chartTaken) {
    f.chartTaken = true;
    giveItem('starChart', true);
    logClue('chart');
    say('From the drawer: the brass door key — and her hand-drawn star chart, signed ' +
        '“for whoever stays long enough to look up.” Both are yours now.');
  } else {
    say('You take the brass door key.');
  }
  AudioEngine.pickup();
  markProgress(80);
}

// --- the door: three locks, three different kinds of knowing ---
function interactDoor() {
  var f = G.flags;
  if (f.lock3Open) { finishEscape(); return; }
  if (!f.lock1Open) {
    G.keypadEntry = '';
    updateKeypadDisplay();
    document.getElementById('keypadClue').textContent = f.codeSeen
      ? 'Four digits, from the ringed stars: 4 · 1 · 8 · 6. The journal (J) remembers.'
      : 'Four digits. The clockmaker counted something she loved — four bright stars, ' +
        'each ringed by its number. (The painting knows. The telescope proves.)';
    openPanel('keypad');
    AudioEngine.click();
    return;
  }
  if (!f.lock2Open) {
    document.getElementById('dialFeedback').textContent =
      'The mechanism waits, patient as brass. Wanderer, watcher, spark.';
    renderDials();
    openPanel('dials');
    AudioEngine.click();
    return;
  }
  // Lock 3: the keyhole
  if (hasItem('doorKey')) {
    f.lock3Open = true;
    removeItem('doorKey');
    AudioEngine.keyTurn();
    setTimeout(function () { AudioEngine.clunk(); }, 400);
    say('The brass key turns like it was always meant to. Lock 3 opens. ' +
        'Click the door once more to step into the dawn.');
    markProgress(120);
  } else {
    say('Locks 1 and 2 stand open. Lock 3 is a plain, honest keyhole — ' +
        'and the key is still hidden somewhere in this room.');
    AudioEngine.click();
  }
}

function pressKeypadDigit(digit) {
  if (G.keypadEntry.length >= 4) return;
  G.keypadEntry += String(digit);
  AudioEngine.beep(digit);
  updateKeypadDisplay();
  if (G.keypadEntry.length === 4) setTimeout(submitKeypadCode, 220);
}

function submitKeypadCode() {
  if (G.keypadEntry === ROOM.keypadCode) {
    G.flags.lock1Open = true;
    G.moves++;
    closePanel();
    AudioEngine.clunk();
    logClue('lock1');
    say('4-1-8-6. The keypad sighs green and Lock 1\'s bolt slides home with a ' +
        'clunk you feel in your shoes. Two locks remain.');
    markProgress(120);
  } else {
    var panel = document.getElementById('keypadPanel');
    panel.classList.remove('shake'); void panel.offsetWidth; panel.classList.add('shake');
    registerFailure('Wrong code — the keypad buzzes, unimpressed. ' +
      (G.flags.codeSeen ? 'The journal remembers the rings: 4, 1, 8, 6.'
                        : 'Four ringed stars hold the answer. Painting first, telescope second.'));
    G.keypadEntry = '';
    updateKeypadDisplay();
  }
  refreshPanels();
}

function cycleDial(index) {
  G.dials[index] = (G.dials[index] + 1) % ROOM.symbols.length;
  AudioEngine.dial();
  renderDials();
}

function trySymbolDials() {
  var chosen = G.dials.map(function (i) { return ROOM.symbols[i].id; });
  var solved = chosen.join(',') === ROOM.dialSolution.join(',');
  if (solved) {
    G.flags.lock2Open = true;
    G.moves++;
    closePanel();
    AudioEngine.clunk();
    logClue('dials');
    say('Comet, moon, star — wanderer, watcher, spark. The dials settle and ' +
        'Lock 2\'s bolt withdraws. One lock remains: a keyhole.');
    markProgress(120);
  } else {
    registerFailure('The dials grind and refuse. Wanderer, watcher, spark — ' +
      'look at the mobiles hanging over the room.');
    document.getElementById('dialFeedback').textContent =
      'A grinding refusal. The order she hung them: comet, moon, star.';
  }
  refreshPanels();
}

// --- hints: only once truly stalled, and they cost score ---
function hintUnlocked() {
  return (G.timeSec - G.lastProgressAt >= 40) || G.stallFailures >= 3;
}

function requestHint() {
  if (!G.started || G.ended) return;
  if (!hintUnlocked()) {
    var wait = Math.max(0, 40 - (G.timeSec - G.lastProgressAt));
    say('No hint yet — the room believes in you. (Hints unlock after 40s without ' +
        'progress or 3 failed attempts; ~' + wait + 's to go. They cost 50 score.)');
    AudioEngine.click();
    return;
  }
  G.hintsUsed++;
  G.score = Math.max(0, G.score - 50);
  G.lastProgressAt = G.timeSec;
  G.stallFailures = 0;
  say('Hint: ' + HINTS[hintStage()]);
  AudioEngine.hint();
  refreshPanels();
}

// --- endings: dawn, or something rarer ---
function finishEscape() {
  var f = G.flags;
  G.ended = true;
  G.ending = (hasItem('starChart') && f.scopeUsed) ? 'keeper' : 'dawn';
  var timeBonus = Math.max(0, 600 - G.timeSec);
  G.score += timeBonus + (G.ending === 'keeper' ? 300 : 0);
  SaveSystem.clear();
  if (G.ending === 'keeper') AudioEngine.secret(); else AudioEngine.dawn();
  showEnding();
  refreshPanels();
}

function rankForScore(score) {
  if (score >= 1500) return '★ Keeper of the Observatory ★';
  if (score >= 1250) return 'Master of the Three Locks';
  if (score >= 1000) return 'Clockmaker\'s Worthy Rival';
  if (score >= 750) return 'Dawn Escapist';
  return 'Out Before Breakfast';
}

// --- master dispatch: one click, interpreted in context ---
function interactHotspot(id) {
  if (!G.started || G.paused || G.ended) return;
  G.moves++;
  var sel = G.selectedItem;
  // Using an item somewhere it does not belong: specific, kind feedback.
  var usefulHere = {
    windingKey: ['clock'], lens: ['telescope'], silverGear: ['orrery'],
    crank: ['orrery'], crankedGear: ['orrery'], doorKey: ['door']
  };
  if (sel && usefulHere[sel] && usefulHere[sel].indexOf(id) === -1 &&
      id !== 'desk' && id !== 'painting' && id !== 'mobiles') {
    say('The ' + itemName(sel) + ' doesn\'t belong on the ' +
        hotspotLabel(hotspotById(id)).toLowerCase() + '. Think about what it was made for.');
    AudioEngine.click();
    refreshPanels();
    return;
  }
  switch (id) {
    case 'desk': searchDeskDrawer(); break;
    case 'clock': interactClock(); break;
    case 'plant': interactPlant(); break;
    case 'telescope': interactTelescope(); break;
    case 'painting': interactPainting(); break;
    case 'mobiles': interactMobiles(); break;
    case 'bookshelf': interactBookshelf(); break;
    case 'window': interactWindow(); break;
    case 'fireplace': interactFireplace(); break;
    case 'orrery': interactOrrery(); break;
    case 'door': interactDoor(); break;
    default: say('Nothing there but moonlight.'); break;
  }
  if (sel && !hasItem(sel)) G.selectedItem = null;
  G.objective = currentObjective();
  refreshPanels();
}
