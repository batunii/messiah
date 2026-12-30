const fs=require('fs'),r=f=>fs.readFileSync(f,'utf8').replace(/<\/script/gi,'<\\/script').replace(/^\/\/# sourceMappingURL.*$/gm,'');

fs.writeFileSync('index.html',`<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Messiah: Mafia helper</title><link rel="icon" href="data:,">
<link href="https://fonts.googleapis.com/css2?family=Special+Elite&family=IBM+Plex+Sans:wght@400;600&display=swap" rel="stylesheet">
<style>
${fs.readFileSync('src/style.css','utf8')}</style></head><body>
<header>MESSIAH</header><main id="app"></main><div id="flash" role="alert"></div>
<!-- PeerJS 1.5.5 (MIT) --><script>${r('node_modules/peerjs/dist/peerjs.min.js')}</script>
<!-- qrcode-generator (MIT) --><script>${r('node_modules/qrcode-generator/dist/qrcode.js')}</script>
<script>
${r('src/engine.js')}</script>
<script>
${r('src/app.js')}</script></body></html>`);
