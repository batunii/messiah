// Scripted run through the stolen miracles and the Son of God on one device, playing the phones by hand.
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),assert=require('assert');
(async()=>{
http.createServer((q,s)=>{s.setHeader('content-type','text/html');s.end(fs.readFileSync('index.html'))}).listen(9601,'127.0.0.1');
const br=await chromium.launch({executablePath:'/usr/bin/google-chrome'}).catch(()=>chromium.launch()),errs=[];fs.mkdirSync('test/shots',{recursive:true});
const start=async()=>{const c=await br.newContext({viewport:{width:390,height:844}});await c.addInitScript(()=>{window.MESSIAH_BOT_MS=1e9});const p=await c.newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://127.0.0.1:9601/');await p.click('text=Start a practice game');
 await p.evaluate(()=>{['mafia','mafia','messiah','doctor','detective','worker','villager','villager'].forEach((r,i)=>G.players[i].role=r);window.I=n=>G.players.find(q=>q.name===n);
  window.votes=m=>{ask();for(const p of alive(G))act(p,{t:'vote',target:(m[p.name]?I(m[p.name]):alive(G).find(q=>q!==p)).id,ballot:G.open.id})};window.quiet=()=>recordNight({killer:null,target:null})});
 await p.click('text=Send roles to phones');await p.addStyleTag({content:'#bar{position:static!important}'});return p};
const press=(p,t)=>p.getByRole('button',{name:t,exact:true}).click(),clear=async p=>{await p.waitForTimeout(400);await p.evaluate(()=>hideFlash());await p.waitForTimeout(400)};
const phone=(p,n)=>p.evaluate(n=>{ui.phone=n&&I(n).id;ui.mine=ui.phone;drawHost()},n),dev=p=>p.locator('.device').textContent(),snap=(p,n)=>p.locator('.device').screenshot({path:`test/shots/${n}.png`});

// Everyone votes for the first other living player; the Messiah, if alive, does what `m` says
const vote=(p,m)=>p.evaluate(m=>{ask();for(const q of alive(G))act(q,{t:'vote',target:alive(G).find(x=>x!==q).id,ballot:G.open.id});if(m)act(I(m[0]),{t:'miracle',kind:m[1],target:m[2]&&I(m[2]).id})},m);
const next=async p=>{await p.evaluate(()=>goNext());await clear(p)};
const clean=p=>p.evaluate(()=>G.players.every(q=>!/"stolen":true|bearer|"by"/.test(JSON.stringify({...viewFor(G,q.id),stolen:0}))));
// The Messiah dies at night; the vote waits for the Devil; each stolen miracle does its worst
let p=await start();await p.evaluate(()=>{addBot(G,'villager');addBot(G,'villager')});await p.evaluate(()=>recordNight({killer:I('Asha').id,target:I('Cara').id}));await clear(p);await vote(p);
assert(await p.evaluate(()=>!!G.open),'vote should wait for the Devil');await p.waitForSelector('text=Your stolen miracle');await p.locator('.first').screenshot({path:'test/shots/stolen-pick.png'});
await p.locator('.stolen .chip',{hasText:'Vision'}).click();await press(p,'Use it');await clear(p);
assert(await p.evaluate(()=>{const t=G.active.text;return /At least one of these is mafia/.test(t)&&!/Asha|Ben/.test(t)}),'vision must lie');assert(await clean(p));
await phone(p,'Cara');assert((await dev(p)).includes('The Devil has your miracles'));await snap(p,'stolen-messiah');await phone(p,null);
await p.evaluate(()=>voteOut(I('Hana').id));await clear(p);await next(p);await p.evaluate(()=>{closeDeal(G);quiet();hideFlash()});await vote(p);
await p.locator('.stolen .chip',{hasText:'Resurrection'}).click();assert(!(await p.locator('.stolen .big').textContent()).includes('Cara'),'the Messiah is never raised');await p.locator('.stolen .big').getByRole('button',{name:'Hana',exact:true}).click();await p.evaluate(()=>{Math.random=()=>.99});await press(p,'Use it');await clear(p);
assert.equal(await p.evaluate(()=>G.pawn&&byId(G,G.pawn.id).name),'Hana','always a pawn');assert(await clean(p));
await next(p);await p.evaluate(()=>{quiet();hideFlash()});await vote(p);await p.locator('.stolen .chip',{hasText:'Holy night'}).click();await press(p,'Use it');assert.equal(await p.evaluate(()=>G.holy),'exposed');await clear(p);await next(p);
await p.evaluate(()=>{recordNight({killer:I('Asha').id,target:I('Gus').id,doctor:I('Gus').id});hideFlash()});assert.equal(await p.evaluate(()=>I('Gus').alive),false,'doctor cannot save');
await vote(p);await p.locator('.stolen .chip',{hasText:'Séance'}).click();await press(p,'Use it');await clear(p);await next(p);
assert(await p.evaluate(()=>G.log.filter(e=>/as a ghost/.test(e.text)).length>=2&&G.players.some(q=>q.inbox.some(t=>/is mafia\.|killed me\./.test(t)))),'no forged whispers');
// Son of God, a villager: the Messiah keeps the power and nobody is told. When the Messiah dies, the heir has it at once.
p=await start();await p.evaluate(()=>quiet());await clear(p);await p.evaluate(()=>{ask();for(const q of alive(G))if(q.name!=='Cara')act(q,{t:'vote',target:I('Cara').id,ballot:G.open.id});act(I('Cara'),{t:'vote',target:I('Dev').id,ballot:G.open.id})});
await phone(p,'Cara');await p.locator('.stack .chip',{hasText:'Son of God'}).click();await p.locator('.omen .big').getByRole('button',{name:'Dev',exact:true}).click();await snap(p,'son-choose');await press(p,'Name my heir');assert((await dev(p)).includes('Your heir is Dev'));await snap(p,'son-named');
await next(p);await p.evaluate(()=>{closeDeal(G);hideFlash()});assert.equal(await p.evaluate(()=>I('Cara').alive+'|'+hasPower(G,I('Cara'))),'true|true','the Messiah keeps the power');
await phone(p,'Dev');assert(!(await dev(p)).includes('Son of God')&&!(await p.evaluate(()=>viewFor(G,I('Dev').id).power)),'the heir must not know');await phone(p,null);
await p.evaluate(()=>recordNight({killer:I('Asha').id,target:I('Cara').id}));await clear(p);
await phone(p,'Dev');assert((await dev(p)).includes('You are the Son of God'));await snap(p,'son-heir');assert.equal(await p.evaluate(()=>I('Dev').role+stolen(G)),'doctorfalse');await phone(p,'Cara');assert((await dev(p)).includes('Dev carries your power'));
await vote(p);await phone(p,'Dev');assert(!(await dev(p)).includes('Name an heir'),'only once');assert(await p.evaluate(()=>!!viewFor(G,I('Dev').id).miracle));
await p.evaluate(()=>act(I('Dev'),{t:'miracle',kind:'pass'}));await p.evaluate(()=>voteOut(I('Dev').id));assert.equal(await p.evaluate(()=>stolen(G)),true,'the Devil takes it when the heir dies');await phone(p,'Cara');assert((await dev(p)).includes('The Devil has your miracles'));
// Son of God, a mafia: the Messiah lives and can't tell. The Devil only gets the power when the Messiah dies.
p=await start();await p.evaluate(()=>quiet());await clear(p);await vote(p,['Cara','heir','Ben']);await next(p);await p.evaluate(()=>{closeDeal(G);hideFlash()});
assert.equal(await p.evaluate(()=>I('Cara').alive+'|'+stolen(G)+'|'+hasPower(G,I('Cara'))),'true|false|true');
assert(await p.evaluate(()=>{const v=()=>JSON.stringify(viewFor(G,I('Cara').id));const a=v();I('Ben').role='villager';const b=v();I('Ben').role='mafia';return a===b}),'the Messiah can tell who is mafia');
await phone(p,'Ben');assert(!(await dev(p)).includes('was the Messiah'),'the mafia learned who the Messiah is');await phone(p,null);
await p.evaluate(()=>recordNight({killer:I('Asha').id,target:I('Cara').id}));await clear(p);assert.equal(await p.evaluate(()=>I('Cara').alive+'|'+stolen(G)),'false|true');
await phone(p,'Ben');assert((await dev(p)).includes('Cara was the Messiah'));await snap(p,'son-mafia');await phone(p,'Cara');assert((await dev(p)).includes('The Devil has your miracles'));
// The heir dies first: the Devil gets it
p=await start();await p.evaluate(()=>quiet());await clear(p);await vote(p,['Cara','heir','Dev']);await p.evaluate(()=>{voteOut(I('Dev').id);goNext();closeDeal(G);recordNight({killer:I('Asha').id,target:I('Cara').id})});assert.equal(await p.evaluate(()=>stolen(G)),true);
// Vision clears a name only from a long case file; the Devil's clears a mafia, and the phone can't tell
p=await start();assert.equal(await p.evaluate(()=>{G.players.pop();G.file=null;updateFile(G);const n=G.file.length;clearName(G,false,Math.random);return n+'|'+(G.cleared||[]).length}),'3|0');
assert.equal(await p.evaluate(()=>{const has=()=>possible(G,'vision');const o=[has()];addBot(G,'villager');o.push(has());I('Ben').role='villager';o.push(has());I('Ben').role='mafia';I('Ben').alive=false;o.push(has());return o.join()}),'false,true,false,true','7 players; 8; 8 with one mafia; 8 with one of two mafia dead');
for(const lie of [false,true]){p=await start();await p.evaluate(()=>{addBot(G,'villager');addBot(G,'villager');G.file=null;updateFile(G);quiet();hideFlash()});assert.equal(await p.evaluate(()=>G.file.length),4);
if(lie){await p.evaluate(()=>{I('Cara').alive=false;I('Cara').how='killed at night';I('Cara').diedRound=1;G.file=['Asha','Dev','Gus','Hana'].map(n=>I(n).id)})}
await p.evaluate(()=>{ask();if(!stolen(G))G.offer=['vision','holy'];for(const q of alive(G))act(q,{t:'vote',target:alive(G).find(x=>x!==q).id,ballot:G.open.id});stolen(G)?chooseStolen(G,'vision'):act(I('Cara'),{t:'miracle',kind:'vision'});sync()});await clear(p);
assert.equal(await p.evaluate(()=>G.cleared.length+byId(G,G.cleared[0]).role.replace(/^(?!mafia).*/,'town')),lie?'1mafia':'1town');
const f=await p.evaluate(()=>JSON.stringify(G.file));await phone(p,'Eve');await press(p,'Show my role');assert((await dev(p)).includes('cleared by the Vision'));if(!lie)await snap(p,'detective-cleared');assert(await clean(p));
for(const n of ['Asha','Gus']){await phone(p,n);assert(!(await dev(p)).includes('cleared by'))}await phone(p,null);
await next(p);assert.equal(await p.evaluate(()=>JSON.stringify(G.file)),f,'a new file would give the lie away')}
assert.deepEqual(errs,[]);console.log('Stolen miracles and Son of God pass');process.exit(0)})().catch(e=>{console.error(e);process.exit(1)});
