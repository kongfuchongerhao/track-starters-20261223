// Entry: renders the four dossier states. ?state=peak|mechanic|climax|complete
// picks the screenshot frame; cover (peak) is peak gameplay, never a menu.
import { createGame, makeButtons, clickButton, submitWord, STATES } from "./logic.js";
import { drawBackground, drawLighthouse, drawKeeper, applyLighting } from "./art.js";

const W = 960, H = 576;
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const catalog = [{ id: "lantern", price: 20 }, { id: "oil", price: 8 }];
const game = createGame();
const params = new URLSearchParams(location.search);
if (STATES.includes(params.get("state"))) game.state = params.get("state");
// Seed visible progress so no frame looks empty/unfinished.
submitWord(game, "LIGHT"); submitWord(game, "HARBOR");
if (game.state === "complete") { game.score = 1000; game.inventory = ["lantern", "oil"]; }
const buttons = makeButtons(game, catalog);

function drawHud() {
  ctx.fillStyle = "rgba(8,12,18,0.82)"; ctx.fillRect(0, 0, W, 44);
  ctx.fillStyle = "#e8dcc0"; ctx.font = "700 22px Georgia, serif";
  ctx.fillText("THE LAST LIGHT", 24, 30);
  ctx.font = "16px 'Courier New', monospace"; ctx.fillStyle = "#ffd98a";
  ctx.fillText(`SCORE ${game.score}`, 620, 30);
  ctx.fillText(`COINS ${game.coins}`, 760, 30);
  ctx.fillStyle = "#9fb6c4";
  ctx.fillText(game.state.toUpperCase(), 860, 30);
  // Log panel (diegetic journal, bottom-left above buttons).
  ctx.fillStyle = "rgba(8,12,18,0.7)"; ctx.fillRect(24, 400, 250, 100);
  ctx.fillStyle = "#cfe0ea"; ctx.font = "14px 'Courier New', monospace";
  game.log.slice(-5).forEach((line, i) => ctx.fillText(line, 38, 428 + i * 18));
  if (game.state === "complete") {
    ctx.fillStyle = "#ffd98a"; ctx.font = "700 34px Georgia, serif";
    ctx.fillText("DAWN — 100% COMPLETE", 470, 120);
  }
}

function drawButtons() {
  for (const b of buttons) {
    ctx.fillStyle = "#22384a"; ctx.fillRect(b.x, b.y, b.w, b.h);
    ctx.strokeStyle = "#ffd98a"; ctx.lineWidth = 1.5; ctx.strokeRect(b.x, b.y, b.w, b.h);
    ctx.fillStyle = "#e8dcc0"; ctx.font = "700 15px 'Courier New', monospace";
    ctx.fillText(b.label, b.x + 14, b.y + 26);
  }
}

function render() {
  drawBackground(ctx, W, H);
  drawLighthouse(ctx, 300, 300, game.state !== "peak");
  drawKeeper(ctx, 430, 452);
  applyLighting(ctx, W, H, [
    { x: 300, y: 185, r: 190 },  // lamp
    { x: 467, y: 396, r: 110 },  // keeper lantern
  ]);
  drawHud();
  drawButtons();
}

canvas.addEventListener("click", (e) => {
  const r = canvas.getBoundingClientRect();
  const px = (e.clientX - r.left) * (W / r.width);
  const py = (e.clientY - r.top) * (H / r.height);
  if (clickButton(buttons, px, py) !== null) render();
});

render();
