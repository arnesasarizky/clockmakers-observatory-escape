// audio.js — every sound is synthesized with WebAudio; no audio files.
// Clock tick, night wind, chimes, keypad beeps and lock clunks are all
// built from oscillators and filtered noise, started on first interaction.

var AudioEngine = (function () {
  var ctx = null, master = null, windGain = null, tickTimer = null, tickHigh = false;

  function ensureAudioContext() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = (typeof G !== 'undefined' && G.muted) ? 0 : 0.9;
    master.connect(ctx.destination);
    return ctx;
  }

  function setMuted(muted) {
    if (master) master.gain.value = muted ? 0 : 0.9;
  }

  function tone(freq, dur, type, vol, when, slideTo) {
    if (!ensureAudioContext()) return;
    var t = ctx.currentTime + (when || 0);
    var osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.18, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g); g.connect(master);
    osc.start(t); osc.stop(t + dur + 0.05);
  }

  function noiseBurst(dur, vol, filterFreq, type, when) {
    if (!ensureAudioContext()) return;
    var t = ctx.currentTime + (when || 0);
    var len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    var buf = ctx.createBuffer(1, len, ctx.sampleRate);
    var data = buf.getChannelData(0);
    for (var i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var src = ctx.createBufferSource(); src.buffer = buf;
    var filter = ctx.createBiquadFilter();
    filter.type = type || 'bandpass'; filter.frequency.value = filterFreq || 1200; filter.Q.value = 0.9;
    var g = ctx.createGain(); g.gain.value = vol || 0.2;
    src.connect(filter); filter.connect(g); g.connect(master);
    src.start(t);
  }

  // --- one-shot feedback sounds, each named for the moment it marks ---
  function playHoverTick() { tone(1560, 0.03, 'sine', 0.015); }
  function playClick() { noiseBurst(0.045, 0.16, 2600, 'highpass'); tone(740, 0.05, 'triangle', 0.05); }
  function playPickup() { tone(660, 0.12, 'triangle', 0.14); tone(990, 0.16, 'triangle', 0.12, 0.07); }
  function playDrawerSlide() { noiseBurst(0.35, 0.12, 420, 'lowpass'); tone(150, 0.3, 'sine', 0.05, 0, 90); }
  function playKeyTurn() { noiseBurst(0.07, 0.2, 1900); tone(320, 0.09, 'square', 0.04, 0.05); noiseBurst(0.07, 0.22, 1500, 'bandpass', 0.16); }
  function playDialTurn() { noiseBurst(0.06, 0.24, 900); tone(210, 0.1, 'triangle', 0.1, 0, 150); }
  function playKeypadBeep(digit) { tone(620 + (digit || 0) * 45, 0.09, 'sine', 0.13); }
  function playWrongBuzz() { tone(138, 0.34, 'sawtooth', 0.11); tone(146, 0.34, 'sawtooth', 0.09, 0.02); }
  function playLockClunk() {
    noiseBurst(0.14, 0.4, 300, 'lowpass');
    tone(96, 0.42, 'sine', 0.34, 0, 52);
    noiseBurst(0.06, 0.26, 2400, 'highpass', 0.05);
    tone(523, 0.5, 'triangle', 0.1, 0.12); tone(784, 0.7, 'triangle', 0.09, 0.24);
  }
  function playChimeHour() {
    [392, 494, 587, 784].forEach(function (f, i) {
      tone(f, 1.5, 'sine', 0.13, i * 0.34);
      tone(f * 2, 0.8, 'sine', 0.035, i * 0.34);
    });
  }
  function playCrankRatchet() { noiseBurst(0.05, 0.2, 1300); tone(260, 0.06, 'square', 0.035); }
  function playGearSeat() { noiseBurst(0.09, 0.3, 700); tone(180, 0.22, 'triangle', 0.16, 0, 120); }
  function playLensFit() { tone(1180, 0.14, 'sine', 0.1); tone(1760, 0.22, 'sine', 0.08, 0.08); }
  function playPageTurn() { noiseBurst(0.22, 0.07, 3200, 'highpass'); }
  function playHintBell() { tone(1318, 0.9, 'sine', 0.1); tone(1975, 0.7, 'sine', 0.05, 0.05); }
  function playDawnChord() {
    [262, 330, 392, 523, 659].forEach(function (f, i) {
      tone(f, 2.6, 'triangle', 0.11, i * 0.16);
      tone(f * 2, 1.6, 'sine', 0.03, i * 0.16);
    });
    playChimeHour();
  }
  function playSecretChord() {
    [220, 330, 440, 554, 660, 880].forEach(function (f, i) {
      tone(f, 3.0, 'sine', 0.1, i * 0.22);
    });
  }

  // --- ambient beds: the grandfather clock and the night wind ---
  function startClockTicking() {
    if (!ensureAudioContext() || tickTimer) return;
    tickTimer = setInterval(function () {
      if (typeof G !== 'undefined' && (!G.started || G.paused || G.ended)) return;
      tickHigh = !tickHigh;
      noiseBurst(0.03, tickHigh ? 0.055 : 0.04, tickHigh ? 2100 : 1600, 'bandpass');
    }, 1000);
  }

  function startNightWind() {
    if (!ensureAudioContext() || windGain) return;
    var len = ctx.sampleRate * 4;
    var buf = ctx.createBuffer(1, len, ctx.sampleRate);
    var data = buf.getChannelData(0), last = 0;
    for (var i = 0; i < len; i++) {
      var white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;   // pinkish, soft
      data[i] = last * 3.2;
    }
    var src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    var filter = ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 420;
    windGain = ctx.createGain(); windGain.gain.value = 0.0;
    src.connect(filter); filter.connect(windGain); windGain.connect(master);
    src.start();
    // slow breathing swells, like weather against the glass
    var lfo = ctx.createOscillator(), lfoGain = ctx.createGain();
    lfo.frequency.value = 0.07; lfoGain.gain.value = 0.028;
    lfo.connect(lfoGain); lfoGain.connect(windGain.gain); lfo.start();
    windGain.gain.linearRampToValueAtTime(0.045, ctx.currentTime + 3);
  }

  function startAmbience() { ensureAudioContext(); startClockTicking(); startNightWind(); }

  return {
    ensure: ensureAudioContext, setMuted: setMuted, startAmbience: startAmbience,
    hover: playHoverTick, click: playClick, pickup: playPickup, drawer: playDrawerSlide,
    keyTurn: playKeyTurn, dial: playDialTurn, beep: playKeypadBeep, buzz: playWrongBuzz,
    clunk: playLockClunk, chime: playChimeHour, crank: playCrankRatchet, gear: playGearSeat,
    lens: playLensFit, page: playPageTurn, hint: playHintBell,
    dawn: playDawnChord, secret: playSecretChord
  };
})();
