/* Local-only chip artwork: uploaded files never leave this browser. */
(function () {
  'use strict';
  const presets = {
    classic: { name: 'Classic disc' }, lebron: { name: 'LeBron James', image: 'assets/lebron-custom.jpg' },
    lamar: { name: 'Lamar Jackson', column: 1, row: 0 }, fortnite: { name: 'Fortnite', column: 2, row: 0 },
    bacon: { name: 'Roblox Bacon Head', image: 'assets/roblox-bacon.webp' }, baconwoman: { name: 'Roblox Bacon Woman / Acorn', image: 'assets/roblox-acorn.webp' }
  };
  const choices = { Red: { design: 'classic', color: '#d63e33', upload: null }, Yellow: { design: 'classic', color: '#f1c937', upload: null } };
  const dialog = document.querySelector('#chip-dialog');
  function applySkin(element, player) {
    const choice = choices[player];
    const preset = presets[choice.design];
    const singleImage = choice.design === 'upload' || Boolean(preset?.image);
    const url = choice.design === 'upload' ? choice.upload : preset?.image || (preset?.column !== undefined ? 'assets/chip-presets.png' : null);
    element.style.setProperty('--chip-image', url ? `url("${url}")` : 'none');
    element.style.setProperty('--chip-size', singleImage ? 'cover' : '300% 200%');
    element.style.setProperty('--chip-position', singleImage ? 'center' : `${(preset?.column || 0) * 50}% ${(preset?.row || 0) * 100}%`);
  }
  function paintHand(player) {
    const choice = choices[player], preset = presets[choice.design];
    const image = document.querySelector('#held-chip-art');
    const singleImage = choice.design === 'upload' || Boolean(preset?.image);
    const url = choice.design === 'upload' ? choice.upload : preset?.image || (preset?.column !== undefined ? 'assets/chip-presets.png' : '');
    image.setAttribute('href', url || '');
    image.setAttribute('width', singleImage ? '100' : '300');
    image.setAttribute('height', singleImage ? '100' : '200');
    image.setAttribute('x', singleImage ? '0' : String(-(preset?.column || 0) * 100));
    image.setAttribute('y', singleImage ? '0' : String(-(preset?.row || 0) * 100));
    image.style.display = url ? '' : 'none';
  }
  function refresh() {
    for (const player of ['Red', 'Yellow']) {
      document.body.style.setProperty(`--${player.toLowerCase()}-chip`, choices[player].color);
      applySkin(document.querySelector(`#${player.toLowerCase()}-preview`), player);
      applySkin(document.querySelector(`.${player.toLowerCase()}-player .sample-disc`), player);
    }
    document.dispatchEvent(new Event('chipchange'));
  }
  for (const player of ['Red', 'Yellow']) {
    const key = player.toLowerCase();
    const select = document.querySelector(`#${key}-design`);
    for (const [value, preset] of Object.entries(presets)) {
      const option = document.createElement('option'); option.value = value; option.textContent = preset.name; select.append(option);
    }
    select.addEventListener('change', () => { choices[player].design = select.value; refresh(); });
    document.querySelector(`#${key}-color`).addEventListener('input', event => { choices[player].color = event.target.value; refresh(); });
    document.querySelector(`#${key}-upload`).addEventListener('change', event => {
      const file = event.target.files[0];
      if (!file) return;
      const message = document.querySelector('#chip-message');
      if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) {
        message.textContent = 'Choose a PNG, JPG, or WebP image under 5 MB.'; event.target.value = ''; return;
      }
      const url = URL.createObjectURL(file);
      const image = new Image();
      image.onload = () => {
        if (choices[player].upload) URL.revokeObjectURL(choices[player].upload);
        choices[player].upload = url; choices[player].design = 'upload';
        if (![...select.options].some(option => option.value === 'upload')) {
          const option = document.createElement('option'); option.value = 'upload'; option.textContent = 'My uploaded image'; select.append(option);
        }
        select.value = 'upload'; message.textContent = 'Image ready! It stays on this device for this session.'; refresh();
      };
      image.onerror = () => { URL.revokeObjectURL(url); message.textContent = 'That image could not be opened. Try another image.'; };
      image.src = url;
    });
  }
  document.querySelector('#customize-chips').addEventListener('click', () => { refresh(); dialog.showModal(); });
  document.querySelector('#save-chips').addEventListener('click', () => dialog.close());
  window.ChipStudio = { applySkin, paintHand };
  refresh();
})();
