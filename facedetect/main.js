const video = document.getElementById("video");
const canvas = document.getElementById("overlay");
const statusEl = document.getElementById("status");
const ctx = canvas.getContext("2d");

function resizeCanvas() {
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
}

const faceDetection = new FaceDetection({
  locateFile: (file) =>
    `https://cdn.jsdelivr.net/npm/@mediapipe/face_detection/${file}`
});

faceDetection.setOptions({
  model: "short",
  minDetectionConfidence: 0.5
});

faceDetection.onResults((results) => {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  if (results.detections.length > 0) {
    statusEl.textContent = "👋 Futur ingénieur détecté";

    results.detections.forEach(detection => {
      const box = detection.boundingBox;

      ctx.strokeStyle = "#00ff90";
      ctx.lineWidth = 4;
      ctx.strokeRect(
        box.xCenter * canvas.width - (box.width * canvas.width) / 2,
        box.yCenter * canvas.height - (box.height * canvas.height) / 2,
        box.width * canvas.width,
        box.height * canvas.height
      );
    });
  } else {
    statusEl.textContent = "Aucun visage détecté";
  }
});

const camera = new Camera(video, {
  onFrame: async () => {
    await faceDetection.send({ image: video });
  },
  width: 640,
  height: 480
});

camera.start().then(() => {
  resizeCanvas();
  statusEl.textContent = "Caméra active";
});

video.addEventListener("loadeddata", resizeCanvas);
window.addEventListener("resize", resizeCanvas);
