/* The class's computer strategies, isolated from timing and hand animation. */
(function (root) {
  'use strict';
  const rules = typeof module !== 'undefined' && module.exports ? require('./game.js') : root.ConnectFour;
  function chooseBotColumn(state, level = 2, random = Math.random) {
    if (state.outcome) return null;
    const legal = Array.from({ length: rules.COLUMNS }, (_, column) => column)
      .filter(column => state.board[rules.ROWS - 1][column] === null);
    if (!legal.length) return null;
    const pick = choices => choices[Math.floor(random() * choices.length)];
    if (level === 2) {
      const winningMoves = player => legal.filter(column => {
        const copy = { board: state.board.map(row => [...row]), currentPlayer: player,
          moves: state.moves, outcome: null, winningLine: [] };
        rules.dropDisc(copy, column);
        return copy.outcome === player;
      });
      const wins = winningMoves(state.currentPlayer);
      if (wins.length) return pick(wins);
      const blocks = winningMoves(state.currentPlayer === 'Red' ? 'Yellow' : 'Red');
      if (blocks.length) return pick(blocks);
    }
    return pick(legal);
  }
  const api = { chooseBotColumn };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.ConnectFourBot = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
