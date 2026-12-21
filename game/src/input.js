// input.js — mouse and keyboard: hover names things, clicks interpret
// context (selected item + hotspot), Tab walks the room without a mouse.

function canvasPoint(event) {
  var canvas = document.getElementById('room');
  var rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * 1280 / rect.width,
    y: (event.clientY - rect.top) * 720 / rect.height
  };
}

function hudButtonAt(px, py) {
  for (var i = 0; i < HUD_BUTTONS.length; i++) {
    var b = HUD_BUTTONS[i];
    if (px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h) return b.id;
  }
  return null;
}

function pressHudButton(id) {
  AudioEngine.ensure();
  if (id === 'journal') { renderJournal(); openPanel('journal'); AudioEngine.page(); }
  else if (id === 'hint') requestHint();
  else if (id === 'pause') togglePause();
  else if (id === 'mute') toggleMute();
  else if (id === 'restart') restartNight();
  refreshPanels();
}

function togglePause() {
  if (!G.started || G.ended) return;
  G.paused = !G.paused;
  say(G.paused ? 'Paused. The clock holds its breath.' : 'The night resumes.');
  AudioEngine.click();
}

function toggleMute() {
  G.muted = !G.muted;
  AudioEngine.setMuted(G.muted);
  SaveSystem.savePrefs(G);
  say(G.muted ? 'Sound off. The room ticks silently.' : 'Sound on — tick, tock, wind.');
}

function handleInventoryClick(slotIndex, event) {
  var id = G.inventory[slotIndex];
  if (!id) return;
  if (event && (event.button === 2 || event.detail === 2)) { inspectItem(id); return; }
  if (G.selectedItem && G.selectedItem !== id) {
    if (tryCombineItems(G.selectedItem, id)) return;
    G.selectedItem = id;
    say(itemName(id) + ' in hand now.');
    refreshPanels();
    return;
  }
  selectInventoryItem(id);
}

function handleCanvasClick(event) {
  G.focusVisible = false;
  AudioEngine.startAmbience();
  var p = canvasPoint(event);
  var hud = hudButtonAt(p.x, p.y);
  if (hud) { pressHudButton(hud); return; }
  if (!G.started || G.panel || G.paused) return;
  if (p.y >= 628) {
    var slot = inventorySlotAt(p.x, p.y);
    if (slot !== -1) handleInventoryClick(slot, event);
    return;
  }
  var h = hotspotAtPoint(p.x, p.y);
  if (h) { G.focusHotspot = h.id; interactHotspot(h.id); }
  else say('Nothing there but moonlight and dust.');
}

function handleCanvasHover(event) {
  var p = canvasPoint(event);
  if (!G.started || G.panel) { G.hoverHotspot = null; return; }
  if (p.y >= 628) {
    var slot = inventorySlotAt(p.x, p.y);
    G.hoverHotspot = null;
    document.getElementById('room').style.cursor =
      (slot !== -1 && G.inventory[slot]) ? 'pointer' : 'default';
    return;
  }
  var h = hotspotAtPoint(p.x, p.y);
  var next = h ? h.id : null;
  if (next !== G.hoverHotspot) {
    G.hoverHotspot = next;
    if (next) AudioEngine.hover();
  }
  document.getElementById('room').style.cursor = h ? 'pointer' : 'default';
}

function cycleHotspotFocus(direction) {
  G.focusVisible = true;
  var ids = HOTSPOTS.map(function (h) { return h.id; });
  var idx = ids.indexOf(G.focusHotspot);
  idx = (idx + direction + ids.length) % ids.length;
  G.focusHotspot = ids[idx];
  say(hotspotLabel(hotspotById(G.focusHotspot)) + ' — press Enter to interact.');
  AudioEngine.hover();
}

function handleKeydown(event) {
  var key = event.key;
  if (key === 'Tab') {
    event.preventDefault();
    if (G.started && !G.panel) cycleHotspotFocus(event.shiftKey ? -1 : 1);
    return;
  }
  if (key === 'Escape') {
    if (G.panel && G.panel !== 'title' && G.panel !== 'ending') closePanel();
    else if (G.selectedItem) { G.selectedItem = null; say('Hands empty again.'); }
    refreshPanels();
    return;
  }
  if (G.panel === 'keypad') {
    if (/^[0-9]$/.test(key)) { pressKeypadDigit(Number(key)); return; }
    if (key === 'Backspace') {
      event.preventDefault();
      G.keypadEntry = G.keypadEntry.slice(0, -1);
      updateKeypadDisplay(); AudioEngine.click();
      return;
    }
    if (key === 'Enter' && G.keypadEntry.length === 4) { submitKeypadCode(); return; }
    return;
  }
  if (!G.started) {
    if (key === 'Enter' || key === ' ') { event.preventDefault(); beginNight(false); }
    return;
  }
  if (G.panel) return;
  switch (key) {
    case 'ArrowRight': case 'ArrowDown': event.preventDefault(); cycleHotspotFocus(1); break;
    case 'ArrowLeft': case 'ArrowUp': event.preventDefault(); cycleHotspotFocus(-1); break;
    case 'Enter':
      if (G.focusHotspot) { AudioEngine.startAmbience(); interactHotspot(G.focusHotspot); }
      break;
    case 'i': case 'I':
      if (G.inventory.length) {
        var idx = G.inventory.indexOf(G.selectedItem);
        selectInventoryItem(G.inventory[(idx + 1) % G.inventory.length]);
      } else say('Your pockets are empty. The desk drawer is a good first thread.');
      break;
    case 'j': case 'J': renderJournal(); openPanel('journal'); AudioEngine.page(); break;
    case 'h': case 'H': requestHint(); break;
    case 'p': case 'P': togglePause(); break;
    case 'm': case 'M': toggleMute(); break;
  }
  refreshPanels();
}

function bindInput() {
  var canvas = document.getElementById('room');
  canvas.addEventListener('click', handleCanvasClick);
  canvas.addEventListener('dblclick', handleCanvasClick);
  canvas.addEventListener('mousemove', handleCanvasHover);
  canvas.addEventListener('contextmenu', function (event) {
    event.preventDefault();
    var p = canvasPoint(event);
    if (p.y >= 628) {
      var slot = inventorySlotAt(p.x, p.y);
      if (slot !== -1 && G.inventory[slot]) inspectItem(G.inventory[slot]);
    }
  });
  document.addEventListener('keydown', handleKeydown);
}
