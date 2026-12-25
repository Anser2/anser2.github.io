// The two rotating demos on the front page. Each shows a first picture, then wipes the second one in.
// Everything on the plates is invented: numbers, symbols and places.
const PLATES = [
  { file: 'night', number: 'TAV 0217', country: 'sun', state: 'harbor', category: 'taxi', why: 'too dark' },
  { file: 'rain', number: 'KOR 4096', country: 'star', state: 'delta', category: 'box', why: 'flaking and wet' },
  { file: 'glare', number: 'BEX 1200', country: 'wave', state: 'lake', category: 'car', why: 'caught in glare' },
  { file: 'dusk', number: 'MIL 7385', country: 'leaf', state: 'town', category: 'farm', why: 'blurred by speed' },
  { file: 'fog', number: 'OSU 0642', country: 'wave', state: 'north', category: 'siren', why: 'lost in fog' },
  { file: 'tail', number: 'DAR 5518', country: 'sun', state: 'town', category: 'box', why: 'lit by a brake light' },
  { file: 'snow', number: 'PEL 3301', country: 'leaf', state: 'north', category: 'siren', why: 'half under snow' },
  { file: 'far', number: 'JUN 9024', country: 'star', state: 'harbor', category: 'car', why: 'far away' },
  { file: 'mud', number: 'WIK 2467', country: 'sun', state: 'delta', category: 'farm', why: 'covered in mud' },
  { file: 'lamp', number: 'REO 8153', country: 'leaf', state: 'lake', category: 'taxi', why: 'under a street lamp' },
];
const COUNTRY = { sun: 'Solvara', wave: 'Marenna', star: 'Orrinde', leaf: 'Veldany' };
const STATE = { north: 'North', harbor: 'Harbor', town: 'Old Town', delta: 'Delta', lake: 'Lakeside' };
const CATEGORY = { car: 'Private', taxi: 'Taxi', box: 'Delivery', siren: 'Rescue', farm: 'Farm' };
// 11 by 11 pixel symbols, as SVG paths
const ICON = {
  sun: 'M5 0h1v1h-1zM1 1h1v1h-1zM5 1h1v1h-1zM9 1h1v1h-1zM3 3h5v1h-5zM3 4h5v1h-5zM0 5h2v1h-2zM3 5h5v1h-5zM9 5h2v1h-2zM3 6h5v1h-5zM3 7h5v1h-5zM1 9h1v1h-1zM5 9h1v1h-1zM9 9h1v1h-1zM5 10h1v1h-1z',
  wave: 'M2 1h2v1h-2zM8 1h2v1h-2zM1 2h4v1h-4zM7 2h4v1h-4zM0 3h2v1h-2zM4 3h4v1h-4zM10 3h1v1h-1zM5 4h2v1h-2zM2 5h2v1h-2zM8 5h2v1h-2zM1 6h4v1h-4zM7 6h4v1h-4zM0 7h2v1h-2zM4 7h4v1h-4zM10 7h1v1h-1zM5 8h2v1h-2z',
  star: 'M5 0h1v1h-1zM5 1h1v1h-1zM4 2h3v1h-3zM4 3h3v1h-3zM0 4h11v1h-11zM1 5h9v1h-9zM2 6h7v1h-7zM2 7h7v1h-7zM1 8h4v1h-4zM6 8h4v1h-4zM1 9h2v1h-2zM8 9h2v1h-2zM0 10h2v1h-2zM9 10h2v1h-2z',
  leaf: 'M7 0h4v1h-4zM4 1h7v1h-7zM2 2h4v1h-4zM7 2h4v1h-4zM1 3h4v1h-4zM6 3h5v1h-5zM1 4h3v1h-3zM5 4h5v1h-5zM0 5h4v1h-4zM5 5h5v1h-5zM0 6h3v1h-3zM4 6h5v1h-5zM0 7h2v1h-2zM3 7h5v1h-5zM0 8h1v1h-1zM2 8h4v1h-4zM1 9h1v1h-1zM0 10h1v1h-1z',
  north: 'M5 0h1v1h-1zM5 1h1v1h-1zM4 2h3v1h-3zM4 3h3v1h-3zM3 4h5v1h-5zM3 5h5v1h-5zM2 6h7v1h-7zM2 7h3v1h-3zM6 7h3v1h-3zM1 8h3v1h-3zM7 8h3v1h-3zM1 9h2v1h-2zM8 9h2v1h-2zM0 10h2v1h-2zM9 10h2v1h-2z',
  harbor: 'M4 0h3v1h-3zM4 1h1v1h-1zM6 1h1v1h-1zM4 2h3v1h-3zM5 3h1v1h-1zM2 4h7v1h-7zM5 5h1v1h-1zM0 6h1v1h-1zM5 6h1v1h-1zM10 6h1v1h-1zM0 7h2v1h-2zM5 7h1v1h-1zM9 7h2v1h-2zM1 8h2v1h-2zM5 8h1v1h-1zM8 8h2v1h-2zM2 9h7v1h-7zM4 10h3v1h-3z',
  town: 'M0 0h1v1h-1zM2 0h1v1h-1zM4 0h1v1h-1zM6 0h1v1h-1zM8 0h1v1h-1zM10 0h1v1h-1zM0 1h11v1h-11zM1 2h9v1h-9zM1 3h9v1h-9zM1 4h3v1h-3zM7 4h3v1h-3zM1 5h2v1h-2zM8 5h2v1h-2zM1 6h2v1h-2zM8 6h2v1h-2zM1 7h2v1h-2zM8 7h2v1h-2zM1 8h2v1h-2zM8 8h2v1h-2zM0 9h3v1h-3zM8 9h3v1h-3zM0 10h3v1h-3zM8 10h3v1h-3z',
  delta: 'M0 0h11v1h-11zM0 1h11v1h-11zM1 2h3v1h-3zM7 2h3v1h-3zM1 3h3v1h-3zM7 3h3v1h-3zM2 4h3v1h-3zM6 4h3v1h-3zM2 5h3v1h-3zM6 5h3v1h-3zM3 6h5v1h-5zM3 7h5v1h-5zM4 8h3v1h-3zM4 9h3v1h-3zM5 10h1v1h-1z',
  lake: 'M3 0h5v1h-5zM1 1h9v1h-9zM1 2h2v1h-2zM8 2h2v1h-2zM0 3h2v1h-2zM9 3h2v1h-2zM0 4h2v1h-2zM4 4h3v1h-3zM9 4h2v1h-2zM0 5h2v1h-2zM4 5h3v1h-3zM9 5h2v1h-2zM0 6h2v1h-2zM4 6h3v1h-3zM9 6h2v1h-2zM0 7h2v1h-2zM9 7h2v1h-2zM1 8h2v1h-2zM8 8h2v1h-2zM1 9h9v1h-9zM3 10h5v1h-5z',
  car: 'M2 1h7v1h-7zM2 2h1v1h-1zM8 2h1v1h-1zM1 3h2v1h-2zM8 3h2v1h-2zM1 4h9v1h-9zM0 5h11v1h-11zM0 6h1v1h-1zM3 6h5v1h-5zM10 6h1v1h-1zM0 7h11v1h-11zM0 8h11v1h-11zM1 9h2v1h-2zM8 9h2v1h-2zM1 10h2v1h-2zM8 10h2v1h-2z',
  taxi: 'M0 0h3v1h-3zM6 0h3v1h-3zM0 1h3v1h-3zM6 1h3v1h-3zM0 2h3v1h-3zM6 2h3v1h-3zM3 3h3v1h-3zM9 3h2v1h-2zM3 4h3v1h-3zM9 4h2v1h-2zM3 5h3v1h-3zM9 5h2v1h-2zM0 6h3v1h-3zM6 6h3v1h-3zM0 7h3v1h-3zM6 7h3v1h-3zM0 8h3v1h-3zM6 8h3v1h-3zM0 10h11v1h-11z',
  box: 'M0 0h11v1h-11zM0 1h1v1h-1zM5 1h1v1h-1zM10 1h1v1h-1zM0 2h1v1h-1zM5 2h1v1h-1zM10 2h1v1h-1zM0 3h1v1h-1zM5 3h1v1h-1zM10 3h1v1h-1zM0 4h1v1h-1zM4 4h3v1h-3zM10 4h1v1h-1zM0 5h1v1h-1zM10 5h1v1h-1zM0 6h1v1h-1zM10 6h1v1h-1zM0 7h1v1h-1zM10 7h1v1h-1zM0 8h1v1h-1zM6 8h3v1h-3zM10 8h1v1h-1zM0 9h1v1h-1zM10 9h1v1h-1zM0 10h11v1h-11z',
  siren: 'M5 0h1v1h-1zM1 1h1v1h-1zM5 1h1v1h-1zM9 1h1v1h-1zM2 2h1v1h-1zM8 2h1v1h-1zM3 3h5v1h-5zM2 4h7v1h-7zM2 5h2v1h-2zM5 5h4v1h-4zM2 6h2v1h-2zM5 6h4v1h-4zM2 7h7v1h-7zM2 8h7v1h-7zM1 9h9v1h-9zM0 10h11v1h-11z',
  farm: 'M5 0h1v1h-1zM3 1h1v1h-1zM5 1h1v1h-1zM7 1h1v1h-1zM3 2h2v1h-2zM6 2h2v1h-2zM1 3h1v1h-1zM4 3h3v1h-3zM9 3h1v1h-1zM1 4h2v1h-2zM5 4h1v1h-1zM8 4h2v1h-2zM2 5h2v1h-2zM5 5h1v1h-1zM7 5h2v1h-2zM1 6h1v1h-1zM3 6h5v1h-5zM9 6h1v1h-1zM1 7h2v1h-2zM5 7h1v1h-1zM8 7h2v1h-2zM2 8h2v1h-2zM5 8h1v1h-1zM7 8h2v1h-2zM4 9h3v1h-3zM5 10h1v1h-1z',
};

class Demo {
  constructor(root, slides, { first, hold, change }) {
    this.root = root;
    this.first = first;
    this.hold = hold;
    this.change = change;
    this.count = slides.length;
    this.at = 0;
    this.playing = true;
    this.toggle = root.querySelector('[data-toggle]');
    this.pairs = slides.map((s, n) => [this.picture('.frame-in', s.first, n), this.picture('.frame-out', s.second, n)]);
    this.toggle.addEventListener('click', () => this.play(!this.playing));

    const still = window.matchMedia('(prefers-reduced-motion: reduce)');
    still.addEventListener('change', () => this.play(!still.matches));
    new IntersectionObserver((es) => { this.onScreen = es[es.length - 1].isIntersecting; this.next(); }).observe(root);
    this.show(0);
    this.wiped(true);
    this.play(!still.matches);
  }

  picture(frame, { src, alt }, n) {
    const box = this.root.querySelector(frame);
    const img = n === 0 ? box.querySelector('img') : box.appendChild(new Image());
    if (n > 0) { img.loading = 'lazy'; img.src = src; }
    img.dataset.alt = alt;
    return img;
  }

  show(at) {
    this.at = at;
    this.pairs.forEach((pair, n) => pair.forEach((img) => {
      img.classList.toggle('on', n === at);
      img.alt = n === at ? img.dataset.alt : '';
    }));
    if (this.change) this.change(at);
  }

  wiped(yes) {
    this.done = yes;
    this.root.classList.toggle('shown', yes);
  }

  play(yes) {
    this.playing = yes;
    this.toggle.textContent = yes ? 'Pause' : 'Play';
    this.next();
  }

  next() {
    clearTimeout(this.timer);
    // a pause always lands on a finished pair
    if (this.done && (!this.playing || !this.onScreen)) return;
    this.timer = setTimeout(() => {
      if (this.done) { this.wiped(false); this.show((this.at + 1) % this.count); } else this.wiped(true);
      this.next();
    }, this.done ? this.hold : this.first);
  }
}

const plates = document.querySelector('.plates');
new Demo(plates, PLATES.map((p) => ({
  first: { src: `img/plates/${p.file}-photo.webp`, alt: `Drawing of an invented license plate, ${p.why}` },
  second: { src: `img/plates/${p.file}-clean.webp`, alt: `The same plate drawn clean. It reads ${p.number}` },
})), {
  first: 900,
  hold: 5600,
  // each symbol on the plate turns into its meaning
  change(at) {
    const p = PLATES[at];
    const facts = [[p.country, COUNTRY], [p.state, STATE], [p.category, CATEGORY]];
    plates.querySelectorAll('dd').forEach((dd, n) => {
      const [symbol, words] = facts[n];
      dd.querySelector('path').setAttribute('d', ICON[symbol]);
      dd.querySelector('span').textContent = words[symbol];
    });
  },
});

new Demo(document.querySelector('.maps'), [1, 2, 3].map((n) => ({
  first: { src: `img/maps/${n}-photo.jpg`, alt: 'Aerial photo of a city' },
  second: { src: `img/maps/${n}-map.jpg`, alt: 'The street map the model drew from that photo' },
})), { first: 1100, hold: 3600 });
