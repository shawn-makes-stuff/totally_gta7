'use strict';
// ============================================================ STATE MACHINE
let state='boot',stateT=0;
function resetSession(){
  cars=[];peds=[];proj=[];parts=[];floats=[];corpses=[];feed=[];subs=[];texts=[];bigM=null;helpBox=null;menu=null;cut=null;waypoint=null;
  wanted.stars=0;wanted.seen=false;wanted.unseenT=0;bustT=0;mission=null;mCar=null;mPeds=[];inter=null;worldStash=null;insideT=null;
  phone.open=false;phone.app='home';phone.call=null;wheel.open=false;
  stats={kills:0,wrecks:0,stunts:0,fares:0,robs:0,copsKilled:0,shots:0,time:0,missions:0,found:0};
  found=new Set();shares={};bests={};tutSeen=new Set();for(const r of ramps)r.done=false;
  story={idx:0,readyT:3,called:-1};gameMin=10*60;weather={rain:0,target:0,t:150};
}
function spawnPersistent(){
  for(const s of vehSpawns){
    const type=s.type||wpick([['sedan',4],['compact',2],['hatch',2],['van',2],['muscle',1],['pickup',1],['suv',1],['sport',1],['moped',1]]);
    const c=makeVeh(type,s.x,s.y,s.a);c.keep=true;
    if(s.roof){c.roof=s.roof;c.z=s.roof.z;}
    cars.push(c);
  }
}
function placePlayer(p){player.x=p.x;player.y=p.y;camFX=p.x;camFY=p.y;camX=clamp(p.x-W/2,0,MP-W);camY=clamp(p.y-H/2,0,MP-H);}
function newGame(ch){
  resetSession();
  player=newPlayer(ch);placePlayer(spots.START);
  spawnPersistent();initPickups();
  for(let i=0;i<24;i++)spawnTraffic(null,60,560,false);
  curSlot=null;state='play';
  tuneIn(1);radioState.on=false;
  startStory();
  tutorial('steal');
}
// ============================================================ SAVES
let curSlot=null;
function saveData(){
  return {v:2,char:player.char,storyIdx:story.idx,money:Math.floor(player.money),hasW:player.hasW,ammo:player.ammo,clip:player.clip,armor:player.armor,chute:player.chute,snack:player.snack,
    found:[...found],stats,shares,bests,tut:[...tutSeen],gameMin,stunts:ramps.map(r=>r.done),pct:completion(),time:Date.now()};
}
function saveSlot(n){
  if(mission&&!mission.side){notify('','~r~CANNOT SAVE DURING A MISSION.~d~');sfx('deny');return;}
  if(store.set('gta7_slot_'+n,saveData())){curSlot=n;notify('','~g~GAME SAVED~d~ TO '+(n?'SLOT '+n:'AUTOSAVE')+'.');sfx('menu');}
}
function autoSave(){store.set('gta7_slot_0',saveData());notify('','~g~AUTOSAVED.~d~');}
function latestSave(){let best=null;for(let n=0;n<=3;n++){const d=store.get('gta7_slot_'+n);if(d&&d.v===2&&(!best||d.time>best.time))best={...d,slot:n};}return best;}
function loadSlot(n){
  const d=store.get('gta7_slot_'+n);if(!d||d.v!==2){sfx('deny');return;}
  resetSession();
  player=newPlayer(d.char);
  Object.assign(player,{money:d.money,shown:d.money,hasW:d.hasW,ammo:d.ammo,clip:d.clip||d.ammo.map(()=>0),armor:d.armor||0,chute:!!d.chute,snack:d.snack||0});
  story.idx=d.storyIdx;story.readyT=4;found=new Set(d.found||[]);stats=Object.assign(stats,d.stats||{});shares=d.shares||{};bests=d.bests||{};tutSeen=new Set(d.tut||[]);gameMin=d.gameMin||600;
  (d.stunts||[]).forEach((v,i)=>{if(ramps[i])ramps[i].done=v;});
  placePlayer({x:spots.MOTEL.x,y:spots.MOTEL.y});
  spawnPersistent();initPickups();for(let i=0;i<24;i++)spawnTraffic(null,60,560,false);
  curSlot=n;state='play';typer=null;bigMsg('PORT PIXEL','WELCOME BACK, '+player.char.name,'#ffffff',3);
}
function toTitle(){state='title';titleSel=0;radioState.on=false;mission=null;}
// ============================================================ DEATH / ARREST
function gameOver(kind){
  if(state!=='play')return;
  state=kind;stateT=0;sfx('dead');
  if(mission)failMission(kind==='wasted'?'YOU DIED.':'YOU GOT ARRESTED.');
  if(player.car){player.car.ai='none';player.car=null;}
  phone.open=false;menu=null;wheel.open=false;
}
function respawn(kind){
  if(player.inside)exitInterior();
  const p=kind==='wasted'?spots.HOSPITAL:spots.POLICE;
  placePlayer(p);player.hp=100;player.car=null;player.roof=null;player.fall=false;player.chuteOpen=false;player.z=0;player.crouch=false;
  wanted.stars=0;wanted.seen=false;bustT=0;
  if(kind==='wasted'){const f=Math.min(player.money,500);player.money-=f;notify('PIXEL GENERAL','HOSPITAL BILL: ~r~'+fmtMoney(f)+'~d~. GET WELL SOON. PAY SOONER.');}
  else{player.hasW=player.hasW.map((h,i)=>i<=1?h:0);player.ammo=player.ammo.map(()=>0);player.clip=player.clip.map(()=>0);player.w=0;const f=Math.min(player.money,500);player.money-=f;notify('PORT PIXEL P.D.','BAIL: ~r~'+fmtMoney(f)+'~d~. YOUR WEAPONS WERE CONFISCATED.');}
  cars=cars.filter(c=>c.ai!=='cop'&&c.ai!=='copheli');peds=peds.filter(p=>!p.law||p.patrol);
  state='play';
}

// ============================================================ UPDATE
function update(dt){
  stateT+=dt;
  if(state==='boot'||state==='title'||state==='creator'){if(!bootReady)bootReady=prefetchChunks(spots.START.x,spots.START.y,12);preChunk=bootReady?1:0;}
  if(state==='boot'){worldT+=dt;if(stateT>3&&bootReady&&(KP('Enter','Space')||mouse.pressed[0])){state='title';sfx('menu');}return;}
  if(state==='title'){worldT+=dt;titleUpdate();return;}
  if(state==='controls'){worldT+=dt;if(KP(...BACK_KEYS,'Enter'))state='title';return;}
  if(state==='slots'){worldT+=dt;slotsUpdate();return;}
  if(state==='creator'){worldT+=dt;creatorUpdate();return;}
  if(state==='cutscene'){worldT+=dt;cutsceneUpdate(dt);updateCamera(dt);return;}
  if(state==='pause'){worldT+=dt*0;pauseUpdate(dt);return;}
  if(state==='wasted'||state==='busted'){
    timeScale=0.3;if(player.inside)interiorUpdate(dt*0.3);else{for(const c of cars)if(c!==player.car&&c.ai==='traffic')trafficStep(c,dt*0.3);for(const p of parts){p.x+=p.vx*dt*0.3;p.y+=p.vy*dt*0.3;p.life-=dt*0.3;}parts=parts.filter(p=>p.life>0);}
    if(stateT>4)respawn(state);return;
  }
  // ----- play
  if(menu){menuUpdate();return;}
  if(!phone.open&&KP('ArrowUp')&&!wheel.open){phone.open=true;phone.app='home';sfx('menu');typer=phoneTyper;}
  else phoneUpdate(dt);
  if(!phone.open&&typer===phoneTyper)typer=null;
  wheelUpdate();
  if(KP('Escape','KeyP')&&!phone.open){state='pause';pauseTab=0;mapCur={x:player.x,y:player.y};sfx('menu');tutorial('map');return;}
  if(KP('Escape')&&phone.open){phone.open=false;}
  if(KP('KeyM'))openInteraction();
  if(KP('KeyZ'))mmBig=!mmBig;
  timeScale=wheel.open?0.25:1;
  const d=dt*timeScale;
  if(player.inside)interiorUpdate(d);
  else{worldUpdate(d);customsCheck();}
  missionUpdate(d);stockTick();
  if(story.idx>=1)tutorial('phone');if(story.idx>=2)tutorial('menu');
  if(shake>0)shake=Math.max(0,shake-dt*20);
  carNameT-=dt;radioT-=dt;distT-=dt;streetT-=dt;
  if(bigM){bigM.t-=dt;if(bigM.t<=0)bigM=null;}
  if(helpBox){helpBox.t-=dt;if(helpBox.t<=0)helpBox=null;}
  if(subs.length){subs[0].t-=dt;if(subs[0].t<=0)subs.shift();}
  for(const f of feed)f.t-=dt;feed=feed.filter(f=>f.t>0);
  if(!player.inside){const dn=district(player.x,player.y);if(dn!==distName){distName=dn;distT=4;}const sn=streetName(player.x,player.y);if(sn&&sn!==streetLast){streetLast=sn;streetT=3;}}
  updateCamera(dt);
}
function ambientAudio(){
  if(!AC)return;
  const play=state==='play'&&player&&!player.inside,c=play&&player.car;
  const siren=play&&wanted.stars>0&&cars.some(k=>k.ai==='cop'&&Math.hypot(k.x-player.x,k.y-player.y)<300);
  setLoop('siren',siren?0.03:0,worldT%0.8<0.4?720:960);
  const sp=c?Math.abs(c.spd):0;
  setLoop('engine',c&&c.cls!=='heli'&&c.cls!=='boat'&&!c.disabled&&c.d.bmx===undefined?0.06:0,36+sp*0.5+(K('KeyW')?8:0));
  setLoop('boat',c&&c.cls==='boat'?0.06:0,40+sp*0.4);
  const lat=c&&c.cls==='car'?Math.abs(-c.vx*Math.sin(c.a)+c.vy*Math.cos(c.a)):0;
  setLoop('skid',c&&(lat>35||(K('Space')&&sp>40&&c.cls==='car'))?0.1:0);
  const rot=play&&cars.some(k=>k.cls==='heli'&&(k===player.car||k.driver)&&Math.hypot(k.x-player.x,k.y-player.y)<300);
  setLoop('rotor',rot?0.05:0,18+((worldT*12)%2));
  setLoop('rain',play?weather.rain*0.05:0);
  setLoop('wind',play&&(player.fall||(c&&c.cls==='heli'&&c.z>60))?0.08:0);
}
// ============================================================ RENDER
function drawGame(dt){
  if(player.inside&&inter)drawInteriorScene();else drawWorld();
  drawHUD(dt);
  if(wheel.open)drawWheel();
  drawPhone();
  if(menu)drawMenu();
}
function render(dt){
  cx.fillStyle='#000';cx.fillRect(0,0,W,H);
  if(state==='boot')return drawBoot();
  if(state==='title')return drawTitle();
  if(state==='controls')return drawControlsScreen();
  if(state==='slots')return drawSlots();
  if(state==='creator')return drawCreator();
  if(state==='cutscene'){if(player.inside&&inter)drawInteriorScene();else drawWorld();return drawCutscene();}
  drawGame(dt);
  if(state==='pause')drawPause();
  if(state==='wasted'||state==='busted'){
    cx.globalCompositeOperation='saturation';cx.fillStyle='#808080';cx.globalAlpha=Math.min(1,stateT);cx.fillRect(0,0,W,H);cx.globalAlpha=1;cx.globalCompositeOperation='source-over';
    cx.fillStyle=state==='wasted'?'rgba(120,0,0,0.3)':'rgba(0,0,120,0.3)';cx.fillRect(0,0,W,H);
    if(stateT>0.8){panel(0,108,W,40,0.6);textC(state==='wasted'?'FLATLINED':'BUSTED',114,state==='wasted'?'#ff3030':'#6080ff',4);}
  }
}
// ============================================================ BOOT
genWorld();
for(const s of stairs)(s.b.stairsList=s.b.stairsList||[]).push(s);
radarImg=renderRadar();initTrials();
let preChunk=0,bootReady=false; // ground around the start is pre-rendered during the boot screen
// dev shortcut for screenshots: index.html#dev,x,y,hour[,vehicle]  (x/y in tiles)
if(typeof location!=='undefined'&&location.hash.startsWith('#dev')){
  const [,x,y,hr,veh]=location.hash.slice(1).split(',');
  newGame(defaultChar());endCutscene();mission=null;subs=[];helpBox=null;
  if(x)placePlayer({x:+x*T,y:+y*T});if(hr)gameMin=+hr*60;
  if(veh==='map'){state='pause';pauseTab=0;mapCur={x:player.x,y:player.y};}
  else if(veh==='roof'){let b=null,bd=1e9;for(const st of stairs){const d=Math.hypot(st.x-player.x,st.y-player.y);if(d<bd){bd=d;b=st;}}player.roof=b.b;player.z=b.b.z;player.x=b.rx;player.y=b.ry;}
  else if(veh){const c=spawnNear(veh);enterVeh(c);}
  for(let i=0;i<30;i++)spawnTraffic(null,40,400,false);
  for(let i=0;i<400;i++){worldUpdate(1/60);}updateCamera(10);
}
let last=performance.now();
function frame(now){
  requestAnimationFrame(frame);
  const raw=(now-last)/1000;last=now;const dt=Math.min(0.05,Math.max(0,raw));realFps=realFps*0.95+(1/Math.max(raw,0.001))*0.05;
  try{update(dt);musicTick(dt);ambientAudio();render(dt);}catch(e){console.error(e);}
  endInputFrame();
}
requestAnimationFrame(frame);
