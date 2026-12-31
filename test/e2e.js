const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),assert=require('assert');const {PeerServer}=require('peer');
(async()=>{
PeerServer({port:9100,path:'/',host:'127.0.0.1'});
http.createServer((q,s)=>{s.setHeader('content-type','text/html');s.end(fs.readFileSync('index.html'))}).listen(9101,'127.0.0.1');
const br=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--disable-features=WebRtcHideLocalIpsWithMdns']}).catch(()=>chromium.launch());
const errs=[];
const mk=async(n,vp)=>{const c=await br.newContext({viewport:vp});await c.addInitScript(()=>{window.MESSIAH_GONE=6000;window.MESSIAH_PEER={host:'127.0.0.1',port:9100,path:'/',config:{iceServers:[]}};});
await c.route(/fonts\./,r=>r.abort());const p=await c.newPage();p.on('dialog',d=>d.accept());p.on('pageerror',e=>errs.push(n+': '+e.message));return p};
const U='http://127.0.0.1:9101/';
const god=await mk('god',{width:1024,height:768});await god.goto(U);await god.click('text=Open a new room');
await god.waitForFunction(()=>G&&!ui.net&&hostPeer.open);const code=await god.evaluate(()=>G.code);
const names=['Asha','Ben','Cara','Dev','Eve','Finn','Gus'],roles=['mafia','mafia','doctor','worker','detective','villager','villager'],ph={};
for(const n of names){const p=ph[n]=await mk(n,{width:390,height:844});await p.goto(U+'?code='+code);await p.fill('#name',n);await p.click('text=Join game');await p.waitForSelector('text=You’re in')}
const L={mafia:'Mafia',doctor:'Doctor',worker:'Sex worker',detective:'Detective',villager:'Villager'};
for(let i=0;i<7;i++)await god.locator('.assign',{hasText:names[i]}).getByRole('button',{name:L[roles[i]],exact:true}).click();
await god.screenshot({path:'test/s1.png'});
await god.click('text=Send roles to phones');
for(let i=0;i<7;i++){const p=ph[names[i]];await p.click('text=Show my role');assert.equal(await p.textContent('.rolename'),L[roles[i]])}
assert((await ph.Asha.textContent('#app')).includes('Also mafia: Ben'));
// secrecy of what is sent
const leak=async(n)=>{const v=await ph[n].evaluate(()=>V);const me=v.players.find(p=>p.id===v.me.id);assert(!('score' in me),n+' own score leaked');assert(v.players.every(p=>!('role' in p)),'role leaked')};
for(const n of names)await leak(n);
const press=(pg,t)=>pg.getByRole('button',{name:t,exact:true}).click();
const hide=async()=>{for(const p of [god,...Object.values(ph)]){await p.waitForSelector('#flash.show');await p.evaluate(()=>hideFlash())}await god.waitForTimeout(450)};
const night=async(k,t,d,w)=>{await press(god,'Record the night');for(const [q,a] of [['led',k],['attack',t],['doctor',d],['sex worker',w],['detective',k]]){const r=god.locator('.pick',{hasText:q});if(await r.count())await r.getByRole('button',{name:a,exact:true}).click()}await press(god,'Record the night')};
// blocked by sex worker
await night('Asha','Finn','Nobody','Ben');await ph.Gus.waitForSelector('#flash.show');await ph.Gus.waitForTimeout(500);await ph.Gus.screenshot({path:'test/s2.png'});
assert((await ph.Gus.textContent('#flash')).includes('Nobody died'));await hide();assert.equal(await god.evaluate(()=>G.night.result),'blocked');
const vote=async m=>{await god.getByRole('button',{name:/^Ask everyone/}).click();for(const [a,b] of Object.entries(m)){await ph[a].waitForSelector('text=Who is mafia?');if(a==='Finn')await ph[a].screenshot({path:'test/s3.png'});await press(ph[a],b);await press(ph[a],'Lock in vote');await ph[a].waitForFunction(()=>!V.ballot||V.ballot.voted)}await god.waitForFunction(()=>!G.open)};
const before=await ph.Finn.evaluate(()=>JSON.stringify(V.players));
await vote({Asha:'Ben',Ben:'Finn',Cara:'Ben',Dev:'Ben',Eve:'Finn',Finn:'Asha',Gus:'Dev'});
assert.equal(before,await ph.Finn.evaluate(()=>JSON.stringify(V.players)),'scores moved early');
await god.screenshot({path:'test/s4.png'});
await press(god,'Eliminate someone');await press(god,'Gus');await press(god,'Eliminate Gus');await hide();
await ph.Gus.waitForSelector('text=You’re a ghost');
await ph.Gus.locator('.ghost').getByRole('button',{name:'Eve',exact:true}).click();await ph.Gus.fill('#w','Finn is lying to you');await press(ph.Gus,'Send whisper');await ph.Gus.waitForSelector('.sent');
await ph.Gus.screenshot({path:'test/s5.png',fullPage:true});
await ph.Gus.locator('.card',{hasText:'Bet on a mafia'}).getByRole('button',{name:'Asha',exact:true}).click();
await god.waitForFunction(()=>G.players.some(p=>p.bet));
await god.evaluate(()=>{DEAL.minAlive=99}); // the deal has its own test
await press(god,'Next round');await hide();
assert((await ph.Eve.textContent('#app')).includes('Finn is lying'));assert((await ph.Ben.textContent('#app')).includes('One of your own'));
assert.notEqual(before,await ph.Finn.evaluate(()=>JSON.stringify(V.players)));for(const n of names)await leak(n);
await ph.Eve.screenshot({path:'test/s6.png',fullPage:true});
// ghost not in lists, saved by doctor, undo
await night('Asha','Eve','Eve','Finn');await hide();assert.equal(await god.evaluate(()=>G.night.result),'saved');
await press(god,'Undo last step');assert.equal(await god.evaluate(()=>G.night),null);
await night('Asha','Eve','Nobody','Finn');await hide();await ph.Eve.waitForSelector('text=You’re a ghost');
// open a ballot: ghosts not asked
await god.getByRole('button',{name:/^Ask everyone/}).click();await ph.Finn.waitForSelector('text=Who is mafia?');assert(!(await ph.Eve.evaluate(()=>V.ballot)));assert(!(await ph.Finn.textContent('.vote')).includes('Gus'));
// player refresh, then God refresh
await ph.Finn.goto(U);await ph.Finn.waitForSelector('text=Who is mafia?',{timeout:20000});
const t=Date.now();await god.goto(U);await god.waitForFunction(()=>G&&conns.size===7,null,{timeout:60000});console.log('god refresh recovered in',Date.now()-t,'ms');
await press(god,'Close the vote');
await press(god,'Eliminate someone');await press(god,'Ben');await press(god,'Eliminate Ben');await hide();
await vote({Asha:'Finn',Cara:'Asha',Dev:'Asha',Finn:'Asha'});await press(god,'Next round');await hide();
await press(god,'Eliminate someone');await press(god,'Asha');await press(god,'Eliminate Asha');await ph.Finn.waitForSelector('#flash.town');await hide();
await ph.Finn.waitForSelector('text=The town wins');await ph.Finn.screenshot({path:'test/s7.png'});assert((await ph.Finn.textContent('#app')).includes('Gus'));
await press(god,'Play again with the same people');await ph.Finn.waitForSelector('text=You’re in');
const w=await ph.Eve.evaluate(()=>document.documentElement.scrollWidth);assert(w<=390);
await press(god,'Close the room');await ph.Finn.waitForSelector('text=The Devil closed the room');
assert.equal(await god.evaluate(()=>sessionStorage.getItem('messiah-host')),null);
// God closes the tab mid-game
await press(god,'Open a new room');await god.waitForFunction(()=>G&&!ui.net&&hostPeer.open);const c2=await god.evaluate(()=>G.code);
for(const n of names.slice(0,4)){await ph[n].goto(U+'?code='+c2);await ph[n].fill('#name',n);await press(ph[n],'Join game');await ph[n].waitForSelector('text=You’re in')}
for(let i=0;i<4;i++)await god.locator('.assign',{hasText:names[i]}).getByRole('button',{name:i?'Villager':'Mafia',exact:true}).click();
await press(god,'Send roles to phones');await ph.Ben.waitForSelector('text=Show my role');
const ctx=god.context();await god.close();const g2=await ctx.newPage();await g2.goto(U);await g2.waitForSelector('text=Open a new room');
assert.equal(await g2.getByText('Return to room').count(),0);assert.deepEqual(await g2.evaluate(()=>[localStorage.length,sessionStorage.length]),[0,0]);
await ph.Ben.waitForSelector('text=The Devil has left',{timeout:60000});assert.equal(await ph.Ben.evaluate(()=>localStorage.getItem('messiah-player')),null);
console.log('errors',errs,'ALL PASSED');process.exit(0)})().catch(e=>{console.error(e);process.exit(1)});
