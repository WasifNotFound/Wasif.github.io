// Scroll-driven timeline: spine fill, node states, card reveal.
const spine = document.querySelector('.spine');
const fill = document.querySelector('.fill');
const nodes = [...document.querySelectorAll('.node')];
const cards = document.querySelectorAll('.card');
const orb = document.querySelector('.orb');

// Reveal each card once when it enters the viewport (CSS handles the 20px slide)
const io = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  });
}, { threshold: 0.2 });
cards.forEach((c) => io.observe(c));

// Fill the spine up to the middle of the viewport; fill nodes the fill has reached
function update() {
  const mid = window.innerHeight * 0.5;
  const h = Math.min(Math.max(mid - spine.getBoundingClientRect().top, 0), spine.offsetHeight);
  fill.style.height = h + 'px';
  orb.style.top = h + 'px'; // neon circle follows the fill tip
  nodes.forEach((n) => {
    const r = n.getBoundingClientRect();
    n.classList.toggle('on', r.top + r.height / 2 <= mid);
  });
  cards.forEach((c) => { // light up cards whose center is within 30% of the screen height from the middle
    const r = c.getBoundingClientRect();
    c.classList.toggle('lit', Math.abs((r.top + r.bottom) / 2 - mid) < window.innerHeight * 0.3);
  });
}

// Throttle to one update per animation frame
let ticking = false;
function onScroll() {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(() => { update(); ticking = false; });
}
addEventListener('scroll', onScroll, { passive: true });
addEventListener('resize', onScroll);
update();

// Particle background: drifting dots with faint lines between close ones (static if reduced motion)
const cv = document.getElementById('bg');
const ctx = cv.getContext('2d');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
let W, H, dots = [];
function resize() {
  const d = window.devicePixelRatio || 1;
  W = window.innerWidth; H = window.innerHeight;
  cv.width = W * d; cv.height = H * d;
  ctx.setTransform(d, 0, 0, d, 0, 0);
  const n = Math.min(90, Math.round(W * H / 18000)); // change 18000 for more or fewer particles
  dots = Array.from({ length: n }, () => ({
    x: Math.random() * W, y: Math.random() * H, r: Math.random() * 1.5 + 0.5,
    vx: (Math.random() - 0.5) * 0.3, vy: (Math.random() - 0.5) * 0.3 }));
}
function draw() {
  ctx.clearRect(0, 0, W, H);
  dots.forEach((p, i) => {
    if (!reduce) {
      p.x += p.vx; p.y += p.vy;
      if (p.x < 0 || p.x > W) p.vx *= -1;
      if (p.y < 0 || p.y > H) p.vy *= -1;
    }
    ctx.fillStyle = 'rgba(150, 170, 255, .55)';
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
    for (let j = i + 1; j < dots.length; j++) {
      const q = dots[j], d = Math.hypot(p.x - q.x, p.y - q.y);
      if (d < 120) {
        ctx.strokeStyle = `rgba(120, 150, 255, ${0.15 * (1 - d / 120)})`;
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
      }
    }
  });
  if (!reduce) requestAnimationFrame(draw);
}
resize(); draw();
addEventListener('resize', () => { resize(); if (reduce) draw(); });


// Download panel: click a card (or its Show files button) to open or close it
document.querySelectorAll('.card.has-files').forEach((card) => {
  const btn = card.querySelector('.more');
  const toggle = () => {
    const open = card.classList.toggle('open');
    btn.setAttribute('aria-expanded', open);
    btn.textContent = open ? 'Hide files' : 'Show files';
    setTimeout(update, 400); // card height changed, so refresh node and glow positions
  };
  btn.addEventListener('click', toggle);
  card.addEventListener('click', (e) => { if (!e.target.closest('a, button')) toggle(); });
});
