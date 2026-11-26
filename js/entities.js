'use strict';
// ============================================================ STATE
let player=null,cars=[],peds=[],proj=[],parts=[],floats=[],pickups=[],corpses=[];
const decals=[];let decalI=0;
let shake=0,worldT=0,gameMin=10*60,copSpawnT=0,popT=0,bustT=0,timeScale=1;
const wanted={stars:0,lx:0,ly:0,seen:false,unseenT:0,flash:0};
let weather={rain:0,target:0,t:120};
let stats={kills:0,wrecks:0,stunts:0,fares:0,robs:0,copsKilled:0,shots:0,time:0,missions:0,found:0};
const GRAV=420;

const WEAPONS=[
  {name:'FISTS',icon:'fist',melee:1,rate:0.35,dmg:20},
  {name:'BASEBALL BAT',icon:'bat',melee:1,rate:0.5,dmg:45},
  {name:'PISTOL',icon:'pistol',rate:0.25,dmg:34,spread:0.04,clip:12,snd:'shot',speed:520,life:0.6},
  {name:'SMG',icon:'smg',rate:0.07,dmg:18,spread:0.12,clip:30,snd:'smg',auto:1,speed:520,life:0.55},
  {name:'SHOTGUN',icon:'shotgun',rate:0.8,dmg:22,spread:0.32,pellets:7,clip:8,snd:'shotgun',speed:480,life:0.28},
  {name:'ASSAULT RIFLE',icon:'rifle',rate:0.1,dmg:28,spread:0.06,clip:30,snd:'rifle',auto:1,speed:620,life:0.7},
  {name:'SNIPER RIFLE',icon:'sniper',rate:1.2,dmg:150,spread:0,clip:5,snd:'sniper',speed:900,life:1.1,pierce:1},
  {name:'FLAMETHROWER',icon:'flame',rate:0.04,kind:'f',clip:200,auto:1},
  {name:'GRENADES',icon:'grenade',rate:0.8,kind:'g',clip:1,snd:'throw'},
  {name:'RPG',icon:'rocket',rate:1.2,kind:'r',clip:1,snd:'rocket'},
];
const HELD={2:[[8,5,3,1,'#2a2a2a']],3:[[8,5,4,2,'#2a2a2a'],[9,7,1,1,'#2a2a2a']],4:[[8,5,6,1,'#5a3a1a'],[11,5,3,1,'#2a2a2a']],5:[[8,5,6,1,'#2a2a2a'],[8,6,2,1,'#5a3a1a']],6:[[8,5,8,1,'#2a2a2a'],[10,4,2,1,'#101010']],7:[[8,4,6,3,'#5a5a5a'],[14,5,1,1,'#ff8020']],8:[[8,5,2,2,'#2a5a2a']],9:[[6,4,10,3,'#3a5a3a'],[16,5,1,1,'#e02020']],1:[[8,6,6,1,'#8a5a2a']]};

function newPlayer(ch){
  return {x:0,y:0,a:0,z:0,vz:0,hp:100,armor:0,car:null,w:0,hasW:[1,0,0,0,0,0,0,0,0,0],ammo:[0,0,0,0,0,0,0,0,0,0],clip:[0,0,0,0,0,0,0,0,0,0],reloadT:0,
    money:0,shown:0,walk:0,cd:0,hurt:0,punchT:0,punchSide:0,roof:null,chute:false,chuteOpen:false,fall:false,inside:null,crouch:false,jumpT:0,aimA:0,aiming:false,
    char:ch,spr:makePerson(charLook(ch)),snack:2,sprintT:0,lastFire:0};
}
const rebuildPlayerSprite=()=>{player.spr=makePerson(charLook(player.char));};
function giveWeapon(i,ammo){
  player.hasW[i]=1;const w=WEAPONS[i];if(w.melee)return;
  player.ammo[i]+=ammo;if(player.clip[i]===0){const n=Math.min(w.clip,player.ammo[i]);player.clip[i]=n;player.ammo[i]-=n;}
}

// ============================================================ HELPERS
const onScreen=(x,y,m=0)=>x>camX-m&&x<camX+W+m&&y>camY-m&&y<camY+H+m;
function part(x,y,vx,vy,life,col,sz=1,z=0){if(parts.length<900)parts.push({x,y,vx,vy,life,col,sz,z});}
function floatText(x,y,s,col='#6aff7a'){floats.push({x,y,s,col,t:1.4});}
function decal(x,y,k,a=0){decals[decalI]={x,y,k,a,t:k==='skid'?40:120};decalI=(decalI+1)%1600;}
function groundZ(x,y){const b=roofAt(x,y);return b?b.z:0;}
function losClear(x1,y1,x2,y2){const d=Math.hypot(x2-x1,y2-y1),n=Math.ceil(d/10);for(let i=1;i<n;i++){const t=tAtP(x1+(x2-x1)*i/n,y1+(y2-y1)*i/n);if(t===TBL)return false;}return true;}

// ============================================================ VEHICLES
function makeVeh(type,x,y,a,col){
  const d=CARS[type];
  return {type,d,cls:d.cls,col:col||pick(d.cols),x,y,a,vx:0,vy:0,spd:0,hp:d.hp,maxhp:d.hp,z:0,vz:0,ai:'none',driver:false,burn:0,wreck:false,disabled:false,
    stuck:0,back:0,wait:0,ghost:0,exitT:0,lights:false,rot:0,sink:0,upg:{eng:0,arm:0},cruise:rnd(48,78),li:0,roof:null,airT:0};
}
function carHitsWall(c,x,y,a){
  const fx=Math.cos(a),fy=Math.sin(a),hl=c.L2||c.d.L/2-1,hw=c.d.W/2-1;
  for(const [u,v] of [[hl,hw],[hl,-hw],[-hl,hw],[-hl,-hw],[0,hw],[0,-hw]]){
    const px=x+fx*u-fy*v,py=y+fy*u+fx*v,t=tAtP(px,py);
    if(c.cls==='boat'){if(!isWater(t))return true;continue;}
    if(carSolid(t)){if(t===TBL&&c.z>0){const b=roofAt(px,py);if(b&&b.z<c.z)continue;}return true;}
  }
  return false;
}
function damageVeh(c,dmg,byP,fx){
  if(c.wreck||dmg<=0)return;
  c.hp-=dmg*(1-c.upg.arm*0.2);
  if(byP){c.byP=true;if(c.type==='cop'||c.type==='swat'||c.type==='copheli')crime(c.x,c.y,1,true,true);}
  if(fx){sfx('crash',c.x,c.y);for(let i=0;i<5;i++)part(c.x,c.y,rnd(-60,60),rnd(-60,60),0.25,'#ffe080');}
  if(c.ai==='traffic'&&byP&&dmg>5){c.ai='none';c.exitT=rnd(0.4,1.2);}
  if(c.type==='armored'&&!c.robbed&&c.hp<c.maxhp*0.5){c.robbed=true;for(let i=0;i<4;i++)pickups.push({x:c.x-Math.cos(c.a)*14+rnd(-8,8),y:c.y-Math.sin(c.a)*14+rnd(-8,8),kind:'bag',val:ri(250,750),tmp:40,t:0});if(byP){crime(c.x,c.y,2,false);notify('NEWS','ARMORED TRUCK HIT! CASH ON THE STREET!');}}
  if(c.hp<=0&&!c.disabled){c.disabled=true;if(c!==player.car&&c.driver&&c.ai!=='cop')c.exitT=0.6;}
  if(c.hp<=-c.maxhp*0.5&&c.burn<=0){c.burn=rnd(5,7);if(c!==player.car){c.ai='none';ejectDriver(c);}}
}
function physStep(c,thr,steer,hand,dt){
  const d=c.d;
  if(c.sink>0){c.sink-=dt;c.vx*=0.95;c.vy*=0.95;c.x+=c.vx*dt;c.y+=c.vy*dt;return;}
  if(c.disabled||c.wreck)thr=0;
  // airborne (stunt jumps)
  if(c.z>0||c.vz>0){
    c.airT+=dt;c.vz-=GRAV*0.55*dt;c.z+=c.vz*dt;const nx=c.x+c.vx*dt,ny=c.y+c.vy*dt;
    if(!carHitsWall(c,nx,ny,c.a)){c.x=nx;c.y=ny;}else{c.vx*=-0.3;c.vy*=-0.3;damageVeh(c,30,c===player.car,true);}
    if(c.z<=0){c.z=0;const fall=-c.vz;c.vz=0;sfx('land',c.x,c.y);for(let i=0;i<8;i++)part(c.x,c.y,rnd(-50,50),rnd(-50,50),0.4,'#a09080',2);
      if(fall>160)damageVeh(c,(fall-160)*0.25,false,true);if(c===player.car&&c.jump)landJump(c);}
    return;
  }
  let fx=Math.cos(c.a),fy=Math.sin(c.a);
  let fwd=c.vx*fx+c.vy*fy,lat=-c.vx*fy+c.vy*fx;
  const t=tAtP(c.x,c.y),off=c.cls==='car'||c.cls==='bike'?offroadT(t):false;
  let max=d.max*(1+c.upg.eng*0.12)*(off&&!d.off?0.55:1)*(c.hp<0?0.5:1),acc=d.acc*(1+c.upg.eng*0.15)*(off&&!d.off?0.6:1);
  if(thr>0)fwd+=(fwd<-5?acc*2.5:acc)*dt;
  else if(thr<0)fwd-=(fwd>5?acc*2.5:acc*0.7)*dt;
  else fwd-=Math.sign(fwd)*Math.min(Math.abs(fwd),(c.cls==='boat'?30:50)*dt);
  if(c.cls!=='boat'){const dh=heightAt(c.x+fx*10,c.y+fy*10)-heightAt(c.x-fx*10,c.y-fy*10);fwd-=dh*7*dt;}
  if(hand)fwd-=Math.sign(fwd)*Math.min(Math.abs(fwd),90*dt);
  fwd=clamp(fwd,-max*0.35,max);
  const grip=c.cls==='boat'?2.2:(hand?1.2:(weather.rain>0.5?6:10)*(off&&!d.off?0.6:1));
  lat-=lat*Math.min(1,grip*dt);
  const na=c.a+steer*(c.cls==='bike'?3.4:2.8)*clamp(fwd/50,-1,1)*(hand?1.5:1)*dt;
  fx=Math.cos(na);fy=Math.sin(na);
  const vx=fwd*fx-lat*fy,vy=fwd*fy+lat*fx,nx=c.x+vx*dt,ny=c.y+vy*dt;
  if(!carHitsWall(c,nx,ny,na)){c.x=nx;c.y=ny;c.a=na;c.vx=vx;c.vy=vy;}
  else{
    let impact;
    if(!carHitsWall(c,nx,c.y,na)){c.x=nx;c.a=na;impact=Math.abs(vy);c.vx=vx*0.9;c.vy=-vy*0.2;}
    else if(!carHitsWall(c,c.x,ny,na)){c.y=ny;c.a=na;impact=Math.abs(vx);c.vy=vy*0.9;c.vx=-vx*0.2;}
    else{impact=Math.hypot(vx,vy);c.vx=-vx*0.3;c.vy=-vy*0.3;}
    if(impact>80)damageVeh(c,(impact-70)*0.15,c===player.car,true);
  }
  c.spd=c.vx*Math.cos(c.a)+c.vy*Math.sin(c.a);
  // skid marks / wakes
  if(c.cls==='car'&&Math.abs(lat)>40&&Math.random()<0.8){for(const s of [-1,1])decal(c.x-fx*c.d.L/2.5-fy*s*c.d.W/2.5,c.y-fy*c.d.L/2.5+fx*s*c.d.W/2.5,'skid');}
  if(c.cls==='boat'&&Math.abs(c.spd)>30&&Math.random()<0.6)part(c.x-fx*c.d.L/2,c.y-fy*c.d.L/2,rnd(-10,10),rnd(-10,10),0.8,'#d0e8ff',2);
  // water: cars sink
  if(c.cls!=='boat'&&isWater(tAtP(c.x,c.y))){c.sink=2.5;sfx('splash',c.x,c.y);for(let i=0;i<14;i++)part(c.x,c.y,rnd(-50,50),rnd(-50,50),0.6,'#c0e0ff',2);if(c===player.car){exitVeh(true);}c.ai='none';ejectDriver(c);}
  // ramps
  if(c===player.car&&c.cls!=='boat'&&Math.abs(c.spd)>70)for(const rp of ramps){
    const dx=c.x-rp.x,dy=c.y-rp.y;if(Math.abs(dx)>14||Math.abs(dy)>14)continue;
    const along=Math.cos(rp.a)*Math.cos(c.a)+Math.sin(rp.a)*Math.sin(c.a);if(along<0.6||c.spd<0)continue;
    c.vz=Math.min(c.spd*0.7,170);c.z=0.1;c.jump={x:c.x,y:c.y,rp};c.airT=0;sfx('jump');break;
  }
}
function landJump(c){
  const d=Math.hypot(c.x-c.jump.x,c.y-c.jump.y),rp=c.jump.rp;c.jump=null;
  if(d>90){stats.stunts++;const bonus=rp.done?100:500;rp.done=true;player.money+=bonus;bigMsg(rp.done&&bonus===100?'STUNT JUMP':'UNIQUE STUNT BONUS!','+'+fmtMoney(bonus)+'   '+Math.round(d/T*2)+' FT','#ffd23a',2.5);sfx('stunt');}
}
function heliStep(c,inp,dt){
  c.rot+=dt*(c.driver||c===player.car?40:0);
  const gz=groundZ(c.x,c.y);
  if(c.wreck){c.z=Math.max(gz,c.z-120*dt);return;}
  if(inp){
    c.a+=inp.yaw*2.2*dt;
    const fx=Math.cos(c.a),fy=Math.sin(c.a);
    if(c.z>gz+4){c.vx+=fx*inp.fwd*c.d.acc*dt;c.vy+=fy*inp.fwd*c.d.acc*dt;}
    c.vz=inp.lift*70;if(c.disabled)c.vz=-60;
  }
  c.vx*=1-1.2*dt;c.vy*=1-1.2*dt;const sp=Math.hypot(c.vx,c.vy);if(sp>c.d.max){c.vx*=c.d.max/sp;c.vy*=c.d.max/sp;}
  c.z=clamp(c.z+c.vz*dt,gz,170);
  const nx=c.x+c.vx*dt,ny=c.y+c.vy*dt,nb=roofAt(nx,ny);
  if(nb&&nb.z>c.z-2&&nb!==roofAt(c.x,c.y)){c.vx*=-0.5;c.vy*=-0.5;damageVeh(c,15,c===player.car,true);}
  else if(nx>0&&ny>0&&nx<MP&&ny<MP){c.x=nx;c.y=ny;}
  if(c.z<=gz+0.5){c.z=gz;c.vx*=1-4*dt;c.vy*=1-4*dt;c.roof=roofAt(c.x,c.y);}else c.roof=null;
  c.spd=Math.hypot(c.vx,c.vy);
}
function planeStep(c,inp,dt){
  const d=c.d,gz=groundZ(c.x,c.y),air=c.z>gz+0.5;
  c.rot+=dt*(inp&&!c.disabled?40:0);
  if(c.sink>0){c.sink-=dt;return;}
  if(c.wreck){if(c.z>0)c.z=Math.max(0,c.z-120*dt);return;}
  let s=Math.max(0,c.spd||0);
  if(inp&&!c.disabled)s+=(inp.thr>0?d.acc:inp.thr<0?-d.acc*1.6:0)*dt;
  s-=s*(air?0.06:0.3)*dt+(air?0:6*dt);s=clamp(s,0,d.max);
  if(inp)c.a+=inp.turn*(air?1.3:1.5*clamp(s/50,0,1))*dt;
  let vz=0;
  if(air){vz=inp?inp.pitch*60:-50;if(s<80||c.disabled)vz=Math.min(vz,-75);c.z=clamp(c.z+vz*dt,gz,240);}
  else if(inp&&inp.pitch>0&&s>110){c.z=gz+1;sfx('jump');}
  const fx=Math.cos(c.a),fy=Math.sin(c.a),nx=clamp(c.x+fx*s*dt,30,MP-30),ny=clamp(c.y+fy*s*dt,30,MP-30);
  if(c.z>gz+0.5){
    if(blocksAt(nx,ny,c.z)){damageVeh(c,c.maxhp*2,c===player.car,true);s=0;}else{c.x=nx;c.y=ny;}
    const g2=groundZ(c.x,c.y);
    if(c.z<=g2+0.5){c.z=g2;sfx('land',c.x,c.y);if(vz<-65||isWater(tAtP(c.x,c.y)))damageVeh(c,c.maxhp*0.9,c===player.car,true);}
  }else{
    if(!carHitsWall(c,nx,ny,c.a)){c.x=nx;c.y=ny;}else{if(s>60)damageVeh(c,(s-50)*0.4,c===player.car,true);s=0;}
    if(isWater(tAtP(c.x,c.y))&&c.z<=0.5){c.sink=2.5;sfx('splash',c.x,c.y);if(c===player.car)exitVeh(true);}
  }
  c.spd=s;c.vx=fx*s;c.vy=fy*s;
}
function ejectDriver(c){
  if(!c.driver)return;c.driver=false;
  const s=Math.random()<0.5?1:-1,px=c.x-Math.sin(c.a)*s*(c.d.W/2+5),py=c.y+Math.cos(c.a)*s*(c.d.W/2+5);
  const ok=!footSolid(tAtP(px,py))&&!isWater(tAtP(px,py));
  const law=c.type==='cop'||c.type==='swat';
  const p=newPed(ok?px:c.x,ok?py:c.y,c.type==='swat'?'swat':law?'cop':'normal');
  if(!law){p.flee=6;p.fx=player.x;p.fy=player.y;}
  if(!isWater(tAtP(p.x,p.y)))peds.push(p);
}

// ============================================================ TRAFFIC AI (lanes + traffic lights)
const laneOff=(type,dir,li)=>{const L=LANES[type||2][dir];return L[Math.min(li,L.length-1)];};
function curSegType(c){const horiz=c.dir%2===0;if(horiz){const kx=Math.floor(c.x/T/CELL);return segH(kx,c.k)||segH(kx-1,c.k)||2;}const ky=Math.floor(c.y/T/CELL);return segV(c.k,ky)||segV(c.k,ky-1)||2;}
function plan(c){
  const horiz=c.dir%2===0,s=horiz?DX[c.dir]:DY[c.dir],pos=(horiz?c.x:c.y)/T;
  const n=s>0?Math.floor((pos-0.5)/CELL)+1:Math.ceil((pos-3.5)/CELL)-1;
  const nodeX=horiz?n:c.k,nodeY=horiz?c.k:n,type=curSegType(c),opts=[];
  if(n>=0&&n<=NC&&nodeOn(nodeX,nodeY)){
    const straight=horiz?(s>0?segH(n,c.k):segH(n-1,c.k)):(s>0?segV(c.k,n):segV(c.k,n-1));
    if(straight)opts.push([c.dir,straight],[c.dir,straight],[c.dir,straight]);
    if(horiz){if(segV(n,c.k))opts.push([1,segV(n,c.k)]);if(segV(n,c.k-1))opts.push([3,segV(n,c.k-1)]);}
    else{if(segH(c.k,n))opts.push([0,segH(c.k,n)]);if(segH(c.k-1,n))opts.push([2,segH(c.k-1,n)]);}
  }
  const li=c.li;
  if(!opts.length){ // dead end: U-turn now
    const rev=(c.dir+2)%4;c.nd=rev;c.turnAt=(horiz?c.x:c.y)+s*2;c.newPerp=(c.k*CELL+laneOff(type,rev,li))*T;c.newK=c.k;c.lightNode=null;c.stopAt=null;return;
  }
  const [nd,nt]=pick(opts);
  c.nd=nd;
  if(nd===c.dir){c.turnAt=(n*CELL+2)*T;c.newPerp=(c.k*CELL+laneOff(nt,nd,li))*T;c.newK=c.k;}
  else{c.newPerp=(n*CELL+laneOff(nt,nd,li))*T;c.turnAt=c.newPerp;c.newK=n;}
  c.lightNode=hasLights(nodeX,nodeY)?[nodeX,nodeY]:null;
  c.stopAt=s>0?n*CELL*T-4-c.d.L/2:(n*CELL+4)*T+4+c.d.L/2;
}
function trafficStep(c,dt){
  const horiz=c.dir%2===0,fx=DX[c.dir],fy=DY[c.dir],s=horiz?fx:fy;let want=c.cruise;
  if(c.ghost>0)c.ghost-=dt;
  else{
    const ax=c.x+fx*(c.d.L/2+8),ay=c.y+fy*(c.d.L/2+8),bx=c.x+fx*(c.d.L/2+24),by=c.y+fy*(c.d.L/2+24);
    for(const o of cars){if(o===c||o.cls==='heli'||o.cls==='boat')continue;
      if(Math.abs(o.x-ax)<10&&Math.abs(o.y-ay)<10){want=0;break;}
      if(Math.abs(o.x-bx)<12&&Math.abs(o.y-by)<12)want=Math.min(want,22);}
    if(!player.car&&!player.roof&&Math.abs(player.x-ax)<10&&Math.abs(player.y-ay)<10)want=0;
    for(const p of peds)if(!p.dead&&Math.abs(p.x-ax)<7&&Math.abs(p.y-ay)<7){want=0;break;}
  }
  const along=horiz?c.x:c.y;
  if(c.lightNode&&c.stopAt!==null){
    const toStop=(c.stopAt-along)*s;
    if(toStop>-1){const L=lightFor(c.lightNode[0],c.lightNode[1],horiz,worldT);if(L==='r'||(L==='y'&&toStop>16)){if(toStop<70)want=Math.min(want,Math.max(0,toStop*1.4));if(toStop<1.5)want=0;}}
  }
  c.spd+=clamp(want-c.spd,-190*dt,70*dt);
  if(c.spd<2&&want===0){c.wait+=dt;if(c.wait>3&&!c.honked){c.honked=1;sfx('horn',c.x,c.y);}if(c.wait>7&&!c.lightNode){c.ghost=1.2;c.wait=0;c.honked=0;}}
  else{c.wait=0;c.honked=0;}
  let na=along+s*c.spd*dt;const turn=(na-c.turnAt)*s>=0;if(turn)na=c.turnAt;
  if(horiz)c.x=na;else c.y=na;
  if(turn){
    // same axis (straight / U-turn): move to the new lane; perpendicular turn: old perp becomes the new along
    if(c.nd%2===c.dir%2){if(horiz)c.y=c.newPerp;else c.x=c.newPerp;}
    c.dir=c.nd;c.k=c.newK;plan(c);
  }
  c.a+=angDiff(c.a,DA[c.dir])*Math.min(1,8*dt);
  c.vx=DX[c.dir]*c.spd;c.vy=DY[c.dir]*c.spd;
  c.lights=isNight();
}
function spawnTraffic(type,minD,maxD,checkScreen=true,near){
  const P=near||player;
  for(let tries=0;tries<30;tries++){
    const horiz=Math.random()<0.5,k=clamp(Math.round(((horiz?P.y:P.x)/T-2)/CELL)+ri(-2,2),0,NC);
    const kk=clamp(Math.floor((horiz?P.x:P.y)/T/CELL)+ri(-2,2),0,NC-1),st=horiz?segH(kk,k):segV(k,kk);if(!st)continue;
    const d=horiz?pick([0,2]):pick([1,3]),li=st===1?ri(0,1):0,perp=(k*CELL+laneOff(st,d,li))*T,along=(kk*CELL+rnd(5,15))*T;
    const x=horiz?along:perp,y=horiz?perp:along;
    const dd=Math.hypot(x-P.x,y-P.y);if(dd<minD||dd>maxD||(checkScreen&&onScreen(x,y,30)))continue;
    if(cars.some(c=>Math.abs(c.x-x)<28&&Math.abs(c.y-y)<28))continue;
    const z=zoneAtP(x,y),tlist=RURAL_Z.has(z)?TRAFFIC.country:z==='suburb'||z==='industrial'?TRAFFIC.suburb:TRAFFIC.city;
    const c=makeVeh(type||wpick(tlist),x,y,DA[d]);
    c.ai='traffic';c.dir=d;c.k=k;c.li=li;c.driver=true;c.spd=c.cruise;if(RURAL_Z.has(z))c.cruise+=20;plan(c);cars.push(c);return c;
  }
  return null;
}

// ============================================================ POLICE
const COP_CARS=[0,1,2,3,4,5];
const RURAL_Z=new Set(['country','mountain','forest','farm','beach','airfield','fort','lake','water']);
function lawSees(x,y,r0){
  const cr=player.crouch?0.6:1;
  for(const c of cars){if(c.wreck||!(c.ai==='cop'||c.ai==='copheli'))continue;const d=Math.hypot(c.x-x,c.y-y);
    if(c.cls==='heli'){if(d<240*cr)return true;}else if(d<(r0||170)*cr&&(d<40||losClear(c.x,c.y,x,y))&&!(player.roof&&d>60))return true;}
  for(const p of peds){if(p.dead||!p.law)continue;const d=Math.hypot(p.x-x,p.y-y);if(d<(r0||140)*cr&&(d<30||losClear(p.x,p.y,x,y))&&!(player.roof&&d>60))return true;}
  return false;
}
function setStars(n){
  if(heatLocked())return;
  n=clamp(n,0,5);if(n>wanted.stars){wanted.stars=n;sfx('star');tutorial('wanted');}
  wanted.lx=player.x;wanted.ly=player.y;wanted.seen=true;wanted.unseenT=0;
}
// crime: minimum level `lvl`; if `inc` and already wanted, add one level. Witnesses phone it in if no cop sees.
function crime(x,y,lvl,witnessable=true,inc=false){
  if(heatLocked())return;
  const target=inc&&wanted.stars>0?Math.max(lvl,wanted.stars+1):Math.max(lvl,wanted.stars);
  if(target<=wanted.stars&&wanted.stars>0){wanted.lx=player.x;wanted.ly=player.y;return;}
  if(lawSees(x,y)){setStars(target);return;}
  if(!witnessable)return;
  // witnesses are not guaranteed: chance depends on the crime, and they need a few seconds to dial
  const chance=witnessable===true?0.3:witnessable;if(Math.random()>chance)return;
  for(const p of peds)if(!p.dead&&!p.law&&!p.animal&&!p.hostile&&p.witness<=0&&Math.hypot(p.x-x,p.y-y)<100){p.witness=rnd(6,9);p.wLvl=target;p.flee=8;p.fx=x;p.fy=y;break;}
}
function wantedUpdate(dt){
  if(wanted.stars<=0){wanted.seen=false;return;}
  wanted.flash+=dt;
  const sees=lawSees(player.x,player.y);
  if(sees){wanted.seen=true;wanted.unseenT=0;wanted.lx=player.x;wanted.ly=player.y;}
  else{wanted.seen=false;wanted.unseenT+=dt;if(wanted.unseenT>8+wanted.stars*5){wanted.stars=0;notify('','~g~WANTED LEVEL CLEARED~d~');for(const c of cars)c.lights=c.ai==='traffic'?c.lights:false;}}
  copSpawnT-=dt;
  const nCars=cars.filter(c=>c.ai==='cop').length,nHeli=cars.filter(c=>c.ai==='copheli').length;
  if(copSpawnT<=0&&nCars<COP_CARS[wanted.stars]&&!player.inside){copSpawnT=2.5;const c=spawnTraffic(wanted.stars>=4&&Math.random()<0.35?'swat':'cop',260,480,true,{x:wanted.lx,y:wanted.ly});if(c){c.ai='cop';c.vx=Math.cos(c.a)*70;c.vy=Math.sin(c.a)*70;}}
  const wantHeli=wanted.stars>=5?2:wanted.stars>=3?1:0;
  if(nHeli<wantHeli&&Math.random()<dt*0.3&&!player.inside){const a=rnd(0,TAU),h=makeVeh('copheli',wanted.lx+Math.cos(a)*350,wanted.ly+Math.sin(a)*350,a+PI);h.z=110;h.ai='copheli';h.driver=true;h.gun=2;cars.push(h);}
  if(bustT>0){bustT-=dt;if(bustT>1.4)gameOver('busted');}
}
function copDrive(c,dt){
  const tgt=wanted.seen?player:{x:wanted.lx,y:wanted.ly};
  if(wanted.stars===0){physStep(c,1,clamp(angDiff(c.a,Math.atan2(c.y-player.y,c.x-player.x))*2,-1,1),false,dt);return;}
  c.rt=(c.rt||0)-dt;
  const dp=Math.hypot(tgt.x-c.x,tgt.y-c.y);
  let goal=tgt;
  if(dp>110||!losClear(c.x,c.y,tgt.x,tgt.y)){
    if(c.rt<=0||!c.path){c.path=route(c,tgt);c.rt=0.8;}
    while(c.path.length>1&&Math.hypot(c.path[0].x-c.x,c.path[0].y-c.y)<26)c.path.shift();
    goal=c.path[0]||tgt;
  }
  const want=Math.atan2(goal.y-c.y,goal.x-c.x),da=angDiff(c.a,want);
  let thr=1,steer=clamp(da*2,-1,1);
  if(Math.abs(da)>1.1&&c.spd>55)thr=-1;
  if(!player.car&&dp<75)thr=c.spd>15?-1:0;
  if(c.back>0){c.back-=dt;thr=-1;steer=-steer;}
  else if(Math.abs(c.spd)<8){c.stuck+=dt;if(c.stuck>0.8){c.back=0.7;c.stuck=0;}}else c.stuck=0;
  physStep(c,thr,steer,false,dt);
  c.lights=true;
  if(wanted.seen&&dp<70&&Math.abs(c.spd)<40&&(!player.car||Math.abs(player.car.spd)<20)){
    c.ai='none';c.driver=false;
    for(const s of [-1,1]){const px=c.x-Math.sin(c.a)*s*(c.d.W/2+5),py=c.y+Math.cos(c.a)*s*(c.d.W/2+5);if(!footSolid(tAtP(px,py)))peds.push(newPed(px,py,c.type==='swat'?'swat':'cop'));}
  }
}
function copHeliStep(c,dt){
  const tgt=wanted.seen?player:{x:wanted.lx,y:wanted.ly};
  if(wanted.stars===0){c.vx+=Math.cos(c.a)*80*dt;c.vy+=Math.sin(c.a)*80*dt;heliStep(c,{yaw:0,fwd:1,lift:0.3},dt);return;}
  const dx=tgt.x-c.x,dy=tgt.y-c.y,d=Math.hypot(dx,dy),want=Math.atan2(dy,dx);
  heliStep(c,{yaw:clamp(angDiff(c.a,want)*2,-1,1),fwd:d>60?1:-0.2,lift:c.z<100?1:0},dt);
  c.gun-=dt;if(wanted.stars>=4&&wanted.seen&&c.gun<=0&&d<200){c.gun=rnd(1.2,2);fireBullet(c,c.x,c.y,Math.atan2(player.y-c.y,player.x-c.x)+rnd(-0.12,0.12),7,true,600,0.6);sfx('smg',c.x,c.y);}
}

// ============================================================ PEOPLE + ANIMALS
function newPed(x,y,type){
  const P=PEDT[type]||PEDT.normal;
  return {x,y,a:pick(DA),z:0,type,spr:pick(pedSprites(type)),hp:P.hp,spd:rnd(P.spd[0],P.spd[1]),t:rnd(1,5),flee:0,fx:0,fy:0,wob:0,walk:0,cash:ri(P.cash[0],P.cash[1]),
    dead:false,burn:0,punchT:0,punchSide:0,gun:rnd(1,2),hostile:false,wpn:null,target:false,witness:0,law:type==='cop'||type==='swat',animal:null,mugged:false,frame:0,lie:type==='beach'&&Math.random()<0.4};
}
function newAnimal(x,y,kind){const p=newPed(x,y,'normal');p.animal=kind;p.spr=ANIMALS[kind];p.hp=kind==='cow'?120:kind==='deer'?60:20;p.spd=kind==='deer'?14:kind==='chicken'?12:8;p.cash=kind==='deer'?150:0;return p;}
function moveFoot(e,dx,dy,ok){
  let blocked=false;const r=3;
  if(dx){const nx=e.x+dx,ex=nx+Math.sign(dx)*r;if(ok(tAtP(ex,e.y-r+1))&&ok(tAtP(ex,e.y+r-1)))e.x=nx;else blocked=true;}
  if(dy){const ny=e.y+dy,ey=ny+Math.sign(dy)*r;if(ok(tAtP(e.x-r+1,ey))&&ok(tAtP(e.x+r-1,ey)))e.y=ny;else blocked=true;}
  return blocked;
}
const footOk=t=>!footSolid(t);
// is (x,y) blocked for something flying at height z? buildings only block below their roof
function blocksAt(x,y,z){const t=tAtP(x,y);if(t===TTR||t===TROCK)return z<20;if(t===TBL){const rb=roofAt(x,y);return !rb||rb.z>z;}return false;}
const landOk=t=>!footSolid(t)&&!isWater(t);
function panic(x,y,r){for(const p of peds)if(!p.law&&!p.dead&&!p.hostile&&Math.hypot(p.x-x,p.y-y)<r){p.flee=rnd(3,6);p.fx=x;p.fy=y;p.wob=rnd(-0.5,0.5);p.lie=false;}}
function pedStep(p,dt){
  if(p.punchT>0)p.punchT-=dt;
  if(p.burn>0){p.burn-=dt;if(Math.random()<0.6)part(p.x+rnd(-3,3),p.y+rnd(-3,3),rnd(-8,8),rnd(-20,-5),0.4,pick(['#ffe040','#ff8020']),2);p.a+=rnd(-4,4)*dt;moveFoot(p,Math.cos(p.a)*55*dt,Math.sin(p.a)*55*dt,landOk);p.walk+=dt*12;if(p.burn<=0)killPed(p,p.burnP);return;}
  if(p.animal)return animalStep(p,dt);
  if(p.law&&wanted.stars>0)return lawStep(p,dt);
  if(p.hostile)return hostileStep(p,dt);
  if(p.witness>0){p.witness-=dt;if(p.witness<=0&&!p.dead){setStars(p.wLvl);notify('','A WITNESS ~r~CALLED THE COPS~d~.');}}
  if(p.lie&&p.flee<=0)return;
  let sp=p.spd,ok=pedOk;
  const truck=sellTruck();
  if(p.flee>0){p.flee-=dt;sp=Math.max(50,p.spd*1.8);ok=landOk;p.a=Math.atan2(p.y-p.fy,p.x-p.fx)+p.wob;}
  else if(truck&&!p.bought&&Math.abs(truck.spd)<12&&Math.hypot(truck.x-p.x,truck.y-p.y)<150){p.a=Math.atan2(truck.y-p.y,truck.x-p.x);sp=30;ok=landOk;}
  else{p.t-=dt;if(p.t<=0){p.a=pick(DA);p.t=rnd(2,7);}}
  if(moveFoot(p,Math.cos(p.a)*sp*dt,Math.sin(p.a)*sp*dt,ok)){if(p.flee>0)p.wob=rnd(-1.5,1.5);else p.a=pick(DA);}
  p.walk+=dt*sp*0.35;
}
function animalStep(p,dt){
  const d=Math.hypot(player.x-p.x,player.y-p.y);
  if(p.animal==='deer'&&d<90){p.flee=2;p.fx=player.x;p.fy=player.y;}
  let sp=p.spd;
  if(p.flee>0){p.flee-=dt;sp=p.animal==='deer'?90:p.animal==='cow'?20:50;p.a=Math.atan2(p.y-p.fy,p.x-p.fx);}
  else{p.t-=dt;if(p.t<=0){p.a=rnd(0,TAU);p.t=rnd(2,6);if(d<200){if(p.animal==='cow'&&Math.random()<0.3)sfx('moo',p.x,p.y);if(p.animal==='chicken'&&Math.random()<0.4)sfx('cluck',p.x,p.y);}}if(p.t>4)sp=0;}
  if(moveFoot(p,Math.cos(p.a)*sp*dt,Math.sin(p.a)*sp*dt,landOk))p.a=rnd(0,TAU);
  p.walk+=dt*sp*0.2;
}
function meleeOrShoot(p,dt,dPl,pa,rate,dmg){
  if(p.wpn==='fists'||!p.wpn){if(dPl<11&&p.gun<=0){p.gun=0.8;p.punchT=0.25;p.punchSide^=1;sfx('punch',p.x,p.y);hurtPlayer(dmg||7);}return;}
  if(dPl<150&&dPl>12&&p.gun<=0){p.gun=rate||rnd(0.9,1.5);fireBullet(p,p.x,p.y,pa+rnd(-0.14,0.14),dmg||7,true,500,0.5);sfx(p.wpn==='smg'?'smg':'shot',p.x,p.y);}
}
function lawStep(p,dt){
  p.gun-=dt;if(p.punchT>0)p.punchT-=dt;
  const tgt=wanted.seen?player:{x:wanted.lx,y:wanted.ly},d=Math.hypot(tgt.x-p.x,tgt.y-p.y),dPl=Math.hypot(player.x-p.x,player.y-p.y);
  p.a=Math.atan2(tgt.y-p.y,tgt.x-p.x);const sp=p.type==='swat'?52:48;
  if(d>10){if(moveFoot(p,Math.cos(p.a)*sp*dt,Math.sin(p.a)*sp*dt,landOk))moveFoot(p,Math.cos(p.a+1.3)*sp*dt,Math.sin(p.a+1.3)*sp*dt,landOk);p.walk+=dt*16;}
  if(wanted.seen&&(wanted.stars>=2||p.type==='swat')){p.wpn=p.type==='swat'?'smg':'pistol';meleeOrShoot(p,dt,dPl,p.a,p.type==='swat'?0.35:rnd(1,1.6),p.type==='swat'?5:6);}
  if(dPl<13&&!player.roof&&(!player.car||Math.abs(player.car.spd)<15)&&player.z<4)bustT+=dt*2;
}
function hostileStep(p,dt){
  p.gun-=dt;
  const d=Math.hypot(player.x-p.x,player.y-p.y);
  if(!p.target&&d>360){p.calmT=(p.calmT||0)+dt;if(p.calmT>10){p.hostile=false;return;}}
  if(d>300&&!p.target){pedStep2(p,dt);return;}
  p.a=Math.atan2(player.y-p.y,player.x-p.x);
  const keep=p.wpn==='fists'?8:70;
  if(d>keep){if(moveFoot(p,Math.cos(p.a)*44*dt,Math.sin(p.a)*44*dt,landOk))moveFoot(p,Math.cos(p.a+1.2)*44*dt,Math.sin(p.a+1.2)*44*dt,landOk);p.walk+=dt*14;}
  if(!player.inside&&(p.wpn==='fists'||losClear(p.x,p.y,player.x,player.y)))meleeOrShoot(p,dt,d,p.a,p.wpn==='smg'?0.3:null,p.wpn==='smg'?5:p.wpn==='fists'?7:7);
}
function pedStep2(p,dt){p.t-=dt;if(p.t<=0){p.a=pick(DA);p.t=rnd(2,7);}if(moveFoot(p,Math.cos(p.a)*p.spd*dt,Math.sin(p.a)*p.spd*dt,pedOk))p.a=pick(DA);p.walk+=dt*p.spd*0.35;}
function killPed(p,byP){
  if(p.dead)return;p.dead=true;
  corpses.push({x:p.x,y:p.y,a:Math.random()*TAU,img:p.spr[p.animal?2:7],t:45,inside:player.inside});
  for(let i=0;i<10;i++)part(p.x,p.y,rnd(-40,40),rnd(-40,40),rnd(0.2,0.5),'#a01010');
  sfx('splat',p.x,p.y);
  if(p.cash>0)pickups.push({x:p.x+rnd(-4,4),y:p.y+rnd(-4,4),kind:'cash',val:p.cash,tmp:25,t:0,inside:player.inside});
  if(byP){
    stats.kills++;
    if(p.law){stats.copsKilled++;crime(p.x,p.y,2,true,true);}
    else if(p.animal){if(p.animal==='deer')notify('','~g~HUNTING:~d~ DEER TROPHY. SELL IT TO A GUY WHO KNOWS A GUY.');}
    else if(!p.hostile)crime(p.x,p.y,1,0.35);
    if(p.type==='gang')for(const q of peds)if(q.type==='gang'&&!q.dead&&Math.hypot(q.x-p.x,q.y-p.y)<220){q.hostile=true;q.wpn=q.wpn||'pistol';}
  }
  panic(p.x,p.y,140);
}
function hitPed(p,dmg,byP,kx,ky){
  if(p.dead)return;
  p.hp-=dmg;for(let i=0;i<4;i++)part(p.x,p.y,rnd(-30,30),rnd(-30,30),0.3,'#c01818');
  if(kx!==undefined)moveFoot(p,kx,ky,landOk);
  if(p.hp<=0){killPed(p,byP);return;}
  if(!byP)return;
  if(p.law){crime(p.x,p.y,1,true);}
  else if(p.type==='gang'||p.type==='guard'||(p.type==='grunge'&&Math.random()<0.5)){p.hostile=true;p.wpn=p.wpn||(p.type==='grunge'?'fists':'pistol');}
  else if(!p.animal&&!p.hostile){p.flee=6;p.fx=player.x;p.fy=player.y;crime(p.x,p.y,1,0.12);}
}

// ============================================================ COMBAT
const shotZ=owner=>owner===player&&player.z>0?player.z+2:0;
function fireBullet(owner,x,y,a,dmg,hostile,speed=520,life=0.6,pierce=false){proj.push({k:'b',z:shotZ(owner),x,y,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,life,dmg,owner,ownerCar:owner&&owner.d?owner:(hostile?null:player.car),hostile,pierce,inside:player.inside});}
function fireWeapon(wi,x,y,a){
  const w=WEAPONS[wi];player.lastFire=0.5;stats.shots++;
  if(w.kind==='f'){proj.push({k:'f',z:shotZ(player),x:x+Math.cos(a)*6,y:y+Math.sin(a)*6,vx:Math.cos(a+rnd(-0.15,0.15))*rnd(140,190),vy:Math.sin(a+rnd(-0.15,0.15))*rnd(140,190),life:0.4,ownerCar:player.car});if(Math.random()<0.3)sfx('flame');}
  else if(w.kind==='g'){proj.push({k:'g',x,y,vx:Math.cos(a)*230,vy:Math.sin(a)*230,life:1.6,z:player.z+4,vz:110});sfx('throw');}
  else if(w.kind==='r'){proj.push({k:'r',z:shotZ(player),x:x+Math.cos(a)*8,y:y+Math.sin(a)*8,vx:Math.cos(a)*300,vy:Math.sin(a)*300,life:2,ownerCar:player.car});sfx('rocket');}
  else{for(let i=0;i<(w.pellets||1);i++)fireBullet(player,x+Math.cos(a)*6,y+Math.sin(a)*6,a+rnd(-w.spread,w.spread)*(player.crouch?0.5:1),w.dmg,false,w.speed*rnd(0.9,1.1),w.life,w.pierce);sfx(w.snd);part(x+Math.cos(a)*8,y+Math.sin(a)*8,0,0,0.05,'#fff8a0',2);}
  if(!player.inside){panic(x,y,170);if(lawSees(player.x,player.y,200))crime(x,y,1,false);}
}
function melee(x,y,a){
  const w=WEAPONS[player.w],reach=player.w===1?12:8;
  player.punchT=0.25;player.punchSide^=1;sfx(player.w===1?'swing':'punch');
  for(const p of peds){if(p.dead||Math.hypot(p.x-(x+Math.cos(a)*reach),p.y-(y+Math.sin(a)*reach))>9)continue;
    if(!p.mugged&&p.cash>0&&!p.animal&&!p.law){const v=Math.ceil(p.cash/2);p.cash-=v;p.mugged=true;pickups.push({x:p.x,y:p.y,kind:'cash',val:v,tmp:25,t:0,inside:player.inside});floatText(p.x,p.y-8,'MUGGED!','#ffd23a');}
    hitPed(p,w.dmg,true,Math.cos(a)*6,Math.sin(a)*6);sfx('punch');}
  for(const c of cars)if(!c.wreck&&pointInVeh(c,x+Math.cos(a)*reach,y+Math.sin(a)*reach,1)){damageVeh(c,player.w===1?8:2,true,false);sfx('tink');}
}
function explode(x,y,byP,z=0){
  sfx('boom');shake=Math.max(shake,Math.hypot(x-player.x,y-player.y)<320?8:0);
  for(let i=0;i<46;i++){const a=rnd(0,TAU),s=rnd(10,120);part(x,y,Math.cos(a)*s,Math.sin(a)*s,rnd(0.3,1.1),pick(['#ffe040','#ff8020','#ff4010','#606060','#404040']),pick([1,2,2,3]),z);}
  decal(x,y,'scorch');
  for(const c of cars)if(!c.wreck&&Math.hypot(c.x-x,c.y-y)<42&&Math.abs(c.z-z)<40){damageVeh(c,400,byP);if(c.burn>0)c.burn=Math.min(c.burn,rnd(0.6,1.6));c.vx+=(c.x-x)*3;c.vy+=(c.y-y)*3;}
  for(const p of peds)if(!p.dead&&Math.hypot(p.x-x,p.y-y)<36)killPed(p,byP);
  if(!player.car&&Math.hypot(player.x-x,player.y-y)<36&&Math.abs(player.z-z)<30)hurtPlayer(70);
  panic(x,y,200);
  if(byP)crime(x,y,1,0.5,true);
}
const pointInVeh=(c,x,y,m)=>{const dx=x-c.x,dy=y-c.y,fx=Math.cos(c.a),fy=Math.sin(c.a);return Math.abs(dx*fx+dy*fy)<c.d.L/2+m&&Math.abs(-dx*fy+dy*fx)<c.d.W/2+m;};
function projUpdate(dt){
  for(const b of proj){
    if(b.inside!==player.inside){b.life=0;continue;}
    if(b.k==='g'){const gz=player.inside?0:groundZ(b.x,b.y);b.vz-=GRAV*dt;b.z=Math.max(gz,b.z+b.vz*dt);if(b.z===gz&&b.vz<0){b.vz=-b.vz*0.4;b.vx*=0.6;b.vy*=0.6;}
      const nx=b.x+b.vx*dt,ny=b.y+b.vy*dt,blk=(x,y)=>player.inside?interiorSolid(x,y):blocksAt(x,y,b.z);
      if(blk(nx,b.y))b.vx*=-0.5;else b.x=nx;if(blk(b.x,ny))b.vy*=-0.5;else b.y=ny;
      b.life-=dt;if(b.life<=0)explode(b.x,b.y,true,b.z);continue;}
    const steps=b.k==='f'?1:4;
    for(let s=0;s<steps&&b.life>0;s++){
      b.x+=b.vx*dt/steps;b.y+=b.vy*dt/steps;
      if(player.inside){if(interiorSolid(b.x,b.y)){b.life=0;break;}}
      else if(blocksAt(b.x,b.y,b.z||0)){if(b.k==='r')explode(b.x,b.y,!b.hostile,b.z||0);b.life=0;part(b.x,b.y,rnd(-30,30),rnd(-30,30),0.15,'#ffe080');break;}
      if(b.k==='r'&&Math.random()<0.5)part(b.x,b.y,rnd(-10,10),rnd(-10,10),0.6,'#a0a0a0',2);
      for(const p of peds)if(p!==b.owner&&!p.dead&&Math.abs(p.x-b.x)<4&&Math.abs(p.y-b.y)<4){
        if(b.k==='r'){explode(b.x,b.y,!b.hostile);b.life=0;break;}
        if(b.k==='f'){if(p.burn<=0){p.burn=2.5;p.burnP=true;p.flee=3;crime(p.x,p.y,1,0.35);}b.life=0;break;}
        hitPed(p,b.dmg,!b.hostile,b.vx*0.01,b.vy*0.01);if(!b.pierce){b.life=0;break;}}
      if(b.life<=0)break;
      if(!player.inside)for(const c of cars){
        if(c===b.ownerCar||c===b.owner||c.wreck||c.sink>0||!pointInVeh(c,b.x,b.y,1))continue;
        if(c.cls==='heli'&&c.z>20&&b.k!=='r')continue;
        if(b.k==='r'){explode(b.x,b.y,!b.hostile,c.z);b.life=0;break;}
        if(b.k==='f'){damageVeh(c,3,true);b.life=0;break;}
        damageVeh(c,b.dmg*0.35,!b.hostile);sfx('tink',b.x,b.y);part(b.x,b.y,rnd(-30,30),rnd(-30,30),0.15,'#ffe080');b.life=0;break;}
      if(b.life<=0)break;
      if(b.hostile&&!player.car&&Math.abs(player.x-b.x)<4&&Math.abs(player.y-b.y)<4){hurtPlayer(b.dmg);b.life=0;}
      else if(b.hostile&&player.car===b.target){}
    }
    if(b.k==='f'&&Math.random()<0.8)part(b.x,b.y,rnd(-15,15),rnd(-15,15),0.25,pick(['#ffe040','#ff8020','#ff4010']),2);
    b.life-=dt;
    if(b.life<=0&&b.k==='r'&&!b.exploded){b.exploded=true;}
  }
  proj=proj.filter(b=>b.life>0);
}
function hurtPlayer(d){
  if(state!=='play'||cheatGod)return;
  if(player.armor>0){const a=Math.min(player.armor,d*0.7);player.armor-=a;d-=a;}
  player.hp-=d;player.hurt=0.3;shake=Math.max(shake,2);
  if(player.hp<=0)gameOver('wasted');
}
let cheatGod=false;

// ============================================================ PLAYER
let interactHint=null;
function nearestVeh(r){let best=null,bd=r;for(const c of cars){if(c.wreck||c.burn>0||c.sink>0)continue;if(c.cls==='heli'&&(c.roof||null)!==(player.roof||null)&&c.z>2)continue;if(c.cls!=='heli'&&player.roof)continue;const d=Math.hypot(c.x-player.x,c.y-player.y);if(d<bd){bd=d;best=c;}}return best;}
function enterVeh(c){
  if(c.driver){const law=c.type==='cop'||c.type==='swat';ejectDriver(c);if(law)crime(c.x,c.y,2,false);else crime(c.x,c.y,1,0.2);}
  else if(c.type==='cop')crime(c.x,c.y,1,false);
  if(c.ai==='cop'){c.ai='none';}
  c.ai='player';player.car=c;player.roof=null;player.z=0;player.crouch=false;sfx('door');carNameT=3;
  if(c.cls==='heli')tutorial('heli');
}
function exitVeh(force){
  const c=player.car;if(!c)return false;
  if((c.cls==='heli'||c.cls==='plane')&&c.z>groundZ(c.x,c.y)+8&&!force){player.car=null;c.ai='none';c.disabled=true;player.x=c.x;player.y=c.y;player.z=c.z;player.vz=0;player.fall=true;sfx('door');notify('','JUMPED OUT! '+(player.chute?'PRESS ~y~SPACE~d~ TO OPEN YOUR PARACHUTE.':'NO PARACHUTE. THIS WILL HURT.'));return true;}
  const cand=[];for(const s of [-1,1])cand.push([c.x-Math.sin(c.a)*s*(c.d.W/2+5),c.y+Math.cos(c.a)*s*(c.d.W/2+5)]);
  cand.push([c.x+Math.cos(c.a)*(c.d.L/2+5),c.y+Math.sin(c.a)*(c.d.L/2+5)],[c.x-Math.cos(c.a)*(c.d.L/2+5),c.y-Math.sin(c.a)*(c.d.L/2+5)]);
  let ok=null;
  if(c.cls==='heli'&&c.roof)ok=[c.x+Math.cos(c.a+PI/2)*12,c.y+Math.sin(c.a+PI/2)*12];
  else ok=cand.find(([x,y])=>landOk(tAtP(x,y)))||(c.cls==='boat'||force?cand.find(([x,y])=>!footSolid(tAtP(x,y))):null);
  if(!ok)return false;
  player.x=ok[0];player.y=ok[1];if(c.cls==='heli'&&c.roof){player.roof=c.roof;player.z=c.roof.z;}
  c.ai='none';player.car=null;sfx('door');return true;
}
function moveInput(){
  // GTA V layout: WASD moves; arrow keys belong to the phone and menus
  return {x:(K('KeyD')?1:0)-(K('KeyA')?1:0),y:(K('KeyS')?1:0)-(K('KeyW')?1:0)};
}
function mouseWorld(){return {x:mouse.x+camX,y:mouse.y+camY};}
function playerAimAngle(){const m=mouseWorld(),o=player.z>0?elevOffset(player.x,player.y,player.z):{x:0,y:0};return Math.atan2(m.y-(player.y+o.y),m.x-(player.x+o.x));}
function tryFire(dt){
  const w=WEAPONS[player.w];
  if(player.reloadT>0)return;
  if(w.melee){melee(player.x,player.y,player.a);player.cd=w.rate;return;}
  if(player.clip[player.w]<=0){if(player.ammo[player.w]>0)startReload();else{sfx('empty');player.cd=0.3;if(!player.hasW.some((h,i)=>h&&i>1&&player.ammo[i]+player.clip[i]>0))player.w=player.hasW[1]?1:0;}return;}
  player.clip[player.w]--;player.cd=w.rate;
  const a=player.aimA,ox=player.car?player.car.x:player.x,oy=player.car?player.car.y:player.y;
  fireWeapon(player.w,ox,oy,a);
  if(player.clip[player.w]===0&&player.ammo[player.w]>0)startReload();
}
function startReload(){const w=WEAPONS[player.w];if(w.melee||player.reloadT>0||player.ammo[player.w]<=0||player.clip[player.w]>=w.clip)return;player.reloadT=w.kind?0.6:1.1;sfx('reload');}
function finishReload(){const w=WEAPONS[player.w],n=Math.min(w.clip-player.clip[player.w],player.ammo[player.w]);player.clip[player.w]+=n;player.ammo[player.w]-=n;}
function cycleWeapon(dir){let w=player.w;for(let i=0;i<10;i++){w=(w+dir+10)%10;if(player.hasW[w])break;}if(w!==player.w){player.w=w;player.reloadT=0;sfx('click');}}
function playerUpdate(dt){
  player.cd-=dt;player.lastFire-=dt;if(player.hurt>0)player.hurt-=dt;if(player.punchT>0)player.punchT-=dt;
  if(player.reloadT>0){player.reloadT-=dt;if(player.reloadT<=0)finishReload();}
  if(!wheel.open){if(mouse.wheel)cycleWeapon(mouse.wheel>0?1:-1);
    for(let i=0;i<10;i++)if(KP('Digit'+((i+1)%10))&&player.hasW[i]){player.w=i;player.reloadT=0;sfx('click');}}
  if(KP('KeyR'))startReload();
  interactHint=null;
  const c=player.car;
  if(c){
    const m=moveInput();
    if(c.cls==='heli'){heliStep(c,{yaw:m.x,fwd:-m.y,lift:K('Space')?1:K('ShiftLeft','ShiftRight')?-1:0},dt);}
    else if(c.cls==='plane'){planeStep(c,{thr:-m.y,turn:m.x,pitch:K('Space')?1:K('ShiftLeft','ShiftRight')?-1:0},dt);}
    else physStep(c,-m.y,m.x,K('Space'),dt);
    if(c.d.tank){c.tur=playerAimAngle();if((mouse.down[0]||K('KeyJ'))&&player.cd<=0){player.cd=1.3;const tx=c.x+Math.cos(c.tur)*16,ty=c.y+Math.sin(c.tur)*16;proj.push({k:'r',z:0,x:tx,y:ty,vx:Math.cos(c.tur)*340,vy:Math.sin(c.tur)*340,life:2,ownerCar:c});sfx('rocket');shake=3;crime(c.x,c.y,1,0.5);}}
    player.x=c.x;player.y=c.y;
    if(KP('KeyE')&&c.cls!=='heli'){sfx('horn');panic(c.x,c.y,70);}
    if(KP('KeyH')){c.lights=!c.lights;sfx('click');}
    if(KP('Comma','Period')){radioState.st=(radioState.st+(KP('Period')?1:STATIONS.length-1))%STATIONS.length;tuneIn(radioState.st);radioT=3;sfx('tune');}
    if(!c.d.tank&&(mouse.down[0]||K('KeyJ'))&&player.cd<=0&&player.w>1&&c.cls!=='heli'&&c.cls!=='plane'){const wp=WEAPONS[player.w];if(wp.auto||mouse.pressed[0]||KP('KeyJ')){player.aimA=playerAimAngle();tryFire(dt);}}
    if(KP('KeyF'))exitVeh(false);
    return;
  }
  // ----- on foot
  if(player.climb){
    const C=player.climb,s=C.s;C.t+=dt/0.9;const k=Math.min(1,C.t),a=C.up?k:1-k;
    player.x=lerp(s.x,s.rx,a);player.y=lerp(s.y,s.ry,a);player.z=s.b.z*a;player.walk+=dt*8;player.a=Math.atan2(s.ry-s.y,s.rx-s.x)+(C.up?0:PI);
    if(Math.random()<dt*8)sfx('step');
    if(C.t>=1){player.climb=null;if(C.up){player.roof=s.b;player.z=s.b.z;player.x=s.rx;player.y=s.ry;tutorial('roof');}else{player.roof=null;player.z=0;player.x=s.x;player.y=s.y;}}
    return;
  }
  const swim=isWater(tAtP(player.x,player.y))&&!player.roof&&player.z<=0;
  player.swim=swim;
  if(KP('ControlLeft','ControlRight')&&!swim)player.crouch=!player.crouch;
  const m=moveInput(),moving=m.x||m.y;
  const sprint=K('ShiftLeft','ShiftRight')&&!player.crouch;
  let sp=swim?28:player.crouch?30:sprint?88:56;if(player.chuteOpen)sp=50;
  if(KP('Space')){
    if(player.fall&&player.chute&&!player.chuteOpen){player.chuteOpen=true;player.vz=-26;sfx('swing');}
    else if(!player.fall&&player.jumpT<=0&&!swim){player.jumpT=0.45;sfx('jump');}
  }
  if(player.jumpT>0){player.jumpT-=dt;player.z=(player.roof?player.roof.z:0)+Math.sin(clamp(1-player.jumpT/0.45,0,1)*PI)*7;if(player.jumpT<=0)player.z=player.roof?player.roof.z:0;}
  player.aiming=mouse.down[2]||mouse.down[0]&&!WEAPONS[player.w].melee;
  if(moving){
    const l=Math.hypot(m.x,m.y);
    if(!player.aiming)player.a=Math.atan2(m.y,m.x);
    if(player.fall){player.x+=m.x/l*sp*dt;player.y+=m.y/l*sp*dt;}
    else if(player.roof){
      const b=player.roof,nx=player.x+m.x/l*sp*dt,ny=player.y+m.y/l*sp*dt;
      player.x=nx;player.y=ny;
      if(nx<b.x||nx>b.x+b.w||ny<b.y||ny>b.y+b.h){player.roof=null;player.fall=true;player.vz=0;if(player.chute)notify('','FALLING! PRESS ~y~SPACE~d~ FOR THE PARACHUTE.');}
    }else moveFoot(player,m.x/l*sp*dt,m.y/l*sp*dt,footOk);
    const ow=player.walk|0;player.walk+=dt*sp*0.12;if((player.walk|0)!==ow&&!swim&&!player.fall)sfx('step');
  }
  if(player.aiming||mouse.down[0])player.a=playerAimAngle();
  player.aimA=player.a;
  // falling / parachute
  if(player.fall){
    if(player.chuteOpen)player.vz=-26;else player.vz-=GRAV*dt;
    player.z+=player.vz*dt;
    const gz=groundZ(player.x,player.y);
    if(player.z<=gz){
      const impact=-player.vz;player.z=gz;player.fall=false;player.vz=0;player.roof=gz>0?roofAt(player.x,player.y):null;
      if(player.chuteOpen){player.chuteOpen=false;player.chute=false;sfx('land');}
      else if(impact>140){sfx('land');hurtPlayer(impact>380?999:(impact-140)*0.6);}
      if(isWater(tAtP(player.x,player.y))&&!player.roof){sfx('splash');}
    }
    return;
  }
  // fire / melee
  if(!swim&&(mouse.down[0]||K('KeyJ'))&&player.cd<=0){const wp=WEAPONS[player.w];if(wp.melee||wp.auto||mouse.pressed[0]||KP('KeyJ'))tryFire(dt);}
  // vehicles
  const v=nearestVeh(player.car?0:(player.swim?30:24));
  if(v){interactHint='~y~F~d~ '+(v.driver?'STEAL':'ENTER')+' '+v.d.name;if(KP('KeyF')){enterVeh(v);return;}}
  // stairs / doors / context
  if(player.inside){}
  else if(player.roof){
    for(const s of stairs)if(s.b===player.roof&&Math.hypot(player.x-s.rx,player.y-s.ry)<16){interactHint='~y~E~d~ CLIMB DOWN THE LADDER';if(KP('KeyE')){player.roof=null;player.climb={s,t:0,up:false};player.x=s.rx;player.y=s.ry;}}
  }else{
    for(const s of stairs)if(Math.hypot(player.x-s.x,player.y-s.y)<15){interactHint='~y~E~d~ CLIMB THE LADDER';if(KP('KeyE')){player.climb={s,t:0,up:true};player.crouch=false;}}
    for(const d of doors)if(Math.hypot(player.x-d.x,player.y-d.y)<13){interactHint='~y~E~d~ ENTER '+(d.b.label||'');if(KP('KeyE'))enterInterior(d);}
  }
  // cars bump the player
  if(!player.roof)for(const c of cars){
    if(c.cls==='heli'||c.z>4)continue;
    const dx2=player.x-c.x,dy2=player.y-c.y;if(Math.abs(dx2)>20||Math.abs(dy2)>20)continue;
    const fx=Math.cos(c.a),fy=Math.sin(c.a),u=dx2*fx+dy2*fy,vv=-dx2*fy+dy2*fx,pu=c.d.L/2+3-Math.abs(u),pv=c.d.W/2+3-Math.abs(vv);
    if(pu<=0||pv<=0)continue;
    const spd=Math.hypot(c.vx,c.vy);
    if(spd>40&&!c.wreck&&player.hurt<=0){hurtPlayer(Math.min(40,spd*0.25));player.hurt=0.8;for(let i=0;i<6;i++)part(player.x,player.y,rnd(-40,40),rnd(-40,40),0.4,'#a01010');sfx('splat');}
    if(pu<pv)moveFoot(player,fx*Math.sign(u)*pu,fy*Math.sign(u)*pu,footOk);else moveFoot(player,-fy*Math.sign(vv)*pv,fx*Math.sign(vv)*pv,footOk);
  }
}

// ============================================================ PICKUPS
const PICKS={
  bat:()=>giveWeapon(1,0),pistol:()=>giveWeapon(2,36),smg:()=>giveWeapon(3,120),shotgun:()=>giveWeapon(4,24),rifle:()=>giveWeapon(5,120),sniper:()=>giveWeapon(6,15),flame:()=>giveWeapon(7,400),grenade:()=>giveWeapon(8,6),rocket:()=>giveWeapon(9,5),
  health:()=>{if(player.hp>=100)return false;player.hp=100;},armor:()=>{if(player.armor>=100)return false;player.armor=100;},
  chute:()=>{if(player.chute)return false;player.chute=true;tutorial('chute');},
  cash:p=>{player.money+=p.val;floatText(p.x,p.y-6,'+'+fmtMoney(p.val));},bag:p=>{player.money+=p.val;floatText(p.x,p.y-6,'+'+fmtMoney(p.val));},
  secret:p=>{found.add(p.id);stats.found=found.size;player.money+=500;bigMsg('LOST FLOPPY '+found.size+' OF '+secrets.length,'+$500','#ffd23a',3);if(found.size===secrets.length){player.money+=10000;notify('','ALL LOST FLOPPIES FOUND! ~g~+$10,000~d~');}},
  mayhem:p=>startMayhem(p),
  floppy:p=>{missionItems++;floatText(p.x,p.y-6,'GOT IT! '+missionItems,'#6ab0ff');},
  mcash:p=>{player.money+=p.val;missionItems++;floatText(p.x,p.y-6,'+'+fmtMoney(p.val));},
};
const WEAPON_PICKS={bat:1,pistol:2,smg:3,shotgun:4,rifle:5,sniper:6,flame:7,grenade:8,rocket:9};
const PICK_ICON={bat:'bat',pistol:'pistol',smg:'smg',shotgun:'shotgun',rifle:'rifle',sniper:'sniper',flame:'flame',grenade:'grenade',rocket:'rocket',health:'health',armor:'armor',chute:'chute',cash:'cash',bag:'bag',secret:'secret',mayhem:'mayhem',floppy:'floppy',mcash:'bag'};
let found=new Set(),missionItems=0;
function initPickups(){
  pickups=[];
  const P=(x,y,kind,extra)=>pickups.push(Object.assign({x,y,kind,t:0},extra||{}));
  for(const w of weaponSpots)P(w.x,w.y,w.kind,w.roof?{roof:w.roof}:null);
  for(const l of roofLoot)P(l.x,l.y,l.kind,{roof:l.b,val:500});
  for(const sc of secrets)if(!found.has(sc.id))P(sc.x,sc.y,'secret',{id:sc.id});
  for(const sk of skulls)P(sk.x,sk.y,'mayhem',{w:sk.w});
}
function pickupsUpdate(dt){
  for(const p of pickups){
    if(p.t>0){p.t-=dt;continue;}
    if(p.tmp!==undefined){p.tmp-=dt;if(p.tmp<=0){p.gone=true;continue;}}
    if((p.inside||null)!==(player.inside||null))continue;
    if((p.roof||null)!==(player.roof||null)&&!player.car)continue;
    if(p.roof&&player.car)continue;
    if(Math.abs(p.x-player.x)<10&&Math.abs(p.y-player.y)<10){
      if(player.car&&!(p.kind==='cash'||p.kind==='bag'||p.kind==='mcash'||p.kind==='secret'||p.kind==='floppy'))continue;
      const fn=WEAPON_PICKS[p.kind]!==undefined?PICKS[p.kind]:PICKS[p.kind];
      if(fn(p)===false)continue;
      if(WEAPON_PICKS[p.kind]!==undefined){floatText(p.x,p.y-6,WEAPONS[WEAPON_PICKS[p.kind]].name,'#c0e0ff');tutorial('wheel');}
      sfx(p.kind==='cash'||p.kind==='bag'?'coin':'pickup');
      if(p.tmp!==undefined||p.kind==='secret'||p.kind==='floppy'||p.kind==='mcash')p.gone=true;else p.t=p.kind==='mayhem'?180:30;
    }
  }
  pickups=pickups.filter(p=>!p.gone);
}

// ============================================================ WORLD UPDATE
function vehPairs(){
  for(let i=0;i<cars.length;i++)for(let j=i+1;j<cars.length;j++){
    const a=cars[i],b=cars[j];if(Math.abs(b.x-a.x)>34||Math.abs(b.y-a.y)>34)continue;
    if(a.cls==='heli'||b.cls==='heli'||a.sink>0||b.sink>0||Math.abs(a.z-b.z)>6)continue;
    const ma=a.ai!=='traffic',mb=b.ai!=='traffic';if(!ma&&!mb)continue;
    let best=null;
    for(const sa of [-1,1])for(const sb of [-1,1]){
      const ax=a.x+Math.cos(a.a)*a.d.L/4*sa,ay=a.y+Math.sin(a.a)*a.d.L/4*sa,bx=b.x+Math.cos(b.a)*b.d.L/4*sb,by=b.y+Math.sin(b.a)*b.d.L/4*sb;
      const dx=bx-ax,dy=by-ay,d=Math.hypot(dx,dy)||1,pen=a.d.W/2+b.d.W/2+1-d;
      if(pen>0&&(!best||pen>best.pen))best={pen,nx:dx/d,ny:dy/d};
    }
    if(!best)continue;
    const mA=a.d.m,mB=b.d.m,wa=ma?(mb?mB/(mA+mB):1):0,wb=mb?(ma?mA/(mA+mB):1):0,{nx,ny,pen}=best;
    if(wa&&!carHitsWall(a,a.x-nx*pen*wa,a.y-ny*pen*wa,a.a)){a.x-=nx*pen*wa;a.y-=ny*pen*wa;}
    if(wb&&!carHitsWall(b,b.x+nx*pen*wb,b.y+ny*pen*wb,b.a)){b.x+=nx*pen*wb;b.y+=ny*pen*wb;}
    const rv=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny;
    if(rv<0){
      if(wa){a.vx+=nx*rv*1.3*wa;a.vy+=ny*rv*1.3*wa;}if(wb){b.vx-=nx*rv*1.3*wb;b.vy-=ny*rv*1.3*wb;}
      if(-rv>60){
        const byP=a===player.car||b===player.car,dmg=(-rv-50)*0.15;
        damageVeh(a,dmg*mB/mA,byP&&a!==player.car,byP);damageVeh(b,dmg*mA/mB,byP&&b!==player.car,false);
        for(const c of [a,b])if(c.ai==='traffic'&&-rv>70){c.ai='none';c.exitT=rnd(1,2.5);}
      }
      if(a.d.tank&&!b.d.tank&&-rv>8)damageVeh(b,250,a===player.car,true);if(b.d.tank&&!a.d.tank&&-rv>8)damageVeh(a,250,b===player.car,true);
    }
  }
}
function vehVsPeds(){
  for(const c of cars){
    if(c.wreck||c.cls==='heli'||c.z>4)continue;const sp=Math.hypot(c.vx,c.vy);
    for(const p of peds){
      if(p.dead||Math.abs(p.x-c.x)>18||Math.abs(p.y-c.y)>18||!pointInVeh(c,p.x,p.y,2))continue;
      if(sp>25)killPed(p,c===player.car);
      else{const a=Math.atan2(p.y-c.y,p.x-c.x);moveFoot(p,Math.cos(a)*2,Math.sin(a)*2,landOk);}
    }
  }
}
function populate(dt){
  popT-=dt;if(popT>0)return;popT=0.15;
  const z=zoneAtP(player.x,player.y);
  const tCount=cars.filter(c=>c.ai==='traffic').length,tWant=RURAL_Z.has(z)?10:z==='suburb'||z==='industrial'?16:24;
  if(tCount<tWant)spawnTraffic(null,220,560);
  const pWant=z==='downtown'||z==='midtown'?40:z==='beach'?22:z==='suburb'?24:z==='fort'||z==='water'?0:14;
  if(peds.length<pWant){
    for(let tries=0;tries<6;tries++){
      const a=rnd(0,TAU),d=rnd(180,380),x=player.x+Math.cos(a)*d,y=player.y+Math.sin(a)*d,t=tAtP(x,y);
      if(!pedOk(t)||onScreen(x,y,10))continue;
      const pz=zoneAtP(x,y);let p;
      if(pz==='fort'||pz==='airfield'||pz==='water')continue;
      if(pz==='farm')p=Math.random()<0.65?newAnimal(x,y,wpick([['cow',5],['chicken',4],['dog',1]])):newPed(x,y,'farmer');
      else if(pz==='country'||pz==='lake')p=Math.random()<0.45?newAnimal(x,y,wpick([['cow',2],['deer',2],['dog',1],['chicken',1]])):newPed(x,y,wpick([['farmer',2],['jogger',1],['normal',1]]));
      else if(pz==='forest')p=Math.random()<0.6?newAnimal(x,y,'deer'):newPed(x,y,'jogger');
      else if(pz==='mountain')p=Math.random()<0.6?newAnimal(x,y,'deer'):newPed(x,y,'jogger');
      else if(pz==='beach')p=Math.random()<0.25?newAnimal(x,y,'gull'):newPed(x,y,wpick([['beach',5],['tourist',2],['jogger',1]]));
      else{
        const type=pz==='downtown'?wpick([['normal',4],['suit',4],['tourist',2],['jogger',1]]):pz==='suburb'?wpick([['normal',4],['grunge',3],['elder',2],['jogger',1]]):pz==='industrial'?wpick([['normal',3],['gang',3],['grunge',1]]):pz==='country'?wpick([['farmer',4],['normal',1]]):wpick([['normal',5],['tourist',1],['elder',1],['grunge',1],['jogger',1]]);
        p=newPed(x,y,type);if(type==='gang')p.wpn='pistol';
        if(Math.random()<0.03&&type==='normal'){p.law=true;p.patrol=true;p.type='cop';p.spr=pick(pedSprites('cop'));p.hp=100;}
      }
      peds.push(p);break;
    }
  }
  cars=cars.filter(c=>{
    if(c===player.car||c.keep||c===mCar)return true;if(c.sink>0)return c.sink>0;
    const d=Math.hypot(c.x-player.x,c.y-player.y),os=onScreen(c.x,c.y,40);
    if(c.ai==='traffic')return d<720||os;
    if(c.ai==='cop'||c.ai==='copheli')return !(wanted.stars===0&&!os)&&d<1000;
    return d<1100||os;
  });
  peds=peds.filter(p=>p.target||(!p.dead&&(Math.hypot(p.x-player.x,p.y-player.y)<540||onScreen(p.x,p.y,20))&&!(p.law&&wanted.stars===0&&!onScreen(p.x,p.y,20)&&!p.patrol)));
}
const isNight=()=>{const h=gameMin/60%24;return h<6.5||h>19.5;};
function worldUpdate(dt){
  worldT+=dt;gameMin=(gameMin+dt*2)%(24*60);stats.time+=dt;
  weather.t-=dt;if(weather.t<=0){weather.t=rnd(90,240);weather.target=Math.random()<0.3?1:0;}
  weather.rain+=clamp(weather.target-weather.rain,-dt*0.1,dt*0.1);
  playerUpdate(dt);
  for(const c of cars){
    if(c===player.car)continue;
    if(c.cls==='heli'){if(c.ai==='copheli'&&!c.wreck)copHeliStep(c,dt);else heliStep(c,c.wreck?null:{yaw:0,fwd:0,lift:-1},dt);continue;}
    if(c.cls==='plane'){planeStep(c,null,dt);continue;}
    if(c.wreck){physStep(c,0,0,true,dt);continue;}
    if(c.ai==='traffic'&&!c.disabled)trafficStep(c,dt);
    else if(c.ai==='cop'&&!c.disabled)copDrive(c,dt);
    else if(c.ai==='mission'&&c.flee&&!c.disabled)missionDrive(c,dt);
    else{physStep(c,0,0,false,dt);if(c.exitT>0){c.exitT-=dt;if(c.exitT<=0)ejectDriver(c);}}
  }
  for(const c of cars){
    if(c.burn>0){
      c.burn-=dt;if(Math.random()<0.8)part(c.x+rnd(-5,5),c.y+rnd(-4,4),rnd(-10,10),rnd(-25,-5),rnd(0.2,0.5),pick(['#ffe040','#ff8020','#ff4010']),2,c.z);
      if(c.burn<=0){c.burn=0;c.wreck=true;c.ai='none';stats.wrecks+=c.byP?1:0;explode(c.x,c.y,!!c.byP,c.z);if(c===player.car){player.car=null;hurtPlayer(999);}}
    }else if(!c.wreck&&c.hp<c.maxhp*0.35&&Math.random()<(c.hp<=0?0.6:0.15))part(c.x+Math.cos(c.a)*c.d.L/3,c.y+Math.sin(c.a)*c.d.L/3,rnd(-8,8),rnd(-20,-5),c.hp<=0?1.2:0.8,c.hp<=0?'#505050':'#909090',2,c.z);
    else if(c.wreck&&Math.random()<0.04)part(c.x,c.y,rnd(-5,5),rnd(-15,-5),1.2,'#404040',2,c.z);
  }
  cars=cars.filter(c=>!(c.sink<=0&&c.sinkDone));for(const c of cars)if(c.sink>0&&c.sink-dt<=0)c.sinkDone=true;
  vehPairs();vehVsPeds();
  for(const p of peds)if(!p.dead)pedStep(p,dt);
  projUpdate(dt);
  for(const p of parts){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=0.94;p.vy*=0.94;p.life-=dt;}
  parts=parts.filter(p=>p.life>0);
  for(const f of floats){f.t-=dt;f.y-=dt*14;}floats=floats.filter(f=>f.t>0);
  for(const c of corpses)c.t-=dt;corpses=corpses.filter(c=>c.t>0);
  for(const d of decals)if(d)d.t-=dt;
  pickupsUpdate(dt);wantedUpdate(dt);populate(dt);
  // Fort Pixel is a restricted area
  if(zoneAtP(player.x,player.y)==='fort'&&!heatLocked()){if(wanted.stars<4){setStars(4);notify('FORT PIXEL','~r~RESTRICTED AREA.~d~ LETHAL FORCE AUTHORIZED.');}}
}
