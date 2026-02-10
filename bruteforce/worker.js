self.onmessage = async (e) => {
  const { type, hash, length, charset } = e.data;
  if (type !== "start") return;

  let count = 0;
  let nextLog = randomLogStep();

  function randomLogStep() {
    return 100 + Math.floor(Math.random() * 1000); // entre 100 et 1100
  }

  async function sha256(str) {
    const buffer = new TextEncoder().encode(str);
    const digest = await crypto.subtle.digest("SHA-256", buffer);
    return Array.from(new Uint8Array(digest))
      .map(b => b.toString(16).padStart(2, "0"))
      .join("");
  }

  const max = Math.pow(charset.length, length);

  for (let i = 0; i < max; i++) {
    const attempt = i
      .toString(charset.length)
      .padStart(length, "0")
      .split("")
      .map(d => charset[d])
      .join("");

    count++;

    const attemptHash = await sha256(attempt);

    if (attemptHash === hash) {
      postMessage({
        type: "success",
        password: attempt,
        count
      });
      return;
    }

    if (count >= nextLog) {
      postMessage({
        type: "progress",
        attempt,
        attemptHash,
        count
      });
      nextLog += randomLogStep();
    }
  }
};
