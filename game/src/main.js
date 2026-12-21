// main.js — state, panels, the render loop, and the night's bookkeeping.
// Start overlay over the living room; timer, moves, score; autosave.

function freshState() {
  return {
    started: false, ended: false, ending: null, paused: false,
    muted: !!SaveSystem.loadPrefs().muted,
    timeSec: 0, moves: 0, score: 1000, hintsUsed: 0,
    failedAttempts: 0, stallFailures: 0, lastProgressAt: 0,
    inventory: [], selectedItem: null,
    flags: {
      drawerOpen: false, clockWound: false, gearTaken: false,
      lensTaken: false, lensFit: false, scopeUsed: false, codeSeen: false,
      crankTaken: false, gearPlaced: false, crankFit: false,
      orreryTurns: 0, orreryDone: false, keyTaken: false, chartTaken: false,
      lock1Open: false, lock2Open: false, lock3Open: false
    },
    journal: [], dials: [0, 3, 1],   // moon, sun, comet — not the answer
    keypadEntry: '', panel: 'title',
    hoverHotspot: null, focusHotspot: 'desk', focusVisible: false,
    objective: OBJECTIVES.start,
    message: '', messageAt: 0
  };
}

var G = freshState();
window.__game = G;   // handy for automated playthrough tests

// --- panel management: one panel at a time, room always behind it ---
var PANEL_IDS = {
  title: 'titlePanel', keypad: 'keypadPanel', dials: 'dialsPanel',
  scope: 'scopePanel', journal: 'journalPanel', inspect: 'inspectPanel',
  help: 'helpPanel', ending: 'endingPanel'
};

function openPanel(name) {
  G.panel = name;
  refreshPanels();
}

function closePanel() {
  G.panel = null;
  refreshPanels();
}

function refreshPanels() {
  Object.keys(PANEL_IDS).forEach(function (name) {
    var el = document.getElementById(PANEL_IDS[name]);
    if (el) el.classList.toggle('open', G.panel === name);
  });
  var cont = document.getElementById('continueBtn');
  if (cont) cont.style.display = SaveSystem.has() ? '' : 'none';
}

function updateKeypadDisplay() {
  var slots = document.querySelectorAll('#keypadDisplay .slot');
  slots.forEach(function (slot, i) {
    slot.textContent = G.keypadEntry[i] ? '●' : '';
    slot.style.color = G.keypadEntry[i] ? '#8ff5c8' : 'transparent';
  });
}

function buildKeypadButtons() {
  var grid = document.getElementById('keypadGrid');
  grid.innerHTML = '';
  [1, 2, 3, 4, 5, 6, 7, 8, 9].forEach(function (d) {
    var b = document.createElement('button');
    b.className = 'keyBtn'; b.textContent = d; b.id = 'key-' + d;
    b.addEventListener('click', function () { pressKeypadDigit(d); });
    grid.appendChild(b);
  });
  var clear = document.createElement('button');
  clear.className = 'keyBtn'; clear.textContent = 'Clear'; clear.id = 'key-clear';
  clear.style.fontSize = '21px';
  clear.addEventListener('click', function () {
    G.keypadEntry = G.keypadEntry.slice(0, -1);
    updateKeypadDisplay(); AudioEngine.click();
  });
  grid.appendChild(clear);
  var zero = document.createElement('button');
  zero.className = 'keyBtn'; zero.textContent = '0'; zero.id = 'key-0';
  zero.addEventListener('click', function () { pressKeypadDigit(0); });
  grid.appendChild(zero);
  var enter = document.createElement('button');
  enter.className = 'keyBtn enter'; enter.textContent = 'Enter'; enter.id = 'key-enter';
  enter.style.fontSize = '21px';
  enter.addEventListener('click', function () {
    if (G.keypadEntry.length === 4) submitKeypadCode();
    else { say('Four digits, then Enter.'); AudioEngine.click(); }
  });
  grid.appendChild(enter);
}

function renderDials() {
  var row = document.getElementById('dialRow');
  row.innerHTML = '';
  var positions = ['FIRST', 'SECOND', 'THIRD'];
  G.dials.forEach(function (symbolIndex, i) {
    var sym = ROOM.symbols[symbolIndex];
    var b = document.createElement('button');
    b.className = 'dial'; b.id = 'dial-' + i;
    b.innerHTML = '<span class="dpos">' + positions[i] + '</span>' +
      '<span class="glyph">' + sym.glyph + '</span>' +
      '<span class="dname">' + sym.name + '</span>';
    b.addEventListener('click', function () { cycleDial(i); });
    row.appendChild(b);
  });
}

function renderJournal() {
  var list = document.getElementById('journalList');
  list.innerHTML = '';
  if (!G.journal.length) {
    var li = document.createElement('li');
    li.innerHTML = '<b>Nothing yet</b>The room has not told you anything. ' +
      'Start with the desk drawer.';
    list.appendChild(li);
    return;
  }
  G.journal.forEach(function (entry) {
    var li = document.createElement('li');
    var b = document.createElement('b'); b.textContent = entry.title;
    li.appendChild(b);
    li.appendChild(document.createTextNode(entry.body));
    list.appendChild(li);
  });
}

function showEnding() {
  G.message = '';
  var keeper = G.ending === 'keeper';
  document.getElementById('endingKicker').textContent =
    keeper ? 'THE SECRET ENDING' : 'THE DOOR SWINGS OPEN';
  document.getElementById('endingTitle').textContent =
    keeper ? 'Keeper of the Observatory' : 'Escape at Dawn';
  document.getElementById('endingText').textContent = keeper
    ? 'You step out with her star chart under your arm, having looked through her ' +
      'telescope at her four ringed stars. On the step sits a note you somehow missed: ' +
      '“The observatory is yours now, if you want it. Wind the clock. — E.” ' +
      'Behind you, the pendulum keeps perfect time.'
    : 'Cold dawn air, wet rooftops, a city waking up. Three locks behind you, ' +
      'the whole night ahead of you — well, breakfast, at least. Somewhere above, ' +
      'four bright stars fade into the blue, still ringed, still counting.';
  var stats = [
    [formatClock(G.timeSec), 'time'],
    [G.moves, 'moves'],
    [G.hintsUsed, 'hints'],
    [G.score, 'score']
  ];
  document.getElementById('endingStats').innerHTML = stats.map(function (s) {
    return '<div class="stat"><b>' + s[0] + '</b><span>' + s[1] + '</span></div>';
  }).join('');
  document.getElementById('rankTitle').textContent = rankForScore(G.score);
  openPanel('ending');
}

// --- the night itself: begin, continue, restart ---
function beginNight(continueSaved) {
  AudioEngine.startAmbience();
  var saved = continueSaved ? SaveSystem.load() : null;
  var muted = G.muted;
  G = freshState();
  G.muted = muted;
  window.__game = G;
  if (saved) {
    SaveSystem.apply(G, saved);
    say('Welcome back. The clock kept ticking without you — ' + G.objective);
  } else {
    SaveSystem.clear();
    G.started = true;
    say('Midnight. Three locks on the door, and everything you need is in this room. ' +
        'Start with the desk drawer.');
  }
  G.panel = null;
  G.objective = currentObjective();
  AudioEngine.setMuted(G.muted);
  refreshPanels();
}

function restartNight() {
  SaveSystem.clear();
  var muted = G.muted;
  G = freshState();
  G.muted = muted;
  window.__game = G;
  G.panel = 'title';
  refreshPanels();
  say('');
}

function fitStageToWindow() {
  var scale = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
  document.getElementById('stage').style.transform = 'scale(' + scale + ')';
}

function bindPanelButtons() {
  document.getElementById('startBtn').addEventListener('click', function () { beginNight(false); });
  document.getElementById('continueBtn').addEventListener('click', function () { beginNight(true); });
  document.getElementById('titleHelpBtn').addEventListener('click', function () { openPanel('help'); });
  document.getElementById('dialTryBtn').addEventListener('click', trySymbolDials);
  document.getElementById('againBtn').addEventListener('click', function () { restartNight(); beginNight(false); });
  document.getElementById('admireBtn').addEventListener('click', function () {
    closePanel();
    say('Dawn light in the observatory. Press ↺ Restart whenever you want the night back.');
  });
  document.querySelectorAll('[data-close]').forEach(function (b) {
    b.addEventListener('click', function () {
      if (G.panel === 'help' && !G.started) openPanel('title');
      else closePanel();
      AudioEngine.click();
    });
  });
}

function startClockAndLoop() {
  setInterval(function () {
    if (G.started && !G.paused && !G.ended) {
      G.timeSec++;
      if (G.timeSec % 15 === 0) SaveSystem.autosave(G);
    }
  }, 1000);
  var canvas = document.getElementById('room');
  var ctx = canvas.getContext('2d');
  function frame(now) {
    drawRoom(ctx, now / 1000);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

window.addEventListener('resize', fitStageToWindow);
fitStageToWindow();
buildKeypadButtons();
renderDials();
bindPanelButtons();
bindInput();
refreshPanels();
startClockAndLoop();
