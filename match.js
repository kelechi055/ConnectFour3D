/* Match scoring is separate from Connect Four's single-round rules. */
(function (root) {
  'use strict';
  function createMatch(bestOf = 1) {
    if (![1, 3, 5].includes(bestOf)) throw new RangeError('Choose best of 1, 3, or 5.');
    return { bestOf, target: Math.floor(bestOf / 2) + 1, wins: { Red: 0, Yellow: 0 }, winner: null };
  }
  function recordRound(match, outcome) {
    if (match.winner) return false;
    if (!['Red', 'Yellow', 'draw'].includes(outcome)) throw new TypeError('A completed round is required.');
    if (outcome !== 'draw') {
      match.wins[outcome]++;
      if (match.wins[outcome] === match.target) match.winner = outcome;
    }
    return true;
  }
  const api = { createMatch, recordRound };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.ConnectFourMatch = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
