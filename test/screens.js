// Opens every screen, saves a picture of each, and plays practice games on a phone and a tablet.
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),assert=require('assert');const {PeerServer}=require('peer');
(async()=>{
PeerServer({port:9400,path:'/',host:'127.0.0.1'});
http.createServer((q,s)=>{s.setHeader('content-type','text/html');s.end(fs.readFileSync('index.html'))}).listen(9401,'127.0.0.1');
const br=await chromium.launch({executablePath:'/usr/bin/google-chrome'}).catch(()=>chromium.launch()),errs=[],U='http://127.0.0.1:9401/';
fs.mkdirSync('test/shots',{recursive:true});
const mk=async(w,h,bot=60)=>{const c=await br.newContext({viewport:{width:w,height:h}});await c.addInitScript(b=>{window.MESSIAH_BOT_MS=b;window.MESSIAH_PEER={host:'127.0.0.1',port:9400,path:'/',config:{iceServers:[]}}},bot);const p=await c.newPage();p.setDefaultTimeout(10000);p.on('dialog',d=>d.accept());p.on('pageerror',e=>errs.push(e.message));return p};
const seen=new Set();
const shot=async(p,n,full=true)=>{if(seen.has(n))return;seen.add(n);const o=await p.evaluate(()=>[document.documentElement.scrollWidth,innerWidth,[...document.querySelectorAll('#app button')].filter(b=>b.offsetHeight&&b.offsetHeight<44).map(b=>b.textContent)]);assert(o[0]<=o[1],n+' is wider than the screen');assert.deepEqual(o[2],[],n+' has small buttons');await p.evaluate(()=>{document.getElementById('bar').style.position='static'});await p.screenshot({path:`test/shots/${n}.png`,fullPage:full});await p.evaluate(()=>{document.getElementById('bar').style.position=''})};
const press=(p,t)=>p.getByRole('button',{name:t,exact:true}).click();
const hide=async p=>{await p.waitForTimeout(400);await p.evaluate(()=>hideFlash());await p.waitForTimeout(400)};
const STEP='Play this step for me';
for(const [label,w,h] of [['phone',390,844],['tablet',1180,820],['small-tablet',820,1180]]){
 const p=await mk(w,h);await p.goto(U);await shot(p,label+'-home');await press(p,'Start a practice game');await shot(p,label+'-lobby');
 for(let g=0;g<2;g++){
  await press(p,'Send roles to phones');if(!g)await shot(p,label+'-god-start');
  for(let i=0;i<120;i++){
   const st=await p.evaluate(()=>({phase:G.phase,open:!!G.open,flash:document.getElementById('flash').className,big:G.flash&&G.flash.big,step:G.phase==='play'&&stepNow(),r:G.round,pawn:!!livePawn(G)}));
   if(st.flash.includes('show')){await p.waitForTimeout(420);if(label==='phone'){await shot(p,'flash-'+(st.big||(st.phase==='over'?'end-'+await p.evaluate(()=>G.winner):await p.evaluate(()=>G.flash.art))).replace(/\W+/g,'-'),false)}await hide(p)}
   if(st.phase==='over')break;
   if(st.open){await p.waitForTimeout(80);continue}
   if(st.step==='out'&&st.r>1)await shot(p,label+'-god-round2');if(st.pawn)await shot(p,label+'-god-pawn');
   if(st.step==='night'&&st.r===1&&!g){await press(p,'Record the night');await press(p,'Fill in at random');await shot(p,label+'-god-night');await press(p,'Cancel')}
   await p.getByRole('button',{name:STEP}).click();
  }
  assert.equal(await p.evaluate(()=>G.phase),'over','game did not finish');if(!g)await shot(p,label+'-end');await press(p,'Play again with the same people');
 }
 console.log(label,'played 2 practice games');await p.context().close();
}
// Every phone screen, played by hand from God's device
const p=await mk(390,844,1e9);await p.goto(U);await press(p,'Start a practice game');
await p.evaluate(()=>{['mafia','mafia','messiah','doctor','detective','worker','villager','villager'].forEach((r,i)=>G.players[i].role=r)});await press(p,'Send roles to phones');
await p.addStyleTag({content:'#bar{position:static!important}'});const phone=async n=>{await p.evaluate(n=>{ui.phone=G.players.find(q=>q.name===n).id;ui.mine=ui.phone;drawHost()},n)};
const snap=async n=>{seen.add(n);await p.locator('.device').screenshot({path:`test/shots/${n}.png`})};
for(const n of ['Asha','Cara','Dev','Eve','Finn','Gus']){await phone(n);await press(p,'Show my role');await snap('role-'+await p.evaluate(()=>byId(G,ui.phone).role))}
await p.evaluate(()=>{const f=n=>G.players.find(q=>q.name===n).id;recordNight({killer:f('Asha'),target:f('Gus')});ask();G.offer=['vision','holy'];hideFlash();Math.random=()=>.1;sync()});await hide(p);
await phone('Hana');await snap('phone-vote');await p.locator('.vote .chip').first().click();await press(p,'Lock in vote');await p.waitForSelector('text=Your vote is in');
await phone('Gus');await snap('phone-ghost');await p.locator('.ghost .big .chip').first().click();await p.fill('#w','Bring me back');await press(p,'Send whisper');await p.waitForSelector('.sent');
await phone('Cara');await p.locator('.stack .chip',{hasText:'Holy night'}).click();await p.locator('.stack .chip',{hasText:'Resurrection'}).click();await p.locator('.omen .big .chip').first().click();await snap('phone-miracle');await press(p,'Perform miracle');
await p.evaluate(()=>{endBallot(G);sync();hideFlash()});await hide(p);await phone('Asha');await p.locator('.device').getByRole('button',{name:'Accuse',exact:true}).click();await p.locator('.device .big .chip').first().click();await snap('phone-order');await press(p,'Send order');
await phone('Gus');await p.waitForSelector('text=Your order');await snap('phone-pawn');
await p.evaluate(()=>{ui.phone=ui.mine=null;ui.seat=G.players[6].id;drawHost();coverScreen()});await p.waitForTimeout(400);await shot(p,'cover',false);await hide(p);
// The rulebook: opens anywhere, every section fits, and it closes by itself when something happens
await press(p,'Rules');await p.waitForTimeout(300);await p.locator('#rules details').evaluateAll(l=>l.forEach(d=>d.open=true));assert(await p.evaluate(()=>document.getElementById('rules').scrollWidth<=innerWidth));
assert.equal(await p.locator('#rules summary').count(),await p.evaluate(()=>BOOK.length+2));await p.addStyleTag({content:'#rules.show{position:absolute;bottom:auto;overflow:visible}#app,#bar{display:none!important}.sheet .top{position:static!important}'});await p.screenshot({path:'test/shots/rules-all.png',fullPage:true});await p.evaluate(()=>document.head.lastElementChild.remove());await p.evaluate(()=>showFlash({kind:'remains'}));assert(!(await p.evaluate(()=>document.getElementById('rules').className)));await hide(p);
// A real room: one real phone plus bots. God can look at the real phone but not tap it.
const god=await mk(1180,820),me=await mk(390,844);await god.goto(U);await press(god,'Open a new room');await god.waitForFunction(()=>G&&!ui.net&&hostPeer.open);await shot(god,'tablet-room');
await me.goto(U+'?code='+await god.evaluate(()=>G.code));await me.fill('#name','Shrey');await press(me,'Join game');await me.waitForSelector('text=You’re in');await shot(me,'phone-joined');
for(let i=0;i<5;i++)await press(god,'Add a bot player');const R=['Messiah','Mafia','Doctor','Villager','Villager','Villager'];for(let i=0;i<6;i++)await god.locator('.assign').nth(i).getByRole('button',{name:R[i],exact:true}).click();
await press(god,'Send roles to phones');await me.waitForSelector('text=Show my role');await press(god,'Show Shrey’s phone');assert(await god.locator('.device').evaluate(e=>e.inert));
await press(god,STEP);await hide(god);await hide(me);await press(god,STEP);
if(await god.evaluate(()=>G.players[0].alive)){await me.waitForSelector('text=Who is mafia?');await god.waitForFunction(()=>Object.keys(G.open.votes).length===alive(G).length-1);assert(await god.evaluate(()=>!!G.open),'vote waits for the real player');await shot(god,'tablet-waiting');}
assert(!(await me.evaluate(()=>JSON.stringify(V))).includes('"log"'),'story leaked');
assert.deepEqual(errs,[]);console.log(seen.size,'screens saved, no errors');process.exit(0)})().catch(e=>{console.error(e);process.exit(1)});
