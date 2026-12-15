// Sound scenes: a split screen above the sound-select screens that loops through six sounds by itself;
// the left panel shows the app (that track playing) and the right panel plays that track's photo as moving footage.
(function () {
  const sec = document.querySelector(".sound-scenes");
  if (!sec) return;
  const A = "./assets/showing/";
  const TRACKS = [
    ["화이트 노이즈", "일정한 소리로 주변 소음을 덮어요.", "all", 0, "#26243a", white],
    ["핑크 노이즈", "낮은 음이 더 부드럽게 들려요.", "all", 1, "#3a2236", pink],
    ["창가의 빗소리", "창문 너머로 잔잔하게 내리는 비", "nature", 0, "#1b2332", rain],
    ["잔잔한 파도", "느리게 밀려왔다 멀어지는 파도", "nature", 1, "#16203a", waves],
    ["밤의 바람", "나뭇잎 사이를 흐르는 가벼운 바람", "nature", 2, "#2a2838", wind],
    ["새벽 숲", "멀리서 들리는 이른 아침의 숲", "nature", 3, "#182822", forest],
  ];
  const imgs = { all: new Image(), nature: new Image() };
  imgs.all.src = A + "sound-all.webp?v=icons"; imgs.nature.src = A + "sound-nature.webp?v=icons";
  const left = sec.querySelector(".ss-left"), screen = sec.querySelector(".ss-screen"), vid = sec.querySelector(".ss-video"),
    cap = sec.querySelector(".ss-cap"), list = sec.querySelector(".ss-list");
  const sc = screen.getContext("2d"), vc = vid.getContext("2d");
  TRACKS.forEach(([n], i) => { const li = document.createElement("li"); li.innerHTML = `<span>${String(i + 1).padStart(2, "0")}</span>${n}`; list.append(li); });
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), sm = (v) => v * v * (3 - 2 * v);
  const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h); };

  // ---------- app screen: same list as the 소리 선택 screens, with the chosen row playing ----------
  const ROW0 = 674, PITCH = 158, BG = "#070708", parts = {};
  const part = (key, x, y, w, h) => { const id = key + x + "_" + y; if (!parts[id]) { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; cv.getContext("2d").drawImage(imgs[key], x, y, w, h, 0, 0, w, h); parts[id] = cv; } return parts[id]; };
  const NAMES = { all: ["화이트 노이즈", "핑크 노이즈", "창가의 빗소리", "잔잔한 파도", "종이 넘기는 소리"], nature: ["창가의 빗소리", "잔잔한 파도", "밤의 바람", "새벽 숲"] };
  function listScreen(c, key, row) {
    c.drawImage(imgs[key], 0, 0, 860, 1864);
    const pause = part(key, 712, 626, 96, 96), play = part(key, 712, 784, 96, 96), label = part(key, 570, 652, 120, 26);
    NAMES[key].forEach((_, r) => {
      const on = r === row ? 1 : 0, cy = ROW0 + r * PITCH;
      const th = part(key, 58, 624 + r * PITCH, 140, 98);
      c.fillStyle = BG; c.fillRect(52, cy - 56, 152, 112);
      c.save(); rr(c, 55, cy - 52, 146, 104, 18); c.clip(); c.drawImage(th, 58, cy - 50); c.restore();
      rr(c, 56, cy - 51, 144, 102, 17); c.lineWidth = 2; c.strokeStyle = on ? "rgba(220,210,250,.82)" : "rgba(150,150,170,.22)"; c.stroke();
      c.fillStyle = BG; c.fillRect(708, cy - 48, 104, 98); c.drawImage(on ? pause : play, 712, cy - 48);
      if (r === 0) { c.fillRect(586, 654, 104, 22); c.fillRect(573, 661, 18, 17); }
      if (on) c.drawImage(label, 570, cy - 22);
    });
    c.fillStyle = BG; c.fillRect(50, 1468, 98, 98); c.fillRect(160, 1506, 560, 52);
    rr(c, 55, 1473, 87, 87, 14); c.save(); c.clip(); c.drawImage(imgs[key], 58, 624 + row * PITCH, 140, 98, 40, 1473, 122, 87); c.restore();
    c.strokeStyle = "rgba(220,210,250,.75)"; c.lineWidth = 2; c.stroke();
    c.font = "500 36px Pretendard"; c.fillStyle = "#f4f5ee"; c.textAlign = "left"; c.fillText(NAMES[key][row], 166, 1548);
  }

  // ---------- sound "footage": each track's photo, brought to life with its own motion ----------
  let W = 0, H = 0, seed = 1;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const plate = {}; ["white", "pink", "rain", "waves", "wind", "forest"].forEach((n) => { plate[n] = new Image(); plate[n].src = A + "scene-" + n + ".jpg?v=2"; });
  const grainC = document.createElement("canvas"); grainC.width = 180; grainC.height = 180;
  function grain(c, a) {
    const g = grainC.getContext("2d"), d = g.createImageData(180, 180);
    for (let i = 0; i < d.data.length; i += 4) { const v = 128 + (Math.random() - .5) * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
    g.putImageData(d, 0, 0); c.save(); c.globalAlpha = a; c.globalCompositeOperation = "overlay";
    for (let y = 0; y < H; y += 360) for (let x = 0; x < W; x += 360) c.drawImage(grainC, x, y, 360, 360);
    c.restore();
  }
  // cover-fit the plate with a slow push-in; warp(y) → horizontal shift per strip, sway(y) → extra shift
  function base(c, n, t, zoom, fx, fy, warp) {
    const im = plate[n]; if (!im.complete || !im.naturalWidth) { c.fillStyle = "#0b0a12"; c.fillRect(0, 0, W, H); return; }
    const s = Math.max(W / im.naturalWidth, H / im.naturalHeight) * zoom, w = im.naturalWidth * s, h = im.naturalHeight * s;
    const ox = (W - w) * fx, oy = (H - h) * fy;
    c.imageSmoothingQuality = "high";
    if (!warp) { c.drawImage(im, ox, oy, w, h); return; }
    // gentle liquid motion: a few soft, overlapping bands instead of thin strips
    c.drawImage(im, ox, oy, w, h);
    const bands = 6;
    for (let b = 0; b < bands; b++) {
      const y0 = H * b / bands - H * .08, bh = H / bands + H * .16, dx = warp((b + .5) / bands, t);
      c.save(); const g = c.createLinearGradient(0, y0, 0, y0 + bh); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(.5, "rgba(0,0,0,1)"); g.addColorStop(1, "rgba(0,0,0,0)");
      c.beginPath(); c.rect(0, y0, W, bh); c.clip(); c.globalAlpha = .4; c.drawImage(im, ox + dx * .8, oy, w, h); c.restore();
    }
  }
  const vign = (c) => { const g = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .3, W / 2, H / 2, Math.max(W, H) * .75); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,.45)"); c.fillStyle = g; c.fillRect(0, 0, W, H); };
  const glow = (c, x, y, r, col) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };
  const Z = (t, a = .08, sp = .09) => 1.14 + a * Math.sin(t * sp * 6.283);
  function white(c, t) {
    base(c, "white", t, Z(t), .55 + .05 * Math.sin(t * .2), .5, (y, t) => Math.sin(y * 9 + t * 1.3) * 7 + Math.sin(y * 23 - t * 2.1) * 2.5);
    seed = 4; c.fillStyle = "#fff";
    for (let i = 0; i < 90; i++) { const x = (rnd() * W + t * (8 + rnd() * 30)) % W, y = (rnd() * H - t * (4 + rnd() * 10) + H * 4) % H, a = .25 + .55 * Math.abs(Math.sin(t * (1 + rnd() * 3) + i)); c.globalAlpha = a * .7; c.fillRect(x, y, 1.6, 1.6); }
    c.globalAlpha = 1; grain(c, .1); vign(c);
  }
  function pink(c, t) {
    base(c, "pink", t, Z(t, .05), .5, .5 + .04 * Math.sin(t * .25), (y, t) => Math.sin(y * 5 - t * 1.1) * 16 + Math.sin(y * 13 + t * .7) * 5);
    c.save(); c.globalCompositeOperation = "screen"; const sy = ((t * .07) % 1.4 - .2) * H; const g = c.createLinearGradient(0, sy - 120, 0, sy + 120); g.addColorStop(0, "rgba(255,200,230,0)"); g.addColorStop(.5, "rgba(255,200,230,.12)"); g.addColorStop(1, "rgba(255,200,230,0)"); c.fillStyle = g; c.fillRect(0, sy - 120, W, 240); c.restore();
    grain(c, .08); vign(c);
  }
  let drops = null;
  function rain(c, t) {
    base(c, "rain", t, Z(t, .04), .45, .5);
    c.save(); c.globalCompositeOperation = "screen";
    seed = 31; for (let i = 0; i < 8; i++) { const x = W * (.45 + rnd() * .5), y = H * (.2 + rnd() * .5), r = W * (.03 + rnd() * .05); glow(c, x, y, r * (1 + .25 * Math.sin(t * (1 + rnd()) + i)), `rgba(${rnd() < .5 ? "255,200,255" : "190,190,255"},.18)`); }
    c.restore();
    if (!drops) { drops = []; seed = 5; for (let i = 0; i < 46; i++) drops.push({ x: rnd(), y: rnd(), r: 2 + rnd() * 5, v: rnd() < .35 ? .04 + rnd() * .12 : 0, p: rnd() }); }
    drops.forEach((d) => {
      const y = ((d.y + t * d.v) % 1.05) * H, x = d.x * W + Math.sin(t * .8 + d.p * 9) * (d.v ? 1.5 : 0);
      if (d.v) { c.strokeStyle = "rgba(220,225,255,.12)"; c.lineWidth = d.r * .7; c.beginPath(); c.moveTo(x, y - d.r * 8); c.lineTo(x, y); c.stroke(); }
      const g = c.createRadialGradient(x - d.r * .3, y - d.r * .3, 0, x, y, d.r); g.addColorStop(0, "rgba(255,255,255,.75)"); g.addColorStop(.35, "rgba(200,205,240,.25)"); g.addColorStop(1, "rgba(10,12,30,.35)");
      c.fillStyle = g; c.beginPath(); c.arc(x, y, d.r, 0, 7); c.fill();
    });
    c.strokeStyle = "rgba(210,220,255,.16)"; c.lineWidth = 1; seed = 8;
    for (let i = 0; i < 60; i++) { const x = rnd() * W, y = ((rnd() + t * (.9 + rnd() * .6)) % 1.2) * H - H * .1; c.beginPath(); c.moveTo(x, y); c.lineTo(x - 3, y + 30); c.stroke(); }
    grain(c, .08); vign(c);
  }
  function waves(c, t) {
    base(c, "waves", t, Z(t, .03), .5, .5, (y, t) => y > .5 ? Math.sin(y * 60 - t * 1.6) * (y - .5) * 22 + Math.sin(y * 17 + t * .9) * (y - .5) * 10 : 0);
    // moon path shimmer
    c.save(); c.globalCompositeOperation = "screen"; seed = 12;
    for (let i = 0; i < 70; i++) { const y = H * (.52 + rnd() * .4), x = W * (.5 + (rnd() - .5) * .14 * (1 + (y / H - .5) * 2)), w = 6 + rnd() * 26, a = Math.max(0, Math.sin(t * (2 + rnd() * 3) + i)); c.fillStyle = `rgba(235,225,255,${a * .22})`; c.fillRect(x - w / 2, y, w, 1); }
    // foam surge
    const s = (Math.sin(t * .55) + 1) / 2; const g = c.createLinearGradient(0, H * .72, 0, H); g.addColorStop(0, "rgba(220,215,255,0)"); g.addColorStop(.5, `rgba(220,215,255,${.05 + s * .08})`); g.addColorStop(1, "rgba(220,215,255,0)"); c.fillStyle = g; c.fillRect(0, H * .72 - s * 30, W, H * .3);
    c.restore(); grain(c, .08); vign(c);
  }
  function wind(c, t) {
    const k = (Math.sin(t * 1.4) * .035 + Math.sin(t * 3.1) * .01); c.save(); c.setTransform(1, 0, k, 1, -k * H, 0);
    base(c, "wind", t, Z(t, .03) * 1.06, .5, .55); c.restore();
    c.save(); c.globalCompositeOperation = "screen"; seed = 2;
    for (let i = 0; i < 40; i++) { const x = ((rnd() + t * (.04 + rnd() * .06)) % 1) * W, y = rnd() * H * .8 + Math.sin(t * 2 + i) * 14; c.fillStyle = "rgba(255,235,220,.35)"; c.fillRect(x, y, 2.4, 1.2); }
    const g = c.createLinearGradient(0, 0, W, 0), p = (t * .06) % 1.6 - .3;
    g.addColorStop(clamp(p - .2), "rgba(255,220,240,0)"); g.addColorStop(clamp(p), "rgba(255,220,240,.08)"); g.addColorStop(clamp(p + .2), "rgba(255,220,240,0)"); c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.restore(); grain(c, .08); vign(c);
  }
  function forest(c, t) {
    base(c, "forest", t, Z(t, .05, .04), .55, .5);
    c.save(); c.globalCompositeOperation = "screen";
    for (let i = 0; i < 3; i++) { const y = H * (.55 + i * .12), x = ((t * (10 + i * 6)) % (W * 2)) - W * .5; const g = c.createRadialGradient(x, y, 0, x, y, W * .6); g.addColorStop(0, `rgba(215,210,235,${.12 - i * .02})`); g.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = g; c.fillRect(0, 0, W, H); const x2 = x - W; c.fillStyle = g; c.save(); c.translate(-W, 0); c.fillRect(0, 0, W * 2, H); c.restore(); }
    for (let i = 0; i < 4; i++) { const a = .04 + .035 * Math.sin(t * .6 + i * 1.7); c.fillStyle = `rgba(255,245,230,${Math.max(0, a)})`; c.beginPath(); const x = W * (.52 + i * .06); c.moveTo(x, 0); c.lineTo(x + 40, 0); c.lineTo(x - 160 + i * 20, H); c.lineTo(x - 260 + i * 20, H); c.fill(); }
    seed = 6; for (let i = 0; i < 35; i++) { const x = (rnd() * W + Math.sin(t * .5 + i) * 20), y = (rnd() * H + t * (3 + rnd() * 6)) % H; c.fillStyle = `rgba(255,250,235,${.2 + .3 * Math.abs(Math.sin(t + i))})`; c.fillRect(x, y, 1.6, 1.6); }
    c.restore(); grain(c, .08); vign(c);
  }

  // ---------- state ----------
  let idx = -1, prev = 0, tChange = 0, inView = false, raf = 0;
  const buf = document.createElement("canvas"), bc = buf.getContext("2d");
  function setIdx(i) {
    if (i === idx) return; prev = idx < 0 ? i : idx; idx = i; tChange = performance.now();
    sec.dispatchEvent(new CustomEvent("ss-track", { detail: i }));
    const [n, d, , , col] = TRACKS[i];
    left.style.background = col;
    cap.classList.remove("in"); void cap.offsetWidth;
    cap.querySelector("b").textContent = n; cap.querySelector("p").textContent = d; cap.classList.add("in");
    [...list.children].forEach((li, j) => li.classList.toggle("on", j === i));
    if (imgs.all.complete && imgs.nature.complete) listScreen(sc, TRACKS[i][2], TRACKS[i][3]);
  }
  function size() { const r = vid.getBoundingClientRect(), s = Math.min(devicePixelRatio || 1, 1.5, 1300 / Math.max(r.width, 1)); W = Math.round(r.width * s); H = Math.round(r.height * s); vid.width = W; vid.height = H; buf.width = W; buf.height = H; trees = null; }
  function frame(now) {
    raf = 0; if (!inView) return; tick(now);
    const t = now / 1000, k = clamp((now - tChange) / 550);
    if (!W) size();
    const tt = t * 4;
    try { TRACKS[idx][5](vc, tt); } catch (e) { console.warn(e); }
    if (k < 1 && prev !== idx) { const sW = W, sH = H; TRACKS[prev][5](bc, tt); vc.save(); vc.globalAlpha = 1 - sm(k); vc.drawImage(buf, 0, 0); vc.restore(); }
    raf = requestAnimationFrame(frame);
  }
  // draw the previous video into buf with its own context
  // auto-advance every few seconds while the section is on screen; clicking a track jumps to it
  let STEP = 2000; let last = 0;
  function tick(now) { if (!last) last = now; if (now - last > STEP) { last = now; setIdx((idx + 1) % TRACKS.length); } }
  [...list.children].forEach((li, j) => { li.style.cursor = "pointer"; li.addEventListener("click", () => { setIdx(j); last = performance.now(); }); });
  addEventListener("resize", () => { size(); });
  new IntersectionObserver((es) => { inView = es[0].isIntersecting; if (inView && !raf) raf = requestAnimationFrame(frame); }).observe(sec);
  Promise.all([imgs.all.decode(), imgs.nature.decode(), document.fonts?.load("500 36px Pretendard")].map((p) => p && p.catch(() => {}))).then(() => { const i = idx < 0 ? 0 : idx; idx = -1; setIdx(i); });
  window.__soundScenes = { setIdx, TRACKS, get idx() { return idx; }, setStep(ms) { STEP = ms; last = performance.now(); } };
})();

// Sound for the Sound Scenes section: every track is synthesised live with Web Audio (no audio files).
(function () {
  const sec = document.querySelector(".sound-scenes"), btn = sec?.querySelector(".ss-sound");
  if (!sec || !btn || !window.AudioContext && !window.webkitAudioContext) { btn?.remove(); return; }
  let ctx, master, on = false, inView = false, cur = null, timers = [];
  const label = btn.querySelector("em");

  function noise(kind, secs = 6) {
    const n = ctx.sampleRate * secs, b = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = b.getChannelData(ch); let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, last = 0;
      for (let i = 0; i < n; i++) {
        const w = Math.random() * 2 - 1;
        if (kind === "white") d[i] = w * .5;
        else if (kind === "pink") {
          b0 = .99886 * b0 + w * .0555179; b1 = .99332 * b1 + w * .0750759; b2 = .969 * b2 + w * .153852;
          b3 = .8665 * b3 + w * .3104856; b4 = .55 * b4 + w * .5329522; b5 = -.7616 * b5 - w * .016898;
          d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * .5362) * .11; b6 = w * .115926;
        } else { last = (last + .02 * w) / 1.02; d[i] = last * 3.5; }
      }
    }
    return b;
  }
  let bufs;
  const src = (kind) => { const s = ctx.createBufferSource(); s.buffer = bufs[kind]; s.loop = true; s.loopStart = Math.random(); s.start(0, Math.random() * 5); return s; };
  const filt = (type, f, q = .7) => { const x = ctx.createBiquadFilter(); x.type = type; x.frequency.value = f; x.Q.value = q; return x; };
  const gain = (v) => { const g = ctx.createGain(); g.gain.value = v; return g; };
  const lfo = (hz, depth, target) => { const o = ctx.createOscillator(), g = gain(depth); o.frequency.value = hz; o.connect(g).connect(target); o.start(); return o; };
  const every = (fn, min, max) => { let id; const go = () => { fn(); id = setTimeout(go, min + Math.random() * (max - min)); timers.push(id); }; id = setTimeout(go, Math.random() * min); timers.push(id); };
  function blip(out, f, dur, vol, type = "bandpass") {
    const s = ctx.createBufferSource(), f1 = filt(type, f, 6), g = gain(0), t = ctx.currentTime;
    s.buffer = bufs.white; s.connect(f1).connect(g).connect(out);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    s.start(t, Math.random() * 5); s.stop(t + dur + .05);
  }
  function chirp(out) {
    const t0 = ctx.currentTime, n = 2 + Math.floor(Math.random() * 4), base = 2600 + Math.random() * 1600;
    for (let k = 0; k < n; k++) {
      const o = ctx.createOscillator(), g = gain(0), t = t0 + k * (.09 + Math.random() * .05), p = ctx.createStereoPanner?.();
      o.type = "sine"; o.frequency.setValueAtTime(base, t); o.frequency.exponentialRampToValueAtTime(base * (1.3 + Math.random() * .4), t + .06);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.08, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + .08);
      if (p) { p.pan.value = Math.random() * 1.6 - .8; o.connect(g).connect(p).connect(out); } else o.connect(g).connect(out);
      o.start(t); o.stop(t + .1);
    }
  }
  const BUILD = [
    (o) => { src("white").connect(filt("lowpass", 9000)).connect(gain(.45)).connect(o); },
    (o) => { src("pink").connect(filt("lowpass", 5000)).connect(gain(.55)).connect(o); },
    (o) => {
      src("pink").connect(filt("highpass", 500)).connect(filt("lowpass", 6500)).connect(gain(.55)).connect(o);
      src("brown").connect(filt("lowpass", 300)).connect(gain(.25)).connect(o);
      every(() => blip(o, 1800 + Math.random() * 3500, .03 + Math.random() * .05, .12 + Math.random() * .15), 25, 110);
    },
    (o) => {
      const g = gain(.5), lp = filt("lowpass", 700);
      src("brown").connect(lp).connect(g).connect(o);
      src("pink").connect(filt("bandpass", 1400, .5)).connect(gain(.12)).connect(g);
      lfo(.11, .3, g.gain); lfo(.11, 450, lp.frequency);
    },
    (o) => {
      const g = gain(.62), bp = filt("bandpass", 520, 1.1);
      src("pink").connect(bp).connect(g).connect(o);
      lfo(.07, 260, bp.frequency); lfo(.13, .28, g.gain);
      src("brown").connect(filt("lowpass", 250)).connect(gain(.15)).connect(o);
    },
    (o) => {
      src("pink").connect(filt("lowpass", 1100)).connect(gain(.34)).connect(o);
      src("pink").connect(filt("bandpass", 5200, 2)).connect(gain(.025)).connect(o);
      every(() => chirp(o), 900, 2800);
    },
  ];
  function play(i) {
    if (!ctx) return;
    const old = cur, t = ctx.currentTime;
    const out = gain(0); out.connect(master);
    timers.forEach(clearTimeout); timers = [];
    BUILD[i](out);
    out.gain.setValueAtTime(0, t); out.gain.linearRampToValueAtTime(1, t + .7);
    cur = out;
    if (old) { old.gain.cancelScheduledValues(t); old.gain.setValueAtTime(old.gain.value, t); old.gain.linearRampToValueAtTime(0, t + .6); setTimeout(() => old.disconnect(), 800); }
  }
  function level() {
    if (!ctx) return;
    const t = ctx.currentTime, v = on && inView ? .9 : 0;
    master.gain.cancelScheduledValues(t); master.gain.setValueAtTime(master.gain.value, t); master.gain.linearRampToValueAtTime(v, t + .5);
    if (on && inView) ctx.resume(); else setTimeout(() => { if (!(on && inView)) ctx.suspend(); }, 600);
  }
  btn.addEventListener("click", () => {
    on = !on;
    if (on && !ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = gain(0); master.connect(ctx.destination);
      bufs = { white: noise("white"), pink: noise("pink"), brown: noise("brown") };
      play(Math.max(0, window.__soundScenes?.idx ?? 0));
    }
    btn.setAttribute("aria-pressed", on); btn.setAttribute("aria-label", on ? "소리 끄기" : "소리 켜기");
    label.textContent = on ? "SOUND ON" : "SOUND OFF";
    window.__soundScenes?.setStep(2000);
    level();
  });
  sec.addEventListener("ss-track", (e) => { if (ctx) play(e.detail); });
  new IntersectionObserver((es) => { inView = es[0].isIntersecting; level(); }, { threshold: .25 }).observe(sec);
})();
