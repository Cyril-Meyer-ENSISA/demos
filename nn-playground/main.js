const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");
const width = canvas.width;
const height = canvas.height;

let data = [];
let isTraining = false;

// --- Génération des données ---
function generateLinearData(n = 100) {
  data = [];
  for (let i = 0; i < n; i++) {
    let x = Math.random() * 2 - 1;
    let y = Math.random() * 2 - 1;
    let label = y > x ? 1 : 0;
    data.push({ x, y, label });
  }
  drawData();
}

function generateXORData(n = 100) {
  data = [];
  for (let i = 0; i < n; i++) {
    let x = Math.random() * 2 - 1;
    let y = Math.random() * 2 - 1;
    let label = (x * y > 0) ? 1 : 0;
    data.push({ x, y, label });
  }
  drawData();
}

// --- Dessiner la grille et les points ---
function drawGrid(predictFn, resolution = 8) {
  for (let i = 0; i < width; i += resolution) {
    for (let j = 0; j < height; j += resolution) {
      const x = (i / width) * 2 - 1;
      const y = -((j / height) * 2 - 1);
      const p = predictFn(x, y);
      // Couleur RGBA : rouge = 0, vert = 255, plus p/1-p
      ctx.fillStyle = `rgba(${(1-p)*255},${p*255},100,0.3)`;
      ctx.fillRect(i, j, resolution, resolution);
    }
  }
}

function drawData() {
  data.forEach((point) => {
    const px = (point.x + 1) / 2 * width;
    const py = height - (point.y + 1) / 2 * height;
    ctx.fillStyle = point.label === 1 ? "#00ff90" : "#ff0064";
    ctx.beginPath();
    ctx.arc(px, py, 6, 0, Math.PI * 2);
    ctx.fill();
  });
}

// --- Modèle linéaire simple ---
function trainLinearModel(epochs = 1000, lr = 0.1) {
  let w = [Math.random() * 2 - 1, Math.random() * 2 - 1];
  let b = 0;

  for (let epoch = 0; epoch < epochs; epoch++) {
    data.forEach(p => {
      let z = w[0]*p.x + w[1]*p.y + b;
      let pred = 1 / (1 + Math.exp(-z));
      let error = p.label - pred;
      w[0] += lr * error * p.x;
      w[1] += lr * error * p.y;
      b += lr * error;
    });
  }

  const predictions = data.map(p => 1 / (1 + Math.exp(-(w[0]*p.x + w[1]*p.y + b))));
  drawData(predictions);
}

function trainLinearStep(epochs = 1000, lr = 0.05) {
  if (isTraining) return;
  isTraining = true;

  let w = [Math.random() * 2 - 1, Math.random() * 2 - 1];
  let b = 0;
  let step = 0;

  const interval = setInterval(() => {
    if (step >= epochs) {
      clearInterval(interval);
      isTraining = false;
      document.getElementById("status").textContent = "Modèle linéaire entraîné !";
      return;
    }

    data.forEach(p => {
      let z = w[0]*p.x + w[1]*p.y + b;
      let pred = 1 / (1 + Math.exp(-z));
      let error = p.label - pred;
      w[0] += lr * error * p.x;
      w[1] += lr * error * p.y;
      b += lr * error;
    });

    // fonction de prédiction pour la grille
    const predictFn = (x, y) => 1 / (1 + Math.exp(-(w[0]*x + w[1]*y + b)));

    // dessiner la grille
    drawGrid(predictFn, 8);
    // dessiner les points par-dessus
    drawData();

    step++;
    document.getElementById("status").textContent = `Training linéaire... step ${step}/${epochs}`;
  }, 10); // 10ms entre chaque step
}


// --- Petit réseau de neurones 1 hidden layer ---
function trainNNModel(epochs = 2000, lr = 0.1) {
  let W1 = Array.from({length: 2}, () => Array.from({length: 4}, () => Math.random()*2-1));
  let b1 = Array(4).fill(0);
  let W2 = Array.from({length: 4}, () => Math.random()*2-1);
  let b2 = 0;

  function sigmoid(x){ return 1/(1+Math.exp(-x)); }
  function sigmoidDeriv(y){ return y*(1-y); }

  for (let epoch = 0; epoch < epochs; epoch++) {
    data.forEach(p => {
      let h = [];
      for (let j = 0; j < 4; j++) {
        let sum = W1[0][j]*p.x + W1[1][j]*p.y + b1[j];
        h[j] = sigmoid(sum);
      }
      let o = sigmoid(h.reduce((sum,v,i) => sum + v*W2[i], b2));

      let error = p.label - o;
      let dO = error * sigmoidDeriv(o);
      let dH = h.map((hj,i) => dO * W2[i] * sigmoidDeriv(hj));

      for (let i = 0; i < 2; i++)
        for (let j = 0; j < 4; j++)
          W1[i][j] += lr * dH[j] * (i===0?p.x:p.y);
      for (let j = 0; j < 4; j++)
        b1[j] += lr * dH[j];

      for (let i = 0; i < 4; i++)
        W2[i] += lr * dO * h[i];
      b2 += lr * dO;
    });
  }

  const predictions = data.map(p => {
    let h = [];
    for (let j = 0; j < 4; j++)
      h[j] = sigmoid(W1[0][j]*p.x + W1[1][j]*p.y + b1[j]);
    return sigmoid(h.reduce((sum,v,i) => sum + v*W2[i], b2));
  });
  drawData(predictions);
}

function trainNNStep(epochs = 2000, lr = 0.1) {
  if (isTraining) return;
  isTraining = true;

  let W1 = Array.from({length: 2}, () => Array.from({length: 4}, () => Math.random()*2-1));
  let b1 = Array(4).fill(0);
  let W2 = Array.from({length: 4}, () => Math.random()*2-1);
  let b2 = 0;

  function sigmoid(x){ return 1/(1+Math.exp(-x)); }
  function sigmoidDeriv(y){ return y*(1-y); }

  let step = 0;
  const interval = setInterval(() => {
    if (step >= epochs) {
      clearInterval(interval);
      isTraining = false;
      document.getElementById("status").textContent = "Réseau de neurones entraîné !";
      return;
    }

    data.forEach(p => {
      let h = [];
      for (let j = 0; j < 4; j++)
        h[j] = sigmoid(W1[0][j]*p.x + W1[1][j]*p.y + b1[j]);
      let o = sigmoid(h.reduce((sum,v,i) => sum + v*W2[i], b2));

      let error = p.label - o;
      let dO = error * sigmoidDeriv(o);
      let dH = h.map((hj,i) => dO * W2[i] * sigmoidDeriv(hj));

      for (let i = 0; i < 2; i++)
        for (let j = 0; j < 4; j++)
          W1[i][j] += lr * dH[j] * (i===0?p.x:p.y);
      for (let j = 0; j < 4; j++)
        b1[j] += lr * dH[j];

      for (let i = 0; i < 4; i++)
        W2[i] += lr * dO * h[i];
      b2 += lr * dO;
    });

    // prédiction pour la grille
    const predictFn = (x, y) => {
      let h = [];
      for (let j = 0; j < 4; j++)
        h[j] = sigmoid(W1[0][j]*x + W1[1][j]*y + b1[j]);
      return sigmoid(h.reduce((sum,v,i) => sum + v*W2[i], b2));
    };

    drawGrid(predictFn, 8);
    drawData();

    step++;
    document.getElementById("status").textContent = `Training NN... step ${step}/${epochs}`;
  }, 10);
}

function resetCanvas() {
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = "#222";
  ctx.fillRect(0, 0, width, height);
}

// --- Event listeners ---
document.getElementById("genLinear").addEventListener("click", () => {
  data = [];
  generateLinearData();
  resetCanvas();
  drawData();
  document.getElementById("status").textContent = "Données linéaires générées";
});

document.getElementById("genXOR").addEventListener("click", () => {
  data = [];
  generateXORData();
  resetCanvas();
  drawData();
  document.getElementById("status").textContent = "Données XOR générées";
});
document.getElementById("trainLinear").addEventListener("click", () => {
  document.getElementById("status").textContent="Training modèle linéaire...";
  trainLinearStep();
  document.getElementById("status").textContent="Modèle linéaire entraîné !";
});

document.getElementById("trainNN").addEventListener("click", () => {
  document.getElementById("status").textContent="Training réseau de neurones...";
  trainNNStep();
  document.getElementById("status").textContent="Réseau de neurones entraîné !";
});

// --- Générer des données initiales ---
generateLinearData();
