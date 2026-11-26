'use strict';
// ============================================================ VEHICLES
// hp: damage until the engine dies (smoking). Fire starts at -50% more damage, then a fuse before it explodes.
const CARS={
  sedan:{name:'BLAND SEDAN',L:16,W:9,max:150,acc:130,hp:200,m:1,cols:['#b83030','#3058b8','#30905a','#c8c8c0','#7a5a3a','#7a3a98','#2a2a2a']},
  compact:{name:'BUBBLE BUG',L:12,W:8,max:135,acc:140,hp:140,m:0.7,round:1,cols:['#e8d040','#80c0e0','#e07050','#90d070','#f0f0f0']},
  hatch:{name:'TURBO HATCHBACK',L:13,W:8,max:170,acc:170,hp:150,m:0.8,cols:['#d06020','#20a0a0','#a0a020','#c03070']},
  muscle:{name:'MULLET MUSCLE',L:17,W:9,max:200,acc:200,hp:210,m:1.1,scoop:1,cols:['#202020','#c02020','#e08020','#3040a0']},
  sport:{name:'DOT-COM ROADSTER',L:15,W:8,max:215,acc:215,hp:160,m:0.9,open:1,cols:['#e02020','#f0f040','#20e0e0']},
  limo:{name:'STRETCH LIMO',L:24,W:9,max:150,acc:110,hp:260,m:1.6,limo:1,cols:['#101010','#f0f0f0']},
  van:{name:'MINIVAN OF SHAME',L:18,W:10,max:120,acc:95,hp:250,m:1.4,box:1,cols:['#6a7a8a','#8a6a4a','#e0e0d0','#3a5a3a']},
  pickup:{name:'FLANNEL PICKUP',L:17,W:9,max:150,acc:130,hp:250,m:1.3,bed:1,off:1,cols:['#8a2a20','#2a5a8a','#6a6a5a','#3a3a3a']},
  suv:{name:'LANDMASTER 4X4',L:17,W:10,max:160,acc:140,hp:280,m:1.5,off:1,cols:['#2a3a2a','#4a4a52','#8a7a5a','#e0e0e0']},
  taxi:{name:'TAXXI',L:16,W:9,max:155,acc:135,hp:200,m:1,cols:['#e8c020']},
  cop:{name:'POLICE CRUISER',L:16,W:9,max:150,acc:140,hp:260,m:1.2,cols:['#f0f0f0']},
  swat:{name:'SWAT VAN',L:19,W:10,max:140,acc:120,hp:450,m:2,box:1,cols:['#1a1a24']},
  ambulance:{name:'AMBULANCE',L:19,W:10,max:160,acc:120,hp:280,m:1.6,box:1,cols:['#f0f0f0']},
  bus:{name:'CITY BUS',L:30,W:11,max:115,acc:70,hp:500,m:4,box:1,bus:1,cols:['#e0a020','#2a6ac0']},
  icecream:{name:'MR. SCOOPS',L:18,W:10,max:115,acc:90,hp:260,m:1.5,box:1,cols:['#f0b0d0']},
  garbage:{name:'TRASH COMPACTOR',L:22,W:11,max:110,acc:70,hp:450,m:3,box:1,cols:['#3a7a3a']},
  armored:{name:'PIXEL SECURITY',L:19,W:10,max:130,acc:100,hp:650,m:2.5,box:1,cols:['#5a6a5a']},
  tractor:{name:'TRACTOR',L:13,W:10,max:70,acc:80,hp:300,m:2,off:1,tractor:1,cols:['#30a030','#c03020']},
  stunt:{name:'STUNT BUGGY',L:13,W:9,max:205,acc:230,hp:180,m:0.8,off:1,open:1,cols:['#ff8020']},
  fax:{name:'FAX VAN',L:18,W:10,max:130,acc:100,hp:420,m:1.5,box:1,cols:['#585868']},
  gold:{name:'GOLD COUPE (W/ CD PLAYER!)',L:15,W:9,max:195,acc:180,hp:220,m:1,cols:['#e8b820']},
  moped:{name:'SCOOTER',L:9,W:5,max:150,acc:180,hp:80,m:0.3,cls:'bike',cols:['#e03030','#30a0e0','#f0f0f0','#e0c020']},
  dirtbike:{name:'DIRT BIKE',L:10,W:5,max:180,acc:220,hp:90,m:0.3,cls:'bike',off:1,cols:['#f08020','#20c040','#e0e0e0']},
  bmx:{name:'BMX',L:8,W:4,max:95,acc:110,hp:50,m:0.2,cls:'bike',bmx:1,cols:['#e02020','#2080e0','#20e080']},
  speedboat:{name:'SPEEDBOAT',L:20,W:9,max:190,acc:150,hp:260,m:1.5,cls:'boat',cols:['#f0f0f0']},
  jetski:{name:'WAVE RACER',L:10,W:5,max:170,acc:200,hp:100,m:0.4,cls:'boat',cols:['#e03030','#20c0e0','#f0d020']},
  heli:{name:'NEWS CHOPPER',L:28,W:9,max:190,acc:140,hp:350,m:2,cls:'heli',cols:['#3a6ad8','#e0e0e0','#d03030']},
  copheli:{name:'POLICE CHOPPER',L:28,W:9,max:200,acc:150,hp:450,m:2,cls:'heli',cols:['#1a1a2a']},
  wagon:{name:'FAMILY WAGON',L:17,W:9,max:140,acc:120,hp:220,m:1.1,wood:1,cols:['#c8b890','#6a8aa8','#8a3a2a','#e0e0d0']},
  vintage:{name:'VINTAGE CONVERTIBLE',L:17,W:9,max:165,acc:140,hp:200,m:1.1,open:1,cols:['#80d0c0','#f0a0a0','#f0f0d0','#e04040']},
  hearse:{name:'HEARSE',L:20,W:9,max:145,acc:110,hp:260,m:1.4,limo:1,hearse:1,cols:['#101010']},
  boxtruck:{name:'BOX TRUCK',L:22,W:11,max:115,acc:80,hp:420,m:2.5,box:1,boxt:1,cols:['#e0e0e0','#d0d040','#40a0d0']},
  semi:{name:'BIG RIG',L:34,W:11,max:120,acc:70,hp:600,m:5,semi:1,cols:['#c02020','#2040a0','#f0f0f0']},
  tow:{name:'TOW TRUCK',L:19,W:10,max:130,acc:110,hp:350,m:2,tow:1,cols:['#f0a020']},
  firetruck:{name:'FIRE TRUCK',L:26,W:11,max:130,acc:90,hp:600,m:4,box:1,fire:1,cols:['#d02020']},
  golfcart:{name:'GOLF CART',L:10,W:7,max:70,acc:90,hp:80,m:0.5,golf:1,cols:['#f0f0f0']},
  gokart:{name:'GO-KART',L:8,W:6,max:150,acc:220,hp:60,m:0.3,kart:1,cols:['#e02020','#20a0e0','#f0d020']},
  monster:{name:'MONSTER TRUCK',L:18,W:13,max:150,acc:160,hp:400,m:3,off:1,monster:1,cols:['#2050c0','#20a020','#e0a020']},
  atv:{name:'QUAD BIKE',L:10,W:7,max:130,acc:170,hp:120,m:0.5,off:1,atv:1,cols:['#c02020','#2a2a2a','#e0a020']},
  jeep:{name:'ARMY JEEP',L:15,W:9,max:150,acc:150,hp:300,m:1.3,off:1,open:1,jeep:1,cols:['#4a5a2a']},
  tank:{name:'TANK',L:22,W:13,max:65,acc:60,hp:3000,m:20,off:1,tank:1,cols:['#4a5a2a']},
  copbike:{name:'POLICE BIKE',L:10,W:5,max:180,acc:200,hp:100,m:0.3,cls:'bike',cols:['#f0f0f0']},
  sportbike:{name:'SPORT BIKE',L:10,W:5,max:225,acc:250,hp:90,m:0.3,cls:'bike',cols:['#e02020','#20c040','#2060e0']},
  chopperbike:{name:'CHOPPER',L:12,W:5,max:170,acc:170,hp:110,m:0.35,cls:'bike',cols:['#202020','#a02020']},
  policeboat:{name:'POLICE BOAT',L:20,W:9,max:180,acc:140,hp:300,m:1.5,cls:'boat',cols:['#2040a0']},
  dinghy:{name:'DINGHY',L:12,W:7,max:110,acc:110,hp:120,m:0.6,cls:'boat',cols:['#f08020']},
  stuntplane:{name:'STUNT PLANE',L:22,W:24,max:240,acc:110,hp:250,m:1.5,cls:'plane',cols:['#e02020','#f0d020']},
  duster:{name:'CROP DUSTER',L:20,W:26,max:200,acc:90,hp:300,m:1.8,cls:'plane',cols:['#d0c040']},
};
for(const k in CARS){CARS[k].cls=CARS[k].cls||'car';}
const TRAFFIC={
  city:[['sedan',6],['compact',3],['hatch',3],['muscle',2],['sport',1],['limo',1],['van',3],['taxi',5],['bus',1],['garbage',1],['moped',2],['ambulance',0.5],['armored',0.4],['pickup',1],['suv',1],['wagon',2],['vintage',1],['hearse',0.3],['boxtruck',1.5],['tow',0.6],['firetruck',0.3],['sportbike',1],['chopperbike',0.6]],
  suburb:[['sedan',4],['compact',3],['van',3],['pickup',2],['icecream',0.6],['moped',1],['bmx',1],['suv',2],['hatch',2],['wagon',3],['vintage',0.6],['golfcart',0.3],['boxtruck',0.8]],
  country:[['pickup',5],['tractor',2],['suv',3],['sedan',2],['dirtbike',1],['van',1],['muscle',1],['semi',1.5],['wagon',1],['atv',0.6],['monster',0.3],['chopperbike',0.8]],
};
const sprCache={};
function carSprite(type,col,st){
  const k=type+col+st;if(sprCache[k])return sprCache[k];
  const d=CARS[type],L=d.L,Wd=d.W,[c,g]=mkCanvas(L,Wd),burnt=st===2,body=burnt?'#2a2622':col;
  const F=(cl,x,y,w=1,h=1)=>{g.fillStyle=cl;g.fillRect(x,y,w,h);};
  const dk=shade(body,-0.5),md=shade(body,-0.22),lt=shade(body,0.3),gl=burnt?'#141414':'#8cc0e8',gd=burnt?'#101010':'#34557a';
  if(d.cls==='bike'){
    F('#111',0,1,2,3);F('#111',L-2,1,2,3);
    if(d.bmx){F(body,2,2,L-4,1);F('#c0c0c0',L-3,0,1,5);F('#222',2,1,2,3);}
    else if(type==='chopperbike'){F(dk,2,1,L-5,3);F(body,3,1,L-7,3);F('#c0c0c0',L-4,2,3,1);F('#b0b0b0',L-3,0,1,5);F('#222',3,2,2,1);}
    else{F(dk,1,1,L-2,3);F(body,2,1,L-4,3);F(lt,2,1,L-4,1);F('#222',3,2,3,1);F('#b0b0b0',L-3,0,1,5);if(!burnt)F('#fff4a0',L-1,2);}
    return sprCache[k]=c;
  }
  if(d.cls==='boat'){
    F(shade('#f0f0f0',-0.4),0,1,L-4,Wd-2);F('#f0f0f0',1,1,L-5,Wd-2);F('#f0f0f0',L-4,2,2,Wd-4);F('#f0f0f0',L-2,3,2,Wd-6);
    F(body==='#f0f0f0'?'#2a6ad8':body,1,1,L-5,1);F(body==='#f0f0f0'?'#2a6ad8':body,1,Wd-2,L-5,1);
    if(type==='dinghy'){g.clearRect(0,0,L,Wd);F('#202020',0,1,L,Wd-2);F(body,1,0,L-2,Wd);F(shade(body,-0.3),2,2,L-4,Wd-4);F('#5a5a5a',1,(Wd>>1)-1,2,2);return sprCache[k]=c;}
    if(type==='policeboat'){F('#f0f0f0',1,(Wd>>1),L-5,1);F('#ff2020',Math.round(L*0.45),2,1,1);F('#2050ff',Math.round(L*0.45),Wd-3,1,1);}
    if(L>14){F(gl,Math.round(L*0.6),2,2,Wd-4);F('#6a4a2a',Math.round(L*0.3),2,Math.round(L*0.25),Wd-4);F('#8a6a3a',Math.round(L*0.32),3,2,Wd-6);F('#303030',1,(Wd>>1)-1,2,2);}
    else{F('#303030',3,2,3,1);F('#c0c0c0',L-3,1,1,3);}
    return sprCache[k]=c;
  }
  if(d.cls==='heli'){
    const bc=burnt?'#2a2622':col;F(shade(bc,-0.5),3,1,13,7);F(bc,4,1,11,7);F(shade(bc,0.25),5,1,9,1);
    F(gl,13,2,3,5);F('#e8f6ff',15,3);F(shade(bc,-0.2),0,3,4,3);F(bc,0,4,L-14,1);F(shade(bc,-0.4),0,2,2,5);
    F('#3a3a3a',4,0,10,1);F('#3a3a3a',4,Wd-1,10,1);
    if(type==='copheli'&&!burnt){F('#f0f0f0',5,3,7,3);text('P',7,2,'#1a1a2a',1,null,g);}
    return sprCache[k]=c;
  }
  if(d.cls==='plane'){
    const cy=Wd>>1,b2=burnt?'#2a2622':col,acc=burnt?'#1a1a1a':(d.cols[1]||'#ffffff');
    F(shade(b2,-0.45),Math.round(L*0.42),0,6,Wd);F(b2,Math.round(L*0.42)+1,1,4,Wd-2);F(acc,Math.round(L*0.42)+1,1,1,Wd-2);
    F(shade(b2,-0.45),0,cy-5,4,11);F(b2,1,cy-4,2,9);
    F(shade(b2,-0.5),0,cy-2,L,4);F(b2,1,cy-1,L-2,2);F(shade(b2,0.3),2,cy-1,L-5,1);
    F(gl,Math.round(L*0.62),cy-1,3,2);F('#303030',L-1,cy-1,1,2);
    if(type==='duster')for(let x=Math.round(L*0.42)+2;x<Math.round(L*0.42)+5;x++)F('#f0f0f0',x,2,1,Wd-4);
    return sprCache[k]=c;
  }
  if(d.tank){
    const hull=burnt?'#2a2622':col;F('#1e1e1e',0,0,L,3);F('#1e1e1e',0,Wd-3,L,3);for(let x=0;x<L;x+=2){F('#3a3a3a',x,0,1,3);F('#3a3a3a',x,Wd-3,1,3);}
    F(shade(hull,-0.4),0,3,L,Wd-6);F(hull,1,3,L-2,Wd-6);F(shade(hull,0.2),1,3,L-2,1);F(shade(hull,-0.2),2,5,3,3);F('#2a2a2a',L-3,4,2,Wd-8);
    return sprCache[k]=c;
  }
  if(d.kart){F('#141414',0,0,3,Wd);F('#141414',L-3,0,2,Wd);F('#141414',L-3,Wd-1,2,1);F(body,1,1,L-2,Wd-2);F('#202020',2,2,3,Wd-4);F('#c0c0c0',L-3,2,1,Wd-4);return sprCache[k]=c;}
  if(d.golf){F('#141414',1,0,2,Wd);F('#141414',L-3,0,2,Wd);F(shade(body,-0.3),0,1,L,Wd-2);F(body,1,1,L-2,Wd-2);F('#2a6a2a',2,2,3,Wd-4);F('#e8e8e8',1,0,L-4,Wd);F('#c8c8c8',1,1,L-4,1);return sprCache[k]=c;}
  if(d.atv){F('#141414',0,0,3,2);F('#141414',0,Wd-2,3,2);F('#141414',L-3,0,3,2);F('#141414',L-3,Wd-2,3,2);F(shade(body,-0.4),1,2,L-2,Wd-4);F(body,2,2,L-4,Wd-4);F('#202020',3,3,3,1);F('#c0c0c0',L-3,1,1,Wd-2);return sprCache[k]=c;}
  const ax=[Math.round(L*0.14)+1,L-Math.round(L*0.14)-4];if(L>=22)ax.push(Math.round(L*0.45));if(d.semi)ax.push(Math.round(L*0.62),4);
  for(const x of ax)F('#141414',x,0,d.tractor?4:3,Wd);
  if(d.monster)for(const x of ax){F('#141414',x-1,0,5,Wd);F('#3a3a3a',x,0,1,Wd);F('#3a3a3a',x+2,0,1,Wd);}
  if(d.tractor){F('#141414',1,0,4,Wd);}
  const by=d.monster?2:1;F(dk,1,by,L-2,Wd-2*by);F(dk,0,by+1,L,Wd-2*by-2);F(body,1,by+1,L-2,Wd-2*by-2);F(lt,1,by+1,L-2,1);F(md,1,Wd-by-2,L-2,1);
  if(d.semi){const cab=10;F(shade(body,-0.5),0,1,L-cab-1,Wd-2);F('#e8e8e8',1,1,L-cab-3,Wd-2);F('#c8c8c8',1,2,L-cab-3,1);F('#a0a0a0',2,(Wd>>1),L-cab-5,1);F('#303030',L-cab-2,3,1,Wd-6);F(gl,L-4,2,2,Wd-4);F(shade(body,-0.1),L-cab,2,cab-4,Wd-4);if(!burnt){F('#fff4b0',L-1,2);F('#fff4b0',L-1,Wd-3);F('#e02020',0,2);F('#e02020',0,Wd-3);}return sprCache[k]=c;}
  if(d.round){g.clearRect(0,2,1,1);g.clearRect(0,Wd-3,1,1);g.clearRect(L-1,2,1,1);g.clearRect(L-1,Wd-3,1,1);}
  let rw,ws;
  if(d.box){rw=2;ws=L-4;}else if(d.bed){rw=Math.round(L*0.45);ws=Math.round(L*0.68);}else if(d.limo){rw=Math.round(L*0.15);ws=Math.round(L*0.74);}else if(d.tractor){rw=2;ws=6;}else{rw=Math.round(L*0.25);ws=Math.round(L*0.62);}
  if(d.open){F('#383838',rw,2,ws-rw,Wd-4);F('#7a4a2a',rw+1,3,2,2);F('#7a4a2a',rw+1,Wd-5,2,2);F(gl,ws,2,1,Wd-4);if(type==='stunt'){F('#c0c0c0',rw,2,ws-rw,1);F('#c0c0c0',rw,Wd-3,ws-rw,1);}}
  else{
    F(gd,rw,2,ws-rw,1);F(gd,rw,Wd-3,ws-rw,1);
    F(gl,ws,2,2,Wd-4);if(!burnt)F('#e8f6ff',ws+1,2);
    if(!d.box)F(gd,rw,3,1,Wd-6);
    F(shade(body,-0.08),rw+1,3,ws-rw-1,Wd-6);F(shade(body,0.18),rw+1,3,ws-rw-1,1);
  }
  if(d.bed){F(dk,2,2,rw-3,Wd-4);F(shade(body,-0.3),3,3,rw-5,Wd-6);}
  if(d.tractor){F(dk,ws+1,3,L-ws-2,Wd-6);F('#888',ws+3,(Wd>>1)-1,2,2);}
  if(!d.box&&!d.tractor&&ws+3<L-1)F(md,ws+3,3,1,Wd-6);
  F(body,ws,0);F(body,ws,Wd-1);
  if(!burnt){
    F('#fff4b0',L-1,2);F('#fff4b0',L-1,Wd-3);F('#e02020',0,2);F('#e02020',0,Wd-3);
    const mx=Math.round((rw+ws)/2),my=Wd>>1;
    switch(type){
      case 'taxi':for(let i=rw+1;i<ws;i+=2)F('#202020',i,3);F('#ffffff',mx-1,my-1,3,2);break;
      case 'cop':F('#1a1a2a',ws+2,2,L-ws-3,Wd-4);F('#1a1a2a',1,2,rw-1,Wd-4);F('#d8c020',mx,Wd-3);break;
      case 'ambulance':F('#d02020',1,2,L-2,1);F('#d02020',1,Wd-3,L-2,1);F('#d02020',mx-1,my-3,3,7);F('#d02020',mx-3,my-1,7,3);break;
      case 'bus':F('#d8d8d0',3,3,L-7,Wd-6);for(let x=3;x<L-6;x+=3){F(gd,x,2,2,1);F(gd,x,Wd-3,2,1);}F('#909090',(L>>1)-3,my-1,6,3);break;
      case 'icecream':F('#ffffff',1,2,L-2,1);F('#ffffff',1,Wd-3,L-2,1);F('#d8a050',3,my-1,4,3);F('#d8a050',2,my,1,1);F('#ff70a0',7,my-2,3,5);F('#fff0f8',8,my-2);break;
      case 'garbage':for(let x=2;x<7;x+=2)F(dk,x,2,1,Wd-4);break;
      case 'swat':F('#444',(L>>1)-2,my-1,4,2);F('#e0e0e0',3,my,6,1);break;
      case 'armored':F('#3a4a3a',3,3,L-8,Wd-6);F('#d8c020',L-8,my-1,3,3);F('#2a2a2a',1,3,1,Wd-6);break;
      case 'muscle':F(dk,ws+3,my-1,3,2);for(const yy of [my-2,my+1]){F('#f0f0f0',ws+2,yy,L-ws-3,1);F('#f0f0f0',1,yy,rw-1,1);}break;
      case 'sport':F('#ffffff',1,my,rw-1,1);F('#ffffff',ws+1,my,L-ws-2,1);break;
      case 'fax':F('#e02020',3,my-1,L-8,2);F('#ffffff',L-10,my-1,3,2);break;
      case 'gold':F('#ffffe0',rw+2,3);F('#ffffe0',ws-3,Wd-4);break;
      case 'suv':F('#202020',rw+2,3,ws-rw-4,1);F('#202020',rw+2,Wd-4,ws-rw-4,1);break;
      case 'wagon':F('#8a5a2a',1,2,L-2,1);F('#8a5a2a',1,Wd-3,L-2,1);F('#6a4a2a',2,2,L-4,1);break;
      case 'hearse':F('#5a2a5a',rw+1,3,ws-rw-1,1);F('#5a2a5a',rw+1,Wd-4,ws-rw-1,1);F('#c0c0c0',rw+2,my,4,1);break;
      case 'boxtruck':F('#d8d8d8',2,2,L-8,Wd-4);F(shade(body,-0.2),3,my-1,L-11,2);F('#ffffff',2,2,L-8,1);break;
      case 'tow':F('#2a2a2a',1,2,rw-1,Wd-4);F('#606060',1,my,rw,1);F('#ffd020',rw+2,my-1,2,2);break;
      case 'firetruck':F('#c0c0c0',3,2,L-9,1);F('#c0c0c0',3,Wd-3,L-9,1);for(let x=4;x<L-6;x+=2)F('#a0a0a0',x,3,1,Wd-6);F('#f0f0f0',L-5,2,1,Wd-4);break;
      case 'jeep':F('#3a4a1a',1,my-1,2,3);F('#d8d8d8',L-6,my,2,1);break;
    }
  }
  if(st===1){const r=rng(L*31+Wd);for(let i=0;i<L*Wd/6;i++)F(shade(body,-0.55),Math.floor(r()*L),1+Math.floor(r()*(Wd-2)));F('#ffffff',ws,3);F('#ffffff',ws+1,4);}
  return sprCache[k]=c;
}
const shadowCache={};
function carShadow(type){
  if(shadowCache[type])return shadowCache[type];
  const src=carSprite(type,CARS[type].cols[0],0),[c,g]=mkCanvas(src.width,src.height);
  g.drawImage(src,0,0);g.globalCompositeOperation='source-in';g.fillStyle='rgba(0,0,0,0.38)';g.fillRect(0,0,c.width,c.height);
  return shadowCache[type]=c;
}

// ============================================================ PEOPLE
// frames: 0-3 walk, 4 punch right, 5 punch left, 6 aim, 7 dead (13x13), 8 swim, 9 crouch
function makePerson(o){
  const fr=[],sk=o.skin,sh=o.shirt,jk=o.jacket,pn=o.pants;
  for(let f=0;f<7;f++){
    const [c,g]=mkCanvas(11,11),F=(cl,x,y,w=1,h=1)=>{g.fillStyle=cl;g.fillRect(x,y,w,h);};
    const lo=f<4?[2,0,-2,0][f]:0,a=Math.sign(lo);
    if(lo){F(pn,lo>0?5:5+lo,4,Math.abs(lo)+1,1);F(pn,lo>0?5-lo:5,6,Math.abs(lo)+1,1);F('#181818',5+lo,4);F('#181818',5-lo,6);}
    else if(f>=4){F(pn,5,4,2,1);F(pn,4,6,2,1);F('#181818',6,4);F('#181818',4,6);}
    F(shade(sh,-0.3),4,3,3,5);F(sh,5,3,2,5);F(shade(sh,0.2),6,4,1,3);
    if(o.stripe){F(o.stripe,4,3,3,1);F(o.stripe,4,5,1,1);F(o.stripe,5,7,2,1);}
    if(o.tie)F(o.tie,6,5,1,1);
    if(jk){F(jk,4,3,3,1);F(jk,4,7,3,1);F(jk,4,3,1,5);F(shade(jk,0.25),5,3,1,1);}
    const sl=jk||sh;
    if(f<4){F(sl,4,2,2,1);F(sl,4,8,2,1);F(sk,6-a,2);F(sk,6+a,8);if(o.bag)F('#5a3a1a',5+a,9,2,1);}
    else if(f===4){F(sl,4,2,2,1);F(sk,7,3);F(sl,5,7,3,1);F(sk,8,7);F(shade(sk,-0.15),9,6,2,2);}
    else if(f===5){F(sl,4,8,2,1);F(sk,7,7);F(sl,5,3,3,1);F(sk,8,3);F(shade(sk,-0.15),9,3,2,2);}
    else{F(sl,6,3,2,1);F(sl,6,7,2,1);F(sk,8,4);F(sk,8,6);}
    personHead(F,o,0);
    fr.push(c);
  }
  {const [c,g]=mkCanvas(13,13),F=(cl,x,y,w=1,h=1)=>{g.fillStyle=cl;g.fillRect(x,y,w,h);};
    F('#6a0000',2,3,9,8);F('#6a0000',3,2,7,10);F('#8a1010',4,4,5,5);
    F(pn,1,4,3,1);F(pn,1,8,3,1);F(sh,4,4,4,5);if(jk){F(jk,4,4,1,5);}F(sk,5,2,1,2);F(sk,6,9,1,2);
    personHead(F,o,4);fr.push(c);}
  {const [c,g]=mkCanvas(11,11),F=(cl,x,y,w=1,h=1)=>{g.fillStyle=cl;g.fillRect(x,y,w,h);};
    F('#8ad0ff',2,2,7,7);F(sk,6,2);F(sk,6,8);F(sh,4,4,2,3);personHead(F,o,0);fr.push(c);}
  {const [c,g]=mkCanvas(11,11),F=(cl,x,y,w=1,h=1)=>{g.fillStyle=cl;g.fillRect(x,y,w,h);};
    F(pn,3,4,4,3);F(shade(sh,-0.3),4,3,3,5);F(sh,5,3,2,5);if(jk)F(jk,4,3,1,5);F(sk,7,3);F(sk,7,7);personHead(F,o,0);fr.push(c);}
  return fr;
}
function personHead(F,o,dx){
  const sk=o.skin,hr=o.hair,st=o.hairStyle||'short',X=4+dx,Y=4;
  if(st==='afro'){F(shade(hr,-0.2),X-1,Y-1,5,5);F(hr,X,Y-1,3,5);F(hr,X-1,Y,5,3);}
  else if(st==='long'){F(shade(hr,-0.15),X-1,Y,4,3);F(hr,X,Y,3,3);}
  else if(st==='bald'){F(sk,X,Y,3,3);F(shade(sk,0.3),X+1,Y);}
  else if(st==='mohawk'){F(sk,X,Y,3,3);F(hr,X-1,Y+1,4,1);}
  else if(st==='pigtails'){F(hr,X,Y,3,3);F(hr,X,Y-1,1,1);F(hr,X,Y+3,1,1);}
  else {F(hr,X,Y,3,3);F(shade(hr,0.25),X+1,Y);}
  F(sk,X+3,Y+1);
  if(o.hat==='cap'){F(o.hatCol,X,Y,3,3);F(shade(o.hatCol,-0.3),X+3,Y,1,3);}
  else if(o.hat==='beanie'){F(o.hatCol,X,Y,3,3);F(shade(o.hatCol,0.3),X,Y+1,3,1);}
  else if(o.hat==='cowboy'){F('#6a4422',X-1,Y-1,5,5);F('#8a5a2a',X,Y,3,3);}
  else if(o.hat==='cop'){F('#101840',X,Y,3,3);F('#202860',X+3,Y,1,3);F('#d8c020',X+1,Y+1);}
  else if(o.hat==='helmet'){F('#1a1a1a',X-1,Y,5,3);F('#1a1a1a',X,Y-1,3,5);F('#3a3a3a',X+1,Y);}
  else if(o.hat==='bandana'){F(o.hatCol,X,Y,3,3);F(o.hatCol,X-1,Y+1,1,1);}
  else if(o.hat==='straw'){F('#e0c870',X-1,Y-1,5,5);F('#c8a850',X,Y,3,3);}
  if(o.glasses){F('#111',X+3,Y);F('#111',X+3,Y+2);}
}
function makeAnimal(kind){
  const fr=[],mk=(w,h,fn)=>{const [c,g]=mkCanvas(w,h);fn((cl,x,y,ww=1,hh=1)=>{g.fillStyle=cl;g.fillRect(x,y,ww,hh);});return c;};
  if(kind==='cow')for(let f=0;f<2;f++)fr.push(mk(15,9,F=>{F('#202020',2+f,1,1,1);F('#202020',10-f,1,1,1);F('#202020',2-f,7,1,1);F('#202020',10+f,7,1,1);F('#f0f0f0',1,2,11,5);F('#202020',3,2,3,3);F('#202020',8,4,2,3);F('#e8b8a0',12,3,3,3);F('#202020',13,2);F('#202020',13,6);F('#d0d0d0',0,4);}));
  if(kind==='deer')for(let f=0;f<2;f++)fr.push(mk(13,7,F=>{F('#5a3a1a',2+f,0);F('#5a3a1a',9-f,0);F('#5a3a1a',2-f,6);F('#5a3a1a',9+f,6);F('#9a6a3a',1,1,9,5);F('#c09060',2,2,7,1);F('#9a6a3a',10,2,3,3);F('#4a2a1a',12,1);F('#4a2a1a',12,5);F('#f0f0f0',0,3);}));
  if(kind==='chicken')for(let f=0;f<2;f++)fr.push(mk(6,5,F=>{F('#f0f0f0',1,1,4,3);F('#e02020',5,2);F('#f0a020',5,3-f);F('#d0d0d0',0,2);}));
  if(kind==='dog')for(let f=0;f<2;f++)fr.push(mk(9,5,F=>{F('#4a3020',1+f,0);F('#4a3020',6-f,4);F('#8a5a2a',1,1,6,3);F('#8a5a2a',7,1,2,3);F('#2a1a10',8,2);F('#6a4020',0,2);}));
  if(kind==='gull')for(let f=0;f<2;f++)fr.push(mk(7,7,F=>{F('#f0f0f0',2,3,3,1);F('#c0c0c0',f?1:2,f?1:2,1,f?2:1);F('#c0c0c0',f?1:2,f?5:4,1,f?2:1);F('#f0a020',5,3);}));
  fr.push(mk(13,13,F=>{F('#6a0000',2,3,9,7);F('#8a1010',4,4,5,5);F(kind==='cow'?'#f0f0f0':kind==='chicken'?'#f0f0f0':'#9a6a3a',3,5,7,3);}));
  return fr;
}
const ANIMALS={cow:makeAnimal('cow'),deer:makeAnimal('deer'),chicken:makeAnimal('chicken'),dog:makeAnimal('dog'),gull:makeAnimal('gull')};

// ============================================================ PORTRAITS (dialogue)
const faceCache={};
function makeFace(o,bg){
  const k=JSON.stringify(o)+bg;if(faceCache[k])return faceCache[k];
  const [c,g]=mkCanvas(16,16),F=(cl,x,y,w=1,h=1)=>{g.fillStyle=cl;g.fillRect(x,y,w,h);};
  const sk=o.skin,hr=o.hair,st=o.hairStyle||'short';
  F(bg||'#2a3a5a',0,0,16,16);
  F(o.jacket||o.shirt,1,13,14,3);F(o.shirt,6,13,4,3);if(o.tie)F(o.tie,7,13,2,3);
  F(shade(sk,-0.2),6,11,4,2);
  if(st==='long')F(hr,3,3,10,10);if(st==='afro')F(hr,2,1,12,11);if(st==='pigtails'){F(hr,1,6,3,3);F(hr,12,6,3,3);}if(st==='big')F(hr,2,0,12,9);
  F(sk,4,3,8,9);F(sk,5,12,6,1);F(shade(sk,-0.15),4,3,1,9);F(sk,3,6,1,2);F(sk,12,6,1,2);
  if(st==='short'||st==='long'||st==='afro'||st==='pigtails'||st==='big'){F(hr,4,2,8,2);F(hr,4,4,1,2);F(hr,11,4,1,2);}
  if(st==='slick'){F(hr,4,2,8,2);F(shade(hr,0.35),6,2,3,1);F(hr,4,4,2,1);}
  if(st==='mohawk')F(hr,7,0,2,4);
  if(st==='bald')F(shade(sk,0.3),6,3,2,1);
  F('#ffffff',5,7,2,1);F('#ffffff',9,7,2,1);F('#101010',6,7);F('#101010',10,7);
  F(shade(st==='bald'?'#303030':hr,-0.2),5,6,2,1);F(shade(st==='bald'?'#303030':hr,-0.2),9,6,2,1);
  F(shade(sk,-0.25),8,8,1,2);F('#7a2a2a',7,10,3,1);
  if(o.facial==='beard'){F(hr==='#e0c060'?'#c0a040':hr,4,9,8,3);F('#3a1a1a',7,10,3,1);}
  if(o.facial==='mustache')F(hr,6,9,5,1);
  if(o.glasses==='shades'){F('#101010',4,7,8,1);F('#101010',5,6,2,2);F('#101010',9,6,2,2);}
  if(o.glasses==='round'){F('#c0c0c0',4,6,4,3);F('#c0c0c0',8,6,4,3);F('#ffffff',5,7,2,1);F('#ffffff',9,7,2,1);F('#101010',6,7);F('#101010',10,7);}
  if(o.glasses==='cat'){F('#ff60b0',4,6,4,2);F('#ff60b0',8,6,4,2);F('#101010',6,7);F('#101010',10,7);}
  if(o.hat==='cap'){F(o.hatCol,3,1,10,3);F(shade(o.hatCol,-0.3),2,3,7,1);}
  if(o.hat==='cop'){F('#101840',3,0,10,4);F('#d8c020',7,1,2,2);F('#000',3,4,10,1);}
  if(o.hat==='beanie'){F(o.hatCol,3,0,10,4);F(shade(o.hatCol,0.3),3,3,10,1);}
  if(o.hat==='cowboy'){F('#6a4422',1,3,14,1);F('#8a5a2a',4,0,8,3);}
  if(o.earrings){F('#ffd020',3,9);F('#ffd020',12,9);}
  if(o.collar){F(o.collar,4,12,2,2);F(o.collar,10,12,2,2);}
  return faceCache[k]=c;
}

// ============================================================ CHARACTER CREATION OPTIONS
const CC={
  skin:['#f2cfa6','#e0ac7e','#b87a4e','#8a5432','#5c3620'],
  hairCol:['#141414','#4a2a14','#8a5a2a','#e0c060','#b03a20','#a0a0a0','#3a6ad8','#e050a0'],
  hairStyle:['short','long','mohawk','bald','afro','slick'],
  facial:[null,'beard','mustache'],facialName:['NONE','BEARD','MUSTACHE'],
  glasses:[null,'shades','round'],glassesName:['NONE','SHADES','ROUND'],
  hat:[null,'cap','beanie','cowboy'],hatName:['NONE','CAP','BEANIE','COWBOY HAT'],
  hatCol:['#c02020','#2040a0','#202020','#e0e0e0','#30a050','#f0a020'],
  shirt:['#f0f0f0','#202020','#e04040','#3a6ad8','#40c060','#f0d040','#c060c0','#f08030','#30d0c0','#ff80c0'],
  jacket:[null,'#4a2a14','#3a5a8a','#7a2a8a','#202020','#8a1a1a'],jacketName:['NONE','LEATHER','DENIM','TRACKSUIT','BLACK','VARSITY'],
  pants:['#2a4a8a','#202020','#6a5a3a','#3a5a3a','#8a8a8a','#a02020'],
};
const defaultChar=()=>({name:'DANNY',skin:1,hairCol:0,hairStyle:0,facial:0,glasses:1,hat:0,hatCol:0,shirt:0,jacket:1,pants:0});
function charLook(ch){return {skin:CC.skin[ch.skin],hair:CC.hairCol[ch.hairCol],hairStyle:CC.hairStyle[ch.hairStyle],facial:CC.facial[ch.facial],glasses:CC.glasses[ch.glasses],hat:CC.hat[ch.hat],hatCol:CC.hatCol[ch.hatCol],shirt:CC.shirt[ch.shirt],jacket:CC.jacket[ch.jacket],pants:CC.pants[ch.pants]};}

// ============================================================ NPC LOOKS
const PEDT={
  normal:{spd:[16,26],cash:[5,40],hp:40},
  suit:{spd:[20,28],cash:[40,150],hp:40},
  tourist:{spd:[14,20],cash:[20,90],hp:40},
  grunge:{spd:[16,24],cash:[0,15],hp:45},
  jogger:{spd:[38,48],cash:[0,10],hp:40},
  elder:{spd:[9,13],cash:[10,60],hp:30},
  beach:{spd:[12,18],cash:[0,20],hp:40},
  farmer:{spd:[14,20],cash:[5,30],hp:50},
  gang:{spd:[18,26],cash:[20,70],hp:80},
  guard:{spd:[20,26],cash:[20,60],hp:90},
  cop:{spd:[20,26],cash:[10,30],hp:100},
  swat:{spd:[22,28],cash:[0,0],hp:160},
  clerk:{spd:[0,0],cash:[0,0],hp:40},
};
const SHIRTS=['#e04040','#40a0e0','#e0e040','#40c060','#c060c0','#f08030','#f0f0f0','#606060','#30d0b0','#ff80c0','#8a6a3a','#2a2a6a'];
const SKINS=CC.skin,HAIRS=['#202020','#5a3a1a','#e0c060','#a03020','#888888','#3a2a1a'];
function randLook(type,r=Math.random){
  const P=a=>a[Math.floor(r()*a.length)];
  const o={skin:P(SKINS),hair:P(HAIRS),hairStyle:P(['short','short','long','bald','afro','mohawk']),shirt:P(SHIRTS),pants:P(['#203060','#2a2a2a','#5a4a30','#3a5a8a'])};
  if(type==='suit'){o.shirt='#f0f0f0';o.jacket=P(['#2a2a3a','#3a3a3a','#1a2a4a']);o.pants=o.jacket;o.tie=P(['#c02020','#2040a0']);o.bag=1;o.hairStyle='short';}
  if(type==='tourist'){o.shirt=P(['#e04080','#40c0e0','#f08030']);o.stripe='#f0e040';o.hat='cap';o.hatCol='#f0f0e0';o.glasses=1;}
  if(type==='grunge'){o.shirt=P(['#a03030','#3a5a3a','#3a3a8a']);o.stripe='#202020';o.hat=r()<0.5?'beanie':null;o.hatCol='#3a3a3a';o.hairStyle='long';}
  if(type==='jogger'){o.shirt=P(['#f0f040','#40f0a0','#f060a0']);o.pants='#e0e0e0';}
  if(type==='elder'){o.hair='#d0d0d0';o.hairStyle=P(['short','bald']);o.jacket=P(['#8a7a5a','#6a5a7a']);}
  if(type==='beach'){o.shirt=o.skin;o.pants=P(['#e04040','#3a6ad8','#f0d040']);o.glasses=1;}
  if(type==='farmer'){o.shirt='#3a6ad8';o.stripe=null;o.jacket=null;o.pants='#3a4a8a';o.hat='straw';}
  if(type==='gang'){o.shirt='#f08020';o.hat='bandana';o.hatCol='#f08020';o.pants='#2a2a2a';}
  if(type==='guard'){o.shirt='#f0f0f0';o.jacket='#1a1a1a';o.pants='#1a1a1a';o.tie='#1a1a1a';o.glasses=1;o.hairStyle='bald';}
  if(type==='cop'){o.shirt='#2848a8';o.pants='#101830';o.hat='cop';}
  if(type==='swat'){o.shirt='#2a2a30';o.jacket='#1a1a1e';o.pants='#1a1a1e';o.hat='helmet';}
  if(type==='clerk'){o.shirt='#30a050';o.hat='cap';o.hatCol='#30a050';}
  return o;
}
const PED_SPR={};
function pedSprites(type){
  if(!PED_SPR[type]){PED_SPR[type]=[];const r=rng(type.length*991+7);for(let i=0;i<(type==='cop'||type==='swat'||type==='clerk'?2:6);i++)PED_SPR[type].push(makePerson(randLook(type,r)));}
  return PED_SPR[type];
}
// contacts
const CONTACTS={
  MODEM:{name:'BIG MODEM',col:'#40c0ff',letter:'M',spot:'GARAGE',face:{skin:'#7a4a2a',hair:'#141414',hairStyle:'bald',facial:'beard',glasses:'shades',shirt:'#3a6ad8',jacket:'#2a2a2a'}},
  VHS:{name:'AUNTIE VHS',col:'#ff70c0',letter:'V',spot:'REWIND VIDEO',face:{skin:'#e0a878',hair:'#d03a7a',hairStyle:'big',glasses:'cat',shirt:'#f0e040',earrings:1}},
  TAMA:{name:'LIL TAMA',col:'#70ff70',letter:'T',spot:'TAMA',face:{skin:'#f0c8a0',hair:'#202020',hairStyle:'pigtails',glasses:'round',shirt:'#40c040'}},
  CHAD:{name:'CHAD DOTCOM',col:'#ffd020',face:{skin:'#f0c8a0',hair:'#e8c860',hairStyle:'slick',shirt:'#ff90c0',collar:'#ff90c0'}},
  DONUT:{name:'DET. DONUT',col:'#6080ff',face:{skin:'#e0a080',hair:'#5a3a1a',hairStyle:'short',facial:'mustache',hat:'cop',shirt:'#2848a8'}},
  MOM:{name:'MOM',col:'#ff9090',face:{skin:'#e0b090',hair:'#a0a0a0',hairStyle:'big',glasses:'round',shirt:'#c060c0',earrings:1}},
  PIZZA:{name:'PIZZA.NET',col:'#ff8030',face:{skin:'#d8a070',hair:'#202020',hairStyle:'short',hat:'cap',hatCol:'#e04020',shirt:'#e04020'}},
  CAB:{name:'DOWNTOWN CAB CO.',col:'#e8c020',face:{skin:'#c08050',hair:'#303030',hairStyle:'short',facial:'mustache',hat:'cap',hatCol:'#e8c020',shirt:'#202020'}},
  NARR:{name:'',col:'#c0c0c0'},
};
