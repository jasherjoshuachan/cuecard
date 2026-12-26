// Applies the config of the optional add-on (src/pro.ts) when it is there, so the free app never carries its settings.
const fs = require('node:fs');
const path = require('node:path');

const file = path.join(__dirname, '..', 'modules', 'cuecard-pro', 'app.plugin.js');

module.exports = (config) => (fs.existsSync(file) ? require(file)(config) : config);
