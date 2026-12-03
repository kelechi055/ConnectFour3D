const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createGame, dropDisc } = require('../game.js');
const { chooseBotColumn } = require('../bot.js');
function position(moves) {
  const state = createGame();
  for (const column of moves) assert.equal(dropDisc(state, column).ok, true);
  return state;
}

test('smart bot wins immediately instead of blocking a different threat', () => {
  const state = position([6,0,6,1,6,2,5]);
  assert.equal(state.currentPlayer, 'Yellow');
  assert.equal(chooseBotColumn(state, 2, () => .99), 3);
  dropDisc(state, 3);
  assert.equal(state.outcome, 'Yellow');
});

test('smart bot blocks the opponent immediate win', () => {
  const state = position([0,6,1,6,2]);
  assert.equal(chooseBotColumn(state, 2, () => 0), 3);
});

test('smart bot recognizes both diagonal win directions', () => {
  const moves = [0,1,1,2,3,2,2,3,3,6];
  assert.equal(chooseBotColumn(position(moves), 2, () => 0), 3);
  assert.equal(chooseBotColumn(position(moves.map(column => 6 - column)), 2, () => 0), 3);
});

test('random strategy and fallback vary choices and never choose full columns', () => {
  const state = position([0,0,0,0,0,0]);
  const before = structuredClone(state);
  for (const level of [1,2]) {
    assert.equal(chooseBotColumn(state, level, () => 0), 1);
    assert.equal(chooseBotColumn(state, level, () => .999), 6);
    for (let index = 0; index < 100; index++) {
      const column = chooseBotColumn(state, level, () => index / 100);
      assert.ok(column >= 1 && column <= 6);
    }
  }
  assert.deepEqual(state, before, 'choosing a move must not change the live board');
});

test('bot does not move after game over or when no legal columns remain', () => {
  const won = position([3,3,4,4,5,5,6]);
  assert.equal(chooseBotColumn(won), null);
  const full = createGame();
  full.board.forEach(row => row.fill('Red'));
  assert.equal(chooseBotColumn(full), null);
});
