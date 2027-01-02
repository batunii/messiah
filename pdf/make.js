// Prints the rulebook as a PDF, using the same text and windows as the game. Run: npm run pdf
const fs=require('fs'),path=require('path'),{chromium}=require('playwright');
const root=path.join(__dirname,'..'),r=f=>fs.readFileSync(path.join(root,f),'utf8');
const font=(fam,f,w)=>`@font-face{font-family:'${fam}';font-weight:${w};src:url(data:font/woff2;base64,${fs.readFileSync(path.join(root,`node_modules/@fontsource/${f}-latin-${w}-normal.woff2`)).toString('base64')})}`;
const G='grenze-gotisch/files/grenze-gotisch',A='alegreya-sans/files/alegreya-sans';
const css=`${font('GG',G,500)}${font('GG',G,600)}${font('AS',A,400)}${font('AS',A,700)}
@page{size:A4;margin:0}*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{margin:0;font:11.5pt/1.42 AS;color:#eef1fc}
.page{width:210mm;height:297mm;background:#141c46;padding:15mm 16mm 13mm;position:relative;overflow:hidden;break-after:page;display:flex;flex-direction:column;gap:4.6mm}
.page:last-child{break-after:auto}.page::before{content:'';position:absolute;inset:6mm;border:1.6mm solid #080c22;pointer-events:none}
h1,h2,h3{font-family:GG;font-weight:600;line-height:1.02;margin:0}h1{font-size:40pt}h2{font-size:23pt;margin-bottom:2mm}h3{font-size:17pt}
p{margin:0 0 2mm}b{font-weight:700;color:#f4b63f}ul,ol{margin:0 0 2mm;padding-left:5.5mm}li{margin-bottom:1.3mm}li::marker{color:#f4b63f;font-weight:700}
.glass{line-height:0}.glass svg{width:100%;height:auto}
.head{display:flex;align-items:center;gap:7mm}.head .glass{width:27mm;flex:none}.head p{font-size:13.5pt;margin:2mm 0 0;max-width:130mm}
.two{display:grid;grid-template-columns:1fr 1fr;gap:6mm 8mm;align-items:start}
.pane{background:#1e2959;border:1.3mm solid #080c22;padding:4.2mm 5.5mm}.pane>:last-child{margin-bottom:0}
.sec{display:grid;grid-template-columns:24mm 1fr;gap:6mm;align-items:start}.sec>div:last-child>:last-child{margin-bottom:0}
.cover{padding:0;align-items:center;justify-content:center;text-align:center;gap:0;background:#0f1638}.cover .big{width:96mm}.cover h1{font-size:92pt;margin:6mm 0 3mm}.cover p{font-size:17pt;margin:0;max-width:150mm}
.cover .tag{font:500 19pt/1.2 GG;color:#f4b63f;max-width:130mm}.cover .wager{max-width:136mm;margin-top:7mm}.cover .wager p{font-size:12.5pt;margin-bottom:2.5mm}.cover .row{display:flex;gap:5mm;margin-top:7mm}.cover .row .glass{width:20mm}
.row2{display:grid;grid-template-columns:18mm 1fr;gap:5.5mm;align-items:center;padding:2.8mm 5.5mm}.tight{gap:3.6mm}.tight .head .glass{width:23mm}.tight .pane:not(.row2){padding:3mm 5.5mm}.tight h2{margin-bottom:1mm}.row2 h3{font-size:19pt;margin-bottom:1mm}.row2 p{margin:0 0 1mm}.row2 p:last-child{margin:0}.roles{display:grid;grid-template-columns:1fr 1fr;gap:5mm}.role{display:grid;grid-template-columns:25mm 1fr;gap:5mm;align-items:start}.role p{margin-bottom:1.5mm}.role h3{font-size:20pt;margin-bottom:1.5mm}
.why{margin-top:2.5mm}table{width:100%;border-collapse:collapse}th{font:600 14pt GG;text-align:center;padding:1mm}td{text-align:center;padding:1.5mm 1mm;border-top:.6mm solid #080c22;font-variant-numeric:lining-nums tabular-nums}td:first-child,th:first-child{text-align:left;font-weight:700;color:#f4b63f}td.z{color:#7f8cc4}
.tasks{columns:2;column-gap:8mm}.tasks li{break-inside:avoid;margin-bottom:.5mm}.say{border-left:1.4mm solid #f4b63f;padding-left:4mm;font:500 14.5pt/1.2 GG;margin:0 0 3mm}
.devil{background:#2a0a16}.devil .pane{background:#45101f}
body{font-variant-numeric:lining-nums}`;
const draw=()=>{
  const h=(t,c,...k)=>{const e=document.createElement(t);if(c)e.className=c;k.flat(9).forEach(x=>x!=null&&e.append(x));return e};
  const body=b=>b.map(x=>typeof x==='string'?h('p','',x):h(x.items?'ul':'ol','',(x.items||x.steps).map(([t,d])=>h('li','',h('b','',t),' ',d))));
  const S=id=>BOOK.find(s=>s.id===id),pane=(s,...x)=>h('section','pane',h('h2','',s.title),body(s.body),x);
  const sec=s=>h('section','pane sec',glass(s.art),h('div','',h('h2','',s.title),body(s.body)));
  const head=(art,t,p)=>h('div','head',glass(art),h('div','',h('h1','',t),h('p','',p))),page=(c,...k)=>document.body.append(h('div','page '+c,...k));
  page('cover',glass('messiah','big'),h('h1','','Messiah'),h('p','tag','The Devil bet God that humans would destroy each other. Prove him wrong.'),h('div','wager',WAGER.map(t=>h('p','',t))),h('div','row',['mafia','detective','doctor','worker','villager','devil'].map(k=>glass(k))));
  const ks=['mafia','messiah','detective','doctor','worker','villager'],T=h('table','',h('tr','',h('th','','Players'),ks.map(k=>h('th','',ROLES[k].name))),Object.entries(LINEUPS).map(([n,l])=>h('tr','',h('td','',n),ks.map(k=>h('td',l[k]?'':'z',String(l[k]||0))))));
  page('tight',head('dawn','The heart of it','Mafia for 7 to 13 people in one room, and one more to play the Devil.'),pane(S('goal')),pane(S('laws')),h('section','pane',h('h2','','Who to deal in'),T,h('p','why',WORKER_WHY)),h('p','','Play at batunii.github.io/messiah. Whoever plays the Devil opens the room on a tablet, and everyone else joins on their own phone.'));
  page('tight',head('mafia','The roles','Mafia win with the Devil. Everyone else wins with the town.'),ks.map(k=>h('section','pane row2',glass(k),h('div','',h('h3','',ROLES[k].name),h('p','',ROLES[k].desc),h('p','',ROLE_MORE[k][1])))));
  page('',head('vote','A round','Night, morning, accusation, and somebody goes.'),pane(S('round')),sec(S('scores')),sec(S('detective')));
  page('tight',head('messiah','Miracles','Each one could save the town or ruin it.'),h('p','',S('miracles').body[0]),Object.keys(MIRACLES).map((k,i)=>h('section','pane row2',glass(k),h('div','',h('h3','',MIRACLES[k].name),h('p','',(t=>t[0].toUpperCase()+t.slice(1))(S('miracles').body[1].items[i][1]))))),sec(S('son')));
  page('tight',head('devil','The Devil','He can\u2019t speak and he can\u2019t touch you. He can only tempt you.'),pane(S('deal')),h('section','pane',h('h2','','The task can be anything. For example:'),h('ul','tasks',[TASKS[0],TASKS[10],RITUALS[0],RITUALS[1]].map(t=>t[1].replace('#','someone')).map(t=>h('li','',t)))),h('section','pane',h('h2','','Ways back from the dead'),h('ul','',[['Resurrection:','the Messiah chose you. You\u2019re free or a pawn, or still mafia.'],['The Devil\u2019s deal:','you did his task, or you\u2019re mafia. You\u2019re back after the next suspicion vote.'],['A stolen Resurrection:','the Devil chose you. You\u2019re always a pawn.']].map(([a,b])=>h('li','',h('b','',a),' ',b))),h('p','','Every screen calls all three a Resurrection. Only the Messiah knows if it was theirs.')));
  page('tight',head('ghost','Death, and after','Dying doesn\u2019t end your game. It just makes you quieter.'),sec(S('dead')),sec(S('pawn')),sec(S('stolen')));
  page('devil',head('devil','For the Devil only','Players, stop reading here. The rest is for whoever holds the tablet.'),pane(DEVIL_BOOK));
  page('devil',head('holy','Words you may say','Read them as they are, and take no sides.'),h('section','pane',h('h2','','What to say at night'),NIGHT.map(n=>h('p','say',n[1]))),h('section','pane',h('h2','','Before you offer the deal'),h('p','','Only if the table needs it explained.'),h('p','say',DEAL_SAY)));
  return [...document.querySelectorAll('.page')].map((p,i)=>{const b=p.getBoundingClientRect(),m=Math.max(...[...p.children].map(c=>c.getBoundingClientRect().bottom));return [i+1,Math.round((b.bottom-m)/3.78)+'mm spare']});
};
(async()=>{
  const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'}).catch(()=>chromium.launch()),p=await b.newPage();
  await p.setContent(`<!DOCTYPE html><html lang="en"><head><title>Messiah: the rulebook</title><style>${css}</style></head><body><script>${r('src/engine.js')}</script><script>${r('src/rules.js')}</script><script>${r('src/glass.js')}</script></body></html>`);
  console.log(JSON.stringify(await p.evaluate(draw)));await p.evaluate(()=>document.fonts.ready);
  await p.pdf({path:path.join(root,'rulebook.pdf'),printBackground:true,preferCSSPageSize:true});await b.close();
})();
