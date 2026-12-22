const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const GAME_WIDTH = canvas.width;
const GAME_HEIGHT = canvas.height;

const gameState = {
  lastTime: 0,
  isRunning: true,
};

function update(deltaTime) {
  // Update game logic here using deltaTime (in seconds)
}

function draw() {
  // Clear canvas
  ctx.fillStyle = '#1f2937';
  ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

  // Placeholder text
  ctx.fillStyle = '#f9fafb';
  ctx.font = '24px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('HTML5 Canvas Initialized', GAME_WIDTH / 2, GAME_HEIGHT / 2);
}

function gameLoop(timestamp) {
  const deltaTime = (timestamp - gameState.lastTime) / 1000;
  gameState.lastTime = timestamp;

  if (gameState.isRunning) {
    update(deltaTime);
    draw();
  }

  requestAnimationFrame(gameLoop);
}

function init() {
  requestAnimationFrame((timestamp) => {
    gameState.lastTime = timestamp;
    gameLoop(timestamp);
  });
}

init();
