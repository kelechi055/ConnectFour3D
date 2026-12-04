// Exercise the real UI script with a small DOM stub; no browser dependencies.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const ConnectFour = require('../game.js');
const ConnectFourMatch = require('../match.js');
const ConnectFourBot = require('../bot.js');

function setup({ reducedMotion = true, holdCelebration = false, botColumn } = {}) {
  const nodes = new Map();
  const animationLog = [];
  const frames = new Map();
  let frameId = 0, time = 0;
  const keyHandlers = {};
  function element(id = '') {
    const handlers = {};
    return {
      id, children: [], hidden: false, dataset: {}, clientWidth: 1024, clientHeight: 600,
      offsetWidth: 1000, offsetHeight: 800,
      style: { setProperty(key, value) { this[key] = value; } },
      classList: { toggle() {}, add() {}, remove() {} },
      setAttribute() {}, append(node) { this.children.push(node); },
      replaceChildren() { this.children = []; }, remove() {},
      addEventListener(type, handler) { handlers[type] = handler; },
      focus() { handlers.focus?.(); },
      getBoundingClientRect() { return { left: 100, top: 100, width: 45, height: 45 }; },
      querySelector() { return element(); },
      animate(frames, options) {
        const entry = { className: this.className || '', frames, options, cancelled: false };
        animationLog.push(entry);
        let finish;
        const finished = holdCelebration && /confetti|celebration/.test(entry.className)
          ? new Promise(resolve => { finish = resolve; }) : Promise.resolve();
        return { finished, cancel() { entry.cancelled = true; finish?.(); } };
      },
      handlers
    };
  }
  const document = {
    querySelector(selector) {
      if (!nodes.has(selector)) nodes.set(selector, element(selector.replace(/^#/, '')));
      return nodes.get(selector);
    },
    querySelectorAll() { return []; }, createElement: () => element(), body: element(),
    addEventListener(type, handler) { keyHandlers[type] = handler; }
  };
  document.querySelector('#game').hidden = true;
  document.querySelector('#match-length').value = '1';
  const botApi = botColumn === undefined ? ConnectFourBot : { chooseBotColumn: () => botColumn };
  const context = vm.createContext({ document, window: { ConnectFour, ConnectFourMatch, ConnectFourBot: botApi, addEventListener() {} },
    ResizeObserver: class { observe() {} }, matchMedia: () => ({ matches: reducedMotion }),
    requestAnimationFrame(callback) { frames.set(++frameId, callback); return frameId; },
    cancelAnimationFrame(id) { frames.delete(id); } });
  vm.runInContext(fs.readFileSync(require.resolve('../app.js'), 'utf8'), context, { filename: require.resolve('../app.js') });
  const read = expression => vm.runInContext(expression, context);
  const press = (key, extra = {}) => {
    const event = { key, target: { id: '' }, repeat: false, preventDefault() { this.prevented = true; }, ...extra };
    keyHandlers.keydown(event);
    return event;
  };
  const start = () => document.querySelector('#start').handlers.click();
  const release = key => keyHandlers.keyup({ key });
  const advance = seconds => {
    for (let frame = 0; frame < Math.ceil(seconds * 60); frame++) {
      time += 1000 / 60;
      const pending = [...frames.values()];
      frames.clear();
      pending.forEach(callback => callback(time));
    }
  };
  return { read, press, release, advance, start, document, animationLog };
}

test('holding arrows moves gradually, stops on release, and respects both board edges', () => {
  const ui = setup();
  ui.start();
  assert.equal(ui.read('selectedColumn'), 3);
  assert.equal(ui.press('ArrowLeft').prevented, true);
  assert.equal(ui.read('handPosition'), 3, 'keydown must not jump a column');
  ui.advance(.2);
  assert.ok(ui.read('handPosition') > 2 && ui.read('handPosition') < 3);
  ui.advance(.4);
  assert.equal(ui.read('selectedColumn'), 2);
  ui.release('ArrowLeft');
  const stopped = ui.read('handPosition');
  ui.advance(1);
  assert.equal(ui.read('handPosition'), stopped);
  ui.press('ArrowLeft'); ui.advance(4); ui.release('ArrowLeft');
  assert.equal(ui.read('selectedColumn'), 0);
  ui.press('ArrowRight'); ui.advance(4); ui.release('ArrowRight');
  assert.equal(ui.read('selectedColumn'), 6);
  assert.equal(ui.read('state.moves'), 0);
});

test('Space and Enter drop in the aimed column, with no repeats during the fall', async () => {
  const ui = setup();
  ui.start();
  ui.press('ArrowRight');
  ui.advance(.56);
  ui.release('ArrowRight');
  assert.equal(ui.press(' ').prevented, true);
  assert.equal(ui.read('state.board[0][4]'), 'Red');
  ui.press('Enter');
  ui.press('ArrowLeft');
  assert.equal(ui.read('state.moves'), 1);
  assert.equal(ui.read('selectedColumn'), 4);
  await new Promise(setImmediate);
  ui.press('Enter');
  await new Promise(setImmediate);
  assert.equal(ui.read('state.board[1][4]'), 'Yellow');
  ui.press(' ', { repeat: true });
  assert.equal(ui.read('state.moves'), 2);
});

test('mouse aiming and column clicks have no gameplay handlers', () => {
  const ui = setup();
  ui.start();
  const area = ui.document.querySelector('.board-area');
  assert.equal(area.handlers.pointermove, undefined);
  assert.equal(area.handlers.click, undefined);
  for (const label of ui.document.querySelector('#columns').children) {
    assert.equal(label.handlers.click, undefined);
    assert.equal(label.handlers.focus, undefined);
  }
  ui.press('7');
  assert.equal(ui.read('state.board[0][6]'), 'Red');
});

test('falling chips spin in opposite directions and land upright; reduced motion skips spin', async () => {
  const ui = setup({ reducedMotion: false });
  ui.start();
  ui.press('1'); await new Promise(setImmediate);
  ui.press('2'); await new Promise(setImmediate);
  const drops = ui.animationLog.filter(item => item.className.includes('flying-disc'));
  assert.match(drops[0].frames[1].transform, /rotate\(720deg\)$/);
  assert.match(drops[1].frames[1].transform, /rotate\(-720deg\)$/);
  const reduced = setup();
  reduced.start(); reduced.press('1'); await new Promise(setImmediate);
  const drop = reduced.animationLog.find(item => item.className.includes('flying-disc'));
  assert.match(drop.frames[1].transform, /rotate\(0deg\)$/);
  assert.equal(drop.options.duration, 0);
});

test('menu, navigation buttons and a finished round do not accept gameplay keys', async () => {
  const ui = setup();
  ui.press('ArrowRight');
  assert.equal(ui.read('selectedColumn'), 3);
  ui.start();
  assert.equal(ui.press('Enter', { target: { id: 'restart' } }).prevented, undefined);
  assert.equal(ui.read('state.moves'), 0);
  for (const key of ['4','4','5','5','6','6','7']) { ui.press(key); await new Promise(setImmediate); }
  assert.equal(ui.read('state.outcome'), 'Red');
  ui.press('ArrowLeft'); ui.press('Enter');
  assert.equal(ui.read('selectedColumn'), 6);
  assert.equal(ui.read('state.moves'), 7);
});

test('scene scaling uses available height, then grows again when space increases', () => {
  const ui = setup();
  ui.start();
  const content = ui.document.querySelector('.game-content');
  assert.equal(content.style['--scene-scale'], .57);
  ui.document.querySelector('main').clientHeight = 1000;
  ui.read('fitScenes()');
  assert.equal(content.style['--scene-scale'], .96);
  ui.document.querySelector('main').clientHeight = 1200;
  ui.document.querySelector('main').clientWidth = 1200;
  ui.read('fitScenes()');
  assert.equal(content.style['--scene-scale'], 1);
});

test('best-of-three keeps scores across rounds and starts each round with Red', async () => {
  const ui = setup();
  ui.document.querySelector('#match-length').value = '3';
  ui.start();
  const winRound = async () => {
    for (const key of ['4','4','5','5','6','6','7']) { ui.press(key); await new Promise(setImmediate); }
  };
  await winRound();
  assert.equal(ui.read('match.wins.Red'), 1);
  assert.equal(ui.document.querySelector('#projected-red').textContent, 1);
  assert.match(ui.document.querySelector('#projected-caption').textContent, /RED TAKES ROUND 1/);
  assert.equal(ui.read('match.winner'), null);
  const next = ui.document.querySelector('#next-round');
  assert.equal(next.hidden, false);
  next.handlers.click();
  assert.equal(ui.read('state.moves'), 0);
  assert.equal(ui.read('state.currentPlayer'), 'Red');
  assert.equal(ui.read('match.wins.Red'), 1);
  assert.match(ui.document.querySelector('#projected-caption').textContent, /ROUND 2.*RED'S TURN/);
  await winRound();
  assert.equal(ui.read('match.winner'), 'Red');
  assert.equal(ui.read('match.wins.Red'), 2);
  assert.equal(ui.document.querySelector('#projected-red').textContent, 2);
  assert.equal(ui.document.querySelector('#projected-caption').textContent, 'RED WINS THE MATCH!');
  assert.equal(next.hidden, true);
  next.handlers.click();
  assert.equal(ui.read('state.moves'), 7);
  ui.document.querySelector('#restart').handlers.click();
  assert.equal(ui.read('state.moves'), 0);
  assert.equal(ui.read('state.currentPlayer'), 'Red');
  assert.equal(ui.read('match.wins.Red'), 0);
  assert.equal(ui.read('match.bestOf'), 3);
});

test('round wins get a small burst; the match win gets the big celebration only', async () => {
  const ui = setup({ reducedMotion: false });
  ui.document.querySelector('#match-length').value = '3';
  ui.start();
  const win = async () => {
    for (const key of ['4','4','5','5','6','6','7']) { ui.press(key); await new Promise(setImmediate); }
  };
  await win();
  const notices = () => ui.animationLog.filter(item => item.className.includes('celebration-notice'));
  const confetti = () => ui.animationLog.filter(item => item.className.includes('confetti-piece'));
  assert.match(notices()[0].className, /round-notice/);
  assert.equal(notices()[0].options.duration, 1500);
  assert.equal(confetti().length, 24);
  ui.read('render()');
  assert.equal(notices().length, 1, 'rendering cannot replay a win celebration');
  ui.document.querySelector('#next-round').handlers.click();
  await win();
  assert.equal(notices().length, 2);
  assert.match(notices()[1].className, /match-notice/);
  assert.equal(notices()[1].options.duration, 8500);
  assert.equal(confetti().length, 24 + 480);
  assert.equal(ui.animationLog.filter(item => item.className === 'victory-firework').length, 192);
});

test('reduced motion keeps the winner notice and suppresses confetti; draws do not celebrate', async () => {
  const ui = setup();
  ui.start();
  ui.read("state.outcome = 'draw'; celebrateWin()");
  assert.equal(ui.animationLog.length, 0);
  ui.read('reset()');
  for (const key of ['4','4','5','5','6','6','7']) { ui.press(key); await new Promise(setImmediate); }
  assert.equal(ui.animationLog.filter(item => item.className.includes('confetti-piece')).length, 0);
  assert.equal(ui.animationLog.filter(item => item.className === 'victory-firework').length, 0);
  const notice = ui.animationLog.find(item => item.className.includes('match-notice'));
  assert.ok(notice);
  assert.ok(notice.frames.every(frame => !frame.transform || frame.transform.endsWith('scale(1)')));
});

test('next round, new match and returning to the menu cancel active celebrations', () => {
  const ui = setup({ reducedMotion: false, holdCelebration: true });
  ui.document.querySelector('#match-length').value = '3';
  ui.start();
  for (const action of ['next-round', 'restart', 'back']) {
    ui.read("state.outcome = 'Red'; celebrateWin()");
    const effects = ui.animationLog.slice(-25);
    assert.equal(ui.read('celebration !== null'), true);
    ui.document.querySelector('#' + action).handlers.click();
    assert.equal(ui.read('celebration'), null);
    assert.ok(effects.every(item => item.cancelled));
  }
});

test('bot animates its hand, rejects human moves during its turn, and drops once', async () => {
  const ui = setup({ reducedMotion: false, botColumn: 0 });
  ui.document.querySelector('#start-bot').handlers.click();
  assert.equal(ui.read('state.currentPlayer'), 'Red');
  ui.press('7'); await new Promise(setImmediate);
  assert.equal(ui.read('state.moves'), 1);
  assert.equal(ui.read('botPlan.column'), 0);
  ui.press('1'); ui.press('ArrowLeft'); ui.press('Enter');
  assert.equal(ui.read('state.moves'), 1);
  assert.equal(ui.read('heldArrows.size'), 0);
  ui.advance(1.3);
  assert.ok(ui.read('handPosition') > 0 && ui.read('handPosition') < 6, 'bot visibly travels toward its selected column');
  assert.equal(ui.read('state.moves'), 1);
  ui.advance(7); await new Promise(setImmediate);
  assert.equal(ui.read('state.moves'), 2);
  assert.equal(ui.read('state.board[0][0]'), 'Yellow');
  assert.equal(ui.read('state.currentPlayer'), 'Red');
  assert.equal(ui.read('botPlan'), null);
  ui.advance(10); await new Promise(setImmediate);
  assert.equal(ui.read('state.moves'), 2);
});

test('new match or leaving the game cancels a bot move before it drops', async () => {
  for (const action of ['restart', 'back']) {
    const ui = setup({ reducedMotion: false, botColumn: 0 });
    ui.document.querySelector('#start-bot').handlers.click();
    ui.press('7'); await new Promise(setImmediate);
    assert.ok(ui.read('botPlan'));
    ui.document.querySelector('#' + action).handlers.click();
    const moves = ui.read('state.moves');
    ui.advance(10); await new Promise(setImmediate);
    assert.equal(ui.read('botPlan'), null);
    assert.equal(ui.read('state.moves'), moves);
    if (action === 'restart') assert.equal(ui.read('state.currentPlayer'), 'Red');
  }
});
