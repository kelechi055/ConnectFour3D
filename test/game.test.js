const { test } = require('node:test');
const assert = require('node:assert/strict');
const { ROWS, COLUMNS, createGame, dropDisc } = require('../game.js');

test('starts with 42 empty cells and Red first', () => {
  const state = createGame();
  assert.equal(ROWS, 6);
  assert.equal(COLUMNS, 7);
  assert.equal(state.board.flat().length, 42);
  assert.ok(state.board.flat().every(cell => cell === null));
  assert.equal(state.currentPlayer, 'Red');
  assert.equal(state.moves, 0);
});

test('discs stack from the bottom and valid moves alternate players', () => {
  const state = createGame();
  assert.deepEqual(dropDisc(state, 3), { ok: true, row: 0, column: 3, player: 'Red' });
  assert.equal(state.currentPlayer, 'Yellow');
  assert.deepEqual(dropDisc(state, 3), { ok: true, row: 1, column: 3, player: 'Yellow' });
  assert.equal(state.currentPlayer, 'Red');
  assert.equal(state.board[0][3], 'Red');
  assert.equal(state.board[1][3], 'Yellow');
  assert.equal(state.moves, 2);
});

test('README reference: seventh move in column 0 is illegal and preserves the turn', () => {
  const state = createGame();
  for (let row = 0; row < 6; row++) assert.equal(dropDisc(state, 0).row, row);
  const before = structuredClone(state);
  assert.deepEqual(dropDisc(state, 0), { ok: false, reason: 'full-column' });
  assert.deepEqual(state, before);
  assert.equal(dropDisc(state, 1).player, 'Red');
});

test('columns fill independently, including both edges', () => {
  const state = createGame();
  for (const col of [0, 6, 3, 0, 6]) assert.equal(dropDisc(state, col).ok, true);
  assert.deepEqual(state.board[0], ['Red', null, null, 'Red', null, null, 'Yellow']);
  assert.equal(state.board[1][0], 'Yellow');
  assert.equal(state.board[1][6], 'Red');
  assert.equal(state.board[1][3], null);
});

test('invalid column inputs never mutate the board or consume turns', () => {
  const state = createGame();
  for (const col of [-1, 7, 1.5, NaN, undefined, null, '2']) {
    const before = structuredClone(state);
    assert.equal(dropDisc(state, col).ok, false);
    assert.deepEqual(state, before);
  }
});

test('new games have independent rows and state', () => {
  const first = createGame();
  const second = createGame();
  dropDisc(first, 2);
  assert.equal(second.board[0][2], null);
  assert.equal(first.board[1][2], null);
  assert.equal(second.currentPlayer, 'Red');
});

test('all 42 cells without a winner produce a draw and block further moves', () => {
  const state = createGame();
  const moves = [0,6,4,3,6,2,0,0,2,3,0,3,3,3,4,1,3,1,4,2,1,4,0,6,5,0,6,4,2,1,2,5,2,5,6,6,4,5,5,5,1,1];
  moves.forEach((column, index) => {
    assert.equal(state.outcome, null, `premature end before move ${index + 1}`);
    assert.equal(dropDisc(state, column).ok, true);
  });
  assert.equal(state.moves, 42);
  assert.equal(state.outcome, 'draw');
  assert.ok(state.board.flat().every(Boolean));
  const before = structuredClone(state);
  for (let col = 0; col < COLUMNS; col++) assert.equal(dropDisc(state, col).ok, false);
  assert.deepEqual(state, before);
});

for (const [name, moves, winner] of [
  ['README horizontal on move 7', [3,3,4,4,5,5,6], 'Red'],
  ['README diagonal on move 11', [0,1,1,2,3,2,2,3,3,6,3], 'Red'],
  ['opposite diagonal', [6,5,5,4,3,4,4,3,3,0,3], 'Red'],
  ['vertical', [0,1,0,1,0,1,0], 'Red'],
  ['Yellow wins', [6,0,6,1,5,2,5,3], 'Yellow']
]) {
  test(`${name}: ends immediately and rejects later moves`, () => {
    const state = createGame();
    moves.forEach((column, index) => {
      assert.equal(state.outcome, null, `early winner before move ${index + 1}`);
      assert.equal(dropDisc(state, column).ok, true);
    });
    assert.equal(state.outcome, winner);
    assert.equal(state.winningLine.length, 4);
    assert.ok(state.winningLine.every(({ row, column }) => state.board[row][column] === winner));
    const before = structuredClone(state);
    assert.deepEqual(dropDisc(state, 4), { ok: false, reason: 'game-over' });
    assert.deepEqual(state, before);
    assert.equal(createGame().outcome, null);
  });
}

test('a winning final move takes precedence over a draw', () => {
  const state = createGame();
  state.moves = 41;
  state.board = Array.from({ length: ROWS }, () => Array(COLUMNS).fill('Yellow'));
  state.board[5] = ['Red', 'Red', 'Red', null, 'Yellow', 'Red', 'Yellow'];
  assert.equal(dropDisc(state, 3).ok, true);
  assert.equal(state.moves, 42);
  assert.equal(state.outcome, 'Red');
});
