// Scripted run through the deal with the devil on one device, playing the phones by hand.
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),assert=require('assert');
(async()=>{
http.createServer((q,s)=>{s.setHeader('content-type','text/html');s.end(fs.readFileSync('index.html'))}).listen(9501,'127.0.0.1');
const br=await chromium.launch({executablePath:'/usr/bin/google-chrome'}).catch(()=>chromium.launch()),errs=[];fs.mkdirSync('test/shots',{recursive:true});
const start=async()=>{const c=await br.newContext({viewport:{width:390,height:844}});await c.addInitScript(()=>{window.MESSIAH_BOT_MS=1e9});const p=await c.newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://127.0.0.1:9501/');await p.click('text=Start a practice game');
 await p.evaluate(()=>{['mafia','mafia','villager','doctor','detective','worker','villager','villager'].forEach((r,i)=>G.players[i].role=r);window.I=n=>G.players.find(q=>q.name===n);
  window.votes=m=>{ask();for(const p of alive(G))act(p,{t:'vote',target:(m[p.name]?I(m[p.name]):alive(G).find(q=>q!==p)).id,ballot:G.open.id})};window.quiet=()=>recordNight({killer:null,target:null})});
 await p.click('text=Send roles to phones');return p};
const press=(p,t)=>p.getByRole('button',{name:t,exact:true}).click(),clear=async p=>{await p.waitForTimeout(400);await p.evaluate(()=>hideFlash());await p.waitForTimeout(400)};
const phone=(p,n)=>p.evaluate(n=>{ui.phone=n&&I(n).id;ui.mine=ui.phone;drawHost()},n),dev=p=>p.locator('.device').textContent(),snap=(p,n)=>p.locator('.device').screenshot({path:`test/shots/${n}.png`});
const all=n=>Object.fromEntries(['Asha','Ben','Cara','Dev','Eve','Finn','Gus','Hana'].filter(x=>x!==n).map(x=>[x,n]));
// Round 1, then the race
let p=await start();
const every=await p.evaluate(()=>{const o=new Set();for(let i=0;i<300;i++){const g=JSON.parse(JSON.stringify(G));g.round=2;g.deal={state:'taken',by:g.players[2].id,due:2,done:null};openBallot(g);g.players.forEach((q,k)=>g.open.votes[q.id]=g.players[(k+1)%8].id);closeBallot(g);giveTask(g);o.add(g.deal.text.replace(/Asha|Ben|Dev|Eve|Finn|Gus|Hana/g,'X'));if(g.deal.text.includes('Cara'))o.add('SELF')}return[...o]});assert.equal(every.length,9,every.join('|'));await p.evaluate(m=>{quiet();votes(m)},all('Gus'));assert(!(await p.evaluate(()=>G.deal)),'too early');
await p.evaluate(()=>goNext());await p.waitForTimeout(450);await p.screenshot({path:'test/shots/flash-deal.png'});assert((await p.textContent('#flash')).includes('first to accept'));await clear(p);
await phone(p,'Cara');await snap(p,'deal-offer');await p.evaluate(()=>{Math.random=()=>.1});await press(p,'Take the deal');assert((await dev(p)).includes('You made the deal'));
await p.evaluate(()=>act(I('Dev'),{t:'deal'}));assert.equal(await p.evaluate(()=>G.deal.by===I('Cara').id),true,'second person stole it');
await phone(p,'Dev');assert((await dev(p)).includes('The deal is taken'));assert(!(await p.evaluate(()=>JSON.stringify(viewFor(G,I('Dev').id)))).includes('"by"'));
// Task: defend the most suspected
await p.evaluate(m=>{quiet();votes(m)},all('Gus'));await clear(p);await phone(p,'Cara');await p.evaluate(()=>{if(!G.deal.text.includes('Defend'))throw Error('expected defend')});assert((await dev(p)).includes('Defend Gus, out loud.'));await snap(p,'deal-task');
await phone(p,'Gus');assert((await dev(p)).includes('All eyes are on you'));await snap(p,'deal-suspect');await phone(p,null);await clear(p);
assert(await p.getByRole('button',{name:'Next round'}).isDisabled());await p.evaluate(()=>voteOut(I('Hana').id));await clear(p);
await press(p,'Did it');await p.locator('.first').screenshot({path:'test/shots/deal-god.png'});await press(p,'Next round');await clear(p);
await phone(p,'Cara');assert((await dev(p)).includes('The Devil owes you'));
// Dies at night, comes back
await p.evaluate(()=>{recordNight({killer:I('Asha').id,target:I('Cara').id})});await clear(p);assert((await dev(p)).includes('You will return'));await snap(p,'deal-dead');
await p.evaluate(()=>{votes({});goNext()});assert((await p.textContent('#flash')).includes('Cara has returned'));await clear(p);assert.equal(await p.evaluate(()=>I('Cara').alive&&!I('Cara').deal),true);
await p.evaluate(()=>recordNight({killer:I('Asha').id,target:I('Cara').id}));assert.equal(await p.evaluate(()=>I('Cara').alive||I('Cara').rising),false,'second death is final');
// Stays quiet and dies; the most suspected holder gets a real mafia to defend
p=await start();await p.evaluate(m=>{quiet();votes(m);goNext();Math.random=()=>.1;act(I('Cara'),{t:'deal'});quiet();votes(m)},all('Cara'));
assert.equal(await p.evaluate(()=>G.players.find(q=>G.deal.text.includes(q.name)).role),'mafia');assert(!(await p.evaluate(()=>G.deal.warn)),'mafia must not be warned here');await clear(p);
await press(p,'Did not');await press(p,'Next round');assert((await p.textContent('#flash')).includes('Cara has died'));assert.equal(await p.evaluate(()=>I('Cara').alive||!!G.deal),false);
// Holder dies before the task: the deal dies too
p=await start();await p.evaluate(m=>{quiet();votes(m);goNext();Math.random=()=>.9;act(I('Cara'),{t:'deal'});quiet();votes(m);voteOut(I('Cara').id);goNext()},all('Gus'));assert.equal(await p.evaluate(()=>G.deal),null);
// The Messiah reaches for it, is refused, and it stays open. A mafia takes it with no task.
p=await start();await p.evaluate(m=>{I('Cara').role='messiah';quiet();votes(m);act(I('Cara'),{t:'miracle',kind:'pass'});goNext()},all('Gus'));await clear(p);
await phone(p,'Cara');await press(p,'Take the deal');assert((await dev(p)).includes('t take the Devil’s deal'));await snap(p,'deal-messiah');assert.equal(await p.evaluate(()=>G.deal.state),'open');
await phone(p,'Dev');assert((await dev(p)).includes('Make a deal'));assert(!(await dev(p)).includes('Messiah'),'Messiah given away');
await phone(p,'Asha');await press(p,'Take the deal');assert((await dev(p)).includes('The Devil owes you'));await phone(p,'Dev');assert((await dev(p)).includes('The deal is taken'));
assert.equal(await p.evaluate(()=>G.deal.state+I('Asha').deal),'owntrue');
// Exorcism breaks it, and an empty threat does nothing
await p.evaluate(m=>{quiet();ask();G.offer=['exorcism','holy'];for(const q of alive(G))act(q,{t:'vote',target:q.name==='Gus'?I('Ben').id:I('Gus').id,ballot:G.open.id});act(I('Cara'),{t:'miracle',kind:'exorcism'})});
await p.waitForTimeout(450);assert((await p.textContent('#flash')).includes('Exorcism'));await p.screenshot({path:'test/shots/flash-exorcism.png'});await clear(p);assert.equal(await p.evaluate(()=>[!!I('Asha').deal,I('Asha').alive,G.phase].join()),'false,false,play');for(const n of ['Dev','Eve'])assert(!/Asha[^}]*mafia/.test(await p.evaluate(n=>JSON.stringify(viewFor(G,I(n).id)),n)),'role leaked');await phone(p,'Asha');assert((await dev(p)).includes('Your deal is broken'));
await p.evaluate(()=>{I('Dev').bluff='Admit you made a deal with the Devil.';sync()});await phone(p,'Dev');assert((await dev(p)).includes('The Devil demands'));await p.evaluate(()=>goNext());assert.equal(await p.evaluate(()=>I('Dev').alive&&!I('Dev').bluff),true);
// Exorcism kills the holder, here a townsperson, before or after the task
for(const earned of [false,true]){p=await start();await p.evaluate(([m,e])=>{I('Hana').role='messiah';quiet();votes(m);act(I('Hana'),{t:'miracle',kind:'pass'});goNext();Math.random=()=>.9;act(I('Cara'),{t:'deal'});if(e){G.deal=null;I('Cara').deal=true}quiet();ask();G.offer=['exorcism','holy'];for(const q of alive(G))act(q,{t:'vote',target:alive(G).find(x=>x!==q).id,ballot:G.open.id});act(I('Hana'),{t:'miracle',kind:'exorcism'})},[all('Gus'),earned]);
assert((await p.textContent('#flash')).includes('the Devil took Cara with it'));assert.equal(await p.evaluate(()=>[I('Cara').alive,!!I('Cara').rising,!!G.deal,G.phase].join()),'false,false,false,play');await clear(p);await phone(p,'Cara');assert((await dev(p)).includes('Your deal is broken')&&(await dev(p)).includes('a ghost'));if(!earned)await snap(p,'exorcised')}
// Nobody dares: a mafia gets it when the vote opens, and no phone says who
p=await start();await p.evaluate(m=>{quiet();votes(m);goNext();quiet();ask()},all('Gus'));assert.equal(await p.evaluate(()=>G.deal.state+G.players.filter(q=>q.deal).map(q=>q.role)),'ownmafia');
for(const n of ['Cara','Dev','Eve']){await phone(p,n);assert((await dev(p)).includes('The deal is taken'))}
await p.evaluate(()=>{for(const q of alive(G))act(q,{t:'vote',target:alive(G).find(x=>x!==q).id,ballot:G.open.id});goNext()});assert(!(await p.evaluate(()=>G.deal&&G.deal.state==='open')),'offered twice');
// The detective: a private file with a mafia in it, a double vote, and a new file once that mafia is gone
p=await start();await phone(p,'Eve');assert(!(await dev(p)).includes('case file'),'file shows without the role');await press(p,'Show my role');assert((await dev(p)).includes('Your case file'));await snap(p,'detective-file');
assert(await p.evaluate(()=>G.file.length===3&&G.file.some(x=>byId(G,x).role==='mafia')&&!G.file.includes(I('Eve').id)));for(const n of ['Asha','Cara'])assert(!(await p.evaluate(n=>'file' in viewFor(G,I(n).id),n)));
await p.evaluate(()=>{quiet();ask();for(const q of alive(G))act(q,{t:'vote',target:(q.name==='Eve'?I('Dev'):q.name==='Gus'?I('Cara'):I('Gus')).id,ballot:G.open.id})});assert((await p.evaluate(()=>G.log.find(e=>e.kind==='vote').text)).includes('Dev 2'));
await p.evaluate(()=>{G.file=[I('Ben').id,I('Cara').id,I('Dev').id];voteOut(I('Ben').id);goNext()});assert(await p.evaluate(()=>G.file.includes(I('Asha').id)&&!G.file.includes(I('Ben').id)),'no new file');
// The last mafia wears it: the game goes on through a night with no mafia
p=await start();await p.evaluate(m=>{quiet();votes(m);voteOut(I('Ben').id);goNext();I('Asha').deal=true;voteOut(I('Asha').id)},all('Gus'));assert.equal(await p.evaluate(()=>G.phase),'play');assert((await p.textContent('#flash')).includes('My mafia still remains'));await clear(p);
await press(p,'Record the night');await p.waitForSelector('text=No mafia are alive');for(const r of await p.locator('.pick').all())await r.getByRole('button',{name:'Nobody',exact:true}).click();await press(p,'Record the night');await clear(p);
await p.evaluate(()=>{votes({});goNext()});assert.equal(await p.evaluate(()=>I('Asha').alive&&G.phase),'play');await p.evaluate(()=>voteOut(I('Asha').id));assert.equal(await p.evaluate(()=>G.winner),'town');
assert.deepEqual(errs,[]);console.log('Deal and detective rules pass');process.exit(0)})().catch(e=>{console.error(e);process.exit(1)});
