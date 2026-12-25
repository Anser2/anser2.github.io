// The Extras wall. It shows whatever captures/list.json holds, newest first.
// Each capture starts as a few brown pixels and develops into the real picture.
const wall = document.querySelector('.wall');
const end = wall.querySelector('.wall-end');
const viewer = document.querySelector('.viewer');
const pauseButton = document.querySelector('[data-toggle]');
const shuffleButton = document.querySelector('[data-shuffle]');
const still = window.matchMedia('(prefers-reduced-motion: reduce)');
let tiles = [];
let playing = !still.matches;
let openAt = 0;

function make(tag, props, ...children) {
  const el = Object.assign(document.createElement(tag), props);
  el.append(...children);
  return el;
}

function tileFor(capture) {
  const clip = capture.clip;
  const full = clip
    ? make('video', { className: 'full', src: clip, poster: capture.small, muted: true, loop: true, playsInline: true, preload: 'none', tabIndex: -1 })
    : make('img', { className: 'full', loading: 'lazy', src: capture.small, alt: '' });
  const tile = make('button', { type: 'button', className: 'tile' },
    make('img', { className: 'pixels', src: capture.tiny, alt: '' }),
    make('img', { className: 'pixels medium', loading: 'lazy', src: capture.pixels, alt: '' }),
    full);
  if (clip) tile.append(document.querySelector('#play-mark').content.cloneNode(true));
  tile.append(make('span', { textContent: capture.name }));
  tile.setAttribute('aria-label', (clip ? 'Open clip: ' : 'Open photo: ') + capture.name);
  tile.style.setProperty('--ratio', capture.width / capture.height);
  tile.capture = capture;
  tile.addEventListener('click', () => open(tiles.indexOf(tile)));
  return tile;
}

// Tiles in view develop one after the other, not all at once
const queue = [];
let developing = false;
const arrivals = new IntersectionObserver((entries) => {
  entries.forEach((e) => { if (e.isIntersecting) { arrivals.unobserve(e.target); queue.push(e.target); } });
  develop();
}, { threshold: 0.2 });

function develop() {
  if (developing || !queue.length) return;
  developing = true;
  queue.shift().classList.add('on');
  setTimeout(() => { developing = false; develop(); }, queue.length > 6 ? 45 : 140);
}

// Clips load and play only while they are on screen
const clips = new IntersectionObserver((entries) => {
  entries.forEach((e) => { e.target.onScreen = e.isIntersecting; });
  roll();
}, { threshold: 0.35 });

function roll() {
  wall.querySelectorAll('video').forEach((v) => {
    if (v.onScreen && playing && !viewer.open) v.play().catch(() => {});
    else v.pause();
  });
  pauseButton.textContent = playing ? 'Pause clips' : 'Play clips';
}

function shuffle() {
  for (let n = tiles.length - 1; n > 0; n--) {
    const m = Math.floor(Math.random() * (n + 1));
    [tiles[n], tiles[m]] = [tiles[m], tiles[n]];
  }
  queue.length = 0;
  tiles.forEach((t) => { t.classList.remove('on'); arrivals.unobserve(t); end.before(t); });
  setTimeout(() => tiles.forEach((t) => arrivals.observe(t)), 450);
}

function open(at) {
  openAt = (at + tiles.length) % tiles.length;
  const c = tiles[openAt].capture;
  const big = c.clip
    ? make('video', { src: c.clip, poster: c.small, controls: true, loop: true, muted: true, playsInline: true, autoplay: !still.matches })
    : make('img', { src: c.large, alt: c.name });
  if (c.clip) big.setAttribute('aria-label', c.name);
  viewer.querySelector('[data-big]').replaceChildren(big);
  viewer.querySelector('[data-name]').textContent = c.name;
  viewer.querySelector('[data-count]').textContent = `${openAt + 1} of ${tiles.length}`;
  viewer.setAttribute('aria-label', c.name);
  if (!viewer.open) viewer.showModal();
  roll();
}

viewer.addEventListener('close', () => { viewer.querySelector('[data-big]').replaceChildren(); roll(); });
viewer.addEventListener('keydown', (e) => {
  if (tiles.length < 2 || e.target.matches('video')) return;
  if (e.key === 'ArrowRight') open(openAt + 1);
  if (e.key === 'ArrowLeft') open(openAt - 1);
});
viewer.querySelector('[data-close]').addEventListener('click', () => viewer.close());
viewer.querySelector('[data-next]').addEventListener('click', () => open(openAt + 1));
viewer.querySelector('[data-back]').addEventListener('click', () => open(openAt - 1));
pauseButton.addEventListener('click', () => { playing = !playing; roll(); });
shuffleButton.addEventListener('click', shuffle);
still.addEventListener('change', () => { playing = !still.matches; roll(); });

fetch('captures/list.json').then((r) => {
  if (!r.ok) throw new Error(r.status);
  return r.json();
}).then((captures) => {
  tiles = captures.map(tileFor);
  // with only a few captures they are shown larger, beside a drawing of the road ahead
  wall.classList.toggle('few', tiles.length < 4);
  wall.classList.toggle('one', tiles.length === 1);
  pauseButton.hidden = !captures.some((c) => c.clip);
  shuffleButton.hidden = tiles.length < 4;
  viewer.querySelector('[data-steps]').hidden = tiles.length < 2;
  end.before(...tiles);
  tiles.forEach((t) => arrivals.observe(t));
  wall.querySelectorAll('video').forEach((v) => clips.observe(v));
  roll();
}).catch(() => { end.querySelector('p').textContent = 'The pictures did not load. Please refresh the page.'; });
