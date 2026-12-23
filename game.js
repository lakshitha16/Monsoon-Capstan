"use strict";

const CONFIG = {
  width: 960,
  height: 540,
  backgroundColor: "#1e293b",
};

const state = {
  canvas: null,
  ctx: null,
  lastTimestamp: 0,
  elapsedTime: 0,
  animationFrameId: null,
};

/**
 * Initializes the canvas, context, and starts the game loop.
 */
function init() {
  const canvas = document.getElementById("gameCanvas");
  if (!canvas) {
    throw new Error("Canvas element #gameCanvas not found.");
  }

  canvas.width = CONFIG.width;
  canvas.height = CONFIG.height;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Failed to acquire 2D rendering context.");
  }

  state.canvas = canvas;
  state.ctx = ctx;
  state.lastTimestamp = 0;
  state.elapsedTime = 0;

  state.animationFrameId = requestAnimationFrame(gameLoop);
}

/**
 * Updates game state for the current frame.
 * @param {number} deltaTime - Seconds elapsed since the previous frame.
 */
function update(deltaTime) {
  state.elapsedTime += deltaTime;
}

/**
 * Renders the current frame to the 2D canvas.
 * @param {CanvasRenderingContext2D} ctx
 */
function render(ctx) {
  ctx.fillStyle = CONFIG.backgroundColor;
  ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);

  ctx.fillStyle = "#94a3b8";
  ctx.font = "600 24px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("Monsoon Capstan", CONFIG.width / 2, CONFIG.height / 2);
}

/**
 * Main game loop driven by requestAnimationFrame.
 * @param {number} timestamp
 */
function gameLoop(timestamp) {
  if (!state.lastTimestamp) {
    state.lastTimestamp = timestamp;
  }

  const deltaTime = Math.min((timestamp - state.lastTimestamp) / 1000, 0.1);
  state.lastTimestamp = timestamp;

  update(deltaTime);
  render(state.ctx);

  state.animationFrameId = requestAnimationFrame(gameLoop);
}

window.addEventListener("DOMContentLoaded", init);
