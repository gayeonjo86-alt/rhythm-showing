const dialog = document.querySelector(".preview-dialog");
const previewTitle = dialog.querySelector("#preview-title");
const previewImage = dialog.querySelector(".preview-stage img");
const previewCounter = dialog.querySelector(".preview-counter");
const previousButton = dialog.querySelector(".preview-prev");
const nextButton = dialog.querySelector(".preview-next");
const previewGroups = new Map();
let group = [];
let position = 0;
let opener;

const triggers = [...document.querySelectorAll("[data-preview]")];
for (const trigger of triggers) {
  const name = trigger.dataset.previewGroup;
  if (!previewGroups.has(name)) previewGroups.set(name, []);
  previewGroups.get(name).push(trigger);
  trigger.addEventListener("click", () => openPreview(trigger));
}

function openPreview(trigger, source = trigger) {
  opener = source;
  group = previewGroups.get(trigger.dataset.previewGroup);
  position = group.indexOf(trigger);
  showPreview();
  dialog.showModal();
}

function showPreview() {
  const { preview, previewTitle: title, previewGroup } = group[position].dataset;
  previewTitle.textContent = title;
  if (previewImage.getAttribute("src") !== preview) previewImage.src = preview;
  previewImage.alt = title;
  previewImage.classList.toggle("gallery-tone", previewGroup === "gallery");
  previewImage.classList.toggle("wire-preview", previewGroup === "wire");
  previousButton.hidden = group.length === 1;
  nextButton.hidden = group.length === 1;
  previewCounter.textContent = group.length === 1 ? "" : `${position + 1} / ${group.length}`;
}

function move(direction) {
  position = (position + direction + group.length) % group.length;
  showPreview();
}

previousButton.addEventListener("click", () => move(-1));
nextButton.addEventListener("click", () => move(1));
dialog.addEventListener("keydown", (event) => {
  if (group.length < 2 || !["ArrowLeft", "ArrowRight"].includes(event.key)) return;
  event.preventDefault();
  move(event.key === "ArrowLeft" ? -1 : 1);
});
dialog.addEventListener("click", (event) => {
  if (event.target === dialog) dialog.close();
});
dialog.addEventListener("close", () => {
  opener?.focus({ preventScroll: true });
});

for (const button of document.querySelectorAll("[data-open]")) {
  const screen = document.querySelector(`.app-row .phone.${button.dataset.open} [data-preview]`);
  if (screen) button.addEventListener("click", () => openPreview(screen, button));
}

const motionVideos = [...document.querySelectorAll(".rhythm-motion")];
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");


const iconStudy = document.querySelector(".icon-study");
const iconChoices = [...iconStudy.querySelectorAll(".icon-select")];
const iconSpotlight = iconStudy.querySelector(".icon-spotlight");
const iconSpotlightRef = iconSpotlight.querySelector("use");
const iconStageLabel = iconStudy.querySelector(".icon-stage-label");
let iconIndex = 0;
let iconInterval = 0;
let iconInView = false;
let iconHovered = false;
let iconAnimation;

function spotlightIcon(index) {
  if (index === iconIndex) return;
  iconChoices[iconIndex].setAttribute("aria-pressed", "false");
  iconIndex = index;
  const choice = iconChoices[index];
  choice.setAttribute("aria-pressed", "true");
  iconSpotlightRef.setAttribute("href", choice.querySelector("use").getAttribute("href"));
  iconStageLabel.textContent = choice.textContent.trim();
  iconAnimation?.cancel();
  if (!reduceMotion.matches) {
    iconAnimation = iconSpotlight.animate(
      [{ opacity: 0, transform: "translateY(7px)" }, { opacity: 1, transform: "translateY(0)" }],
      { duration: 300, easing: "ease-out" },
    );
  }
}

function syncIconCycle() {
  clearInterval(iconInterval);
  if (!iconInView || iconHovered || iconChoices.some((choice) => choice.matches(":focus-visible")) || document.hidden || reduceMotion.matches) return;
  iconInterval = setInterval(() => spotlightIcon((iconIndex + 1) % iconChoices.length), 2350);
}

iconChoices.forEach((choice, index) => {
  choice.addEventListener("click", () => spotlightIcon(index));
  choice.addEventListener("focus", () => spotlightIcon(index));
  choice.addEventListener("pointerenter", (event) => {
    if (event.pointerType !== "mouse") return;
    iconHovered = true;
    spotlightIcon(index);
    syncIconCycle();
  });
  choice.addEventListener("pointerleave", (event) => {
    if (event.pointerType !== "mouse") return;
    iconHovered = false;
    syncIconCycle();
  });
});
iconStudy.addEventListener("focusin", syncIconCycle);
iconStudy.addEventListener("focusout", () => requestAnimationFrame(syncIconCycle));
document.addEventListener("visibilitychange", syncIconCycle);
reduceMotion.addEventListener("change", syncIconCycle);
new IntersectionObserver(([entry]) => {
  iconInView = entry.isIntersecting;
  syncIconCycle();
}, { threshold: 0 }).observe(iconStudy);

const wireScroll = document.querySelector(".wire-scroll");
const wireRow = wireScroll.firstElementChild;
const wireCopy = wireRow.cloneNode(true);
wireCopy.setAttribute("aria-hidden", "true");
wireCopy.querySelectorAll("button").forEach((button, index) => {
  button.tabIndex = -1;
  button.addEventListener("click", () => openPreview(previewGroups.get("wire")[index], wireScroll));
});
wireScroll.append(wireCopy);

let wireVisible = false;
let wireHovered = false;
let wireTouching = false;
let wireTouchTimer;
let wireFrame = 0;
let wireOffset = 0;
let wireWidth = 0;
let lastWireTime = null;

function advanceWireframe(time) {
  if (lastWireTime !== null) {
    wireOffset = (wireOffset + Math.min(time - lastWireTime, 48) * .1) % wireWidth;
    wireScroll.scrollLeft = wireOffset;
  }
  lastWireTime = time;
  wireFrame = requestAnimationFrame(advanceWireframe);
}

function updateWirePlayback() {
  const playing = wireVisible && !wireTouching && !wireHovered && !reduceMotion.matches
    && !document.hidden && !dialog.open && !wireScroll.matches(":focus-within");
  if (!playing) {
    cancelAnimationFrame(wireFrame);
    wireFrame = 0;
    return;
  }
  if (!wireFrame) {
    wireWidth = wireRow.getBoundingClientRect().width;
    wireOffset = wireScroll.scrollLeft % wireWidth;
    lastWireTime = null;
    wireFrame = requestAnimationFrame(advanceWireframe);
  }
}

const wireObserver = new IntersectionObserver(([entry]) => {
  wireVisible = entry.isIntersecting;
  updateWirePlayback();
});
wireObserver.observe(wireScroll);

wireScroll.addEventListener("pointerenter", (event) => {
  if (event.pointerType !== "mouse") return;
  wireHovered = true;
  updateWirePlayback();
});
wireScroll.addEventListener("pointerleave", () => {
  wireHovered = false;
  updateWirePlayback();
});
wireScroll.addEventListener("focusin", updateWirePlayback);
wireScroll.addEventListener("focusout", () => requestAnimationFrame(updateWirePlayback));
wireScroll.addEventListener("touchstart", () => {
  clearTimeout(wireTouchTimer);
  wireTouching = true;
  updateWirePlayback();
}, { passive: true });
function resumeAfterTouch(event) {
  if (event.touches.length) return;
  wireTouchTimer = setTimeout(() => {
    wireTouching = false;
    updateWirePlayback();
  }, 900);
}
wireScroll.addEventListener("touchend", resumeAfterTouch, { passive: true });
wireScroll.addEventListener("touchcancel", resumeAfterTouch, { passive: true });
document.addEventListener("visibilitychange", updateWirePlayback);
dialog.addEventListener("close", updateWirePlayback);
reduceMotion.addEventListener("change", updateWirePlayback);
new ResizeObserver(() => {
  wireWidth = wireRow.getBoundingClientRect().width;
}).observe(wireRow);

const visibleVideos = new Set();
const updateVideo = (video) => {
  if (!reduceMotion.matches && visibleVideos.has(video)) video.play().catch(() => {});
  else video.pause();
};
const motionObserver = new IntersectionObserver((entries) => {
  for (const entry of entries) {
    if (entry.isIntersecting) visibleVideos.add(entry.target);
    else visibleVideos.delete(entry.target);
    updateVideo(entry.target);
  }
}, { rootMargin: "100px" });
for (const video of motionVideos) motionObserver.observe(video);
reduceMotion.addEventListener("change", () => motionVideos.forEach(updateVideo));

const rows = [...document.querySelectorAll(".app-row")];
["HOME", "CONTROL", "SOUND", "RHYTHM"].forEach((label, i) => {
  rows[i].dataset.backdrop = label;
});
const animatedItems = document.querySelectorAll(".services-header, .sleep-rhythm-head, .rhythm-card, .principles > h2, .section-intro, .mood-card, .app-text, .phone-grid .phone, .closing-body");
if (!reduceMotion.matches && "IntersectionObserver" in window) {
  document.documentElement.classList.add("reveal-ready");
  const reveal = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        reveal.unobserve(entry.target);
      }
    });
  }, { threshold: 0.08, rootMargin: "0px 0px -35px 0px" });
  animatedItems.forEach((item) => {
    item.classList.add("motion-reveal");
    reveal.observe(item);
  });
  const principles = document.querySelectorAll(".principle");
  const principleReveal = new IntersectionObserver((entries, observer) => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      target.classList.add("is-visible");
      observer.unobserve(target);
    }
  }, { threshold: .18 });
  principles.forEach((principle) => principleReveal.observe(principle));

  const servicesGrid = document.querySelector(".services-grid");
  const servicesEntrance = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting, rootBounds, boundingClientRect } of entries) {
      if (isIntersecting) target.classList.add("is-entered");
      else if (rootBounds && boundingClientRect.top >= rootBounds.bottom) {
        target.classList.remove("is-entered");
      }
    }
  }, { rootMargin: "0px 0px -24% 0px" });
  servicesGrid.classList.add("has-entrance");
  for (const card of servicesGrid.children) servicesEntrance.observe(card);

  let scrolling = false;
  const updateScrollEffects = () => {
    const viewport = innerHeight;
    for (const row of rows) {
      const bounds = row.getBoundingClientRect();
      if (bounds.bottom >= 0 && bounds.top <= viewport) {
        const drift = Math.max(-28, Math.min(28, (viewport / 2 - bounds.top - bounds.height / 2) * .06));
        row.style.setProperty("--scroll-drift", `${drift}px`);
      }
    }
    for (const principle of principles) {
      const { top, height } = principle.getBoundingClientRect();
      const distance = Math.abs(top + height / 2 - viewport * .48);
      const glow = Math.max(0, 1 - distance / (viewport * .42));
      principle.style.setProperty("--principle-light", glow.toFixed(3));
    }
    scrolling = false;
  };
  const scheduleScrollEffects = () => {
    if (scrolling) return;
    scrolling = true;
    requestAnimationFrame(updateScrollEffects);
  };
  addEventListener("scroll", scheduleScrollEffects, { passive: true });
  addEventListener("resize", scheduleScrollEffects);
  updateScrollEffects();
}

for (const video of motionVideos) {
  const card = video.closest(".rhythm-card");
  const effect = card.querySelector(".rhythm-hover-video");
  card.addEventListener("pointerenter", (event) => {
    if (event.pointerType !== "mouse" || reduceMotion.matches) return;
    effect.currentTime = 0;
    effect.play().then(() => {
      if (card.matches(":hover")) card.classList.add("hover-playing");
      else effect.pause();
    }).catch(() => {});
  });
  card.addEventListener("pointerleave", () => {
    card.classList.remove("hover-playing");
    effect.pause();
  });
}

// Overview bedroom: the room lights up and the wake-light HUD counts up as you scroll through it.
{
  const bedroom = document.querySelector(".bedroom");
  const hudLux = bedroom.querySelector('[data-hud="lux"]');
  const hudTime = bedroom.querySelector('[data-hud="time"]');
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  let light = 0;
  let bedroomVisible = false;
  // the slogan must finish (≈1.4s) before the page can move on: downward scroll is held at the lit point until then
  const TEXT_MS = 1500, HOLD_P = 0.56;
  let litAt = 0;
  const holding = () => litAt === 0 || performance.now() - litAt < TEXT_MS;
  const pinRange = () => { const r = bedroom.getBoundingClientRect(); return { r, p: clamp(-r.top / Math.max(1, r.height - innerHeight)) }; };
  const block = (e, down) => { const { r, p } = pinRange(); if (down && r.top <= 0 && r.bottom >= innerHeight && p >= HOLD_P - .02 && holding() && !reduceMotion.matches) e.preventDefault(); };
  addEventListener("wheel", (e) => block(e, e.deltaY > 0), { passive: false });
  let ty = 0; addEventListener("touchstart", (e) => { ty = e.touches[0].clientY; }, { passive: true });
  addEventListener("touchmove", (e) => block(e, e.touches[0].clientY < ty), { passive: false });
  addEventListener("keydown", (e) => { if (["ArrowDown", "PageDown", " ", "End"].includes(e.key)) block(e, true); });
  let lastY = scrollY;
  addEventListener("scroll", () => {
    const top = bedroom.getBoundingClientRect().top + scrollY, holdY = top + (bedroom.offsetHeight - innerHeight) * HOLD_P;
    // crossing the lit point downward (even in one big jump) stops there until the words are done
    if (!reduceMotion.matches && lastY <= holdY + 2 && scrollY > holdY && holding()) { scrollTo(0, holdY); if (!litAt) wakeBedroom(); }
    lastY = scrollY;
  }, { passive: true });
  let bedroomFrame = 0;
  function renderBedroom() {
    bedroomFrame = 0;
    const still = reduceMotion.matches;
    const r = bedroom.getBoundingClientRect();
    const progress = clamp(-r.top / Math.max(1, r.height - innerHeight));
    const target = still ? 1 : smooth(0.02, HOLD_P - .04, progress);
    light += (target - light) * (still ? 1 : 0.14);
    if (Math.abs(target - light) < 0.0005) light = target;
    bedroom.style.setProperty("--light", light.toFixed(4));
    if (progress >= HOLD_P - .04 && !still) light = Math.max(light, target);
    const lit = light >= .985;
    if (lit && !litAt) litAt = performance.now();
    if (!lit && progress < HOLD_P - .1) litAt = 0;
    bedroom.classList.toggle("is-lit", lit);
    hudLux.textContent = Math.round(light * 100);
    const mins = 5 * 60 + 50 + Math.round(light * 50);
    hudTime.textContent = `${String(Math.floor(mins / 60)).padStart(2, "0")}:${String(mins % 60).padStart(2, "0")}`;
    if (bedroomVisible && light !== target) bedroomFrame = requestAnimationFrame(renderBedroom);
  }
  const wakeBedroom = () => { if (!bedroomFrame) bedroomFrame = requestAnimationFrame(renderBedroom); };
  new IntersectionObserver(([entry]) => { bedroomVisible = entry.isIntersecting; wakeBedroom(); }).observe(bedroom);
  addEventListener("scroll", () => { if (bedroomVisible) wakeBedroom(); }, { passive: true });
  addEventListener("resize", wakeBedroom);
  reduceMotion.addEventListener("change", wakeBedroom);
  renderBedroom();
}

// Pixel build (HOAM identity reference): thin guide lines draw down, bars slide out of each
// letter column, then pixel blocks assemble the word, stepped at 12fps. Used for the cover logo
// and for the "Own Your Rhythm." title.
function pixelBuild({ host, chars, ink = "#111", guide = "41, 51, 51", onDone = () => {} }) {
  const canvas = document.createElement("canvas");
  canvas.className = "pixel-build";
  canvas.setAttribute("aria-hidden", "true");
  host.prepend(canvas);
  const ctx = canvas.getContext("2d");
  const T = { guides: [0, 420], bars: [380, 1150], build: [1100, 3000], hold: 3080 };
  const STEP = 1000 / 12;
  let cells = [], guides = [], bars = [], size = 0, W = 0, H = 0, start = 0, cancelled = false;
  const n = chars.length;

  const prepare = () => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const box = host.getBoundingClientRect();
    W = box.width; H = box.height;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const cs = getComputedStyle(chars[0]);
    const fontSize = parseFloat(cs.fontSize);
    size = Math.max(4, Math.round(fontSize / 15));
    const font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const probe = document.createElement("canvas").getContext("2d");
    probe.font = font;
    chars.forEach((el, li) => {
      const r = el.getBoundingClientRect();
      const x0 = r.left - box.left, y0 = r.top - box.top;
      const m = probe.measureText(el.textContent);
      const asc = m.fontBoundingBoxAscent ?? fontSize * .8, desc = m.fontBoundingBoxDescent ?? fontSize * .2;
      const baseline = (r.height - (asc + desc)) / 2 + asc;
      const pad = Math.ceil(fontSize * .15);
      const w = Math.ceil(r.width + pad * 2), h = Math.ceil(r.height + pad * 2);
      const off = document.createElement("canvas"); off.width = w; off.height = h;
      const o = off.getContext("2d", { willReadFrequently: true });
      o.font = font; o.fillStyle = "#000";
      o.fillText(el.textContent, pad, pad + baseline);
      const data = o.getImageData(0, 0, w, h).data;
      const mine = [];
      for (let y = 0; y + size <= h; y += size) {
        for (let x = 0; x + size <= w; x += size) {
          let on = 0, k = 0;
          for (let yy = y; yy < y + size; yy += 2) for (let xx = x; xx < x + size; xx += 2) { k++; if (data[(yy * w + xx) * 4 + 3] > 110) on++; }
          if (on / k > .45) mine.push({ x: Math.round(x0 - pad + x), y: Math.round(y0 - pad + y) });
        }
      }
      const midY = y0 + r.height * .52;
      mine.forEach((c) => { c.rank = Math.abs(c.y + size / 2 - midY) / r.height * .7 + (c.x - x0) / Math.max(1, r.width) * .3 + Math.random() * .22; });
      mine.sort((a, b) => a.rank - b.rank);
      mine.forEach((c, i) => { c.t = i / Math.max(1, mine.length - 1); c.letter = li; });
      cells.push(...mine);
      guides.push(Math.round(x0), Math.round(x0 + r.width));
      bars.push({ x: Math.round(x0), y: Math.round(midY - size / 2), w: r.width });
    });
    guides = guides.sort((a, b) => a - b).filter((g, i, a) => i === 0 || g - a[i - 1] > 6);
  };

  const ease = (v) => 1 - Math.pow(1 - Math.min(1, Math.max(0, v)), 3);
  const phase = (t, [a, b]) => Math.min(1, Math.max(0, (t - a) / (b - a)));
  const draw = (t) => {
    ctx.clearRect(0, 0, W, H);
    const g = ease(phase(t, T.guides));
    ctx.fillStyle = `rgba(${guide}, .22)`;
    guides.forEach((x, i) => ctx.fillRect(x, 0, 1, H * ease(g * 1.15 - i * (.15 / guides.length))));
    const b = phase(t, T.bars), p = phase(t, T.build);
    ctx.fillStyle = ink;
    bars.forEach((bar, i) => {
      const grow = ease((b - (i / n) * .45) / .55);
      const shrink = phase(p, [i / n * .25, .55 + i / n * .25]);
      const width = Math.round(bar.w * grow * (1 - shrink) / size) * size;
      if (width > 0) ctx.fillRect(bar.x, bar.y, width, size);
    });
    for (const c of cells) {
      const local = phase(p, [c.letter / n * .3, .7 + c.letter / n * .3]);
      if (c.t <= local) ctx.fillRect(c.x, c.y, size + .5, size + .5);
    }
  };

  let last = -Infinity;
  const tick = (now) => {
    if (cancelled) return;
    const t = now - start;
    if (t >= T.hold) {
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = `rgba(${guide}, .13)`;
      guides.forEach((x) => ctx.fillRect(x, 0, 1, H));
      onDone();
      canvas.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 700, easing: "ease-out", fill: "forwards" })
        .finished.then(() => canvas.remove()).catch(() => canvas.remove());
      return;
    }
    if (t - last >= STEP) { last = t - (t % STEP); draw(last); }
    requestAnimationFrame(tick);
  };
  const cancel = () => { if (cancelled) return; cancelled = true; canvas.remove(); onDone(); };
  addEventListener("resize", cancel, { once: true });
  const fontReady = document.fonts?.load ? document.fonts.load(`400 100px "Bruno Ace"`) : Promise.resolve();
  Promise.race([fontReady, new Promise((r) => setTimeout(r, 1500))]).then(() => requestAnimationFrame(() => {
    if (cancelled) return;
    prepare(); start = performance.now(); requestAnimationFrame(tick);
  }));
}

// Cover: no interaction, just one left-to-right reveal on load (CSS).
document.querySelector(".cover").classList.add("is-static");
// Own Your Rhythm: title and copy rise up when scrolled into view.
{
  const own = document.querySelector("#own-your-rhythm .hero__content");
  if (own) new IntersectionObserver((es, io) => es.forEach(e => { if (e.isIntersecting) { own.closest("section").classList.add("is-risen"); io.disconnect(); } }), { threshold: .25 }).observe(own);
}



// Grid overlay: press G or use the button at the bottom right.
{
  const gridBtn = document.querySelector(".grid-toggle");
  const toggleGrid = () => {
    const on = document.documentElement.classList.toggle("show-grid");
    gridBtn.setAttribute("aria-pressed", String(on));
  };
  gridBtn.addEventListener("click", toggleGrid);
  addEventListener("keydown", (e) => {
    if ((e.key === "g" || e.key === "G") && !e.metaKey && !e.ctrlKey && !e.altKey && !/input|textarea|select/i.test(e.target.tagName)) toggleGrid();
  });
}

// Design principles title: soft rise + unblur when it enters (교수님 reveal).
{
  const h = document.querySelector(".principles > h2");
  if (!reduceMotion.matches) {
    document.documentElement.classList.add("js-reveal");
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { h.classList.add("in"); io.disconnect(); } }, { threshold: .12, rootMargin: "0px 0px -8% 0px" });
    io.observe(h);
  }
}

// Moodboard: vertical scroll drives the horizontal track.
{
  const pin = document.querySelector(".mood-pin");
  const track = pin.querySelector(".mood-track");
  const sticky = pin.querySelector(".mood-sticky");
  const count = pin.querySelector(".mood-count b");
  const total = track.children.length;
  const wide = matchMedia("(min-width: 851px)");
  let distance = 0, pinned = false, x = 0, frame = 0;
  const layoutMood = () => {
    pinned = wide.matches && !reduceMotion.matches;
    if (pinned) {
      distance = Math.max(0, track.scrollWidth - sticky.clientWidth);
      pin.style.blockSize = `${innerHeight + distance}px`;
    } else {
      pin.style.blockSize = "";
      track.style.removeProperty("--mx");
    }
    requestMood();
  };
  const renderMood = () => {
    frame = 0;
    if (!pinned) return;
    const r = pin.getBoundingClientRect();
    const p = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight)));
    const target = -p * distance;
    x += (target - x) * .09;
    if (Math.abs(target - x) < .5) x = target;
    track.style.setProperty("--mx", `${x.toFixed(2)}px`);
    const shown = distance ? -x / distance : 0;
    sticky.style.setProperty("--mp", shown.toFixed(4));
    count.textContent = String(Math.min(total, 1 + Math.floor(shown * (total - .001)))).padStart(2, "0");
    if (x !== target) frame = requestAnimationFrame(renderMood);
  };
  const requestMood = () => { if (!frame) frame = requestAnimationFrame(renderMood); };
  addEventListener("scroll", requestMood, { passive: true });
  addEventListener("resize", layoutMood);
  addEventListener("load", layoutMood);
  wide.addEventListener("change", layoutMood);
  reduceMotion.addEventListener("change", layoutMood);
  track.querySelectorAll("img").forEach((img) => img.addEventListener("load", layoutMood, { once: true }));
  layoutMood();
}

// Typespace quote: each word lights up in turn as the quote passes through the screen.
{
  const quote = document.querySelector(".type-quote");
  quote.setAttribute("aria-label", quote.textContent.trim());
  quote.innerHTML = quote.textContent.trim().split(/\s+/).map((w) => `<span class="w" aria-hidden="true">${w}</span>`).join(" ");
  const words = [...quote.querySelectorAll(".w")];
  const n = words.length;
  let frame = 0, visible = false;
  const render = () => {
    frame = 0;
    if (reduceMotion.matches) { words.forEach((w) => w.style.setProperty("--on", "1")); return; }
    const r = quote.getBoundingClientRect(), vh = innerHeight;
    const p = Math.min(1, Math.max(0, (vh * .85 - r.top) / (vh * .55 + r.height * .5)));
    words.forEach((w, i) => w.style.setProperty("--on", Math.min(1, Math.max(0, p * (n + 4) - i)).toFixed(3)));
  };
  const request = () => { if (visible && !frame) frame = requestAnimationFrame(render); };
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; request(); }).observe(quote);
  addEventListener("scroll", request, { passive: true });
  addEventListener("resize", request);
  reduceMotion.addEventListener("change", () => { visible = true; request(); });
  render();
}

// Own Your Rhythm: replace the smoke video with the flowing liquid background.
{
  const scene = document.querySelector("#own-your-rhythm .scene");
  if (scene && typeof mountFlowBackground === "function" && mountFlowBackground(scene)) {
    document.querySelector("#own-your-rhythm").classList.add("has-flow");
  }
}

// Design principles title: scroll-scrubbed letter fill. Each letter rises, unblurs and lights up in order
// as the heading travels from the bottom of the screen to the middle, and reverses on scroll back.
{
  const h = document.querySelector(".principles > h2");
  if (h && !reduceMotion.matches) {
    const chars = [];
    const build = (node, out) => {
      for (const n of [...node.childNodes]) {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((w) => {
            if (!w) return;
            if (/^\s+$/.test(w)) { frag.append(" "); return; }
            const word = document.createElement("span"); word.className = "pw";
            for (const ch of w) { const c = document.createElement("span"); c.className = "pc"; c.textContent = ch; word.append(c); chars.push(c); }
            frag.append(word);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && n.tagName !== "BR") build(n, out);
      }
    };
    h.setAttribute("aria-label", h.textContent.replace(/\s+/g, " ").trim());
    build(h);
    h.classList.add("is-split");
    const n = chars.length, spread = 9;
    let frame = 0;
    const update = () => {
      frame = 0;
      const r = h.getBoundingClientRect(), vh = innerHeight;
      const p = Math.min(1, Math.max(0, (vh * .92 - r.top) / (vh * .55)));
      const head = p * (n + spread);
      chars.forEach((c, i) => {
        const k = Math.min(1, Math.max(0, (head - i) / spread));
        const e = 1 - Math.pow(1 - k, 3);
        c.style.opacity = (.1 + .9 * e).toFixed(3);
        c.style.transform = `translateY(${((1 - e) * .55).toFixed(3)}em)`;
        c.style.filter = e > .98 ? "none" : `blur(${((1 - e) * 6).toFixed(2)}px)`;
      });
    };
    const req = () => { if (!frame) frame = requestAnimationFrame(update); };
    addEventListener("scroll", req, { passive: true });
    addEventListener("resize", req);
    update();
  }
}

// Sleep Rhythm: load each loop as a blob so it plays endlessly even where the host doesn't serve
// byte ranges (Safari refuses to stream mp4 without them), then keep it playing while on screen.
{
  const vids = [...document.querySelectorAll(".rhythm-card video")];
  const load = (v) => {
    if (v.dataset.blob) return;
    v.dataset.blob = "1";
    // Hosts that serve byte ranges (Netlify etc.) stream mp4 fine everywhere; swapping to a blob breaks Safari there.
    if (!/claude|anthropic|claudeusercontent/.test(location.hostname)) { v.preload = "auto"; if (v.readyState === 0) v.load(); return; }
    const src = v.querySelector("source")?.src || v.currentSrc;
    if (!src) return;
    fetch(src).then((r) => r.ok ? r.blob() : Promise.reject()).then((b) => {
      const t = v.currentTime, playing = !v.paused;
      v.src = URL.createObjectURL(new Blob([b], { type: "video/mp4" }));
      v.muted = true; v.loop = true; v.playsInline = true;
      v.load();
      v.addEventListener("loadeddata", () => {
        try { v.currentTime = t; } catch {}
        if (v.classList.contains("rhythm-motion") && (playing || visibleVideos.has(v)) && !reduceMotion.matches) v.play().catch(() => {});
      }, { once: true });
    }).catch(() => {});
  };
  const near = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { const card = e.target.closest(".rhythm-card"); card.querySelectorAll("video.rhythm-motion").forEach(load); near.unobserve(e.target); } }), { rootMargin: "600px" });
  document.querySelectorAll(".rhythm-card .rhythm-motion").forEach((v) => { v.muted = true; v.preload = "auto"; near.observe(v); });
}

// Persona: photo parallax tied to scroll, and the copy assembles line by line when the section reaches mid-screen.
{
  const sec = document.querySelector(".persona");
  const photo = sec?.querySelector(".persona-photo");
  if (sec && !reduceMotion.matches) {
    sec.classList.add("js-persona");
    const seq = [sec.querySelector(".persona-eyebrow"), ...sec.querySelectorAll("h2 .pl"), sec.querySelector(".persona-copy > p")];
    seq.forEach((el, i) => el.style.setProperty("--d", (i * .14).toFixed(2)));
    const cols = [...sec.querySelectorAll(".persona-columns > div")];
    cols.forEach((col, c) => {
      const base = .62 + c * .18;
      col.style.setProperty("--d", base.toFixed(2));
      col.querySelector("h3").style.setProperty("--d", base.toFixed(2));
      col.querySelectorAll("li").forEach((li, i) => li.style.setProperty("--d", (base + .16 + i * .16).toFixed(2)));
    });
    new IntersectionObserver(([e]) => sec.classList.toggle("is-in", e.isIntersecting), { rootMargin: "-30% 0px -30% 0px" }).observe(sec.querySelector(".persona-copy"));
    let f = 0;
    const par = () => { f = 0; if (innerWidth <= 850) { photo.style.removeProperty("--py"); return; }
      const r = sec.getBoundingClientRect(); const c = r.top + r.height / 2 - innerHeight / 2;
      photo.style.setProperty("--py", `${(c * -.08).toFixed(1)}px`); };
    addEventListener("scroll", () => { if (!f) f = requestAnimationFrame(par); }, { passive: true });
    par();
  }
}

// Color palette: the gradient fills left to right as the capsule scrolls up through the screen.
{
  const fig = document.querySelector(".palette");
  const cap = fig?.querySelector(".palette-capsule");
  if (cap && !reduceMotion.matches) {
    fig.classList.add("js-fill");
    const items = [...fig.querySelectorAll("li")];
    let f = 0, cur = 0, target = 0;
    const measure = () => {
      const r = cap.getBoundingClientRect(), vh = innerHeight;
      target = Math.min(1, Math.max(0, (vh * .92 - r.top) / (vh * .5)));
    };
    const tick = () => {
      cur += (target - cur) * .12;
      if (Math.abs(target - cur) < .001) cur = target;
      cap.style.setProperty("--f", cur.toFixed(4));
      items.forEach((li, i) => li.style.setProperty("--on", cur >= (i + .5) / items.length - .02 ? 1 : 0));
      f = cur !== target ? requestAnimationFrame(tick) : 0;
    };
    const req = () => { measure(); if (!f) f = requestAnimationFrame(tick); };
    addEventListener("scroll", req, { passive: true });
    addEventListener("resize", req);
    cap.style.setProperty("--f", 0); req();
  }
}

// RHYTHM steps: one pinned phone, scroll moves through the screens
{
  const root = document.querySelector(".rh-steps");
  if (root) {
    const groups = [".rh-screen", ".rh-title", ".rh-info", ".rh-dash"].map((q) => [...root.querySelectorAll(q)]);
    const n = groups[0].length;
    let cur = 0;
    const set = (i) => {
      if (i === cur) return;
      for (const g of groups) g.forEach((el, k) => {
        el.classList.toggle("is-active", k === i);
        el.classList.toggle("is-out", k < i);
      });
      cur = i;
    };
    const update = () => {
      const r = root.getBoundingClientRect();
      const span = r.height - innerHeight;
      const p = Math.min(Math.max(-r.top / span, 0), 0.9999);
      set(Math.floor(p * n));
    };
    addEventListener("scroll", update, { passive: true });
    addEventListener("resize", update);
    update();
    groups[3].forEach((d, k) => d.addEventListener("click", () => {
      const top = root.getBoundingClientRect().top + scrollY;
      const span = root.offsetHeight - innerHeight;
      scrollTo({ top: top + span * (k + 0.5) / n, behavior: "smooth" });
    }));
  }
}

// Footer: letters rise in, lift and brighten near the cursor, soft glow follows
{
  const foot = document.querySelector(".closing");
  const h = foot?.querySelector("h2");
  if (foot && h && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const text = h.textContent;
    h.setAttribute("aria-label", text);
    h.textContent = "";
    const chars = [...text].map((c, i) => {
      const s = document.createElement("span");
      s.className = "ch"; s.textContent = c; s.style.setProperty("--i", i); s.setAttribute("aria-hidden", "true");
      h.append(s); return s;
    });
    foot.classList.add("ch-ready");
    new IntersectionObserver((es, io) => {
      if (es.some((e) => e.isIntersecting)) { foot.classList.add("ch-in"); io.disconnect(); }
    }, { threshold: 0.35 }).observe(foot);
    let raf = 0, mx = 0, my = 0;
    const paint = () => {
      raf = 0;
      for (const s of chars) {
        const r = s.getBoundingClientRect();
        const d = Math.hypot(r.left + r.width / 2 - mx, r.top + r.height / 2 - my);
        const k = Math.max(0, 1 - d / 160);
        s.style.setProperty("--lift", (k * k * (3 - 2 * k)).toFixed(3));
      }
    };
    foot.addEventListener("pointermove", (e) => {
      const b = foot.getBoundingClientRect();
      foot.style.setProperty("--mx", `${e.clientX - b.left}px`);
      foot.style.setProperty("--my", `${e.clientY - b.top}px`);
      foot.classList.add("is-hover");
      mx = e.clientX; my = e.clientY;
      if (!raf) raf = requestAnimationFrame(paint);
    });
    foot.addEventListener("pointerleave", () => {
      foot.classList.remove("is-hover");
      chars.forEach((s) => s.style.setProperty("--lift", 0));
    });
  }
}

// App UI components: chips, tabs, player, days, toggles, light slider, mattress stepper, tab bar
{
  const root = document.querySelector(".app-controls");
  if (root) {
    const single = (sel, attr = "aria-pressed") => {
      const els = [...root.querySelectorAll(sel)];
      els.forEach((el) => el.addEventListener("click", () => els.forEach((o) => {
        o.classList.toggle("is-on", o === el); if (attr) o.setAttribute(attr, o === el);
      })));
      return els;
    };
    single(".ac-chip");
    single(".ac-nav-btn", null);
    const tabs = single(".ac-tab", "aria-selected");
    const bar = root.querySelector(".ac-tab-bar");
    const moveBar = () => { const i = tabs.findIndex((t) => t.classList.contains("is-on")); bar.style.translate = `${i * 100}% 0`; };
    tabs.forEach((t) => t.addEventListener("click", moveBar)); moveBar();
    const play = root.querySelector(".ac-play");
    play.addEventListener("click", () => play.classList.toggle("is-playing"));
    root.querySelectorAll(".ac-day").forEach((d) => d.addEventListener("click", () => {
      const on = !d.classList.contains("is-on"); d.classList.toggle("is-on", on); d.setAttribute("aria-pressed", on);
    }));
    root.querySelectorAll(".ac-toggle").forEach((t) => t.addEventListener("click", () => t.setAttribute("aria-checked", t.getAttribute("aria-checked") !== "true")));

    const light = root.querySelector(".ac-light"), sl = root.querySelector(".ac-slider");
    const fill = sl.querySelector(".ac-slider-fill"), knob = sl.querySelector(".ac-slider-knob"), val = root.querySelector(".ac-light-val");
    const setLight = (v) => {
      v = Math.round(Math.min(Math.max(v, 0), 100));
      fill.style.width = v + "%"; knob.style.left = v + "%"; val.textContent = v + "%";
      sl.setAttribute("aria-valuenow", v); light.style.setProperty("--lv", (v / 100).toFixed(2)); sl._v = v;
    };
    const at = (x) => { const b = sl.getBoundingClientRect(); return (x - b.left) / b.width * 100; };
    sl.addEventListener("pointerdown", (e) => { sl.setPointerCapture(e.pointerId); sl.classList.add("is-drag"); setLight(at(e.clientX)); });
    sl.addEventListener("pointermove", (e) => { if (sl.classList.contains("is-drag")) setLight(at(e.clientX)); });
    const stop = () => sl.classList.remove("is-drag");
    sl.addEventListener("pointerup", stop); sl.addEventListener("pointercancel", stop);
    sl.addEventListener("keydown", (e) => {
      const d = { ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5 }[e.key];
      if (d) { e.preventDefault(); setLight(sl._v + d); }
    });
    setLight(20);

    const zones = [...root.querySelectorAll(".ac-zone")], tv = root.querySelector(".ac-temp-val"), cap = root.querySelector(".ac-temp-cap");
    let zone = zones.find((z) => z.classList.contains("is-on"));
    const showZone = () => { tv.textContent = zone.dataset.v + "°"; cap.textContent = `${zone.querySelector("span").textContent} 온도 · 1°C씩 조절`; };
    zones.forEach((z) => z.addEventListener("click", () => { zone = z; zones.forEach((o) => o.classList.toggle("is-on", o === z)); showZone(); }));
    root.querySelectorAll(".ac-step").forEach((b) => b.addEventListener("click", () => {
      const v = Math.min(Math.max(+zone.dataset.v + +b.dataset.d, 16), 35);
      zone.dataset.v = v; zone.querySelector("b").textContent = v + "°"; showZone();
      tv.animate([{ transform: `translateY(${b.dataset.d > 0 ? 6 : -6}px)`, opacity: .4 }, { transform: "none", opacity: 1 }], { duration: 260, easing: "ease-out" });
    }));
  }
}

// Mockups rise in when scrolled into view.
{
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); } }), { threshold: .15 });
  document.querySelectorAll(".home-mockup").forEach((f) => io.observe(f));
}

// Safari: make autoplay muted explicitly and retry play when data arrives or on first interaction.
{
  const vids = [...document.querySelectorAll(".rhythm-card video.rhythm-motion")];
  vids.forEach((v) => {
    v.muted = true; v.defaultMuted = true; v.setAttribute("muted", ""); v.setAttribute("playsinline", ""); v.setAttribute("webkit-playsinline", "");
    const tryPlay = () => { if (visibleVideos.has(v) && !reduceMotion.matches && v.paused) v.play().catch(() => {}); };
    ["loadedmetadata", "canplay", "canplaythrough"].forEach((ev) => v.addEventListener(ev, tryPlay));
  });
  const kick = () => vids.forEach((v) => { if (visibleVideos.has(v) && v.paused && !reduceMotion.matches) v.play().catch(() => {}); });
  ["pointerdown", "touchstart", "keydown", "wheel"].forEach((ev) => addEventListener(ev, kick, { passive: true }));
  setInterval(kick, 1500);
}

// Sleep Rhythm: loop forever. Restart on end and resume whenever anything pauses it.
{
  const vids = [...document.querySelectorAll(".rhythm-card video.rhythm-motion")];
  vids.forEach((v) => {
    v.loop = true; v.setAttribute("loop", "");
    const resume = () => { if (!reduceMotion.matches && document.visibilityState === "visible") v.play().catch(() => {}); };
    v.addEventListener("ended", () => { v.currentTime = 0; resume(); });
    v.addEventListener("pause", () => setTimeout(() => { if (v.paused) resume(); }, 60));
    v.addEventListener("timeupdate", () => { if (v.duration && v.currentTime > v.duration - 0.08) v.currentTime = 0; });
    v.addEventListener("stalled", () => { try { v.load(); } catch {} resume(); });
  });
  document.addEventListener("visibilitychange", () => vids.forEach((v) => { if (document.visibilityState === "visible" && v.paused && !reduceMotion.matches) v.play().catch(() => {}); }));
}
