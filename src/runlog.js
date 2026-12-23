// ===== 📋 Run log: records each run so it can be pasted to Claude for analysis =====
const RLOG_MAX=30,RLOG_V='v82';
function rlOn(){return typeof RN!=='undefined'&&RN&&!(typeof BOT!=='undefined'&&BOT.on)&&MODE!=="lesson"}
function rl(){if(!RN.lg)RN.lg={t0:Date.now(),ms:[],sp:[],ev:[]};return RN.lg}
function rlEv(...a){if(!rlOn())return;rl().ev.push([RN.stage+'.'+RN.mi,...a,RN.cash])}
// sprints
{const _c=commit;commit=async function(path,ev){if(rlOn()&&S&&ev&&ev.ok&&MODE==='run'){const L=rl();L.sp.push([RN.stage+'.'+RN.mi,ev.ck,Math.round(ev.score),path.length,(ev.f&&ev.f.shipped||[]).length,(ev.f&&ev.f.bursts||[]).length,Math.round(S.score),S.target])}return _c.apply(this,arguments)}}
// shop + skills
const RL_WRAP={finishBuild:(R,id)=>['feature',id],scrap:(R,uid)=>{const f=R.feats.find(x=>x.uid===uid);return ['scrap',f&&f.id]},finishPolish:(R,uid)=>{const f=R.feats.find(x=>x.uid===uid);return ['polish',f&&f.id]},
  hire:(R,k)=>['hire',k],buyPatch:R=>['patch',R.shop&&R.shop.patch],reroll:()=>['reroll'],buyBacklog:(R,i)=>{const o=R.shop&&R.shop.bl&&R.shop.bl[i];return ['tile',o?`${o.t||''}${o.k}★${o.lv}×${o.n}`:'?']},cutBacklog:(R,bid)=>['cut',bid],
  reorg:M=>M===S?['reorg']:null,shipEarly:M=>M===S?['shipEarly']:null,useSkill:(M,k)=>M===S?['skill',k]:null};
for(const [fn,desc] of Object.entries(RL_WRAP)){const orig=globalThis[fn]||eval(fn);const w=function(...a){let d=null;try{if(rlOn())d=desc(...a)}catch(e){}const r=orig.apply(this,a);if(d&&r!==false)rlEv(...d);return r};try{eval(fn+'=w')}catch(e){}}
// milestones
{const _m=milestoneOver;milestoneOver=function(){if(rlOn()&&MODE==='run'&&S&&!S._lg){S._lg=1;const fr=S.frozen?S.feats.filter(f=>S.frozen.has(f.uid)).map(f=>f.id):[];
  rl().ms.push({at:RN.stage+'.'+RN.mi,name:S.name,boss:S.boss?(S.boss.n||bossOf(RN)):null,pub:RN.pub,rules:S.rules||[],frozen:fr,score:Math.round(S.score),target:S.target,won:S.score>=S.target,sprintsLeft:S.wires,reorgsLeft:S.reorgs,cash:RN.cash,feats:(()=>{const fs=RN.feats.map(f=>f.id+(f.lv>1?'+':'')).join(',');const L=rl();const ch=fs!==L._lf;L._lf=fs;return ch?fs:'='})(),dirs:RN.dirs.map(d=>d.k+d.lv).join(',')})}return _m.apply(this,arguments)}}
// run end
{const _r=runOver;runOver=function(){if(rlOn()&&RN.done&&!RN._logged){RN._logged=1;const L=rl();
  const e={v:RLOG_V,d:Date.now(),min:Math.round((Date.now()-L.t0)/60000),won:!!RN.won,stage:RN.stage,crunch:RN.stake||0,total:Math.round(RN.total||0),best:Math.round(RN.best||0),
    hq:{...(META.hq||{})},lib:(META.lib||[]).length,runNo:META.runs||0,feats:RN.feats.map(f=>f.id+(f.lv>1?'+':'')),dirs:RN.dirs.map(d=>d.k+d.lv),bought:(RN.bought||[]).length,
    ms:L.ms,sp:L.sp,ev:L.ev,key:'sp=[stage.milestone,combo,score,tiles,shipped★5,pops,milestoneScoreBefore,target]; ev=[stage.milestone,action,detail,cashAfter]; feats "=" means unchanged'};
  META.runLog=(META.runLog||[]).concat([e]).slice(-RLOG_MAX);saveMeta()}return _r.apply(this,arguments)}}
function rlCopy(){const L=META.runLog||[];if(!L.length){toast('No runs logged yet. Finish a run first.',2200);return}
  const L10=L.slice(-10);const txt='SHIPIT_RUNLOG '+JSON.stringify({v:RLOG_V,runs:META.runs||0,wins:META.wins||0,hq:META.hq||{},lib:META.lib||[],log:L10});
  const done=()=>toast(`📋 Copied your last ${L10.length} run${L10.length>1?'s':''}. Paste it to Claude.`,2600);
  const fb=()=>{const t=document.createElement('textarea');t.value=txt;t.style.cssText='position:fixed;top:0;left:0;opacity:0';document.body.appendChild(t);t.focus();t.select();try{document.execCommand('copy');done()}catch(e){toast('Copy failed',2000)}t.remove()};
  try{navigator.clipboard.writeText(txt).then(done,fb)}catch(e){fb()}}
function rlClear(){if(!confirmRL){confirmRL=1;toast('Tap again to clear the run log',1800);setTimeout(()=>confirmRL=0,2500);return}confirmRL=0;META.runLog=[];saveMeta();toast('Run log cleared',1500);recordsScreen()}
let confirmRL=0;
