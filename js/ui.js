'use strict';
// ============================================================ UI STATE
const phone={open:false,app:'home',sel:0,list:0,code:'',call:null,anim:0,view:null};
const wheel={open:false,sel:0,kind:'weapon'};
let menu=null,pauseTab=0,mapCur={x:0,y:0},waypoint=null,mmBig=false,routeCache={t:0,key:'',pts:null};
let fpsShown=300000,fpsT=0,realFps=60;

// ============================================================ MAP ICONS (pixel art, outlined)
const BLIP_SRC={
  hosp:['wwwwwww','wwwrwww','wwwrwww','wrrrrrw','wwwrwww','wwwrwww','wwwwwww'],
  police:['.BBBBB.','BBByBBB','BByyyBB','BBByBBB','.BByBB.','..BBB..','...B...'],
  gun:['ddddddd','dgggggd','...bb..','...bb..'],
  customs:['g.....g','gg...gg','.ggggg.','...g...','...g...','...g...','..ggg..'],
  clothes:['oo...oo','ooooooo','.ooooo.','.ooooo.','.ooooo.','.ooooo.'],
  home:['...G...','..GGG..','.GGGGG.','GGGGGGG','.GwGGG.','.GwGGG.','.GGGGG.'],
  bank:['..G..','.GGGG','G.G..','.GGG.','..G.G','GGGG.','..G..'],
  store:['..nn..','.n..n.','GGGGGG','GGwwGG','GGGGGG','GGGGGG'],
  plane:['...c...','...c...','.ccccc.','ccccccc','...c...','..ccc..'],
  arcade:['..rr..','..rr..','...u..','...u..','uuuuuu','uuuuuu'],
  pizza:['yyyyyyy','.yrryy.','.yyyry.','..yyy..','..yry..','...y...'],
  flag:['dwnwnwn','dnwnwnw','dwnwnwn','d......','d......','d......'],
  skull:['.wwwww.','wwwwwww','wkkwkkw','wwwkwww','.wwwww.','.w.w.w.'],
  chute:['.ooooo.','ooooooo','o.o.o.o','.g.g.g.','..ggg..','...n...'],
};
const BLIPS={};for(const k in BLIP_SRC)BLIPS[k]=buildIcon(BLIP_SRC[k]);

// ============================================================ HUD (kept small and at the edges)
const MM={w:96,h:62};
function drawHUD(dt){
  // silly FPS meter, top-left, one line
  fpsT-=dt;if(fpsT<=0){fpsT=0.3;fpsShown=299000+Math.floor(Math.random()*2400);}
  if(settings.fps)text('FPS '+fpsShown.toLocaleString('en-US'),3,3,'#6aff7a');
  // top-right column: wanted stars (only when wanted), cash, weapon + ammo
  const ws=wanted.stars;
  if(ws>0)for(let i=0;i<5;i++){const lit=i<ws,col=!lit?'#303030':(wanted.seen?'#ffffff':((worldT*3|0)%2?'#ffffff':'#707070'));drawStarIcon(W-56+i*11,3,col);}
  player.shown+=(player.money-player.shown)*Math.min(1,dt*6);if(Math.abs(player.money-player.shown)<1)player.shown=player.money;
  textR(fmtMoney(player.shown),W-3,ws>0?14:3,player.money>=player.shown?'#6aff7a':'#ff6a6a');
  const w=WEAPONS[player.w],ic=ICONS[w.icon],wy=ws>0?24:13;
  cx.drawImage(ic,W-3-ic.width,wy);
  if(!w.melee){const s=player.reloadT>0?'RELOAD':player.clip[player.w]+'/'+player.ammo[player.w];textR(s,W-7-ic.width,wy+Math.max(0,(ic.height-7)>>1),player.reloadT>0?'#ffd23a':'#e0e0e0');}
  // mission timer + objective (top centre, one small line each)
  let ty=3;
  if(mission&&mTimer>0&&curStep().time){const s=Math.ceil(mTimer),str=Math.floor(s/60)+':'+String(s%60).padStart(2,'0');textC(str,ty,s<10&&(worldT*4|0)%2?'#ff4040':'#ffffff');ty+=10;}
  const ob=objectiveText();if(ob){textC(ob,ty,'#ffd23a');ty+=10;}
  // radio: station + song briefly, DJ line as a short caption
  const R=radioState;
  if(player.car&&R.on){const st=STATIONS[R.st],it=st.list&&st.list[R.item];
    if(radioT>0||R.nowT>0){textC(st.name,ty+2,st.col);if(it&&it.k==='song')textC('"'+it.song.title+'" - '+it.song.artist,ty+12,'#b0b0b0');}
    else if(R.line&&R.lineT>0){wrap(R.line.who+': '+R.line.text,60).slice(0,2).forEach((l,i)=>richTextC(l,ty+2+i*9,'#c8c8c8',1,'#000'));}
  }else if(player.car&&radioT>0)textC('RADIO OFF',ty+2,'#808080');
  // help / context prompt: compact, top-left
  const hb=helpBox&&helpBox.t>0?helpBox.text:(interactHint&&!phone.open&&!menu?interactHint:null);
  if(hb){const ln=wrap(hb,26).slice(0,4),y0=settings.fps?13:3;panel(2,y0,160,4+ln.length*9,0.6);ln.forEach((l,i)=>richText(l,5,y0+3+i*9,'#ffffff'));}
  // minimap + bars
  drawMinimap();
  // notifications: up to two, above the minimap
  let fy=H-MM.h-(mmBig?60:0)-18;
  for(let i=feed.length-1;i>=Math.max(0,feed.length-2);i--){const f=feed[i],ln=wrap(f.text,24).slice(0,3),hgt=(f.from?9:0)+ln.length*9+4;fy-=hgt+2;
    panel(4,fy,150,hgt,0.6);if(f.from)text(f.from,7,fy+2,'#ffd23a');ln.forEach((l,j)=>richText(l,7,fy+2+(f.from?9:0)+j*9,'#e8e8e8'));}
  // subtitles: bottom centre (right of the minimap), max two lines
  if(subs.length){const s=subs[0],who=s.who&&CONTACTS[s.who]?CONTACTS[s.who].name:s.who==='PLAYER'?player.char.name:'';
    const ln=wrap((who?'~c~'+who+':~d~ ':'')+s.text,44).slice(0,2),xc=(MM.w+10+W)/2;
    ln.forEach((l,i)=>richTextC(l,H-12-(ln.length-i)*10,'#ffffff',1,'#000',xc));}
  // vehicle / area / street names: bottom-right, small
  if(!player.inside){
    let ny=H-11;const sn=streetName(player.x,player.y);
    if(sn&&(distT>0||streetT>0)){textR(sn,W-3,ny,'#a0a0a0');ny-=10;}
    if(distT>0){textR(distName,W-3,ny,'#ffffff');ny-=10;}
    if(carNameT>0&&player.car)textR(player.car.d.name,W-3,ny,'#ffd23a');
  }
  // big messages sit in the upper third so the action stays visible
  if(bigM){const a=bigM,sc=a.text.length>12?2:3;textC(a.text,46,a.col,sc);if(a.sub)textC(a.sub,46+sc*8+4,'#ffffff');}
  // crosshair
  const armed=WEAPONS[player.w]&&!WEAPONS[player.w].melee;
  if(armed&&!phone.open&&!menu&&!wheel.open&&(player.car||player.aiming||mouse.down[0]||mouse.moved)){
    const x=Math.round(mouse.x),y=Math.round(mouse.y),g=player.aiming?2:4;cx.fillStyle='#000';cx.fillRect(x-7,y-1,5,3);cx.fillRect(x+3,y-1,5,3);cx.fillRect(x-1,y-7,3,5);cx.fillRect(x-1,y+3,3,5);
    cx.fillStyle=player.reloadT>0?'#ffd23a':'#ffffff';cx.fillRect(x-6-g+2,y,4,1);cx.fillRect(x+g+1,y,4,1);cx.fillRect(x,y-6-g+2,1,4);cx.fillRect(x,y+g+1,1,4);
  }
}
function drawStarIcon(x,y,col){const S=['....#....','...###...','#########','.#######.','..#####..','..##.##..','.##...##.'];cx.fillStyle='#000';for(let j=0;j<7;j++)for(let i=0;i<9;i++)if(S[j][i]==='#')cx.fillRect(x+i-1,y+j-1,3,3);cx.fillStyle=col;for(let j=0;j<7;j++)for(let i=0;i<9;i++)if(S[j][i]==='#')cx.fillRect(x+i,y+j,1,1);}
function routeTarget(){if(player.inside)return null;return guideTarget();}
function getRoute(tg){
  if(!tg)return null;const key=Math.round(tg.x/32)+','+Math.round(tg.y/32);
  if(worldT-routeCache.t>0.5||routeCache.key!==key){routeCache.t=worldT;routeCache.key=key;routeCache.pts=Math.hypot(tg.x-player.x,tg.y-player.y)<90?[player,tg]:route(player,tg);}
  return routeCache.pts;
}
// static + contextual map blips; `ic` = pixel icon, `ch` = lettered disc (contacts)
const LEGEND=[['hosp','HOSPITAL'],['police','POLICE'],['gun','GUN SHOP'],['customs','PIXEL CUSTOMS'],['clothes','CLOTHES'],['home','SAFEHOUSE'],['bank','BANK'],['store','24/7 STORE'],['plane','AIRFIELD'],['arcade','ARCADE'],['pizza','PIZZA JOB'],['flag','TIME TRIAL'],['skull','RAMPAGE']];
function blipList(){
  const B=[],S=spots,add=(p,ic,extra)=>{if(p)B.push(Object.assign({x:p.x,y:p.y,ic},extra||{}));};
  add(S.HOSPITAL,'hosp');add(S.POLICE,'police');add(S['BOOM DEPOT'],'gun');add(S['PIXEL CUSTOMS'],'customs');add(S['THRIFT SHOP'],'clothes');
  add(S.MOTEL,'home');add(S.BANK,'bank');for(const k of ['MART1','MART2','MART3'])add(S[k],'store');add(S.AIRFIELD,'plane');add(S.ARCADE,'arcade');
  if(!mission){add(S.PIZZA,'pizza');for(const tr of TRIALS)add(tr,'flag');for(const p of pickups)if(p.kind==='mayhem'&&p.t<=0)add(p,'skull');}
  if(!mission&&story.idx<STORY.length&&story.readyT<=0&&!STORY[story.idx].auto){const g=CONTACTS[STORY[story.idx].giver];B.push({x:S[g.spot].x,y:S[g.spot].y,ch:g.letter,col:g.col,big:1});}
  return B;
}
function drawMinimap(){
  const w=mmBig?168:MM.w,h=mmBig?122:MM.h,s=mmBig?1:2,x=4,y=H-h-10;
  const wf=wanted.stars>0&&(worldT*3|0)%2;
  cx.fillStyle=wf?(wanted.seen?'#ff3030':'#3050ff'):'#000';cx.fillRect(x-1,y-1,w+2,h+2);
  cx.save();cx.beginPath();cx.rect(x,y,w,h);cx.clip();
  if(player.inside){cx.fillStyle='#1a1a1a';cx.fillRect(x,y,w,h);text('INSIDE',x+w/2-tw('INSIDE')/2,y+h/2-4,'#808080');}
  else{
    const pxT=player.x/T,pyT=player.y/T,sw=w/s,sh=h/s;
    cx.drawImage(radarImg,pxT-sw/2+RADAR_PAD,pyT-sh/2+RADAR_PAD,sw,sh,x,y,w,h);
    const M=(wx,wy)=>({x:x+w/2+(wx/T-pxT)*s,y:y+h/2+(wy/T-pyT)*s});
    if(wanted.stars>0)for(const c of cars)if(c.ai==='cop'||c.ai==='copheli'){const p=M(c.x,c.y);cx.fillStyle=c.ai==='copheli'?'rgba(80,120,255,0.18)':'rgba(255,60,60,0.15)';cx.beginPath();cx.arc(p.x,p.y,(c.ai==='copheli'?240:170)/T*s,0,TAU);cx.fill();}
    const tg=routeTarget(),rt=getRoute(tg);
    if(rt){cx.strokeStyle=tg===waypoint?'#d070ff':tg&&tg.contact?tg.contact.col:'#ffd23a';cx.lineWidth=s>1?3:2;cx.beginPath();rt.forEach((p,i)=>{const q=M(p.x,p.y);if(i)cx.lineTo(q.x,q.y);else cx.moveTo(q.x,q.y);});cx.stroke();}
    for(const b of blipList())drawBlip(M(b.x,b.y),b,x,y,w,h);
    for(const c of cars)if(c.ai==='cop'||c.ai==='copheli'){const p=M(c.x,c.y);cx.fillStyle=(worldT*6|0)%2?'#ff3030':'#3060ff';cx.fillRect(Math.round(p.x)-1,Math.round(p.y)-1,3,3);}
    for(const p of peds)if(p.hostile&&!p.dead){const q=M(p.x,p.y);cx.fillStyle='#ff3030';cx.fillRect(Math.round(q.x)-1,Math.round(q.y)-1,3,3);}
    if(waypoint)drawBlip(M(waypoint.x,waypoint.y),{dot:'#d070ff',big:1},x,y,w,h);
    if(tg&&mission)drawBlip(M(tg.x,tg.y),{dot:tg.d?(curStep().type==='destroy'?'#ff4040':'#6ab0ff'):tg.spr?'#ff4040':'#ffd23a',big:1},x,y,w,h);
    drawPlayerArrow(x+w/2,y+h/2,player.car?player.car.a:player.a);
  }
  cx.restore();
  bar(x,y+h+3,w/2-1,3,player.hp/100,player.hp<30&&(worldT*4|0)%2?'#ff6060':'#5ad05a','#1e3a1e');
  bar(x+w/2+1,y+h+3,w/2-1,3,player.armor/100,'#4a90ff','#1a2a4a');
}
function drawPlayerArrow(cxp,cyp,a){
  cx.fillStyle='#000';cx.beginPath();cx.moveTo(cxp+Math.cos(a)*6,cyp+Math.sin(a)*6);cx.lineTo(cxp+Math.cos(a+2.5)*5,cyp+Math.sin(a+2.5)*5);cx.lineTo(cxp+Math.cos(a-2.5)*5,cyp+Math.sin(a-2.5)*5);cx.fill();
  cx.fillStyle='#ffffff';cx.beginPath();cx.moveTo(cxp+Math.cos(a)*4,cyp+Math.sin(a)*4);cx.lineTo(cxp+Math.cos(a+2.5)*3,cyp+Math.sin(a+2.5)*3);cx.lineTo(cxp+Math.cos(a-2.5)*3,cyp+Math.sin(a-2.5)*3);cx.fill();
}
function drawBlip(p,b,x,y,w,h){
  let px=clamp(p.x,x+5,x+w-5),py=clamp(p.y,y+5,y+h-5);const edge=Math.abs(px-p.x)>0.5||Math.abs(py-p.y)>0.5;
  if(edge&&!b.big)return;
  px=Math.round(px);py=Math.round(py);
  if(b.ic){const im=BLIPS[b.ic];cx.drawImage(im,px-(im.width>>1),py-(im.height>>1));return;}
  if(b.ch){cx.fillStyle='#000';cx.beginPath();cx.arc(px,py,6,0,TAU);cx.fill();cx.fillStyle=b.col;cx.beginPath();cx.arc(px,py,5,0,TAU);cx.fill();text(b.ch,px-2,py-3,'#000',1,null);return;}
  // plain dot (targets / waypoint), with a pulse
  const r=3+((worldT*3|0)%2);cx.fillStyle='#000';cx.beginPath();cx.arc(px,py,r+1,0,TAU);cx.fill();cx.fillStyle=b.dot;cx.beginPath();cx.arc(px,py,r,0,TAU);cx.fill();
}

// ============================================================ WHEELS (weapon / radio)
function wheelUpdate(){
  const tab=K('Tab'),q=K('KeyQ')&&player.car&&!player.inside;
  if(!wheel.open&&(tab||q)){wheel.open=true;wheel.kind=tab?'weapon':'radio';wheel.sel=wheel.kind==='weapon'?player.w:radioState.st;mouse.moved=false;if(q)tutorial('radio');}
  if(!wheel.open)return;
  const n=wheel.kind==='weapon'?10:STATIONS.length;
  let dx=(K('KeyD','ArrowRight')?1:0)-(K('KeyA','ArrowLeft')?1:0),dy=(K('KeyS','ArrowDown')?1:0)-(K('KeyW','ArrowUp')?1:0);
  if(mouse.moved&&Math.hypot(mouse.x-W/2,mouse.y-H/2)>20){dx=mouse.x-W/2;dy=mouse.y-H/2;}
  if(dx||dy){let a=Math.atan2(dy,dx)+PI/2;if(a<0)a+=TAU;const i=Math.round(a/(TAU/n))%n;if(i!==wheel.sel){wheel.sel=i;sfx('nav');}}
  const held=wheel.kind==='weapon'?tab:K('KeyQ');
  if(!held){wheel.open=false;
    if(wheel.kind==='weapon'){if(player.hasW[wheel.sel]&&wheel.sel!==player.w){player.w=wheel.sel;player.reloadT=0;sfx('click');}}
    else if(wheel.sel!==radioState.st){radioState.st=wheel.sel;tuneIn(wheel.sel);radioT=3;sfx('tune');}}
}
function drawWheel(){
  cx.fillStyle='rgba(0,0,0,0.45)';cx.fillRect(0,0,W,H);
  const n=wheel.kind==='weapon'?10:STATIONS.length,R=92,cxw=W/2,cyw=H/2;
  for(let i=0;i<n;i++){
    const a=i*TAU/n-PI/2,x=cxw+Math.cos(a)*R,y=cyw+Math.sin(a)*R,sel=i===wheel.sel;
    cx.fillStyle=sel?'rgba(255,210,60,0.9)':'rgba(20,20,20,0.85)';cx.beginPath();cx.arc(x,y,sel?20:17,0,TAU);cx.fill();
    cx.strokeStyle='#000';cx.lineWidth=2;cx.stroke();
    if(wheel.kind==='weapon'){if(player.hasW[i]){const ic=ICONS[WEAPONS[i].icon],sc=ic.width>12?1:2;cx.drawImage(ic,Math.round(x-ic.width*sc/2),Math.round(y-ic.height*sc/2),ic.width*sc,ic.height*sc);}else text('?',x-2,y-3,'#555');}
    else{const st=STATIONS[i];text(st.short,x-tw(st.short)/2,y-3,sel?'#000':st.col,1,sel?null:'#000');}
  }
  if(wheel.kind==='weapon'){const w=WEAPONS[wheel.sel];text(player.hasW[wheel.sel]?w.name:'LOCKED',cxw-tw(player.hasW[wheel.sel]?w.name:'LOCKED')/2,cyw-10,'#ffffff');if(player.hasW[wheel.sel]&&!w.melee){const s=(player.clip[wheel.sel]+player.ammo[wheel.sel])+' ROUNDS';text(s,cxw-tw(s)/2,cyw+2,'#c0c0c0');}}
  else{const st=STATIONS[wheel.sel],ln=wrap(st.name,16);ln.forEach((l,i)=>richTextC(l,cyw-8+i*9,st.col));if(st.genre)textC(st.genre.toUpperCase(),cyw+12,'#888');}
}

// ============================================================ GENERIC MENU (shops, interaction)
function openMenu(title,items,opts={}){menu={title,items,sel:0,opts};sfx('menu');}
function menuUpdate(){
  const m=menu;
  if(KP('ArrowUp','KeyW')){m.sel=(m.sel+m.items.length-1)%m.items.length;sfx('nav');}
  if(KP('ArrowDown','KeyS')){m.sel=(m.sel+1)%m.items.length;sfx('nav');}
  if(KP(...BACK_KEYS)||KP('KeyM')&&m.opts.inter){menu=null;sfx('back');return;}
  if(KP('Enter','Space','KeyE')){
    const it=m.items[m.sel];if(it.disabled){sfx('deny');return;}
    if(it.price){if(player.money<it.price){sfx('deny');floatText(player.x,player.y-12,'NOT ENOUGH CASH','#ff6a6a');return;}player.money-=it.price;sfx('buy');}
    else sfx('menu');
    const r=it.fn&&it.fn();if(r!=='keep'&&(m.opts.close||it.close))menu=null;
  }
}
function drawMenu(){
  const m=menu,w=220,h=24+m.items.length*12,x=10,y=Math.max(30,(H-h)/2);
  panel(x,y,w,h,0.85);cx.fillStyle='#3a6ad8';cx.fillRect(x,y,w,16);text(m.title,x+6,y+4,'#ffffff');
  m.items.forEach((it,i)=>{const yy=y+20+i*12,sel=i===m.sel;if(sel){cx.fillStyle='#ffffff';cx.fillRect(x+2,yy-2,w-4,11);}
    const col=sel?'#000':it.disabled?'#666':'#ffffff';text(it.label,x+6,yy,col,1,sel?null:'#000');
    if(it.price)textR(fmtMoney(it.price),x+w-6,yy,sel?'#000':player.money>=it.price?'#6aff7a':'#ff6a6a',1,sel?null:'#000');
    else if(it.right)textR(it.right,x+w-6,yy,sel?'#000':'#c0c0c0',1,sel?null:'#000');});
  text('ENTER SELECT   BACKSPACE CLOSE',x,y+h+4,'#c0c0c0');
}
function openInteraction(){
  const gps=(label,p)=>({label,fn:()=>{waypoint=p?{x:p.x,y:p.y}:null;notify('',p?'WAYPOINT SET: ~p~'+label+'~d~':'WAYPOINT CLEARED');},close:1});
  const items=[
    {label:'QUICK GPS',right:'>',fn:()=>{openMenu('QUICK GPS',[gps('SAFEHOUSE',spots.MOTEL),gps('BOOM DEPOT',spots['BOOM DEPOT']),gps('PIXEL CUSTOMS',spots['PIXEL CUSTOMS']),gps('THRIFT SHOP',spots['THRIFT SHOP']),gps('HOSPITAL',spots.HOSPITAL),gps('AIRFIELD',spots.AIRFIELD),gps('MOUNT PIXEL',spots.OBSERVATORY),gps('BEACH',spots.BEACH),gps('CLEAR WAYPOINT',null)],{close:1});return 'keep';}},
    {label:'EAT SNACK',right:'X'+player.snack,fn:()=>{if(player.snack>0&&player.hp<100){player.snack--;player.hp=Math.min(100,player.hp+30);sfx('pickup');}else sfx('deny');return 'keep';}},
    {label:'TOGGLE CROUCH',fn:()=>{player.crouch=!player.crouch;},close:1},
  ];
  if(player.car){items.push({label:'TOGGLE HEADLIGHTS',fn:()=>{player.car.lights=!player.car.lights;},close:1});
    if(player.car.type==='taxi'&&!mission)items.push({label:'START TAXI JOB',fn:()=>startTaxi(),close:1});}
  if(mission&&mission.side)items.push({label:'QUIT '+mission.title,fn:()=>failMission('YOU QUIT.'),close:1});
  openMenu('INTERACTION',items,{inter:1});
}

// ============================================================ PHONE
const APPS=[{k:'contacts',n:'CONTACTS',c:'#40a0ff',g:'@'},{k:'texts',n:'TEXTS',c:'#60d060',g:'#'},{k:'stocks',n:'STOCKS',c:'#ffd040',g:'$'},{k:'dial',n:'DIAL',c:'#ff6060',g:'*'},{k:'save',n:'SAVE',c:'#a070ff',g:'S'},{k:'settings',n:'SETTINGS',c:'#a0a0a0',g:'='}];
const PHONE_BOOK=['MODEM','VHS','TAMA','MOM','PIZZA','CAB','DONUT'];
const CALL_LINES={
  MOM:['DID YOU EAT? YOU NEVER CALL. YOUR COUSIN HAS A WEBSITE NOW. WHAT DO YOU HAVE?','I SAW YOU ON THE NEWS. YOU LOOKED THIN.','ARE YOU WEARING A JACKET? IT IS COLD. IT IS 80 DEGREES BUT STILL.'],
  PIZZA:['PIZZA.NET! COME TO THE SHOP IN GRUNGE GARDENS IF YOU WANT DELIVERY WORK. SCOOTER INCLUDED.'],
  CAB:['DOWNTOWN CAB CO. WE SENT A CAB. IT IS EMPTY. YOU DRIVE. THAT IS OUR BUSINESS MODEL.'],
  DONUT:['THIS IS DETECTIVE DONUT. STOP CALLING THIS NUMBER.','I AM BUSY. WITH POLICE WORK. NOT DONUTS. GOODBYE.'],
  MODEM:['MODEM HERE. I AM WAXING THE CAR PHONE. CALL BACK LATER.'],VHS:['REWIND VIDEO, BE KIND REWIND. OH IT IS YOU, SUGAR. EAT SOMETHING.'],TAMA:['I AM IN THE MIDDLE OF A HIGH SCORE. TALK FAST.'],
};
const CHEATS={
  '1999GUNS':()=>{for(let i=1;i<10;i++)giveWeapon(i,200);return 'ALL WEAPONS';},
  '1999CASH':()=>{player.money+=25000;return '+$25,000';},
  '1999NOCOPS':()=>{wanted.stars=0;return 'WANTED LEVEL CLEARED';},
  '1999COPS':()=>{setStars(5);return '5 STARS. GOOD LUCK.';},
  '1999HEAL':()=>{player.hp=100;player.armor=100;return 'HEALTH + ARMOR';},
  '1999RIDE':()=>{spawnNear('sport');return 'SPORTS CAR';},
  '1999CHOPPER':()=>{spawnNear('heli');return 'HELICOPTER';},
  '1999RAIN':()=>{weather.target=weather.target?0:1;return 'WEATHER CHANGED';},
  '1999NIGHT':()=>{gameMin=(gameMin+12*60)%(24*60);return 'TIME SKIP';},
  '1999GOD':()=>{cheatGod=!cheatGod;return cheatGod?'INVINCIBLE':'MORTAL AGAIN';},
  '1999CHUTE':()=>{player.chute=true;return 'PARACHUTE';},
};
function spawnNear(type){const a=player.a,x=player.x+Math.cos(a)*30,y=player.y+Math.sin(a)*30;const c=makeVeh(type,x,y,a);if(type==='heli'&&player.roof){c.roof=player.roof;c.z=player.roof.z;}cars.push(c);return c;}
function phoneTyper(e){
  if(!(phone.open&&phone.app==='dial'))return false;
  if(e.key==='Backspace'){if(!phone.code)return false;phone.code=phone.code.slice(0,-1);return true;}
  if(/^[a-zA-Z0-9]$/.test(e.key)){if(phone.code.length<14)phone.code+=e.key.toUpperCase();tone(800+Math.random()*600,0.06,'sine',0.08);return true;}
  return false;
}
function phoneUpdate(dt){
  phone.anim=clamp(phone.anim+(phone.open?dt*6:-dt*6),0,1);
  if(!phone.open)return;
  const up=KP('ArrowUp'),dn=KP('ArrowDown'),lf=KP('ArrowLeft'),rt=KP('ArrowRight'),ok=KP('Enter'),back=KP('Backspace');
  if(phone.call){phone.call.t+=dt;if(phone.call.t>1.4&&!phone.call.said){phone.call.said=true;answerCall(phone.call.who);}if(back||ok||phone.call.t>8){phone.call=null;}return;}
  if(phone.app==='home'){
    if(up)phone.sel=(phone.sel+3)%6;if(dn)phone.sel=(phone.sel+3)%6;if(lf)phone.sel=(phone.sel+5)%6;if(rt)phone.sel=(phone.sel+1)%6;
    if(up||dn||lf||rt)sfx('nav');
    if(ok){phone.app=APPS[phone.sel].k;phone.list=0;phone.view=null;sfx('menu');if(phone.app==='dial')phone.code='';}
    if(back){phone.open=false;sfx('back');}
    return;
  }
  if(back&&!(phone.app==='dial'&&phone.code)){if(phone.view){phone.view=null;}else phone.app='home';sfx('back');return;}
  const L=n=>{if(up&&n)phone.list=(phone.list+n-1)%n;if(dn&&n)phone.list=(phone.list+1)%n;if((up||dn)&&n)sfx('nav');};
  if(phone.app==='contacts'){L(PHONE_BOOK.length);if(ok){phone.call={who:PHONE_BOOK[phone.list],t:0};sfx('ring');}}
  if(phone.app==='texts'){L(texts.length);if(ok&&texts.length)phone.view=texts[phone.list];}
  if(phone.app==='stocks'){L(STOCKS.length);const s=STOCKS[phone.list];
    if(rt||ok){const cost=s.p*10;if(player.money>=cost){player.money-=cost;shares[s.sym]=(shares[s.sym]||0)+10;sfx('buy');}else sfx('deny');}
    if(lf&&(shares[s.sym]||0)>=10){shares[s.sym]-=10;player.money+=s.p*10;sfx('coin');}}
  if(phone.app==='dial'&&ok){const f=CHEATS[phone.code];if(f){const r=f();sfx('cheat');notify('','~y~CHEAT ACTIVATED:~d~ '+r);stats.cheated=true;}else{sfx('deny');notify('','THE NUMBER YOU DIALED IS NOT IN SERVICE.');}phone.code='';}
  if(phone.app==='save'){L(3);if(ok){saveSlot(phone.list+1);}}
  if(phone.app==='settings'){L(4);if(ok||lf||rt){const d=lf?-1:1;
    if(phone.list===0){settings.music=clamp(settings.music+(ok?1:d),0,10);if(ok&&settings.music===10&&d===1){}}
    if(phone.list===1)settings.sfx=clamp(settings.sfx+(ok?1:d),0,10);
    if(phone.list===2)settings.fps=!settings.fps;if(phone.list===3)mmBig=!mmBig;applyVolume();saveSettings();sfx('click');}}
}
function answerCall(who){
  const nextM=story.idx<STORY.length?STORY[story.idx]:null;
  if(nextM&&nextM.giver===who&&!mission){const p=spots[CONTACTS[who].spot];waypoint={x:p.x,y:p.y};say(who,nextM.call+' I PUT IT ON YOUR GPS.',5);return;}
  if(who==='CAB'){const c=spawnTraffic('taxi',60,220,false);if(c){c.ai='none';c.driver=false;c.spd=0;c.vx=c.vy=0;waypoint={x:c.x,y:c.y};}}
  if(who==='DONUT'&&story.idx<8){say('DONUT','WHO GAVE YOU THIS NUMBER? DO NOT CALL HERE.',4);return;}
  say(who,pick(CALL_LINES[who]||['...']),5);
}
function drawPhone(){
  if(phone.anim<=0)return;
  const pw=96,ph=160,x=W-pw-8,y=Math.round(H-ph*phone.anim-6);
  cx.fillStyle='#1a1a1a';cx.fillRect(x+70,y-14,6,16);cx.fillStyle='#000';cx.fillRect(x-2,y-2,pw+4,ph+4);cx.fillStyle='#2a2a30';cx.fillRect(x,y,pw,ph);cx.fillStyle='#3a3a42';cx.fillRect(x+2,y+2,pw-4,4);
  const sx=x+6,sy=y+10,sw=pw-12,sh=110;cx.fillStyle='#0e2a3a';cx.fillRect(sx,sy,sw,sh);
  const hh=Math.floor(gameMin/60),mm=Math.floor(gameMin%60);text((hh%12||12)+':'+String(mm).padStart(2,'0')+(hh<12?'AM':'PM'),sx+3,sy+3,'#ffffff');
  for(let i=0;i<4;i++){cx.fillStyle='#60ff60';cx.fillRect(sx+sw-14+i*3,sy+9-i*2,2,i*2+1);}
  const cy0=sy+14;
  if(phone.call){const c=CONTACTS[phone.call.who];cx.drawImage(makeFace(c.face,'#204060'),sx+sw/2-16,cy0+8,32,32);text(c.name,sx+sw/2-tw(c.name)/2,cy0+46,'#ffffff');text(phone.call.t<1.4?'CALLING...':'CONNECTED',sx+sw/2-tw(phone.call.t<1.4?'CALLING...':'CONNECTED')/2,cy0+58,'#60ff60');}
  else if(phone.app==='home'){
    APPS.forEach((a,i)=>{const ax=sx+5+(i%3)*28,ay=cy0+6+Math.floor(i/3)*36,sel=i===phone.sel;cx.fillStyle=sel?'#ffffff':'#000';cx.fillRect(ax-1,ay-1,22,22);cx.fillStyle=a.c;cx.fillRect(ax,ay,20,20);text(a.g,ax+7,ay+6,'#000',1,null);});
    text(APPS[phone.sel].n,sx+sw/2-tw(APPS[phone.sel].n)/2,cy0+80,'#ffffff');
  }else{
    const title=APPS.find(a=>a.k===phone.app).n;cx.fillStyle=APPS.find(a=>a.k===phone.app).c;cx.fillRect(sx,cy0-2,sw,10);text(title,sx+3,cy0-1,'#000',1,null);
    const list=(rows,fmt)=>{const start=Math.max(0,phone.list-6);rows.slice(start,start+8).forEach((r,i)=>{const idx=start+i,yy=cy0+11+i*11,sel=idx===phone.list;if(sel){cx.fillStyle='#ffffff';cx.fillRect(sx,yy-2,sw,10);}fmt(r,sx+3,yy,sel);});};
    if(phone.app==='contacts')list(PHONE_BOOK,(k,xx,yy,sel)=>text(CONTACTS[k].name,xx,yy,sel?'#000':CONTACTS[k].col,1,sel?null:'#000'));
    if(phone.app==='texts'){if(phone.view){wrap(phone.view.from+': '+phone.view.text,13).slice(0,9).forEach((l,i)=>richText(l,sx+3,cy0+12+i*9,'#ffffff'));}else if(!texts.length)text('NO MESSAGES',sx+3,cy0+14,'#888');else list(texts,(t,xx,yy,sel)=>text(t.from.slice(0,13),xx,yy,sel?'#000':'#ffffff',1,sel?null:'#000'));}
    if(phone.app==='stocks'){list(STOCKS,(s,xx,yy,sel)=>{const up=s.hist.length<2||s.p>=s.hist[s.hist.length-2];text(s.sym,xx,yy,sel?'#000':'#ffffff',1,sel?null:'#000');textR(s.p.toFixed(1),xx+sw-8,yy,sel?'#000':up?'#60ff60':'#ff6060',1,sel?null:'#000');});
      const s=STOCKS[phone.list];text('OWN: '+(shares[s.sym]||0),sx+3,sy+sh-20,'#ffd23a');text('< SELL10 BUY10 >',sx+1,sy+sh-10,'#aaa');}
    if(phone.app==='dial'){text('DIAL:',sx+3,cy0+14,'#aaa');text(phone.code+((worldT*2|0)%2?'_':''),sx+3,cy0+26,'#ffffff');text('TYPE, ENTER=CALL',sx+3,cy0+50,'#888');text('TRY 1999...',sx+3,cy0+62,'#555');}
    if(phone.app==='save')list([1,2,3],(n,xx,yy,sel)=>{const d=store.get('gta7_slot_'+n);text('SLOT '+n+(d?' '+Math.round(d.pct||0)+'%':' EMPTY'),xx,yy,sel?'#000':'#ffffff',1,sel?null:'#000');});
    if(phone.app==='settings')list(['MUSIC '+settings.music,'SFX '+settings.sfx,'FPS METER '+(settings.fps?'ON':'OFF'),'BIG RADAR '+(mmBig?'ON':'OFF')],(s,xx,yy,sel)=>text(s,xx,yy,sel?'#000':'#ffffff',1,sel?null:'#000'));
  }
  cx.fillStyle='#3a3a42';cx.fillRect(x+30,y+ph-30,36,14);text('MENU',x+36,y+ph-27,'#888',1,null);
}

// ============================================================ PAUSE MENU (map, brief, stats, settings, controls)
const TABS=['MAP','BRIEF','STATS','SETTINGS','CONTROLS'];
const CONTROLS=[['WASD','MOVE / DRIVE'],['MOUSE','AIM'],['LEFT MOUSE','ATTACK / FIRE (DRIVE-BY IN CARS)'],['RIGHT MOUSE','AIM DOWN SIGHTS'],['SHIFT','SPRINT (HELI: DESCEND)'],['SPACE','JUMP / HANDBRAKE / PARACHUTE / HELI UP'],['CTRL','CROUCH (STEALTH)'],['F','ENTER / EXIT VEHICLE'],['E','INTERACT / HORN'],['R','RELOAD'],['TAB (HOLD)','WEAPON WHEEL'],['MOUSE WHEEL','CYCLE WEAPONS'],['Q (HOLD)','RADIO WHEEL   , . = STATIONS'],['H','HEADLIGHTS'],['UP ARROW','PHONE'],['M','INTERACTION MENU'],['Z','BIG RADAR'],['P / ESC','PAUSE MAP']];
function pauseUpdate(dt){
  if(KP('KeyQ')){pauseTab=(pauseTab+TABS.length-1)%TABS.length;sfx('nav');}
  if(KP('KeyE')){pauseTab=(pauseTab+1)%TABS.length;sfx('nav');}
  if(KP('Escape','KeyP')){state='play';sfx('back');return;}
  if(TABS[pauseTab]==='MAP'){
    const sp=140*dt*(K('ShiftLeft')?3:1)*T/4;
    mapCur.x=clamp(mapCur.x+((K('KeyD','ArrowRight')?1:0)-(K('KeyA','ArrowLeft')?1:0))*sp,0,MP);mapCur.y=clamp(mapCur.y+((K('KeyS','ArrowDown')?1:0)-(K('KeyW','ArrowUp')?1:0))*sp,0,MP);
    if(mouse.moved){const m=mapRect();if(mouse.x>m.x&&mouse.x<m.x+m.s*MT&&mouse.y>m.y&&mouse.y<m.y+m.s*MT){mapCur.x=(mouse.x-m.x)/m.s*T;mapCur.y=(mouse.y-m.y)/m.s*T;}mouse.moved=false;}
    if(KP('Enter','Space')||mouse.pressed[0]){waypoint={x:mapCur.x,y:mapCur.y};sfx('menu');}
    if(KP('Backspace')||mouse.pressed[2]){waypoint=null;sfx('back');}
  }
  if(TABS[pauseTab]==='SETTINGS'){
    pauseSel=pauseSel||0;if(KP('ArrowUp','KeyW'))pauseSel=(pauseSel+5)%6;if(KP('ArrowDown','KeyS'))pauseSel=(pauseSel+1)%6;
    const d=KP('ArrowRight','KeyD')?1:KP('ArrowLeft','KeyA')?-1:0,ok=KP('Enter','Space');
    if(d||ok){if(pauseSel===0)settings.music=clamp(settings.music+d,0,10);if(pauseSel===1)settings.sfx=clamp(settings.sfx+d,0,10);if(pauseSel===2&&(ok||d))settings.fps=!settings.fps;if(pauseSel===3&&(ok||d))mmBig=!mmBig;
      if(pauseSel===4&&ok){state='play';openSlots('save');}if(pauseSel===5&&ok){toTitle();}applyVolume();saveSettings();sfx('click');}
  }
}
let pauseSel=0;
const mapRect=()=>({x:8,y:26,s:268/MT});
function drawPause(){
  cx.fillStyle='rgba(0,0,0,0.85)';cx.fillRect(0,0,W,H);
  TABS.forEach((t,i)=>{const x=8+i*78;cx.fillStyle=i===pauseTab?'#ffffff':'#2a2a2a';cx.fillRect(x,6,74,14);text(t,x+37-tw(t)/2,10,i===pauseTab?'#000':'#c0c0c0',1,i===pauseTab?null:'#000');});
  text('Q/E TABS',W-56,H-10,'#666');
  const tab=TABS[pauseTab];
  if(tab==='MAP'){
    const m=mapRect();cx.drawImage(radarImg,RADAR_PAD,RADAR_PAD,MT,MT,m.x,m.y,MT*m.s,MT*m.s);
    const P=(wx,wy)=>({x:m.x+wx/T*m.s,y:m.y+wy/T*m.s});
    for(const b of blipList())drawBlip(P(b.x,b.y),b,0,0,W,H);
    const tg=routeTarget(),rt=getRoute(tg);if(rt){cx.strokeStyle=tg===waypoint?'#d070ff':tg&&tg.contact?tg.contact.col:'#ffd23a';cx.lineWidth=2;cx.beginPath();rt.forEach((p,i)=>{const q=P(p.x,p.y);if(i)cx.lineTo(q.x,q.y);else cx.moveTo(q.x,q.y);});cx.stroke();}
    if(waypoint)drawBlip(P(waypoint.x,waypoint.y),{dot:'#d070ff',big:1},0,0,W,H);
    const pp=P(player.x,player.y);cx.fillStyle=(worldT*4|0)%2?'#ffffff':'#000';cx.fillRect(Math.round(pp.x)-2,Math.round(pp.y)-2,5,5);
    const c=P(mapCur.x,mapCur.y);cx.fillStyle='#ffffff';cx.fillRect(Math.round(c.x)-6,Math.round(c.y),13,1);cx.fillRect(Math.round(c.x),Math.round(c.y)-6,1,13);
    const lx=284;text(district(mapCur.x,mapCur.y)||'',lx,30,'#ffd23a');const sn=streetName(mapCur.x,mapCur.y);if(sn)wrap(sn,18).forEach((l,i)=>text(l,lx,40+i*9,'#c0c0c0'));
    LEGEND.forEach(([ic,n],i)=>{const im=BLIPS[ic];cx.drawImage(im,lx+4-(im.width>>1),76+i*12-(im.height>>1));text(n,lx+12,73+i*12,'#e0e0e0');});
    text('ENTER: WAYPOINT',lx,H-34,'#d070ff');text('BKSP: CLEAR',lx,H-24,'#888');
  }
  if(tab==='BRIEF'){
    text('STORY  '+Math.min(story.idx,STORY.length)+' / '+STORY.length,12,30,'#ffd23a');
    STORY.forEach((m,i)=>text((i<story.idx?'[X] ':i===story.idx?'[>] ':'[ ] ')+m.title,12,44+i*10,i<story.idx?'#6aff7a':i===story.idx?'#ffffff':'#666'));
    if(mission){wrap(curStep().msg,30).forEach((l,i)=>richText(l,210,44+i*10,'#ffffff'));text('CURRENT: '+mission.title,210,30,'#ffd23a');}
    else if(story.idx<STORY.length){const g=CONTACTS[STORY[story.idx].giver];richText('NEXT: SEE ~y~'+g.name+'~d~',210,30,'#ffffff');}
  }
  if(tab==='STATS'){
    const h=Math.floor(stats.time/3600),mn=Math.floor(stats.time/60)%60;
    const L=[['NAME',player.char.name],['TIME PLAYED',h+'H '+mn+'M'],['COMPLETION',Math.round(completion())+'%'],['MISSIONS PASSED',stats.missions],['CASH',fmtMoney(player.money)],['PEOPLE TAKEN OUT',stats.kills],['COPS TAKEN OUT',stats.copsKilled],['CARS WRECKED',stats.wrecks],['STUNT JUMPS',stats.stunts+' / '+ramps.length],['LOST FLOPPIES',found.size+' / '+secrets.length],['STORES ROBBED',stats.robs],['TAXI FARES',stats.fares],['SHOTS FIRED',stats.shots],['FPS (OFFICIAL)','300,000']];
    L.forEach(([k,v],i)=>{text(k,20,32+i*13,'#c0c0c0');textR(String(v),W-20,32+i*13,'#ffffff');});
  }
  if(tab==='SETTINGS'){
    const L=[['MUSIC VOLUME',settings.music],['SFX VOLUME',settings.sfx],['FPS METER',settings.fps?'ON':'OFF'],['BIG RADAR',mmBig?'ON':'OFF'],['SAVE GAME',''],['QUIT TO TITLE','']];
    L.forEach(([k,v],i)=>{const y=36+i*16,sel=i===pauseSel;if(sel){cx.fillStyle='#ffffff';cx.fillRect(16,y-3,W-32,13);}text(k,22,y,sel?'#000':'#fff',1,sel?null:'#000');if(typeof v==='number'){for(let j=0;j<10;j++){cx.fillStyle=j<v?(sel?'#000':'#6aff7a'):'#555';cx.fillRect(W-130+j*10,y,8,7);}}else textR(v,W-24,y,sel?'#000':'#ffd23a',1,sel?null:'#000');});
  }
  if(tab==='CONTROLS')CONTROLS.forEach(([k,v],i)=>{text(k,14,28+i*14,'#70f0f0');text(v,120,28+i*14,'#ffffff');});
}
const completion=()=>clamp((story.idx/STORY.length)*60+(found.size/Math.max(1,secrets.length))*15+(ramps.filter(r=>r.done).length/ramps.length)*15+Math.min(10,stats.robs*2+stats.fares),0,100);

// ============================================================ CUTSCENE
function drawCutscene(){
  const L=cut.lines[cut.i],who=L[0],txt=fillName(L[1]),shown=txt.slice(0,Math.floor(cut.t*40));
  cx.fillStyle='#000';cx.fillRect(0,0,W,34);cx.fillRect(0,H-74,W,74);
  const c=who==='PLAYER'?{name:player.char.name,col:'#ffffff'}:CONTACTS[who];
  let tx=12;
  if(who!=='NARR'){const face=who==='PLAYER'?makeFace(charLook(player.char),'#3a3a5a'):makeFace(c.face,'#2a3a5a');cx.fillStyle='#ffffff';cx.fillRect(9,H-67,52,52);cx.drawImage(face,11,H-65,48,48);tx=70;text(c.name,tx,H-66,c.col);}
  wrap(shown,who==='NARR'?62:53).forEach((l,i)=>richText(l,tx,H-(who==='NARR'?62:54)+i*10,who==='NARR'?'#c8c8c8':'#ffffff'));
  if(cut.t*40>=txt.length&&(worldT*2|0)%2)text('>',W-14,H-12,'#ffd23a');
  text('ENTER: NEXT   ESC: SKIP',W-142,22,'#555');
}

// ============================================================ TITLE / BOOT / SLOTS / CREATOR
let titleSel=0,slotMode='load',slotSel=0,slotReturn='title',creatorMode='new',crSel=0,crChar=null,crOrig=null,crTyped=false;
function drawBoot(){
  cx.fillStyle='#0000a8';cx.fillRect(0,0,W,H);
  const disk=Math.min(47,1+Math.floor(Math.min(stateT/3,bootReady?1:0.9)*46));
  text('C:\\>INSTALL.EXE',8,10,'#c0c0c0');text('GTA 7 SETUP',8,24,'#ffffff');
  text('READING DISK '+disk+' OF 47...',8,44,'#ffff55');
  cx.fillStyle='#000';cx.fillRect(8,58,W-16,10);cx.fillStyle='#55ff55';cx.fillRect(9,59,Math.round((W-18)*disk/47),8);
  ['DETECTING SOUND BLASTER 16... OK','ALLOCATING 640K OF RAM... OK','LOADING PORT_PIXEL.MAP... OK','LOADING 10 RADIO STATIONS... OK','TEACHING POLICE TO DRIVE... MOSTLY OK','CALIBRATING FPS: 300,000... OK'].slice(0,Math.floor(stateT*2)).forEach((l,i)=>text(l,8,80+i*11,'#c0c0c0'));
  if(disk>=47&&stateT>3&&bootReady){text('PLEASE INSERT DISK 48 OF 47.',8,170,'#ff5555');if((worldT*2|0)%2)text('(JUST KIDDING. PRESS ENTER.)',8,184,'#ffffff');}
}
const titleOpts=()=>{const o=[];if(latestSave())o.push('CONTINUE');o.push('NEW GAME','LOAD GAME','CONTROLS');return o;};
function drawTitle(){
  const bands=['#200830','#3a0c48','#5a1050','#801850','#a82848','#d04838','#f07830','#f8b040'];
  bands.forEach((c,i)=>{cx.fillStyle=c;cx.fillRect(0,i*23,W,23);if(i<7){cx.fillStyle=bands[i+1];for(let x=i%2;x<W;x+=2)cx.fillRect(x,i*23+22,1,1);}});
  disc(cx,W/2,170,44,'#ffd860');for(let i=0;i<6;i++){cx.fillStyle=bands[7];cx.fillRect(W/2-50,140+i*8,100,2);}
  const r=rng(4);cx.fillStyle='#14061c';
  for(let x=0;x<W;){const w=12+Math.floor(r()*24),h=40+Math.floor(r()*90);cx.fillRect(x,H-h,w,h);cx.fillStyle='#f0d060';for(let wy=H-h+4;wy<H-4;wy+=6)for(let wx=x+2;wx<x+w-2;wx+=4)if(r()<0.3)cx.fillRect(wx,wy,2,2);cx.fillStyle='#14061c';x+=w+1;}
  text('GTA',70,24,'#ffffff',13,'#000');text('7',300,18,'#ff2848',15,'#000');
  textC('PORT PIXEL STORIES',120,'#ffe040',2);
  const opts=titleOpts();opts.forEach((o,i)=>{const sel=i===titleSel,y=150+i*16;if(sel){cx.fillStyle='rgba(0,0,0,0.6)';cx.fillRect(W/2-70,y-3,140,13);}textC((sel?'> ':'')+o+(sel?' <':''),y,sel?'#ffffff':'#c0a0c0');});
  const mq='+++ ARROWS + ENTER TO PICK +++ WASD DRIVE + WALK +++ MOUSE AIM + FIRE +++ F STEAL CARS +++ UP ARROW FOR YOUR PHONE +++ 13 STORY MISSIONS + SIDE JOBS +++ 10 RADIO STATIONS +++ CITY, BEACH, FARMS AND MOUNT PIXEL +++ ';
  const off=Math.floor(worldT*40)%(tw(mq)+6);cx.fillStyle='#000';cx.fillRect(0,H-12,W,12);text(mq+mq,4-off,H-10,'#40ff40',1,null);
  text('(C) 1996 PEBBLESTAR GAMES',4,H-24,'#ffffff');
}
function titleUpdate(){
  const opts=titleOpts();
  if(KP('ArrowUp','KeyW')){titleSel=(titleSel+opts.length-1)%opts.length;sfx('nav');}
  if(KP('ArrowDown','KeyS')){titleSel=(titleSel+1)%opts.length;sfx('nav');}
  if(KP('Enter','Space')){sfx('menu');const o=opts[titleSel];
    if(o==='CONTINUE'){const s=latestSave();loadSlot(s.slot);}
    if(o==='NEW GAME')openCreator('new');
    if(o==='LOAD GAME'){slotMode='load';slotSel=0;slotReturn='title';state='slots';}
    if(o==='CONTROLS'){state='controls';}}
}
function openSlots(mode){slotMode=mode;slotSel=0;slotReturn=state==='title'?'title':'play';state='slots';}
function slotsUpdate(){
  const n=slotMode==='load'?4:3;
  if(KP('ArrowUp','KeyW')){slotSel=(slotSel+n-1)%n;sfx('nav');}
  if(KP('ArrowDown','KeyS')){slotSel=(slotSel+1)%n;sfx('nav');}
  if(KP(...BACK_KEYS)){state=slotReturn;sfx('back');return;}
  if(KP('Enter','Space')){
    const slot=slotMode==='load'?(slotSel===0?0:slotSel):slotSel+1;
    if(slotMode==='load'){if(store.get('gta7_slot_'+slot)){loadSlot(slot);}else sfx('deny');}
    else{saveSlot(slot);state=slotReturn;}
  }
}
function drawSlots(){
  if(slotReturn==='title')drawTitle();else{drawGame(0);}
  cx.fillStyle='rgba(0,0,0,0.85)';cx.fillRect(40,40,W-80,H-80);
  textC(slotMode==='load'?'LOAD GAME':'SAVE GAME',50,'#ffd23a',2);
  const slots=slotMode==='load'?[0,1,2,3]:[1,2,3];
  slots.forEach((s,i)=>{const d=store.get('gta7_slot_'+s),y=80+i*36,sel=i===slotSel;
    cx.fillStyle=sel?'#ffffff':'#202020';cx.fillRect(56,y,W-112,30);
    const c=sel?'#000':'#ffffff',o=sel?null:'#000';
    text((s===0?'AUTOSAVE':'SLOT '+s)+(d?' - '+d.char.name:' - EMPTY'),64,y+4,c,1,o);
    if(d){text(Math.round(d.pct)+'% COMPLETE   '+fmtMoney(d.money)+'   MISSION '+Math.min(d.storyIdx+1,STORY.length),64,y+16,sel?'#333':'#a0a0a0',1,o);if(d.char)cx.drawImage(makeFace(charLook(d.char),'#3a3a5a'),W-86,y+3,24,24);}
  });
  textC('ENTER: '+(slotMode==='load'?'LOAD':'SAVE')+'   BACKSPACE: BACK',H-54,'#888');
}
const CR_ROWS=['NAME','SKIN','HAIR STYLE','HAIR COLOR','FACIAL HAIR','GLASSES','HAT','HAT COLOR','SHIRT','JACKET','PANTS','RANDOMIZE','DONE'];
const CR_KEY={SKIN:'skin','HAIR STYLE':'hairStyle','HAIR COLOR':'hairCol','FACIAL HAIR':'facial',GLASSES:'glasses',HAT:'hat','HAT COLOR':'hatCol',SHIRT:'shirt',JACKET:'jacket',PANTS:'pants'};
const CR_OPT={skin:'skin',hairStyle:'hairStyle',hairCol:'hairCol',facial:'facial',glasses:'glasses',hat:'hat',hatCol:'hatCol',shirt:'shirt',jacket:'jacket',pants:'pants'};
function openCreator(mode){
  creatorMode=mode;crSel=mode==='new'?0:1;crOrig=mode==='new'?null:JSON.parse(JSON.stringify(player.char));crChar=mode==='new'?defaultChar():JSON.parse(JSON.stringify(player.char));
  crTyped=false;crMsg='';state='creator';typer=creatorTyper;
}
function creatorTyper(e){
  if(state!=='creator'||CR_ROWS[crSel]!=='NAME'||creatorMode!=='new')return false;
  if(e.key==='Backspace'){crChar.name=crChar.name.slice(0,-1);return true;}
  if(/^[a-zA-Z0-9 ]$/.test(e.key)){if(!crTyped){crTyped=true;crChar.name='';}if(crChar.name.length<10){crChar.name+=e.key.toUpperCase();sfx('click');}return true;}
  return false;
}
function creatorUpdate(){
  const rows=CR_ROWS;
  if(KP('ArrowUp')){crSel=(crSel+rows.length-1)%rows.length;if(creatorMode!=='new'&&rows[crSel]==='NAME')crSel=(crSel+rows.length-1)%rows.length;sfx('nav');}
  if(KP('ArrowDown')){crSel=(crSel+1)%rows.length;if(creatorMode!=='new'&&rows[crSel]==='NAME')crSel++;sfx('nav');}
  const row=rows[crSel],k=CR_KEY[row],d=KP('ArrowRight')?1:KP('ArrowLeft')?-1:0;
  if(k&&d){const n=CC[CR_OPT[k]].length;crChar[k]=(crChar[k]+d+n)%n;sfx('click');}
  if(KP('Enter')){
    if(row==='RANDOMIZE'){for(const kk in CR_OPT)crChar[kk]=Math.floor(Math.random()*CC[CR_OPT[kk]].length);sfx('menu');}
    else if(row==='DONE'){
      if(!crChar.name.trim())crChar.name='DANNY';typer=null;sfx('menu');
      if(creatorMode==='new'){newGame(crChar);}
      else{const cost=creatorMode==='wardrobe'?50:0;if(cost&&player.money<cost){sfx('deny');crMsg='NOT ENOUGH CASH. ESC TO LEAVE.';return;}player.money-=cost;player.char=crChar;rebuildPlayerSprite();state='play';}
    }
  }
  if(KP('Escape')||(KP('Backspace')&&row!=='NAME')){typer=null;sfx('back');state=creatorMode==='new'?'title':'play';}
}
function drawCreator(){
  cx.fillStyle='#1a1a24';cx.fillRect(0,0,W,H);
  // mugshot board
  cx.fillStyle='#2a2a3a';cx.fillRect(12,12,150,170);cx.fillStyle='#4a4a5a';for(let y=30;y<170;y+=12){cx.fillRect(12,y,150,1);text(String(7-Math.floor((y-30)/24)),14,y-3,'#6a6a7a',1,null);}
  const look=charLook(crChar);cx.drawImage(makeFace(look,'#2a2a3a'),37,30,100,100);
  cx.fillStyle='#101010';cx.fillRect(30,138,114,30);text('PORT PIXEL P.D.',40,142,'#ffffff');text(crChar.name||'?',40,155,'#ffd23a');
  const spr=makePersonCached(look),fr=spr[Math.floor(worldT*6)%4];
  cx.save();cx.translate(87,214);cx.scale(5,5);cx.rotate(worldT*0.8);cx.drawImage(fr,-5,-5);cx.restore();
  text(creatorMode==='new'?'CREATE YOUR CRIMINAL':creatorMode==='wardrobe'?'THRIFT SHOP ($50)':'WARDROBE',176,10,'#ffd23a',1);
  CR_ROWS.forEach((r,i)=>{
    if(creatorMode!=='new'&&r==='NAME')return;
    const y=26+i*19,sel=i===crSel;if(sel){cx.fillStyle='#ffffff';cx.fillRect(174,y-4,W-180,15);}
    const c=sel?'#000':'#ffffff',o=sel?null:'#000';text(r,180,y,c,1,o);
    const k=CR_KEY[r];let v='';
    if(r==='NAME')v=crChar.name+(sel&&(worldT*2|0)%2?'_':'');
    else if(k){const arr=CC[CR_OPT[k]],val=arr[crChar[k]];
      if(typeof val==='string'&&val[0]==='#'){cx.fillStyle='#000';cx.fillRect(W-30,y-2,14,11);cx.fillStyle=val;cx.fillRect(W-29,y-1,12,9);v='< >';}
      else v='< '+((k==='facial'?CC.facialName:k==='glasses'?CC.glassesName:k==='hat'?CC.hatName:k==='jacket'?CC.jacketName:null)||arr)[crChar[k]]+' >';
      if(k==='jacket'&&val){cx.fillStyle='#000';cx.fillRect(W-30,y-2,14,11);cx.fillStyle=val;cx.fillRect(W-29,y-1,12,9);}
    }
    if(v)textR(String(v).toUpperCase(),W-34,y,sel?'#333':'#c0c0c0',1,o);
  });
  text(crMsg||(CR_ROWS[crSel]==='NAME'?'TYPE YOUR NAME (BACKSPACE DELETES)':'UP/DOWN SELECT  LEFT/RIGHT CHANGE  ENTER OK'),176,H-12,crMsg?'#ff6a6a':'#888');
}
let crMsg='';
const personCache={};
function makePersonCached(look){const k=JSON.stringify(look);return personCache[k]||(personCache[k]=makePerson(look));}
function drawControlsScreen(){drawTitle();cx.fillStyle='rgba(0,0,0,0.88)';cx.fillRect(10,10,W-20,H-20);textC('CONTROLS (GTA V LAYOUT)',16,'#ffd23a');CONTROLS.forEach(([k,v],i)=>{text(k,24,32+i*13,'#70f0f0');text(v,130,32+i*13,'#ffffff');});textC('BACKSPACE: BACK',H-22,'#888');}
