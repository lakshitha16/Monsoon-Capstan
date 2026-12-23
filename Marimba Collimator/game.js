const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const GAME_WIDTH = 800;
const GAME_HEIGHT = 600;

canvas.width = GAME_WIDTH;
canvas.height = GAME_HEIGHT;

let lastTime = 0;

function update(deltaTime) {
  // Game state updates will go here
  void deltaTime;
}

function renderBackground() {
  // Warm twilight-to-stage gradient backdrop
  const bgGrad = ctx.createLinearGradient(0, 0, 0, GAME_HEIGHT);
  bgGrad.addColorStop(0, '#1a1033');
  bgGrad.addColorStop(0.45, '#2d1b4e');
  bgGrad.addColorStop(1, '#1e192b');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

  // Tiered amphitheater seating arcs in the background
  const tiers = [
    { radius: 360, color: '#3b2667', stroke: '#52368c' },
    { radius: 300, color: '#472d78', stroke: '#6342a1' },
    { radius: 240, color: '#54358a', stroke: '#744eb8' },
  ];
  tiers.forEach((tier) => {
    ctx.beginPath();
    ctx.arc(GAME_WIDTH / 2, 190, tier.radius, Math.PI, 0, false);
    ctx.fillStyle = tier.color;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = tier.stroke;
    ctx.stroke();
  });

  // Decorative acoustic arch & hanging lanterns
  ctx.strokeStyle = '#ff9f43';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(GAME_WIDTH / 2, 190, 375, Math.PI * 1.05, Math.PI * 1.95, false);
  ctx.stroke();

  const lanternXs = [130, 250, 550, 670];
  lanternXs.forEach((lx, i) => {
    const ly = 55 + (i % 2) * 18;
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(lx, 0);
    ctx.lineTo(lx, ly);
    ctx.stroke();

    ctx.fillStyle = '#ff6b6b';
    ctx.beginPath();
    ctx.arc(lx, ly + 10, 10, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 209, 102, 0.35)';
    ctx.beginPath();
    ctx.arc(lx, ly + 10, 18, 0, Math.PI * 2);
    ctx.fill();
  });
}

function renderWalkway() {
  // Main amphitheater floor
  ctx.fillStyle = '#252038';
  ctx.fillRect(0, 190, GAME_WIDTH, GAME_HEIGHT - 190);

  // Central walkway
  const walkwayX = GAME_WIDTH / 2 - 70;
  const walkwayW = 140;
  ctx.fillStyle = '#3d2c5e';
  ctx.fillRect(walkwayX, 190, walkwayW, GAME_HEIGHT - 190);

  // Walkway borders
  ctx.fillStyle = '#ff9f43';
  ctx.fillRect(walkwayX - 4, 190, 4, GAME_HEIGHT - 190);
  ctx.fillRect(walkwayX + walkwayW, 190, 4, GAME_HEIGHT - 190);

  // Decorative marimba-key tiles along the walkway
  for (let y = 210; y < GAME_HEIGHT; y += 44) {
    ctx.fillStyle = '#574182';
    ctx.fillRect(walkwayX + 14, y, walkwayW - 28, 24);
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(walkwayX + 14, y, walkwayW - 28, 24);
  }
}

function renderPlatforms() {
  const platforms = [
    { x: 55, y: 240, w: 210, h: 110, color: '#ff6b6b', trim: '#ffd166' },
    { x: 535, y: 240, w: 210, h: 110, color: '#4ecdc4', trim: '#a8f9ff' },
    { x: 55, y: 410, w: 210, h: 120, color: '#ffa502', trim: '#ffeaa7' },
    { x: 535, y: 410, w: 210, h: 120, color: '#a29bfe', trim: '#dfe6e9' },
  ];

  platforms.forEach((p) => {
    // Platform shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.fillRect(p.x + 6, p.y + 8, p.w, p.h);

    // Platform body
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x, p.y, p.w, p.h);

    // Platform top trim
    ctx.fillStyle = p.trim;
    ctx.fillRect(p.x, p.y, p.w, 8);

    // Marimba bar accents
    ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
    for (let bx = p.x + 16; bx < p.x + p.w - 16; bx += 28) {
      ctx.fillRect(bx, p.y + 18, 16, p.h - 32);
    }
  });
}

function renderTargetAreas() {
  const targets = [
    { x: 160, y: 295, r: 26, color: '#ffe66d' },
    { x: 640, y: 295, r: 26, color: '#ffe66d' },
    { x: 160, y: 470, r: 26, color: '#55efc4' },
    { x: 640, y: 470, r: 26, color: '#55efc4' },
    { x: GAME_WIDTH / 2, y: 380, r: 32, color: '#ff7675' },
  ];

  targets.forEach((t) => {
    // Outer glow ring
    ctx.beginPath();
    ctx.arc(t.x, t.y, t.r + 6, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.fill();

    // Target ring
    ctx.beginPath();
    ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(22, 27, 34, 0.65)';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = t.color;
    ctx.stroke();

    // Inner bullseye
    ctx.beginPath();
    ctx.arc(t.x, t.y, t.r * 0.42, 0, Math.PI * 2);
    ctx.fillStyle = t.color;
    ctx.fill();
  });
}

function render() {
  renderBackground();
  renderWalkway();
  renderPlatforms();
  renderTargetAreas();
}

function gameLoop(timestamp) {
  const deltaTime = (timestamp - lastTime) / 1000;
  lastTime = timestamp;

  update(deltaTime);
  render();

  requestAnimationFrame(gameLoop);
}

requestAnimationFrame((timestamp) => {
  lastTime = timestamp;
  requestAnimationFrame(gameLoop);
});
