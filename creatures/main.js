// ===== Paramètres =====
const SIM_STEPS = 600;   // durée d'une génération (600 pas ≈ 10 s en vitesse 1)
const GRAVITY = 0.3;
const PX_PER_M = 100;    // 100 px = 1 mètre

// Corps fixe : 4 nœuds, tous reliés entre eux (6 muscles)
const BODY = [[0, -10], [60, -10], [0, -60], [60, -60]];
const MUSCLES = [];
for (let i = 0; i < BODY.length; i++)
  for (let j = i + 1; j < BODY.length; j++) MUSCLES.push([i, j]);

// ADN : [amplitude, phase] par muscle + adhérence par nœud + rythme
const GENES = MUSCLES.length * 2 + BODY.length + 1;
const START_X = BODY.reduce((s, p) => s + p[0], 0) / BODY.length;

// ===== Interface =====
const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');
const ui = {
  pop: document.getElementById('pop'),
  mut: document.getElementById('mut'),
  speed: document.getElementById('speed'),
};
document.querySelectorAll('input').forEach(input => {
  const span = input.nextElementSibling;
  const update = () => (span.textContent = input.value);
  input.addEventListener('input', update);
  update();
});

function resize() {
  canvas.width = canvas.clientWidth;
  canvas.height = canvas.clientHeight;
}
addEventListener('resize', resize);
resize();

// ===== Créatures =====
const clamp = v => Math.min(1, Math.max(0, v));
const randomGenome = () => Array.from({ length: GENES }, () => Math.random());

function createCreature(genome) {
  const nodes = BODY.map(([x, y], i) => ({
    x, y, px: x, py: y,
    fr: genome[MUSCLES.length * 2 + i],        // adhérence au sol (0 à 1)
  }));
  const muscles = MUSCLES.map(([a, b], k) => ({
    a, b,
    base: Math.hypot(BODY[b][0] - BODY[a][0], BODY[b][1] - BODY[a][1]),
    amp: genome[2 * k] * 0.35,                 // jusqu'à ±35 % de longueur
    phase: genome[2 * k + 1] * Math.PI * 2,
  }));
  const speed = 0.03 + genome[GENES - 1] * 0.12; // rythme des contractions
  return { genome, nodes, muscles, speed, fitness: 0 };
}

const centerX = c => c.nodes.reduce((s, n) => s + n.x, 0) / c.nodes.length;

// ===== Physique (intégration de Verlet) =====
function step(c, t) {
  // 1. Inertie + gravité
  for (const n of c.nodes) {
    const vx = (n.x - n.px) * 0.99;
    const vy = (n.y - n.py) * 0.99;
    n.px = n.x; n.py = n.y;
    n.x += vx;
    n.y += vy + GRAVITY;
  }
  // 2. Muscles (contraintes de longueur), plusieurs passes pour la rigidité
  for (let it = 0; it < 10; it++) {
    for (const m of c.muscles) {
      const A = c.nodes[m.a], B = c.nodes[m.b];
      const target = m.base * (1 + m.amp * Math.sin(t * c.speed + m.phase));
      const dx = B.x - A.x, dy = B.y - A.y;
      const d = Math.hypot(dx, dy) || 1e-6;
      const k = ((d - target) / d) * 0.5;
      A.x += dx * k; A.y += dy * k;
      B.x -= dx * k; B.y -= dy * k;
    }
    for (const n of c.nodes) if (n.y > 0) n.y = 0;
  }
  // 3. Sol : friction selon l'adhérence du nœud
  for (const n of c.nodes) {
    if (n.y >= 0) {
      n.y = 0;
      n.py = 0;
      n.x = n.px + (n.x - n.px) * (1 - n.fr);
    }
  }
}

// ===== Algorithme génétique =====
let population = [];
let generation = 1;
let t = 0;
let history = [];

function newPopulation(genomes) {
  population = genomes.map(createCreature);
  t = 0;
}

function pick() { // sélection par tournoi (3 candidats)
  let best = null;
  for (let i = 0; i < 3; i++) {
    const c = population[(Math.random() * population.length) | 0];
    if (!best || c.fitness > best.fitness) best = c;
  }
  return best;
}

function evolve() {
  for (const c of population) c.fitness = centerX(c) - START_X;
  population.sort((a, b) => b.fitness - a.fitness);
  history.push(population[0].fitness);

  const size = +ui.pop.value;
  const rate = +ui.mut.value / 100;
  const next = [population[0].genome, population[1].genome]; // élitisme

  while (next.length < size) {
    const a = pick(), b = pick();
    next.push(a.genome.map((g, i) => {
      let v = Math.random() < 0.5 ? g : b.genome[i];        // croisement
      if (Math.random() < rate) v = clamp(v + (Math.random() - 0.5) * 0.4); // mutation
      return v;
    }));
  }
  generation++;
  newPopulation(next);
}

function restart() {
  generation = 1;
  history = [];
  newPopulation(Array.from({ length: +ui.pop.value }, randomGenome));
}

function skip(n) { // avance rapide sans affichage
  for (let g = 0; g < n; g++) {
    while (t < SIM_STEPS) { population.forEach(c => step(c, t)); t++; }
    evolve();
  }
}

document.getElementById('restart').onclick = restart;
document.getElementById('skip').onclick = () => skip(10);

// ===== Dessin =====
function draw() {
  const W = canvas.width, H = canvas.height;
  const groundY = H - 60;
  const leader = population.reduce((a, b) => (centerX(b) > centerX(a) ? b : a));
  const camX = centerX(leader) - W / 3;

  ctx.clearRect(0, 0, W, H);

  // Sol et graduations
  ctx.fillStyle = '#888';
  ctx.font = '12px sans-serif';
  ctx.fillRect(0, groundY, W, 2);
  for (let x = Math.floor(camX / PX_PER_M) * PX_PER_M; x < camX + W; x += PX_PER_M) {
    const sx = x - camX;
    ctx.fillRect(sx, groundY, 1, 10);
    ctx.fillText(x / PX_PER_M + ' m', sx + 3, groundY + 22);
  }

  // Créatures (la créature en tête est dessinée en dernier, en rouge)
  for (const c of population) if (c !== leader) drawCreature(c, camX, groundY, false);
  drawCreature(leader, camX, groundY, true);

  // Textes
  ctx.fillStyle = '#000';
  ctx.font = '16px sans-serif';
  const last = history.length ? (history[history.length - 1] / PX_PER_M).toFixed(2) : '-';
  ctx.fillText(`Génération ${generation}`, 10, 24);
  ctx.fillText(`Temps restant : ${((SIM_STEPS - t) / 60).toFixed(1)} s`, 10, 46);
  ctx.fillText(`En tête : ${((centerX(leader) - START_X) / PX_PER_M).toFixed(2)} m`, 10, 68);
  ctx.fillText(`Record génération précédente : ${last} m`, 10, 90);

  drawChart(W - 230, 10, 220, 90);
}

function drawCreature(c, camX, groundY, best) {
  ctx.globalAlpha = best ? 1 : 0.2;
  ctx.strokeStyle = best ? '#e63946' : '#333';
  ctx.lineWidth = 3;
  for (const m of c.muscles) {
    const A = c.nodes[m.a], B = c.nodes[m.b];
    ctx.beginPath();
    ctx.moveTo(A.x - camX, groundY + A.y);
    ctx.lineTo(B.x - camX, groundY + B.y);
    ctx.stroke();
  }
  ctx.lineWidth = 1;
  for (const n of c.nodes) {
    ctx.beginPath();
    ctx.arc(n.x - camX, groundY + n.y, 6, 0, Math.PI * 2);
    ctx.fillStyle = `hsl(0, 0%, ${90 - n.fr * 80}%)`; // foncé = adhère, clair = glisse
    ctx.fill();
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function drawChart(x, y, w, h) {
  ctx.strokeStyle = '#888';
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = '#000';
  ctx.font = '12px sans-serif';
  ctx.fillText('Record par génération', x + 5, y + 14);
  if (history.length < 2) return;
  const max = Math.max(...history, 1);
  const min = Math.min(...history, 0);
  ctx.strokeStyle = '#e63946';
  ctx.lineWidth = 2;
  ctx.beginPath();
  history.forEach((v, i) => {
    const px = x + (i / (history.length - 1)) * w;
    const py = y + h - ((v - min) / (max - min)) * (h - 20);
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  });
  ctx.stroke();
}

// ===== Boucle principale =====
function frame() {
  const steps = +ui.speed.value;
  for (let s = 0; s < steps; s++) {
    for (const c of population) step(c, t);
    t++;
    if (t >= SIM_STEPS) evolve();
  }
  draw();
  requestAnimationFrame(frame);
}

restart();
frame();

