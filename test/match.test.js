const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createMatch, recordRound } = require('../match.js');

for (const [bestOf, target] of [[1,1], [3,2], [5,3]]) {
  test(`best of ${bestOf} ends at ${target} wins`, () => {
    const match = createMatch(bestOf);
    assert.equal(match.target, target);
    for (let win = 1; win <= target; win++) {
      assert.equal(match.winner, null);
      recordRound(match, 'Yellow');
      assert.equal(match.wins.Yellow, win);
      assert.equal(match.winner, win === target ? 'Yellow' : null);
    }
    const before = structuredClone(match);
    assert.equal(recordRound(match, 'Red'), false);
    assert.deepEqual(match, before);
  });
}

test('draws do not affect scores or the winning target', () => {
  const match = createMatch(3);
  recordRound(match, 'Red');
  const before = structuredClone(match);
  for (let n = 0; n < 5; n++) recordRound(match, 'draw');
  assert.deepEqual(match, before);
  recordRound(match, 'Yellow');
  assert.equal(match.winner, null);
  recordRound(match, 'Red');
  assert.equal(match.winner, 'Red');
  assert.deepEqual(match.wins, { Red: 2, Yellow: 1 });
});

test('invalid options and incomplete round results are rejected', () => {
  for (const value of [0,2,4,6,'3',null]) assert.throws(() => createMatch(value), RangeError);
  const match = createMatch();
  assert.throws(() => recordRound(match, null), TypeError);
  assert.deepEqual(match.wins, { Red: 0, Yellow: 0 });
});
