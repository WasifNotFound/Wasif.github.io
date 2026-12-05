// Scroll-driven timeline: spine fill, node states, card reveal.
const spine = document.querySelector('.spine');
const fill = document.querySelector('.fill');
const nodes = [...document.querySelectorAll('.node')];
const cards = document.querySelectorAll('.card');
const orb = document.querySelector('.orb');

const io = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  });
}, { threshold: 0.2 });
cards.forEach((c) => io.observe(c));

// Spine runs exactly from the first node to the last node
function fitSpine() {
  const t = spine.parentElement.getBoundingClientRect();
  const a = nodes[0].getBoundingClientRect();
  const b = nodes[nodes.length - 1].getBoundingClientRect();
  const top = a.top + a.height / 2 - t.top;
  const end = b.top + b.height / 2 - t.top;
  spine.style.top = top + 'px';
  spine.style.bottom = 'auto';
  spine.style.height = (end - top) + 'px';
}

let cur = 0, target = 0, ys = [], first = true;
const smoothOff = matchMedia('(prefers-reduced-motion: reduce)').matches;

function update() {
  fitSpine();
  const mid = window.innerHeight * 0.5;
  const sTop = spine.getBoundingClientRect().top;

  // node centers, measured from the top of the spine
  ys = nodes.map((n) => {
    const r = n.getBoundingClientRect();
    return r.top + r.height / 2 - sTop;
  });

  // where the orb should be, with a sticky snap onto each node
  let h = Math.min(Math.max(mid - sTop, 0), spine.offsetHeight);
  const DEAD = 45, R = 110;
  for (const y of ys) {
    const d = h - y, a = Math.abs(d);
    if (a < R) {
      const t = Math.max(0, (a - DEAD) / (R - DEAD));
      h = y + Math.sign(d) * R * (t * t * (3 - 2 * t));
      break;
    }
  }
  target = h;
  if (first) { cur = target; first = false; }

  cards.forEach((c) => {
    const r = c.getBoundingClientRect();
    c.classList.toggle('lit', Math.abs((r.top + r.bottom) / 2 - mid) < window.innerHeight * 0.3);
  });
}

// Glide: the orb eases toward the target every frame
let last = performance.now();
function glide(now) {
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  cur = smoothOff ? target : cur + (target - cur) * (1 - Math.exp(-dt * SPEED));
  if (Math.abs(target - cur) < 0.05) cur = target;
  fill.style.height = cur + 'px';
  orb.style.top = cur + 'px';
  nodes.forEach((n, i) => n.classList.toggle('on', ys[i] <= cur + 0.5));
  requestAnimationFrame(glide);
}
const SPEED = 6; // lower = floatier, higher = snappier
requestAnimationFrame(glide);

let ticking = false;
function onScroll() {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(() => { update(); ticking = false; });
}
addEventListener('scroll', onScroll, { passive: true });
addEventListener('resize', onScroll);
update();

// Particle background: denser, faster, reacts to the mouse
const cv = document.getElementById('bg');
const ctx = cv.getContext('2d');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
let W, H, dots = [];
const mouse = { x: null, y: null };
addEventListener('mousemove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; });
addEventListener('mouseout', () => { mouse.x = mouse.y = null; });

function resize() {
  const d = window.devicePixelRatio || 1;
  W = document.documentElement.clientWidth; // excludes the scrollbar
  H = window.innerHeight;
  cv.style.width = W + 'px';   // forces the canvas to match the screen
  cv.style.height = H + 'px';
  cv.width = W * d; cv.height = H * d;
  ctx.setTransform(d, 0, 0, d, 0, 0);
  const n = Math.min(180, Math.round(W * H / 9000));
  dots = Array.from({ length: n }, () => ({
    x: Math.random() * W, y: Math.random() * H, r: Math.random() * 2 + 0.6,
    vx: (Math.random() - 0.5) * 0.7, vy: (Math.random() - 0.5) * 0.7 }));
}

function draw() {
  ctx.clearRect(0, 0, W, H);
  dots.forEach((p, i) => {
    if (!reduce) {
      p.x += p.vx; p.y += p.vy;
      if (p.x < 0 || p.x > W) p.vx *= -1;
      if (p.y < 0 || p.y > H) p.vy *= -1;
    }
    ctx.fillStyle = 'rgba(150, 170, 255, .8)';
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
    for (let j = i + 1; j < dots.length; j++) {
      const q = dots[j], d = Math.hypot(p.x - q.x, p.y - q.y);
      if (d < 140) {
        ctx.strokeStyle = `rgba(120, 150, 255, ${0.28 * (1 - d / 140)})`;
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
      }
    }
    if (mouse.x !== null) {
      const d = Math.hypot(p.x - mouse.x, p.y - mouse.y);
      if (d < 180) {
        ctx.strokeStyle = `rgba(91, 124, 255, ${0.5 * (1 - d / 180)})`;
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(mouse.x, mouse.y); ctx.stroke();
      }
    }
  });
  if (!reduce) requestAnimationFrame(draw);
}
resize(); draw();
addEventListener('resize', () => { resize(); if (reduce) draw(); });

// Paper popups: Read opens the matching <dialog>; X, backdrop click or Esc closes it
document.querySelectorAll('[data-open]').forEach((a) => {
  a.addEventListener('click', (e) => {
    e.preventDefault();
    document.getElementById(a.dataset.open).showModal();
  });
});
document.querySelectorAll('dialog').forEach((d) => {
  d.addEventListener('click', (e) => {
    if (e.target === d || e.target.closest('[data-close]')) d.close();
  });
});

// Paper popups: smooth open and close
const motionOff = matchMedia('(prefers-reduced-motion: reduce)').matches;
function closeDlg(d) {
  if (!d.open || d.classList.contains('closing')) return;
  if (motionOff) { d.close(); return; }
  d.classList.add('closing');
  d.addEventListener('animationend', () => { d.classList.remove('closing'); d.close(); }, { once: true });
}
document.querySelectorAll('[data-open]').forEach((a) => {
  a.addEventListener('click', (e) => {
    e.preventDefault();
    const d = document.getElementById(a.dataset.open);
    d.showModal();
    d.querySelector('.body').scrollTop = 0;
  });
});
document.querySelectorAll('dialog').forEach((d) => {
  d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('[data-close]')) closeDlg(d); });
  d.addEventListener('cancel', (e) => { e.preventDefault(); closeDlg(d); }); // Esc key
});

addEventListener('load', update);
