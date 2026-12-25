// The road on the front page: a pixel drawing on a canvas, redrawn about 20 times a second.
// Fog, rain, snow and night all add doubt. The more doubt, the more the paths spread and change,
// and the car slows, wavers and in the end stops.
class Road {
  state = { fog: 35, rain: 0, snow: 0, night: 0, playing: true };
  // darkest to lightest, then the one accent
  tones = ['#1d1611', '#4d3527', '#8f6243', '#cfae87', '#f6eddc'];
  accent = '#c2532a';
  question = ['.###.', '#...#', '...##', '..#..', '..#..', '.....', '..#..'];
  bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);

  constructor(root) {
    this.canvas = root.querySelector('canvas');
    this.wrap = this.canvas.parentElement;
    this.paths = root.querySelector('[data-paths]');
    this.says = root.querySelector('[data-says]');
    this.gauge = root.querySelector('.gauge');
    this.toggle = root.querySelector('[data-toggle]');
    this.dials = [...root.querySelectorAll('.dial')];
    this.still = window.matchMedia('(prefers-reduced-motion: reduce)');

    this.dials.forEach((d) => d.addEventListener('input', () => this.set({ [d.name]: Number(d.value) })));
    this.toggle.addEventListener('click', () => this.set({ playing: !this.state.playing }));
    root.querySelector('[data-clear]').addEventListener('click', () => this.set({ fog: 0, rain: 0, snow: 0, night: 0 }));
    const settle = () => { this.set({ playing: !this.still.matches }); this.widen(); };
    this.still.addEventListener('change', settle);
    new ResizeObserver(() => { this.size(); this.widen(); }).observe(this.wrap);
    new IntersectionObserver((es) => { this.onScreen = es[es.length - 1].isIntersecting; this.run(); }).observe(this.wrap);
    document.addEventListener('scroll', () => this.widen(), { passive: true });
    this.size();
    settle();
  }

  set(change) {
    const was = this.state.playing;
    Object.assign(this.state, change);
    const u = this.doubt();
    const paths = 1 + 2 * Math.round(Math.min(1, u * 1.05) * 4);
    const says = u < 0.2 ? 'The road is clear. It sees one path and takes it.'
      : u < 0.5 ? 'It is less sure now. Several paths look possible, so it slows down.'
      : u < 0.8 ? 'It is confused. It keeps changing its mind, so it wavers and crawls.'
      : 'It can no longer tell which path is real, so it stops.';
    const percent = Math.round(u * 100);
    this.gauge.setAttribute('aria-valuenow', percent);
    this.gauge.querySelector('b').textContent = percent + '%';
    this.gauge.querySelectorAll('i').forEach((bar, n) => bar.classList.toggle('on', percent >= n * 10 + 5));
    this.paths.textContent = paths === 1 ? '1 path' : paths + ' paths';
    if (this.says.textContent !== says) this.says.textContent = says;
    this.toggle.textContent = this.state.playing ? 'Pause' : 'Play';
    this.dials.forEach((d) => { d.value = this.state[d.name]; d.previousElementSibling.lastElementChild.textContent = d.value; });
    if (was !== this.state.playing) this.run();
    else if (!this.state.playing) this.draw();
  }

  // the picture starts inset and reaches both edges as it scrolls up the screen
  widen() {
    const top = this.wrap.getBoundingClientRect().top / (window.innerHeight || 1);
    let p = Math.min(1, Math.max(0, (0.44 - top) / 0.38));
    if (this.still.matches) p = 1;
    p = p * p * (3 - 2 * p);
    const side = this.wrap.clientWidth < 640 ? 5 : 10;
    this.wrap.style.clipPath = 'inset(0 ' + ((1 - p) * side).toFixed(2) + '% round ' + ((1 - p) * 22).toFixed(1) + 'px)';
  }

  size() {
    const w = this.wrap.clientWidth, h = this.wrap.clientHeight;
    if (!w || !h) return;
    const px = Math.max(3, Math.round(w / 330));
    this.W = Math.ceil(w / px); this.H = Math.ceil(h / px);
    this.canvas.width = this.W; this.canvas.height = this.H;
    this.ctx = this.canvas.getContext('2d');
    this.img = this.ctx.createImageData(this.W, this.H);
    this.buf = new Uint32Array(this.img.data.buffer);
    this.lum = new Float32Array(this.W * this.H);
    this.hot = new Float32Array(this.W * this.H);
    this.draw();
  }

  doubt() {
    const { fog, rain, snow, night } = this.state;
    return 1 - (1 - 0.96 * fog / 100) * (1 - 0.62 * rain / 100) * (1 - 0.62 * snow / 100) * (1 - 0.5 * night / 100);
  }

  run() {
    cancelAnimationFrame(this.raf);
    if (!this.state.playing || !this.onScreen) { this.draw(); return; }
    let last = performance.now();
    const step = (now) => {
      this.raf = requestAnimationFrame(step);
      const dt = now - last;
      if (dt < 48) return;
      last = now;
      const want = Math.max(0, 1 - this.doubt() / 0.8);
      this.v = this.v === undefined ? want : this.v + (want - this.v) * 0.08;
      if (this.v < 0.01 && want === 0) this.v = 0;
      this.s = (this.s || 0) + this.v * Math.min(dt, 90) * 0.011;
      this.t = (this.t || 0) + Math.min(dt, 90) / 1000;
      // an unsure driver drifts from side to side, and stays where it stopped
      const pull = 0.62 * this.doubt() * (Math.sin(this.t * 2.1) + 0.5 * Math.sin(this.t * 3.7 + 1));
      const turn = (pull - (this.drift || 0)) * 0.16 * Math.min(1, this.v * 4);
      this.drift = (this.drift || 0) + turn;
      this.lean = Math.max(-1, Math.min(1, turn * 22));
      this.draw();
    };
    this.raf = requestAnimationFrame(step);
  }

  hash(n) { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); }

  draw() {
    if (!this.buf) return;
    const { W, H, lum, hot } = this;
    const s = (this.s || 0) + 20, t = this.t || 0;
    const fog = this.state.fog / 100, rain = this.state.rain / 100, snow = this.state.snow / 100, night = this.state.night / 100;
    const u = this.doubt();
    const mix = (a, b, k) => a + (b - a) * k;
    const hor = Math.round(H * 0.38), K = H - hor, F = Math.min(H * 0.6, W * 0.62);
    const C = (q) => 9 * Math.sin(q * 0.045) + 5 * Math.sin(q * 0.021 + 1);
    const slope = (C(s + 0.5) - C(s - 0.5));
    const X = (z) => C(s + z) - C(s) - slope * z;
    const haze = 0.003 + fog * fog * 0.4 + rain * 0.012 + snow * 0.03;
    const veil = (z) => 1 - Math.exp(-haze * Math.max(0, z - 1.2));
    const fogL = mix(0.9, 0.3, night);
    hot.fill(0);

    // sky, with a sun that sets and a moon that rises
    const heavy = 1 - 0.32 * rain - 0.14 * snow;
    const skyFog = Math.min(1, fog * 1.15);
    const sr = H * 0.17, sx = W * 0.71, sy = mix(hor * 0.5, hor + sr * 1.3, Math.min(1, night * 1.5));
    const mr = H * 0.055, mx = W * 0.3, my = mix(hor + mr * 2, hor * 0.3, Math.max(0, night * 1.6 - 0.6));
    for (let y = 0; y < hor; y++) {
      const base = mix(mix(0.72, 0.93, y / hor) * heavy, mix(0.03, 0.26, Math.pow(y / hor, 2)), night);
      for (let x = 0; x < W; x++) {
        let L = base, A = 0;
        const dx = x - sx, dy = y - sy;
        if (dx * dx + dy * dy < sr * sr && !(dy > 0 && (y % 6) < 1 + dy / sr * 3)) A = (1 - skyFog * 0.92) * (1 - rain * 0.75) * (1 - snow * 0.5);
        const ex = x - mx, ey = y - my;
        if (night > 0.35 && ex * ex + ey * ey < mr * mr) L = (ex + mr * 0.45) * (ex + mr * 0.45) + (ey - mr * 0.1) * (ey - mr * 0.1) < mr * mr * 0.62 ? L + 0.1 : 1;
        L = mix(L, fogL, skyFog * (0.45 + 0.55 * y / hor));
        lum[y * W + x] = L; hot[y * W + x] = A;
      }
    }
    if (night > 0.3) for (let k = 0; k < W * 0.35; k++) {
      const x = Math.floor(this.hash(k) * W), y = Math.floor(this.hash(k + 900) * hor * 0.86);
      if (this.hash(k + 50) < (night - 0.3) * 1.4 * (1 - skyFog) * (1 - rain) && Math.sin(t * 2 + k) > -0.8) lum[y * W + x] = 1;
    }
    // a low line of trees and roofs on the horizon
    const turn = slope * 46, hv = veil(44);
    for (let x = 0; x < W; x++) {
      const q = Math.floor((x + turn) / 7), roof = this.hash(q * 3.3);
      const h = Math.round(H * 0.012 + (roof > 0.6 ? roof * H * 0.05 : H * 0.018 * (1 + Math.sin((x + turn) * 0.21) + 0.7 * Math.sin((x + turn) * 0.47))));
      for (let y = hor - h; y < hor; y++) {
        const lit = roof > 0.6 && night > 0.4 && (y % 3) === 0 && ((x + Math.floor(turn)) % 3) === 0 && this.hash(q + y) > 0.4;
        lum[y * W + x] = mix(lit ? 0.95 : mix(0.42, 0.07, night), fogL, hv); hot[y * W + x] = 0;
      }
    }

    // ground and road
    for (let y = hor; y < H; y++) {
      const z = K / (y - hor + 0.6), half = F / z, cx = W / 2 + X(z) * F / z, v = veil(z);
      const band = Math.floor((s + z) / 3) % 2, dash = ((s + z) % 5) < 2.4, reach = Math.exp(-z / 11);
      for (let x = 0; x < W; x++) {
        const r = (x - cx) / half, a = Math.abs(r);
        let L;
        if (a < 1) {
          L = mix(0.27, 0.62, snow * 0.8);
          if (a > 0.9) L = 0.88; else if (a < 0.028 && dash) L = 0.95;
          if (snow > 0.05 && (Math.abs(a - 0.4) < 0.07)) L = mix(L, 0.4, snow);
          if (rain > 0.05 && ((x * 7 + y * 13 + Math.floor(t * 9)) % 23) === 0) L += 0.5 * rain;
        } else {
          L = mix(band ? 0.66 : 0.58, 0.97, snow * 0.92);
          if (a < 1.12) L = mix(0.46, 0.9, snow);
        }
        L *= heavy > 0.8 ? 1 : 0.8 + heavy * 0.2;
        const beam = Math.max(0, 1 - Math.pow(Math.abs(x - W / 2 - X(z) * F / z * 0.4) / (half * (0.5 + z * 0.16)), 3));
        L = mix(L, L * 0.16 + (0.12 + L * 1.15) * beam * reach, night);
        lum[y * W + x] = mix(L, fogL, v);
      }
    }

    // roadside trees and lamp posts, far to near
    const plot = (x, y, L, v) => { if (x >= 0 && x < W && y >= 0 && y < H) { const i = Math.floor(y) * W + Math.floor(x); lum[i] = mix(L, fogL, v); hot[i] = 0; } };
    const gap = 4.6, first = Math.ceil(s / gap);
    for (let k = first + 13; k >= first; k--) {
      const z = k * gap - s;
      if (z < 1.15) continue;
      const v = veil(z), f = F / z, by = hor + K / z;
      for (const side of [-1, 1]) {
        const h1 = this.hash(k * 2 + side), post = side === 1 && k % 3 === 0;
        const x0 = W / 2 + (X(z) + side * (post ? 1.3 : 1.75 + h1 * 2.2)) * f;
        if (x0 < -f || x0 > W + f) continue;
        const dim = mix(1, 0.2 + 0.7 * Math.exp(-z / 7), night);
        if (post) {
          const h = 2.1 * f, w = Math.max(1, f * 0.05);
          for (let y = by - h; y < by; y++) for (let x = x0; x < x0 + w; x++) plot(x, y, 0.16 * dim, v);
          for (let x = x0 - f * 0.4; x < x0 + w; x++) plot(x, by - h, 0.16 * dim, v);
          if (night > 0.3) { const g = Math.max(1, f * 0.13); for (let y = -g; y <= g; y++) for (let x = -g; x <= g; x++) if (x * x + y * y <= g * g) plot(x0 - f * 0.4 + x, by - h + g + y, 1, v * 0.75); }
          continue;
        }
        const h = (1.5 + h1 * 1.1) * f, r = h * 0.36, w = Math.max(1, f * 0.09);
        for (let y = by - h * 0.4; y < by; y++) for (let x = x0 - w / 2; x < x0 + w / 2; x++) plot(x, y, 0.14 * dim, v);
        const cy = by - h * 0.66;
        for (let y = -r * 1.15; y <= r * 1.15; y++) for (let x = -r; x <= r; x++) {
          const e = (x * x) / (r * r) + (y * y) / (r * r * 1.32);
          if (e > 1 - 0.22 * this.hash(Math.floor(x) * 3 + Math.floor(y) * 7 + k)) continue;
          let L = 0.16 + 0.3 * Math.max(0, (x / r) * 0.6 - y / r * 0.6);
          if (snow > 0.05 && y / r < -0.95 + snow * 1.0 - Math.abs(x / r) * 0.5) L = 0.96;
          plot(x0 + x, cy + y, L * dim, v);
        }
      }
    }

    // turn brightness into five tones with an ordered dither
    const pal = this.pal || (this.pal = [...this.tones, this.accent].map((c) => { const n = parseInt(c.slice(1), 16); return (255 << 24 | (n & 255) << 16 | (n >> 8 & 255) << 8 | n >> 16) >>> 0; }));
    const { buf, bayer } = this;
    for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) {
      const b = bayer[(y & 3) * 4 + (x & 3)];
      if (hot[i] > b) { buf[i] = pal[5]; continue; }
      const q = Math.min(3.999, Math.max(0, lum[i] * 4)), k = Math.floor(q);
      buf[i] = pal[q - k > b ? k + 1 : k];
    }
    const put = (x, y, c) => { x = Math.floor(x); y = Math.floor(y); if (x >= 0 && x < W && y >= 0 && y < H) buf[y * W + x] = pal[c]; };
    const box = (x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) put(x + i, y + j, c); };

    // the paths it is considering; the solid one is its pick, which it changes more often the less sure it is
    const zc = 1.3, far = mix(34, 9, Math.min(1, u * 1.15)), drift = this.drift || 0;
    const pick = u < 0.2 ? 0 : Math.round((this.hash(Math.floor(t * (0.6 + u * 1.6))) - 0.5) * 8);
    const path = (n, wide) => {
      for (let y = hor + 1; y < H; y++) {
        const z = K / (y - hor + 0.6);
        if (z < zc + 0.3 || z > far) continue;
        if (n !== pick && bayer[(y & 3) * 4 + (n & 3)] > 0.95 - Math.abs(n) * 0.06 - u * 0.12) continue;
        const ahead = Math.max(0, z - zc) / 5.7;
        const sway = u * u * 0.5 * Math.sin(t * 2.4 + n * 1.9 + z * 0.4) * Math.min(1, ahead);
        const off = n * u * (0.62 + snow * 0.2) * Math.pow(ahead, 0.9) + sway + drift * Math.max(0, 1 - ahead * 1.4);
        const w = Math.max(1, Math.round(F * 0.045 * wide / z));
        box(W / 2 + (X(z) + off) * F / z - w / 2, y, w, 1, 5);
      }
    };
    for (let n = -4; n <= 4; n++) if (n !== pick) path(n, 1);
    path(pick, 2);

    // the car, seen from behind
    const cw = Math.round(F * 0.56 / zc), ch = Math.round(cw * 0.62), bob = this.v > 0.1 && Math.floor(t * 7) % 3 === 0 ? 1 : 0;
    const lean = Math.round((this.lean || 0) * cw * 0.09);
    const x0 = Math.round(W / 2 + drift * F / zc - cw / 2), y0 = Math.round(hor + K / zc - ch) + bob, uw = (q) => Math.max(1, Math.round(cw * q));
    box(x0 - 1, y0 + ch - 1 - bob, cw + 2, 2, 0);
    box(x0 + uw(0.06), y0 + uw(0.5), uw(0.18), uw(0.14), 0); box(x0 + cw - uw(0.24), y0 + uw(0.5), uw(0.18), uw(0.14), 0);
    box(x0 + lean + uw(0.15), y0 - 1, cw - 2 * uw(0.15), uw(0.26), 0);
    box(x0 + lean + uw(0.19), y0, cw - 2 * uw(0.19), uw(0.06), 4);
    box(x0 + lean + uw(0.21), y0 + uw(0.08), cw - 2 * uw(0.21), uw(0.13), 2);
    box(x0 + lean + uw(0.21), y0 + uw(0.08), uw(0.16), uw(0.04), 3);
    box(x0 - 1, y0 + uw(0.22), cw + 2, uw(0.33), 0);
    box(x0, y0 + uw(0.24), cw, uw(0.28), 4);
    box(x0, y0 + uw(0.43), cw, uw(0.09), 3);
    const stop = u > 0.8 ? (Math.floor(t * 3) % 2 ? 5 : 1) : u > 0.3 ? 5 : 2;
    box(x0 + uw(0.04), y0 + uw(0.28), uw(0.17), uw(0.09), stop); box(x0 + cw - uw(0.21), y0 + uw(0.28), uw(0.17), uw(0.09), stop);
    box(x0 + Math.round(cw / 2) - uw(0.12), y0 + uw(0.33), uw(0.24), uw(0.09), 1);

    // question marks over the car once it is confused
    const marks = u < 0.5 ? 0 : u < 0.8 ? 1 : 3;
    if (marks) {
      const k = Math.max(1, Math.round(W / 190)), bw = (marks * 6 + 3) * k, bh = 11 * k;
      const bx = Math.min(x0 + cw + 2 * k, W - bw - 3 * k), by = y0 - bh + k - (Math.floor(t * 3) % 2) * k;
      box(bx - k, by - k, bw + 2 * k, bh + 2 * k, 0);
      box(bx, by, bw, bh, 4);
      box(bx - k, by + bh, 3 * k, 2 * k, 0);
      for (let m = 0; m < marks; m++) this.question.forEach((row, j) => [...row].forEach((c, i) => {
        if (c === '#') box(bx + (2 + m * 6 + i) * k, by + (2 + j) * k, k, k, 5);
      }));
    }

    // rain and snow in the air
    for (let k = 0; k < rain * W * 0.9; k++) {
      const sp = 1.6 + this.hash(k) * 0.9, len = 3 + Math.floor(this.hash(k + 7) * 5);
      const y = ((this.hash(k + 31) + t * sp) % 1) * (H + 10) - 8, x = ((this.hash(k + 63) * 1.2 - 0.1) * W - y * 0.25 + W) % W;
      for (let j = 0; j < len; j++) put(x - j * 0.25, y + j, night > 0.5 || y > hor * 1.1 ? 4 : 1);
    }
    for (let k = 0; k < snow * W * 1.1; k++) {
      const near = this.hash(k) > 0.7, y = ((this.hash(k + 17) + t * (near ? 0.34 : 0.19)) % 1) * H;
      const x = (this.hash(k + 41) * W + Math.sin(t * 1.3 + k) * 3 + W) % W;
      box(x, y, near ? 2 : 1, near ? 2 : 1, 4);
    }
    this.ctx.putImageData(this.img, 0, 0);
  }
}

new Road(document.querySelector('.road'));
