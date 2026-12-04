// Optional local server. The game can also be opened directly via index.html.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const files = { '/': 'index.html', '/index.html': 'index.html', '/styles.css': 'styles.css', '/game.js': 'game.js', '/match.js': 'match.js', '/app.js': 'app.js', '/brick-wall.svg': 'brick-wall.svg', '/table-surface.svg': 'table-surface.svg', '/assets/classroom-room.png': 'assets/classroom-room.png' };
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png' };
files['/bot.js'] = 'bot.js';
files['/customizer.js'] = 'customizer.js';
files['/assets/chip-presets.png'] = 'assets/chip-presets.png';
files['/assets/lebron-custom.jpg'] = 'assets/lebron-custom.jpg';
types['.jpg'] = 'image/jpeg';
files['/assets/roblox-bacon.webp'] = 'assets/roblox-bacon.webp';
files['/assets/roblox-acorn.webp'] = 'assets/roblox-acorn.webp';
types['.webp'] = 'image/webp';
http.createServer((req, res) => {
  const file = files[req.url.split('?')[0]];
  if (!file) { res.writeHead(404); res.end('Not found'); return; }
  fs.readFile(path.join(__dirname, file), (error, data) => {
    if (error) { res.writeHead(500); res.end('Unable to read file'); return; }
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] + '; charset=utf-8' });
    res.end(data);
  });
}).listen(3000, '127.0.0.1', () => console.log('Connect Four: http://localhost:3000'));
