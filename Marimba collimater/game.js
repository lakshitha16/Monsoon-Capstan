const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const GAME_WIDTH = 800;
const GAME_HEIGHT = 600;

let lastTime = 0;

const PLATFORMS = [
  { x: 70, y: 390, w: 190, h: 28, color: "#e07a5f", trim: "#f4a261" },
  { x: 540, y: 390, w: 190, h: 28, color: "#e07a5f", trim: "#f4a261" },
  { x: 110, y: 270, w: 150, h: 24, color: "#3d85c6", trim: "#6fa8dc" },
  { x: 540, y: 270, w: 150, h: 24, color: "#3d85c6", trim: "#6fa8dc" },
  { x: 300, y: 190, w: 200, h: 26, color: "#8e7cc3", trim: "#b4a7d6" }
];

const TARGET_AREAS = [
  { x: 165, y: 376, r: 22, color: "#ffd166", label: "A" },
  { x: 635, y: 376, r: 22, color: "#06d6a0", label: "B" },
  { x: 185, y: 256, r: 18, color: "#ef476f", label: "C" },
  { x: 615, y: 256, r: 18, color: "#118ab2", label: "D" },
  { x: 400, y: 176, r: 24, color: "#ffd166", label: "★" }
];

function drawBackground() {
  const skyGrad = ctx.createLinearGradient(0, 0, 0, GAME_HEIGHT);
  skyGrad.addColorStop(0, "#1d1e3a");
  skyGrad.addColorStop(0.55, "#3b2d5e");
  skyGrad.addColorStop(1, "#5c3c6e");
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
}

function drawAmphitheaterTiers() {
  const centerX = GAME_WIDTH / 2;
  const centerY = 520;
  const tiers = [
    { rx: 380, ry: 250, fill: "#2c2546", stroke: "#463a6b" },
    { rx: 320, ry: 205, fill: "#352c54", stroke: "#54467d" },
    { rx: 260, ry: 160, fill: "#3f3463", stroke: "#635391" }
  ];

  tiers.forEach((tier) => {
    ctx.beginPath();
    ctx.ellipse(centerX, centerY, tier.rx, tier.ry, 0, Math.PI, 0);
    ctx.fillStyle = tier.fill;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = tier.stroke;
    ctx.stroke();
  });

  // Main stage floor
  ctx.fillStyle = "#26203b";
  ctx.fillRect(0, 480, GAME_WIDTH, 120);
  ctx.fillStyle = "#4b3e72";
  ctx.fillRect(0, 480, GAME_WIDTH, 6);
}

function drawWalkway() {
  // Central perspective walkway
  ctx.beginPath();
  ctx.moveTo(335, 216);
  ctx.lineTo(465, 216);
  ctx.lineTo(525, GAME_HEIGHT);
  ctx.lineTo(275, GAME_HEIGHT);
  ctx.closePath();

  const walkGrad = ctx.createLinearGradient(0, 216, 0, GAME_HEIGHT);
  walkGrad.addColorStop(0, "#d9a05b");
  walkGrad.addColorStop(1, "#b5743c");
  ctx.fillStyle = walkGrad;
  ctx.fill();

  // Walkway border trim
  ctx.lineWidth = 4;
  ctx.strokeStyle = "#f4c07a";
  ctx.stroke();

  // Decorative walkway tiles
  ctx.strokeStyle = "rgba(255, 235, 200, 0.28)";
  ctx.lineWidth = 2;
  for (let y = 260; y < GAME_HEIGHT; y += 52) {
    const t = (y - 216) / (GAME_HEIGHT - 216);
    const halfW = 65 + t * 60;
    ctx.beginPath();
    ctx.moveTo(400 - halfW, y);
    ctx.lineTo(400 + halfW, y);
    ctx.stroke();
  }
}

function drawDecorations() {
  // Decorative hanging lanterns along top arch
  const lanterns = [
    { x: 110, y: 80, color: "#ffd166" },
    { x: 220, y: 55, color: "#ef476f" },
    { x: 340, y: 42, color: "#06d6a0" },
    { x: 460, y: 42, color: "#06d6a0" },
    { x: 580, y: 55, color: "#ef476f" },
    { x: 690, y: 80, color: "#ffd166" }
  ];

  // Garland string
  ctx.beginPath();
  ctx.moveTo(60, 95);
  ctx.quadraticCurveTo(400, 15, 740, 95);
  ctx.strokeStyle = "#8d7ab8";
  ctx.lineWidth = 2;
  ctx.stroke();

  lanterns.forEach((l) => {
    ctx.beginPath();
    ctx.arc(l.x, l.y, 18, 0, Math.PI * 2);
    ctx.fillStyle = `${l.color}33`;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(l.x, l.y, 9, 0, Math.PI * 2);
    ctx.fillStyle = l.color;
    ctx.fill();
  });

  // Side percussion pillars
  const pillars = [32, 742];
  pillars.forEach((px) => {
    ctx.fillStyle = "#453869";
    ctx.fillRect(px, 160, 26, 320);
    ctx.fillStyle = "#f4a261";
    ctx.fillRect(px - 4, 152, 34, 12);
    ctx.fillRect(px - 4, 470, 34, 12);
  });
}

function drawPlatforms() {
  PLATFORMS.forEach((p) => {
    // Platform shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.3)";
    ctx.fillRect(p.x + 4, p.y + 6, p.w, p.h);

    // Main platform body
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x, p.y, p.w, p.h);

    // Top trim
    ctx.fillStyle = p.trim;
    ctx.fillRect(p.x, p.y, p.w, 6);

    // Marimba-style vertical bar accents
    ctx.fillStyle = "rgba(255, 255, 255, 0.18)";
    for (let bx = p.x + 14; bx < p.x + p.w - 10; bx += 22) {
      ctx.fillRect(bx, p.y + 9, 6, p.h - 13);
    }
  });
}

function drawTargetAreas() {
  TARGET_AREAS.forEach((t) => {
    // Outer glow ring
    ctx.beginPath();
    ctx.arc(t.x, t.y, t.r + 6, 0, Math.PI * 2);
    ctx.fillStyle = `${t.color}33`;
    ctx.fill();

    // Target pad
    ctx.beginPath();
    ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2);
    ctx.fillStyle = "#1c1830";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = t.color;
    ctx.stroke();

    // Label
    ctx.fillStyle = t.color;
    ctx.font = "bold 14px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(t.label, t.x, t.y);
  });
}

function update(dt) {
  // Game state updates will go here
}

function render() {
  drawBackground();
  drawAmphitheaterTiers();
  drawWalkway();
  drawDecorations();
  drawPlatforms();
  drawTargetAreas();
}

function gameLoop(timestamp) {
  const dt = (timestamp - lastTime) / 1000;
  lastTime = timestamp;

  update(dt);
  render();

  requestAnimationFrame(gameLoop);
}

requestAnimationFrame((timestamp) => {
  lastTime = timestamp;
  gameLoop(timestamp);
});
