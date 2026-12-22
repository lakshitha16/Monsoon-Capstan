const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d', { alpha: false });

const GAME_CONFIG = {
  width: 960,
  height: 540,
  targetFps: 60,
  maxDelta: 0.1,
  pixelated: true,
};

const FIXED_TIMESTEP = 1 / GAME_CONFIG.targetFps;

const gameState = {
  lastTime: 0,
  accumulator: 0,
  isRunning: true,
};

function configureCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  canvas.width = GAME_CONFIG.width * dpr;
  canvas.height = GAME_CONFIG.height * dpr;

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.imageSmoothingEnabled = !GAME_CONFIG.pixelated;
}

function update(dt) {
  // Fixed-timestep game logic using dt (in seconds)
}

function draw() {
  // Clear canvas
  ctx.fillStyle = '#1f2937';
  ctx.fillRect(0, 0, GAME_CONFIG.width, GAME_CONFIG.height);

  // Placeholder text
  ctx.fillStyle = '#f9fafb';
  ctx.font = '24px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(
    `2D Canvas Ready (${GAME_CONFIG.width}x${GAME_CONFIG.height} @ ${GAME_CONFIG.targetFps} FPS)`,
    GAME_CONFIG.width / 2,
    GAME_CONFIG.height / 2
  );
}

function gameLoop(timestamp) {
  const rawDelta = (timestamp - gameState.lastTime) / 1000;
  gameState.lastTime = timestamp;

  // Clamp delta to avoid large jumps after tab switches
  const deltaTime = Math.min(rawDelta, GAME_CONFIG.maxDelta);

  if (gameState.isRunning) {
    gameState.accumulator += deltaTime;

    while (gameState.accumulator >= FIXED_TIMESTEP) {
      update(FIXED_TIMESTEP);
      gameState.accumulator -= FIXED_TIMESTEP;
    }

    draw();
  }

  requestAnimationFrame(gameLoop);
}

function init() {
  configureCanvas();
  window.addEventListener('resize', configureCanvas);

  requestAnimationFrame((timestamp) => {
    gameState.lastTime = timestamp;
    gameLoop(timestamp);
  });
}

init();
