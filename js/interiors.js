'use strict';
// ============================================================ INTERIORS
// Rooms live in their own local coordinate space; the outside world is paused while you're inside.
const INTERIORS={
  mart:{name:'ROUND-THE-CLOCK MART',floor:['#d8d4c8','#c4c0b4'],wall:'#3a6a4a',map:[
    '################',
    '#SS..SS..SS..FF#',
    '#..............#',
    '#SS..SS..SS....#',
    '#..............#',
    '#............FF#',
    '#CCCCC.........#',
    '#.K..C.........#',
    '#....C.........#',
    '#######DD#######']},
  guns:{name:'BOOM DEPOT',floor:['#6a6a5a','#5e5e50'],wall:'#4a4a2a',map:[
    '################',
    '#WWWWWWWWWWWWWW#',
    '#..............#',
    '#..TT......TT..#',
    '#..............#',
    '#CCCCCCCCCC....#',
    '#....K.....C...#',
    '#..........C...#',
    '#..............#',
    '#######DD#######']},
  clothes:{name:'THRIFT SHOP',floor:['#a07850','#946c46'],wall:'#7a4a2a',map:[
    '################',
    '#RR..RR..RR..MM#',
    '#..............#',
    '#RR..RR..RR....#',
    '#..............#',
    '#..........CCC.#',
    '#..........CK..#',
    '#P.............#',
    '#..............#',
    '#######DD#######']},
  motel:{name:'NO-TELL MOTEL, ROOM 7',floor:['#7a5a6a','#6e4e5e'],wall:'#5a3a5a',map:[
    '############',
    '#BB...NN...#',
    '#BB........#',
    '#..........#',
    '#.....LL...#',
    '#M.........#',
    '#........F.#',
    '#..........#',
    '#####DD#####']},
  bank:{name:'FIRST PIXEL BANK',floor:['#b84a4a','#a84040'],wall:'#6a6a5a',map:[
    '####################',
    '#$$$..........$$$..#',
    '#$$$....$$....$$$..#',
    '#..................#',
    '#########VV#########',
    '#..K.K.K.K.K.......#',
    '#.CCCCCCCCCCC..G...#',
    '#..................#',
    '#..T..T....T..T....#',
    '#..................#',
    '#P......G.........P#',
    '#..................#',
    '#########DD#########']},
  hq:{name:'DOTCOM HQ - LOBBY',floor:['#e0e0e8','#d0d0d8'],wall:'#2a3a4a',map:[
    '##################',
    '#P..............P#',
    '#..EE......EE....#',
    '#................#',
    '#..CCCCCC........#',
    '#...K............#',
    '#........LL...LL.#',
    '#................#',
    '#G..............G#',
    '#................#',
    '########DD########']},
};
const SOLID_CH=new Set(['#','C','S','R','B','T','P','M','W','F','N','L','E','V']);
let inter=null,worldStash=null;
const storeState={};
function interiorTile(x,y){
  if(!inter)return TBL;const tx=Math.floor(x/T),ty=Math.floor(y/T),row=inter.map[ty];
  if(!row||tx<0||tx>=row.length)return TBL;const ch=row[tx];
  if(ch==='V'&&inter.vaultOpen)return TSW;
  return SOLID_CH.has(ch)?TBL:TSW;
}
const interiorSolid=(x,y)=>interiorTile(x,y)===TBL;
function renderInterior(def,vaultOpen){
  const map=def.map,w=map[0].length,h=map.length,[c,g]=mkCanvas(w*T,h*T),r=rng(w*h),F=(cl,x,y,ww=1,hh=1)=>{g.fillStyle=cl;g.fillRect(x,y,ww,hh);};
  for(let ty=0;ty<h;ty++)for(let tx=0;tx<w;tx++){
    const ch=map[ty][tx],x=tx*T,y=ty*T;
    F(def.floor[(tx+ty)%2],x,y,T,T);F(shade(def.floor[0],-0.08),x,y,T,1);
    switch(ch){
      case '#':F(shade(def.wall,-0.35),x,y,T,T);F(def.wall,x,y,T,T-4);F(shade(def.wall,0.25),x,y,T,2);break;
      case 'D':F('#3a2a1a',x,y,T,T);F('#c8a050',x+2,y+2,T-4,T-4);F('#ffffff',x+2,y+T-3,T-4,1);break;
      case 'C':F('#5a3a1a',x,y+2,T,T-2);F('#9a6a3a',x,y,T,T-4);F('#b88a5a',x,y,T,2);break;
      case 'S':F('#5a5a62',x,y,T,T);F('#8a8a92',x+1,y+1,T-2,T-2);for(let i=0;i<6;i++)F(pick(['#e04040','#40a0e0','#f0d040','#40c060','#f08030']),x+2+(i%3)*4,y+3+Math.floor(i/3)*6,3,4);break;
      case 'F':F('#e8e8f0',x,y,T,T);F('#a8d8f0',x+2,y+2,T-4,T-6);for(let i=0;i<4;i++)F(pick(['#e04040','#40c060','#3a6ad8']),x+3+i*3,y+4,2,6);break;
      case 'R':F('#5a5a5a',x,y+7,T,2);for(let i=0;i<5;i++)F(pick(['#e04040','#40a0e0','#f0d040','#40c060','#c060c0','#202020','#f0f0f0']),x+1+i*3,y+2,2,12);break;
      case 'M':F('#8a8a9a',x,y,T,T);F('#c0e8ff',x+2,y+2,T-4,T-4);F('#ffffff',x+3,y+3,3,6);break;
      case 'B':F('#e8e8e8',x,y,T,T);F('#a03050',x,y+6,T,T-6);F('#c04060',x+1,y+7,T-2,2);break;
      case 'N':F('#202020',x,y,T,T-2);F('#4ab0e0',x+2,y+2,T-4,T-8);F('#ffffff',x+3,y+3,4,1);break;
      case 'L':F('#6a3a8a',x,y,T,T);F('#8a5aaa',x+1,y+1,T-2,5);break;
      case 'T':F('#00000040',x+2,y+3,T-2,T-2);F('#8a6a4a',x+1,y+1,T-3,T-3);F('#aa8a6a',x+1,y+1,T-3,2);break;
      case 'P':F('#6a4a2a',x+4,y+8,8,7);disc(g,x+8,y+6,6,'#2e7a28');disc(g,x+7,y+5,3,'#4a9a3a');break;
      case 'W':F('#4a3a2a',x,y,T,T);F('#6a5a4a',x,y+T-3,T,3);F('#2a2a2a',x+2,y+4,12,2);F('#2a2a2a',x+3,y+9,9,2);F('#5a3a1a',x+2,y+6,3,2);break;
      case 'E':F('#7a7a82',x,y,T,T);F('#b0b0b8',x+1,y+1,T-2,T-2);F('#5a5a62',x+7,y+1,2,T-2);F('#ff4040',x+13,y+3,2,2);break;
      case 'V':if(vaultOpen){F('#3a3a3a',x,y,T,T);}else{F('#5a5a62',x,y,T,T);F('#9a9aa2',x+1,y+1,T-2,T-2);disc(g,x+(tx%2?0:T),y+8,5,'#5a5a62');}break;
    }
  }
  return c;
}
function enterInterior(door){
  const def=INTERIORS[door.interior];if(!def)return;
  sfx('door');
  worldStash={peds,cars,proj,corpses,parts,floats,px:player.x,py:player.y,door};
  peds=[];cars=[];proj=[];corpses=[];parts=[];floats=[];
  const map=def.map;
  inter={id:door.id,kind:door.interior,def,map,w:map[0].length,h:map.length,door,img:null,vaultOpen:false,rob:null};
  insideT=interiorTile;player.inside=door.id;player.roof=null;player.z=0;
  for(let ty=0;ty<inter.h;ty++)for(let tx=0;tx<inter.w;tx++){
    const ch=map[ty][tx],x=tx*T+8,y=ty*T+8;
    if(ch==='K'){const p=newPed(x,y,door.interior==='bank'||door.interior==='hq'?'suit':'clerk');p.static=true;p.clerk=true;p.a=PI/2;peds.push(p);}
    if(ch==='G'){const p=newPed(x,y,'guard');p.static=true;p.a=PI/2;p.wpn='pistol';peds.push(p);}
    if(ch==='D'&&!inter.exit)inter.exit={x:tx*T+T,y:ty*T};
  }
  player.x=inter.exit.x;player.y=inter.exit.y-14;player.a=-PI/2;
  inter.img=renderInterior(def,false);
  if(missionHook.enterInterior)missionHook.enterInterior(inter);
  tutorial('interior');
}
function exitInterior(toRoof){
  if(!inter)return;
  sfx('door');insideT=null;
  const st=worldStash;peds=st.peds;cars=st.cars;proj=st.proj;corpses=st.corpses;parts=st.parts;floats=st.floats;
  const d=st.door;player.inside=null;
  if(toRoof){player.roof=toRoof;player.z=toRoof.z;player.x=toRoof.cx;player.y=toRoof.cy+toRoof.h/3;}
  else{player.x=d.x;player.y=d.y+10;player.a=PI/2;}
  const robbed=inter.rob&&inter.rob.done;
  inter=null;worldStash=null;
  if(robbed){setStars(2);notify('','THE CLERK HIT THE ~r~SILENT ALARM~d~.');}
  if(missionHook.exitInterior)missionHook.exitInterior(d);
}
function interiorUpdate(dt){
  worldT+=dt;gameMin=(gameMin+dt*2)%(24*60);stats.time+=dt;
  playerUpdate(dt);
  for(const p of peds){
    if(p.dead)continue;
    if(p.static&&!p.hostile){p.walk=0;if(p.punchT>0)p.punchT-=dt;continue;}
    pedStep(p,dt);
  }
  projUpdate(dt);
  for(const p of parts){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=0.94;p.vy*=0.94;p.life-=dt;}parts=parts.filter(p=>p.life>0);
  for(const f of floats){f.t-=dt;f.y-=dt*14;}floats=floats.filter(f=>f.t>0);
  pickupsUpdate(dt);
  interactHint=null;
  // leave through the door
  if(Math.hypot(player.x-inter.exit.x,player.y-inter.exit.y)<10){exitInterior();return;}
  const near=(ch,r)=>{for(let ty=0;ty<inter.h;ty++)for(let tx=0;tx<inter.w;tx++)if(inter.map[ty][tx]===ch&&Math.hypot(player.x-(tx*T+8),player.y-(ty*T+8))<r)return true;return false;};
  const clerk=peds.find(p=>p.clerk&&!p.dead);
  const armed=player.w>=2&&WEAPONS[player.w].kind===undefined;
  if(inter.kind==='mart'&&clerk){
    const S=storeState[inter.id]=storeState[inter.id]||{robbedT:0};
    const d=Math.hypot(player.x-clerk.x,player.y-clerk.y);
    if(inter.rob&&!inter.rob.done){
      const R=inter.rob;
      if(d>70||!armed){inter.rob=null;notify('','ROBBERY ~r~ABORTED~d~.');}
      else{R.t+=dt;clerk.a=PI/2;if(R.t>=R.next){R.next+=0.6;const v=Math.round(R.total/6);pickups.push({x:clerk.x+rnd(-10,10),y:clerk.y+20,kind:'cash',val:v,tmp:60,t:0,inside:player.inside});R.given+=v;}
        if(R.t>=3.6){R.done=true;S.robbedT=300;stats.robs++;bigMsg('STORE ROBBED','+'+fmtMoney(R.given)+' - GRAB IT AND RUN','#ffd23a',3);}}
    }else if(d<44){
      if(armed&&S.robbedT<=0){interactHint='~y~E~d~ ROB THE STORE';if(KP('KeyE')){inter.rob={t:0,next:0.4,total:ri(400,1500),given:0,done:false};clerk.flee=0;sfx('alarm');floatText(clerk.x,clerk.y-10,'DONT SHOOT!','#ff6060');}}
      else if(armed){interactHint='ALREADY ROBBED. COME BACK LATER.';}
      else{interactHint='~y~E~d~ BUY SNACK ($5)';if(KP('KeyE')){if(player.money>=5){player.money-=5;player.snack++;sfx('buy');floatText(player.x,player.y-10,'SNACKS: '+player.snack,'#ffffff');}else sfx('deny');}}
    }
  }
  if(!inter)return;
  if(inter.kind==='guns'&&clerk&&Math.hypot(player.x-clerk.x,player.y-clerk.y)<44){interactHint='~y~E~d~ SHOP';if(KP('KeyE'))openGunShop();}
  if(inter.kind==='clothes'&&(clerk&&Math.hypot(player.x-clerk.x,player.y-clerk.y)<40||near('M',24))){interactHint='~y~E~d~ CHANGE OUTFIT ($50)';if(KP('KeyE'))openCreator('wardrobe');}
  if(inter.kind==='motel'){
    if(near('B',26)){interactHint='~y~E~d~ SLEEP + SAVE GAME';if(KP('KeyE')){player.hp=100;gameMin=(gameMin+6*60)%(24*60);openSlots('save');}}
    if(near('M',24)){interactHint='~y~E~d~ WARDROBE';if(KP('KeyE'))openCreator('closet');}
  }
  if(!inter)return;
  if(inter.kind==='hq'&&near('E',26)){interactHint='~y~E~d~ ELEVATOR TO THE ROOF';if(KP('KeyE')){exitInterior(buildings.find(b=>b.id==='HQ'));}}
  if(!inter)return;
  if(inter.kind==='bank'&&!inter.vaultOpen&&near('V',30)&&missionHook.bankHeist){interactHint='~y~E~d~ CRACK THE VAULT';if(KP('KeyE'))missionHook.openVault();}
}
function openGunShop(){
  const it=(label,price,fn,owned)=>({label,price,fn,owned});
  openMenu('BOOM DEPOT',[
    it('PISTOL + 36 ROUNDS',250,()=>giveWeapon(2,36)),
    it('SMG + 120 ROUNDS',900,()=>giveWeapon(3,120)),
    it('SHOTGUN + 24 SHELLS',600,()=>giveWeapon(4,24)),
    it('ASSAULT RIFLE + 120',1800,()=>giveWeapon(5,120)),
    it('SNIPER RIFLE + 15',2500,()=>giveWeapon(6,15)),
    it('FLAMETHROWER + FUEL',1500,()=>giveWeapon(7,400)),
    it('GRENADES X6',400,()=>giveWeapon(8,6)),
    it('RPG + 5 ROCKETS',3000,()=>giveWeapon(9,5)),
    it('BASEBALL BAT',50,()=>giveWeapon(1,0)),
    it('BODY ARMOR',300,()=>{player.armor=100;}),
    it('PARACHUTE',200,()=>{player.chute=true;}),
  ]);
  tutorial('shop');
}
// drive-in mod shop
let customsArmed=true;
function customsCheck(){
  const s=spots['PIXEL CUSTOMS'],c=player.car;
  const near=c&&c.cls==='car'&&Math.hypot(c.x-s.x,c.y-s.y)<28;
  if(!near){customsArmed=true;return;}
  if(customsArmed&&Math.abs(c.spd)<20){customsArmed=false;
    const it=(label,price,fn)=>({label,price,fn});
    openMenu('PIXEL CUSTOMS',[
      it('REPAIR + WASH',100,()=>{c.hp=c.maxhp;c.disabled=false;c.burn=0;}),
      it('RESPRAY (LOSES COPS IF UNSEEN)',300,()=>{c.col=pick(['#c02020','#2040c0','#20a040','#e0e0e0','#202020','#e0a020','#a020c0','#20c0c0']);if(!wanted.seen&&wanted.stars>0){wanted.stars=0;notify('','~g~NEW PAINT. THE COPS LOST YOU.~d~');}}),
      it('ENGINE UPGRADE (LV '+(c.upg.eng+1)+')',c.upg.eng>=3?0:1500*(c.upg.eng+1),()=>{if(c.upg.eng<3)c.upg.eng++;}),
      it('ARMOR PLATING (LV '+(c.upg.arm+1)+')',c.upg.arm>=3?0:1200*(c.upg.arm+1),()=>{if(c.upg.arm<3){c.upg.arm++;c.hp=c.maxhp;}}),
      it('BULLETPROOF FUZZY DICE',150,()=>{notify('','THE DICE ARE NOT BULLETPROOF. NO REFUNDS.');}),
    ]);
  }
}
