// Pure game logic: no DOM, no audio. Imported by main.js and selftest.mjs.
// Replace the theme nouns per contest; keep the guards (they are the point).

export const STATES = ["peak", "mechanic", "climax", "complete"];

export function createGame() {
  return {
    state: "peak",       // screenshot state, also the play phase
    score: 0,
    coins: 30,
    seenWords: new Set(), // anti-farm: a word scores once, ever
    inventory: [],
    log: [],
  };
}

// Anti-farm rule: repeating / oscillating inputs never re-score.
export function submitWord(game, word) {
  const w = String(word || "").trim().toUpperCase();
  if (!w) return { ok: false, reason: "empty" };
  if (game.seenWords.has(w)) return { ok: false, reason: "repeat" };
  game.seenWords.add(w);
  const gained = w.length * 10;
  game.score += gained;
  game.log.push(`+${gained} ${w}`);
  return { ok: true, gained };
}

// Bounded purchase: never negative balance, never out-of-range index.
export function buy(game, catalog, index) {
  const item = catalog[index];
  if (!item) return { ok: false, reason: "no-such-item" };
  if (game.coins < item.price) return { ok: false, reason: "insufficient" };
  game.coins -= item.price;
  game.inventory.push(item.id);
  return { ok: true, item: item.id };
}

// State machine: forward only, complete is terminal (no deadlock, no loop).
export function advance(game) {
  const i = STATES.indexOf(game.state);
  if (i < 0 || i === STATES.length - 1) return { ok: false, reason: "terminal" };
  game.state = STATES[i + 1];
  return { ok: true, state: game.state };
}

// Button registry: every drawn button must dispatch to a real handler.
// drawButtons() in main.js renders exactly this list, so a dead button
// (drawn but unwired) is structurally impossible if handlers exist.
export function makeButtons(game, catalog) {
  return [
    { id: "hint", label: "HINT", x: 24, y: 516, w: 110, h: 40,
      onClick: () => { game.log.push("hint shown"); return "hint"; } },
    { id: "buy", label: "BUY LANTERN", x: 150, y: 516, w: 170, h: 40,
      onClick: () => buy(game, catalog, 0).ok ? "bought" : "cannot-buy" },
    { id: "advance", label: "NEXT ▶", x: 800, y: 516, w: 136, h: 40,
      onClick: () => advance(game).ok ? game.state : "already-complete" },
  ];
}

export function clickButton(buttons, px, py) {
  const b = buttons.find(b => px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h);
  return b ? b.onClick() : null;
}
