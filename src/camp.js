// Campaign sim: a fresh player profile plays run after run with real meta progression
// (lifetime-stat unlocks, Reputation -> Studio HQ upgrades). Planner bot, dies on a miss.
const fs=require('fs');const src=['common.js','merge.js','run.js'].map(f=>fs.readFileSync(__dirname+'/'+f,'utf8')).join('\n')+'\n'+(process.env.EXTRA?fs.readFileSync(process.env.EXTRA,'utf8'):'');
const g={META:{}};new Function('g','var META=g.META;'+src+';g.A={evalWire,canStep,isTile,featTag,FEAT,featSlots,scrap,canPolish,finishPolish,polishCost,reroll,mileOf,newRun,milestoneOf,afterMilestone,botMove,applyWire,reorg,shipEarly,openShop,buildCost,finishBuild,buyPatch,patchCost,canHire,hire,STAGES,applyHQ,repFor,HQ,hqLv,buyBacklog,carry:typeof carryIn==="function"?carryIn:null,carryOut:typeof carryOut==="function"?carryOut:null,freshCheck}')(g);const A=g.A,META=g.META;
const K=+(process.env.K||5),RUNS=+(process.argv[2]||20),CAMPS=+(process.argv[3]||6);
function cloneM(M){const c=Object.assign(Object.create(Object.getPrototypeOf(M)),M);for(const k in M){const v=M[k];if(Array.isArray(v))c[k]=v.map(x=>x&&typeof x==='object'&&!Array.isArray(x)?{...x}:x);else if(v instanceof Set)c[k]=new Set(v);else if(v&&typeof v==='object'&&v.constructor===Object&&k!=='rule'&&k!=='pub')c[k]={...v}}return c}
function cands(M,K){const out=[];const seen=new Set();for(let i=0;i<M.cells.length;i++){if(!A.isTile(M.cells[i]))continue;let nodes=0;(function go(path){if(++nodes>500)return;if(path.length>1){const ev=A.evalWire(M,path);if(ev&&ev.ok){const key=path.map(p=>p+'').sort().join('|');if(!seen.has(key)){seen.add(key);out.push([ev.score+ev.f.bursts.length*40,path.slice()])}}}if(path.length>=Math.min(M.maxLen,M.size+2))return;const p=path[path.length-1];for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const x=p[0]+dx,y=p[1]+dy;if(!A.canStep(M,path,x,y))continue;path.push([x,y]);go(path);path.pop()}})([[i%M.W,(i/M.W)|0]])}return out.sort((a,b)=>b[0]-a[0]).slice(0,K).map(x=>x[1])}
function greedyEnd(M){let gd=0;while(!M.done&&M.wires>0&&gd++<20){const w=A.botMove(M);if(!w){if(M.reorgs>0){A.reorg(M);continue}break}if(!A.applyWire(M,w))break}return M.score}
const val=id=>{const t=A.featTag(id)[0];return (t[0]==='×'?30:t.includes('Synergy')?16:t.includes('Points')?9:4)+(A.FEAT[id].t==='legendary'?12:A.FEAT[id].t==='rare'?5:0)-(['horsearmor','churn','burnout','techdebt'].includes(id)?40:0)};
function shop(R){for(let pass=0;pass<3;pass++){const sh=A.openShop(R);for(const id of sh.feats.slice().sort((a,b)=>val(b)-val(a))){if(val(id)<0||R.cash<A.buildCost(id))continue;
  if(R.feats.length>=A.featSlots(R)){const worst=R.feats.slice().sort((a,b)=>val(a.id)-val(b.id))[0];if(val(worst.id)+4>=val(id))continue;A.scrap(R,worst.uid)}A.finishBuild(R,id)}
  for(const h of A.openShop(R).hires.slice())if(!A.canHire(R,h))A.hire(R,h);
  for(const f of R.feats.slice().sort((a,b)=>val(b.id)-val(a.id)))if(f.lv<2&&!A.canPolish(R,f.uid)&&R.cash>=A.polishCost(f.id)+2)A.finishPolish(R,f.uid);
  const top=Object.entries(R._ck||{}).sort((a,b)=>b[1]-a[1]).slice(0,3).map(x=>x[0]);if(R.cash>=A.patchCost(R)&&top.includes(A.openShop(R).patch))A.buyPatch(R);
  (A.openShop(R).bl||[]).forEach((o,i)=>{if(o&&((o.t&&o.t!=='funded')||o.lv>=2)&&R.cash>=o.cost+4)A.buyBacklog(R,i)});
  if(R.cash>=8&&!A.reroll(R))continue;break}}
const HQORDER=(process.env.HQO||'budget,library,reorg,slot,sprint,thaw,polish,budget,slot,patch,hire,reroll,library,sprint,budget,polish').split(',');
function spendRep(){for(const id of HQORDER){const h=A.HQ.find(x=>x.id===id);if(!h)continue;const lv=(META.hq||{})[id]||0;if(lv>=h.max)continue;const c=h.cost[lv];if((META.rep||0)>=c){META.rep-=c;META.hq=META.hq||{};META.hq[id]=lv+1;return spendRep()}return}}
const firstWin=[],reachLog=[];
const C0=+(process.env.C0||0);for(let c=C0;c<C0+CAMPS;c++){for(const k in META)delete META[k];Object.assign(META,{st:{},cmb:{},runs:0,wins:0,rep:0,hq:{},far:null});A.freshCheck();let fw=null;const reach=[];
 for(let r=0;r<RUNS;r++){META.runs++;let R=A.applyHQ(A.newRun(1e6*c+r*7919+11));if(A.carry)A.carry(R);let guard=0,dead='';
  while(!R.done&&guard++<40){const M=A.milestoneOf(R);let gd=0;
   while(!M.done&&M.wires>0&&gd++<25){if(M.score>=M.target){A.shipEarly(M);break}const cs=cands(M,K);if(!cs.length){if(M.reorgs>0){A.reorg(M);continue}break}let best=null,bv=-1;for(const p of cs){const C=cloneM(M);C.target=1e15;A.applyWire(C,p);const v=greedyEnd(C);if(v>bv){bv=v;best=p}}
    if(M.reorgs>0){const C=cloneM(M);C.target=1e15;A.reorg(C);if(greedyEnd(C)>bv*1.08){A.reorg(M);continue}}
    const ev=A.applyWire(M,best);if(ev){R._ck=R._ck||{};R._ck[ev.ck]=(R._ck[ev.ck]||0)+1;META.cmb[ev.ck]=1;META.st.ship5=(META.st.ship5||0)+(ev.f.shipped?ev.f.shipped.length:0)}}
   if(!M.done){M.done=true;M.won=M.score>=M.target}const won=M.won;const nm=A.STAGES[R.stage].n+' '+M.name;A.afterMilestone(R,M);if(won)META.st.ms=(META.st.ms||0)+1;
   if(!won){dead=nm+' '+Math.round(100*M.score/M.target)+'%';break}if(R.done)break;shop(R)}
  if(!META.far||R.stage>META.far.stage)META.far={stage:R.stage,ms:R.history.filter(h=>h.won).length};
  const rep=A.repFor(R);META.rep+=rep;if(R.won){META.wins++;if(fw==null)fw=r+1}if(A.carryOut)A.carryOut(R);A.freshCheck();spendRep();
  reach.push(R.won?'WIN':dead);if(process.env.V)console.log('camp',c,'run',r+1,R.won?'WIN':dead,'rep+'+rep,JSON.stringify(META.hq))}
 firstWin.push(fw);reachLog.push(reach);console.log('camp',c,'first win',fw,'| wins',META.wins+'/'+RUNS,'|',reach.join(' · '))}
console.log('FIRST WIN per campaign',JSON.stringify(firstWin));
