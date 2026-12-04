'use strict';
const { ROWS, COLUMNS, createGame, dropDisc } = window.ConnectFour;
const { createMatch, recordRound } = window.ConnectFourMatch;
const { chooseBotColumn } = window.ConnectFourBot;
let gameMode = 'humans', botLevel = 2, botFrame = null, botPlan = null;
let match = createMatch();
let state = createGame(), selectedColumn = 3, busy = false, animation = null, generation = 0;
let handPosition = 3, aimFrame = null, lastAimTime = null;
const heldArrows = new Set();
const menu = document.querySelector('#menu'), game = document.querySelector('#game');
const board = document.querySelector('#board'), columns = document.querySelector('#columns');
const status = document.querySelector('#status'), hand = document.querySelector('#holding-hand');
let celebration = null;

function isBotTurn() { return gameMode === 'bot' && state.currentPlayer === 'Yellow' && !state.outcome; }

function stopBot() {
  if (botFrame !== null) cancelAnimationFrame(botFrame);
  botFrame = null; botPlan = null;
}

function scheduleBot() {
  if (!isBotTurn() || game.hidden || busy || botPlan) return;
  const column = chooseBotColumn(state, botLevel);
  if (column === null) return;
  botPlan = { column, token: generation, started: null, lastTime: null, arrived: null,
    delay: 450 + Math.random() * 450, speed: 1.3 + Math.random() * .6, pause: 150 + Math.random() * 250 };
  status.textContent = 'Yellow bot is thinking…';
  botFrame = requestAnimationFrame(moveBotHand);
}

function moveBotHand(timestamp) {
  botFrame = null;
  const plan = botPlan;
  if (!plan || plan.token !== generation || !isBotTurn() || game.hidden || busy) { stopBot(); return; }
  if (plan.started === null) plan.started = timestamp;
  const elapsed = plan.lastTime === null ? 0 : Math.min((timestamp - plan.lastTime) / 1000, .05);
  plan.lastTime = timestamp;
  if (timestamp - plan.started >= plan.delay) {
    status.textContent = 'Yellow bot is lining up its chip…';
    const distance = plan.column - handPosition;
    const step = plan.speed * elapsed;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || Math.abs(distance) <= step) {
      aimHand(plan.column);
      if (plan.arrived === null) plan.arrived = timestamp;
      if (timestamp - plan.arrived >= plan.pause) {
        botPlan = null;
        play(plan.column, true);
        return;
      }
    } else aimHand(handPosition + Math.sign(distance) * step);
  }
  botFrame = requestAnimationFrame(moveBotHand);
}

function clearCelebration() {
  if (!celebration) return;
  const previous = celebration;
  celebration = null;
  previous.animations.forEach(effect => effect.cancel());
  previous.layer.remove();
}

function celebrateWin() {
  if (!['Red', 'Yellow'].includes(state.outcome)) return;
  clearCelebration();
  const isMatch = Boolean(match.winner);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const winner = state.outcome;
  const duration = isMatch ? 8500 : 1500;
  const layer = document.createElement('div');
  layer.className = `celebration-layer ${isMatch ? 'celebration-match' : 'celebration-round'} ${winner.toLowerCase()}`;
  layer.setAttribute('aria-hidden', 'true'); // The existing live status announces the result.
  document.body.append(layer);
  const effect = { layer, animations: [] };
  celebration = effect;
  const room = game.getBoundingClientRect();
  const bounds = board.getBoundingClientRect();
  const center = isMatch ? room.left + room.width / 2 : bounds.left + bounds.width / 2;
  const top = isMatch ? room.top + room.height * .45 : bounds.top + bounds.height * .15;
  const notice = document.createElement('div');
  notice.className = `celebration-notice ${isMatch ? 'match-notice' : 'round-notice'}`;
  notice.style.left = `${center}px`;
  notice.style.top = `${top}px`;
  if (isMatch) {
    const trophy = document.createElement('span');
    trophy.className = 'champion-trophy';
    trophy.textContent = '🏆';
    notice.append(trophy);
  }
  const title = document.createElement('strong');
  title.textContent = isMatch ? `${winner.toUpperCase()} WINS THE MATCH!` : `${winner} takes the round!`;
  notice.append(title);
  if (isMatch) {
    const subtitle = document.createElement('span');
    subtitle.textContent = `${match.wins.Red} – ${match.wins.Yellow} · CLASSROOM CHAMPION`;
    notice.append(subtitle);
  }
  layer.append(notice);
  effect.animations.push(notice.animate([
    { opacity: 0, transform: `translate(-50%, -50%) scale(${reduced ? 1 : .85})` },
    { opacity: 1, transform: 'translate(-50%, -50%) scale(1)', offset: .14 },
    { opacity: 1, transform: 'translate(-50%, -50%) scale(1)', offset: .78 },
    { opacity: 0, transform: 'translate(-50%, -50%) scale(1)' }
  ], { duration, easing: 'ease-out', fill: 'both' }));

  // A round gets a brief, board-sized pop. Only a match gets room-wide confetti.
  const count = reduced ? 0 : isMatch ? 480 : 24;
  const colors = winner === 'Red' ? ['#ed5549', '#ff9683', '#f3c766', '#fff0d3'] : ['#f4cf3f', '#ffe890', '#e5ac3c', '#fff7db'];
  for (let index = 0; index < count; index++) {
    const particle = document.createElement('i');
    particle.className = `confetti-piece ${index % 5 === 0 ? 'confetti-spark' : ''}`;
    particle.style.backgroundColor = colors[index % colors.length];
    const shower = isMatch && index % 3 === 0;
    const x = isMatch ? room.left + room.width * (shower ? Math.random() : index % 2 ? .04 : .96) : center;
    const y = isMatch ? room.top + room.height * (shower ? -.08 : .9) : bounds.top + bounds.height * .25;
    const dx = isMatch ? (shower ? (Math.random() - .5) * room.width * .45 : (index % 2 ? 1 : -1) * room.width * (.3 + Math.random() * .65)) : (Math.random() - .5) * bounds.width * .6;
    const rise = isMatch ? room.height * (shower ? -.25 : .5 + Math.random() * .5) : bounds.height * (.12 + Math.random() * .18);
    const fall = isMatch ? room.height * (shower ? 1.3 : .4) : bounds.height * .25;
    if (isMatch) {
      particle.style.width = `${6 + Math.random() * 9}px`;
      particle.style.height = `${10 + Math.random() * 16}px`;
    }
    particle.style.left = `${x}px`;
    particle.style.top = `${y}px`;
    layer.append(particle);
    const spin = (Math.random() - .5) * 1080;
    effect.animations.push(particle.animate([
      { transform: 'translate(0, 0) rotate(0deg)', opacity: 0 },
      { transform: `translate(${dx * .45}px, ${-rise}px) rotate(${spin * .45}deg)`, opacity: 1, offset: .35 },
      { transform: `translate(${dx}px, ${fall}px) rotate(${spin}deg)`, opacity: 0 }
    ], { duration: isMatch ? 3000 + Math.random() * 1200 : 900 + Math.random() * 350,
      delay: isMatch ? Math.floor(index / 80) * 700 : Math.random() * 120,
      easing: 'cubic-bezier(.15,.5,.5,1)', fill: 'both' }));
  }
  if (isMatch && !reduced) {
    // Staggered fireworks spread across the whole room, behind the champion card.
    for (let burst = 0; burst < 8; burst++) {
      const x = room.left + room.width * (.12 + (burst % 4) * .25);
      const y = room.top + room.height * (burst < 4 ? .23 : .65);
      for (let ray = 0; ray < 24; ray++) {
        const spark = document.createElement('i');
        spark.className = 'victory-firework';
        spark.style.left = `${x}px`;
        spark.style.top = `${y}px`;
        spark.style.backgroundColor = colors[ray % colors.length];
        const angle = ray / 24 * Math.PI * 2;
        const reach = Math.min(room.width, room.height) * (.2 + Math.random() * .12);
        const dx = Math.cos(angle) * reach, dy = Math.sin(angle) * reach;
        layer.append(spark);
        effect.animations.push(spark.animate([
          { opacity: 0, transform: 'translate(0,0) scale(.3)' },
          { opacity: 1, transform: `translate(${dx * .65}px,${dy * .65}px) scale(1.3)`, offset: .28 },
          { opacity: 0, transform: `translate(${dx}px,${dy + 60}px) scale(.2)` }
        ], { duration: 1600, delay: burst * 650, easing: 'ease-out', fill: 'both' }));
      }
    }
  }
  Promise.allSettled(effect.animations.map(item => item.finished)).then(() => {
    if (celebration === effect) clearCelebration();
  });
}

function updateBoardFace() {
  if (game.hidden) return;
  const shell = document.querySelector('.board-shell');
  const width = shell.clientWidth, height = shell.clientHeight;
  if (!width || !height) return;
  // The SVG paints only the plastic. All 42 circular cutouts are transparent;
  // discs and recessed rims remain separate HTML elements above this layer.
  const holes = [...board.children].map(cell => {
    const radius = Math.max(0, cell.offsetWidth / 2 - 1);
    return `<circle cx="${cell.offsetLeft + cell.offsetWidth / 2}" cy="${cell.offsetTop + cell.offsetHeight / 2}" r="${radius}" fill="black"/>`;
  }).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><defs><linearGradient id="plastic" x2="1" y2=".4"><stop stop-color="#5d98b9"/><stop offset=".45" stop-color="#39779e"/><stop offset="1" stop-color="#23587c"/></linearGradient><mask id="holes" maskUnits="userSpaceOnUse" x="0" y="0" width="${width}" height="${height}" style="mask-type:luminance"><rect width="${width}" height="${height}" fill="white"/>${holes}</mask></defs><rect width="${width}" height="${height}" fill="url(#plastic)" mask="url(#holes)"/></svg>`;
  shell.style.setProperty('--board-face', `url("data:image/svg+xml,${encodeURIComponent(svg)}")`);
}

for (let column = 0; column < COLUMNS; column++) {
  const label = document.createElement('span');
  label.className = 'column-number';
  label.textContent = column + 1;
  columns.append(label);
}

function selectColumn(column) {
  aimHand(column);
}

function aimHand(position) {
  handPosition = Math.max(0, Math.min(COLUMNS - 1, position));
  selectedColumn = Math.round(handPosition);
  [...columns.children].forEach((label, index) => label.classList.toggle('selected', index === selectedColumn));
  positionHand();
}

function stopHandMovement() {
  heldArrows.clear();
  if (aimFrame !== null) cancelAnimationFrame(aimFrame);
  aimFrame = null;
  lastAimTime = null;
}

function moveHand(timestamp) {
  aimFrame = null;
  if (game.hidden || busy || state.outcome || isBotTurn() || !heldArrows.size) { stopHandMovement(); return; }
  const elapsed = lastAimTime === null ? 1 / 60 : Math.min((timestamp - lastAimTime) / 1000, .05);
  lastAimTime = timestamp;
  const direction = Number(heldArrows.has('ArrowRight')) - Number(heldArrows.has('ArrowLeft'));
  aimHand(handPosition + direction * elapsed * 1.8); // Columns per second, independent of keyboard repeat.
  aimFrame = requestAnimationFrame(moveHand);
}

function positionHand() {
  // Keep the old player's hand visible until the falling disc lands.
  if (busy) return;
  hand.hidden = game.hidden || Boolean(state.outcome);
  if (hand.hidden) return;
  const leftCell = board.children[Math.floor(handPosition)].getBoundingClientRect();
  const rightCell = board.children[Math.ceil(handPosition)].getBoundingClientRect();
  const fraction = handPosition % 1;
  const cell = { left: leftCell.left + (rightCell.left - leftCell.left) * fraction,
    width: leftCell.width + (rightCell.width - leftCell.width) * fraction };
  const edge = columns.getBoundingClientRect();
  const width = Math.min(155, cell.width * 2.45);
  hand.style.width = `${width}px`;
  hand.style.left = `${cell.left + cell.width / 2 - width * .365}px`;
  hand.style.top = `${edge.top - width * .92}px`;
  hand.classList.toggle('red', state.currentPlayer === 'Red');
  hand.classList.toggle('yellow', state.currentPlayer === 'Yellow');
  window.ChipStudio?.paintHand(state.currentPlayer);
}

function render() {
  board.replaceChildren();
  const descriptions = [];
  for (let row = ROWS - 1; row >= 0; row--) {
    const description = [];
    for (let column = 0; column < COLUMNS; column++) {
      const player = state.board[row][column];
      const cell = document.createElement('div');
      cell.className = `cell ${player ? player.toLowerCase() : 'empty'}`;
      if (player) window.ChipStudio?.applySkin(cell, player);
      if (state.winningLine.some(pos => pos.row === row && pos.column === column)) cell.classList.add('winning');
      board.append(cell);
      description.push(player || 'empty');
    }
    descriptions.push(`Row ${row + 1}: ${description.join(', ')}`);
  }
  board.setAttribute('aria-label', descriptions.join('. '));
  columns.dataset.player = state.currentPlayer.toLowerCase();
  [...columns.children].forEach((button, column) => {
    const full = state.board[ROWS - 1][column] !== null;
    button.setAttribute('aria-label', `Column ${column + 1}${full ? ' is full' : ': drop ' + state.currentPlayer + ' disc'}`);
    button.classList.toggle('full', full);
    button.disabled = Boolean(state.outcome) || busy;
  });
  for (const player of ['Red', 'Yellow']) {
    const active = !state.outcome && state.currentPlayer === player;
    document.querySelector(`#${player.toLowerCase()}-status`).textContent = state.outcome
      ? (state.outcome === player ? 'WINNER!' : state.outcome === 'draw' ? 'DRAW' : 'ROUND OVER')
      : active ? (player === 'Yellow' && gameMode === 'bot' ? 'BOT’S TURN' : 'YOUR TURN') : 'UP NEXT';
    document.querySelector(`.${player.toLowerCase()}-player`).classList.toggle('active', active || state.outcome === player);
  }
  document.querySelector('#yellow-name').textContent = gameMode === 'bot' ? 'Yellow Bot' : 'Yellow';
  document.querySelector('#yellow-description').textContent = gameMode === 'bot' ? (botLevel === 2 ? 'Win. Block. Improvise.' : 'Feeling lucky.') : 'Worth the wait.';
  const round = match.wins.Red + match.wins.Yellow + (state.outcome && state.outcome !== 'draw' ? 0 : 1);
  document.querySelector('#match-status').textContent = `Best of ${match.bestOf} · First to ${match.target} ${match.target === 1 ? 'win' : 'wins'} · Red ${match.wins.Red} : ${match.wins.Yellow} Yellow · ${match.winner ? 'Match complete' : 'Round ' + round}`;
  document.querySelector('#projected-red').textContent = match.wins.Red;
  document.querySelector('#projected-yellow').textContent = match.wins.Yellow;
  document.querySelector('#projected-caption').textContent = match.winner ? `${match.winner.toUpperCase()} WINS THE MATCH!`
    : state.outcome === 'draw' ? `DRAW — REPLAY ROUND ${round}`
    : state.outcome ? `${state.outcome.toUpperCase()} TAKES ROUND ${round}`
    : `ROUND ${round} · BEST OF ${match.bestOf} · ${state.currentPlayer.toUpperCase()}'S TURN`;
  game.dataset.turn = state.currentPlayer.toLowerCase();
  game.classList.toggle('match-complete', Boolean(match.winner));
  document.querySelector('#next-round').hidden = !state.outcome || Boolean(match.winner);
  status.textContent = match.winner ? `${match.winner} wins the match! Choose New match to play again.`
    : state.outcome === 'draw' ? 'A draw! No score awarded. Choose Next round to replay.'
    : state.outcome ? `${state.outcome} wins this round! Choose Next round to continue.`
    : isBotTurn() ? 'Yellow bot is thinking…' : `${state.currentPlayer}'s turn. Hold Left/Right to aim. Space or Enter to drop.`;
  selectColumn(selectedColumn);
  updateBoardFace();
}

async function play(column, botMove = false) {
  if (busy || state.outcome || game.hidden || (isBotTurn() && !botMove)) return;
  stopHandMovement();
  selectColumn(column);
  const result = dropDisc(state, column);
  if (!result.ok) {
    status.textContent = `Column ${column + 1} is full. ${state.currentPlayer}, choose another.`;
    return;
  }
  // Lock input during the drop, so a second click cannot consume the next turn.
  busy = true;
  const token = generation;
  status.textContent = `${result.player} is dropping a disc…`;
  [...columns.children].forEach(button => { button.disabled = true; });
  const target = board.children[(ROWS - 1 - result.row) * COLUMNS + column].getBoundingClientRect();
  const source = hand.querySelector('.held-chip').getBoundingClientRect();
  const flying = document.createElement('div');
  flying.className = `flying-disc ${result.player.toLowerCase()}`;
  flying.style.cssText = `left:${source.left}px;top:${source.top}px;width:${target.width}px;height:${target.height}px;`;
  window.ChipStudio?.applySkin(flying, result.player);
  document.body.append(flying);
  hand.classList.add('released');
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const spin = reduceMotion ? 0 : result.player === 'Red' ? 720 : -720;
  animation = flying.animate([
    { transform: 'translate(0,0) rotate(0deg)' },
    { transform: `translate(${target.left - source.left}px,${target.top - source.top}px) rotate(${spin}deg)` }
  ], { duration: reduceMotion ? 0 : 350 + (ROWS - 1 - result.row) * 45, easing: 'cubic-bezier(.45,.05,.8,.7)', fill: 'forwards' });
  try { await animation.finished; } catch { /* Reset or back cancels this visual move. */ }
  flying.remove();
  if (token !== generation) return;
  animation = null; busy = false;
  hand.classList.remove('released');
  if (state.outcome) recordRound(match, state.outcome);
  render();
  fitScenes();
  celebrateWin();
  scheduleBot();
}

function cancelDrop() {
  stopBot();
  stopHandMovement();
  clearCelebration();
  generation++;
  if (animation) animation.cancel();
  animation = null; busy = false;
  hand.classList.remove('released');
  document.querySelectorAll('.flying-disc').forEach(disc => disc.remove());
}
function reset() { cancelDrop(); state = createGame(); selectedColumn = 3; render(); fitScenes(); }
function newMatch() {
  botLevel = Number(document.querySelector('#bot-level').value) === 1 ? 1 : 2;
  match = createMatch(Number(document.querySelector('#match-length').value));
  reset();
}

document.querySelector('#start').addEventListener('click', () => {
  gameMode = 'humans';
  menu.hidden = true; game.hidden = false; newMatch(); board.focus({ preventScroll: true });
});
document.querySelector('#start-bot').addEventListener('click', () => {
  gameMode = 'bot';
  menu.hidden = true; game.hidden = false; newMatch(); board.focus({ preventScroll: true });
});
document.querySelector('#back').addEventListener('click', () => {
  cancelDrop(); game.hidden = true; menu.hidden = false; hand.hidden = true;
  fitScenes();
  document.querySelector('#start').focus();
});
document.querySelector('#restart').addEventListener('click', newMatch);
document.querySelector('#next-round').addEventListener('click', () => {
  if (!state.outcome || match.winner) return;
  reset();
  board.focus({ preventScroll: true });
});
document.querySelector('#match-length').addEventListener('change', fitScenes);
document.addEventListener('keydown', event => {
  if (document.querySelector('#chip-dialog').open) return;
  if (game.hidden || event.ctrlKey || event.metaKey || event.altKey) return;
  // Preserve ordinary keyboard activation of navigation buttons.
  if (['back', 'restart', 'next-round'].includes(event.target.id)) return;
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    if (busy || state.outcome || isBotTurn()) return;
    heldArrows.add(event.key);
    if (aimFrame === null) aimFrame = requestAnimationFrame(moveHand);
  } else if (event.key === ' ' || event.key === 'Enter' || /^[1-7]$/.test(event.key)) {
    event.preventDefault();
    if (!event.repeat) play(/^[1-7]$/.test(event.key) ? Number(event.key) - 1 : selectedColumn);
  }
});
document.addEventListener('keyup', event => {
  if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
  heldArrows.delete(event.key);
  if (!heldArrows.size) stopHandMovement();
});
window.addEventListener('blur', stopHandMovement);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) stopHandMovement();
});

function fitScenes() {
  const main = document.querySelector('main');
  const content = document.querySelector('.game-content');
  if (!game.hidden) {
    const scale = Math.min(1, (main.clientWidth - 30) / content.offsetWidth, (main.clientHeight * .78 - 12) / content.offsetHeight);
    content.style.setProperty('--scene-scale', Math.max(.05, scale));
  }
  const notebook = document.querySelector('.notebook');
  if (!menu.hidden) {
    const scale = Math.min(1, (main.clientHeight - 40) / (notebook.offsetHeight + notebook.offsetWidth * .08), (main.clientWidth - 35) / (notebook.offsetWidth + notebook.offsetHeight * .08));
    notebook.style.setProperty('--menu-scale', Math.max(.05, scale));
  }
  positionHand();
  updateBoardFace();
}
window.addEventListener('resize', fitScenes);
window.addEventListener('scroll', positionHand, { passive: true });
new ResizeObserver(fitScenes).observe(document.querySelector('main'));
if (document.fonts) document.fonts.ready.then(fitScenes);
document.addEventListener('chipchange', () => { render(); fitScenes(); });
render();
fitScenes();
