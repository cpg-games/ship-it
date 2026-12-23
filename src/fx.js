// ===== FX: pixel particles, screen shake, score roll, confetti =====
const FX=(()=>{let cv=null,g=null,parts=[],raf=0;
  function ensure(){const wrap=document.getElementById('boardwrap');if(!wrap)return false;if(!cv||!wrap.contains(cv)){cv=document.createElement('canvas');cv.id='fxc';wrap.appendChild(cv);g=cv.getContext('2d')}
    const w=wrap.clientWidth,h=wrap.clientHeight;if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}return true}
  function loop(){g.clearRect(0,0,cv.width,cv.height);parts=parts.filter(p=>p.life>0);for(const p of parts){p.x+=p.vx;p.y+=p.vy;p.vy+=p.g;p.vx*=.98;p.life--;const s=p.s*(p.life>8?1:p.life/8);
      g.fillStyle=p.c;g.fillRect(Math.round(p.x/2)*2,Math.round(p.y/2)*2,Math.ceil(s),Math.ceil(s))}
    if(parts.length)raf=requestAnimationFrame(loop);else{raf=0;g.clearRect(0,0,cv.width,cv.height)}}
  function go(){if(!raf)raf=requestAnimationFrame(loop)}
  return {
    // square pixel burst at board coords
    burst(x,y,color,n=14,power=3.2){if(!ensure())return;for(let i=0;i<n;i++){const a=Math.random()*Math.PI*2,v=power*(.4+Math.random());parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-1.2,g:.16,life:22+Math.random()*16|0,s:3+Math.random()*3|0,c:color})}go()},
    // a rising column of coins/sparks
    fountain(x,y,color,n=10){if(!ensure())return;for(let i=0;i<n;i++)parts.push({x:x+(Math.random()-.5)*14,y,vx:(Math.random()-.5)*1.5,vy:-2-Math.random()*3,g:.08,life:30+Math.random()*10|0,s:3,c:color});go()},
    confetti(n=80){if(!ensure())return;const cols=['#ff2a6d','#00e5ff','#ffd319','#39ff14','#b967ff'];for(let i=0;i<n;i++)parts.push({x:Math.random()*cv.width,y:-10-Math.random()*60,vx:(Math.random()-.5)*2,vy:1+Math.random()*2,g:.04,life:70+Math.random()*40|0,s:4+Math.random()*3|0,c:cols[i%5]});go()},
    shake(level){const a=document.getElementById('app');if(!a||level<=0)return;a.classList.remove('shk1','shk2','shk3');void a.offsetWidth;a.classList.add('shk'+Math.min(3,level));setTimeout(()=>a.classList.remove('shk1','shk2','shk3'),420)},
    flash(color){const f=document.createElement('div');f.className='flash';f.style.background=color||'#fff';document.body.appendChild(f);setTimeout(()=>f.remove(),260)},
    glitch(){const a=document.getElementById('app');a.classList.add('glitch');setTimeout(()=>a.classList.remove('glitch'),700)},
    // roll a number element up from a to b
    roll(el,a,b,ms=500){if(!el)return;const t0=performance.now();const step=t=>{const k=Math.min(1,(t-t0)/ms),v=Math.round(a+(b-a)*(1-Math.pow(1-k,3)));el.textContent=fmt(v);if(k<1)requestAnimationFrame(step)};requestAnimationFrame(step)}
  }})();
