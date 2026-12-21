// save.js — localStorage persistence: autosave, continue, restart.
// Only plain data crosses the boundary; the live state object stays in main.js.

var SaveSystem = (function () {
  var SAVE_KEY = 'clockmakers-observatory-save-v1';
  var PREF_KEY = 'clockmakers-observatory-prefs-v1';

  function snapshotState(state) {
    return {
      version: 1,
      started: state.started, ended: state.ended, ending: state.ending,
      timeSec: state.timeSec, moves: state.moves, score: state.score,
      hintsUsed: state.hintsUsed, failedAttempts: state.failedAttempts,
      inventory: state.inventory.slice(),
      flags: JSON.parse(JSON.stringify(state.flags)),
      journal: state.journal.slice(),
      dials: state.dials.slice(),
      objective: state.objective,
      savedAt: Date.now()
    };
  }

  function autosave(state) {
    try {
      if (!state.started || state.ended) return;
      localStorage.setItem(SAVE_KEY, JSON.stringify(snapshotState(state)));
    } catch (e) { /* private mode etc. — the game still plays */ }
  }

  function loadSavedGame() {
    try {
      var raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      var data = JSON.parse(raw);
      if (!data || data.version !== 1 || !data.flags || !Array.isArray(data.inventory)) return null;
      return data;
    } catch (e) { return null; }
  }

  function hasSavedGame() { return loadSavedGame() !== null; }

  function clearSavedGame() {
    try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* ignore */ }
  }

  function applySavedGame(state, data) {
    state.started = true; state.ended = false; state.ending = null;
    state.timeSec = data.timeSec || 0;
    state.moves = data.moves || 0;
    state.score = (typeof data.score === 'number') ? data.score : 1000;
    state.hintsUsed = data.hintsUsed || 0;
    state.failedAttempts = data.failedAttempts || 0;
    state.inventory = data.inventory.slice();
    state.flags = data.flags;
    state.journal = Array.isArray(data.journal) ? data.journal.slice() : [];
    state.dials = Array.isArray(data.dials) && data.dials.length === 3 ? data.dials.slice() : [0, 1, 3];
    state.objective = data.objective || state.objective;
    state.selectedItem = null;
    state.panel = null;
    state.keypadEntry = '';
    state.lastProgressAt = state.timeSec;
    state.stallFailures = 0;
    return state;
  }

  function savePreferences(state) {
    try { localStorage.setItem(PREF_KEY, JSON.stringify({ muted: !!state.muted })); } catch (e) { /* ignore */ }
  }

  function loadPreferences() {
    try {
      var raw = localStorage.getItem(PREF_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (e) { return {}; }
  }

  return {
    autosave: autosave, load: loadSavedGame, has: hasSavedGame,
    clear: clearSavedGame, apply: applySavedGame,
    savePrefs: savePreferences, loadPrefs: loadPreferences
  };
})();
