// ===== v72: next-milestone preview, Feature order, mis-synergy warnings =====
const FIVE_TILE=k=>CMB[k]&&(CMB[k].p==='L5'||String(CMB[k].p).split('').reduce((a,d)=>a+(+d||0),0)===5);
const FN=id=>`${FEAT[id].i} ${FEAT[id].n}`;
// Feature × Feature clashes: [group A, group B, text]
const CLASH_FF=[
  [['burnout'],['pizza','churn'],(a,b)=>`${FN(a)} is ×0.75 after your 2nd sprint, and ${FN(b)} adds sprints: more of them get the penalty.`],
  [['smallteam','earlyaccess','kanban'],['raytracing','cutcontent','crosstrain','assetstore','herodev','fireworks'],(a,b)=>`${FN(a)} rewards short sprints, ${FN(b)} rewards long ones.`],
  [['doublejump'],['sequel','herodev','release','fanbase','openoffice','charartist','leveldesigner','signature','chain','fireworks'],(a,b)=>`${FN(a)} pays when you don't ship a ★5, ${FN(b)} pays when you do.`],
  [['overflow'],['sequel','chain','fireworks','fanbase','herodev'],(a,b)=>`${FN(a)} pays for stars that don't pop, ${FN(b)} wants pops.`],
  [['refactor'],['raytracing','cutcontent'],(a,b)=>`${FN(a)} resets on 5 different / 5 the same, the combos ${FN(b)} wants.`],
  [['scope'],['pizza','churn'],(a,b)=>`${FN(a)} removes a sprint and ${FN(b)} adds one back: they cancel out.`]];
// upcoming rule → Features it hurts
const CLASH_RULE={maxLen6:['raytracing','cutcontent','crosstrain','herodev','assetstore'],noSmall:['earlyaccess'],noAll:['raytracing','cutcontent'],noBig5:['raytracing','cutcontent'],
  halfCode:['copypaste'],halfArt:['lensflare','placeholder'],halfShip:['release','herodev'],bigHalf:['raytracing','cutcontent','crosstrain','assetstore'],noRepeat:['trilogy','twofer','smallteam'],minusWire:['pizza']};
function nextInfo(R){const m=mileOf(R),bk=bossOf(R);const rules=msRules(R);let fr=[];try{fr=frozenOf(R)}catch(e){}
  return {m,boss:m.boss?PUBLISHERS[bk].boss:null,rules,frozen:fr,target:goalOf(R),sprints:m.wires-(m.boss&&stk(R)>=3?1:0)+(R.hqSprint>=2||m.boss&&R.hqSprint?1:0)}}
// all warnings for a set of Feature ids (optionally with one candidate being considered)
function clashes(R,ids,cand){const out=[],has=id=>ids.includes(id);const nx=nextInfo(R);
  for(const [A,B,tx] of CLASH_FF)for(const a of A)for(const b of B)if(has(a)&&has(b)&&(!cand||cand===a||cand===b))out.push({ids:[a,b],t:tx(a,b)});
  for(const r of nx.rules){const hit=(CLASH_RULE[r]||[]).filter(has).filter(id=>!cand||id===cand);hit.forEach(id=>out.push({ids:[id],t:`Next milestone: “${RULES[r].t}”. That hurts ${FN(id)}.`,next:1}));
    if(r==='maxLen6'&&!cand){const p=Object.keys(R.clv||{}).filter(k=>R.clv[k]>0&&FIVE_TILE(k));if(p.length)out.push({ids:[],t:`Next milestone: 4 tiles max, so your Patches on ${p.map(k=>CMB[k].n).join(', ')} won't fire.`,next:1})}}
  if(nx.rules.includes('lockFirst')&&ids.length&&!cand)out.push({ids:[ids[0]],t:`Next milestone switches off your first Feature: ${FN(ids[0])}. Tap a Feature and move a weaker one to the first slot.`,next:1});
  if(!cand)nx.frozen.forEach(uid=>{const f=R.feats.find(x=>x.uid===uid);if(f)out.push({ids:[f.id],t:`❄️ Next milestone freezes ${FN(f.id)}.`,next:1})});
  if(cand&&nx.m.boss&&CLASH_RULE.maxLen6.includes(cand)&&nx.rules.includes('maxLen6'))0;
  return out}
const clashOf=(R,id)=>clashes(R,R.feats.map(f=>f.id)).filter(c=>c.ids.includes(id));
const candClash=(R,id)=>clashes(R,R.feats.map(f=>f.id).concat([id]),id);
function nextPanel(R){const nx=nextInfo(R),W=clashes(R,R.feats.map(f=>f.id));
  const rl=nx.rules.map(r=>`<span>⚖️ ${RULES[r].t}</span>`).join('');
  return `<div class="st-next${nx.boss?' boss':''}" onclick="nextSheet()"><div><b>📋 Next: ${nx.m.n}</b>${nx.boss?` · 👑 ${nx.boss.n}`:''} · 🎯${fmt(nx.target)} · ${nx.sprints}🚀</div>${rl?`<div class="nr">${rl}</div>`:'<div class="nr"><span>✅ No publisher rules</span></div>'}${W.length?`<div class="nw">⚠️ ${W.length} clash${W.length>1?'es':''} with your build · tap to see</div>`:''}</div>`}
function nextSheet(){const R=RN,nx=nextInfo(R),W=clashes(R,R.feats.map(f=>f.id));sheet(`<div class="sh-t">📋 Next: ${nx.m.n}</div><p class="sh-why">${nx.boss?`👑 Boss: ${nx.boss.i} ${nx.boss.n} · `:''}🎯 ${fmt(nx.target)} in ${nx.sprints} 🚀</p>${nx.rules.length?`<div class="rl">${nx.rules.map(r=>`<span>⚖️ ${RULES[r].t}</span>`).join('')}</div>`:'<p class="sh-why">No publisher rules.</p>'}${W.length?W.map(w=>`<p class="sh-warn">⚠️ ${w.t}</p>`).join(''):'<p class="sh-why">✅ No clashes with your Features.</p>'}<button class="opt go" onclick="closeSheet()"><b>Got it</b></button>`)}
function moveFeat(uid,d){const a=RN.feats,i=a.findIndex(f=>f.uid===uid),j=i+d;if(i<0||j<0||j>=a.length)return;[a[i],a[j]]=[a[j],a[i]];SFX.ui&&SFX.ui();saveRun(RN,'studio');studioScreen();ownInfo(uid)}

// ---- bench UI ----
function benchRow(R){const B=R.bench||[];if(!B.length&&R.feats.length<featSlots(R))return '';
  const cells=Array.from({length:BENCH_MAX},(_,i)=>{const f=B[i];if(!f)return `<div class="jk bn empty"><span class="ji">+</span></div>`;const F=FEAT[f.id],tg=featTag(f.id);return `<div class="jk bn" style="--rc:${TIERC[F.t]}" onclick="benchInfo('${f.uid}')">${f.lv>1?'<em>★</em>':''}<span class="ji">${F.i}</span><span class="tag ${tg[1]}">${tg[0]}</span></div>`}).join('');
  return `<div class="st-bench"><small>BENCH ${B.length}/${BENCH_MAX}<br><i>off · swap in for free</i></small><div class="sg" style="grid-template-columns:repeat(${BENCH_MAX},minmax(0,1fr))">${cells}</div></div>`}
function benchInfo(uid){const R=RN,f=(R.bench||[]).find(x=>x.uid===uid),F=FEAT[f.id];const W=candClash(R,f.id);const full=R.feats.length>=featSlots(R);
  sheet(`<div class="sh-t">${F.i} ${F.n}${f.lv>1?' ★':''} <small>· on the bench</small></div><p class="sh-why" style="font-size:16px">${perk(f.id,f.lv).d}</p>${W.map(w=>`<p class="sh-warn">⚠️ ${w.t}</p>`).join('')}
  ${full?`<p class="sh-why"><b>Swap it in for:</b></p>${R.feats.map(a=>`<button class="opt" onclick="benchSwap('${uid}','${a.uid}')"><b>⇄ ${FEAT[a.id].i} ${FEAT[a.id].n}${a.lv>1?' ★':''}</b><span>${perk(a.id,a.lv).d}</span></button>`).join('')}`:`<button class="opt go" onclick="benchSwap('${uid}')"><b>⬆ Put it in a slot</b></button>`}
  <button class="opt" onclick="closeSheet();sellBench(RN,'${uid}');SFX.sell&&SFX.sell();saveRun(RN,'studio');studioScreen()"><b>✕ Sell</b><span>+💰1</span></button><button class="opt" onclick="closeSheet()"><b>Keep on bench</b></button>`)}
function benchSwap(uid,sw){if(!unbench(RN,uid,sw))return toast('No free slot',1500);if(typeof rlEv==='function')rlEv('swapIn',(FEAT[(RN.feats.find(f=>f.uid===uid)||{}).id]||{}).n||'');SFX.buy&&SFX.buy();closeSheet();saveRun(RN,'studio');studioScreen();toast('⇄ Swapped. The other one waits on the bench.',1800)}
function benchGo(uid){const why=benchOk(RN,uid);if(why)return toast(why,2000);benchFeat(RN,uid);if(typeof rlEv==='function')rlEv('bench',uid);SFX.sell&&SFX.sell();closeSheet();saveRun(RN,'studio');studioScreen()}
