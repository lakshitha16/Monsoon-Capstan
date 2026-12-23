(() => {
  "use strict";

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  const state = {
    width: 0,
    height: 0,
    dpr: 1,
    lastTime: 0,
    elapsed: 0,
    running: false,
  };

  const PALETTE = {
    skyTop: "#1a1423",
    skyBottom: "#2b1e3e",
    archDark: "#241936",
    archMid: "#362552",
    tier1: "#3b2859",
    tier2: "#4b3270",
    tier3: "#5c3d87",
    stageDeck: "#d99b52",
    stageTrim: "#f3c178",
    stageShadow: "#9e672b",
    walkway: "#f4d58d",
    walkwayEdge: "#e09f3e",
    apertures: ["#ff595e", "#ffca3a", "#8ac926", "#1982c4", "#b5179e"],
  };

  function resizeCanvas() {
    state.dpr = Math.min(window.devicePixelRatio || 1, 2);
    state.width = window.innerWidth;
    state.height = window.innerHeight;

    canvas.width = Math.floor(state.width * state.dpr);
    canvas.height = Math.floor(state.height * state.dpr);

    ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
  }

  function update(dt) {
    state.elapsed += dt;
  }

  function drawBackground(w, h) {
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, PALETTE.skyTop);
    sky.addColorStop(1, PALETTE.skyBottom);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Subtle acoustic wave arcs in the upper sky
    const cx = w / 2;
    const cy = h * 0.42;
    ctx.save();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.05)";
    ctx.lineWidth = 2;
    for (let i = 1; i <= 4; i++) {
      ctx.beginPath();
      ctx.arc(cx, cy, Math.min(w, h) * 0.18 * i, Math.PI * 1.08, Math.PI * 1.92);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawAmphitheaterTiers(w, h) {
    const cx = w / 2;
    const baseY = h * 0.62;
    const tiers = [
      { rx: w * 0.48, ry: h * 0.34, color: PALETTE.tier1 },
      { rx: w * 0.40, ry: h * 0.27, color: PALETTE.tier2 },
      { rx: w * 0.32, ry: h * 0.20, color: PALETTE.tier3 },
    ];

    tiers.forEach((t) => {
      ctx.fillStyle = t.color;
      ctx.beginPath();
      ctx.ellipse(cx, baseY, t.rx, t.ry, 0, Math.PI, Math.PI * 2);
      ctx.lineTo(cx + t.rx, h);
      ctx.lineTo(cx - t.rx, h);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = "rgba(255, 255, 255, 0.08)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(cx, baseY, t.rx, t.ry, 0, Math.PI, Math.PI * 2);
      ctx.stroke();
    });

    // Decorative side columns / marimba resonator pipes
    const pipeCount = 5;
    const pipeSpacing = w * 0.025;
    [1, -1].forEach((dir) => {
      for (let i = 0; i < pipeCount; i++) {
        const px = cx + dir * (w * 0.34 + i * pipeSpacing);
        const pipeH = h * (0.18 - i * 0.02);
        const py = baseY - pipeH * 0.6;
        ctx.fillStyle = i % 2 === 0 ? PALETTE.archMid : PALETTE.archDark;
        ctx.beginPath();
        ctx.roundRect(px - 6, py, 12, pipeH, 6);
        ctx.fill();
      }
    });
  }

  function drawStagePlatforms(w, h) {
    const cx = w / 2;
    const stageY = h * 0.62;
    const mainW = Math.min(w * 0.72, 860);
    const mainH = h * 0.16;

    // Lower stage shadow/skirt
    ctx.fillStyle = PALETTE.stageShadow;
    ctx.beginPath();
    ctx.roundRect(cx - mainW / 2, stageY + 10, mainW, mainH, 18);
    ctx.fill();

    // Main stage deck
    ctx.fillStyle = PALETTE.stageDeck;
    ctx.beginPath();
    ctx.roundRect(cx - mainW / 2, stageY, mainW, mainH - 8, 18);
    ctx.fill();

    ctx.strokeStyle = PALETTE.stageTrim;
    ctx.lineWidth = 3;
    ctx.stroke();

    // Side percussion platforms
    const sideW = mainW * 0.22;
    const sideH = mainH * 0.58;
    const sideY = stageY - sideH * 0.45;
    [-1, 1].forEach((dir) => {
      const sx = cx + dir * (mainW * 0.34) - sideW / 2;
      ctx.fillStyle = PALETTE.stageShadow;
      ctx.beginPath();
      ctx.roundRect(sx, sideY + 6, sideW, sideH, 12);
      ctx.fill();

      ctx.fillStyle = PALETTE.stageDeck;
      ctx.beginPath();
      ctx.roundRect(sx, sideY, sideW, sideH - 4, 12);
      ctx.fill();

      ctx.strokeStyle = PALETTE.stageTrim;
      ctx.lineWidth = 2;
      ctx.stroke();
    });
  }

  function drawCentralWalkway(w, h) {
    const cx = w / 2;
    const topY = h * 0.62;
    const bottomY = h;
    const topHalfW = Math.min(w * 0.055, 52);
    const bottomHalfW = Math.min(w * 0.13, 130);

    ctx.fillStyle = PALETTE.walkway;
    ctx.beginPath();
    ctx.moveTo(cx - topHalfW, topY);
    ctx.lineTo(cx + topHalfW, topY);
    ctx.lineTo(cx + bottomHalfW, bottomY);
    ctx.lineTo(cx - bottomHalfW, bottomY);
    ctx.closePath();
    ctx.fill();

    // Walkway border lines
    ctx.strokeStyle = PALETTE.walkwayEdge;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - topHalfW, topY);
    ctx.lineTo(cx - bottomHalfW, bottomY);
    ctx.moveTo(cx + topHalfW, topY);
    ctx.lineTo(cx + bottomHalfW, bottomY);
    ctx.stroke();

    // Marimba-key slats along the walkway
    const steps = 6;
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const y = topY + (bottomY - topY) * t;
      const halfW = topHalfW + (bottomHalfW - topHalfW) * t - 8;
      ctx.strokeStyle = "rgba(158, 103, 43, 0.35)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx - halfW, y);
      ctx.lineTo(cx + halfW, y);
      ctx.stroke();
    }
  }

  function drawTargetApertures(w, h) {
    const cx = w / 2;
    const arcCenterY = h * 0.46;
    const radiusX = Math.min(w * 0.32, 340);
    const radiusY = Math.min(h * 0.16, 130);
    const count = PALETTE.apertures.length;

    for (let i = 0; i < count; i++) {
      const t = count === 1 ? 0.5 : i / (count - 1);
      const angle = Math.PI * (1.12 + t * 0.76);
      const ax = cx + Math.cos(angle) * radiusX;
      const ay = arcCenterY + Math.sin(angle) * radiusY;
      const pulse = Math.sin(state.elapsed * 2.5 + i * 0.9) * 2;
      const r = Math.min(w, h) * 0.032 + pulse;
      const color = PALETTE.apertures[i];

      // Outer glow ring
      ctx.strokeStyle = color;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(ax, ay, r + 6, 0, Math.PI * 2);
      ctx.stroke();

      // Dark aperture core
      ctx.fillStyle = "#120d1d";
      ctx.beginPath();
      ctx.arc(ax, ay, r, 0, Math.PI * 2);
      ctx.fill();

      // Inner accent ring
      ctx.strokeStyle = "rgba(255, 255, 255, 0.45)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(ax, ay, r * 0.55, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  function drawTitleBanner(w) {
    ctx.fillStyle = "#f8fafc";
    ctx.font = "700 24px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillText("Marimba Collimator", w / 2, 24);
  }

  function render() {
    const { width: w, height: h } = state;
    drawBackground(w, h);
    drawAmphitheaterTiers(w, h);
    drawStagePlatforms(w, h);
    drawCentralWalkway(w, h);
    drawTargetApertures(w, h);
    drawTitleBanner(w);
  }

  function gameLoop(timestamp) {
    if (!state.running) return;

    const dt = state.lastTime ? Math.min((timestamp - state.lastTime) / 1000, 0.1) : 0;
    state.lastTime = timestamp;

    update(dt);
    render();

    requestAnimationFrame(gameLoop);
  }

  function init() {
    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);

    state.running = true;
    requestAnimationFrame(gameLoop);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
