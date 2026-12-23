// ===== v81: tile tooltips. Tap (or hold) any tile or hazard to see what it does; mouse hover on desktop =====
function tipHTML(x,y){const c=at(S,x,y),j=idx(S,x,y),cr=S.crack&&S.crack.has(j);const L=[];
  if(c&&BLOCK[c.k]){const B=BLOCK[c.k];L.push(`<b>${B.i} ${B.n}</b>`,B.txt);
    if(c.k==='bug')L.push('🧹 <b>Remove:</b> end a sprint next to it, or use a 💥 Crunch tile beside it.');
    if(c.k==='burn')L.push('🧹 <b>Remove:</b> wait 3 sprints, or a 💥 Crunch tile beside it.');
    if(c.k==='hole')L.push('Permanent for this milestone.');return L.join('<br>')}
  if(isTile(c)){const K=KINDS[c.k];L.push(`<b>${c.hack?'🕵️ Hacked ★?':K.i+' '+K.n+' ★'+c.lv}</b>`);
    if(c.hack)L.push('Links to <b>anything</b>. 🎲 Its effect is a surprise on release: 🎰×2 · 💾×1.5 · 💰+2 · 🦠×0.5 · 🔒×0.75.');
    if(c.t&&TTYPE[c.t])L.push(`${TTYPE[c.t].i} <b>${TTYPE[c.t].n}</b>: ${TTYPE[c.t].d}.`);
    if(c.silo)L.push('🔒 <b>Silo</b>: only links to its own colour. 💥 Crunch clears it.');
    if(c.lv>=MAXLV)L.push(`★${c.lv} <b>finished</b>: put it in a sprint to ship it for +10 Points and +1 Synergy.`);
    else if(!c.hack&&!c.t&&!c.silo)L.push(`Links to: same colour (${K.i}), same ★${c.lv}${S.stairs!==false?`, or ★${Math.max(1,c.lv-1)===c.lv?'':c.lv-1+'/'}${c.lv+1}`:''}.`);}
  else if(!cr)return '';
  if(cr)L.push('⚠️ <b>Cracked floor</b>: sprinting over it breaks the cell for good 🚧. 💥 Crunch repairs it.');
  return L.join('<br>')}
let TIP_T=null;
function showTip(x,y,ms){const h=tipHTML(x,y);if(!h)return hideTip();let t=$('tip');if(!t){t=document.createElement('div');t.id='tip';document.body.appendChild(t)}t.innerHTML=h;t.style.display='block';
  const el=document.querySelector(`#board .c[data-x="${x}"][data-y="${y}"]`);if(!el)return;const r=el.getBoundingClientRect(),tw=t.offsetWidth,th=t.offsetHeight;
  let left=Math.max(6,Math.min(innerWidth-tw-6,r.left+r.width/2-tw/2)),top=r.top-th-10;if(top<6)top=r.bottom+10;t.style.left=left+'px';t.style.top=top+'px';
  clearTimeout(TIP_T);if(ms)TIP_T=setTimeout(hideTip,ms)}
function hideTip(){clearTimeout(TIP_T);const t=$('tip');if(t)t.style.display='none'}
function tipsInit(){const b=$('board');if(!b||b._tips)return;b._tips=1;let hold=null,start=null;
  b.addEventListener('pointerdown',ev=>{const p=cellFrom(ev);hideTip();if(!p||SKILL)return;start={p,t:Date.now()};const c=at(S,...p);
    if(!isTile(c)){showTip(p[0],p[1],3200);return}clearTimeout(hold);hold=setTimeout(()=>{if(DRW&&DRW.path.length===1)showTip(p[0],p[1])},450)},true);
  b.addEventListener('pointermove',ev=>{const p=cellFrom(ev);if(DRW&&DRW.path.length>1){clearTimeout(hold);hideTip();return}
    if(!DRW&&ev.pointerType==='mouse'&&p){if(!b._hv||b._hv+''!==p+''){b._hv=p;showTip(p[0],p[1])}}},true);
  b.addEventListener('pointerleave',()=>{b._hv=null;if(!DRW)hideTip()});
  b.addEventListener('pointerup',ev=>{clearTimeout(hold);const s=start;start=null;if(!s)return;const p=s.p,c=at(S,...p);
    // a quick tap on a single tile explains it
    if(isTile(c)&&Date.now()-s.t<450&&(!DRW||DRW.path.length===1))setTimeout(()=>{if(!busy)showTip(p[0],p[1],3200)},20);else if(isTile(c))setTimeout(hideTip,1200)},true)}
