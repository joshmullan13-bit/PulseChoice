// Prints every host line as JSON ({ host: { key: [take, ...] } }) for make_voice.py.
const path = require('path');
global.window = {};
require(path.join(__dirname, '../../public/daily.js'));
require(path.join(__dirname, '../../public/host-lines.js'));
process.stdout.write(JSON.stringify(window.HOST_VOICES, null, 1));
