const E=require('../src/engine.js'),R=Math.random,pick=a=>a[Math.floor(R()*a.length)];
const wp=(a,w)=>{let t=w.reduce((x,y)=>x+y),r=R()*t;for(let i=0;i<a.length;i++)if((r-=w[i])<0)return a[i];return a[a.length-1]};
for(const [n,m] of [[8,2],[12,3]]){const A={};let town=0,N=6000,rs=0;
for(let k=0;k<N;k++){const g={phase:'play',round:1,players:[]};
for(let i=0;i<n;i++)g.players.push({id:'p'+i,name:'p'+i,alive:true,score:50,inbox:[],role:i<m?'mafia':i==m?'doctor':i==m+1?'worker':i==m+2?'detective':'villager'});
E.newRound(g);let w=null;
while(!w){const al=()=>E.alive(g),has=r=>al().some(p=>p.role==r);
const d=has('doctor')?pick(al()).id:null,wk=has('worker')?pick(al().filter(p=>p.role!='worker')).id:null;
E.resolveNight(g,{killer:pick(al().filter(p=>p.role=='mafia')).id,target:pick(al().filter(p=>p.role!='mafia')).id,doctor:d,worker:wk});
if(w=E.winner(g))break;
for(let b=0;b<2;b++){E.openBallot(g);for(const p of al()){const o=al().filter(q=>q!=p);E.castVote(g,p.id,wp(o,o.map(q=>q.role!='mafia'?1:p.role=='mafia'?.25:1.6+.2*(g.round-1))).id,g.open.id)}}
const c={};g.ballots.forEach(b=>Object.values(b.votes).forEach(v=>c[v]=(c[v]||0)+1));const mx=Math.max(...Object.values(c));
E.kill(g,pick(Object.keys(c).filter(x=>c[x]==mx)));if(w=E.winner(g))break;
const r=g.round;E.nextRound(g);const P=al().filter(p=>p.role=='mafia'),Q=al().filter(p=>p.role!='mafia');let s=0;P.forEach(a=>Q.forEach(b=>s+=a.score>b.score?1:a.score==b.score?.5:0));(A[r]=A[r]||[0,0]);A[r][0]+=s/(P.length*Q.length);A[r][1]++}
if(w=='town')town++;rs+=g.round}
console.log(n,m,'town wins',(town/N).toFixed(2),'rounds',(rs/N).toFixed(1),Object.entries(A).map(([r,a])=>r+':'+(a[0]/a[1]).toFixed(2)+'(n'+a[1]+')').join(' '))}
