const { test } = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');

function setup() {
  const elements = new Map(), revoked = [];
  let serial = 0;
  function element() {
    return { children: [], handlers: {}, attributes: {}, value: '',
      style: { setProperty(name, value) { this[name] = value; } },
      get options() { return this.children; },
      append(child) { this.children.push(child); },
      addEventListener(type, callback) { this.handlers[type] = callback; },
      setAttribute(name, value) { this.attributes[name] = value; },
      showModal() { this.open = true; }, close() { this.open = false; }
    };
  }
  const document = { body: element(), createElement: element, dispatchEvent() {},
    querySelector(selector) { if (!elements.has(selector)) elements.set(selector, element()); return elements.get(selector); } };
  const window = {};
  const context = vm.createContext({ document, window, Event: class {},
    URL: { createObjectURL() { return `blob:local-${++serial}`; }, revokeObjectURL(url) { revoked.push(url); } },
    Image: class { set src(value) { this.onload(); } } });
  vm.runInContext(fs.readFileSync(require.resolve('../customizer.js'), 'utf8'), context, { filename: require.resolve('../customizer.js') });
  return { document, api: window.ChipStudio, element, revoked };
}

test('illustrated presets use their correct atlas cells in chips and hand', () => {
  const ui = setup();
  const select = ui.document.querySelector('#red-design');
  for (const [name, column, row] of [['lamar',1,0],['fortnite',2,0]]) {
    select.value = name; select.handlers.change();
    const chip = ui.element(); ui.api.applySkin(chip, 'Red');
    assert.match(chip.style['--chip-image'], /assets\/chip-presets.png/);
    assert.equal(chip.style['--chip-position'], `${column * 50}% ${row * 100}%`);
    ui.api.paintHand('Red');
    const image = ui.document.querySelector('#held-chip-art');
    assert.equal(image.attributes.x, String(-column * 100));
    assert.equal(image.attributes.y, String(-row * 100));
  }
});

test('Roblox presets use the original supplied images in chips and the hand', () => {
  const ui = setup();
  const select = ui.document.querySelector('#yellow-design');
  for (const [design, image] of [['bacon', 'assets/roblox-bacon.webp'], ['baconwoman', 'assets/roblox-acorn.webp']]) {
    select.value = design; select.handlers.change();
    const chip = ui.element(); ui.api.applySkin(chip, 'Yellow');
    assert.equal(chip.style['--chip-image'], `url("${image}")`);
    assert.equal(chip.style['--chip-size'], 'cover');
    ui.api.paintHand('Yellow');
    const attrs = ui.document.querySelector('#held-chip-art').attributes;
    assert.equal(attrs.href, image);
    assert.equal(attrs.width, '100');
    assert.equal(attrs.x, '0');
    assert.ok(fs.existsSync(require.resolve('../' + image)));
  }
});

test('LeBron uses the supplied photo, centered in chips and the held disc', () => {
  const ui = setup();
  const select = ui.document.querySelector('#red-design');
  select.value = 'lebron'; select.handlers.change();
  const chip = ui.element(); ui.api.applySkin(chip, 'Red');
  assert.equal(chip.style['--chip-image'], 'url("assets/lebron-custom.jpg")');
  assert.equal(chip.style['--chip-size'], 'cover');
  assert.equal(chip.style['--chip-position'], 'center');
  ui.api.paintHand('Red');
  const attrs = ui.document.querySelector('#held-chip-art').attributes;
  assert.equal(attrs.href, 'assets/lebron-custom.jpg');
  assert.equal(attrs.width, '100');
  assert.equal(attrs.height, '100');
  assert.equal(attrs.x, '0');
  assert.equal(attrs.y, '0');
  assert.ok(fs.existsSync(require.resolve('../assets/lebron-custom.jpg')));
});

test('player colors and designs are independent; classic has no portrait', () => {
  const ui = setup();
  ui.document.querySelector('#red-color').handlers.input({ target: { value: '#12ab34' } });
  assert.equal(ui.document.body.style['--red-chip'], '#12ab34');
  assert.equal(ui.document.body.style['--yellow-chip'], '#f1c937');
  const chip = ui.element(); ui.api.applySkin(chip, 'Yellow');
  assert.equal(chip.style['--chip-image'], 'none');
});

test('local uploads are applied, replaced URLs are released, invalid files are rejected', () => {
  const ui = setup();
  const input = ui.document.querySelector('#yellow-upload');
  const upload = file => input.handlers.change({ target: { files: [file] } });
  upload({ type: 'image/jpeg', size: 1024 });
  const chip = ui.element(); ui.api.applySkin(chip, 'Yellow');
  assert.equal(chip.style['--chip-image'], 'url("blob:local-1")');
  assert.equal(chip.style['--chip-size'], 'cover');
  ui.api.paintHand('Yellow');
  assert.equal(ui.document.querySelector('#held-chip-art').attributes.width, '100');
  upload({ type: 'image/png', size: 2048 });
  assert.deepEqual(ui.revoked, ['blob:local-1']);
  upload({ type: 'image/png', size: 6 * 1024 * 1024 });
  assert.match(ui.document.querySelector('#chip-message').textContent, /under 5 MB/);
  ui.api.applySkin(chip, 'Yellow');
  assert.equal(chip.style['--chip-image'], 'url("blob:local-2")');
});
