const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");
const width = canvas.width;
const height = canvas.height;

let data = [];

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

// --- Dessiner les points ---
function drawData(predictions = null) {
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = "#222";
  ctx.fillRect(0, 0, width, height);

  data.forEach((point, i) => {
    const px = (point.x + 1) / 2 * width;
    const py = height - (point.y + 1) / 2 * height;
    if (predictions) {
      ctx.fillStyle = predictions[i] > 0.5 ? "rgba(0,255,144,0.3)" : "rgba(255,0,100,0.3)";
    } else {
      ctx.fillStyle = point.label === 1 ? "#00ff90" : "#ff0064";
    }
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

// --- Event listeners ---
document.getElementById("genLinear").addEventListener("click", () => {
  generateLinearData();
  document.getElementById("status").textContent="Données linéaires générées";
});

document.getElementById("genXOR").addEventListener("click", () => {
  generateXORData();
  document.getElementById("status").textContent="Données XOR générées";
});

document.getElementById("trainLinear").addEventListener("click", () => {
  document.getElementById("status").textContent="Training modèle linéaire...";
  trainLinearModel();
  document.getElementById("status").textContent="Modèle linéaire entraîné !";
});

document.getElementById("trainNN").addEventListener("click", () => {
  document.getElementById("status").textContent="Training réseau de neurones...";
  trainNNModel();
  document.getElementById("status").textContent="Réseau de neurones entraîné !";
});

// --- Générer des données initiales ---
generateLinearData();
