/* Pure game state: rows are counted from the bottom, as in the class rules. */
(function (root) {
  'use strict';
  const ROWS = 6;
  const COLUMNS = 7;

  function createGame() {
    return { board: Array.from({ length: ROWS }, () => Array(COLUMNS).fill(null)), currentPlayer: 'Red', moves: 0, outcome: null, winningLine: [] };
  }

  function findWinningLine(board, row, column, player) {
    for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
      const line = [{ row, column }];
      for (const sign of [-1, 1]) {
        let r = row + dr * sign, c = column + dc * sign;
        while (r >= 0 && r < ROWS && c >= 0 && c < COLUMNS && board[r][c] === player) {
          line.push({ row: r, column: c });
          r += dr * sign; c += dc * sign;
        }
      }
      if (line.length >= 4) return line;
    }
    return [];
  }

  function dropDisc(state, column) {
    if (state.outcome) return { ok: false, reason: 'game-over' };
    if (!Number.isInteger(column) || column < 0 || column >= COLUMNS) {
      return { ok: false, reason: 'invalid-column' };
    }
    const row = state.board.findIndex(cells => cells[column] === null);
    if (row === -1) return { ok: false, reason: 'full-column' };
    const player = state.currentPlayer;
    state.board[row][column] = player;
    state.moves += 1;
    state.winningLine = findWinningLine(state.board, row, column, player);
    if (state.winningLine.length) state.outcome = player;
    else if (state.moves === ROWS * COLUMNS) state.outcome = 'draw';
    else state.currentPlayer = player === 'Red' ? 'Yellow' : 'Red';
    return { ok: true, row, column, player };
  }

  const api = { ROWS, COLUMNS, createGame, dropDisc };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.ConnectFour = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
