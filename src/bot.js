// ===== 🤖 BOT RUN (debug only) =====
// Plays the real game through the real UI at human speed so you can watch it think.
// Sprints: it lists every legal sprint, keeps the 6 most promising, plays each one forward
// (greedy) to the end of the milestone on a copy of the board, and picks the best total.
// It also checks whether a Reorg now would beat its best move. Shop: values Features
// (×Synergy > +Synergy > +Points > rules), polishes, hires, buys Patches for combos it uses.
const BOT={on:false,paused:false,speed:1,log:[],stats:{sprints:0,ms:0,reorgs:0,bought:[],combos:{}},step:500};
const bwait=ms=>new Promise(r=>{const t0=Date.now();const tick=()=>{if(!BOT.on)return r();if(BOT.paused)return setTimeout(tick,120);if(Date.now()-t0>=ms/BOT.speed)return r();setTimeout(tick,30)};tick()});
function blog(s,cls){BOT.log.push({s,cls});if(BOT.log.length>60)BOT.log.shift();botPanel()}
function botPanel(){let p=$('botp');if(!BOT.on&&!BOT.done){if(p)p.remove();return}
  if(!p){p=document.createElement('div');p.id='botp';document.body.appendChild(p)}
  const st=RN?`${STAGES[RN.stage].i} ${STAGES[RN.stage].n} · ms ${RN.mi+1} · 💰${RN.cash}${S&&MODE==='run'?' · '+fmt(S.score)+'/'+fmt(S.target):''}`:'';
  p.innerHTML=`<div class="bph"><b>🤖 BOT</b><span>${st}</span><button onclick="BOT.paused=!BOT.paused;botPanel()">${BOT.paused?'▶':'⏸'}</button><button onclick="BOT.speed=BOT.speed>=4?1:BOT.speed*2;botPanel()">${BOT.speed}×</button><button onclick="botStop('Stopped by you')">⏹</button><button onclick="document.getElementById('botp').classList.toggle('min')">▾</button></div><div class="bpl">${BOT.log.slice(-3).map(l=>`<div class="${l.cls||''}">${l.s}</div>`).join('')}</div>`}
function botStop(why){if(!BOT.on&&BOT.done)return;BOT.on=false;BOT.done=true;GHOST=null;DRW=null;
  const s=BOT.stats;blog(`⏹ ${why}`,'bad');botRestore();
  const top=Object.entries(s.combos).sort((a,b)=>b[1]-a[1]).slice(0,4).map(([k,n])=>`${CMB[k]?CMB[k].n:k} ×${n}`).join(', ');
  setTimeout(()=>sheet(`<div class="sh-t">🤖 Bot run over</div><p class="sh-why" style="font-size:17px"><b>${why}</b></p><div class="leg"><span>Reached</span><span>${RN?STAGES[RN.stage].i+' '+STAGES[RN.stage].n+' · milestone '+(RN.mi+1):'–'}</span><span>Milestones shipped</span><span>${s.ms}</span><span>Sprints played</span><span>${s.sprints}</span><span>Reorgs used</span><span>${s.reorgs}</span><span>Most played</span><span>${top||'–'}</span><span>Bought</span><span>${s.bought.slice(-10).join(' ')||'–'}</span></div><button class="opt go" onclick="closeSheet();BOT.done=false;botPanel();titleScreen()"><b>🏠 Back to title</b><span>Your own save, Records and unlocks are untouched</span></button>`,1),300)}
// ---------- search ----------
function bClone(M){const c=Object.assign(Object.create(Object.getPrototypeOf(M)),M);for(const k in M){const v=M[k];if(Array.isArray(v))c[k]=v.map(x=>x&&typeof x==='object'&&!Array.isArray(x)?{...x}:x);else if(v instanceof Set)c[k]=new Set(v);else if(v&&typeof v==='object'&&v.constructor===Object&&k!=='rule'&&k!=='pub')c[k]={...v}}return c}
function bCands(M,K){const out=[],seen=new Set();for(let i=0;i<M.cells.length;i++){if(!isTile(M.cells[i]))continue;let nodes=0;
  (function go(path){if(++nodes>500)return;if(path.length>1){const ev=evalWire(M,path);if(ev&&ev.ok){const key=path.map(p=>p+'').sort().join('|');if(!seen.has(key)){seen.add(key);out.push({h:ev.score+ev.f.bursts.length*40,ev,path:path.slice()})}}}
    if(path.length>=Math.min(M.maxLen,M.size+2))return;const p=path[path.length-1];for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const x=p[0]+dx,y=p[1]+dy;if(!canStep(M,path,x,y))continue;path.push([x,y]);go(path);path.pop()}})([[i%M.W,(i/M.W)|0]])}
  out.sort((a,b)=>b.h-a.h);return {n:out.length,top:out.slice(0,K)}}
function bRoll(M){let g=0;while(!M.done&&M.wires>0&&g++<20){const w=botMove(M);if(!w){if(M.reorgs>0){reorg(M);continue}break}if(!applyWire(M,w))break}return M.score}
function bDecide(){const C=bCands(S,6);let best=null,bv=-1;C.top.forEach(c=>{const M=bClone(S);M.target=1e15;applyWire(M,c.path);c.v=bRoll(M);if(c.v>bv){bv=c.v;best=c}});
  let reorgV=-1;if(S.reorgs>0){const M=bClone(S);M.target=1e15;reorg(M);reorgV=bRoll(M)}return {C,best,bv,reorgV}}
// ---------- playing a milestone ----------
async function botSprint(){if(!BOT.on||!S||S.done)return;
  if(passed(S)&&S.wires>0&&$('shipb')){blog(`📦 Target reached (${fmt(S.score)}/${fmt(S.target)}): shipping early for +💰${2*S.wires}`,'ok');await bwait(700);$('shipb').click();return}
  const d=bDecide();
  if(!d.best){if(S.reorgs>0){blog('🔄 No legal sprint: Reorg');BOT.stats.reorgs++;$('reorgb').click();await bwait(900);return}blog('No moves and no Reorgs left','bad');return}
  blog(`🔍 ${d.C.n} legal sprints · trying the best ${d.C.top.length} forward`);
  // show what it is weighing: flash the top 3 as ghost lines
  for(const c of d.C.top.slice(0,3)){GHOST={pts:c.path,t:0};render();await bwait(260)}GHOST=null;
  if(d.reorgV>d.bv*1.08){blog(`🔄 Reorg looks better (${fmt(d.reorgV)} vs ${fmt(d.bv)} by milestone end)`);BOT.stats.reorgs++;$('reorgb').click();await bwait(900);return}
  const c=d.best;blog(`➡️ ${CMB[c.ev.ck].n}: ${fmt(c.ev.score)} now · ${fmt(d.bv)} projected by the end`);
  // drag it tile by tile at human speed
  for(let i=1;i<=c.path.length;i++){if(!BOT.on)return;DRW={path:c.path.slice(0,i)};render();const ev=i>1?evalWire(S,DRW.path):null;if(ev)preview(ev);SFX.blip&&i>1&&SFX.blip(i-1,(at(S,...c.path[i-1])||{}).k);await bwait(BOT.step)}
  const ev=evalWire(S,c.path);DRW=null;botPanel();BOT.stats.sprints++;BOT.stats.combos[ev.ck]=(BOT.stats.combos[ev.ck]||0)+1;
  await commit(c.path,ev);
  while(busy&&BOT.on)await bwait(150)}
// ---------- the shop ----------
const bVal=id=>{const t=featTag(id)[0],F=FEAT[id];let v=t[0]==='×'?30:t.includes('Synergy')?16:t.includes('Points')?9:4;if(F.t==='rare')v+=5;if(F.t==='legendary')v+=12;if(['horsearmor','churn','burnout','techdebt'].includes(id))v-=12;if(F.grow&&RN.stage>=3)v-=8;return v};
async function botShop(){if(!BOT.on)return;const R=RN;blog(`🛒 Shop with 💰${R.cash}`);await bwait(600);
  for(let pass=0;pass<3&&BOT.on;pass++){let did=false;const sh=R.shop||openShop(R);
    // Features: best value that beats our worst one
    for(const id of sh.feats.slice().sort((a,b)=>bVal(b)-bVal(a))){if(R.cash<buildCost(id))continue;
      if(R.feats.length>=featSlots(R)){const worst=R.feats.slice().sort((a,b)=>bVal(a.id)-bVal(b.id))[0];if(bVal(worst.id)+5>=bVal(id))continue;blog(`♻️ Scrap ${FEAT[worst.id].i} ${FEAT[worst.id].n} for ${FEAT[id].i} ${FEAT[id].n}`);scrap(R,worst.uid)}
      finishBuild(R,id);BOT.stats.bought.push(FEAT[id].i);blog(`🧩 Buy ${FEAT[id].i} ${FEAT[id].n} (${featTag(id)[0]}) for 💰${buildCost(id)}`,'ok');studioScreen();await bwait(700);did=true;break}
    // polish the best Feature
    const pf=R.feats.slice().sort((a,b)=>bVal(b.id)-bVal(a.id)).find(f=>f.lv<2&&!canPolish(R,f.uid));if(!did&&pf&&R.cash>=polishCost(pf.id)+3){finishPolish(R,pf.uid);blog(`✨ Polish ${FEAT[pf.id].i} ${FEAT[pf.id].n}`,'ok');studioScreen();await bwait(600);did=true}
    // hire / promote
    if(!did)for(const k of sh.hires){if(!canHire(R,k)&&R.cash>=hireCost(R,k)+2){const d=dirOf(R,k);hire(R,k);blog(`👥 ${d?'Promote':'Hire'} ${DIRECTORS[k].i} ${dirTitle(k,dirOf(R,k).lv)}`,'ok');studioScreen();await bwait(600);did=true;break}}
    // patch the combo it plays most
    const topC=Object.entries(BOT.stats.combos).sort((a,b)=>b[1]-a[1]).slice(0,3).map(x=>x[0]);if(!did&&sh.patch&&topC.includes(sh.patch)&&R.cash>=patchCost(R)){const k=buyPatch(R);blog(`🩹 Patch ${CMB[k].n} → Lv ${R.clv[k]+1}`,'ok');studioScreen();await bwait(600);did=true}
    // backlog: polished / crunch tiles when rich
    if(!did&&R.cash>=9)(sh.bl||[]).forEach((o,i)=>{if(!did&&o&&o.t&&['polish','crunch'].includes(o.t)&&R.cash>=o.cost+4){buyBacklog(R,i);blog(`📚 Add ${TTYPE[o.t].i} ${TTYPE[o.t].n} ${KINDS[o.k].n} to the Backlog`,'ok');did=true}});
    if(!did&&R.cash>=10&&pass<2){reroll(R);blog('🎲 Reroll the Shop');studioScreen();await bwait(600);did=true}
    if(!did)break}
  await bwait(500);blog(`▶ Next: ${R.feats.map(f=>FEAT[f.id].i).join('')} · 💰${R.cash} left`);const nb=[...document.querySelectorAll('#ov .st-f .opt')].pop();if(nb)nb.click();else nextStep()}
// ---------- main loop: reads the screen and acts ----------
async function botLoop(){let lastMs=-1,lastStage=-1;
  while(BOT.on){await bwait(250);if(!BOT.on)break;
    const sh=$('sheet'),shOpen=sh&&sh.classList.contains('show'),ovEl=$('ov'),ovOpen=ovEl&&ovEl.classList.contains('show');
    if(RN&&RN.done&&!RN.won){botStop(`Failed ${S?S.name:''} at ${STAGES[RN.stage].n}: ${S?fmt(S.score)+' / '+fmt(S.target):''}`);break}
    if(shOpen){const txt=sh.innerText||'';
      if(/MegaCorp shipped|Season .* shipped/.test(txt)){botStop('🌐 Shipped the AAAA game!');break}
      if(/Shipped!/.test(txt)&&S&&S.won){BOT.stats.ms++;blog(`✅ Shipped ${S.name}: ${fmt(S.score)} / ${fmt(S.target)}`,'ok')}
      const b=sh.querySelector('.opt.go')||sh.querySelector('.opt');await bwait(900);if(b){b.click();continue}closeSheet();continue}
    if(ovOpen){const st=ovEl.querySelector('.st-f');if(st){await botShop();continue}
      const b=ovEl.querySelector('.opt.go');if(b){await bwait(700);b.click();continue}
      if(ovEl.querySelector('#ovb h1')&&/Studio closed|Gold shipped|See your run|closed at/i.test(ovEl.innerText)){botStop('Run over');break}
      continue}
    if(MODE==='run'&&S&&!S.done&&!busy){if(RN.stage!==lastStage){lastStage=RN.stage;blog(`🏁 ${STAGES[RN.stage].i} ${STAGES[RN.stage].n} stage`)}
      if(RN.mi!==lastMs){lastMs=RN.mi;blog(`📋 ${S.name}: target ${fmt(S.target)} in ${S.wires} sprints${S.rules.length?' · '+S.rules.map(r=>RULES[r].t).join(' · '):''}`)}
      await botSprint()}}}
function botRestore(){const b=BOT.bk;if(!b)return;BOT.bk=null;try{if(b.save)localStorage.setItem(SAVE_KEY,b.save);else localStorage.removeItem(SAVE_KEY)}catch(e){}const m=JSON.parse(b.meta);Object.keys(META).forEach(k=>delete META[k]);Object.assign(META,m);saveMeta()}
function botRun(){if(BOT.on)return;closeSheet();try{BOT.bk={save:localStorage.getItem(SAVE_KEY),meta:JSON.stringify(META)}}catch(e){BOT.bk=null}BOT.on=true;BOT.done=false;BOT.paused=false;BOT.log=[];BOT.stats={sprints:0,ms:0,reorgs:0,bought:[],combos:{}};
  META.learned=1;META.satire=1;META.shopTip=1;META.goldTip=1;META.hz=Object.fromEntries(Object.keys(HAZ).map(k=>[k,1]));saveMeta();
  blog('🤖 Starting a bot run (0.5 s per tile)');botPanel();newRunGo(1,0);botLoop()}
