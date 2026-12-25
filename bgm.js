/* 背景音樂：即時合成的慵懶咖啡店 lo-fi，八小節一輪。原創，沒有用任何錄音檔。
   早上輕快、傍晚加鼓和旋律、打烊後只剩鋼琴和貝斯。 */
window.bgm = (() => {
  const F = m => 440 * 2 ** ((m - 69) / 12);
  const BARS = [ // [拍, 低音, 和弦]
    [[0, 41, [57, 60, 64, 67]]], [[0, 40, [55, 59, 62, 67]], [2, 45, [55, 61, 64, 70]]], [[0, 38, [53, 57, 60, 64]]], [[0, 43, [53, 57, 59, 64]]],
    [[0, 36, [52, 55, 59, 62]]], [[0, 45, [55, 59, 60, 64]]], [[0, 38, [53, 57, 60, 64]]], [[0, 43, [53, 57, 60, 62]]]];
  const MEL = [
    [[0, 1.5, 72], [0, 2, 76], [0, 3, 79], [1, 1, 76], [1, 2.5, 73], [1, 3.5, 76], [2, 0, 77], [2, 1.5, 76], [2, 2.5, 74], [2, 3.5, 72], [3, .5, 71], [3, 2, 74], [4, 0, 76], [4, 1.5, 79], [4, 3, 83], [5, .5, 81], [5, 2, 79], [5, 3, 76], [6, 0, 77], [6, 1.5, 76], [6, 3, 74], [7, .5, 72], [7, 2, 74]],
    [[0, 2, 69], [0, 2.5, 72], [1, 0, 74], [1, 2.5, 73], [2, .5, 72], [2, 2, 69], [3, 1.5, 71], [3, 2.5, 74], [4, 0, 67], [4, 2.5, 71], [5, .5, 72], [5, 2, 76], [6, 1, 74], [6, 2.5, 72], [7, 0, 69], [7, 1.5, 67]]];
  let ac, bus, wet, nb, next = 0, bar = 0, timer = 0, on = true, mood = 0;
  function setup(ctx, dest) {
    ac = ctx; bus = ac.createGain(); bus.gain.value = 0; const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 5200; bus.connect(lp); lp.connect(dest);
    const n = ac.sampleRate * 1.9 | 0, ir = ac.createBuffer(2, n, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3.2 }
    const cv = ac.createConvolver(); cv.buffer = ir; wet = ac.createGain(); wet.gain.value = .30; wet.connect(cv); cv.connect(bus);
    nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const env = (t, a, v, d) => { const g = ac.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0003, t + d); return g };
  const osc = (type, f, t, d, g) => { const o = ac.createOscillator(); o.type = type; o.frequency.value = f; o.connect(g); o.start(t); o.stop(t + d + .05); return o };
  function piano(m, t, v, d) { const g = env(t, .006, v, d), h = env(t, .003, v * .22, .35), p = ac.createStereoPanner ? ac.createStereoPanner() : ac.createGain(); if (p.pan) p.pan.value = (m - 62) / 40; osc('sine', F(m), t, d, g).detune.value = Math.random() * 6 - 3; osc('triangle', F(m), t, d, env2(t, v * .28, d * .6, p)); osc('sine', F(m) * 4, t, .4, h); g.connect(p); h.connect(p); p.connect(bus); p.connect(wet) }
  const env2 = (t, v, d, to) => { const g = env(t, .008, v, d); g.connect(to); return g };
  function bass(m, t, v, d) { const g = env(t, .012, v, d); osc('sine', F(m), t, d, g); osc('triangle', F(m), t, d, env2(t, v * .3, d * .5, bus)); g.connect(bus) }
  function bell(m, t, v) { const g = env(t, .004, v, 1.5), h = env(t, .002, v * .3, .5); osc('sine', F(m), t, 1.5, g); osc('sine', F(m) * 3.01, t, .5, h); g.connect(bus); h.connect(bus); g.connect(wet); h.connect(wet) }
  function hit(t, v, d, f, type) { const s = ac.createBufferSource(); s.buffer = nb; const q = ac.createBiquadFilter(); q.type = type; q.frequency.value = f; const g = env(t, .002, v, d); s.connect(q); q.connect(g); g.connect(bus); s.start(t, Math.random() * .7); s.stop(t + d + .05) }
  function kick(t, v) { const g = env(t, .003, v, .24), o = osc('sine', 105, t, .24, g); o.frequency.setValueAtTime(105, t); o.frequency.exponentialRampToValueAtTime(44, t + .13); g.connect(bus) }
  function play(b, t) { // 一小節
    const bpm = [80, 76, 66][mood], q = 60 / bpm, sw = x => { const i = Math.floor(x), f = x - i; return (i + (f === .5 ? .60 : f)) * q }, B = BARS[b % 8], hum = () => Math.random() * .012, round = Math.floor(b / 8);
    B.forEach(([s, lo, ch], i) => { const end = B[i + 1] ? B[i + 1][0] : 4; ch.forEach((m, j) => piano(m, t + sw(s) + j * .011 + hum(), .105 + Math.random() * .02, 2.3)); if (end - s > 2) { [ch[1], ch[2], ch[3]].forEach((m, j) => piano(m, t + sw(2.5) + j * .008 + hum(), .06, 1.3)); if (mood < 2 && b % 2) piano(ch[3], t + sw(3.5) + hum(), .045, .8) }
      bass(lo, t + sw(s) + hum(), .30, (end - s > 2 ? 1.5 : 1.0)); if (end - s > 2) { bass(lo + (b % 2 ? 7 : 0), t + sw(2.5), .18, .7); if (b % 4 === 3) bass(BARS[(b + 1) % 8][0][1] - 1, t + sw(3.5), .14, .35) } });
    if (mood < 2) { kick(t, .34); kick(t + sw(2.5), .24); if (b % 4 === 3) kick(t + sw(3.5), .15); for (const s of [1, 3]) { hit(t + s * q + .008, .10, .16, 1900, 'bandpass'); hit(t + s * q + .008, .035, .1, 6000, 'highpass') } for (let x = 0; x < 4; x += .5) if (mood === 1 || x % 1 === 0 || Math.random() < .5) hit(t + sw(x) + hum() * .5, x % 1 ? .016 : .028, .045, 8200, 'highpass') }
    if (round % 3 !== 2 && !(mood === 2 && round % 2)) for (const [mb, s, m] of MEL[round % 3]) if (mb === b % 8 && (mood < 2 || Math.random() < .75)) bell(m, t + sw(s) + hum(), mood === 2 ? .065 : .078);
    for (let i = 0; i < 4; i++) hit(t + Math.random() * 4 * q, .006 + Math.random() * .010, .012, 3500, 'highpass');
    return 4 * q;
  }
  function tick() { if (!ac || ac.state !== 'running') return; if (next < ac.currentTime) next = ac.currentTime + .08; while (next < ac.currentTime + .7) next += play(bar++, next) }
  const vol = () => bus && bus.gain.setTargetAtTime(on ? .72 : 0, ac.currentTime, .5);
  return { start(ctx, dest) { if (ac) return; setup(ctx, dest); vol(); tick(); timer = setInterval(tick, 200) }, set(v) { on = v; vol() }, get on() { return on }, mood(m) { mood = m }, /* 測試用 */ async render(sec, m) { const O = new OfflineAudioContext(2, sec * 44100, 44100); mood = m; setup(O, O.destination); bus.gain.value = .62; let t = .05, b = 0; while (t < sec - 3) t += play(b++, t); return O.startRendering() } };
})();
