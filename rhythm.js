const hero = document.querySelector(".hero");
const video = hero.querySelector(".scene__video");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
let inView = false;
let requestNumber = 0;

async function updatePlayback() {
  const request = ++requestNumber;
  if (reducedMotion.matches || !inView) {
    video.pause();
    return;
  }
  try {
    await video.play();
    if (request === requestNumber) hero.setAttribute("data-video-ready", "");
  } catch {
    if (request === requestNumber) hero.removeAttribute("data-video-ready");
  }
}

video.addEventListener("error", () => hero.removeAttribute("data-video-ready"));
reducedMotion.addEventListener("change", updatePlayback);
const observer = new IntersectionObserver(([entry]) => {
  inView = entry.isIntersecting;
  updatePlayback();
});
observer.observe(hero);
