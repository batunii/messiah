// Scripted run through the deal with the devil on one device, playing the phones by hand.
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),assert=require('assert');
(async()=>{
http.createServer((q,s)=>{s.setHeader('content-type','text/html');s.end(fs.readFileSync('index.html'))}).listen(9501,'127.0.0.1');
const br=await chromium.launch({executablePath:'/usr/bin/google-chrome'}).catch(()=>chromium.launch()),errs=[];fs.mkdirSync('test/shots',{recursive:true});
const start=async()=>{const c=await br.newContext({viewport:{width:390,height:844}});await c.addInitScript(()=>{window.MESSIAH_BOT_MS=1e9});const p=await c.newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://127.0.0.1:9501/');await p.click('text=Start a practice game');
 await p.evaluate(()=>{['mafia','mafia','villager','doctor','detective','worker','villager','villager'].forEach((r,i)=>G.players[i].role=r);window.I=n=>G.players.find(q=>q.name===n);
  window.votes=m=>{ask();for(const p of alive(G))act(p,{t:'vote',target:(m[p.name]?I(m[p.name]):alive(G).find(q=>q!==p)).id,ballot:G.open.id})};window.nextOffer=()=>{goNext();offerDeal()};window.quiet=()=>recordNight({killer:null,target:null})});
 await p.click('text=Send roles to phones');await p.addStyleTag({content:'#bar{position:static!important}'});return p};
const press=(p,t)=>p.getByRole('button',{name:t,exact:true}).click(),clear=async p=>{await p.waitForTimeout(400);await p.evaluate(()=>hideFlash());await p.waitForTimeout(400)};
const phone=(p,n)=>p.evaluate(n=>{ui.phone=n&&I(n).id;ui.mine=ui.phone;drawHost()},n),dev=p=>p.locator('.device').textContent(),snap=(p,n)=>p.locator('.device').screenshot({path:`test/shots/${n}.png`});
const all=n=>Object.fromEntries(['Asha','Ben','Cara','Dev','Eve','Finn','Gus','Hana'].filter(x=>x!==n).map(x=>[x,n]));
// Round 1, then the race
let p=await start();
await p.evaluate(m=>{quiet();votes(m)},all('Gus'));assert(!(await p.evaluate(()=>G.deal)),'too early');
await p.evaluate(()=>nextOffer());await p.waitForTimeout(450);await p.screenshot({path:'test/shots/flash-deal.png'});assert((await p.textContent('#flash')).includes('The Devil has an offer'));await clear(p);
await phone(p,'Cara');await snap(p,'deal-offer');assert(/1\d seconds left/.test(await dev(p)),'countdown');
await p.evaluate(()=>{Math.random=()=>.1});await press(p,'Take the deal');assert((await dev(p)).includes('You reached for it'));await phone(p,'Eve');assert((await dev(p)).includes('Make a deal'),'others must not see it go');await p.evaluate(()=>{G.deal.until=Date.now()-1});await p.waitForFunction(()=>G.deal.state==='taken');await phone(p,'Cara');assert((await dev(p)).includes('You made the deal'));
await p.evaluate(()=>act(I('Dev'),{t:'deal'}));assert.equal(await p.evaluate(()=>G.deal.by===I('Cara').id),true,'second person stole it');
await phone(p,'Dev');assert((await dev(p)).includes('The deal is taken'));assert(!(await p.evaluate(()=>JSON.stringify(viewFor(G,I('Dev').id)))).includes('"by"'));
// Task: defend the most suspected
await p.evaluate(m=>{quiet();votes(m)},all('Gus'));await clear(p);await phone(p,'Cara');assert(!(await dev(p)).includes('demands'),'nothing until the Devil sends it');await phone(p,null);assert.equal(await p.evaluate(()=>canTask(G)&&!mustTask(G)),true);
assert(await p.getByRole('button',{name:'Send the task'}).isDisabled());await press(p,'Defend someone');assert(await p.getByRole('button',{name:'Send the task'}).isDisabled());await p.locator('.step',{hasText:'owes you a task'}).getByRole('button',{name:'Gus',exact:true}).click();assert.equal(await p.inputValue('#task'),'Defend Gus, out loud.');await p.locator('.step',{hasText:'owes you a task'}).screenshot({path:'test/shots/devil-task.png'});
await press(p,'Send the task');await phone(p,'Cara');assert((await dev(p)).includes('Defend Gus, out loud.'));await snap(p,'deal-task');
await phone(p,'Gus');assert((await dev(p)).includes('All eyes are on you'));await snap(p,'deal-suspect');await phone(p,null);await clear(p);
assert(await p.getByRole('button',{name:'Next round'}).isDisabled());await p.evaluate(()=>voteOut(I('Hana').id));await clear(p);
await press(p,'Did it');await p.locator('.first').screenshot({path:'test/shots/deal-god.png'});await press(p,'Next round');await clear(p);
await phone(p,'Cara');assert((await dev(p)).includes('The Devil owes you'));
// Dies at night, comes back
await p.evaluate(()=>{recordNight({killer:I('Asha').id,target:I('Cara').id})});await clear(p);assert((await dev(p)).includes('You will return'));await snap(p,'deal-dead');
await p.evaluate(()=>{votes({});goNext()});assert.equal(await p.evaluate(()=>I('Cara').alive),false,'not before the next vote');await clear(p);await p.evaluate(()=>{quiet();hideFlash();votes({})});
assert((await p.textContent('#flash')).includes('Cara has returned from the dead'));assert(/Resurrection/.test(await p.textContent('#flash')));await clear(p);assert.equal(await p.evaluate(()=>I('Cara').alive&&!I('Cara').deal),true);
await phone(p,'Dev');assert((await dev(p)).includes('Cara has returned'));await snap(p,'deal-return-others');assert(!/"byDeal":true|"stolen":true/.test(await p.evaluate(()=>JSON.stringify(viewFor(G,I('Dev').id)))),'a phone can tell it was the Devil');await phone(p,'Cara');await snap(p,'deal-return');
await p.evaluate(()=>goNext());await clear(p);
await p.evaluate(()=>recordNight({killer:I('Asha').id,target:I('Cara').id}));assert.equal(await p.evaluate(()=>I('Cara').alive||I('Cara').rising),false,'second death is final');
// Stays quiet and dies; the most suspected holder gets a real mafia to defend
p=await start();await p.evaluate(m=>{quiet();votes(m);nextOffer();Math.random=()=>.1;(act(I('Cara'),{t:'deal'}),closeDeal(G),sync());quiet();votes(m)},all('Cara'));
await clear(p);await p.fill('#task','Defend Asha, out loud.');await press(p,'Send the task');assert(!(await p.evaluate(()=>G.deal.warn)),'mafia must not be warned here');await clear(p);
await press(p,'Did not');await press(p,'Next round');assert((await p.textContent('#flash')).includes('Cara broke the Devil’s deal and died'));assert.equal(await p.evaluate(()=>I('Cara').alive+G.deal.state),'falseown','nobody in line, so a mafia has it');
// The queue: each holder who dies owing passes it on, then a mafia has it free, and no phone is told
p=await start();await p.evaluate(m=>{quiet();votes(m);nextOffer();Math.random=()=>.9;(act(I('Cara'),{t:'deal'}),closeDeal(G),sync());quiet();votes(m);G.deal.line=[I('Dev').id,I('Eve').id];G.deal.reserve=[I('Ben').id]},all('Gus'));await clear(p);
const due=await p.evaluate(()=>G.deal.due);assert.equal(due,3);await p.evaluate(()=>voteOut(I('Cara').id));assert.equal(await p.evaluate(()=>byId(G,G.deal.by).name+G.deal.due),'Dev3');await clear(p);await phone(p,'Dev');assert((await dev(p)).includes('The deal is yours now'));await snap(p,'deal-passed');
await phone(p,'Eve');assert(!(await dev(p)).includes('yours now'));await phone(p,null);await p.evaluate(()=>goNext());await clear(p);
await p.evaluate(m=>{recordNight({killer:I('Asha').id,target:I('Dev').id});hideFlash()},0);assert.equal(await p.evaluate(()=>byId(G,G.deal.by).name),'Eve');
await p.evaluate(()=>votes({}));await clear(p);assert.equal(await p.evaluate(()=>mustTask(G)),false);await p.fill('#task','Sing the last thing Ben said');await press(p,'Send the task');assert.equal(await p.evaluate(()=>G.deal.text),'Sing the last thing Ben said');assert.equal(await p.evaluate(()=>dealPending(G)),true);await press(p,'Did not');await p.evaluate(()=>goNext());assert.equal(await p.evaluate(()=>[I('Eve').alive,G.deal.state,I('Ben').deal]+''),'false,own,true','refusing passes it to a mafia');
// A secret task, every round: kept, then covered when killed at night
p=await start();const secret=async()=>{await p.evaluate(m=>{quiet();votes(m);nextOffer();act(I('Cara'),{t:'deal'});act(I('Eve'),{t:'deal'});closeDeal(G);quiet();votes(m)},all('Gus'));await clear(p);await press(p,'Every round');await press(p,'Turn around');await p.locator('.step',{hasText:'owes you a task'}).screenshot({path:'test/shots/devil-every.png'});await press(p,'Send the task')};
await secret();await phone(p,'Cara');{const t=await dev(p);assert(t.includes('every round')&&t.includes('make up a reason')&&t.includes('turn around'))}await snap(p,'deal-every');await phone(p,'Dev');assert(!/turn around/.test(await p.evaluate(()=>JSON.stringify(viewFor(G,I('Dev').id)))));await phone(p,null);
assert(await p.getByRole('button',{name:'Next round'}).isDisabled());await press(p,'Did it');await p.evaluate(()=>goNext());await clear(p);assert.equal(await p.evaluate(()=>[I('Cara').alive,G.deal.state,G.deal.kept,G.deal.done]+''),'true,task,1,');
await p.evaluate(()=>{recordNight({killer:I('Asha').id,target:I('Cara').id})});assert.equal(await p.evaluate(()=>I('Cara').rising&&!G.deal),true,'covered while keeping it up');
// Gives the secret away in round 3: dies for good, and the deal passes on
p=await start();await secret();await press(p,'Did it');await p.evaluate(()=>goNext());await clear(p);await p.evaluate(m=>{quiet();votes(m)},all('Gus'));await clear(p);assert((await p.textContent('#app')).includes('They have kept it up for 1 round'));await press(p,'Gave the secret away');await p.evaluate(()=>goNext());assert((await p.textContent('#flash')).includes('broke the Devil’s deal'));assert.equal(await p.evaluate(()=>[I('Cara').alive,!!I('Cara').rising,byId(G,G.deal.by).name]+''),'false,false,Eve');await clear(p);
// A real queue: tapping order is kept, up to three
p=await start();await p.evaluate(m=>{quiet();votes(m);nextOffer();for(const n of['Ben','Hana','Dev','Eve','Finn'])act(I(n),{t:'deal'});closeDeal(G)},all('Gus'));assert.equal(await p.evaluate(()=>[G.deal.by,...G.deal.line,...G.deal.reserve].map(i=>byId(G,i).name).join()),'Hana,Dev,Eve,Ben');
// Killed with an open task: the Devil has to judge first, and a finished task is honoured
await p.evaluate(m=>{G.deal.due=2;quiet();votes(m);sync()},all('Gus'));await clear(p);assert(await p.getByRole('button',{name:'Next round'}).isDisabled());assert((await p.textContent('#app')).includes('First, send Hana their task'));await p.evaluate(()=>{sendTask(anyTask(G));ui.mode='out';ui.out=I('Hana').id;drawHost()});assert(await p.getByRole('button',{name:'Eliminate Hana'}).isDisabled());await p.screenshot({path:'test/shots/deal-owes.png',fullPage:true});
await p.evaluate(()=>{G.deal.done=true;drawHost()});await press(p,'Eliminate Hana');assert.equal(await p.evaluate(()=>I('Hana').rising),true);
// A Devil's return and a Messiah's miracle land together
p=await start();await p.evaluate(m=>{I('Cara').role='messiah';I('Ben').deal=true;quiet();voteOut(I('Ben').id);goNext();quiet();hideFlash();ask();G.offer=['vision','holy'];for(const q of alive(G))act(q,{t:'vote',target:alive(G).find(x=>x!==q).id,ballot:G.open.id});act(I('Cara'),{t:'miracle',kind:'holy'})});
{const f=await p.textContent('#flash');assert(f.includes('Ben has returned')&&/Resurrection and Holy night/.test(f),f)}await clear(p);await phone(p,'Dev');{const t=await dev(p);assert(t.includes('Resurrection')&&t.includes('Holy night'))}await snap(p,'both-miracles');await phone(p,'Cara');assert(await p.evaluate(()=>!(G.used||[]).includes('resurrection')),'hers is still unused');
// The Messiah reaches for it, is refused, and it stays open. A mafia takes it with no task.
p=await start();await p.evaluate(m=>{I('Cara').role='messiah';quiet();votes(m);act(I('Cara'),{t:'miracle',kind:'pass'});nextOffer()},all('Gus'));await clear(p);
await phone(p,'Cara');await press(p,'Take the deal');assert((await dev(p)).includes('t take the Devil’s deal'));await snap(p,'deal-messiah');assert.equal(await p.evaluate(()=>G.deal.state),'open');
await phone(p,'Dev');assert((await dev(p)).includes('Make a deal'));assert(!(await dev(p)).includes('Messiah'),'Messiah given away');
await phone(p,'Asha');await press(p,'Take the deal');assert((await dev(p)).includes('You reached for it'));await snap(p,'deal-wait');{const strip=n=>p.evaluate(n=>JSON.stringify({...viewFor(G,I(n).id).deal,left:0}),n);await p.evaluate(()=>act(I('Ben'),{t:'deal'}));assert.equal(await strip('Ben'),'{"is":"waiting","left":0}')}assert.equal(await p.evaluate(()=>G.deal.state),'open');
await p.evaluate(()=>{act(I('Dev'),{t:'deal'});act(I('Eve'),{t:'deal'});closeDeal(G);sync()});assert.equal(await p.evaluate(()=>byId(G,G.deal.by).name),'Dev','first villager wins even after mafia');
// Nobody but mafia reached: the time runs out and a mafia has it for nothing
p=await start();await p.evaluate(m=>{quiet();votes(m);nextOffer();act(I('Cara'),{});act(I('Asha'),{t:'deal'});act(I('Ben'),{t:'deal'});G.deal.until=Date.now()-1},all('Gus'));await p.waitForFunction(()=>G.deal.state==='own');await clear(p);
assert.equal(await p.evaluate(()=>G.players.filter(q=>q.deal).map(q=>q.name).join()),'Asha','the mafia who tapped gets it');await p.evaluate(()=>sync());await phone(p,'Asha');assert((await dev(p)).includes('The Devil owes you'));await phone(p,'Dev');assert((await dev(p)).includes('The deal is taken'));
assert.equal(await p.evaluate(()=>G.deal.state+I('Asha').deal),'owntrue');
// An empty threat does nothing
await p.evaluate(()=>{I('Dev').bluff='Admit you made a deal with the Devil.';sync()});await phone(p,'Dev');assert((await dev(p)).includes('The Devil demands'));await p.evaluate(()=>goNext());assert.equal(await p.evaluate(()=>I('Dev').alive&&!I('Dev').bluff),true);
// The Devil picks the moment: locked in round 1, gone once the vote opens, still there in round 3, and only once
p=await start();const canClick=()=>p.getByRole('button',{name:'Offer the deal'}).count();assert.equal(await canClick(),0);assert((await p.textContent('#app')).includes('Unlocks in round 2'));
await p.evaluate(m=>{quiet();votes(m);goNext()},all('Gus'));await clear(p);assert.equal(await canClick(),1);assert.equal(await p.evaluate(()=>viewFor(G,I('Dev').id).deal),undefined,'phones must not hint at it');await p.screenshot({path:'test/shots/offer-step.png'});
await p.evaluate(m=>{quiet();votes(m)},all('Gus'));await clear(p);assert.equal(await canClick(),0,'too late this round');await p.evaluate(()=>goNext());await clear(p);assert.equal(await canClick(),1);await press(p,'Offer the deal');await p.waitForTimeout(450);assert((await p.textContent('#flash')).includes('The Devil has an offer'));await clear(p);
assert(await p.getByRole('button',{name:'Ask everyone who the mafia is'}).isDisabled());await p.evaluate(()=>{act(I('Dev'),{t:'deal'});G.deal.until=Date.now()-1});await p.waitForFunction(()=>G.deal.state==='taken');assert(await p.evaluate(()=>G.deal.by===I('Dev').id&&G.deal.due>=3&&G.deal.due<=4));assert.equal(await canClick(),0);
p=await start();await p.evaluate(m=>{for(let i=0;i<3;i++){quiet();votes(m);goNext()}},all('Gus'));await clear(p);assert.equal(await canClick(),0,'gone by round 4');
// Nobody dares: a mafia gets it when the vote opens, and no phone says who
p=await start();await p.evaluate(m=>{quiet();votes(m);nextOffer();quiet();ask()},all('Gus'));assert.equal(await p.evaluate(()=>G.deal.state+G.players.filter(q=>q.deal).map(q=>q.role)),'ownmafia');
for(const n of ['Cara','Dev','Eve']){await phone(p,n);assert((await dev(p)).includes('The deal is taken'))}
await p.evaluate(()=>{for(const q of alive(G))act(q,{t:'vote',target:alive(G).find(x=>x!==q).id,ballot:G.open.id});goNext()});assert(!(await p.evaluate(()=>G.deal&&G.deal.state==='open')),'offered twice');
// The detective: a private file with a mafia in it, a double vote, and a new file once that mafia is gone
p=await start();await phone(p,'Eve');assert(!(await dev(p)).includes('case file'),'file shows without the role');await press(p,'Show my role');assert((await dev(p)).includes('Your case file'));await snap(p,'detective-file');
assert(await p.evaluate(()=>G.file.length===4&&G.file.some(x=>byId(G,x).role==='mafia')&&!G.file.includes(I('Eve').id)));for(const n of ['Asha','Cara'])assert(!(await p.evaluate(n=>'file' in viewFor(G,I(n).id),n)));
await p.evaluate(()=>{quiet();ask();for(const q of alive(G))act(q,{t:'vote',target:(q.name==='Eve'?I('Dev'):q.name==='Gus'?I('Cara'):I('Gus')).id,ballot:G.open.id})});assert((await p.evaluate(()=>G.log.find(e=>e.kind==='vote').text)).includes('Dev 2'));
await p.evaluate(()=>{G.file=[I('Ben').id,I('Cara').id,I('Dev').id];voteOut(I('Ben').id);goNext()});assert(await p.evaluate(()=>G.file.includes(I('Asha').id)&&!G.file.includes(I('Ben').id)),'no new file');
// The last mafia wears it: the game goes on through a night with no mafia
p=await start();await p.evaluate(m=>{quiet();votes(m);voteOut(I('Ben').id);goNext();I('Asha').deal=true;voteOut(I('Asha').id)},all('Gus'));assert.equal(await p.evaluate(()=>G.phase),'play');assert((await p.textContent('#flash')).includes('My mafia still remains'));await clear(p);
await press(p,'Record the night');await p.waitForSelector('text=No mafia are alive');for(const r of await p.locator('.pick').all())await r.getByRole('button',{name:'Nobody',exact:true}).click();await press(p,'Record the night');await clear(p);
await p.evaluate(()=>{votes({});goNext();quiet();votes({})});assert.equal(await p.evaluate(()=>I('Asha').alive&&G.phase),'play');await p.screenshot({path:'test/shots/deal-last.png'});await p.evaluate(()=>voteOut(I('Asha').id));assert.equal(await p.evaluate(()=>G.winner),'town');
assert.deepEqual(errs,[]);console.log('Deal and detective rules pass');process.exit(0)})().catch(e=>{console.error(e);process.exit(1)});
