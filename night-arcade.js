/* NIGHTSHIFT: short solo skill challenges, shared event deadline. */
(() => {
'use strict';
const games={
 hockey:['Neon Air Hockey','Ziehe deinen Schläger. Schieße zwei Tore gegen die KI oder führe nach 25 Sekunden.'],
 breakout:['Laser Breakout','Bewege den Schläger und zerstöre 12 Blöcke in 30 Sekunden.'],
 snake:['Cyber Snake','Wische oder nutze die Pfeile. Sammle 5 Energiezellen ohne Kollision.'],
 dodge:['Night Racer','Wechsle die Fahrspur und überstehe 20 Sekunden.'],
 target:['Target Rush','Triff 12 bewegliche Leuchtziele innerhalb von 20 Sekunden.'],
 rhythm:['Beat Sync','Tippe, wenn der Ring die Markierung erreicht. Triff 8 von 12 Beats.'],
 pairs:['Holo Pairs','Finde alle sechs Symbolpaare in 30 Sekunden.'],
 maze:['Escape Maze','Steuere durch das Labyrinth zum grünen Ausgang in 30 Sekunden.'],
 hoops:['Sky Hoops','Ziehe am Ball und lass los. Triff drei Körbe in 30 Sekunden.'],
 glutball:['Glutball','Original-Arena mit Spezialfähigkeiten: Besiege den Bot oder führe nach 60 Sekunden.']
};
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const W=320,H=240;
function make(tag,cls,txt){const el=document.createElement(tag);if(cls)el.className=cls;if(txt)el.textContent=txt;return el}
function mount(container,type,remaining,submit){
 const info=games[type];if(!info)return;
 let finished=false,started=false,raf=0,frame=null,receive=null,deadline=performance.now()+Math.max(0,remaining),cleanup=[];
 const wrap=make('div','na-game'),description=make('p','na-desc',info[1]),hud=make('div','na-hud','BEREIT'),start=make('button','btn primary','Spiel starten');
 start.type='button';wrap.append(description,hud,start);container.append(wrap);
 const dispose=()=>{cancelAnimationFrame(raf);if(receive)window.removeEventListener('message',receive);for(const cb of cleanup)cb();if(frame){frame.remove();frame=null}};
 function end(won){if(finished)return;finished=true;dispose();hud.textContent=won?'GESCHAFFT':'NICHT GESCHAFFT';submit(won?0:1)}
 function watch(){if(!wrap.isConnected){dispose();return}if(performance.now()>=deadline){end(false);return}raf=requestAnimationFrame(watch)}
 start.onclick=()=>{
  if(started||finished)return;started=true;start.remove();
  if(type==='glutball'){
   if(deadline-performance.now()<65000){hud.textContent='Zu wenig Zeit für Glutball';end(false);return}
   frame=make('iframe','na-glutball');frame.title='Glutball · Night Arcade';frame.src='./arcade/glutball.html?nightarcade=1';wrap.append(frame);hud.textContent='60 SEKUNDEN AB DUELLSTART';
   receive=e=>{if(e.origin===location.origin&&e.source===frame?.contentWindow&&e.data?.type==='nightshift-glutball-result'&&typeof e.data.won==='boolean')end(e.data.won)};
   window.addEventListener('message',receive);raf=requestAnimationFrame(watch);return;
  }
  const canvas=make('canvas','na-canvas');canvas.width=W;canvas.height=H;canvas.tabIndex=0;canvas.setAttribute('aria-label',info[0]);wrap.append(canvas);const c=canvas.getContext('2d');if(!c){end(false);return}
  const actions=make('div','na-actions');wrap.append(actions);
  let move=()=>{},press=()=>{},release=()=>{},step=()=>{},paint=()=>{},direction=()=>{},score=()=>'',limit=30,wonAtTimeout=()=>false;
  const ball=(x,y,r,color)=>{c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()};
  const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
  const text=(s,x,y,color='#eaf3ff',size=14)=>{c.fillStyle=color;c.font='bold '+size+'px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillText(s,x,y)};
  const line=(x,y,a,b,color='#31455f')=>{c.strokeStyle=color;c.lineWidth=2;c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.stroke()};
  const button=(label,fn)=>{const b=make('button','btn',label);b.type='button';b.onclick=fn;actions.append(b)};
  const dirs=()=>{[['←',-1,0],['↑',0,-1],['↓',0,1],['→',1,0]].forEach(([s,x,y])=>button(s,()=>direction(x,y)))};
  let elapsed=0,prev=performance.now(),pointer=null,origin=null;
  const position=e=>{const r=canvas.getBoundingClientRect();return {x:clamp((e.clientX-r.left)*W/r.width,0,W),y:clamp((e.clientY-r.top)*H/r.height,0,H)}};
  canvas.onpointerdown=e=>{e.preventDefault();if(pointer!==null)return;pointer=e.pointerId;canvas.setPointerCapture(pointer);origin=position(e);press(origin);move(origin)};
  canvas.onpointermove=e=>{if(e.pointerId===pointer||e.pointerType==='mouse'&&pointer===null)move(position(e))};
  canvas.onpointerup=e=>{if(e.pointerId!==pointer)return;const p=position(e);release(p,origin);pointer=null;origin=null};
  canvas.onpointercancel=()=>{pointer=null;origin=null};
  canvas.onkeydown=e=>{const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(d){e.preventDefault();direction(...d)}else if(e.key===' '){e.preventDefault();press({x:W/2,y:H/2})}};
  if(type==='hockey'){
   limit=25;let p={x:160,y:202},ai={x:160,y:38},b={x:160,y:120,vx:110,vy:130},g=0,opp=0;
   move=q=>{p.x=clamp(q.x,17,303);p.y=clamp(q.y,137,223)};
   direction=(x,y)=>move({x:p.x+x*23,y:p.y+y*23});dirs();
   function serve(sign){b={x:160,y:120,vx:(Math.random()-.5)*140,vy:sign*155}}
   function collision(q){const dx=b.x-q.x,dy=b.y-q.y,d=Math.hypot(dx,dy);if(d>=25)return;const nx=d?dx/d:0,ny=d?dy/d:(q===p?-1:1);b.x=q.x+nx*26;b.y=q.y+ny*26;const speed=clamp(Math.hypot(b.vx,b.vy)+25,170,330);b.vx=nx*speed;b.vy=ny*speed;}
   step=dt=>{ai.x+=clamp(b.x-ai.x,-82*dt,82*dt);ai.y=clamp(b.y-24,24,90);b.x+=b.vx*dt;b.y+=b.vy*dt;if(b.x<8||b.x>312){b.x=clamp(b.x,8,312);b.vx*=-1}collision(p);collision(ai);
    if(b.y<8||b.y>232){if(Math.abs(b.x-160)<53){if(b.y<8)g++;else opp++;if(g>=2||opp>=2){end(g>=2);return}serve(b.y<8?1:-1)}else{b.y=clamp(b.y,8,232);b.vy*=-1}}};
   paint=()=>{line(0,120,W,120);rect(107,0,106,5,'#77f5ca');rect(107,235,106,5,'#ff738e');ball(ai.x,ai.y,17,'#ff738e');ball(p.x,p.y,17,'#71d8ff');ball(b.x,b.y,8,'#fff');text(g+' : '+opp,160,119,'#a6b8cf',24)};score=()=>g+' : '+opp;wonAtTimeout=()=>g>opp;
  }else if(type==='breakout'){
   let x=160,b={x:160,y:180,vx:100,vy:-145},lives=3,n=0;const blocks=Array.from({length:24},(_,i)=>({x:10+i%6*50,y:18+Math.floor(i/6)*20,on:true}));
   move=q=>x=clamp(q.x,28,292);direction=a=>move({x:x+a*25});button('←',()=>direction(-1));button('→',()=>direction(1));
   step=dt=>{b.x+=b.vx*dt;b.y+=b.vy*dt;if(b.x<6||b.x>314){b.x=clamp(b.x,6,314);b.vx*=-1}if(b.y<6){b.y=6;b.vy=Math.abs(b.vy)}
    if(b.vy>0&&b.y>=214&&b.y<=226&&Math.abs(b.x-x)<35){b.y=213;b.vy=-Math.abs(b.vy);b.vx=(b.x-x)*5}
    for(const z of blocks)if(z.on&&b.x>z.x-5&&b.x<z.x+49&&b.y>z.y-5&&b.y<z.y+19){z.on=false;b.vy*=-1;if(++n>=12){end(true);return}break}
    if(b.y>246){if(--lives<=0)end(false);else b={x,y:190,vx:90,vy:-150}}};
   paint=()=>{for(const z of blocks)if(z.on)rect(z.x,z.y,44,14,'#5da9f8');rect(x-29,220,58,8,'#9af2bb');ball(b.x,b.y,5,'#fff')};score=()=>n+'/12 · Leben '+lives;
  }else if(type==='snake'){
   let snake=[[8,6],[7,6],[6,6]],d=[1,0],next=d,food=[12,6],tick=0,n=0;
   direction=(x,y)=>{if(x!==-d[0]||y!==-d[1])next=[x,y]};dirs();release=(p,o)=>{const x=p.x-o.x,y=p.y-o.y;if(Math.max(Math.abs(x),Math.abs(y))>10)direction(Math.abs(x)>Math.abs(y)?Math.sign(x):0,Math.abs(y)>=Math.abs(x)?Math.sign(y):0)};
   step=dt=>{tick+=dt;if(tick<.20)return;tick-=.20;d=next;const h=[snake[0][0]+d[0],snake[0][1]+d[1]],eat=h[0]===food[0]&&h[1]===food[1];if(h[0]<0||h[0]>=16||h[1]<0||h[1]>=12||snake.slice(0,eat?undefined:-1).some(z=>z[0]===h[0]&&z[1]===h[1])){end(false);return}snake.unshift(h);if(eat){if(++n===5){end(true);return}do{food=[Math.floor(Math.random()*16),Math.floor(Math.random()*12)]}while(snake.some(z=>z[0]===food[0]&&z[1]===food[1]))}else snake.pop()};
   paint=()=>{for(let i=0;i<16;i++)line(i*20,0,i*20,H,'#192b40');for(let i=0;i<12;i++)line(0,i*20,W,i*20,'#192b40');ball(food[0]*20+10,food[1]*20+10,7,'#ffbb69');snake.forEach(([x,y],i)=>rect(x*20+2,y*20+2,16,16,i?'#53ba9b':'#baffdc'))};score=()=>n+'/5';
  }else if(type==='dodge'){
   limit=20;let lane=1,obstacles=[],clock=0,passed=0;
   move=q=>lane=clamp(Math.floor(q.x/(W/3)),0,2);direction=x=>lane=clamp(lane+x,0,2);button('←',()=>direction(-1));button('→',()=>direction(1));
   step=dt=>{clock+=dt;if(clock>=.65){clock=0;obstacles.push({lane:Math.floor(Math.random()*3),y:-30})}for(const z of obstacles){z.y+=(100+elapsed*5)*dt;if(z.lane===lane&&z.y+26>190&&z.y<226){end(false);return}}obstacles=obstacles.filter(z=>{if(z.y>H){passed++;return false}return true})};
   paint=()=>{line(W/3,0,W/3,H);line(W*2/3,0,W*2/3,H);for(const z of obstacles)rect(z.lane*W/3+30,z.y,47,26,'#ff738e');rect(lane*W/3+30,192,47,34,'#65b3ff')};score=()=>passed+' Hindernisse';wonAtTimeout=()=>true;
  }else if(type==='target'){
   limit=20;let n=0,x=50,y=50,vx=85,vy=62;press=q=>{if(Math.hypot(q.x-x,q.y-y)<24){n++;x=30+Math.random()*260;y=30+Math.random()*180;if(n>=12)end(true)}};
   step=dt=>{x+=vx*dt;y+=vy*dt;if(x<22||x>298){x=clamp(x,22,298);vx*=-1}if(y<22||y>218){y=clamp(y,22,218);vy*=-1}};
   paint=()=>{ball(x,y,23,'#204b70');ball(x,y,17,'#65b3ff');ball(x,y,6,'#efffff')};score=()=>n+'/12';
  }else if(type==='rhythm'){
   limit=16;let n=0,used=new Set();
   function hit(){const i=Math.round((elapsed-1)/1.2);if(i<0||i>=12||used.has(i))return;used.add(i);if(Math.abs(elapsed-(1+i*1.2))<=.24&&++n>=8)end(true)}
   press=hit;button('BEAT',hit);paint=()=>{const i=clamp(Math.round((elapsed-1)/1.2),0,11),r=38+Math.abs(elapsed-(1+i*1.2))*95;c.strokeStyle='#65b3ff';c.lineWidth=4;c.beginPath();c.arc(160,120,38,0,Math.PI*2);c.stroke();c.strokeStyle='#ffbb69';c.beginPath();c.arc(160,120,r,0,Math.PI*2);c.stroke();text('BEAT',160,120)};score=()=>n+'/8 Treffer';
  }else if(type==='pairs'){
   let a=['◆','●','▲','★','✦','☾','◆','●','▲','★','✦','☾'];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}let open=[],matched=new Set(),hideAt=0;
   press=q=>{if(open.length===2)return;const col=Math.floor(q.x/80),row=Math.floor(q.y/80),i=row*4+col;if(i<0||i>=12||matched.has(i)||open.includes(i))return;open.push(i);if(open.length===2){if(a[open[0]]===a[open[1]]){open.forEach(j=>matched.add(j));open=[];if(matched.size===12)end(true)}else hideAt=elapsed+.65}};
   step=()=>{if(open.length===2&&elapsed>=hideAt)open=[]};paint=()=>{for(let i=0;i<12;i++){const x=i%4*80,y=Math.floor(i/4)*80,show=open.includes(i)||matched.has(i);rect(x+5,y+5,70,70,matched.has(i)?'#245443':show?'#31577e':'#26354d');text(show?a[i]:'?',x+40,y+40,'#eaf3ff',25)}};score=()=>matched.size/2+'/6 Paare';
  }else if(type==='maze'){
   const grid=['##########','#..#.....#','##.#.###.#','#..#.#...#','#.##.#.###','#....#...#','#.######.#','#........#','########.#','##########'];let x=1,y=1;
   direction=(dx,dy)=>{if(grid[y+dy]?.[x+dx]==='.'){x+=dx;y+=dy;if(x===8&&y===8)end(true)}};dirs();release=(p,o)=>{const dx=p.x-o.x,dy=p.y-o.y;if(Math.max(Math.abs(dx),Math.abs(dy))>10)direction(Math.abs(dx)>Math.abs(dy)?Math.sign(dx):0,Math.abs(dy)>=Math.abs(dx)?Math.sign(dy):0)};
   paint=()=>{grid.forEach((row,j)=>[...row].forEach((z,i)=>{if(z==='#')rect(i*24+40,j*24,23,23,'#334964')}));rect(8*24+40,8*24,23,23,'#3b986d');ball(x*24+52,y*24+12,8,'#65b3ff')};score=()=> 'Finde den Ausgang';
  }else if(type==='hoops'){
   let b={x:62,y:201,vx:0,vy:0},flying=false,n=0,drag=null,hoop=236,hy=95;
   const reset=()=>{b={x:62,y:201,vx:0,vy:0};flying=false;drag=null};
   press=q=>{if(!flying&&Math.hypot(q.x-b.x,q.y-b.y)<36)drag=q};move=q=>{if(drag)drag=q};release=q=>{if(!drag||flying)return;const dx=b.x-q.x,dy=b.y-q.y;drag=null;if(Math.hypot(dx,dy)<8)return;b.vx=clamp(dx*5,-400,400);b.vy=clamp(dy*5,-520,520);flying=true};
   step=dt=>{if(!flying)return;const old=b.y;b.vy+=380*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;if(old<hy&&b.y>=hy&&b.vy>0&&Math.abs(b.x-hoop)<22){if(++n>=3){end(true);return}hoop=200+Math.random()*70;hy=65+Math.random()*45;reset()}else if(b.y>255||b.x<-12||b.x>332)reset()};
   paint=()=>{line(hoop-26,hy,hoop+26,hy,'#ffbb69');line(hoop-22,hy,hoop-12,hy+23);line(hoop+22,hy,hoop+12,hy+23);line(hoop-12,hy+23,hoop+12,hy+23);if(drag)line(b.x,b.y,drag.x,drag.y,'#65b3ff');ball(b.x,b.y,10,'#ffbb69')};score=()=>n+'/3 Körbe';
  }
  if(!actions.children.length)actions.remove();
  deadline=Math.min(deadline,performance.now()+limit*1000);
  function loop(now){if(finished)return;if(!wrap.isConnected){dispose();return}const left=deadline-now;if(left<=0){end(wonAtTimeout());return}
   const dt=clamp((now-prev)/1000,0,.035);prev=now;elapsed+=dt;step(dt);if(finished)return;c.fillStyle='#0a1525';c.fillRect(0,0,W,H);paint();hud.textContent=score()+' · '+Math.ceil(left/1000)+' s';raf=requestAnimationFrame(loop)}
  raf=requestAnimationFrame(loop);
 };
 raf=requestAnimationFrame(watch);
}
window.NightArcade=Object.freeze({games,mount});
})();
