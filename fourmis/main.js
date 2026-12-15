// ===== Paramètres =====
const ANTS = 80;          // fourmis par colonie
const GEN_STEPS = 1200;   // durée d'une génération (pas)
const CELL = 5;           // taille d'une case de phéromone
const FOOD_START = 6;     // sources de nourriture au départ
const FOOD_AMOUNT = 40;   // unités par source
const GENES = 6;

const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');
const W = canvas.width, H = canvas.height;
const GW = W / CELL, GH = H / CELL;

const ui = {
  mut: document.getElementById('mut'),
  speed: document.getElementById('speed'),
};
for (const input of Object.values(ui)) {
  const span = input.nextElementSibling;
  const update = () => span.textContent = input.value;
  input.addEventListener('input', update);
  update();
}

const COLORS = ['#e63946', '#4cc9f0', '#ffd166'];
const NESTS = [
  { x: 100, y: 100 },
  { x: 700, y: 100 },
  { x: W / 2, y: H - 80 },
];

let colonies = [];
let foods = [];
let t = 0, generation = 1;
let lastScores = [0, 0, 0];

// ===== Génome → paramètres =====
function params(g) {
  return {
    attract: g[0] * 4,              // attirance pour les phéromones
    wander: 0.1 + g[1] * 0.7,       // agitation
    speed: 1 + g[2] * 1.5,          // vitesse
    deposit: 0.2 + g[3] * 1.8,      // dépôt de phéromone
    evap: 0.002 + g[4] * 0.04,      // évaporation
    sense: 4 + g[5] * 20,           // portée de détection de la nourriture
  };
}

// ===== Création =====
function randomGenome() {
  return Array.from({ length: GENES }, Math.random);
}

function createColony(i, genome) {
  const ants = Array.from({ length: ANTS }, () => ({
    x: NESTS[i].x, y: NESTS[i].y,
    a: Math.random() * Math.PI * 2,
    carrying: false,
  }));
  return { id: i, genome, ants, pher: new Float32Array(GW * GH), score: 0 };
}

function spawnFood() {
  return {
    x: 60 + Math.random() * (W - 120),
    y: 60 + Math.random() * (H - 120),
    left: FOOD_AMOUNT,
  };
}

function resetWorld() {
  foods = Array.from({ length: FOOD_START }, spawnFood);
  t = 0;
}

function restart() {
  colonies = NESTS.map((_, i) => createColony(i, randomGenome()));
  generation = 1;
  lastScores = [0, 0, 0];
  resetWorld();
}

// ===== Simulation =====
function cellIndex(x, y) {
  const cx = Math.floor(x / CELL), cy = Math.floor(y / CELL);
  if (cx < 0 || cx >= GW || cy < 0 || cy >= GH) return -1;
  return cy * GW + cx;
}

function senseDir(colony, ant, p) {
  // compare la phéromone à gauche, devant et à droite : tourne vers la plus forte
  const d = 8;
  let best = ant.a, bestV = -1;
  for (const da of [-0.6, 0, 0.6]) {
    const idx = cellIndex(ant.x + Math.cos(ant.a + da) * d, ant.y + Math.sin(ant.a + da) * d);
    const v = idx >= 0 ? colony.pher[idx] : 0;
    if (v > bestV) { bestV = v; best = ant.a + da; }
  }
  return { angle: best, value: bestV };
}

function stepAnt(colony, ant, p) {
  const nest = NESTS[colony.id];

  if (!ant.carrying) {
    // 1. nourriture à portée ?
    let target = null, bestD = p.sense;
    for (const f of foods) {
      if (f.left <= 0) continue;
      const d = Math.hypot(f.x - ant.x, f.y - ant.y);
      if (d < bestD) { bestD = d; target = f; }
    }
    if (target) {
      ant.a = Math.atan2(target.y - ant.y, target.x - ant.x);
      if (bestD < 6) { target.left--; ant.carrying = true; ant.a += Math.PI; }
    } else {
      // 2. sinon : suivre les phéromones + marche aléatoire
      const s = senseDir(colony, ant, p);
      const pull = Math.min(1, s.value * p.attract);
      ant.a += (s.angle - ant.a) * pull * 0.5;
      ant.a += (Math.random() - 0.5) * p.wander * 2;
    }
  } else {
    // retour au nid, en déposant des phéromones
    const target = Math.atan2(nest.y - ant.y, nest.x - ant.x);
    let diff = target - ant.a;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    ant.a += diff * 0.3 + (Math.random() - 0.5) * 0.1;
    const idx = cellIndex(ant.x, ant.y);
    if (idx >= 0) colony.pher[idx] = Math.min(5, colony.pher[idx] + p.deposit * 0.3);
    if (Math.hypot(nest.x - ant.x, nest.y - ant.y) < 12) {
      ant.carrying = false;
      ant.a += Math.PI;
      colony.score++;
    }
  }

  ant.x += Math.cos(ant.a) * p.speed;
  ant.y += Math.sin(ant.a) * p.speed;
  if (ant.x < 0 || ant.x > W) { ant.a = Math.PI - ant.a; ant.x = Math.max(0, Math.min(W, ant.x)); }
  if (ant.y < 0 || ant.y > H) { ant.a = -ant.a; ant.y = Math.max(0, Math.min(H, ant.y)); }
}

function evaporate(colony, p) {
  const k = 1 - p.evap;
  for (let i = 0; i < colony.pher.length; i++) colony.pher[i] *= k;
}

// ===== Évolution =====
function evolve() {
  lastScores = colonies.map(c => c.score);
  const ranked = [...colonies].sort((a, b) => b.score - a.score);
  const winner = ranked[0];
  const rate = ui.mut.value / 100;

  const genomes = colonies.map(c => {
    if (c === winner) return c.genome.slice();       // la gagnante est conservée
    // les autres repartent du génome de la gagnante, mutés
    return winner.genome.map(g =>
      Math.random() < rate ? Math.max(0, Math.min(1, g + (Math.random() - 0.5) * 0.5)) : g);
  });
  colonies = colonies.map((c, i) => createColony(i, genomes[i]));
  generation++;
  resetWorld();
}

function tick() {
  for (const c of colonies) {
    const p = params(c.genome);
    for (const ant of c.ants) stepAnt(c, ant, p);
    evaporate(c, p);
  }
  // nourriture épuisée : une nouvelle apparaît ailleurs
  foods = foods.filter(f => f.left > 0);
  while (foods.length < FOOD_START) foods.push(spawnFood());

  t++;
  if (t >= GEN_STEPS) evolve();
}

// ===== Souris =====
function mousePos(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height };
}
canvas.addEventListener('pointerdown', e => {
  const p = mousePos(e);
  if (e.button === 2) {
    foods = foods.filter(f => Math.hypot(f.x - p.x, f.y - p.y) > 20);
  } else {
    foods.push({ x: p.x, y: p.y, left: FOOD_AMOUNT });
  }
});
canvas.addEventListener('contextmenu', e => e.preventDefault());

document.getElementById('restart').onclick = restart;
document.getElementById('skip').onclick = () => {
  const target = generation + 5;
  while (generation < target) tick();
};

// ===== Dessin =====
function draw() {
  ctx.clearRect(0, 0, W, H);

  // phéromones (une teinte par colonie)
  for (const c of colonies) {
    ctx.fillStyle = COLORS[c.id];
    for (let i = 0; i < c.pher.length; i++) {
      const v = c.pher[i];
      if (v < 0.05) continue;
      ctx.globalAlpha = Math.min(0.6, v * 0.3);
      ctx.fillRect((i % GW) * CELL, Math.floor(i / GW) * CELL, CELL, CELL);
    }
  }
  ctx.globalAlpha = 1;

  // nourriture
  ctx.fillStyle = '#7bd389';
  for (const f of foods) {
    ctx.beginPath();
    ctx.arc(f.x, f.y, 3 + f.left / 8, 0, Math.PI * 2);
    ctx.fill();
  }

  // nids
  NESTS.forEach((n, i) => {
    ctx.strokeStyle = COLORS[i];
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(n.x, n.y, 12, 0, Math.PI * 2);
    ctx.stroke();
  });

  // fourmis
  for (const c of colonies) {
    ctx.fillStyle = COLORS[c.id];
    for (const a of c.ants) {
      ctx.fillRect(a.x - 1.5, a.y - 1.5, 3, 3);
      if (a.carrying) {
        ctx.fillStyle = '#fff';
        ctx.fillRect(a.x - 1, a.y - 1, 2, 2);
        ctx.fillStyle = COLORS[c.id];
      }
    }
  }

  // infos
  ctx.fillStyle = '#fff';
  ctx.font = '14px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`Génération ${generation}`, 10, H - 10);
  ctx.fillRect(10, H - 30, (t / GEN_STEPS) * 120, 4);
  colonies.forEach((c, i) => {
    ctx.fillStyle = COLORS[i];
    ctx.fillText(`Colonie ${i + 1} : ${c.score}  (préc. ${lastScores[i]})`, W - 220, H - 50 + i * 18);
  });
}

// ===== Boucle principale =====
function frame() {
  for (let s = 0; s < +ui.speed.value; s++) tick();
  draw();
  requestAnimationFrame(frame);
}

restart();
frame();

