// App screens: hovering four of the phones plays a short UI demo on the screen, like a screen recording.
// control: taps 빛 → 온도 → 소리 and shows each detail screen / light: brightness slider drag /
// sound: volume drag + sound choice recolours the wave / temperature: 머리 → 등 → 허리 → 다리 in turn.
(function () {
  if (!matchMedia("(hover: hover)").matches) return;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const A = "./assets/showing/";
  const SRC = { control: "control.webp?v=icons", light: "light.webp?v=icons", sound: "sound.webp?v=icons", temperature: "temperature.webp?v=icons", tempBase: "temperature-base.webp?v=1", all: "sound-all.webp?v=icons", nature: "sound-nature.webp?v=icons" };
  const imgs = {};
  const img = (k) => imgs[k] || (imgs[k] = Object.assign(new Image(), { src: A + SRC[k], decoding: "async" }));
  const fontsReady = document.fonts ? Promise.all([document.fonts.load('400 60px "Bruno Ace"'), document.fonts.load("400 20px Pretendard")]).catch(() => {}) : Promise.resolve();

  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const sm = (v) => v * v * (3 - 2 * v);
  // keyframes [[t, v], ...] with smooth easing between
  const key = (t, ks) => {
    if (t <= ks[0][0]) return ks[0][1];
    for (let i = 1; i < ks.length; i++) if (t <= ks[i][0]) {
      const [t0, v0] = ks[i - 1], [t1, v1] = ks[i];
      return v0 + (v1 - v0) * sm((t - t0) / (t1 - t0));
    }
    return ks[ks.length - 1][1];
  };
  const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h); };
  const patch = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
  const txt = (c, s, x, y, font, col, align = "center") => { c.font = font; c.fillStyle = col; c.textAlign = align; c.textBaseline = "alphabetic"; c.fillText(s, x, y); };
  const finger = (c, x, y, a, press) => {
    if (a <= 0) return;
    c.save(); c.globalAlpha = a;
    const r = 30 * (1 - press * .18);
    c.fillStyle = "rgba(255,255,255,.2)"; c.strokeStyle = "rgba(255,255,255,.7)"; c.lineWidth = 2.5;
    c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); c.stroke();
    if (press > 0) { c.globalAlpha = a * (1 - press); c.beginPath(); c.arc(x, y, r + press * 46, 0, Math.PI * 2); c.stroke(); }
    c.restore();
  };
  const tap = (t, at) => (t >= at && t < at + .45 ? (t - at) / .45 : 0);

  // ---------- LIGHT: drag the brightness slider; number, arc and room glow follow ----------
  function light(c, t) {
    const T = 7.4; t %= T;
    const v = key(t, [[0, .2], [.7, .2], [2.3, .88], [3.2, .88], [4.6, .42], [5.4, .42], [6.8, .2], [T, .2]]);
    c.drawImage(img("light"), 0, 0, 860, 1864);
    patch(c, 230, 640, 400, 135, "#070708");
    txt(c, Math.round(v * 100) + "%", 430, 755, '400 139px "Bruno Ace"', "#f4f5ee");
    // arc and the light it throws grow with the value
    c.save(); c.globalCompositeOperation = "lighter";
    c.globalAlpha = clamp((v - .2) * 1.4); c.drawImage(img("light"), 100, 960, 660, 190, 100, 960, 660, 190);
    const g = c.createRadialGradient(430, 1060, 10, 430, 1060, 640);
    g.addColorStop(0, `rgba(255,236,214,${.42 * v})`); g.addColorStop(.35, `rgba(200,186,255,${.16 * v})`); g.addColorStop(1, "rgba(0,0,0,0)");
    c.globalAlpha = 1; c.fillStyle = g; c.fillRect(0, 300, 860, 1300);
    c.restore();
    if (v < .2) { c.fillStyle = `rgba(0,0,0,${(.2 - v) * 2})`; c.fillRect(0, 960, 860, 200); }
    // slider
    patch(c, 60, 1306, 740, 56, "#070708");
    const x0 = 86, x1 = 772, kx = x0 + (x1 - x0) * v;
    rr(c, x0, 1331, x1 - x0, 6, 3); c.fillStyle = "rgba(255,255,255,.16)"; c.fill();
    const fg = c.createLinearGradient(x0, 0, kx, 0); fg.addColorStop(0, "#6f66a8"); fg.addColorStop(1, "#e9e5ff");
    rr(c, x0, 1331, kx - x0, 6, 3); c.fillStyle = fg; c.fill();
    c.save(); c.shadowColor = "rgba(220,210,255,.8)"; c.shadowBlur = 18; c.fillStyle = "#fff"; c.beginPath(); c.arc(kx, 1334, 17, 0, Math.PI * 2); c.fill(); c.restore();
    const fa = key(t, [[0, 0], [.4, 1], [6.9, 1], [7.2, 0]]);
    finger(c, kx, 1334, fa, t > .7 && t < 6.8 ? .25 : 0);
  }

  // ---------- SOUND: drag volume, then pick sounds; the wave takes each sound's colour ----------
  const SOUNDS = [["화이트 노이즈", [214, 208, 255]], ["핑크 노이즈", [255, 150, 200]], ["ASMR", [130, 214, 255]]];
  const CHIPS = [[29, 836, 157], [198, 836, 140], [350, 836, 122]];
  let waveMask = null, waveTint = null;
  function sound(c, t) {
    const T = 9.6; t %= T;
    const v = key(t, [[0, .6], [.6, .6], [1.9, .86], [2.5, .86], [3.4, .42], [3.8, .42], [9.0, .42], [9.5, .6], [T, .6]]);
    const taps = [4.5, 6.3, 8.1];
    const sel = t < taps[0] ? 0 : t < taps[1] ? 1 : t < taps[2] ? 2 : 0;
    const prev = t < taps[0] ? 0 : t < taps[1] ? 0 : t < taps[2] ? 1 : 2;
    const last = t < taps[0] ? -9 : t < taps[1] ? taps[0] : t < taps[2] ? taps[1] : taps[2];
    const mix = clamp((t - last) / .6);
    const col = SOUNDS[prev][1].map((p, i) => Math.round(p + (SOUNDS[sel][1][i] - p) * sm(mix)));
    const css = (a) => `rgba(${col[0]},${col[1]},${col[2]},${a})`;
    c.drawImage(img("sound"), 0, 0, 504, 1142);
    // wave recolour + living strands
    // tint only the wave itself: a luminance mask of the original wave, filled with the sound colour
    if (!waveMask) {
      waveMask = document.createElement("canvas"); waveMask.width = 504; waveMask.height = 150;
      const m = waveMask.getContext("2d"); m.drawImage(img("sound"), 0, 515, 504, 150, 0, 0, 504, 150);
      const d = m.getImageData(0, 0, 504, 150), p = d.data;
      for (let q = 0; q < p.length; q += 4) { const L = (p[q] * .3 + p[q + 1] * .59 + p[q + 2] * .11) / 255; p[q] = p[q + 1] = p[q + 2] = 255; p[q + 3] = Math.round(255 * clamp((L - .07) * 1.35)); }
      m.putImageData(d, 0, 0); waveTint = document.createElement("canvas"); waveTint.width = 504; waveTint.height = 150;
    }
    const wt = waveTint.getContext("2d"); wt.globalCompositeOperation = "source-over"; wt.clearRect(0, 0, 504, 150);
    wt.drawImage(waveMask, 0, 0); wt.globalCompositeOperation = "source-in";
    const wg = wt.createLinearGradient(0, 0, 504, 0); wg.addColorStop(0, css(1)); wg.addColorStop(.6, "rgba(255,255,255,1)"); wg.addColorStop(1, css(1));
    wt.fillStyle = css(1); wt.fillRect(0, 0, 504, 150); wt.globalAlpha = .35; wt.fillStyle = wg; wt.fillRect(0, 0, 504, 150); wt.globalAlpha = 1;
    patch(c, 0, 515, 504, 150, "#0b0e0e"); c.drawImage(waveTint, 0, 515);
    c.save(); c.globalCompositeOperation = "lighter"; c.lineWidth = 1.4;
    for (let k = 0; k < 7; k++) {
      c.strokeStyle = css(.22 + .05 * (k % 3)); c.beginPath();
      for (let x = 0; x <= 504; x += 4) {
        const env = .12 + Math.exp(-Math.pow((x - 330) / 60, 2)) * .9 + Math.exp(-Math.pow((x - 220) / 50, 2)) * .35;
        const y = 590 + Math.sin(x * .045 + t * (2.2 + k * .35) + k) * env * (20 + 30 * v) * (.5 + .5 * Math.sin(t * 1.3 + k));
        x ? c.lineTo(x, y) : c.moveTo(x, y);
      }
      c.stroke();
    }
    c.restore();
    // number
    patch(c, 150, 400, 200, 66, "#0b0e0e");
    txt(c, Math.round(v * 100) + "%", 250, 456, '400 62px "Bruno Ace"', "#f4f5ee");
    // status line
    patch(c, 120, 686, 264, 26, "#0b0e0e");
    c.font = "400 15px Pretendard"; const label = SOUNDS[sel][0] + " · 재생 중"; const tw = c.measureText(label).width;
    c.fillStyle = css(1); c.beginPath(); c.arc(250 - tw / 2 - 8, 700, 5, 0, Math.PI * 2); c.fill();
    txt(c, label, 250 + 6, 706, "400 15px Pretendard", "#c9c9d2");
    // chips
    patch(c, 26, 832, 452, 52, "#0d0e10");
    CHIPS.forEach(([x, y, w], i) => {
      const on = i === sel;
      rr(c, x, y, w, 43, 21.5); c.fillStyle = on ? "rgba(122,104,206,.42)" : "rgba(255,255,255,.06)"; c.fill();
      c.strokeStyle = on ? "rgba(196,184,255,.35)" : "rgba(255,255,255,.06)"; c.lineWidth = 1; c.stroke();
      if (on) { c.fillStyle = css(1); c.beginPath(); c.arc(x + 20, y + 21.5, 4.5, 0, Math.PI * 2); c.fill(); }
      txt(c, SOUNDS[i][0], x + w / 2 + (on ? 8 : 0), y + 27, "400 15px Pretendard", on ? "#ffffff" : "#c9c9d2");
    });
    // volume slider + percentage
    patch(c, 78, 912, 400, 38, "#0b0d0d");
    const x0 = 84, x1 = 413, kx = x0 + (x1 - x0) * v;
    rr(c, x0, 928, x1 - x0, 4, 2); c.fillStyle = "rgba(255,255,255,.2)"; c.fill();
    rr(c, x0, 928, kx - x0, 4, 2); c.fillStyle = "#cfc7ff"; c.fill();
    c.fillStyle = "#fff"; c.beginPath(); c.arc(kx, 930, 12, 0, Math.PI * 2); c.fill();
    txt(c, Math.round(v * 100) + "%", 461, 936, "400 14px Pretendard", "#d4d4dc", "right");
    // finger: knob → 핑크 → ASMR → 화이트 → knob
    const chipC = (i) => [CHIPS[i][0] + CHIPS[i][2] / 2, 857];
    let fx, fy, pr = 0;
    if (t < 3.9) { fx = kx; fy = 930; pr = t > .6 && t < 3.6 ? .25 : 0; }
    else {
      const path = [[3.9, [kx, 930]], [4.5, chipC(1)], [6.3, chipC(2)], [8.1, chipC(0)], [9.2, [x0 + (x1 - x0) * .42, 930]]];
      let i = 1; while (i < path.length - 1 && t > path[i][0]) i++;
      const [ta, pa] = path[i - 1], [tb, pb] = path[i]; const k = sm(clamp((t - ta) / Math.min(.55, tb - ta)));
      fx = pa[0] + (pb[0] - pa[0]) * k; fy = pa[1] + (pb[1] - pa[1]) * k;
      pr = Math.max(tap(t, 4.5), tap(t, 6.3), tap(t, 8.1)); if (t > 9.2) pr = .25;
    }
    finger(c, fx, fy, key(t, [[0, 0], [.4, 1], [9.2, 1], [T, 1]]), pr);
  }

  // ---------- TEMPERATURE: 머리 → 등 → 허리 → 다리, each lit in turn ----------
  const ZONES = [["머리", 24, 521, 560], ["등", 27, 676, 720], ["허리", 29, 823, 874], ["다리", 28, 975, 985]];
  function temperature(c, t) {
    const T = 8.8, S = T / 4; t %= T;
    const i = Math.floor(t / S), lt = t - i * S, k = sm(clamp(lt / .55));
    const pi = (i + 3) % 4;
    c.drawImage(img("tempBase"), 0, 0, 860, 1864);
    // bed glow travels to the active zone
    const gy = ZONES[pi][3] + (ZONES[i][3] - ZONES[pi][3]) * k;
    c.save(); c.globalCompositeOperation = "screen";
    c.translate(282, gy); c.scale(1, .42);
    const g = c.createRadialGradient(0, 0, 4, 0, 0, 150);
    g.addColorStop(0, "rgba(206,190,255,.75)"); g.addColorStop(.45, "rgba(150,128,240,.35)"); g.addColorStop(1, "rgba(120,100,220,0)");
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, 150, 0, Math.PI * 2); c.fill(); c.restore();
    // labels
    patch(c, 596, 505, 264, 575, "#070708");
    ZONES.forEach(([n, v, top], j) => {
      const on = j === i ? k : j === pi ? 1 - k : 0;
      const lc = `rgb(${154 + 50 * on},${154 + 36 * on},${163 + 92 * on})`;
      const vc = `rgb(${244 - 28 * on},${245 - 35 * on},${238 + 17 * on})`;
      txt(c, n, 602, top + 19, "400 22px Pretendard", lc, "left");
      txt(c, v + "°", 600, top + 92, '400 54px "Bruno Ace"', vc, "left");
    });
    const dy = ZONES[pi][2] + 50 + (ZONES[i][2] - ZONES[pi][2]) * k;
    c.save(); c.shadowColor = "rgba(210,200,255,.9)"; c.shadowBlur = 12; c.fillStyle = "#e9e5ff";
    c.beginPath(); c.arc(500, dy, 7, 0, Math.PI * 2); c.fill(); c.restore();
    // bottom readout
    patch(c, 104, 1240, 260, 56, "#070708");
    txt(c, ZONES[i][0] + " 온도", 110, 1284, "400 37px Pretendard", "#f4f5ee", "left");
    patch(c, 290, 1392, 300, 108, "#070708");
    c.save(); c.globalAlpha = .35 + .65 * k; txt(c, ZONES[i][1] + "°", 430, 1486, '400 114px "Bruno Ace"', "#f4f5ee"); c.restore();
    // finger taps each label
    finger(c, 652, ZONES[i][2] + 48, clamp(lt / .25) * clamp((S - lt) / .25) , tap(lt, .15));
  }

  // ---------- CONTROL: tap 빛 → detail, back; 온도 → detail, back; 소리 → detail, back ----------
  const CARDS = [[56, 464, 748, 470, img.bind(null, "light"), [430, 700]], [56, 960, 360, 412, img.bind(null, "temperature"), [236, 1166]], [442, 960, 362, 412, img.bind(null, "sound"), [622, 1166]]];
  function control(c, t) {
    const T = 10.4; t %= T;
    const seg = [[.9, 2.9], [4.1, 6.1], [7.3, 9.3]];
    c.drawImage(img("control"), 0, 0, 860, 1864);
    let fx = 430, fy = 1500, fa = clamp(t / .4) * clamp((T - t) / .4), pr = 0, shown = null, p = 0;
    for (let s = 0; s < 3; s++) {
      const [tin, tout] = seg[s], card = CARDS[s];
      const pt = tap(t, tin - .25);
      if (pt > 0) { pr = pt; rr(c, card[0], card[1], card[2], card[3], 56); c.fillStyle = `rgba(255,255,255,${.1 * Math.sin(pt * Math.PI)})`; c.fill(); }
      if (t >= tin && t < tout + .5) { shown = card; p = t < tin + .5 ? sm((t - tin) / .5) : t > tout ? 1 - sm((t - tout) / .5) : 1; }
    }
    // finger route between cards
    const route = [[0, [430, 1500]], [.65, CARDS[0][5]], [1.0, CARDS[0][5]], [3.6, CARDS[1][5]], [4.2, CARDS[1][5]], [6.8, CARDS[2][5]], [7.4, CARDS[2][5]], [T, [430, 1500]]];
    let i = 1; while (i < route.length - 1 && t > route[i][0]) i++;
    const [ta, pa] = route[i - 1], [tb, pb] = route[i]; const k = sm(clamp((t - ta) / Math.min(.6, tb - ta)));
    fx = pa[0] + (pb[0] - pa[0]) * k; fy = pa[1] + (pb[1] - pa[1]) * k;
    if (shown && p > 0) {
      c.fillStyle = `rgba(0,0,0,${.55 * p})`; c.fillRect(0, 0, 860, 1864);
      const im = shown[4](); const x = 860 * (1 - p);
      const s = Math.max(860 / im.naturalWidth, 1864 / im.naturalHeight), w = im.naturalWidth * s, h = im.naturalHeight * s;
      c.save(); c.shadowColor = "rgba(0,0,0,.6)"; c.shadowBlur = 40;
      c.drawImage(im, x + (860 - w) / 2, (1864 - h) / 2, w, h); c.restore();
      fa *= 1 - p;
    }
    finger(c, fx, fy, fa, pr);
  }

  // ---------- SOUND LISTS: tap tracks in turn; 재생 중, the pause button and 미리 듣는 중 follow ----------
  const LISTS = { all: ["화이트 노이즈", "핑크 노이즈", "창가의 빗소리", "잔잔한 파도", "종이 넘기는 소리"], nature: ["창가의 빗소리", "잔잔한 파도", "밤의 바람", "새벽 숲"] };
  const ROW0 = 674, PITCH = 158, BG = "#070708";
  const parts = {};
  const part = (key, x, y, w, h) => {
    const id = key + x + "_" + y;
    if (!parts[id]) { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; cv.getContext("2d").drawImage(img(key), x, y, w, h, 0, 0, w, h); parts[id] = cv; }
    return parts[id];
  };
  // one list screen with row `a` fading out and row `b` fading in as the playing track (k: 0→1)
  function listScreen(c, key, a, b, k) {
    const names = LISTS[key];
    c.drawImage(img(key), 0, 0, 860, 1864);
    const pause = part(key, 712, 626, 96, 96), play = part(key, 712, 784, 96, 96), label = part(key, 570, 652, 120, 26);
    names.forEach((_, r) => {
      const on = r === b ? k : r === a ? 1 - k : 0, cy = ROW0 + r * PITCH;
      // thumbnail with its selected ring
      const th = part(key, 58, 624 + r * PITCH, 140, 98);
      patch(c, 52, cy - 56, 152, 112, BG);
      c.save(); rr(c, 55, cy - 52, 146, 104, 18); c.clip(); c.drawImage(th, 58, cy - 50); c.restore();
      rr(c, 56, cy - 51, 144, 102, 17); c.lineWidth = 2;
      c.strokeStyle = `rgba(${150 + 70 * on},${150 + 60 * on},${170 + 80 * on},${.22 + .6 * on})`; c.stroke();
      // button + label
      patch(c, 708, cy - 48, 104, 98, BG);
      c.globalAlpha = 1 - on; c.drawImage(play, 712, cy - 48); c.globalAlpha = on; c.drawImage(pause, 712, cy - 48);
      c.globalAlpha = 1;
      if (r === 0) patch(c, 586, 654, 104, 22, BG), patch(c, 573, 661, 18, 17, BG);
      if (on > 0) { c.globalAlpha = on; c.drawImage(label, 570, cy - 22); c.globalAlpha = 1; }
    });
    // bottom "미리 듣는 중"
    const cur = k < .5 ? a : b, fade = Math.abs(k - .5) * 2;
    patch(c, 50, 1468, 98, 98, BG); patch(c, 160, 1506, 560, 52, BG);
    c.save(); c.globalAlpha = .25 + .75 * fade;
    rr(c, 55, 1473, 87, 87, 14); c.save(); c.clip(); c.drawImage(img(key), 58, 624 + cur * PITCH, 140, 98, 40, 1473, 122, 87); c.restore();
    c.strokeStyle = "rgba(220,210,250,.75)"; c.lineWidth = 2; c.stroke();
    txt(c, names[cur], 166, 1548, "500 36px Pretendard", "#f4f5ee", "left"); c.restore();
  }
  const tapRow = (r) => [760, ROW0 + r * PITCH];
  function listDemo(c, t, key, steps, T) {
    // steps: [time, row] — the tapped row becomes the playing one
    t %= T;
    let a = steps[steps.length - 1][1], b = a, k = 1;
    for (const [at, r] of steps) if (t >= at) { a = b; b = r; k = at === 0 ? 1 : clamp((t - at) / .5); }
    // previous row for the first step comes from the last
    listScreen(c, key, a, b, sm(k));
    return t;
  }
  function soundNature(c, t) {
    const T = 8.4, steps = [[0, 0], [1.2, 1], [3.0, 2], [4.8, 3], [6.6, 0]];
    t = listDemo(c, t, "nature", steps, T);
    fingerRoute(c, t, T, steps.slice(1).map(([at, r]) => [at, tapRow(r)]));
  }
  function soundAll(c, t) {
    const T = 12.6;
    // 0–6.6 on 전체, tap 자연 at 6.4 → nature list, tap 전체 at 10 → back
    const toNature = clamp((t % T - 6.4) / .5) * (1 - clamp((t % T - 10.0) / .5));
    const tt = t % T;
    if (toNature < 1) listDemo(c, tt < 10 ? tt : tt, "all", [[0, 0], [1.2, 1], [3.0, 4], [4.8, 2], [9.0, 3], [11.6, 0]], T);
    if (toNature > 0) {
      c.save(); c.globalAlpha = sm(toNature);
      listDemo(c, tt, "nature", [[0, 0], [8.2, 1]], T);
      c.restore();
    }
    fingerRoute(c, tt, T, [[1.2, tapRow(1)], [3.0, tapRow(4)], [4.8, tapRow(2)], [6.4, [522, 502]], [8.2, tapRow(1)], [10.0, [149, 502]], [11.6, tapRow(0)]]);
  }
  // finger glides to each target, taps at the given time
  function fingerRoute(c, t, T, taps) {
    const pts = [[0, [600, 1790]], ...taps.flatMap(([at, p]) => [[at - .55, p], [at + .2, p]]), [T, [600, 1790]]];
    let i = 1; while (i < pts.length - 1 && t > pts[i][0]) i++;
    const [ta, pa] = pts[i - 1], [tb, pb] = pts[i]; const q = sm(clamp((t - ta) / Math.min(.55, Math.max(.01, tb - ta))));
    const x = pa[0] + (pb[0] - pa[0]) * q, y = pa[1] + (pb[1] - pa[1]) * q;
    let pr = 0; for (const [at] of taps) pr = Math.max(pr, tap(t, at - .1));
    finger(c, x, y, clamp(t / .4) * clamp((taps[taps.length - 1][0] + .9 - t) / .4), pr);
  }

  const DEMOS = { light: [light, 860, 1864], sound: [sound, 504, 1142], temperature: [temperature, 860, 1864], control: [control, 860, 1864], "sound-all": [soundAll, 860, 1864], "sound-nature": [soundNature, 860, 1864] };
  window.__screenDemos = DEMOS;
  document.querySelectorAll(".phone-grid .phone").forEach((fig) => {
    const name = Object.keys(DEMOS).find((n) => fig.classList.contains(n));
    if (!name) return;
    const btn = fig.querySelector(".phone-trigger"), disp = fig.querySelector(".phone-display");
    if (!btn || !disp) return;
    const [draw, W, H] = DEMOS[name];
    let cv = null, ctx = null, raf = 0, t0 = 0, on = false;
    const loop = (now) => {
      raf = 0; if (!cv) return;
      draw(ctx, (now - t0) / 1000);
      if (on || parseFloat(getComputedStyle(cv).opacity) > .01) raf = requestAnimationFrame(loop);
    };
    btn.addEventListener("pointerenter", (e) => {
      if (e.pointerType !== "mouse" || reduce.matches) return;
      on = true;
      const need = name === "control" ? ["control", "light", "temperature", "sound"] : name === "sound-all" ? ["all", "nature"] : name === "sound-nature" ? ["nature"] : [name === "temperature" ? "tempBase" : name];
      Promise.all([fontsReady, ...need.map((k) => img(k).decode().catch(() => {}))]).then(() => {
        if (!on) return;
        if (!cv) { cv = document.createElement("canvas"); cv.className = "screen-demo"; cv.width = W; cv.height = H; ctx = cv.getContext("2d"); disp.append(cv); }
        t0 = performance.now(); draw(ctx, 0);
        requestAnimationFrame(() => cv.classList.add("is-on"));
        if (!raf) raf = requestAnimationFrame(loop);
      });
    });
    btn.addEventListener("pointerleave", () => { on = false; cv?.classList.remove("is-on"); if (!raf && cv) raf = requestAnimationFrame(loop); });
  });
})();
