// The graph behind "How I got here": a stepped line that climbs from the first job at the
// bottom to today at the top, then splits into dotted lines, because what comes next is open.
{
  const canvas = document.querySelector('.climb');
  const section = canvas.parentElement;
  const logos = [...section.querySelectorAll('.logo')].reverse();
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  const FILL = '#e6d9c3', STEP = '#d9c4a2', LINE = '#c9a77d', DOT = '#b0481f';
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  let shown = 0;
  let started = false;

  function draw() {
    const box = section.getBoundingClientRect();
    const px = 4, W = Math.ceil(box.width / px), H = Math.ceil(box.height / px);
    canvas.width = W;
    canvas.height = H;
    const c = canvas.getContext('2d');
    const rect = (color, x, y, w, h) => { c.fillStyle = color; c.fillRect(Math.round(x), Math.round(y), w, h); };

    // one point beside each logo, further right the higher it is, clear of the names and dates
    const wrap = section.querySelector('ol').getBoundingClientRect();
    const narrow = box.width < 700;
    const [from, to] = narrow ? [0.46, 0.92] : box.width < 1100 ? [0.68, 0.95] : [0.5, 0.7];
    const line = narrow ? '#dfcdaf' : LINE; // softer where it runs behind words
    const stops = logos.map((logo, n) => {
      const l = logo.getBoundingClientRect();
      return {
        x: Math.round((wrap.left - box.left + wrap.width * (from + (to - from) * n / (logos.length - 1))) / px),
        y: Math.round((l.top - box.top + l.height / 2) / px),
      };
    });
    const points = [{ x: 0, y: H - 4 }, ...stops];
    const now = points[points.length - 1];

    // the line goes up in uneven steps
    const height = (x) => {
      const n = points.findIndex((p, k) => k > 0 && x <= p.x);
      if (n < 0) return now.y;
      const a = points[n - 1], b = points[n], steps = Math.max(2, Math.round((b.x - a.x) / 7));
      const along = Math.floor((x - a.x) / (b.x - a.x) * steps) / steps;
      const at = n === 1 ? along * along : along; // a slow start, below the first job
      const dip = at > 0 && Math.round(along * steps) % 3 === 2 ? 2 : 0;
      return Math.round(a.y + (b.y - a.y) * at) + dip;
    };
    const reach = Math.round(now.x * shown);
    for (let x = 0; x <= reach; x++) {
      const y = height(x), before = x ? height(x - 1) : y;
      rect(FILL, x, y, 1, H - y);
      // the edge crumbles into dots further down
      for (let d = 2; d < 14; d++) if ((x + d) % 2 === 0 && (d < 6 || (x + d * 3) % 4 === 0)) rect(STEP, x, y + d, 1, 1);
      rect(line, x, Math.min(y, before), 1, Math.abs(before - y) + 1);
    }
    if (shown === 1) {
      // the ground ahead thins out too
      const fade = narrow ? 14 : W * 0.26;
      for (let x = now.x + 1; x < W && x < now.x + fade; x++) for (let y = now.y; y < H; y++) {
        if (BAYER[(y & 3) * 4 + (x & 3)] < 16 * (1 - (x - now.x) / fade)) rect(FILL, x, y, 1, 1);
      }
    }
    stops.forEach((p, n) => {
      if (p.x > reach) return;
      const last = n === stops.length - 1;
      rect('#f0e9dc', p.x - 3, p.y - 3, 7, 7);
      rect(last ? DOT : '#8f6243', p.x - 2, p.y - 2, 5, 5);
    });
    if (shown === 1) {
      for (const [k, rise] of [1.5, 0.95, 0.45].entries()) {
        for (let x = now.x + 6; x < W; x += 3) rect(k === 1 ? DOT : LINE, x, now.y - (x - now.x) * rise * (narrow ? 1.5 : 0.62) - (x % 2), 1, 1);
      }
    }
  }

  function climb() {
    if (started) return;
    started = true;
    if (still.matches) { shown = 1; draw(); return; }
    const start = performance.now();
    const step = (t) => {
      shown = Math.min(1, Math.max(0, (t - start) / 1800));
      draw();
      if (shown < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  new ResizeObserver(draw).observe(section);
  new IntersectionObserver((es, io) => {
    if (es.some((e) => e.isIntersecting)) { io.disconnect(); climb(); }
  }, { threshold: 0.25 }).observe(section);
}
