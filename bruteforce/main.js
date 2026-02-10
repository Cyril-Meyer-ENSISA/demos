const worker = new Worker("worker.js");

const passwordInput = document.getElementById("password");
const startBtn = document.getElementById("start");
const terminal = document.getElementById("terminal");
const countEl = document.getElementById("count");
const timeEl = document.getElementById("time");
const spaceEl = document.getElementById("space");
const hashPreview = document.getElementById("hashPreview");

const charset = "0123456789";
const maxLength = 6;

function log(line) {
  terminal.textContent += line + "\n";
  terminal.scrollTop = terminal.scrollHeight;
}

async function hash(str) {
  const buffer = new TextEncoder().encode(str);
  const digest = await crypto.subtle.digest("SHA-256", buffer);
  return Array.from(new Uint8Array(digest))
    .map(b => b.toString(16).padStart(2, "0"))
    .join("");
}

startBtn.onclick = async () => {
  const password = passwordInput.value;

  if (!password.match(/^\d+$/)) {
    alert("Chiffres uniquement !");
    return;
  }

  terminal.textContent = "";
  countEl.textContent = "0";
  timeEl.textContent = "0.00";

  const searchSpace = Math.pow(charset.length, password.length);
  spaceEl.textContent = searchSpace.toLocaleString();

  const targetHash = await hash(password);
  const startTime = performance.now();

  worker.postMessage({
    type: "start",
    hash: targetHash,
    length: password.length,
    charset
  });

  worker.onmessage = (e) => {
    const msg = e.data;

    if (msg.type === "progress") {
      countEl.textContent = msg.count;
      log(
        `Trying: ${msg.attempt} → ${msg.attemptHash.slice(0, 16)}…`
      );
    }

    if (msg.type === "success") {
      const elapsed = (performance.now() - startTime) / 1000;
      timeEl.textContent = elapsed.toFixed(2);
      log(`✅ Mot de passe trouvé : ${msg.password}`);
      log(`Tentatives : ${msg.count}`);
      log(`Temps : ${elapsed.toFixed(2)} s`);
    }
  };
};

passwordInput.addEventListener("input", async () => {
  const value = passwordInput.value;

  if (!value.match(/^\d*$/)) {
    hashPreview.textContent = "Chiffres uniquement !";
    return;
  }

  if (value.length === 0) {
    hashPreview.textContent = "👀";
    return;
  }

  const h = await hash(value);
  hashPreview.textContent = h;
});
