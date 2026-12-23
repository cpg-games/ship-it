// ===== Ship It v26: the run =====
// 5 stages: Solo → Indie → AA → AAA → AAAA. Each stage: pick a publisher (the "world"), then Prototype, Alpha, Launch (boss).
// Beat a publisher's Launch → you get its Director (an active skill). Between milestones: the Studio.
const STAGES=[{n:'Solo',i:'🧑‍💻',slots:5},{n:'Indie',i:'🏠',slots:5},{n:'AA',i:'🏢',slots:5},{n:'AAA',i:'🏙️',slots:5},{n:'AAAA',i:'🌐',slots:5}];const PWR_SLOTS=2;
const MILE={proto:{k:'proto',n:'Prototype',i:'🧪',wires:4},slice:{k:'slice',n:'Vertical Slice',i:'🍰',wires:4},alpha:{k:'alpha',n:'Alpha',i:'🅰️',wires:4},beta:{k:'beta',n:'Beta',i:'🅱️',wires:4},gold:{k:'gold',n:'Gold Master',i:'📀',boss:true,wires:5}};
// early stages are shorter: Solo 3 milestones, Indie 4, then the full 5
const STAGE_MILES=[['proto','alpha','gold'],['proto','slice','alpha','gold'],['proto','slice','alpha','beta','gold'],['proto','slice','alpha','beta','gold'],['proto','slice','alpha','beta','gold']].map(a=>a.map(k=>MILE[k]));
const milesOf=st=>STAGE_MILES[st];const MILES=STAGE_MILES[4];
const TARGETS=[{proto:450,alpha:700,gold:1000},{proto:1300,slice:1700,alpha:2200,gold:2800},{proto:3800,slice:5500,alpha:8000,beta:11000,gold:15000},{proto:18000,slice:23000,alpha:29000,beta:36000,gold:44000},{proto:47000,slice:52000,alpha:58000,beta:65000,gold:73000}];const target=(st,mi)=>TARGETS[st][milesOf(st)[mi].k];
const PUBPOOL=['pixel','cozy','bullet','dragon','tapdollar','prestige'];
// hiring = a Director with an active skill (charges per milestone = level). Bosses also hand one over.
const HIRES=Object.keys(DIRECTORS).map(k=>({k,n:DIRECTORS[k].n,i:DIRECTORS[k].i}));const DIR_MAX=3;
const HIRE_MAX=4;/* v39: ranks unlock by beating bosses: Solo boss→hiring, Indie→Leads, AA→Directors, AAA→C-level */
const rankCap=R=>Math.min(HIRE_MAX,(R.bossesBeaten||0)+(R.hqHire?1:0));const RANK_NAME=['','hiring','Leads (level 2)','Directors (level 3)','C-level (level 4)'];
let RNID=1;
let BID=1;const startBacklog=()=>{const b=[];Object.keys(KINDS).forEach(k=>{for(let i=0;i<6;i++)b.push({bid:'b'+(BID++),k,lv:1})});return b};
function applyHQ(R){R.cash+=2*hqLv('budget');for(let i=0;i<hqLv('polish');i++){const ks=Object.keys(KINDS);R.backlog[i*7%R.backlog.length].t='polish'}R.hqReroll=hqLv('reroll')>0;R.hqReorg=hqLv('reorg')>0;R.hqHire=hqLv('hire')>0;R.hqSlot=hqLv('slot');R.hqSprint=hqLv('sprint');R.hqThaw=hqLv('thaw');if(hqLv('patch')){const ks=COMBOS.filter(c=>!c.secret&&c.k!=='solo').map(c=>c.k);const k=ks[seed2(R.seed)%ks.length];R.clv=R.clv||{};R.clv[k]=1;R.hqPatch=k}return R}
const seed2=s=>Math.abs(Math.floor(s*2654435761))%100003;
function newRun(seed){return {backlog:startBacklog(),seed,stage:0,mi:0,pub:'self',pubChoices:null,cash:4,feats:[],dirs:[],hire:{},contracts:[],shop:null,n:0,done:false,won:false,history:[],best:0,total:0}}
const stageOf=R=>STAGES[R.stage];const mileOf=R=>milesOf(R.stage)[R.mi];
const featSlots=R=>stageOf(R).slots+(R.hqSlot&&R.stage>=1?R.hqSlot:0)+R.feats.reduce((a,f)=>a+(perk(f.id,f.lv).slot||0),0);
// no publisher pick: the board is neutral; each stage's Gold Master boss is drawn at random (the last one is always the Critic-in-Chief)
function needPub(R){return false}
let BOSS_POOL=Object.keys(PUBLISHERS).filter(k=>k!=='mega'&&k!=='pivot');
function bossOf(R){if(R.stage===STAGES.length-1)return 'mega';R.bosses=R.bosses||{};if(!R.bosses[R.stage]){const used=Object.values(R.bosses);const pool=(R.stage===3?BOSS_POOL.concat(['pivot']):BOSS_POOL).filter(k=>!used.includes(k));R.bosses[R.stage]=pool[Math.floor(rng(R.seed*31+R.stage*7)()*pool.length)]}return R.bosses[R.stage]}
function pubOptions(R){if(R.stage===STAGES.length-1)return ['mega'];if(!R.pubChoices){const r=rng(R.seed*31+R.stage);R.pubChoices=shuf(PUBPOOL.filter(p=>!R.history.some(h=>h.pub===p)),r).slice(0,3)}return R.pubChoices}
function pickPub(R,p){R.pub=p;R.pubPicked=true;R.pubChoices=null}
/* v42: boss targets scaled by how much each boss's rules cut scoring (measured with feas.js) */
const BOSS_T={pivot:.8,self:.8,pixel:.75,cozy:.95,bullet:.95,dragon:.5,tapdollar:1,prestige:.9,mega:.75};
/* v55 Crunch Levels (our stakes): each win unlocks the next, and every level keeps the ones below it */
const STAKES=[{n:'Standard',i:'☕',d:'The normal game.'},{n:'Overtime',i:'🌙',d:'Non-boss milestones pay no completion bonus.'},{n:'Scope Creep',i:'📈',d:'Targets ×1.25 from Indie on.'},{n:'Tight Deadline',i:'⏰',d:'Gold Masters get 1 fewer sprint.'},{n:'Early Access',i:'🐛',d:'Each stage brings the next stage\'s hazards early.'},{n:'Layoffs',i:'📉',d:'Your team is capped at 2 people.'},{n:'Investor Pressure',i:'💼',d:'Targets ×1.25 again.'},{n:'Live Ops',i:'📡',d:'1 fewer Reorg every milestone.'},{n:'Shareholder Value',i:'🏦',d:'Boss targets ×1.25.'}];
const stk=R=>R.stake||0;const dirMax=R=>stk(R)>=5?2:DIR_MAX;
const seasonX=R=>Math.pow(3,R.season||0);
const goalOf=R=>{const m=mileOf(R);let t=target(R.stage,R.mi)*seasonX(R);if(R.stage>=1&&stk(R)>=2)t*=1.25;if(R.stage>=1&&stk(R)>=6)t*=1.25;if(m.boss&&stk(R)>=8)t*=1.25;if(!m.boss)return t>=1e4?Math.round(t/500)*500:Math.round(t/50)*50;const f=BOSS_T[bossOf(R)]||1;const v=t*f;return v>=1e4?Math.round(v/500)*500:Math.round(v/50)*50};
function frozenOf(R){const n=freezeN(R);if(!n||!R.feats.length)return [];const g=rng(R.seed*53+R.n*17);const sc=R.feats.filter(f=>/Synergy|Points/.test(featTag(f.id)[0]));const x=sc.filter(f=>featTag(f.id)[0][0]==='×');const pool=shuf(x.length?x:sc,g).concat(shuf(sc.filter(f=>!x.includes(f)),g));return pool.slice(0,Math.min(n,Math.max(0,R.feats.length-1))).map(f=>f.uid)}
const FREEZE_N=[0,0,0,1,2];
const freezeN=R=>Math.max(0,(FREEZE_N[R.stage]||0)-(R.hqThaw?1:0));
function milestoneOf(R){const m=mileOf(R);const bk=bossOf(R);return newMilestone({frozen:frozenOf(R),seed:R.seed*977+R.n*131+7,feats:R.feats,hire:R.hire,pub:'self',bossKey:bk,boss:!!m.boss,name:m.n,stage:R.stage,wires:m.wires-(m.boss&&stk(R)>=3?1:0)+(R.hqSprint>=2||m.boss&&R.hqSprint?1:0),reorgs:(stk(R)>=7||(R.mi===0&&R.hqReorg))?2-(stk(R)>=7?1:0)+(R.mi===0&&R.hqReorg?1:0):undefined,target:goalOf(R),cells:R.mi>0?R.cells:null,hz:hzOf(R),clv:R.clv||{},beaten:R.bossesBeaten||0,backlog:R.backlog,capUp:capUpOf(R),rules:msRules(R),holes:STAGE_HOLES[R.stage]})}
function msRules(R){const m=mileOf(R),bk=bossOf(R);return m.boss?stageRules(R,PUBLISHERS[bk].boss.rules):R.stage===0&&R.mi===0?[]:(()=>{const pool=R.stage===0?MS_RULES.filter(k=>!['noAll','minusWire'].includes(k)):MS_RULES;return [pool[(R.seed*13+R.n*7)%pool.length]]})()}
// every milestone (but the very first) comes with one publisher note; bosses bring their full set
const MS_RULES=['noSmall','noRepeat','halfCode','halfArt','halfShip','noAll','minusWire'];
/* v40: hazards by stage. Solo = rules only; each later stage adds one new tile hazard and keeps the old ones at a lower dose */
/* v79: AA+ boards fight back harder: more bugs that spread faster (they block chains), more silos/cracks at AAA, fire at AAAA */
const STAGE_HZ=[{},{bug:2,bugSpread:3},{bug:3,bugSpread:3,hackStart:2,hackEvery:2},{bug:3,bugSpread:3,hackStart:1,hackEvery:3,crack:5,silo:4,siloEvery:2},{bug:3,bugSpread:2,hackStart:1,hackEvery:3,crack:5,silo:3,siloEvery:3,fire:3}];
const HZ_RULE={bugs6:1,bugEach:1,bugEach2:1,demolish:3,burn4:4};
function hzOf(R){const st=Math.min(4,R.stage+(stk(R)>=4?1:0));const h={...STAGE_HZ[st]};const up=Math.floor(R.mi/2);const main=['','bug','hack','silo','fire'][st];if(main==='hack')h.hackStart+=up;else if(main)h[main]=(h[main]||0)+up;return h}
function stageRules(R,rs){return rs.map(k=>HZ_RULE[k]&&R.stage<HZ_RULE[k]?(rs.includes('noRepeat')?'noSmall':'noRepeat'):k)}
// later buildings are in worse shape: broken cells that hold nothing
const STAGE_HOLES=[0,0,0,0,0];
const capUpOf=R=>R.feats.reduce((a,f)=>a+(perk(f.id,f.lv).capUp||0),0)+(R.dirs.some(d=>d.k==='tech'&&d.lv>=4)?1:0);
/* Backlog shop: add work, upgrade work, cut scope */
const BL_T=['polish','crunch','funded','wild'];
function rollBacklog(R,s){const g=rng(R.seed*41+R.n*11+s*7);const KS=Object.keys(KINDS);const o=[];for(let i=0;i<2;i++){const k=KS[Math.floor(g()*KS.length)];const r=g();const TT=BL_T.filter(t=>R.stage>=TYPE_ST[t]&&tileUnlocked(t));o.push(r<.35?{k,n:2,lv:1,cost:3}:r<.6?{k,n:1,lv:2,cost:4}:{k,n:1,lv:1,t:TT[Math.floor(g()*TT.length)],cost:5})}return o}
function buyBacklog(R,i){const sh=R.shop,o=sh&&sh.bl&&sh.bl[i];if(!o)return 'Sold out.';if(R.cash<o.cost)return 'Not enough budget.';R.cash-=o.cost;R.bought=R.bought||[];for(let j=0;j<o.n;j++){R.backlog.push({bid:'b'+(BID++)+'_'+R.n,k:o.k,lv:o.lv,t:o.t});R.bought.push({k:o.k,lv:o.lv,t:o.t})}sh.bl[i]=null;return null}
const cutCost=R=>2+Math.floor(R.stage/2);
function cutBacklog(R,bid){const sh=R.shop;if(sh&&sh.cut)return 'One cut per Shop visit.';if(R.backlog.length<=15)return 'Your Backlog can\'t go below 15 tiles.';if(R.cash<cutCost(R))return 'Not enough budget.';const i=R.backlog.findIndex(b=>b.bid===bid);if(i<0)return 'Not found.';R.cash-=cutCost(R);R.backlog.splice(i,1);if(sh)sh.cut=1;return null}
function afterMilestone(R,M){if(M.burnt&&M.burnt.length)R.backlog=R.backlog.filter(b=>!M.burnt.includes(b.bid));if(M.funded)R.cash+=M.funded;(M.feats||[]).forEach(mf=>{const rf=R.feats.find(x=>x.uid===mf.uid);if(rf&&mf.s!=null)rf.s=mf.s});const P=activeP(M);const pay=[];
  if(M.won){pay.push([M.boss?'Gold Master shipped':M.name+' passed',M.boss?8:(stk(R)>=1?0:4)]);const sc=Math.min(6,Math.floor(2*(M.score/M.target-1)));if(sc>0)pay.push(['⭐ Review Score over target',sc]);if(M.early)pay.push(['🚀 Shipped early (2 per sprint)',2*M.early]);
    const fc=P.reduce((a,p)=>a+(p.cash||0),0);if(fc)pay.push(['🐴 DLC',fc]);if(M.cashGain)pay.push(['🏢 Open Office',M.cashGain]);const interest=Math.min(5,Math.floor(R.cash/5));if(interest)pay.push(['🏦 Interest (1 per 💰5)',interest])}
  const total=pay.reduce((a,l)=>a+l[1],0);R.cash+=total;R.total+=M.score;R.best=Math.max(R.best,M.best);R.history.push({stage:R.stage,mi:R.mi,pub:R.pub,won:M.won,score:M.score,target:M.target});R.n++;R.shop=null;R.stale=0;R.cells=M.cells.map(c=>isTile(c)?{k:c.k,lv:c.lv,t:c.t,bid:c.bid,hack:c.hack,silo:c.silo}:c&&c.k==='hole'?{k:'hole'}:null);/* shelf life: unshipped ★5s go stale to ★4 */
  const rv={pay,total,won:M.won,stale:R.stale};
  if(!M.won){R.done=true;R.won=false;return rv}
  if(M.boss){R.bossesBeaten=(R.bossesBeaten||0)+1;if(R.bossesBeaten<=HIRE_MAX)rv.unlock=R.bossesBeaten;
    if(R.stage===STAGES.length-1){R.done=true;R.won=true;return rv}R.stage++;R.mi=0;rv.stageUp=true;return rv}
  R.mi++;return rv}
const dirCharges=d=>d.lv;
// ---------- the Studio ----------
let FPOOL=Object.keys(FEAT);
const buildCost=id=>({common:4,rare:6,legendary:9}[FEAT[id].t]);
const polishCost=id=>buildCost(id)+3;
const dirOf=(R,k)=>R.dirs.find(d=>d.k===k);const hireCost=(R,k)=>{const d=dirOf(R,k);return (d?8+6*d.lv:9+3*R.dirs.length)+2*R.stage};
function openShop(R){if(!R.backlog)R.backlog=startBacklog();R.backlog.forEach(b=>{if(b.t==='offsite')b.t='wild'});if(!R.shop)R.shop={feats:rollFeats(R,0),hires:rollHires(R,0),contracts:rollContracts(R,0),patch:rollPatch(R,0),bl:rollBacklog(R,0),rolls:0};if(!R.shop.bl)R.shop.bl=rollBacklog(R,0);if(R.shop.patch===undefined)R.shop.patch=rollPatch(R,0);return R.shop}
/* Patches: permanently level up one combo (our Planet cards) */
function rollPatch(R,s){const disc=(typeof META!=='undefined'&&META.cmb)||{};const pool=COMBOS.filter(c=>c.k!=='solo'&&(!c.secret||disc[c.k]));const g=rng(R.seed*31+R.n*7+s*13);return pool[Math.floor(g()*pool.length)].k}
const patchCost=R=>4+R.stage;
function buyPatch(R){const sh=R.shop;if(!sh||!sh.patch)return 'Sold out.';if(R.cash<patchCost(R))return 'Not enough budget.';R.cash-=patchCost(R);R.clv=R.clv||{};R.clv[sh.patch]=(R.clv[sh.patch]||0)+1;const k=sh.patch;sh.patch=null;return k}
/* v48 progression: things only show up once the mechanic they touch exists */
const FEAT_ST={ninetypct:1,ruleofthirds:1,midcore:1,openoffice:1,release:1,chain:1,fireworks:1,techdebt:1,churn:1,horsearmor:1,charartist:1,leveldesigner:1,signature:1,dlc:1,patchnotes:1,fanbase:1,franchise:1,herodev:2,crunch:2,crosstrain:2,cutcontent:2,raytracing:2,remaster:2};
const CON_ST={bugbash:1};const TYPE_ST={polish:0,crunch:0,funded:0,wild:1,offsite:3};
const featSt=id=>FEAT_ST[id]!=null?FEAT_ST[id]:(FEAT[id].t==='legendary'?2:0);
/* v57 meta-progression ------------------------------------------------------------
   Unlocks (Balatro/StS style): a starter set, the rest unlock from lifetime stats.
   Studio HQ (Hades Mirror style): Reputation buys capped permanent upgrades. */
const MSTAT=k=>{if(typeof META==='undefined')return 1e9;const s=META.st||{};return k==='stage'?((META.far&&META.far.stage)||0):k==='wins'?(META.wins||0):k==='combos'?Object.keys(META.cmb||{}).length:k==='runs'?(META.runs||0):(s[k]||0)};
const UNL_TXT={ms:n=>`Ship ${n} milestones (all runs)`,ship5:n=>`Ship ${n} ★5 tiles (all runs)`,combos:n=>`Discover ${n} combos`,stage:n=>`Reach ${['Solo','Indie','AA','AAA','AAAA'][n]}`,wins:n=>`Win ${n} run${n>1?'s':''}`,runs:n=>`Play ${n} runs`};
const UNL={};(()=>{const L=[['liveservice','ms',3],['refactor','ms',6],['smallteam','ms',9],['trilogy','ms',12],['sequel','ms',16],['bullettime','ms',20],['assetstore','ms',25],
  ['patchnotes','ship5',5],['ruleofthirds','ship5',10],['midcore','combos',8],['chain','ship5',20],['fireworks','ship5',30],['release','ship5',45],['charartist','combos',10],['leveldesigner','combos',12],['signature','combos',14],['techdebt','runs',3],['dlc','stage',2],
  ['fanbase','stage',2],['franchise','stage',3],['crosstrain','stage',3],['crunch','runs',5],['remaster','stage',3],['cutcontent','stage',4],['raytracing','wins',1],['herodev','wins',2],['notabug','wins',3]];L.forEach(([id,k,n])=>{if(FEAT[id])UNL[id]={k,n}})})();
const TILE_UNL={crunch:{k:'runs',n:2},funded:{k:'ship5',n:10},wild:{k:'stage',n:2}};
const isUnlocked=id=>{if(typeof META!=='undefined'&&META.unlockAll)return true;const u=UNL[id];return !u||MSTAT(u.k)>=u.n};
const unlockTxt=id=>{const u=UNL[id];return u?UNL_TXT[u.k](u.n):''};
const tileUnlocked=t=>{const u=TILE_UNL[t];return !u||MSTAT(u.k)>=u.n};
const HQ=[{id:'budget',i:'💰',n:'Seed Funding',d:l=>`Start runs with +💰${2*l}`,max:3,cost:[5,10,18]},
  {id:'polish',i:'✨',n:'Style Guide',d:l=>`Start with ${l} ✨ Gold-Plated tile${l>1?'s':''} in your Backlog`,max:2,cost:[8,16]},
  {id:'reroll',i:'🎲',n:'Market Research',d:()=>'First Shop reroll each visit is free',max:1,cost:[12]},
  {id:'reorg',i:'🔄',n:'Agile Coach',d:()=>'+1 Reorg on the first milestone of each stage',max:1,cost:[14]},
  {id:'patch',i:'🩹',n:'Tech Blog',d:()=>'Start each run with a random combo at Lv 2',max:1,cost:[18]},
  {id:'hire',i:'👥',n:'Recruiter',d:()=>'Hiring unlocks one boss earlier (from the start)',max:1,cost:[25]},
  {id:'slot',i:'🧩',n:'Bigger Office',d:l=>`+${l} Feature slot${l>1?'s':''} from Indie on`,max:2,cost:[20,35]},
  {id:'sprint',i:'⏳',n:'Deadline Extension',d:l=>l>1?'+1 sprint on every milestone':'+1 sprint on every Gold Master',max:2,cost:[25,45]},
  {id:'thaw',i:'🤝',n:'Publisher Relations',d:()=>'AAA and AAAA publishers freeze 1 fewer Feature',max:1,cost:[30]}];
const hqLv=id=>(typeof META!=='undefined'&&META.hq&&META.hq[id])||0;
const repFor=R=>{const ms=R.history.filter(h=>h.won).length;return ms+3*R.stage+(R.won?10:0)+(R.stake||0)*2+(R.season||0)*3};
function rollFeats(R,n){const r=rng(R.seed*19+R.n*5+n*101);const pool=shuf(FPOOL.filter(id=>!R.feats.some(f=>f.id===id)&&!(R.bench||[]).some(f=>f.id===id)&&R.stage>=featSt(id)&&isUnlocked(id)),r);
  if(typeof META!=='undefined'&&META.fresh&&META.fresh.length){const fr=META.fresh.find(id=>pool.includes(id));if(fr){META.fresh=META.fresh.filter(x=>x!==fr);return [fr].concat(pool.filter(x=>x!==fr)).slice(0,3)}}return pool.slice(0,3)}
function freshCheck(){if(typeof META==='undefined')return [];const now=FPOOL.filter(id=>UNL[id]&&isUnlocked(id));if(!META.unlSeen){META.unlSeen=now;return []}const seen=new Set(META.unlSeen);const nw=now.filter(id=>!seen.has(id));META.unlSeen=now;META.fresh=(META.fresh||[]).concat(nw);return nw}
function rollHires(R,n){const r=rng(R.seed*23+R.n*3+n*71);return shuf(HIRES.map(h=>h.k).filter(k=>{const d=dirOf(R,k);return d?d.lv<rankCap(R):R.dirs.length<dirMax(R)}),r).slice(0,4)}
function rollContracts(R,n){const r=rng(R.seed*29+R.n*7+n*13);return shuf(Object.keys(CONTRACTS).filter(k=>R.stage>=(CON_ST[k]||0)),r).slice(0,2)}
function reroll(R){const sh=openShop(R);const free=R.hqReroll&&!sh.freeUsed;if(!free&&R.cash<1)return 'Not enough 💰.';if(free)sh.freeUsed=1;else R.cash--;sh.rolls++;sh.feats=rollFeats(R,sh.rolls);sh.hires=rollHires(R,sh.rolls);sh.contracts=rollContracts(R,sh.rolls);sh.patch=rollPatch(R,sh.rolls);sh.bl=rollBacklog(R,sh.rolls);return null}
function canBuild(R,id){if(R.feats.length>=featSlots(R))return `All ${featSlots(R)} Feature slots are full. Scrap one first.`;if(R.cash<buildCost(id))return `Not enough 💰: this costs ${buildCost(id)}.`;return null}
// v76: uids must stay unique across reloads (RNID restarts at 1 after a reload, which made two Features share a uid)
function newUid(R){const used=new Set(R.feats.concat(R.bench||[]).map(f=>f.uid));let u;do{u='f'+(RNID++)+'_'+Math.floor(Math.random()*1e4)}while(used.has(u));return u}
function fixUids(R){const seen=new Set();(R.feats||[]).concat(R.bench||[]).forEach(f=>{if(!f.uid||seen.has(f.uid))f.uid=newUid(R);seen.add(f.uid)})}
function finishBuild(R,id){R.cash-=buildCost(id);R.feats.push({uid:newUid(R),id,lv:1});const sh=openShop(R);sh.feats=sh.feats.filter(x=>x!==id)}
function canPolish(R,uid){const f=R.feats.find(x=>x.uid===uid);if(!f||f.lv>1)return 'Already polished.';return R.cash<polishCost(f.id)?`Not enough 💰: polishing costs ${polishCost(f.id)}.`:null}
function finishPolish(R,uid){const f=R.feats.find(x=>x.uid===uid);R.cash-=polishCost(f.id);f.lv=2}
function canHire(R,k){const d=dirOf(R,k);if(rankCap(R)<1)return 'Beat this stage’s boss to unlock hiring.';if(d&&d.lv>=HIRE_MAX)return 'Max level.';if(d&&d.lv>=rankCap(R))return `Beat the next boss to unlock ${RANK_NAME[d.lv+1]}.`;if(!d&&R.dirs.length>=dirMax(R))return `Your team is full (${dirMax(R)} people).`;return R.cash<hireCost(R,k)?`Not enough 💰: this costs ${hireCost(R,k)}.`:null}
function hire(R,k){R.cash-=hireCost(R,k);const d=dirOf(R,k);if(d)d.lv++;else R.dirs.push({k,lv:1,uses:0});const sh=openShop(R);sh.hires=sh.hires.filter(x=>x!==k)}
function canContract(R,k){if(R.contracts.length>=PWR_SLOTS)return `Contract slots full (${PWR_SLOTS}).`;return R.cash<CONTRACTS[k].cost?`Not enough 💰: this costs ${CONTRACTS[k].cost}.`:null}
function buyContract(R,k){R.cash-=CONTRACTS[k].cost;R.contracts.push(k);const sh=openShop(R);sh.contracts=sh.contracts.filter(x=>x!==k)}
function scrap(R,uid){R.feats=R.feats.filter(f=>f.uid!==uid);R.cash+=1}
// build / polish puzzle: a small board with the same rules
function buildPuzzle_old(R,id,polish){const t=FEAT[id].t,h=polish?1.5:1;return newMilestone({W:5,H:5,seed:R.seed*61+R.n*17+id.length*7+(polish?3:0),feats:[],mode:'puzzle',needDeliv:true,name:(polish?'Polish ':'Build ')+FEAT[id].n,target:Math.round({common:800,rare:1300,legendary:2000}[t]*h),ships:2,merges:4,reorgs:1,fill:16,noGates:true})}
function buildPuzzle(R,id,polish){const t=FEAT[id].t;return newMilestone({W:5,H:5,seed:R.seed*61+R.n*17+id.length*7+(polish?3:0),feats:[],mode:'puzzle',name:(polish?'Polish ':'Build ')+FEAT[id].n,cap:Math.max(2,STAR_CAP[R.stage]),target:{common:40,rare:60,legendary:90}[t]+(polish?20:0),wires:3,reorgs:1,fill:17})}
const SAVE_KEY='shipit_v34_save';
function saveRun(R,where){try{localStorage.setItem(SAVE_KEY,JSON.stringify({R,where}))}catch(e){}}
function loadSave(){try{const s=JSON.parse(localStorage.getItem(SAVE_KEY));return s&&s.R&&s.R.feats?s:null}catch(e){return null}}
function clearSave(){try{localStorage.removeItem(SAVE_KEY)}catch(e){}}

// Asset Library: tiles you buy are kept between runs (best ones, up to the Library size)
const libVal=t=>t.lv*3+({polish:5,crunch:4,wild:4,funded:2}[t.t]||0);
const LIB_MAX=()=>4+4*((typeof META!=='undefined'&&META.hq&&META.hq.library)||0);
function carryIn(R){if(typeof META==='undefined')return;(META.lib||[]).forEach(t=>R.backlog.push({bid:'L'+(BID++)+'_'+R.seed,k:t.k,lv:t.lv,t:t.t,lib:1}))}
function libCands(R){return (META.lib||[]).map(t=>({k:t.k,lv:t.lv,t:t.t,keep:1})).concat((R.bought||[]).map(t=>({k:t.k,lv:t.lv,t:t.t,keep:0})))}
function libSave(C){META.lib=C.filter(t=>t.keep).map(t=>({k:t.k,lv:t.lv,t:t.t})).slice(0,LIB_MAX())}
function carryOut(R){if(typeof META==='undefined')return [];const nw=(R.bought||[]).map(t=>({k:t.k,lv:t.lv,t:t.t}));const all=(META.lib||[]).concat(nw).sort((a,b)=>libVal(b)-libVal(a));META.lib=all.slice(0,LIB_MAX());return nw.filter(t=>META.lib.includes(t))}
HQ.push({id:'library',i:'📚',n:'Asset Library',d:l=>`The Library holds ${4+4*l} tiles you choose to keep between runs`,max:2,cost:[10,22]});

// v78 Feature bench: keep bought Features off-slot and swap them in between milestones (Shop only)
const BENCH_MAX=2;
function benchOk(R,uid){const f=R.feats.find(x=>x.uid===uid);if(!f)return 'Not found';if((R.bench||[]).length>=BENCH_MAX)return `Bench is full (${BENCH_MAX})`;const s=perk(f.id,f.lv).slot||0;if(s&&R.feats.length-1>featSlots(R)-s)return 'Free a slot first: this Feature gives the slot it would leave';return ''}
function benchFeat(R,uid){if(benchOk(R,uid))return false;const i=R.feats.findIndex(x=>x.uid===uid);R.bench=R.bench||[];R.bench.push(R.feats.splice(i,1)[0]);return true}
function unbench(R,uid,swapUid){R.bench=R.bench||[];const j=R.bench.findIndex(x=>x.uid===uid);if(j<0)return false;const b=R.bench[j];
  if(swapUid){const i=R.feats.findIndex(x=>x.uid===swapUid);if(i<0)return false;R.bench[j]=R.feats[i];R.feats[i]=b;return true}
  if(R.feats.length>=featSlots(R))return false;R.bench.splice(j,1);R.feats.push(b);return true}
function sellBench(R,uid){R.bench=(R.bench||[]).filter(f=>f.uid!==uid);R.cash+=1}
