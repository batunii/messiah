// Joins everything into one file, index.html. Run after editing src/.
const fs = require('fs'), r = f => fs.readFileSync(f, 'utf8').replace(/<\/script/gi, '<\\/script').replace(/^\/\/# sourceMappingURL.*$/gm, '');
const font = (family, file, w) => `@font-face{font-family:'${family}';font-weight:${w};font-display:swap;src:url(data:font/woff2;base64,${fs.readFileSync(`node_modules/@fontsource/${file}-latin-${w}-normal.woff2`).toString('base64')}) format('woff2')}`;
const G = 'grenze-gotisch/files/grenze-gotisch', A = 'alegreya-sans/files/alegreya-sans';
fs.writeFileSync('index.html', `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#141c46">
<title>Messiah: Mafia helper</title><link rel="icon" href="data:,">
<!-- Fonts: Grenze Gotisch and Alegreya Sans (SIL Open Font License) -->
<style>
${[font('Grenze Gotisch', G, 500), font('Grenze Gotisch', G, 600), font('Alegreya Sans', A, 400), font('Alegreya Sans', A, 700)].join('\n')}
${fs.readFileSync('src/style.css', 'utf8')}</style></head><body>
<header id="bar"><button type="button" id="rulesbtn">Rules</button></header><main id="app"></main><div id="rules" role="dialog" aria-label="Rules"></div><div id="flash" role="alert"></div>
<!-- PeerJS 1.5.5 (MIT) --><script>${r('node_modules/peerjs/dist/peerjs.min.js')}</script>
<!-- qrcode-generator (MIT) --><script>${r('node_modules/qrcode-generator/dist/qrcode.js')}</script>
${['engine', 'rules', 'glass', 'bots', 'app'].map(f => `<script>\n${r(`src/${f}.js`)}</script>`).join('\n')}</body></html>`);
