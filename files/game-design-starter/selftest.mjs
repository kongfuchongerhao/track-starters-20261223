// Headless self-test: node selftest.mjs — must exit 0 before review.
// Covers the track rules: no dead buttons, anti-farm, bounded purchase,
// no state-machine deadlock.
import { createGame, submitWord, buy, advance, makeButtons, clickButton, STATES } from "./logic.js";
import assert from "node:assert";

const catalog = [{ id: "lantern", price: 20 }, { id: "oil", price: 8 }];

// 1. Every drawn button dispatches and changes/returns something real.
{
  const g = createGame();
  const buttons = makeButtons(g, catalog);
  for (const b of buttons) {
    const before = JSON.stringify([g.state, g.coins, g.log.length]);
    const result = clickButton(buttons, b.x + b.w / 2, b.y + b.h / 2);
    assert.notEqual(result, null, `button ${b.id} is dead`);
    const after = JSON.stringify([g.state, g.coins, g.log.length]);
    assert.notEqual(before, after, `button ${b.id} changed nothing`);
  }
  assert.equal(clickButton(buttons, 480, 200), null, "empty area must not dispatch");
}

// 2. Anti-farm: oscillation GAME <-> FAME scores each word once only.
{
  const g = createGame();
  assert.equal(submitWord(g, "GAME").ok, true);
  assert.equal(submitWord(g, "FAME").ok, true);
  assert.equal(submitWord(g, "GAME").ok, false);
  assert.equal(submitWord(g, "fame").ok, false);
  assert.equal(g.score, 80);
  assert.equal(submitWord(g, "  ").ok, false);
}

// 3. Bounded purchase: no negative balance, no out-of-range buy.
{
  const g = createGame(); g.coins = 25;
  assert.equal(buy(g, catalog, 0).ok, true);   // 25 - 20 = 5
  assert.equal(buy(g, catalog, 1).ok, false);  // 5 < 8
  assert.equal(buy(g, catalog, 99).ok, false);
  assert.equal(g.coins, 5);
}

// 4. State machine walks all four dossier states, then is terminal.
{
  const g = createGame();
  const seen = [g.state];
  while (advance(g).ok) seen.push(g.state);
  assert.deepEqual(seen, STATES);
  assert.equal(advance(g).ok, false);
}

console.log("selftest: all 4 groups passed");
