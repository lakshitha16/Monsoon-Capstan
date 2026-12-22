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
  currentLevel: 1,
  isRunning: true,
  isGameOver: false,
  isLevelComplete: false,
  failReason: '',
  time: 0,
};

const keys = {};

const player = {
  x: 240,
  y: 455,
  width: 22,
  height: 30,
  vx: 0,
  vy: 0,
  speed: 170,
  facing: 1,
  isMoving: false,
};

const barge = {
  x: 480,
  y: 418,
  width: 44,
  height: 76,
  vx: 0,
  vy: 0,
  maxSpeed: 55,
  acceleration: 28,
  drag: 0.94,
  mass: 4.5,
  driftSpeed: 14,
};

const capstan = {
  x: 375,
  y: 235,
  radius: 24,
  angle: 0,
  targetAngle: 0,
  teeth: 12,
  toothAngle: (Math.PI * 2) / 12,
  chainPerTooth: 18,
  chainLength: 160,
  minChainLength: 45,
  maxChainLength: 290,
  fairlead: { x: 446, y: 220 },
  interactRadius: 56,
  isPlayerNear: false,
  tension: 0.65,
  pawlFlash: 0,
};

const waterCurrent = {
  vx: 0,
  vy: 14,
  baseVy: 14,
  surgeAmplitude: 6,
};

const monsoonRunoff = {
  level: 0.15, // Calm starting level for Level 1
  riseRate: 0.004,
  warningThreshold: 0.7,
  criticalThreshold: 0.88,
};

const LEVEL_CONFIGS = {
  1: {
    name: 'Level 1: Calm Paddy Sluice',
    dockY: 265,
    baseVy: 14,
    surgeAmplitude: 6,
    riseRate: 0.004,
    startRunoff: 0.15,
    lanes: [480],
    capstans: [{ x: 375, y: 235, fairlead: { x: 446, y: 220 }, chainLength: 160 }],
    barges: [{ x: 480, y: 418, laneX: 480 }],
  },
  2: {
    name: 'Level 2: Split-Lane Monsoon Sluice',
    dockY: 265,
    baseVy: 28,
    surgeAmplitude: 20,
    riseRate: 0.012,
    startRunoff: 0.22,
    lanes: [410, 550],
    capstans: [
      { x: 315, y: 235, fairlead: { x: 378, y: 220 }, chainLength: 165 },
      { x: 645, y: 235, fairlead: { x: 582, y: 220 }, chainLength: 195 },
    ],
    barges: [
      { x: 410, y: 420, laneX: 410 },
      { x: 550, y: 450, laneX: 550 },
    ],
  },
};

const mirrors = [
  { x: 210, y: 300, angle: -0.4, targetAngle: -0.4, isPlayerNear: false, isHovered: false, activeFlash: 0 },
  { x: 720, y: 305, angle: 0.6, targetAngle: 0.6, isPlayerNear: false, isHovered: false, activeFlash: 0 },
  { x: 640, y: 458, angle: -0.8, targetAngle: -0.8, isPlayerNear: false, isHovered: false, activeFlash: 0 },
];

const MIRROR_CONFIG = {
  interactRadius: 48,
  stepAngle: Math.PI / 4, // 45 degrees per toggle
};

const switches = [
  { x: 170, y: 312, mirrorIndex: 0, isOn: false, leverAngle: -0.5, isPlayerNear: false },
  { x: 760, y: 316, mirrorIndex: 1, isOn: false, leverAngle: -0.5, isPlayerNear: false },
  { x: 600, y: 468, mirrorIndex: 2, isOn: false, leverAngle: -0.5, isPlayerNear: false },
];

// Monsoon rain particles
const rainDrops = Array.from({ length: 140 }, () => ({
  x: Math.random() * GAME_CONFIG.width,
  y: Math.random() * GAME_CONFIG.height,
  length: 10 + Math.random() * 14,
  speed: 420 + Math.random() * 220,
  alpha: 0.2 + Math.random() * 0.35,
}));

// Drifting monsoon clouds
const clouds = [
  { x: 80, y: 48, w: 220, h: 46, speed: 8 },
  { x: 360, y: 32, w: 280, h: 56, speed: 6 },
  { x: 690, y: 58, w: 240, h: 44, speed: 10 },
];

// Water ripples on paddy basins
const ripples = Array.from({ length: 12 }, (_, i) => ({
  x: 120 + ((i * 73) % 720),
  y: 230 + ((i * 47) % 260),
  phase: Math.random() * Math.PI * 2,
  speed: 1.8 + Math.random() * 1.2,
}));

function configureCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  canvas.width = GAME_CONFIG.width * dpr;
  canvas.height = GAME_CONFIG.height * dpr;

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.imageSmoothingEnabled = !GAME_CONFIG.pixelated;
}

function updatePlayer(dt) {
  let moveX = 0;
  let moveY = 0;

  if (keys['ArrowLeft'] || keys['KeyA']) moveX -= 1;
  if (keys['ArrowRight'] || keys['KeyD']) moveX += 1;
  if (keys['ArrowUp'] || keys['KeyW']) moveY -= 1;
  if (keys['ArrowDown'] || keys['KeyS']) moveY += 1;

  if (moveX !== 0 && moveY !== 0) {
    const inv = 1 / Math.SQRT2;
    moveX *= inv;
    moveY *= inv;
  }

  player.vx = moveX * player.speed;
  player.vy = moveY * player.speed;
  player.isMoving = moveX !== 0 || moveY !== 0;

  if (moveX !== 0) {
    player.facing = moveX > 0 ? 1 : -1;
  }

  player.x += player.vx * dt;
  player.y += player.vy * dt;

  // Keep player within canvas bounds
  const halfW = player.width / 2;
  const halfH = player.height / 2;
  player.x = Math.max(halfW, Math.min(GAME_CONFIG.width - halfW, player.x));
  player.y = Math.max(205, Math.min(GAME_CONFIG.height - halfH, player.y));
}

function stepCapstan(cap, direction) {
  if (!cap.isPlayerNear) return;

  const nextChain = cap.chainLength + direction * cap.chainPerTooth;
  const clampedChain = Math.max(
    cap.minChainLength,
    Math.min(cap.maxChainLength, nextChain)
  );

  if (clampedChain !== cap.chainLength) {
    cap.chainLength = clampedChain;
    cap.targetAngle += direction * cap.toothAngle;
    cap.tension = direction < 0 ? 1 : 0.25;
    cap.pawlFlash = 1;
    playTone(direction < 0 ? 220 : 165, 0.06, 'square', 0.06);
    if (direction < 0) {
      levelObjectives.crankedOnce = true;
    }
  }
}

function updateCapstan(dt) {
  for (let i = 0; i < capstans.length; i++) {
    const cap = capstans[i];
    const b = barges[i];
    const distToPlayer = Math.hypot(player.x - cap.x, player.y - cap.y);
    cap.isPlayerNear = distToPlayer <= cap.interactRadius;
    if (cap.isPlayerNear) {
      levelObjectives.reachedCapstan = true;
    }

    const angleDiff = cap.targetAngle - cap.angle;
    cap.angle += angleDiff * Math.min(1, dt * 14);

    if (b) {
      const bowX = b.x;
      const bowY = b.y - b.height / 2 + 6;
      const actualDist = Math.hypot(bowX - cap.fairlead.x, bowY - cap.fairlead.y);
      const stretch = actualDist - cap.chainLength;
      const targetTension = Math.max(0.1, Math.min(1, 0.5 + stretch / 20));
      cap.tension += (targetTension - cap.tension) * Math.min(1, dt * 6);
    }

    cap.pawlFlash = Math.max(0, cap.pawlFlash - dt * 5);
  }
}

function updateWaterCurrent(dt) {
  // Aligned mirrors (rotated toward the sluiceway) help calm lateral cross-currents
  const alignedMirrors = mirrors.filter((m) => Math.abs(Math.cos(m.angle)) > 0.7).length;
  const mirrorRelief = Math.max(0.35, 1 - alignedMirrors * 0.2);

  // Monsoon current surges downstream and shifts laterally across the sluiceway
  const runoffBoost = 1 + monsoonRunoff.level * 0.85;
  const freq = gameState.currentLevel === 2 ? 1.15 : 0.85;
  waterCurrent.vx = Math.sin(gameState.time * freq) * waterCurrent.surgeAmplitude * runoffBoost * mirrorRelief;
  waterCurrent.vy = (waterCurrent.baseVy + Math.sin(gameState.time * 1.4) * 8) * runoffBoost;
}

function updateRunoff(dt) {
  monsoonRunoff.level = Math.min(1, monsoonRunoff.level + monsoonRunoff.riseRate * dt);
}

function updateBarge(dt) {
  for (let i = 0; i < barges.length; i++) {
    const b = barges[i];
    const cap = capstans[i];
    if (!cap) continue;

    const bowOffset = b.height / 2 - 6;
    const targetY = cap.fairlead.y + cap.chainLength + bowOffset;
    const displacementY = targetY - b.y;

    const tensionFactor = 0.4 + cap.tension * 0.8;
    const pullAccelY = (displacementY * tensionFactor * b.acceleration) / b.mass;
    const fairleadPullX = ((b.laneX - b.x) * (0.6 + cap.tension * 1.4)) * dt;

    const currentAccelX = (waterCurrent.vx * 1.35) / b.mass;
    const currentAccelY = (waterCurrent.vy * 0.45) / b.mass;

    b.vy += (pullAccelY + currentAccelY) * dt;
    b.vy *= Math.pow(b.drag, dt * 60);

    b.vx += currentAccelX * dt + fairleadPullX;
    b.vx *= Math.pow(b.drag, dt * 60);

    const speed = Math.hypot(b.vx, b.vy);
    if (speed > b.maxSpeed) {
      const scale = b.maxSpeed / speed;
      b.vx *= scale;
      b.vy *= scale;
    }

    b.x += b.vx * dt;
    b.y += b.vy * dt;

    // Keep barge within its sluice lane banks
    b.x = Math.max(b.laneX - 34, Math.min(b.laneX + 34, b.x));
  }
}

function updateMirrors(dt) {
  for (const m of mirrors) {
    const dist = Math.hypot(player.x - m.x, player.y - m.y);
    m.isPlayerNear = dist <= MIRROR_CONFIG.interactRadius;

    const diff = m.targetAngle - m.angle;
    m.angle += diff * Math.min(1, dt * 14);
    m.activeFlash = Math.max(0, m.activeFlash - dt * 3);
  }
}

function rotateMirror(mirror, direction) {
  mirror.targetAngle += direction * MIRROR_CONFIG.stepAngle;
  mirror.activeFlash = 1;
  playTone(440, 0.07, 'sine', 0.05);
}

function toggleSwitch(sw) {
  sw.isOn = !sw.isOn;
  const mirror = mirrors[sw.mirrorIndex];
  if (mirror) {
    rotateMirror(mirror, 1);
  }
}

function updateSwitches(dt) {
  for (const sw of switches) {
    const dist = Math.hypot(player.x - sw.x, player.y - sw.y);
    sw.isPlayerNear = dist <= 44;

    const targetLever = sw.isOn ? 0.5 : -0.5;
    sw.leverAngle += (targetLever - sw.leverAngle) * Math.min(1, dt * 12);
  }
}

function rectsOverlap(a, b) {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
}

let audioCtx = null;

function playTone(freq, duration, type = 'triangle', volume = 0.08) {
  try {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      audioCtx = new Ctx();
    }
    if (audioCtx.state === 'suspended') audioCtx.resume();

    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    gain.gain.setValueAtTime(volume, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);

    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
  } catch {
    // Ignore audio errors if blocked by browser autoplay policy
  }
}

function triggerGameOver(reason) {
  gameState.isGameOver = true;
  gameState.isRunning = false;
  gameState.failReason = reason;
  playTone(130, 0.35, 'sawtooth', 0.1);
}

let capstans = [];
let barges = [];

const levelObjectives = {
  reachedCapstan: false,
  crankedOnce: false,
  bargesDocked: 0,
};

function loadLevel(levelNum) {
  const cfg = LEVEL_CONFIGS[levelNum] || LEVEL_CONFIGS[1];
  gameState.currentLevel = levelNum;

  player.x = 240;
  player.y = 455;
  player.vx = 0;
  player.vy = 0;

  capstans = cfg.capstans.map((c) => ({
    x: c.x,
    y: c.y,
    radius: 24,
    angle: 0,
    targetAngle: 0,
    teeth: 12,
    toothAngle: (Math.PI * 2) / 12,
    chainPerTooth: 18,
    chainLength: c.chainLength,
    minChainLength: 45,
    maxChainLength: 290,
    fairlead: { ...c.fairlead },
    interactRadius: 56,
    isPlayerNear: false,
    tension: 0.65,
    pawlFlash: 0,
  }));

  barges = cfg.barges.map((b) => ({
    x: b.x,
    y: b.y,
    laneX: b.laneX,
    width: 44,
    height: 76,
    vx: 0,
    vy: 0,
    maxSpeed: 55,
    acceleration: 28,
    drag: 0.94,
    mass: 4.5,
    driftSpeed: cfg.baseVy,
  }));

  waterCurrent.baseVy = cfg.baseVy;
  waterCurrent.surgeAmplitude = cfg.surgeAmplitude;
  monsoonRunoff.level = cfg.startRunoff;
  monsoonRunoff.riseRate = cfg.riseRate;

  levelObjectives.reachedCapstan = false;
  levelObjectives.crankedOnce = false;
  levelObjectives.bargesDocked = 0;

  gameState.isGameOver = false;
  gameState.isLevelComplete = false;
  gameState.isRunning = true;
  gameState.failReason = '';
}

function checkCollisions() {
  if (monsoonRunoff.level < monsoonRunoff.criticalThreshold) return;

  const playerBox = {
    x: player.x - player.width / 2,
    y: player.y - player.height / 2,
    w: player.width,
    h: player.height,
  };

  // Active overflow zones along flooded terrace bunds (excluding wooden bridges)
  const overflowZones = [
    { x: 0, y: 263, w: 424, h: 14 },
    { x: 536, y: 263, w: 424, h: 14 },
    { x: 0, y: 333, w: 424, h: 14 },
    { x: 536, y: 333, w: 424, h: 14 },
    { x: 0, y: 413, w: 410, h: 14 },
    { x: 550, y: 413, w: 410, h: 14 },
    // Lower sluiceway flood spill-out
    { x: 400, y: 495, w: 160, h: 45 },
  ];

  for (const zone of overflowZones) {
    if (rectsOverlap(playerBox, zone)) {
      triggerGameOver('Swept away by monsoon terrace overflow!');
      return;
    }
  }

  // Check if any barge is lost over the lower sluiceway during critical runoff
  for (const b of barges) {
    if (b.y + b.height / 2 >= GAME_CONFIG.height - 6) {
      triggerGameOver('A heavy barge was lost to the flood!');
      return;
    }
  }

  // Win condition: all barges hauled and aligned inside their upstream dock zones
  const cfg = LEVEL_CONFIGS[gameState.currentLevel];
  let dockedCount = 0;
  for (const b of barges) {
    if (b.y <= cfg.dockY && Math.abs(b.x - b.laneX) <= 24) {
      dockedCount++;
    }
  }
  levelObjectives.bargesDocked = dockedCount;

  if (dockedCount === barges.length) {
    gameState.isLevelComplete = true;
    gameState.isRunning = false;
    playTone(523.25, 0.18, 'sine', 0.09);
    setTimeout(() => playTone(659.25, 0.28, 'sine', 0.09), 110);
  }
}

function update(dt) {
  gameState.time += dt;

  updateRunoff(dt);
  updateWaterCurrent(dt);
  updatePlayer(dt);
  updateCapstan(dt);
  updateBarge(dt);
  updateMirrors(dt);
  updateSwitches(dt);
  checkCollisions();

  // Drift clouds
  for (const cloud of clouds) {
    cloud.x += cloud.speed * dt;
    if (cloud.x - 40 > GAME_CONFIG.width) {
      cloud.x = -cloud.w - 40;
    }
  }

  // Update rain
  for (const drop of rainDrops) {
    drop.x -= drop.speed * 0.22 * dt;
    drop.y += drop.speed * dt;
    if (drop.y > GAME_CONFIG.height) {
      drop.y = -drop.length;
      drop.x = Math.random() * (GAME_CONFIG.width + 120);
    }
  }

  // Update ripples
  for (const ripple of ripples) {
    ripple.phase += ripple.speed * dt;
  }
}

function drawSkyAndHills() {
  // Overcast monsoon sky gradient
  const skyGrad = ctx.createLinearGradient(0, 0, 0, 220);
  skyGrad.addColorStop(0, '#2c3e50');
  skyGrad.addColorStop(0.6, '#4a6073');
  skyGrad.addColorStop(1, '#788f9c');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, GAME_CONFIG.width, 230);

  // Drifting rain clouds
  for (const cloud of clouds) {
    ctx.fillStyle = 'rgba(36, 49, 64, 0.72)';
    ctx.beginPath();
    ctx.ellipse(cloud.x + cloud.w * 0.3, cloud.y, cloud.w * 0.32, cloud.h * 0.5, 0, 0, Math.PI * 2);
    ctx.ellipse(cloud.x + cloud.w * 0.65, cloud.y + 6, cloud.w * 0.35, cloud.h * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Distant misty hills
  ctx.fillStyle = '#3c5750';
  ctx.beginPath();
  ctx.moveTo(0, 190);
  ctx.quadraticCurveTo(180, 115, 390, 165);
  ctx.quadraticCurveTo(610, 105, 830, 155);
  ctx.lineTo(960, 135);
  ctx.lineTo(960, 240);
  ctx.lineTo(0, 240);
  ctx.closePath();
  ctx.fill();

  // Midground hillside
  ctx.fillStyle = '#2f4d3d';
  ctx.beginPath();
  ctx.moveTo(0, 210);
  ctx.quadraticCurveTo(260, 150, 520, 190);
  ctx.quadraticCurveTo(760, 155, 960, 195);
  ctx.lineTo(960, 260);
  ctx.lineTo(0, 260);
  ctx.closePath();
  ctx.fill();

  // Swaying distant palm silhouettes
  const sway = Math.sin(gameState.time * 1.6) * 4;
  drawPalmSilhouette(110, 165, 42, sway);
  drawPalmSilhouette(145, 172, 34, sway * 0.8);
  drawPalmSilhouette(820, 158, 46, sway * 1.1);
}

function drawPalmSilhouette(x, y, height, sway) {
  ctx.strokeStyle = '#233b31';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + sway * 0.5, y - height * 0.5, x + sway, y - height);
  ctx.stroke();

  const topX = x + sway;
  const topY = y - height;
  ctx.lineWidth = 2;
  const angles = [-2.5, -1.8, -0.9, -0.2, 0.4];
  for (const a of angles) {
    ctx.beginPath();
    ctx.moveTo(topX, topY);
    ctx.quadraticCurveTo(
      topX + Math.cos(a) * 14,
      topY + Math.sin(a) * 10 - 4,
      topX + Math.cos(a) * 24,
      topY + Math.sin(a) * 18 + 4
    );
    ctx.stroke();
  }
}

function drawTerraces() {
  const terraces = [
    { y: 205, h: 65, color: '#4c8c4a', bund: '#6e5239' },
    { y: 265, h: 75, color: '#427f41', bund: '#664a33' },
    { y: 335, h: 85, color: '#397339', bund: '#5c422d' },
    { y: 415, h: 125, color: '#2f6632', bund: '#523a27' },
  ];

  terraces.forEach((t, idx) => {
    // Green paddy basin
    ctx.fillStyle = t.color;
    ctx.fillRect(0, t.y, GAME_CONFIG.width, t.h);

    // Subtle flooded water sheen on paddy (intensifies as runoff rises)
    const sheenAlpha = 0.14 + monsoonRunoff.level * 0.28;
    ctx.fillStyle = `rgba(110, 175, 190, ${sheenAlpha.toFixed(2)})`;
    ctx.fillRect(0, t.y + 8, GAME_CONFIG.width, t.h - 14);

    // Earthen terrace bund (muddy ridge)
    ctx.fillStyle = t.bund;
    ctx.fillRect(0, t.y, GAME_CONFIG.width, 10);

    // Pulsing overflow crest warning along terrace bunds
    if (monsoonRunoff.level >= monsoonRunoff.warningThreshold) {
      const pulse = (Math.sin(gameState.time * 6) + 1) * 0.5;
      const isCrit = monsoonRunoff.level >= monsoonRunoff.criticalThreshold;
      ctx.fillStyle = isCrit
        ? `rgba(239, 68, 68, ${0.25 + pulse * 0.45})`
        : `rgba(245, 158, 11, ${0.2 + pulse * 0.35})`;
      ctx.fillRect(0, t.y + 8, GAME_CONFIG.width, 4);
    }

    // Grassy edge along bund
    ctx.fillStyle = '#5da349';
    ctx.fillRect(0, t.y - 2, GAME_CONFIG.width, 4);

    // Swaying rice stalks
    drawRiceStalks(t.y + 18, t.h - 24, idx);
  });
}

function drawRiceStalks(startY, bandHeight, seed) {
  const sway = Math.sin(gameState.time * 2.2 + seed) * 2.5;
  ctx.strokeStyle = '#6db852';
  ctx.lineWidth = 1.5;

  for (let x = 24; x < GAME_CONFIG.width; x += 28) {
    // Leave space for the central sluice channel
    if (x > 410 && x < 550) continue;

    const y = startY + ((x * 13 + seed * 19) % Math.max(12, bandHeight));
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + sway - 2, y - 10);
    ctx.moveTo(x + 4, y);
    ctx.lineTo(x + 4 + sway + 1, y - 9);
    ctx.stroke();
  }
}

function drawSluiceChannel() {
  const cfg = LEVEL_CONFIGS[gameState.currentLevel];
  const isSplit = cfg.lanes.length > 1;
  const channelLeftTop = isSplit ? 360 : 435;
  const channelRightTop = isSplit ? 600 : 525;
  const channelLeftBot = isSplit ? 330 : 395;
  const channelRightBot = isSplit ? 630 : 565;

  // Stone/muddy banks of the sluiceway
  ctx.fillStyle = '#4e3b2b';
  ctx.beginPath();
  ctx.moveTo(channelLeftTop, 200);
  ctx.lineTo(channelRightTop, 200);
  ctx.lineTo(channelRightBot, 540);
  ctx.lineTo(channelLeftBot, 540);
  ctx.closePath();
  ctx.fill();

  // Flowing water channel
  const waterGrad = ctx.createLinearGradient(0, 200, 0, 540);
  waterGrad.addColorStop(0, '#4f96a8');
  waterGrad.addColorStop(1, '#2f6f82');
  ctx.fillStyle = waterGrad;
  ctx.beginPath();
  ctx.moveTo(channelLeftTop + 13, 200);
  ctx.lineTo(channelRightTop - 13, 200);
  ctx.lineTo(channelRightBot - 17, 540);
  ctx.lineTo(channelLeftBot + 17, 540);
  ctx.closePath();
  ctx.fill();

  // Central stone pier divider for Level 2 split lanes
  if (isSplit) {
    ctx.fillStyle = '#4e3b2b';
    ctx.fillRect(468, 200, 24, 340);
    ctx.fillStyle = '#6b5340';
    ctx.fillRect(472, 200, 16, 340);
  }

  // Animated flowing water streaks angled with current direction
  ctx.strokeStyle = 'rgba(205, 240, 248, 0.45)';
  ctx.lineWidth = 2;
  const driftX = (waterCurrent.vx / 24) * 6;
  for (const laneX of cfg.lanes) {
    for (let i = 0; i < 10; i++) {
      const progress = ((gameState.time * 0.65 + i / 10) % 1);
      const y = 205 + progress * 330;
      const offset = Math.sin(i * 2.3) * 20;

      ctx.beginPath();
      ctx.moveTo(laneX + offset, y);
      ctx.lineTo(laneX + offset * 1.04 + driftX, y + 18);
      ctx.stroke();
    }

    // Sluice gates & upstream dock target zone per lane
    drawSluiceGate(laneX, 265, 68);
    drawSluiceGate(laneX, 335, 76);
    drawSluiceGate(laneX, 415, 84);

    ctx.strokeStyle = 'rgba(52, 211, 153, 0.75)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.strokeRect(laneX - 34, 212, 68, 48);
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(52, 211, 153, 0.85)';
    ctx.font = '10px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('DOCK', laneX, 222);
  }
}

function drawSluiceGate(centerX, y, width) {
  const left = centerX - width / 2;

  // Wooden gate posts
  ctx.fillStyle = '#3b2618';
  ctx.fillRect(left - 6, y - 16, 8, 26);
  ctx.fillRect(left + width - 2, y - 16, 8, 26);

  // Crossbeam
  ctx.fillStyle = '#5c3c24';
  ctx.fillRect(left - 8, y - 16, width + 16, 6);

  // Whitewater foam below sluice drop
  const foamPulse = Math.sin(gameState.time * 7 + y) * 2;
  ctx.fillStyle = 'rgba(225, 248, 255, 0.65)';
  ctx.fillRect(left + 6, y + 4 + foamPulse * 0.3, width - 12, 5);
}

function drawMuddyPathwaysAndBridges() {
  // Winding muddy pathway on left & right terraces
  ctx.strokeStyle = '#73563c';
  ctx.lineWidth = 18;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 305);
  ctx.quadraticCurveTo(210, 290, 428, 305);
  ctx.moveTo(532, 305);
  ctx.quadraticCurveTo(740, 320, 960, 295);
  ctx.stroke();

  // Lower muddy path
  ctx.lineWidth = 22;
  ctx.beginPath();
  ctx.moveTo(0, 465);
  ctx.quadraticCurveTo(220, 445, 414, 465);
  ctx.moveTo(546, 465);
  ctx.quadraticCurveTo(760, 480, 960, 455);
  ctx.stroke();

  // Wooden bridges spanning the sluice channel
  drawWoodenBridge(424, 292, 112, 26);
  drawWoodenBridge(410, 450, 140, 30);
}

function drawWoodenBridge(x, y, width, height) {
  // Bridge shadow on water
  ctx.fillStyle = 'rgba(15, 25, 30, 0.35)';
  ctx.fillRect(x + 4, y + 6, width, height);

  // Wooden planks
  const plankCount = 8;
  const plankW = width / plankCount;
  for (let i = 0; i < plankCount; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#7c5333' : '#6b4528';
    ctx.fillRect(x + i * plankW, y, plankW - 2, height);
  }

  // Side rails
  ctx.fillStyle = '#4a2e19';
  ctx.fillRect(x - 2, y - 4, width + 4, 4);
  ctx.fillRect(x - 2, y + height, width + 4, 4);
}

function drawRipplesAndRain() {
  // Paddy water ripples
  ctx.strokeStyle = 'rgba(200, 235, 245, 0.35)';
  ctx.lineWidth = 1.2;
  for (const r of ripples) {
    const radius = ((Math.sin(r.phase) + 1) * 0.5) * 9 + 2;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, radius * 1.8, radius * 0.6, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Monsoon rain streaks
  ctx.lineWidth = 1.2;
  for (const drop of rainDrops) {
    ctx.strokeStyle = `rgba(210, 230, 245, ${drop.alpha})`;
    ctx.beginPath();
    ctx.moveTo(drop.x, drop.y);
    ctx.lineTo(drop.x - drop.length * 0.22, drop.y + drop.length);
    ctx.stroke();
  }
}

function drawBarge() {
  for (const b of barges) {
    const bob = Math.sin(gameState.time * 2.5 + b.laneX) * 1.5;
    const bx = b.x;
    const by = b.y + bob;
    const hw = b.width / 2;
    const hh = b.height / 2;

    ctx.fillStyle = 'rgba(215, 245, 255, 0.35)';
    ctx.beginPath();
    ctx.ellipse(bx, by - hh - 4, hw * 0.75, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(10, 20, 25, 0.35)';
    ctx.fillRect(bx - hw + 4, by - hh + 6, b.width, b.height);

    ctx.fillStyle = '#5a3921';
    ctx.beginPath();
    ctx.moveTo(bx - hw + 6, by - hh);
    ctx.lineTo(bx + hw - 6, by - hh);
    ctx.lineTo(bx + hw, by - hh + 12);
    ctx.lineTo(bx + hw, by + hh - 12);
    ctx.lineTo(bx + hw - 6, by + hh);
    ctx.lineTo(bx - hw + 6, by + hh);
    ctx.lineTo(bx - hw, by + hh - 12);
    ctx.lineTo(bx - hw, by - hh + 12);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#7b5132';
    ctx.fillRect(bx - hw + 5, by - hh + 8, b.width - 10, b.height - 16);

    ctx.fillStyle = '#a47548';
    ctx.fillRect(bx - 12, by - 16, 24, 18);
    ctx.fillStyle = '#8b5e34';
    ctx.fillRect(bx - 10, by + 6, 20, 14);
  }
}

function drawPlayer() {
  const bob = player.isMoving ? Math.abs(Math.sin(gameState.time * 12)) * 3 : 0;
  const px = player.x;
  const py = player.y - bob;

  // Ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.ellipse(player.x, player.y + player.height / 2, 10, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  // Body / monsoon raincoat
  ctx.fillStyle = '#d97706';
  ctx.fillRect(px - 7, py - 4, 14, 16);

  // Legs
  ctx.fillStyle = '#1f2937';
  ctx.fillRect(px - 5, py + 12, 4, 6);
  ctx.fillRect(px + 1, py + 12, 4, 6);

  // Head
  ctx.fillStyle = '#fcd34d';
  ctx.beginPath();
  ctx.arc(px, py - 8, 5, 0, Math.PI * 2);
  ctx.fill();

  // Conical bamboo hat
  ctx.fillStyle = '#b48a5a';
  ctx.beginPath();
  ctx.moveTo(px - 12, py - 9);
  ctx.lineTo(px + 12, py - 9);
  ctx.lineTo(px, py - 19);
  ctx.closePath();
  ctx.fill();
}

function drawAnchorChain() {
  for (let i = 0; i < capstans.length; i++) {
    const cap = capstans[i];
    const b = barges[i];
    if (!b) continue;

    const bowX = b.x;
    const bowY = b.y - b.height / 2 + 6;
    const fl = cap.fairlead;
    const linkPhase = (cap.angle / (Math.PI * 2)) * 4;

    drawChainSegment(cap.x, cap.y, fl.x, fl.y, 0, cap.tension, linkPhase);
    const sag = (1 - cap.tension) * 16;
    drawChainSegment(fl.x, fl.y, bowX, bowY, sag, cap.tension, linkPhase);

    ctx.fillStyle = '#374151';
    ctx.beginPath();
    ctx.arc(fl.x, fl.y, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = cap.tension > 0.75 ? '#fbbf24' : '#9ca3af';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
}

function drawChainSegment(x1, y1, x2, y2, sag, tension, linkPhase) {
  const dist = Math.hypot(x2 - x1, y2 - y1);
  const links = Math.max(4, Math.floor(dist / 9));

  // Base chain line (brightens slightly under high tension)
  ctx.strokeStyle = tension > 0.8 ? '#4b5563' : '#374151';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo((x1 + x2) / 2, (y1 + y2) / 2 + sag, x2, y2);
  ctx.stroke();

  // Animated chain links moving along the curve as the capstan rotates
  ctx.fillStyle = tension > 0.8 ? '#fde68a' : '#9ca3af';
  const phase = ((linkPhase % 1) + 1) % 1;
  for (let i = 0; i < links; i++) {
    const t = (i + phase) / links;
    if (t <= 0 || t >= 1) continue;

    const invT = 1 - t;
    const midX = (x1 + x2) / 2;
    const midY = (y1 + y2) / 2 + sag;
    const lx = invT * invT * x1 + 2 * invT * t * midX + t * t * x2;
    const ly = invT * invT * y1 + 2 * invT * t * midY + t * t * y2;

    ctx.beginPath();
    ctx.arc(lx, ly, 1.7, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawCapstan() {
  for (const cap of capstans) {
    const { x, y, radius, angle } = cap;

    ctx.fillStyle = '#4b382a';
    ctx.beginPath();
    ctx.arc(x, y, radius + 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    ctx.fillStyle = '#6b4528';
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#3b2618';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.strokeStyle = '#8b5e34';
    ctx.lineWidth = 4;
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * -radius, Math.sin(a) * -radius);
      ctx.lineTo(Math.cos(a) * radius, Math.sin(a) * radius);
      ctx.stroke();

      ctx.fillStyle = '#d4a373';
      ctx.beginPath();
      ctx.arc(Math.cos(a) * (radius - 2), Math.sin(a) * (radius - 2), 3.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#374151';
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    const pawlKick = cap.pawlFlash * 0.28;
    ctx.save();
    ctx.translate(x - radius - 4, y - 8);
    ctx.rotate(-pawlKick);
    ctx.fillStyle = cap.pawlFlash > 0.1 ? '#fbbf24' : '#9ca3af';
    ctx.fillRect(0, -3, 12, 6);
    ctx.restore();

    if (!levelObjectives.reachedCapstan) {
      const pulse = (Math.sin(gameState.time * 4) + 1) * 0.5;
      ctx.strokeStyle = `rgba(52, 211, 153, ${0.4 + pulse * 0.5})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, radius + 12 + pulse * 6, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (cap.isPlayerNear) {
      ctx.fillStyle = 'rgba(17, 24, 39, 0.85)';
      ctx.fillRect(x - 96, y - radius - 32, 192, 22);
      ctx.fillStyle = '#f9fafb';
      ctx.font = '11px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('[E / L-Click] Crank  [Q / R-Click] Slacken', x, y - radius - 21);
    }
  }
}

function drawMirrors() {
  for (const m of mirrors) {
    // Ground shadow & wooden post base
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.beginPath();
    ctx.ellipse(m.x, m.y + 10, 12, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#4a2e19';
    ctx.fillRect(m.x - 3, m.y - 4, 6, 14);

    // Subtle reflection beam indicator
    ctx.save();
    ctx.translate(m.x, m.y - 6);
    ctx.rotate(m.angle);

    const beamAlpha = m.activeFlash > 0.1 ? 0.35 : 0.14;
    ctx.fillStyle = `rgba(224, 242, 254, ${beamAlpha})`;
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(48, -26);
    ctx.lineTo(48, 26);
    ctx.lineTo(0, 14);
    ctx.closePath();
    ctx.fill();

    // Mirror frame
    ctx.fillStyle = m.isPlayerNear || m.isHovered ? '#fbbf24' : '#6b7280';
    ctx.fillRect(-4, -16, 8, 32);

    // Reflective glass surface
    ctx.fillStyle = m.activeFlash > 0.1 ? '#ffffff' : '#bae6fd';
    ctx.fillRect(-1, -14, 4, 28);

    ctx.restore();

    // Pulsing target ring around capstan until player reaches it
  if (!LEVEL_1.objectives.reachedCapstan) {
    const pulse = (Math.sin(gameState.time * 4) + 1) * 0.5;
    ctx.strokeStyle = `rgba(52, 211, 153, ${0.4 + pulse * 0.5})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, radius + 12 + pulse * 6, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Interaction prompt when player is nearby
    if (m.isPlayerNear) {
      ctx.fillStyle = 'rgba(17, 24, 39, 0.85)';
      ctx.fillRect(m.x - 56, m.y - 38, 112, 20);
      ctx.fillStyle = '#f9fafb';
      ctx.font = '11px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('[R / Click] Rotate', m.x, m.y - 28);
    }
  }
}

function drawSwitches() {
  for (const sw of switches) {
    // Switch base
    ctx.fillStyle = '#374151';
    ctx.fillRect(sw.x - 8, sw.y - 4, 16, 10);

    // Animated lever arm
    ctx.save();
    ctx.translate(sw.x, sw.y - 2);
    ctx.rotate(sw.leverAngle);
    ctx.strokeStyle = '#9ca3af';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -16);
    ctx.stroke();

    ctx.fillStyle = sw.isOn ? '#34d399' : '#f87171';
    ctx.beginPath();
    ctx.arc(0, -16, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (sw.isPlayerNear) {
      ctx.fillStyle = 'rgba(17, 24, 39, 0.85)';
      ctx.fillRect(sw.x - 48, sw.y - 36, 96, 18);
      ctx.fillStyle = '#f9fafb';
      ctx.font = '11px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('[F] Toggle Switch', sw.x, sw.y - 27);
    }
  }
}

function drawRunoffIndicators() {
  const x = GAME_CONFIG.width - 196;
  const y = 16;
  const w = 180;
  const h = 44;

  // Panel background
  ctx.fillStyle = 'rgba(17, 24, 39, 0.8)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#374151';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x, y, w, h);

  const pct = Math.round(monsoonRunoff.level * 100);
  const isWarning = monsoonRunoff.level >= monsoonRunoff.warningThreshold;
  const isCritical = monsoonRunoff.level >= monsoonRunoff.criticalThreshold;

  // Label
  ctx.fillStyle = isCritical ? '#fca5a5' : isWarning ? '#fde68a' : '#e5e7eb';
  ctx.font = '11px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const statusText = isCritical
    ? `OVERFLOW IMMINENT (${pct}%)`
    : isWarning
      ? `APPROACHING OVERFLOW (${pct}%)`
      : `Monsoon Runoff: ${pct}%`;
  ctx.fillText(statusText, x + 8, y + 14);

  // Progress bar
  const barX = x + 8;
  const barY = y + 26;
  const barW = w - 16;
  const barH = 10;

  ctx.fillStyle = '#1f2937';
  ctx.fillRect(barX, barY, barW, barH);

  ctx.fillStyle = isCritical ? '#ef4444' : isWarning ? '#f59e0b' : '#38bdf8';
  ctx.fillRect(barX, barY, barW * monsoonRunoff.level, barH);
}

function drawGameOverOverlay() {
  if (!gameState.isGameOver) return;

  ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
  ctx.fillRect(0, 0, GAME_CONFIG.width, GAME_CONFIG.height);

  ctx.fillStyle = '#f87171';
  ctx.font = 'bold 32px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('FLOOD OVERFLOW!', GAME_CONFIG.width / 2, GAME_CONFIG.height / 2 - 28);

  ctx.fillStyle = '#f9fafb';
  ctx.font = '18px system-ui, -apple-system, sans-serif';
  ctx.fillText(gameState.failReason, GAME_CONFIG.width / 2, GAME_CONFIG.height / 2 + 8);

  ctx.fillStyle = '#9ca3af';
  ctx.font = '14px system-ui, -apple-system, sans-serif';
  ctx.fillText('Press [Space] or Click to Retry', GAME_CONFIG.width / 2, GAME_CONFIG.height / 2 + 44);
}

function drawLevelHUD() {
  const cfg = LEVEL_CONFIGS[gameState.currentLevel];
  const obj = levelObjectives;
  const allDocked = obj.bargesDocked === barges.length;
  const nearCap = capstans.find((c) => c.isPlayerNear);
  const avgTension = Math.round(
    (capstans.reduce((sum, c) => sum + c.tension, 0) / Math.max(1, capstans.length)) * 100
  );

  ctx.fillStyle = 'rgba(17, 24, 39, 0.85)';
  ctx.fillRect(16, 16, 350, 108);
  ctx.strokeStyle = '#374151';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(16, 16, 350, 108);

  ctx.fillStyle = '#34d399';
  ctx.font = 'bold 12px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(cfg.name, 26, 30);

  // Capstan status & barge progress line
  ctx.fillStyle = nearCap ? '#fde68a' : '#9ca3af';
  ctx.font = '11px system-ui, -apple-system, sans-serif';
  const capStatus = nearCap ? 'READY' : 'OUT OF RANGE';
  ctx.fillText(`Capstan: ${capStatus} | Tension: ${avgTension}% | Docked: ${obj.bargesDocked}/${barges.length}`, 26, 48);

  const steps = [
    { done: obj.reachedCapstan, text: '1. Reach capstan [WASD / Arrows]' },
    { done: obj.crankedOnce, text: '2. Crank capstan [E / Left-Click]' },
    { done: allDocked, text: `3. Dock barges (${obj.bargesDocked}/${barges.length} in DOCK)` },
  ];

  steps.forEach((step, i) => {
    ctx.fillStyle = step.done ? '#6ee7b7' : '#e5e7eb';
    const prefix = step.done ? '[✓] ' : '[ ] ';
    ctx.fillText(prefix + step.text, 26, 68 + i * 18);
  });

  // Bottom gameplay instructions bar
  ctx.fillStyle = 'rgba(17, 24, 39, 0.78)';
  ctx.fillRect(0, GAME_CONFIG.height - 24, GAME_CONFIG.width, 24);
  ctx.fillStyle = '#d1d5db';
  ctx.font = '11px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(
    'Move: WASD/Arrows | Capstan: E/L-Click, Q/R-Click | Mirrors: R/Click | Switch: F | Restart: Backspace',
    GAME_CONFIG.width / 2,
    GAME_CONFIG.height - 12
  );
}

function drawLevelCompleteOverlay() {
  if (!gameState.isLevelComplete) return;

  ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
  ctx.fillRect(0, 0, GAME_CONFIG.width, GAME_CONFIG.height);

  ctx.fillStyle = '#34d399';
  ctx.font = 'bold 32px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('BARGE DOCKED!', GAME_CONFIG.width / 2, GAME_CONFIG.height / 2 - 28);

  const hasNext = gameState.currentLevel < 2;
  ctx.fillStyle = '#f9fafb';
  ctx.font = '18px system-ui, -apple-system, sans-serif';
  ctx.fillText(
    hasNext ? 'Level 1 Complete — Advancing to Split-Lane Sluice' : 'Level 2 Complete — All Barges Secured!',
    GAME_CONFIG.width / 2,
    GAME_CONFIG.height / 2 + 8
  );

  ctx.fillStyle = '#9ca3af';
  ctx.font = '14px system-ui, -apple-system, sans-serif';
  ctx.fillText(
    hasNext ? 'Press [Space] or Click for Level 2' : 'Press [Space] or Click to Replay Level 1',
    GAME_CONFIG.width / 2,
    GAME_CONFIG.height / 2 + 44
  );
}

function draw() {
  drawSkyAndHills();
  drawTerraces();
  drawSluiceChannel();
  drawAnchorChain();
  drawBarge();
  drawCapstan();
  drawMuddyPathwaysAndBridges();
  drawMirrors();
  drawSwitches();
  drawPlayer();
  drawRipplesAndRain();
  drawLevelHUD();
  drawRunoffIndicators();
  drawGameOverOverlay();
  drawLevelCompleteOverlay();
}

function gameLoop(timestamp) {
  const rawDelta = (timestamp - gameState.lastTime) / 1000;
  gameState.lastTime = timestamp;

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

function getCanvasCoords(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((clientX - rect.left) / rect.width) * GAME_CONFIG.width,
    y: ((clientY - rect.top) / rect.height) * GAME_CONFIG.height,
  };
}

function init() {
  configureCanvas();
  loadLevel(1);
  window.addEventListener('resize', configureCanvas);
  window.addEventListener('keydown', (e) => {
    keys[e.code] = true;
    if (e.code === 'Backspace') {
      e.preventDefault();
      loadLevel(gameState.currentLevel);
      return;
    }
    if (gameState.isGameOver && e.code === 'Space') {
      loadLevel(gameState.currentLevel);
      return;
    }
    if (gameState.isLevelComplete && e.code === 'Space') {
      loadLevel(gameState.currentLevel < 2 ? 2 : 1);
      return;
    }
    if (!e.repeat) {
      if (e.code === 'KeyE') {
        const nearCap = capstans.find((c) => c.isPlayerNear);
        if (nearCap) stepCapstan(nearCap, -1);
      }
      if (e.code === 'KeyQ') {
        const nearCap = capstans.find((c) => c.isPlayerNear);
        if (nearCap) stepCapstan(nearCap, 1);
      }
      if (e.code === 'KeyR') {
        const nearMirror = mirrors.find((m) => m.isPlayerNear);
        if (nearMirror) rotateMirror(nearMirror, 1);
      }
      if (e.code === 'KeyF') {
        const nearSwitch = switches.find((s) => s.isPlayerNear);
        if (nearSwitch) toggleSwitch(nearSwitch);
      }
    }
  });
  window.addEventListener('keyup', (e) => {
    keys[e.code] = false;
  });

  canvas.addEventListener('mousemove', (e) => {
    const pos = getCanvasCoords(e.clientX, e.clientY);
    for (const m of mirrors) {
      m.isHovered = Math.hypot(pos.x - m.x, pos.y - m.y) <= 24;
    }
  });

  canvas.addEventListener('mousedown', (e) => {
    if (gameState.isGameOver) {
      loadLevel(gameState.currentLevel);
      return;
    }
    if (gameState.isLevelComplete) {
      loadLevel(gameState.currentLevel < 2 ? 2 : 1);
      return;
    }
    const pos = getCanvasCoords(e.clientX, e.clientY);
    for (const cap of capstans) {
      if (Math.hypot(pos.x - cap.x, pos.y - cap.y) <= cap.radius + 16) {
        if (e.button === 0) stepCapstan(cap, -1);
        if (e.button === 2) stepCapstan(cap, 1);
        return;
      }
    }

    for (const m of mirrors) {
      if (Math.hypot(pos.x - m.x, pos.y - m.y) <= 24) {
        if (e.button === 0) rotateMirror(m, 1);
        if (e.button === 2) rotateMirror(m, -1);
        break;
      }
    }

    for (const sw of switches) {
      if (Math.hypot(pos.x - sw.x, pos.y - sw.y) <= 22) {
        if (e.button === 0) toggleSwitch(sw);
        break;
      }
    }
  });

  canvas.addEventListener('wheel', (e) => {
    const nearCap = capstans.find((c) => c.isPlayerNear);
    if (!nearCap) return;
    e.preventDefault();
    stepCapstan(nearCap, e.deltaY < 0 ? -1 : 1);
  }, { passive: false });

  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  requestAnimationFrame((timestamp) => {
    gameState.lastTime = timestamp;
    gameLoop(timestamp);
  });
}

init();
