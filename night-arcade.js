/* NIGHTSHIFT LIVE ARCADE — host-owned game simulation, no client scores. */
((root)=>{
'use strict';
const names={
 hockey:['Neon Air Hockey','Ziehe deinen Schläger und schieße den Puck ins gegnerische Tor.'],
 pong:['Pulse Pong','Lenke den Schläger und spiele den Ball am anderen Team vorbei.'],
 football:['Street Football','Ziehe deinen Spieler zum Ball und schieße Tore.'],
 glutball:['Glutball Live','Ziehe deine Kugel zurück und lass los. Triff die gegnerische Kugel.'],
 breakout:['Laser Breakout','Zerstört mehr Blöcke als das gegnerische Team.'],
 snake:['Cyber Snake','Sammelt Energiezellen und vermeidet Kollisionen.'],
 racer:['Night Racer','Wechselt die Spur, überholt Hindernisse und sammelt Punkte.'],
 target:['Target Rush','Beide Teams jagen dieselben beweglichen Leuchtziele.'],
 rhythm:['Beat Sync','Tippt im richtigen Moment auf den Beat.'],
 pairs:['Holo Pairs','Beide Teams decken abwechselnd Karten auf und sammeln Paare.']
};
const roles=['hunter','runner'],other=r=>r==='hunter'?'runner':'hunter',W=360,H=280,colors={hunter:'#65b3ff',runner:'#ffad72'};
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),rand=n=>Math.floor(Math.random()*n),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const pos=(x,y)=>({x,y,vx:0,vy:0});
function shuffled(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=rand(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
function create(type,t){
 if(!names[type])throw Error('Unknown Arcade game');
 const g={type,created:t,start:0,end:0,last:t,score:{hunter:0,runner:0},joined:new Map(),rate:new Map(),active:new Set(),control:{},lastAction:{},board:{},finished:false};
 const b=g.board;
 if(['hockey','football','pong','glutball'].includes(type)){
  b.p={hunter:pos(180,230),runner:pos(180,50)};b.ball=pos(180,140);b.ball.vx=85;b.ball.vy=125;
  if(type==='glutball'){b.hp={hunter:100,runner:100};b.turn='hunter';b.moving=false;b.shotAt=0;b.p.hunter.y=210;b.p.runner.y=70}
 }
 if(type==='breakout'){b.s={};for(const r of roles)b.s[r]={x:90,ball:{x:90,y:210,vx:r==='hunter'?70:-70,vy:-135},blocks:Array(24).fill(true)}}
 if(type==='snake'){b.s={hunter:{body:[[4,5],[3,5],[2,5]],dir:[1,0],next:[1,0]},runner:{body:[[13,8],[14,8],[15,8]],dir:[-1,0],next:[-1,0]}};b.food=[9,7];b.next=0}
 if(type==='racer'){b.s={hunter:{lane:1,obs:[],stun:0},runner:{lane:1,obs:[],stun:0}};b.spawn=0}
 if(type==='target'){b.target={x:180,y:140,vx:90,vy:75,id:1}}
 if(type==='rhythm'){b.hits={hunter:-1,runner:-1}}
 if(type==='pairs'){b.cards=shuffled(Array.from({length:16},(_,i)=>i%8));b.claimed=Array(16).fill(null);b.open=[];b.turn='hunter';b.hide=0}
 return g;
}
function join(g,id,role,t){
 if(!roles.includes(role)||g.finished||t>=g.created+120000)return false;
 g.joined.set(id,role);
 if(!g.start&&t<=g.created+105000&&roles.every(r=>[...g.joined.values()].includes(r))){g.start=t+3000;g.end=Math.min(g.created+120000,g.start+75000);g.last=t}
 return true;
}
function inputImpl(g,id,role,a,t){
 if(g.finished||!g.start||t<g.start||t>=g.end||g.joined.get(id)!==role||!a||typeof a!=='object')return false;
 if(t-(g.rate.get(id)||0)<45)return false;g.rate.set(id,t);
 const b=g.board,kind=a.kind,x=a.x,y=a.y;
 if(!['move','tap','shoot','dir'].includes(kind))return false;
 if(kind!=='dir'&&(!Number.isFinite(x)||!Number.isFinite(y)||x<0||x>W||y<0||y>H))return false;
 const controlled=['hockey','pong','football','glutball','breakout','snake','racer'].includes(g.type);
 if(controlled){const active=g.control[role];if(active&&active.id!==id&&t-active.at<1800)return false;g.control[role]={id,at:t}}
 if(g.type==='hockey'||g.type==='football'||g.type==='pong'){
  if(kind!=='move')return false;
  const p=b.p[role];p.tx=clamp(x,16,W-16);p.ty=g.type==='pong'?(role==='hunter'?252:28):clamp(y,role==='hunter'?H/2+15:18,role==='hunter'?H-18:H/2-15);return true;
 }
 if(g.type==='glutball'){
  if(kind!=='shoot'||b.turn!==role||b.moving)return false;
  const p=b.p[role],dx=p.x-x,dy=p.y-y,d=Math.hypot(dx,dy);if(d<8)return false;
  const speed=clamp(d*4,90,430);p.vx=dx/d*speed;p.vy=dy/d*speed;b.moving=true;b.shotAt=t;b.hit=false;return true;
 }
 if(g.type==='breakout'){if(kind!=='move')return false;b.s[role].x=clamp(x-(role==='runner'?180:0),24,156);return true}
 if(g.type==='snake'){if(kind!=='dir'||!Number.isInteger(a.dx)||!Number.isInteger(a.dy)||Math.abs(a.dx)+Math.abs(a.dy)!==1)return false;const p=b.s[role];if(a.dx===-p.dir[0]&&a.dy===-p.dir[1])return false;p.next=[a.dx,a.dy];return true}
 if(g.type==='racer'){if(kind==='dir'&&Number.isInteger(a.dx)&&Math.abs(a.dx)===1)b.s[role].lane=clamp(b.s[role].lane+a.dx,0,2);else if(kind==='move')b.s[role].lane=clamp(Math.floor((x-(role==='runner'?180:0))/60),0,2);else return false;return true}
 if(g.type==='target'){
  if(kind!=='tap'||t-(g.lastAction[role]||0)<180)return false;g.lastAction[role]=t;
  if(dist({x,y},b.target)>26)return false;g.score[role]++;Object.assign(b.target,{x:30+rand(301),y:30+rand(221),id:b.target.id+1});return true;
 }
 if(g.type==='rhythm'){
  if(kind!=='tap')return false;const elapsed=(t-g.start)/1000,i=Math.round((elapsed-1)/1.2);
  if(i<0||b.hits[role]>=i||Math.abs(elapsed-(1+i*1.2))>.27)return false;b.hits[role]=i;g.score[role]++;return true;
 }
 if(g.type==='pairs'){
  if(kind!=='tap'||b.turn!==role||b.open.length>=2)return false;
  const i=Math.floor(y/(H/4))*4+Math.floor(x/(W/4));if(i<0||i>=16||b.claimed[i]||b.open.includes(i))return false;b.open.push(i);
  if(b.open.length===2){if(b.cards[b.open[0]]===b.cards[b.open[1]]){for(const j of b.open)b.claimed[j]=role;b.open=[];g.score[role]++;if(b.claimed.every(Boolean))g.finished=true}else b.hide=t+900}return true;
 }
 return false;
}
function input(g,id,role,a,t){const accepted=inputImpl(g,id,role,a,t);if(accepted)g.active.add(id);return accepted}
function tick(g,t){
 if(g.finished)return;
 if(t>=g.created+120000||(g.end&&t>=g.end)){g.finished=true;return}
 const dt=clamp((t-g.last)/1000,0,.06);g.last=t;
 if(!g.start||t<g.start)return;
 const b=g.board,type=g.type;
 if(['hockey','football','pong'].includes(type)){
  const ball=b.ball,pr=type==='football'?14:18,br=type==='football'?10:7;
  for(const r of roles){const p=b.p[r];if(p.tx!==undefined){const dx=p.tx-p.x,dy=p.ty-p.y,d=Math.hypot(dx,dy),v=Math.min(d,360*dt);if(d){p.x+=dx/d*v;p.y+=dy/d*v}}}
  ball.x+=ball.vx*dt;ball.y+=ball.vy*dt;
  if(ball.x<br||ball.x>W-br){ball.x=clamp(ball.x,br,W-br);ball.vx*=-1}
  for(const r of roles){const p=b.p[r];if(type==='pong'){if(Math.abs(ball.x-p.x)<43&&Math.abs(ball.y-p.y)<12&&(r==='hunter'?ball.vy>0:ball.vy<0)){ball.y=p.y+(r==='hunter'?-13:13);ball.vy=(r==='hunter'?-1:1)*clamp(Math.abs(ball.vy)+12,150,310);ball.vx=clamp((ball.x-p.x)*6,-240,240)}}else{
   const dx=ball.x-p.x,dy=ball.y-p.y,d=Math.hypot(dx,dy);if(d<pr+br){const nx=d?dx/d:0,ny=d?dy/d:(r==='hunter'?-1:1),speed=clamp(Math.hypot(ball.vx,ball.vy)+25,150,330);ball.x=p.x+nx*(pr+br+.5);ball.y=p.y+ny*(pr+br+.5);ball.vx=nx*speed;ball.vy=ny*speed}
  }}
  if(ball.y<br||ball.y>H-br){const scorer=ball.y<br?'hunter':'runner';if(type==='pong'||Math.abs(ball.x-W/2)<58){g.score[scorer]++;Object.assign(ball,{x:180,y:140,vx:(rand(161)-80)||65,vy:scorer==='hunter'?135:-135});if(g.score[scorer]>=5)g.finished=true}else{ball.y=clamp(ball.y,br,H-br);ball.vy*=-1}}
 }else if(type==='glutball'){
  if(b.moving){for(const r of roles){const p=b.p[r];p.x+=p.vx*dt;p.y+=p.vy*dt;const damp=Math.pow(.26,dt);p.vx*=damp;p.vy*=damp;for(const [axis,v,max] of [['x','vx',W],['y','vy',H]])if(p[axis]<18||p[axis]>max-18){p[axis]=clamp(p[axis],18,max-18);p[v]*=-.82}}
   const p=b.p[b.turn],q=b.p[other(b.turn)],dx=q.x-p.x,dy=q.y-p.y,d=Math.hypot(dx,dy);if(d<36&&!b.hit){b.hit=true;const damage=clamp(Math.round(Math.hypot(p.vx,p.vy)/8),8,35);b.hp[other(b.turn)]=Math.max(0,b.hp[other(b.turn)]-damage);g.score[b.turn]+=damage;q.vx+=p.vx*.65;q.vy+=p.vy*.65;p.vx*=-.4;p.vy*=-.4;if(!b.hp[other(b.turn)])g.finished=true}
   if(t-b.shotAt>5000||roles.every(r=>Math.hypot(b.p[r].vx,b.p[r].vy)<12)){b.moving=false;b.turn=other(b.turn);b.turnAt=t;for(const r of roles){b.p[r].vx=0;b.p[r].vy=0}}
  }else if(t-(b.turnAt||g.start)>9000){b.turn=other(b.turn);b.turnAt=t}
 }else if(type==='breakout'){
  for(const r of roles){const p=b.s[r],z=p.ball;z.x+=z.vx*dt;z.y+=z.vy*dt;if(z.x<5||z.x>175){z.x=clamp(z.x,5,175);z.vx*=-1}if(z.y<5){z.y=5;z.vy=Math.abs(z.vy)}
   if(z.y>253&&z.y<268&&z.vy>0&&Math.abs(z.x-p.x)<30){z.y=252;z.vy=-Math.abs(z.vy);z.vx=(z.x-p.x)*5}
   for(let i=0;i<24;i++)if(p.blocks[i]){const x=8+i%6*28,y=12+Math.floor(i/6)*19;if(z.x>x-4&&z.x<x+28&&z.y>y-4&&z.y<y+17){p.blocks[i]=false;z.vy*=-1;g.score[r]++;break}}
   if(z.y>H+8)Object.assign(z,{x:p.x,y:210,vx:65,vy:-140});if(g.score[r]===24)g.finished=true
  }
 }else if(type==='snake'&&t>=b.next){
  b.next=t+210;const heads={};
  for(const r of roles){const p=b.s[r];p.dir=p.next;heads[r]=[p.body[0][0]+p.dir[0],p.body[0][1]+p.dir[1]]}
  const same=heads.hunter.join()===heads.runner.join();
  for(const r of roles){const p=b.s[r],h=heads[r];const hit=same||h[0]<0||h[0]>=18||h[1]<0||h[1]>=14||roles.some(rr=>b.s[rr].body.some(z=>z[0]===h[0]&&z[1]===h[1]));
   if(hit){g.score[r]=Math.max(0,g.score[r]-1);Object.assign(p,r==='hunter'?{body:[[4,5],[3,5],[2,5]],dir:[1,0],next:[1,0]}:{body:[[13,8],[14,8],[15,8]],dir:[-1,0],next:[-1,0]});continue}
   p.body.unshift(h);if(h[0]===b.food[0]&&h[1]===b.food[1]){g.score[r]++;do{b.food=[rand(18),rand(14)]}while(roles.some(rr=>b.s[rr].body.some(z=>z.join()===b.food.join())))}else p.body.pop()
  }
 }else if(type==='racer'){
  if(t>=b.spawn){b.spawn=t+650;const lane=rand(3);for(const r of roles)b.s[r].obs.push({lane,y:-25})}
  for(const r of roles){const p=b.s[r];for(const z of p.obs){z.y+=165*dt;if(!z.counted&&z.y>=222){z.counted=true;if(z.lane===p.lane){g.score[r]=Math.max(0,g.score[r]-1);p.stun=t+400}else g.score[r]++}}p.obs=p.obs.filter(z=>z.y<H+25)}
 }else if(type==='target'){
  const p=b.target;p.x+=p.vx*dt;p.y+=p.vy*dt;if(p.x<24||p.x>W-24){p.x=clamp(p.x,24,W-24);p.vx*=-1}if(p.y<24||p.y>H-24){p.y=clamp(p.y,24,H-24);p.vy*=-1}
 }else if(type==='pairs'){
  if(b.hide&&t>=b.hide){b.hide=0;b.open=[];b.turn=other(b.turn);b.turnAt=t}
  else if(!b.hide&&t-(b.turnAt||g.start)>8000){b.open=[];b.turn=other(b.turn);b.turnAt=t}
 }
}
function view(g){
 const board=JSON.parse(JSON.stringify(g.board));
 if(g.type==='pairs')board.cards=board.cards.map((v,i)=>board.claimed[i]||board.open.includes(i)?v:null);
 return {type:g.type,start:g.start,end:g.end,created:g.created,score:{...g.score},board,teams:Object.fromEntries(roles.map(r=>[r,[...g.joined.values()].filter(x=>x===r).length])),finished:g.finished,clock:Date.now()};
}
function result(g){if(!g.start||!roles.every(r=>[...g.joined.values()].includes(r)))return 'none';const played=roles.filter(r=>[...g.active].some(id=>g.joined.get(id)===r));if(!played.length)return 'none';if(played.length===1)return played[0];const h=g.score.hunter,n=g.score.runner;return h>n?'hunter':n>h?'runner':'tie'}
function mount(container,round,role,send,read,canPlay){
 const wrap=document.createElement('div');wrap.className='na-game';container.append(wrap);
 const desc=document.createElement('p');desc.className='na-desc';desc.textContent=names[round.type][1]+' · Nur im sicheren Stand spielen.';wrap.append(desc);
 const hud=document.createElement('div');hud.className='na-hud';wrap.append(hud);
 const joinBtn=document.createElement('button');joinBtn.className='btn primary';joinBtn.type='button';joinBtn.textContent='Für mein Team antreten';joinBtn.onclick=()=>send({kind:'join'});if(canPlay)wrap.append(joinBtn);
 const canvas=document.createElement('canvas');canvas.className='na-canvas';canvas.width=W;canvas.height=H;canvas.tabIndex=0;canvas.setAttribute('aria-label',names[round.type][0]);wrap.append(canvas);const c=canvas.getContext('2d');if(!c)return;
 const act=document.createElement('div');act.className='na-actions';wrap.append(act);
 let down=null,drag=null,lastMove=0;
 function dispatch(a){const v=read();if(canPlay&&v?.joined&&v.game?.start&&Date.now()+v.game.offset>=v.game.start&&!v.game.finished)send(a)}
 const point=e=>{const r=canvas.getBoundingClientRect();return {x:clamp((e.clientX-r.left)*W/r.width,0,W),y:clamp((e.clientY-r.top)*H/r.height,0,H)}};
 function mv(p){if(Date.now()-lastMove<65)return;lastMove=Date.now();dispatch({kind:'move',...p})}
 canvas.onpointerdown=e=>{if(!canPlay)return;e.preventDefault();canvas.setPointerCapture(e.pointerId);down=point(e);drag=down;if(['hockey','pong','football','breakout','racer'].includes(round.type))mv(down);if(['target','rhythm','pairs'].includes(round.type))dispatch({kind:'tap',...down})};
 canvas.onpointermove=e=>{if(!down)return;drag=point(e);if(['hockey','pong','football','breakout','racer'].includes(round.type))mv(drag)};
 canvas.onpointerup=e=>{if(!down)return;const p=point(e),dx=p.x-down.x,dy=p.y-down.y;if(round.type==='glutball'){const own=read()?.game?.board?.p?.[role];if(own&&Math.hypot(down.x-own.x,down.y-own.y)<45)dispatch({kind:'shoot',...p})}if(round.type==='snake'&&Math.max(Math.abs(dx),Math.abs(dy))>10)dispatch({kind:'dir',dx:Math.abs(dx)>Math.abs(dy)?Math.sign(dx):0,dy:Math.abs(dy)>=Math.abs(dx)?Math.sign(dy):0});down=drag=null};
 canvas.onpointercancel=()=>{down=drag=null};
 function btn(label,a){const b=document.createElement('button');b.type='button';b.className='btn';b.textContent=label;b.onclick=()=>dispatch(a);if(canPlay)act.append(b)}
 if(['snake','racer'].includes(round.type)){for(const [label,dx,dy] of [['←',-1,0],['↑',0,-1],['↓',0,1],['→',1,0]])if(round.type==='snake'||dx)btn(label,{kind:'dir',dx,dy})}
 if(round.type==='rhythm')btn('BEAT',{kind:'tap',x:180,y:140});
 canvas.onkeydown=e=>{const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(d){e.preventDefault();dispatch({kind:'dir',dx:d[0],dy:d[1]})}else if(e.key===' '){e.preventDefault();dispatch({kind:'tap',x:180,y:140})}};
 const circle=(x,y,r,col)=>{c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()};
 const rect=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
 const text=(s,x,y,col='#e9f4ff',size=14)=>{c.fillStyle=col;c.font='bold '+size+'px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillText(s,x,y)};
 const line=(x,y,xx,yy,col='#334a63')=>{c.strokeStyle=col;c.lineWidth=2;c.beginPath();c.moveTo(x,y);c.lineTo(xx,yy);c.stroke()};
 function draw(){
  if(!wrap.isConnected)return;
  const v=read(),g=v?.game;if(!g||v.id!==round.id)return;
  const b=g.board,t=Date.now()+(g.offset||0),type=g.type;
  joinBtn.hidden=!!v.joined||g.finished||t>=g.created+120000;
  hud.textContent='Hunter '+g.score.hunter+' : '+g.score.runner+' Runner · '+(!g.start?'Warte auf beide Teams ('+g.teams.hunter+' / '+g.teams.runner+')':t<g.start?'Start in '+Math.ceil((g.start-t)/1000):Math.max(0,Math.ceil((g.end-t)/1000))+' s');
  rect(0,0,W,H,'#0a1422');
  if(['hockey','football','pong','glutball'].includes(type)){
   line(0,H/2,W,H/2);if(type==='hockey'||type==='football'){rect(122,0,116,5,colors.runner);rect(122,H-5,116,5,colors.hunter)}
   for(const r of roles){const p=b.p[r];if(type==='pong')rect(p.x-42,p.y-6,84,12,colors[r]);else{circle(p.x,p.y,type==='football'?14:18,colors[r]);if(type==='glutball')text(b.hp[r],p.x,p.y,'#101722',12)}}
   if(type==='glutball'){text((b.turn==='hunter'?'HUNTER':'RUNNER')+' AM ZUG',180,140,colors[b.turn]);if(role===b.turn&&drag&&!b.moving){const p=b.p[role];line(p.x,p.y,drag.x,drag.y,colors[role])}}
   else circle(b.ball.x,b.ball.y,type==='football'?10:7,'#fff');
  }else if(type==='breakout'){
   line(180,0,180,H);roles.forEach((r,j)=>{const p=b.s[r],off=j*180;for(let i=0;i<24;i++)if(p.blocks[i])rect(off+8+i%6*28,12+Math.floor(i/6)*19,24,13,colors[r]);rect(off+p.x-25,260,50,8,colors[r]);circle(off+p.ball.x,p.ball.y,5,'#fff')});
  }else if(type==='snake'){
   for(let i=0;i<18;i++)line(i*20,0,i*20,H,'#17263c');for(let i=0;i<14;i++)line(0,i*20,W,i*20,'#17263c');circle(b.food[0]*20+10,b.food[1]*20+10,7,'#bdfb8d');for(const r of roles)b.s[r].body.forEach(([x,y])=>rect(x*20+2,y*20+2,16,16,colors[r]));
  }else if(type==='racer'){
   line(180,0,180,H);roles.forEach((r,j)=>{const off=j*180,p=b.s[r];for(let i=1;i<3;i++)line(off+i*60,0,off+i*60,H);for(const z of p.obs)rect(off+z.lane*60+13,z.y,34,25,'#b84c68');rect(off+p.lane*60+13,230,34,34,colors[r])});
  }else if(type==='target'){circle(b.target.x,b.target.y,26,'#265473');circle(b.target.x,b.target.y,17,'#9af2bb');circle(b.target.x,b.target.y,6,'#fff')}
  else if(type==='rhythm'){const elapsed=(t-g.start)/1000,i=Math.round((elapsed-1)/1.2),r=38+Math.abs(elapsed-(1+i*1.2))*100;c.strokeStyle='#65b3ff';c.lineWidth=4;c.beginPath();c.arc(180,140,38,0,Math.PI*2);c.stroke();c.strokeStyle='#ffad72';c.beginPath();c.arc(180,140,clamp(r,38,130),0,Math.PI*2);c.stroke();text('BEAT',180,140)}
  else if(type==='pairs'){const symbols=['◆','●','▲','★','✦','☾','♣','■'];for(let i=0;i<16;i++){const x=i%4*90,y=Math.floor(i/4)*70;rect(x+5,y+5,80,60,b.claimed[i]?colors[b.claimed[i]]:'#26354d');text(b.cards[i]===null?'?':symbols[b.cards[i]],x+45,y+35,b.claimed[i]?'#0c1826':'#fff',26)}hud.textContent+=' · '+(b.turn==='hunter'?'Hunter':'Runner')+' am Zug'}
  if(!g.start||t<g.start){rect(0,H/2-22,W,44,'#0a1422dd');text(!g.start?'BEIDE TEAMS MÜSSEN BEITRETEN':'START IN '+Math.ceil((g.start-t)/1000),180,140,'#fff',15)}
  requestAnimationFrame(draw);
 }
 requestAnimationFrame(draw);
}
const api=Object.freeze({names,create,join,input,tick,view,result,mount});
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NightArcade=api;
})(typeof window==='undefined'?globalThis:window);
