'use strict';
const $=id=>document.getElementById(id);
const places=[
 {name:'Emberhold',x:0,y:75,kind:'city',desc:'Your furnace and shelter keep the expedition crews alive.'},
 {name:'Driftwood Camp',x:-118,y:-15,kind:'wood',desc:'Recover timber from a camp buried by last night’s storm.',heat:6,seconds:7,gain:[95,18]},
 {name:'Lantern Reach',x:111,y:-70,kind:'ally',desc:'An independent settlement with a working heat network.'},
 {name:'Glasswind Quarry',x:115,y:130,kind:'ore',desc:'Extract iron to reinforce the city furnace.',heat:9,seconds:10,gain:[24,95],requires:1},
 {name:'Northwatch Beacon',x:-83,y:-165,kind:'tower',desc:'Relight the beacon to guide caravans into the basin.',heat:13,seconds:12,gain:[130,130],requires:3,level:2},
 {name:'Skyglass Keep',x:220,y:-190,kind:'ally',desc:'The farthest outpost of the Lantern Compact.'},
 {name:'Pinecross',x:-260,y:-100,kind:'ally',desc:'A shielded settlement along the western trade road.'},
 {name:'Bluewater',x:-210,y:165,kind:'ally',desc:'A trading post built beside a frozen inlet.'},
 {name:'Warden’s Rest',x:265,y:20,kind:'ally',desc:'An isolated settlement sheltering survey crews.'},
 {name:'Glacier Gate',x:18,y:-265,kind:'ally',desc:'The last shelter before the northern pass.'},
 {name:'Thawmarket',x:65,y:270,kind:'ally',desc:'A small supply market south of Emberhold.'}
];
const heroes=[{name:'Mara Vale',role:'Trail guide',bonus:'No expedition modifiers.',cost:0},{name:'Ivo Flint',role:'Furnace keeper',bonus:'Saves 3 heat on every expedition.',cost:50},{name:'Sera North',role:'Storm scout',bonus:'Cuts expedition travel time by 40%.',cost:75}];
const key='frostward-v1';
const initial={wood:85,iron:40,heat:24,level:1,done:[],crew:[0],hero:0,allied:false,active:null};
let s=structuredClone(initial);
try{const saved=localStorage.getItem(key);if(saved)s={...s,...JSON.parse(saved)};}catch{}
const save=()=>{try{localStorage.setItem(key,JSON.stringify(s));}catch{}};
const cost=p=>p.heat-(s.hero===1?3:0);
const ready=p=>(!p.requires||s.done.includes(p.requires))&&(!p.level||s.level>=p.level);
let current='',notice;
function toast(msg){clearTimeout(notice);$('toast').textContent=msg;$('toast').style.display='block';notice=setTimeout(()=>$('toast').style.display='none',3000);}
function refresh(){
 $('resources').innerHTML=[['▰','Timber',s.wood],['◆','Iron',s.iron],['♨','Heat',s.heat]].map(([i,n,v])=>'<div class="resource">'+i+' '+v+' <span>'+n+'</span></div>').join('');
 const aim=[1,3,4].find(i=>!s.done.includes(i));
 $('order').textContent=s.active?'Expedition underway':aim===undefined?'Northwatch is lit. The basin is safe.':aim===4&&s.level<2?'Upgrade your furnace to level 2':'Scout '+places[aim].name;
 buttons.forEach((b,i)=>{b.className='marker '+(i===0?'home':s.done.includes(i)?'done':aim===i?'goal':'');b.textContent=(i===0?'♨ ':s.done.includes(i)?'✓ ':aim===i?'⚑ ':'')+places[i].name;});
 if($('panel').open)show(current);
}
function act(id){
 const p=places[id];
 if(s.active||s.done.includes(id)||!ready(p)||s.heat<cost(p))return;
 s.heat-=cost(p);const now=Date.now();s.active={id,start:now,end:now+p.seconds*(s.hero===2?600:1000)};
 save();refresh();toast('Party dispatched to '+p.name);
}
function settle(now){
 if(!s.active||s.active.end>now)return false;
 const {id}=s.active,p=places[id];s.active=null;s.done.push(id);s.wood+=p.gain[0];s.iron+=p.gain[1];if(s.allied)s.heat+=4;save();return true;
}
function card(title,desc,action='',sub=''){return '<article><h3>'+title+'</h3><p>'+desc+'</p>'+sub+action+'</article>';}
const btn=(label,action,disabled=false)=>'<button class="action" data-action="'+action+'" '+(disabled?'disabled':'')+'>'+label+'</button>';
function show(page){
 if(page==='map'){$('panel').close();return;}
 current=page;let title='',body='';
 const expedition=(id)=>{
  const p=places[id],done=s.done.includes(id),queued=s.active?.id===id;
  const need=!ready(p)?'Requires '+[p.requires&&!s.done.includes(p.requires)?places[p.requires].name:null,p.level>s.level?'furnace level '+p.level:null].filter(Boolean).join(' and '):'Reward '+p.gain[0]+' timber and '+p.gain[1]+' iron';
  return card(p.name,p.desc,done?'':btn(queued?'Party en route':!ready(p)?'Locked':'Dispatch · '+cost(p)+' heat','exp-'+id,!!s.active||!ready(p)||s.heat<cost(p)),'<small class="meta">'+(done?'Completed':need)+'</small>');
 };
 if(typeof page==='number'){
  const p=places[page];title=p.name;
  body=p.heat?expedition(page):card(p.name,p.desc,btn(p.kind==='city'?'Manage city':'View alliance',p.kind==='city'?'city':'allies'));
 }
 if(page==='ops'){title='Expeditions';body=[1,3,4].map(expedition).join('');}
 if(page==='heroes'){title='Hero lodge';body=heroes.map((h,id)=>card(h.name+' · '+h.role,h.bonus,btn(id===s.hero?'On duty':s.crew.includes(id)?'Assign':'Recruit · '+h.cost+' iron','hero-'+id,id===s.hero||(!s.crew.includes(id)&&s.iron<h.cost)))).join('');}
 if(page==='allies'){title='Lantern Compact';body=card('Lantern Reach','This local faction sends back 4 heat with each successful expedition. Complete Driftwood Camp to earn their trust.',btn(s.allied?'Pact active':'Sign pact','pact',s.allied||!s.done.includes(1)));}
 if(page==='city'){title='Emberhold';body=card('Furnace · Level '+s.level,'Upgrade the furnace to reach Northwatch and generate more heat from fuel.',btn(s.level>=4?'Fully upgraded':'Upgrade · '+s.level*85+' timber / '+s.level*45+' iron','upgrade',s.level>=4||s.wood<s.level*85||s.iron<s.level*45))+card('Fuel reserve','Burn 15 timber to generate '+(10+2*s.level)+' heat.',btn('Stoke furnace','stoke',s.wood<15));}
 $('title').textContent=title;$('content').innerHTML=body;if(!$('panel').open)$('panel').showModal();
}
$('content').onclick=e=>{
 const a=e.target.closest('[data-action]')?.dataset.action;if(!a)return;
 if(a==='city'||a==='allies'){show(a);return;}
 if(a.startsWith('exp-')){act(Number(a.slice(4)));return;}
 if(a.startsWith('hero-')){const id=Number(a.slice(5));if(!s.crew.includes(id)){if(s.iron<heroes[id].cost)return;s.iron-=heroes[id].cost;s.crew.push(id);}s.hero=id;}
 if(a==='pact'&&s.done.includes(1))s.allied=true;
 if(a==='upgrade'&&s.level<4&&s.wood>=s.level*85&&s.iron>=s.level*45){s.wood-=s.level*85;s.iron-=s.level*45;s.level++;}
 if(a==='stoke'&&s.wood>=15){s.wood-=15;s.heat+=10+2*s.level;}
 save();refresh();
};
document.querySelectorAll('[data-page]').forEach(b=>b.onclick=()=>show(b.dataset.page));
$('close').onclick=()=>$('panel').close();
const view=$('world'),ctx=view.getContext('2d'),buttons=places.map((p,i)=>{const b=document.createElement('button');b.onclick=()=>show(i);$('markers').append(b);return b;});
let w,h,dpr,z=1,px=0,py=0,drag;
const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
const base=()=>Math.min(1.6,w/390,Math.max(.72,(h-180)/470))*z;
function pos(x,y){const k=base();return [w/2+px+x*k,h*.52+py+y*k];}
function layout(){w=view.clientWidth;h=view.clientHeight;dpr=Math.min(2,devicePixelRatio||1);view.width=w*dpr;view.height=h*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);}
function zoom(delta){z=clamp(z+delta,.72,1.65);}
$('zoom-in').onclick=()=>zoom(.15);$('zoom-out').onclick=()=>zoom(-.15);$('recenter').onclick=()=>{px=0;py=0;z=1;};
view.onwheel=e=>{e.preventDefault();zoom(e.deltaY>0?-.1:.1);};
view.onpointerdown=e=>{if(drag)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY};view.setPointerCapture(e.pointerId);};
view.onpointermove=e=>{if(drag?.id!==e.pointerId)return;px=clamp(px+e.clientX-drag.x,-w,w);py=clamp(py+e.clientY-drag.y,-h*.58,h*.58);drag.x=e.clientX;drag.y=e.clientY;};
view.onpointerup=view.onpointercancel=e=>{if(drag?.id===e.pointerId)drag=null;};
const noise=n=>{const f=Math.sin(n*792.19)*47258.57;return f-Math.floor(f);};
function poly(points,fill){ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=fill;ctx.fill();}
function ellipse(x,y,rx,ry,fill){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill();}
function pine(x,y,size){ellipse(x+size*.14,y,size*.48,size*.15,'#5a759879');for(let i=0;i<3;i++){const top=y-size*(1.35+i*.35),r=size*(.49-i*.105);poly([[x,top],[x+r,top+size*.69],[x,top+size*.83],[x-r,top+size*.69]],i===2?'#63839a':'#3e657b');poly([[x,top],[x+r*.66,top+size*.46],[x,top+size*.55],[x-r*.73,top+size*.49]],'#c6e5ee');}}
function tower(x,y,r,h,c,warm){
 poly([[x-r,y-h],[x,y-h+r*.4],[x,y+r*.55],[x-r,y]],c);
 poly([[x,y-h+r*.4],[x+r,y-h],[x+r,y],[x,y+r*.55]],'#38546d');
 poly([[x-r*1.22,y-h],[x,y-h-r*1.21],[x+r*1.22,y-h],[x,y-h+r*.49]],'#597f9c');
 poly([[x-r*1.22,y-h],[x,y-h-r*1.21],[x+r*1.22,y-h],[x,y-h+r*.06]],'#c1e3f1');
 ctx.fillStyle=warm?'#ffd282':'#74daee';ctx.fillRect(x-r*.55,y-h*.49,r*.31,r*.47);
}
function village(p,i,t){
 const home=i===0, shield=p.kind==='ally', done=s.done.includes(i), [x,y]=pos(p.x,p.y),k=base();
 ctx.save();ctx.translate(x,y);ctx.scale(k,k);
 if(x<-110||x>w+110||y<-110||y>h+110){ctx.restore();return;}
 ellipse(0,5,49,23,'#607f9e86');
 poly([[-47,0],[-13,-24],[22,-24],[47,-5],[36,13],[-13,23]],'#aac8dc');
 poly([[-47,0],[-13,16],[36,8],[47,-5],[36,13],[-13,24]],'#7598b4');
 if(shield){ctx.shadowColor='#52e9ff';ctx.shadowBlur=13;ellipse(0,0,46,19,'#4abfff64');ctx.shadowBlur=0;}
 if(p.kind==='wood'){for(let q=0;q<4;q++)pine(q*19-30,8+q%2*6,18);tower(4,7,12,16,'#836852',true);}
 else if(p.kind==='ore'){for(let q=0;q<5;q++){const a=q*15-30;poly([[a-11,6],[a-6,-11-(q%3)*5],[a+5,-17],[a+13,1],[a+5,12]],q%2?'#6e86a6':'#496685');poly([[a-6,-11-(q%3)*5],[a+5,-17],[a+9,-7],[a+1,-3]],'#d2e6f1');}}
 else {tower(-22,-2,11,23,'#7592aa',home||done);tower(22,4,12,24,'#6c8aa6',home||done);tower(1,5,18,p.kind==='tower'?51:38+(home?s.level*3:i%3*4),'#8aa4bf',home||done);}
 if(shield){
  const g=ctx.createRadialGradient(-14,-46,4,0,-22,48);g.addColorStop(0,'#d5f9ff9c');g.addColorStop(.52,'#64d8ff25');g.addColorStop(.87,'#3a9ef845');g.addColorStop(1,'#9deaffb8');ellipse(0,-21,45,42,g);
  ctx.beginPath();ctx.ellipse(0,-21,45,42,0,0,Math.PI*2);ctx.strokeStyle='rgba(180,244,255,'+(.55+.22*Math.sin(t/850+i))+')';ctx.lineWidth=1.5;ctx.stroke();
 }
 if(home||done){const glow=ctx.createRadialGradient(0,-14,1,0,-14,29);glow.addColorStop(0,'#ffb45947');glow.addColorStop(1,'#ffb45900');ellipse(0,-14,29,29,glow);}
 ctx.restore();
}
function draw(t){
 const now=Date.now();if(settle(now)){refresh();toast(s.done.includes(4)?'Northwatch Beacon is lit. Campaign complete.':'Expedition complete. Supplies delivered.');}
 const sky=ctx.createLinearGradient(0,0,w,h);sky.addColorStop(0,'#8da8ce');sky.addColorStop(.5,'#b4ccdd');sky.addColorStop(1,'#6a98b9');ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
 const k=base(),xMin=Math.floor((-w/2-px)/k/58)-2,xMax=Math.ceil((w/2-px)/k/58)+2,yMin=Math.floor((-h*.52-py)/k/41)-2,yMax=Math.ceil((h*.48-py)/k/41)+2;
 for(let j=yMin;j<=yMax;j++)for(let i=xMin;i<=xMax;i++){
  const [x,y]=pos(i*58,j*41),r=noise(i*23+j*884);
  poly([[x,y-24*k],[x+35*k,y],[x,y+24*k],[x-35*k,y]],r>.52?'#e1f3fb24':'#5886ae18');
  if(r>.83&&!places.some(p=>Math.hypot(p.x-i*58,p.y-j*41)<58))pine(x,y,13*k+r*10*k);
 }
 const connections=[[0,1],[0,2],[0,3],[1,4],[2,4],[2,5],[3,8],[1,6],[0,7],[4,9],[3,10]];
 for(const [a,b] of connections){const from=pos(places[a].x,places[a].y),to=pos(places[b].x,places[b].y);ctx.beginPath();ctx.moveTo(...from);ctx.lineTo(...to);ctx.lineWidth=2*k;ctx.setLineDash([4*k,5*k]);ctx.strokeStyle=s.done.includes(b)?'#ffdb91':'#e4f7fd99';ctx.stroke();}
 ctx.setLineDash([]);
 places.map((p,i)=>[p,i]).sort((a,b)=>a[0].y-b[0].y).forEach(([p,i])=>village(p,i,t));
 if(s.active){const {id,start,end}=s.active,p=places[id],a=places[0],pr=clamp((now-start)/(end-start),0,1),[x,y]=pos(a.x+(p.x-a.x)*pr,a.y+(p.y-a.y)*pr);ellipse(x,y,6,6,'#ffce76');ctx.fillStyle='#132743';ctx.font='bold 12px system-ui';ctx.fillText(Math.ceil((end-now)/1000)+'s',x+9,y+4);}
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)for(let i=0;i<74;i++){const x=(noise(i+51)*w+t*(.009+noise(i)*.01))%w,y=(noise(i+133)*h+t*(.017+noise(i)*.028))%h;ellipse(x,y,1+noise(i)*1.4,1+noise(i)*1.4,'#f3fcffa1');}
 buttons.forEach((b,i)=>{const p=places[i],[x,y]=pos(p.x,p.y);b.style.left=x+'px';b.style.top=y+20*k+'px';b.hidden=x<15||x>w-15||y<128||y>h-87;});
 $('position').textContent='X '+Math.round(412-px/k)+'  Y '+Math.round(208-py/k);
 requestAnimationFrame(draw);
}
new ResizeObserver(layout).observe(view);layout();settle(Date.now());refresh();requestAnimationFrame(draw);
