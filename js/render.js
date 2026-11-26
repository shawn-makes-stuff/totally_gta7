'use strict';
// ============================================================ CAMERA
let camX=0,camY=0,camFX=0,camFY=0;
function updateCamera(dt){
  if(player.inside){camX=-Math.round((W-inter.w*T)/2);camY=-Math.round((H-inter.h*T)/2);return;}
  let tx=player.x,ty=player.y;
  if(player.car){tx+=player.car.vx*0.5;ty+=player.car.vy*0.5;}
  else if(player.aiming){tx+=(mouse.x-W/2)*0.3;ty+=(mouse.y-H/2)*0.3;}
  camFX+=(tx-camFX)*Math.min(1,dt*4);camFY+=(ty-camFY)*Math.min(1,dt*4);
  camX=Math.round(clamp(camFX-W/2,0,MP-W));camY=Math.round(clamp(camFY-H/2,0,MP-H));
}
const elevOffset=(x,y,z)=>({x:Math.round((x-camX-W/2)*z/400),y:Math.round((y-camY-H/2)*z/400)});

// ============================================================ PRIMITIVES
function drawSprite(img,x,y,a,sc=1,alpha=1){
  const sx=Math.round(x-camX),sy=Math.round(y-camY);if(sx<-40||sx>W+40||sy<-40||sy>H+40)return;
  cx.save();cx.translate(sx,sy);cx.rotate(Math.round(a/(PI/16))*(PI/16));if(sc!==1)cx.scale(sc,sc);if(alpha<1)cx.globalAlpha=alpha;
  cx.drawImage(img,-(img.width>>1),-(img.height>>1));cx.restore();
}
function personFrame(e,isPlayer){
  if(e.animal)return e.spr[(e.walk|0)%2];
  if(isPlayer){if(player.swim)return e.spr[8];if(player.punchT>0)return e.spr[4+player.punchSide];if((player.aiming||player.lastFire>0)&&player.w>=2)return e.spr[6];if(player.crouch)return e.spr[9];}
  else{if(e.punchT>0)return e.spr[4+e.punchSide];if(e.hostile&&e.wpn&&e.wpn!=='fists')return e.spr[6];if(e.lie)return e.spr[0];}
  return e.spr[(e.walk|0)%4];
}
function drawPerson(e,isPlayer,ox=0,oy=0,sc=1){
  const sx=Math.round(e.x-camX+ox),sy=Math.round(e.y-camY+oy);if(sx<-20||sx>W+20||sy<-20||sy>H+20)return;
  if(e.lie){cx.fillStyle=e.towel||(e.towel=pick(['#e04040','#3a6ad8','#f0d040','#40c060']));cx.fillRect(sx-7,sy-4,14,8);}
  const img=personFrame(e,isPlayer),a=isPlayer?player.a:e.a;
  cx.save();cx.translate(sx,sy);if(sc!==1)cx.scale(sc,sc);cx.rotate(Math.round(a/(PI/16))*(PI/16));
  cx.drawImage(img,-(img.width>>1),-(img.height>>1));
  const held=isPlayer?((player.aiming||player.lastFire>0||player.w===1)&&!player.swim?HELD[player.w]:null):(e.hostile&&e.wpn&&e.wpn!=='fists'?HELD[e.wpn==='smg'?3:2]:null);
  if(held)for(const [x,y,w,h,c] of held){cx.fillStyle=c;cx.fillRect(x-5,y-5,w,h);}
  cx.restore();
  if(!isPlayer&&e.witness>0&&(worldT*4|0)%2){cx.drawImage(ICONS.phone,sx+3,sy-14);}
  if(!isPlayer&&e.target&&!e.dead){const b=Math.round(Math.sin(worldT*6)*2);cx.fillStyle='#000';cx.fillRect(sx-3,sy-15+b,7,3);cx.fillStyle='#ff4040';cx.fillRect(sx-2,sy-14+b,5,1);cx.fillRect(sx-1,sy-13+b,3,1);}
}
function drawVeh(c){
  let ox=0,oy=0,sc=1;
  const flying=c.z>0&&!(c.roof&&c.z<=c.roof.z+0.5);
  if(c.z>0){const o=elevOffset(c.x,c.y,c.z);ox=o.x;oy=o.y;sc=1+c.z/400;}
  const sx=Math.round(c.x-camX+ox),sy=Math.round(c.y-camY+oy);if(sx<-50||sx>W+50||sy<-50||sy>H+50)return;
  const st=c.wreck?2:(c.hp<c.maxhp*0.5?1:0),img=carSprite(c.type,c.col,st);
  cx.save();cx.translate(sx,sy);cx.scale(sc,sc);cx.rotate(Math.round(c.a/(PI/16))*(PI/16));
  if(c.sink>0){cx.globalAlpha=clamp(c.sink/2.5,0.1,1);cx.scale(0.8+c.sink*0.08,0.8+c.sink*0.08);}
  cx.drawImage(img,-(img.width>>1),-(img.height>>1));
  const siren=!c.wreck&&(c.type==='ambulance'||c.type==='firetruck'||((c.type==='cop'||c.type==='swat'||c.type==='copbike'||c.type==='policeboat')&&(c.ai==='cop'||wanted.stars>0&&c.lights)));
  if(siren){const f=(worldT*8|0)%2,hw=c.d.W>>1;cx.fillStyle=f?'#ff2020':'#2848ff';cx.fillRect(-1,-hw+1,2,2);cx.fillStyle=f?'#2848ff':'#ff2020';cx.fillRect(-1,hw-3,2,2);}
  if(c.d.tank){cx.rotate(Math.round(((c.tur===undefined?c.a:c.tur)-c.a)/(PI/16))*(PI/16));cx.fillStyle='#000';cx.fillRect(-5,-4,10,8);cx.fillStyle=c.wreck?'#2a2622':shade(c.col,-0.1);cx.fillRect(-4,-3,8,6);cx.fillStyle=c.wreck?'#1a1a1a':'#3a4a1a';cx.fillRect(3,-1,11,2);cx.fillStyle=shade(c.col,0.25);cx.fillRect(-3,-3,6,1);}
  if(c.cls==='plane'&&!c.wreck){const pl=Math.abs(Math.sin(c.rot))*5+1;cx.fillStyle='rgba(30,30,30,0.8)';cx.fillRect((c.d.L>>1)-1,-pl,1,pl*2);}
  const seat=c.d.open||c.d.kart||c.d.golf||c.d.atv;
  if(seat&&(c===player.car||c.driver)&&!c.wreck){const look=c===player.car?charLook(player.char):null,sx2=c.d.kart?-1:c.d.atv?-1:-2;cx.fillStyle=look?look.shirt:'#606060';cx.fillRect(sx2-1,-2,4,4);cx.fillStyle=look?look.hair:'#303030';cx.fillRect(sx2,-1,3,3);}
  if(c.cls==='bike'&&(c===player.car||c.driver)){cx.fillStyle=c===player.car?charLook(player.char).shirt:'#606060';cx.fillRect(-2,-2,4,4);cx.fillStyle=c===player.car?charLook(player.char).hair:'#303030';cx.fillRect(-1,-1,3,3);}
  if(c.cls==='heli'){
    const r=c.rot;cx.rotate(r);cx.fillStyle='rgba(40,40,40,0.55)';cx.fillRect(-15,-1,30,2);cx.rotate(PI/2);cx.fillRect(-15,-1,30,2);
    if(c.driver||c===player.car){cx.fillStyle='rgba(120,120,120,0.18)';cx.beginPath();cx.arc(0,0,15,0,TAU);cx.fill();}
  }
  cx.restore();
}
function drawVehShadow(c){
  if(c.sink>0)return;
  const flying=c.z>2&&!(c.roof&&c.z<=c.roof.z+0.5);if(c.roof&&!flying)return;
  const off=flying?Math.min(14,2+c.z*0.12):2,img=c.cls==='heli'||c.cls==='boat'?null:carShadow(c.type);
  const sx=Math.round(c.x-camX+off),sy=Math.round(c.y-camY+off+1);if(sx<-50||sx>W+50||sy<-50||sy>H+50)return;
  cx.save();cx.translate(sx,sy);cx.rotate(Math.round(c.a/(PI/16))*(PI/16));
  if(img)cx.drawImage(img,-(img.width>>1),-(img.height>>1));
  else{cx.fillStyle='rgba(0,0,0,0.3)';cx.fillRect(-c.d.L/2,-c.d.W/2,c.d.L,c.d.W);}
  cx.restore();
}
function drawPickupAt(p,ox=0,oy=0){
  if(p.t>0)return;
  const x=Math.round(p.x-camX+ox),y=Math.round(p.y-camY+oy+Math.sin(worldT*4+p.x)*1.5);if(x<-14||x>W+14||y<-14||y>H+14)return;
  const ic=ICONS[PICK_ICON[p.kind]];if(!ic)return;
  if(p.kind!=='cash'&&p.kind!=='bag'){cx.fillStyle=p.kind==='secret'?'rgba(255,220,60,0.25)':p.kind==='mayhem'?'rgba(255,40,40,0.3)':'rgba(255,255,255,0.18)';cx.beginPath();cx.arc(x,y,8+Math.sin(worldT*5)*1.5,0,TAU);cx.fill();}
  cx.drawImage(ic,x-(ic.width>>1),y-(ic.height>>1));
}
function corona(x,y,col,r=10,label){
  const sx=Math.round(x-camX),sy=Math.round(y-camY);if(sx<-30||sx>W+30||sy<-40||sy>H+30)return;
  const p=Math.sin(worldT*4)*1.5;
  cx.globalAlpha=0.35;cx.fillStyle=col;cx.beginPath();cx.ellipse(sx,sy,r+p,(r+p)*0.6,0,0,TAU);cx.fill();
  cx.globalAlpha=0.18;cx.fillRect(sx-r*0.7,sy-26,r*1.4,26);cx.globalAlpha=1;
  cx.strokeStyle=col;cx.lineWidth=1;cx.beginPath();cx.ellipse(sx,sy,r+p,(r+p)*0.6,0,0,TAU);cx.stroke();
  if(label)text(label,sx-tw(label)/2,sy-36,col);
}
function chevron(x,y,col){const b=Math.round(Math.sin(worldT*6)*2),sx=Math.round(x),sy=Math.round(y)+b;cx.fillStyle='#000';cx.fillRect(sx-4,sy-17,9,4);cx.fillRect(sx-3,sy-13,7,3);cx.fillRect(sx-1,sy-10,3,2);cx.fillStyle=col;cx.fillRect(sx-3,sy-16,7,2);cx.fillRect(sx-2,sy-14,5,2);cx.fillRect(sx-1,sy-12,3,2);}

// ============================================================ BUILDINGS
function drawBuilding(b,night){
  // true perspective: every point p at height z is drawn at p+(p-centre)*z/400, so roofs, walls and
  // anything standing on a roof all line up exactly
  const hf=b.hf,X=sx=>sx+(sx-W/2)*hf,Y=sy=>sy+(sy-H/2)*hf;
  const x0=b.x-camX,y0=b.y-camY,x1=x0+b.w,y1=y0+b.h,rx0=X(x0),ry0=Y(y0),rx1=X(x1),ry1=Y(y1);
  const quad=(a,bb,c,d,e,f,g,h)=>{cx.beginPath();cx.moveTo(a,bb);cx.lineTo(c,d);cx.lineTo(e,f);cx.lineTo(g,h);cx.closePath();cx.fill();};
  const wl=night?shade(b.wall,-0.4):b.wall,wl2=night?shade(b.wall2,-0.4):b.wall2;
  const L=rx0>x0,R=rx1<x1,Tp=ry0>y0,Bt=ry1<y1;
  cx.fillStyle=wl;if(L)quad(x0,y0,rx0,ry0,rx0,ry1,x0,y1);if(R)quad(x1,y0,rx1,ry0,rx1,ry1,x1,y1);
  cx.fillStyle=wl2;if(Tp)quad(x0,y0,x1,y0,rx1,ry0,rx0,ry0);if(Bt)quad(x0,y1,x1,y1,rx1,ry1,rx0,ry1);
  if(b.lit&&b.floors>1){
    const fl=b.floors,litP=night?0.5:0.2;
    // vertical faces: base edge (xe, y0..y1) rises to roof edge (rxe, ry0..ry1)
    for(const [on,xe,rxe] of [[L,x0,rx0],[R,x1,rx1]]){if(!on||Math.abs(rxe-xe)<4)continue;const ww=Math.max(1,Math.floor(Math.abs(rxe-xe)/fl*0.5));
      for(let f=0;f<fl;f++){const v=(f+0.5)/fl;for(let u=5;u<b.h-4;u+=7){const t=u/b.h;cx.fillStyle=hash(b.seed,f*131+u+(xe===x0?0:5))<litP?b.lit:b.dark;
        cx.fillRect(Math.round(lerp(xe,rxe,v)-(rxe>xe?0:ww)),Math.round(lerp(y0+u,lerp(ry0,ry1,t),v)),ww,3);}}}
    for(const [on,ye,rye] of [[Tp,y0,ry0],[Bt,y1,ry1]]){if(!on||Math.abs(rye-ye)<4)continue;const hh=Math.max(1,Math.floor(Math.abs(rye-ye)/fl*0.5));
      for(let f=0;f<fl;f++){const v=(f+0.5)/fl;for(let u=5;u<b.w-4;u+=7){const t=u/b.w;cx.fillStyle=hash(b.seed,f*97+u+(ye===y0?7:3))<litP?b.lit:b.dark;
        cx.fillRect(Math.round(lerp(x0+u,lerp(rx0,rx1,t),v)),Math.round(lerp(ye,rye,v)-(rye>ye?0:hh)),3,hh);}}}
  }
  // fire-escape ladders on visible walls
  for(const s of b.stairsList||[]){
    const gx=s.x-camX,gy=s.y-camY,ex=s.side==='w'?x0:s.side==='e'?x1:gx,ey=s.side==='n'?y0:s.side==='s'?y1:gy;
    const vis=s.side==='w'?L:s.side==='e'?R:s.side==='n'?Tp:Bt;if(!vis)continue;
    const tx=X(ex),ty=Y(ey),dx=tx-ex,dy=ty-ey,len=Math.hypot(dx,dy)||1,px=-dy/len*3,py=dx/len*3;
    cx.strokeStyle='#2a2a2a';cx.lineWidth=1;cx.beginPath();cx.moveTo(ex+px,ey+py);cx.lineTo(tx+px,ty+py);cx.moveTo(ex-px,ey-py);cx.lineTo(tx-px,ty-py);cx.stroke();
    cx.strokeStyle='#9a9aa2';cx.beginPath();for(let i=1;i<len;i+=3){const k=i/len,mx=lerp(ex,tx,k),my=lerp(ey,ty,k);cx.moveTo(mx+px,my+py);cx.lineTo(mx-px,my-py);}cx.stroke();
  }
  cx.drawImage(b.roof,Math.round(rx0),Math.round(ry0),Math.round(rx1)-Math.round(rx0),Math.round(ry1)-Math.round(ry0));
  if(night){cx.fillStyle='rgba(0,0,30,0.25)';cx.fillRect(rx0,ry0,rx1-rx0,ry1-ry0);}
  // roof hatch where the ladder arrives
  for(const s of b.stairsList||[]){const hx=Math.round(X(s.rx-camX)),hy=Math.round(Y(s.ry-camY));cx.fillStyle='#2a2a2a';cx.fillRect(hx-5,hy-5,10,10);cx.fillStyle='#8a8a8a';for(let i=0;i<10;i+=2)cx.fillRect(hx-5,hy-5+i,10,1);
    if(player.roof===b&&Math.hypot(player.x-s.rx,player.y-s.ry)<40&&(worldT*3|0)%2){cx.strokeStyle='#ffd23a';cx.strokeRect(hx-7,hy-7,14,14);}}
  // things on this roof
  for(const p of pickups)if(p.roof===b){const o=elevOffset(p.x,p.y,b.z);drawPickupAt(p,o.x,o.y);}
  for(const c of cars)if(c.roof===b&&c.z<=b.z+0.5)drawVeh(c);
  if(player.roof===b&&!player.car){const o=elevOffset(player.x,player.y,b.z);drawPerson(player,true,o.x,o.y-(player.z-b.z),1+b.z/400);}
}

// ============================================================ LIGHTING
const [lightCv,lg]=mkCanvas(W,H);
const LIGHT=(()=>{const [c,g]=mkCanvas(64,64),gr=g.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(0.5,'rgba(255,255,255,0.6)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,64,64);return c;})();
function darkness(){const h=gameMin/60;let d=0;if(h>=19&&h<21)d=(h-19)/2;else if(h>=21||h<5)d=1;else if(h>=5&&h<7)d=1-(h-5)/2;return d*0.68;}
function drawLighting(){
  const dk=darkness();if(dk<0.02)return;
  lg.globalCompositeOperation='source-over';lg.clearRect(0,0,W,H);lg.fillStyle=`rgba(8,10,34,${dk})`;lg.fillRect(0,0,W,H);
  lg.globalCompositeOperation='destination-out';
  const L=(x,y,r,a=1)=>{const sx=x-camX,sy=y-camY;if(sx<-r||sx>W+r||sy<-r||sy>H+r)return;lg.globalAlpha=a;lg.drawImage(LIGHT,sx-r,sy-r,r*2,r*2);};
  for(const l of lamps)L(l.x+(l.side==='n'?0:0),l.y,26,0.8);
  for(const c of cars){
    if(c.wreck||c.sink>0)continue;
    if(c.lights||c===player.car||c.ai==='traffic'||c.ai==='cop'){
      const sx=c.x-camX,sy=c.y-camY;if(sx<-80||sx>W+80||sy<-80||sy>H+80)continue;
      lg.save();lg.translate(sx,sy);lg.rotate(c.a);lg.globalAlpha=0.9;lg.drawImage(LIGHT,c.d.L/2-4,-14,70,28);lg.restore();
    }
    if(c.ai==='copheli'||c.cls==='heli'&&c===mCar)L(c===mCar?c.x:player.x+Math.sin(worldT)*12,c===mCar?c.y:player.y+Math.cos(worldT*1.3)*12,30,0.9);
  }
  for(const p of parts)if(p.col==='#ff8020'||p.col==='#ffe040')L(p.x,p.y,10,0.4);
  for(const b of buildings){const sx=b.cx-camX,sy=b.cy-camY;if(b.lit&&sx>-80&&sx<W+80&&sy>-80&&sy<H+80&&b.floors>1)L(b.cx,b.cy+b.h/2+4,18,0.3);}
  if(!player.car&&!player.inside)L(player.x,player.y,22,0.5);
  lg.globalAlpha=1;lg.globalCompositeOperation='source-over';
  cx.drawImage(lightCv,0,0);
  cx.globalCompositeOperation='lighter';
  for(const l of lamps){const sx=l.x-camX,sy=l.y-camY;if(sx>-20&&sx<W+20&&sy>-20&&sy<H+20){cx.globalAlpha=0.25*dk;cx.drawImage(LIGHT,sx-14,sy-14,28,28);}}
  cx.globalAlpha=1;cx.globalCompositeOperation='source-over';
}
function drawRain(){
  if(weather.rain<0.05)return;
  cx.fillStyle=`rgba(40,50,80,${0.22*weather.rain})`;cx.fillRect(0,0,W,H);
  cx.fillStyle='rgba(180,200,255,0.5)';const n=Math.floor(140*weather.rain);
  for(let i=0;i<n;i++){const x=(hash(i,Math.floor(worldT*20))*W*1.2)|0,y=(hash(i+99,Math.floor(worldT*20))*H)|0;cx.fillRect(x,y,1,5);cx.fillRect(x-1,y+5,1,1);}
}

// ============================================================ WORLD
function drawWorld(){
  const sxo=shake?Math.round(rnd(-shake,shake)):0,syo=shake?Math.round(rnd(-shake,shake)):0,cX=camX,cY=camY;
  camX=clamp(camX+sxo,0,MP-W);camY=clamp(camY+syo,0,MP-H);
  const night=darkness()>0.35;
  drawGround();
  // water sparkle
  const t0=Math.floor(worldT*3);
  for(let ty=Math.floor(camY/T);ty<=Math.floor((camY+H)/T);ty++)for(let tx=Math.floor(camX/T);tx<=Math.floor((camX+W)/T);tx++){
    if(tAt(tx,ty)!==TWA)continue;const wi=idx(tx,ty);
    if(water[wi]===1&&coastD[wi]<=1){const ph=(worldT*1.5+tx*0.7+ty*0.3)%TAU,o=Math.round(Math.sin(ph)*3);cx.fillStyle='rgba(255,255,255,0.55)';cx.fillRect(tx*T-camX+4+o,ty*T-camY+5+o,6,1);}
    const h=hash(tx,ty,t0);if(h<0.25){cx.fillStyle=h<0.08?'#ffffff':'#5a8ae0';cx.fillRect(tx*T-camX+(h*1000|0)%14,ty*T-camY+(h*7000|0)%14,h<0.08?1:3,1);}
  }
  // decals
  for(const d of decals){if(!d||d.t<=0)continue;const x=d.x-camX,y=d.y-camY;if(x<-12||x>W+12||y<-12||y>H+12)continue;
    if(d.k==='skid'){cx.fillStyle='rgba(20,20,24,0.5)';cx.fillRect(Math.round(x),Math.round(y),1,1);}
    else{cx.fillStyle='rgba(10,10,10,0.45)';cx.beginPath();cx.arc(x,y,9,0,TAU);cx.fill();cx.fillStyle='rgba(10,10,10,0.3)';cx.beginPath();cx.arc(x+3,y-2,11,0,TAU);cx.fill();}}
  // ramps
  for(const r of ramps){const x=r.x-camX,y=r.y-camY;if(x<-20||x>W+20||y<-20||y>H+20)continue;
    cx.save();cx.translate(Math.round(x),Math.round(y));cx.rotate(r.a);cx.fillStyle='#5a5a62';cx.fillRect(-10,-8,20,16);cx.fillStyle='#c8c8c8';for(let i=-9;i<10;i+=4)cx.fillRect(i,-8,2,16);cx.fillStyle='#ffd020';cx.fillRect(8,-8,2,16);cx.restore();}
  // stairs (ground end)
  for(const s of stairs){const x=Math.round(s.x-camX),y=Math.round(s.y-camY);if(x<-12||x>W+12||y<-12||y>H+12)continue;cx.fillStyle='#4a4a50';cx.fillRect(x-5,y-5,10,10);cx.fillStyle='#8a8a90';for(let i=0;i<10;i+=3)cx.fillRect(x-5,y-5+i,10,1);}
  // doors
  for(const d of doors){const x=Math.round(d.x-camX),y=Math.round(d.y-camY);if(x<-12||x>W+12||y<-20||y>H+12)continue;cx.fillStyle='#3a2a1a';cx.fillRect(x-8,y-4,16,4);cx.fillStyle=(worldT*2|0)%2?'#ffd23a':'#c8a030';cx.fillRect(x-6,y-3,12,2);}
  // gas pumps
  for(const p of pumps){const x=p.x-camX,y=p.y-camY;cx.fillStyle='#c02020';cx.fillRect(x-3,y-4,6,8);cx.fillStyle='#f0f0f0';cx.fillRect(x-2,y-3,4,2);}
  // traffic lights
  drawTrafficLights();
  // markers
  if(!mission&&story.idx<STORY.length&&story.readyT<=0&&!STORY[story.idx].auto){const g=CONTACTS[STORY[story.idx].giver],p=spots[g.spot];corona(p.x,p.y,g.col,11,g.letter);}
  if(!mission){corona(spots.PIZZA.x,spots.PIZZA.y,'#ff8030',8,'P');for(const tr of TRIALS)corona(tr.x,tr.y,'#60f0f0',10,'TT');}
  const gt=guideTarget();
  if(gt&&!gt.d&&!gt.spr&&!gt.contact){
    const s=curStep();
    if(gt.roof&&player.roof===gt.roof){const o=elevOffset(gt.x,gt.y,gt.roof.z);corona(gt.x+o.x,gt.y+o.y,'#ffd23a',10);}
    else if(gt.cp&&s){const c=s.cps;corona(gt.x,gt.y,'#ffd23a',24,'CP '+(cpIdx+1));if(c[cpIdx+1])corona(rc(c[cpIdx+1][0]),rc(c[cpIdx+1][1]),'#806010',14);}
    else if(gt.kind===undefined)corona(gt.x,gt.y,gt===waypoint?'#d070ff':s&&s.pass?'#6ab0ff':'#ffd23a',11,gt.via==='stairs'?'LADDER':gt.via==='door'?'ENTER':null);
  }
  // ground layer
  for(const p of pickups)if(!p.roof&&!p.inside)drawPickupAt(p);
  for(const c of corpses)if(!c.inside)drawSprite(c.img,c.x,c.y,c.a);
  for(const p of peds)if(!p.dead)drawPerson(p,false);
  if(!player.car&&!player.roof&&!player.fall&&player.z<=7&&state!=='wasted')drawPerson(player,true,0,-player.z);
  if(state==='wasted'&&!player.car)drawSprite(player.spr[7],player.x,player.y,player.a);
  for(const c of cars)drawVehShadow(c);
  for(const c of cars)if(!(c.z>0)&&!c.roof)drawVeh(c);
  cx.fillStyle='#fff8a0';for(const b of proj){const eo=b.z>0&&b.k!=='g'?elevOffset(b.x,b.y,b.z):{x:0,y:0},x=Math.round(b.x-camX+eo.x),y=Math.round(b.y-camY+eo.y);if(b.k==='b'){cx.fillStyle='#fff8a0';cx.fillRect(x,y,1,1);cx.fillStyle='#c0a040';cx.fillRect(Math.round(x-b.vx*0.006),Math.round(y-b.vy*0.006),1,1);}else if(b.k==='g'){cx.fillStyle='#000';cx.fillRect(x-2,y-2-(b.z|0),4,4);cx.fillStyle='#3a7a3a';cx.fillRect(x-1,y-1-(b.z|0),2,2);}else if(b.k==='r'){cx.fillStyle='#c0c0c0';cx.fillRect(x-1,y-1,3,3);cx.fillStyle='#ff8020';cx.fillRect(x,y,1,1);}}
  for(const p of parts)if(!p.z){cx.fillStyle=p.col;cx.fillRect(Math.round(p.x-camX),Math.round(p.y-camY),p.sz,p.sz);}
  // buildings, far to near
  const ccx=camX+W/2,ccy=camY+H/2,vis=[];
  for(const b of buildings)if(!(b.x+b.w<camX-60||b.x>camX+W+60||b.y+b.h<camY-60||b.y>camY+H+60))vis.push(b);
  vis.sort((a,b)=>(Math.abs(b.cx-ccx)+Math.abs(b.cy-ccy))-(Math.abs(a.cx-ccx)+Math.abs(a.cy-ccy)));
  for(const b of vis)drawBuilding(b,night);
  // high things
  for(const c of cars)if(c.z>0&&!(c.roof&&c.z<=c.roof.z+0.5))drawVeh(c);
  for(const p of parts)if(p.z){const o=elevOffset(p.x,p.y,p.z);cx.fillStyle=p.col;cx.fillRect(Math.round(p.x-camX+o.x),Math.round(p.y-camY+o.y),p.sz,p.sz);}
  if(!player.car&&(player.fall||(!player.roof&&player.z>7))){
    const o=elevOffset(player.x,player.y,player.z),sc=1+player.z/400;
    cx.fillStyle='rgba(0,0,0,0.3)';cx.fillRect(Math.round(player.x-camX)-3,Math.round(player.y-camY)-2,6,4);
    drawPerson(player,true,o.x,o.y,sc);
    if(player.chuteOpen){const x=Math.round(player.x-camX+o.x),y=Math.round(player.y-camY+o.y)-14;cx.fillStyle='#e04040';cx.fillRect(x-12,y-4,24,6);cx.fillStyle='#f0f0f0';for(let i=-12;i<12;i+=6)cx.fillRect(x+i,y-4,3,6);cx.fillStyle='#606060';cx.fillRect(x-10,y+2,1,9);cx.fillRect(x+9,y+2,1,9);}
  }
  drawLighting();drawRain();
  // floating text + targets
  for(const f of floats)text(f.s,Math.round(f.x-camX-tw(f.s)/2),Math.round(f.y-camY),f.col);
  if(mission&&mTarget&&(mTarget.d||mTarget.spr)){const o=mTarget.z>0?elevOffset(mTarget.x,mTarget.y,mTarget.z):{x:0,y:0};chevron(mTarget.x-camX+o.x,mTarget.y-camY+o.y,mTarget.d?(curStep().type==='destroy'?'#ff4040':'#6ab0ff'):'#ff4040');}
  camX=cX;camY=cY;
}
function drawTrafficLights(){
  const k0x=Math.max(0,Math.floor(camX/T/CELL)),k1x=Math.min(NC,Math.ceil((camX+W)/T/CELL)),k0y=Math.max(0,Math.floor(camY/T/CELL)),k1y=Math.min(NC,Math.ceil((camY+H)/T/CELL));
  const COL={g:'#30ff60',y:'#ffd020',r:'#ff3030'};
  for(let ky=k0y;ky<=k1y;ky++)for(let kx=k0x;kx<=k1x;kx++){
    if(!hasLights(kx,ky))continue;
    const x0=kx*CELL*T-camX,y0=ky*CELL*T-camY,x1=x0+4*T,y1=y0+4*T,h=lightFor(kx,ky,true,worldT),v=lightFor(kx,ky,false,worldT);
    for(const [x,y,c] of [[x0-4,y0-4,v],[x1+1,y0-4,h],[x1+1,y1+1,v],[x0-4,y1+1,h]]){cx.fillStyle='#000000a0';cx.fillRect(x+1,y+1,4,4);cx.fillStyle='#1a1a1a';cx.fillRect(x,y,3,3);cx.fillStyle=COL[c];cx.fillRect(x+1,y+1,1,1);}
  }
}
function drawInteriorScene(){
  cx.fillStyle='#000';cx.fillRect(0,0,W,H);
  cx.drawImage(inter.img,-camX,-camY);
  text(inter.def.name,-camX,-camY-12,'#ffd23a');
  for(const p of pickups)if(p.inside===player.inside)drawPickupAt(p);
  for(const c of corpses)drawSprite(c.img,c.x,c.y,c.a);
  for(const p of peds)if(!p.dead)drawPerson(p,false);
  if(state!=='wasted')drawPerson(player,true);
  for(const b of proj){if(b.k==='b'){cx.fillStyle='#fff8a0';cx.fillRect(Math.round(b.x-camX),Math.round(b.y-camY),1,1);}}
  for(const p of parts){cx.fillStyle=p.col;cx.fillRect(Math.round(p.x-camX),Math.round(p.y-camY),p.sz,p.sz);}
  for(const f of floats)text(f.s,Math.round(f.x-camX-tw(f.s)/2),Math.round(f.y-camY),f.col);
  const tg=guideTarget();if(tg&&tg.x!==undefined&&(tg.inside===player.inside||tg.spr))corona(tg.x,tg.y,tg.exit?'#60f0f0':'#ffd23a',8,tg.exit?'EXIT':null);
}
