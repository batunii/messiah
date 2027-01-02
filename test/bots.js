// Bots play random full games through the real pages: one God and eight phones.
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),assert=require('assert');const {PeerServer}=require('peer');
const pick=a=>a[Math.floor(Math.random()*a.length)],GAMES=+process.argv[2]||4;
(async()=>{
PeerServer({port:9200,path:'/',host:'127.0.0.1'});
http.createServer((q,s)=>{s.setHeader('content-type','text/html');s.end(fs.readFileSync('index.html'))}).listen(9201,'127.0.0.1');
const br=await chromium.launch({executablePath:'/usr/bin/google-chrome'}).catch(()=>chromium.launch()),errs=[];
const mk=async(n,vp)=>{const c=await br.newContext({viewport:vp});await c.addInitScript(()=>{window.MESSIAH_PEER={host:'127.0.0.1',port:9200,path:'/',config:{iceServers:[]}}});await c.route(/fonts\./,r=>r.abort());const p=await c.newPage();p.setDefaultTimeout(15000);p.on('dialog',d=>d.accept());p.on('pageerror',e=>errs.push(n+': '+e.message));return p};
const U='http://127.0.0.1:9201/',god=await mk('god',{width:1024,height:768}),names=['Asha','Ben','Cara','Dev','Eve','Finn','Gus','Hana'],ph={};
await god.goto(U);await god.click('text=Open a new room');await god.waitForFunction(()=>G&&!ui.net&&hostPeer.open);const code=await god.evaluate(()=>G.code);
for(const n of names){const p=ph[n]=await mk(n,{width:390,height:844});await p.goto(U+'?code='+code);await p.fill('#name',n);await p.click('text=Join game');await p.waitForSelector('text=You’re in')}
const press=(pg,t)=>pg.getByRole('button',{name:t,exact:true}).click();
const st=()=>god.evaluate(()=>({phase:G.phase,winner:G.winner,round:G.round,night:G.night,p:G.players.map(p=>({n:p.name,r:p.role,a:p.alive,s:p.score}))}));
const flash=async()=>{const k=await god.evaluate(()=>G.flash.room+G.flash.n);for(const p of Object.values(ph)){await p.waitForFunction(k=>lastFlash===k,k);await p.evaluate(()=>hideFlash())}await god.evaluate(()=>hideFlash());await god.waitForTimeout(400)};
const L={mafia:'Mafia',doctor:'Doctor',worker:'Sex worker',detective:'Detective',messiah:'Messiah',villager:'Villager'};
for(let g=1;g<=GAMES;g++){
 const roles=['mafia','mafia','doctor','worker','detective','messiah','villager','villager'].sort(()=>Math.random()-.5);
 for(let i=0;i<8;i++)await god.locator('.assign',{hasText:names[i]}).getByRole('button',{name:L[roles[i]],exact:true}).click();
 await press(god,'Send roles to phones');for(const n of names)await ph[n].waitForSelector('text=Show my role');
 const log=[];let s=await st();
 while(true){
  await press(god,'Record the night');for(const r of await god.locator('.pick').all())await r.locator('.chip').nth(Math.floor(Math.random()*await r.locator('.chip').count())).click();
  await press(god,'Record the night');await flash();s=await st();log.push('night '+s.night.result);if(s.phase==='over')break;
  if(Math.random()<.4){const n=pick(names);await ph[n].reload();await ph[n].waitForFunction(()=>V&&link);log.push(n+' refreshed')}
  if(Math.random()<.25){await god.reload();await god.waitForFunction(()=>G&&conns.size===8,null,{timeout:60000});log.push('God refreshed')}
  await god.getByRole('button',{name:/^Ask everyone/}).click();
  for(const x of s.p){const p=ph[x.n];if(!x.a){assert(!(await p.evaluate(()=>V.ballot)));continue}
   await p.waitForSelector('text=Who is mafia?');const c=p.locator('.vote .chip');assert.equal(await c.count(),s.p.filter(q=>q.a).length-1);await c.nth(Math.floor(Math.random()*await c.count())).click();await press(p,'Lock in vote');await p.waitForFunction(()=>!V.ballot||V.ballot.voted)}
  const before=await god.evaluate(()=>G.flashes),pw=await god.evaluate(()=>(bearer(G)||{}).name),m=s.p.find(x=>x.n===pw&&x.a);
  if(m&&await ph[m.n].evaluate(()=>!!(V.miracle&&!V.miracle.choice))){const p=ph[m.n],o=p.locator('.stack .chip');await o.nth(Math.floor(Math.random()*await o.count())).click();
   if(await p.getByText('Who comes back?').count()){await p.locator('.omen .big .chip').first().click()}if(await p.getByText('Who inherits your power?').count()){await p.locator('.omen .big .chip').nth(Math.floor(Math.random()*await p.locator('.omen .big .chip').count())).click();await press(p,'Name my heir');log.push('SON OF GOD')}else await press(p,'Perform miracle')}
  if(await god.evaluate(()=>!!canSteal())){const o=god.locator('.stolen .stack .chip');await o.nth(Math.floor(Math.random()*await o.count())).click();if(await god.getByText('Who becomes your pawn?').count())await god.locator('.stolen .big .chip').first().click();await press(god,'Use it');log.push('STOLEN')}
  await god.waitForFunction(()=>!G.open);
  if(await god.evaluate(()=>G.flashes)>before){await flash();log.push('MIRACLE '+await god.evaluate(()=>[G.raised&&'resurrection',G.active&&G.active.kind].filter(Boolean).join('+')+(G.pawn?' (pawn)':'')))}s=await st();if(s.phase==='over')break;
  if(await god.evaluate(()=>!!livePawn(G))){const q=ph[s.p.find(x=>x.r==='mafia'&&x.a).n];await q.waitForSelector('text=is your pawn');await press(q,pick(['Accuse','Defend','Vote out']));await q.locator('.card',{hasText:'is your pawn'}).locator('.chips.big .chip').first().click();await press(q,'Send order');await god.waitForSelector('text=Did they follow');const v=pick(['Followed','Not followed']);await press(god,v);log.push('order '+v)}
  if(await god.locator('#task').count()&&(Math.random()<.6||await god.evaluate(()=>mustTask(G)))){if(Math.random()<.5){await press(god,'Every round');await god.fill('#task','Knock twice')}else if(Math.random()<.5)await god.fill('#task','Hum quietly until somebody asks why');else{await press(god,'Whisper to someone');await god.locator('.step',{hasText:'owes you a task'}).locator('.chips').nth(1).locator('.chip').first().click()}await press(god,'Send the task');log.push('task sent')}
  await press(god,'Eliminate someone');const out=pick(s.p.filter(q=>q.a)).n;await press(god,out);if(await god.getByText('Did they do it before dying?').count()){const v=pick(['Did it','Did not']);await press(god,v);log.push(out+' dies, task '+v)}await press(god,'Eliminate '+out);await flash();s=await st();log.push(out+' out');if(s.phase==='over')break;
  if(await god.getByRole('button',{name:'Eliminate a second person'}).count()){await press(god,'Eliminate a second person');const o2=pick(s.p.filter(q=>q.a)).n;await press(god,o2);if(await god.getByText('Did they do it before dying?').count())await press(god,'Did not');await press(god,'Eliminate '+o2);await flash();s=await st();log.push(o2+' out too');if(s.phase==='over')break}
  if(await god.evaluate(()=>orderPending(G)))await press(god,'Followed');
  for(const x of s.p.filter(q=>!q.a)){const p=ph[x.n];await p.waitForSelector('text=You’re a ghost');await p.locator('.ghost .big .chip').first().click();await p.fill('#w','boo');await press(p,'Send whisper');await p.waitForSelector('.sent')}
  if(await god.getByText('First, say whether').count()){const v=pick(['Did it','Did not']);if(await god.getByRole('button',{name:v,exact:true}).count()){await press(god,v);log.push('task '+v)}}
  await press(god,'Next round');await flash();s=await st();if(s.phase==='over')break;
  if(await god.getByRole('button',{name:'Offer the deal'}).count()&&Math.random()<.7){await press(god,'Offer the deal');await flash();const n=pick(s.p.filter(q=>q.a)).n;if(await ph[n].getByText('Make a deal with the Devil?').count()){await press(ph[n],'Take the deal');await ph[n].waitForFunction(()=>!V.deal||V.deal.is!=='open');log.push(n+' reached for the DEVIL’S DEAL')}await god.evaluate(()=>{G.deal.until=Date.now()-1});await god.waitForFunction(()=>!offering())}
  for(const x of s.p){const v=await ph[x.n].evaluate(()=>V);assert(!('score' in v.players.find(q=>q.id===v.me.id)));assert(v.players.every(q=>!('role' in q)));for(const q of v.players)if('score' in q)assert.equal(q.score,s.p.find(z=>z.n===q.name).s)}
 }
 for(const n of names)await ph[n].waitForSelector(s.winner==='town'?'text=The town wins':'text=The Devil wins');
 console.log(`Game ${g}: ${s.winner} wins in round ${s.round} | ${log.join(', ')}`);
 if(g<GAMES){await press(god,'Play again with the same people');for(const n of names)await ph[n].waitForSelector('text=You’re in')}
}
assert.deepEqual(errs,[]);console.log('no errors');process.exit(0)})().catch(e=>{console.error(e);process.exit(1)});
