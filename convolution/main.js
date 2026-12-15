// ===== Filtres : noyaux 3x3 (ligne par ligne) =====
const FILTERS = {
  'Aucun':             { k: [0, 0, 0, 0, 1, 0, 0, 0, 0] },
  'Flou':              { k: [1, 1, 1, 1, 1, 1, 1, 1, 1], div: 9 },
  'Flou gaussien':     { k: [1, 2, 1, 2, 4, 2, 1, 2, 1], div: 16 },
  'Netteté':           { k: [0, -1, 0, -1, 5, -1, 0, -1, 0] },
  'Contours (Laplace)':{ k: [-1, -1, -1, -1, 8, -1, -1, -1, -1] },
  'Sobel horizontal':  { k: [-1, 0, 1, -2, 0, 2, -1, 0, 1], offset: 128 },
  'Sobel vertical':    { k: [-1, -2, -1, 0, 0, 0, 1, 2, 1], offset: 128 },
  'Relief (emboss)':   { k: [-2, -1, 0, -1, 1, 1, 0, 1, 2], offset: 128 },
};

const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d', { willReadFrequently: true });
const W = canvas.width, H = canvas.height;

const selFilter = document.getElementById('filter');
const selSource = document.getElementById('source');
const fileInput = document.getElementById('file');
const grayBox = document.getElementById('gray');
const kernelTable = document.getElementById('kernel');
const msg = document.getElementById('msg');

for (const name of Object.keys(FILTERS)) selFilter.add(new Option(name, name));

// ===== Affichage du noyau (cases éditables) =====
let kernel = [...FILTERS['Aucun'].k];
let divisor = 1, offset = 0;

function showKernel() {
  kernelTable.innerHTML = '';
  for (let r = 0; r < 3; r++) {
    const tr = kernelTable.insertRow();
    for (let c = 0; c < 3; c++) {
      const td = tr.insertCell();
      td.contentEditable = true;
      td.textContent = kernel[r * 3 + c];
      td.oninput = () => {
        const v = parseFloat(td.textContent);
        kernel[r * 3 + c] = isNaN(v) ? 0 : v;
      };
    }
  }
}

function chooseFilter() {
  const f = FILTERS[selFilter.value];
  kernel = [...f.k];
  divisor = f.div || 1;
  offset = f.offset || 0;
  showKernel();
}
selFilter.onchange = chooseFilter;
chooseFilter();

// ===== Sources : webcam ou image =====
const video = document.createElement('video');
video.playsInline = true;
video.muted = true;
const img = new Image();
let webcamOk = false;

async function startWebcam() {
  if (webcamOk) return;
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: { width: W, height: H } });
    video.srcObject = stream;
    await video.play();
    webcamOk = true;
    msg.textContent = '';
  } catch (e) {
    msg.textContent = 'Webcam indisponible : image de démonstration affichée.';
    selSource.value = 'image';
  }
}

selSource.onchange = () => {
  if (selSource.value === 'webcam') startWebcam();
};

fileInput.onchange = () => {
  const file = fileInput.files[0];
  if (!file) return;
  img.src = URL.createObjectURL(file);
  selSource.value = 'image';
};

// Image par défaut : un motif généré + le logo ensisa.svg au centre
function defaultImage() {
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#222'; g.fillRect(40, 40, 160, 160);
  g.fillStyle = '#888'; g.beginPath(); g.arc(540, 100, 70, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#000'; g.lineWidth = 6;
  g.beginPath(); g.moveTo(40, 440); g.lineTo(600, 400); g.stroke();
  g.fillStyle = '#000'; g.font = 'bold 40px sans-serif'; g.fillText('Convolution', 200, 460);

  const logo = new Image();
  const finish = () => { img.src = c.toDataURL(); };
  logo.onload = () => {
    // logo centré, tient dans 320x240 px, proportions conservées
    const s = Math.min(320 / logo.width, 240 / logo.height);
    const lw = logo.width * s, lh = logo.height * s;
    g.drawImage(logo, (W - lw) / 2, (H - lh) / 2, lw, lh);
    finish();
  };
  logo.onerror = finish; // logo absent : image de test seule
  logo.src = 'ensisa.svg';
}
defaultImage();

// ===== Convolution =====
function convolve(src, w, h) {
  const out = ctx.createImageData(w, h);
  const s = src.data, o = out.data;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let r = 0, g = 0, b = 0;
      for (let ky = -1; ky <= 1; ky++) {
        for (let kx = -1; kx <= 1; kx++) {
          const xx = Math.min(w - 1, Math.max(0, x + kx));
          const yy = Math.min(h - 1, Math.max(0, y + ky));
          const i = (yy * w + xx) * 4;
          const k = kernel[(ky + 1) * 3 + (kx + 1)];
          r += s[i] * k; g += s[i + 1] * k; b += s[i + 2] * k;
        }
      }
      const j = (y * w + x) * 4;
      o[j]     = r / divisor + offset;
      o[j + 1] = g / divisor + offset;
      o[j + 2] = b / divisor + offset;
      o[j + 3] = 255;
    }
  }
  return out;
}

function toGray(data) {
  const d = data.data;
  for (let i = 0; i < d.length; i += 4) {
    const v = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    d[i] = d[i + 1] = d[i + 2] = v;
  }
}

// ===== Boucle principale =====
function frame() {
  if (selSource.value === 'webcam' && webcamOk) {
    // miroir horizontal pour une webcam plus naturelle
    ctx.save();
    ctx.translate(W, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0, W, H);
    ctx.restore();
  } else if (img.complete && img.naturalWidth) {
    ctx.drawImage(img, 0, 0, W, H);
  }

  const src = ctx.getImageData(0, 0, W, H);
  if (grayBox.checked) toGray(src);
  ctx.putImageData(convolve(src, W, H), 0, 0);

  requestAnimationFrame(frame);
}

startWebcam();
frame();

