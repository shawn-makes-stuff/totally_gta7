'use strict';
// ============================================================ TILES
const TG=0,TRD=1,TSW=2,TBL=3,TWA=4,TTR=5,TBR=6,TAL=7,TLOT=8,TPATH=9,TDOCK=10,TSAND=11,TFIELD=12,TDIRT=13,TROCK=14,TPOOL=15,TRUN=16,TSNOW=17,TFENCE=18;
const N2=MT*MT;
const tiles=new Uint8Array(N2),rtype=new Uint8Array(N2),hgt=new Float32Array(N2),bmap=new Int16Array(N2);
const water=new Uint8Array(N2);      // 0 land, 1 ocean, 2 fresh (lake / river)
const coastD=new Uint8Array(N2);     // land: tiles to the ocean; ocean: tiles to land (capped)
const zoneT=new Uint8Array(N2);      // zone code per tile
const treeK=new Uint8Array(N2);      // tree kind for TTR tiles: 1 oak 2 pine 3 birch 4 palm
const inMap=(x,y)=>x>=0&&y>=0&&x<MT&&y<MT;
const idx=(x,y)=>y*MT+x;
const tAt=(x,y)=>inMap(x,y)?tiles[idx(x,y)]:TWA;
let insideT=null; // set while inside an interior: maps local coords to tile types
const tAtP=(x,y)=>insideT?insideT(x,y):tAt(Math.floor(x/T),Math.floor(y/T));
const setT=(x,y,v)=>{if(inMap(x,y))tiles[idx(x,y)]=v;};
const hT=(x,y)=>inMap(x,y)?hgt[idx(x,y)]:0;
const heightAt=(x,y)=>hT(Math.floor(x/T),Math.floor(y/T));
const isWater=t=>t===TWA||t===TPOOL;
const carSolid=t=>t===TBL||t===TTR||t===TROCK||t===TFENCE;
const footSolid=t=>t===TBL||t===TTR||t===TROCK||t===TFENCE;
const pedOk=t=>t===TSW||t===TG||t===TAL||t===TLOT||t===TPATH||t===TDOCK||t===TSAND||t===TDIRT||t===TSNOW;
const isRoadT=t=>t===TRD||t===TBR;
const offroadT=t=>t===TG||t===TSAND||t===TFIELD||t===TDIRT||t===TSNOW||t===TPATH;
const cell0=c=>c*CELL+4;

// ============================================================ NOISE
function vnoise(x,y,s){const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf);const a=hash(xi,yi,s),b=hash(xi+1,yi,s),c=hash(xi,yi+1,s),d=hash(xi+1,yi+1,s);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v;}
const fbm=(x,y,s)=>(vnoise(x,y,s)*0.5+vnoise(x*2,y*2,s+1)*0.25+vnoise(x*4,y*4,s+2)*0.125+vnoise(x*8,y*8,s+3)*0.0625)/0.9375;

// ============================================================ LAYOUT (tile coordinates)
// the layout was designed on a 292-tile map; everything scales with the real map size
const S=MT/292,sc=v=>Math.round(v*S);
const ICX=MT/2,ICY=MT/2;
const CITY={x:sc(100),y:sc(140),r:sc(58)};
const MOUNT={x:sc(200),y:sc(72)};
const LAKE={x:sc(236),y:sc(142),r:sc(13)};
const RIVER=[[192,96],[204,112],[214,122],[226,132],[236,142],[250,150],[262,156],[276,158],[300,160]].map(([x,y])=>[sc(x),sc(y)]);
const FX=4,FY=4,FORTB={x0:FX*CELL+4,y0:FY*CELL+4,x1:(FX+1)*CELL+15,y1:(FY+1)*CELL+15},FCX=(FORTB.x0+FORTB.x1)/2,FCY=(FORTB.y0+FORTB.y1)/2;  // inside the fence
const AX=15,AY=17,AIRB={x0:AX*CELL+4,y0:AY*CELL+4,x1:(AX+2)*CELL+15,y1:(AY+1)*CELL+15}; // airfield interior
const FARM={x:sc(206),y:sc(186),rx:sc(44),ry:sc(26)};
const ZN=['OCEAN','DOT-COM HEIGHTS','REWIND ROW','GRUNGE GARDENS','DIAL-UP DOCKS','BOOMBOX BEACH','WHISPERING PINES','MOUNT PIXEL','BEANIE COUNTY','PIXEL HILLS','PIXEL AIRFIELD','FORT PIXEL','LAKE TAMAGOTCHI'];
const ZKEY=['water','downtown','midtown','suburb','industrial','beach','forest','mountain','farm','country','airfield','fort','lake'];
const zoneAtP=(x,y)=>{const tx=Math.floor(x/T),ty=Math.floor(y/T);return inMap(tx,ty)?ZKEY[zoneT[idx(tx,ty)]]:'water';};
const district=(x,y)=>{const tx=Math.floor(x/T),ty=Math.floor(y/T);if(!inMap(tx,ty))return 'THE PIXEL SEA';const z=zoneT[idx(tx,ty)];if(z===12&&Math.hypot(tx-LAKE.x,ty-LAKE.y)>LAKE.r+3)return 'THE DIAL-UP RIVER';return z===0?'THE PIXEL SEA':ZN[z];};
const H_NAMES=['NORTH CAPE RD','SEAVIEW DR','GLACIER RD','MODEM AVE','FLOPPY ST','POG LANE','PAGER PKWY','MIXTAPE AVE','BEEPER BLVD','LAVA LAMP LN','SCRUNCHIE ST','BOOMBOX AVE','JELLY SHOE ST','RIVER RD','HAYBALE WAY','CORNROW RD','COUNTY LINE RD','RUNWAY RD','HANGAR RD','SOUTH SHORE DR','TIDEPOOL RD','SANDCASTLE ST','LIGHTHOUSE RD','PIER RD','SOUTH CAPE RD'];
const V_NAMES=['WEST CAPE RD','FORT RD','BUNKER RD','SURF ST','ROLLERBLADE RD','MAGIC EYE BLVD','SLAP BRACELET LN','PAYPHONE PL','DIAL TONE DR','WALKMAN WAY','FOOTHILL RD','FARM RD 9','TRACTOR TRAIL','MOUNTAIN RD','PINE RIDGE RD','ORCHARD LN','TURNIP TPK','SILO RD','EAST CAPE RD','DRIFTWOOD DR','GULL RD','CLIFFSIDE DR','SEAGRASS LN','BEACON RD','FAR EAST RD'];
function islandLand(tx,ty){
  const dx=tx-ICX,dy=ty-ICY,d=Math.hypot(dx,dy),th=Math.atan2(dy,dx);
  const R=(106+12*Math.sin(3*th+0.5)+8*Math.sin(5*th+1.7)+4*Math.sin(11*th+0.3)+(fbm(tx*0.034,ty*0.034,7)-0.5)*20)*S;
  if(d<R)return true;
  if(Math.hypot(tx-CITY.x,ty-CITY.y)<CITY.r+5+(fbm(tx*0.08,ty*0.08,9)-0.5)*8)return true;
  if(tx>=AIRB.x0-8&&tx<=AIRB.x1+8&&ty>=AIRB.y0-8&&ty<=AIRB.y1+9)return true;
  if(Math.hypot((tx-FCX)/1.1,ty-FCY)<sc(30)+(fbm(tx*0.1,ty*0.1,4)-0.5)*6)return true;
  return false;
}

// ============================================================ ROAD GRAPH
const SEG_H=[],SEG_V=[];for(let i=0;i<=NC;i++){SEG_H.push(new Uint8Array(NC));SEG_V.push(new Uint8Array(NC));}
const segH=(kx,ky)=>(ky<0||ky>NC||kx<0||kx>=NC)?0:SEG_H[ky][kx];
const segV=(kx,ky)=>(kx<0||kx>NC||ky<0||ky>=NC)?0:SEG_V[kx][ky];
const nodeOn=(kx,ky)=>!!(segH(kx,ky)||segH(kx-1,ky)||segV(kx,ky)||segV(kx,ky-1));
const rc=k=>(k*CELL+2)*T;
// lane offsets in tiles from road start, by road type and direction (0E 1S 2W 3N); inner lane first
const LANES={1:[[2.5,3.5],[1.5,0.5],[1.5,0.5],[2.5,3.5]],2:[[3],[1],[1],[3]]};
const DX=[1,0,-1,0],DY=[0,1,0,-1],DA=[0,PI/2,PI,-PI/2];
const hasLights=(kx,ky)=>{let n=0;if(segH(kx,ky)===1)n++;if(segH(kx-1,ky)===1)n++;if(segV(kx,ky)===1)n++;if(segV(kx,ky-1)===1)n++;return n>=3;};
// light cycle: 0..8 EW green, 8..10 EW yellow, 10..18 NS green, 18..20 NS yellow
function lightFor(kx,ky,horiz,t){const p=(t+hash(kx,ky,77)*20)%20;if(horiz)return p<8?'g':p<10?'y':'r';return p>=10&&p<18?'g':p>=18?'y':'r';}

// ============================================================ WORLD DATA
const buildings=[],spots={},doors=[],stairs=[],lamps=[],ramps=[],vehSpawns=[],decor=[],secrets=[],skulls=[],roofLoot=[],trees=[],lotsList=[],pumps=[],weaponSpots=[],cityCells=[],farmCells=[];
let signPos=null;
function pick2(r,a){return a[Math.floor(r()*a.length)];}
function addBuilding(tx,ty,tW,tH,o,r){
  for(let j=0;j<tH;j++)for(let i=0;i<tW;i++){setT(tx+i,ty+j,TBL);if(inMap(tx+i,ty+j)){bmap[idx(tx+i,ty+j)]=buildings.length+1;treeK[idx(tx+i,ty+j)]=0;}}
  const w=tW*T,h=tH*T,style=o.style||'flat',col=o.col;
  const b={x:tx*T,y:ty*T,w,h,cx:tx*T+w/2,cy:ty*T+h/2,hf:o.hf,z:o.hf*400,style,label:o.label||null,id:o.id||null,col,seed:Math.floor(r()*1e6)};
  if(style==='glass'){b.wall='#24323e';b.wall2='#30424f';b.lit='#a8d8f0';b.dark='#1a2838';}
  else if(style==='pitched'||style==='barn'){const sid=style==='barn'?'#a83a2a':pick2(r,['#d8c8a8','#a8c0d0','#c8a8a8','#b8d0a8','#e0e0d0','#d0b8e0']);b.wall=shade(sid,-0.3);b.wall2=shade(sid,-0.12);b.lit='#f0e0a0';b.dark='#3a3030';}
  else if(style==='container'){b.wall=shade(col,-0.4);b.wall2=shade(col,-0.25);b.lit=null;}
  else{b.wall=shade(col,-0.55);b.wall2=shade(col,-0.35);b.lit='#f0d880';b.dark='#283038';}
  b.floors=['pitched','barn','container','silo','dome'].includes(style)?1:Math.max(2,Math.round(o.hf*45));
  b.roof=makeRoof(w,h,b,r);
  buildings.push(b);return b;
}
function makeRoof(w,h,b,r){
  const [c,g]=mkCanvas(w,h),col=b.col,F=(cl,x,y,ww=1,hh=1)=>{g.fillStyle=cl;g.fillRect(x,y,ww,hh);};
  const st=b.style;
  if(st==='pitched'||st==='barn'){
    const horiz=w>=h,lt=shade(col,0.12),dk=shade(col,-0.28);
    F(shade(col,-0.5),0,0,w,h);
    if(horiz){F(lt,1,1,w-2,(h>>1)-1);F(dk,1,h>>1,w-2,(h>>1)-1);for(let y=3;y<h-1;y+=3)F(shade(col,y<h/2?-0.1:-0.38),1,y,w-2,1);for(let y=3;y<h-1;y+=3)for(let x=1+(y%2)*2;x<w-1;x+=4)F(shade(col,y<h/2?-0.05:-0.4),x,y-1,1,1);F(shade(col,0.35),1,(h>>1)-1,w-2,1);}
    else{F(lt,1,1,(w>>1)-1,h-2);F(dk,w>>1,1,(w>>1)-1,h-2);for(let x=3;x<w-1;x+=3)F(shade(col,x<w/2?-0.1:-0.38),x,1,1,h-2);F(shade(col,0.35),(w>>1)-1,1,1,h-2);}
    if(st==='barn'){F('#f0f0f0',1,1,w-2,1);F('#f0f0f0',1,h-2,w-2,1);F('#f0f0f0',1,1,1,h-2);F('#f0f0f0',w-2,1,1,h-2);}
    else if(r()<0.7){const x=4+Math.floor(r()*(w-12)),y=3+Math.floor(r()*(h-10));F('#7a3a2a',x,y,5,5);F('#1a1a1a',x+1,y+1,3,3);}
    return c;
  }
  if(st==='container'){F(shade(col,-0.4),0,0,w,h);F(col,1,1,w-2,h-2);for(let x=2;x<w-2;x+=2)F(shade(col,-0.18),x,1,1,h-2);F('#ffffff',3,(h>>1)-1,Math.min(10,w-6),2);return c;}
  if(st==='silo'){const rr=Math.min(w,h)/2|0;disc(g,w>>1,h>>1,rr-1,'#5a5a5a');disc(g,w>>1,h>>1,rr-2,'#b8b8b8');disc(g,w>>1,h>>1,4,'#8a8a8a');disc(g,(w>>1)-3,(h>>1)-3,2,'#e0e0e0');return c;}
  if(st==='dome'){F('#4a4a50',0,0,w,h);F('#9a9aa2',1,1,w-2,h-2);disc(g,w>>1,h>>1,Math.min(w,h)/2-3|0,'#e8e8f0');disc(g,(w>>1)-4,(h>>1)-4,5,'#ffffff');F('#2a2a3a',(w>>1)-2,4,4,h>>1);return c;}
  if(st==='glass'){
    F('#101a24',0,0,w,h);F('#3e5a78',1,1,w-2,h-2);
    for(let y=1;y<h-1;y+=6)F('#2e4660',1,y,w-2,1);for(let x=1;x<w-1;x+=6)F('#2e4660',x,1,1,h-2);
    for(let i=0;i<w*h/60;i++){const x=1+Math.floor(r()*((w-2)/6))*6+1,y=1+Math.floor(r()*((h-2)/6))*6+1;F('#5a7a9a',x,y,5,5);}
    for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++)if((x+y)%29<3&&(x%6)&&(y%6))F('#7a9ab8',x,y,1,1);
    if(b.hf>0.17&&w>=48&&h>=48){disc(g,w>>1,h>>1,13,'#d8c020');disc(g,w>>1,h>>1,11,'#2a2a3a');text('H',(w>>1)-4,(h>>1)-6,'#d8c020',2,null,g);}
    else{F('#8a9aa8',(w>>1)-5,(h>>1)-4,10,8);F('#5a6a78',(w>>1)-4,(h>>1)-3,8,6);}
  }else{
    F(shade(col,-0.55),0,0,w,h);F(shade(col,0.15),1,1,w-2,h-2);F(col,3,3,w-6,h-6);F(shade(col,-0.25),3,3,w-6,1);F(shade(col,-0.25),3,3,1,h-6);
    for(let i=0;i<w*h/9;i++)F(shade(col,(r()-0.5)*0.2),3+Math.floor(r()*(w-6)),3+Math.floor(r()*(h-6)));
    for(let i=0;i<w*h/1200;i++){const x=4+Math.floor(r()*(w-14)),y=4+Math.floor(r()*(h-12));F(shade(col,-0.18),x,y,6+Math.floor(r()*6),3+Math.floor(r()*4));}
    const n=b.label?0:1+Math.floor(r()*4);
    for(let k=0;k<n;k++){
      const t=r(),bw=6+Math.floor(r()*6),bh=5+Math.floor(r()*5),x=4+Math.floor(r()*Math.max(1,w-bw-8)),y=4+Math.floor(r()*Math.max(1,h-bh-8));
      if(t<0.4){F('#00000055',x+1,y+1,bw,bh);F('#686c70',x,y,bw,bh);F('#b4b8bc',x,y,bw-1,bh-1);F('#8e9296',x+1,y+1,bw-3,bh-3);for(let i=x+2;i<x+bw-2;i+=2)F('#7a7e82',i,y+1,1,bh-3);disc(g,x+(bw>>1),y+(bh>>1),1,'#2a2a2a');}
      else if(t<0.55){disc(g,x+3,y+3,2,'#4a4a4a');disc(g,x+3,y+3,1,'#1a1a1a');}
      else if(t<0.7){F('#183850',x,y,bw,bh);F('#4a88b8',x+1,y+1,bw-2,1);F('#2a5878',x+1,y+bh-2,bw-2,1);}
      else if(t<0.85&&b.hf>0.08){disc(g,x+5,y+6,5,'#00000055');disc(g,x+4,y+5,5,'#6a4a2a');disc(g,x+4,y+5,4,'#8a6a3a');disc(g,x+4,y+5,2,'#5a3a1a');}
      else{F(shade(col,-0.1),x,y,8,7);F(shade(col,-0.45),x,y+6,8,1);F('#2a1a10',x+2,y+5,3,2);}
    }
  }
  if(b.label){
    const L=b.label;
    if(L==='HOSPITAL'){F('#d02020',(w>>1)-3,8,6,18);F('#d02020',(w>>1)-9,14,18,6);}
    if(L==='POLICE'){disc(g,w-22,22,13,'#d8c020');disc(g,w-22,22,11,'#2a2a3a');text('H',w-26,16,'#d8c020',2,null,g);}
    if(L==='REWIND VIDEO'){F('#111',(w>>1)-14,8,28,16);disc(g,(w>>1)-7,16,4,'#ddd');disc(g,(w>>1)+7,16,4,'#ddd');}
    if(L==='PIZZA.NET'){disc(g,w>>1,18,10,'#e8c060');disc(g,w>>1,18,8,'#e04020');for(let i=0;i<6;i++)disc(g,(w>>1)+Math.round(Math.cos(i)*5),18+Math.round(Math.sin(i)*5),1,'#f0e0a0');}
    if(L==='SCOOPS'){disc(g,w>>1,14,6,'#ff80b0');F('#d8a050',(w>>1)-3,20,7,3);F('#d8a050',(w>>1)-1,23,3,4);}
    let sc=3;while(sc>1&&tw(L,sc)>w-10)sc--;
    if(tw(L,sc)<=w-4)text(L,Math.round((w-tw(L,sc))/2),h-12-7*sc,'#fff',sc,'#000',g);
  }
  return c;
}
function subdivide(x,y,w,h,d,r,zone){
  const maxD=zone==='downtown'?2:3;
  if(d<maxD&&(w>=7||h>=7)&&r()<0.85){
    if(w>=h){const s=3+Math.floor(r()*(w-6));subdivide(x,y,s,h,d+1,r,zone);for(let j=0;j<h;j++)setT(x+s,y+j,TAL);subdivide(x+s+1,y,w-s-1,h,d+1,r,zone);}
    else{const s=3+Math.floor(r()*(h-6));subdivide(x,y,w,s,d+1,r,zone);for(let i=0;i<w;i++)setT(x+i,y+s,TAL);subdivide(x,y+s+1,w,h-s-1,d+1,r,zone);}
    return;
  }
  if(zone==='downtown'){const glass=r()<0.55;addBuilding(x,y,w,h,{hf:0.12+r()*0.11,style:glass?'glass':'flat',col:glass?'#3e5a78':pick2(r,['#8c8c7c','#6c7c94','#9c9c9c','#7a6a5a','#5a6a7a'])},r);}
  else if(zone==='industrial'){if(w*h<=12&&r()<0.6)addBuilding(x,y,w,h,{hf:0.03,style:'container',col:pick2(r,['#c04030','#3060a0','#30a060','#d0a020','#a04080'])},r);else addBuilding(x,y,w,h,{hf:0.04+r()*0.03,style:'flat',col:pick2(r,['#7a7a6a','#6a6a72','#8a7a5a','#5a6a5a'])},r);}
  else addBuilding(x,y,w,h,{hf:0.05+r()*0.08,style:'flat',col:pick2(r,['#a05040','#8c8c7c','#6c7c94','#b09060','#7c6c8c','#5c8c7c','#a07c5c','#9c9c9c','#b0a080'])},r);
}

// ============================================================ TERRAIN HELPERS
function distToPolyline(px,py,pts){let best=1e9;for(let i=0;i<pts.length-1;i++){const [ax,ay]=pts[i],[bx,by]=pts[i+1],dx=bx-ax,dy=by-ay,t=clamp(((px-ax)*dx+(py-ay)*dy)/(dx*dx+dy*dy),0,1);best=Math.min(best,Math.hypot(px-ax-dx*t,py-ay-dy*t));}return best;}
function bfsDist(fromMask,cap){
  const out=new Uint8Array(N2).fill(cap),q=new Int32Array(N2);let qh=0,qt=0;
  for(let i=0;i<N2;i++)if(fromMask(i)){out[i]=0;q[qt++]=i;}
  while(qh<qt){const i=q[qh++],d=out[i];if(d>=cap-1)continue;const x=i%MT,y=(i/MT)|0;
    if(x+1<MT&&out[i+1]>d+1){out[i+1]=d+1;q[qt++]=i+1;}if(x>0&&out[i-1]>d+1){out[i-1]=d+1;q[qt++]=i-1;}
    if(y+1<MT&&out[i+MT]>d+1){out[i+MT]=d+1;q[qt++]=i+MT;}if(y>0&&out[i-MT]>d+1){out[i-MT]=d+1;q[qt++]=i-MT;}}
  return out;
}
const fieldKind=(tx,ty)=>Math.floor(hash(Math.floor((tx+fbm(tx*0.05,ty*0.05,21)*16)/11),Math.floor((ty+fbm(tx*0.05,ty*0.05,22)*16)/9),23)*5);
const inFort=(tx,ty)=>tx>=FORTB.x0&&tx<=FORTB.x1&&ty>=FORTB.y0&&ty<=FORTB.y1;
const inAir=(tx,ty)=>tx>=AIRB.x0&&tx<=AIRB.x1&&ty>=AIRB.y0&&ty<=AIRB.y1;
const landAt=(x,y)=>{const t=tAtP(x,y);return !footSolid(t)&&!isWater(t);};

// ============================================================ GENERATION
function genWorld(){
  const r=rng(1996);
  // ---- land, lake, river
  for(let ty=0;ty<MT;ty++)for(let tx=0;tx<MT;tx++){
    const i=idx(tx,ty);
    if(!islandLand(tx,ty)){water[i]=1;continue;}
    if(Math.hypot(tx-LAKE.x,ty-LAKE.y)<LAKE.r+(fbm(tx*0.15,ty*0.15,31)-0.5)*9)water[i]=2;
    else if(distToPolyline(tx,ty,RIVER)<2.2+Math.sin(tx*0.15)*0.8&&Math.hypot(tx-CITY.x,ty-CITY.y)>CITY.r+8)water[i]=2;
  }
  const dLand=bfsDist(i=>water[i]!==1,40),dOcean=bfsDist(i=>water[i]===1,40),dFresh=bfsDist(i=>water[i]===2,40);
  for(let i=0;i<N2;i++)coastD[i]=water[i]===1?dLand[i]:dOcean[i];
  // ---- heights
  for(let ty=0;ty<MT;ty++)for(let tx=0;tx<MT;tx++){
    const i=idx(tx,ty);if(water[i]){hgt[i]=0;continue;}
    const dm=Math.hypot((tx-MOUNT.x)/1.2,ty-MOUNT.y),wm=sc(36);
    let h=175*Math.exp(-(dm*dm)/(wm*wm))*(0.7+0.6*fbm(tx*0.04,ty*0.04,3));
    h+=60*Math.exp(-(((tx-sc(160))**2+(ty-sc(52))**2)/(sc(18)**2)));
    h+=22*fbm(tx*0.025,ty*0.025,5);
    const dc=Math.hypot(tx-CITY.x,ty-CITY.y);h*=clamp((dc-CITY.r)/18,0,1);
    if(inAir(tx,ty)||Math.hypot(tx-FCX,ty-FCY)<sc(34))h*=0.1;
    h*=clamp(coastD[i]/7,0,1)*clamp((dFresh[i]-1)/8,0,1);
    hgt[i]=h;
  }
  // ---- city cells (whole cell on land)
  for(let cy=0;cy<NC;cy++)for(let cxl=0;cxl<NC;cxl++){
    const ccx=cxl*CELL+10,ccy=cy*CELL+10,d=Math.hypot(ccx-CITY.x,ccy-CITY.y);if(d>CITY.r-4)continue;
    let ok=true;for(let j=-4;j<12&&ok;j++)for(let i=-4;i<12;i++)if(water[idx(cell0(cxl)+i,cell0(cy)+j)]){ok=false;break;}
    if(!ok)continue;
    let near=40;for(let j=0;j<12;j+=3)for(let i=0;i<12;i+=3)near=Math.min(near,coastD[idx(cell0(cxl)+i,cell0(cy)+j)]);
    const sub=d<sc(25)?'downtown':d<sc(42)?'midtown':(ccy>CITY.y+sc(10)&&near<24?'industrial':'suburb');
    cityCells.push({cx:cxl,cy,sub,d});
  }
  const cityAt={};for(const c of cityCells)cityAt[c.cx+','+c.cy]=c;
  // ---- zones per tile
  for(let ty=0;ty<MT;ty++)for(let tx=0;tx<MT;tx++){
    const i=idx(tx,ty);let z;
    if(water[i]===1)z=0;else if(water[i]===2)z=12;
    else if(inFort(tx,ty))z=11;
    else if(inAir(tx,ty))z=10;
    else{const c=cityAt[Math.floor(tx/CELL)+','+Math.floor(ty/CELL)];
      if(c)z={downtown:1,midtown:2,suburb:3,industrial:4}[c.sub];
      else if(hgt[i]>50)z=7;else if(coastD[i]<=6)z=5;
      else if(((tx-FARM.x)/FARM.rx)**2+((ty-FARM.y)/FARM.ry)**2<1)z=8;
      else if(fbm(tx*0.03,ty*0.03,11)>0.47||Math.hypot(tx-LAKE.x,ty-LAKE.y)<LAKE.r+16)z=6;else z=9;}
    zoneT[i]=z;
  }
  // ---- base terrain + nature
  for(let ty=0;ty<MT;ty++)for(let tx=0;tx<MT;tx++){
    const i=idx(tx,ty),z=zoneT[i];let v=TG;
    if(water[i])v=TWA;
    else if(z===11)v=TDIRT;
    else if(z===10||(z>=1&&z<=4))v=TG;
    else{
      const h=hgt[i],sl=Math.hypot(hT(tx+1,ty)-hT(tx-1,ty),hT(tx,ty+1)-hT(tx,ty-1)),hr=hash(tx,ty,8);
      if(coastD[i]<=3&&h>25)v=TROCK;
      else if(sl>14&&hash(tx,ty,9)<0.85)v=TROCK;
      else if(h>150)v=TSNOW;
      else if(z===7){v=h>85?TDIRT:TG;if(hr<0.26&&h<115){v=TTR;treeK[i]=2;}}
      else if(z===5){v=coastD[i]<=4||hash(tx,ty,12)<0.6?TSAND:TG;if(coastD[i]>=2&&coastD[i]<=5&&hr<0.05){v=TTR;treeK[i]=4;}}
      else if(z===8){v=TFIELD;const k=fieldKind(tx,ty);if(k!==fieldKind(tx+1,ty)||k!==fieldKind(tx,ty+1)){v=TG;if(hr<0.18){v=TTR;treeK[i]=1;}}}
      else if(z===6){const dens=0.32+fbm(tx*0.08,ty*0.08,13)*0.3;if(hr<dens){v=TTR;treeK[i]=h>40?2:hash(tx,ty,14)<0.25?3:hash(tx,ty,15)<0.3?2:1;}}
      else if(hr<0.035){v=TTR;treeK[i]=hash(tx,ty,14)<0.3?3:1;}
    }
    tiles[i]=v;
  }
  // ---- roads: city grid + sparse rural grid, validated against water, then keep the largest connected network
  const SH=(kx,ky,t)=>{if(ky<0||ky>NC||kx<0||kx>=NC)return;if(SEG_H[ky][kx]!==1)SEG_H[ky][kx]=t;},SV=(kx,ky,t)=>{if(kx<0||kx>NC||ky<0||ky>=NC)return;if(SEG_V[kx][ky]!==1)SEG_V[kx][ky]=t;};
  for(const c of cityCells){const t=c.sub==='downtown'||c.sub==='midtown'?1:2;SH(c.cx,c.cy,t);SH(c.cx,c.cy+1,t);SV(c.cx,c.cy,t);SV(c.cx+1,c.cy,t);}
  for(let cy=FY;cy<=FY+1;cy++)for(let cxl=FX;cxl<=FX+1;cxl++){SH(cxl,cy,2);SH(cxl,cy+1,2);SV(cxl,cy,2);SV(cxl+1,cy,2);}
  for(let kx=AX;kx<=AX+2;kx++){SH(kx,AY,2);SH(kx,AY+2,2);}for(let ky=AY;ky<=AY+1;ky++){SV(AX,ky,2);SV(AX+3,ky,2);}
  const RROWS=[...Array(NC+1).keys()].filter(k=>k%3===2),RCOLS=[...Array(NC+1).keys()].filter(k=>k%3===0&&k>0);
  for(const ky of RROWS)for(let kx=0;kx<NC;kx++)SH(kx,ky,2);
  for(const kx of RCOLS)for(let ky=0;ky<NC;ky++)SV(kx,ky,2);
  const segOK=(h,kx,ky)=>{
    let fresh=0;
    for(let k=0;k<CELL+4;k++)for(const o of [0,1,2,3]){
      const tx=h?kx*CELL+k:kx*CELL+o,ty=h?ky*CELL+o:ky*CELL+k;if(!inMap(tx,ty))return false;const w=water[idx(tx,ty)];
      if(w===1)return false;if(w===2&&(o===1))fresh++;if(inAir(tx,ty))return false;
      if(inFort(tx,ty)&&tx%CELL>=4&&ty%CELL>=4)return false;
    }
    return fresh<=20;
  };
  for(let ky=0;ky<=NC;ky++)for(let kx=0;kx<NC;kx++)if(SEG_H[ky][kx]&&!segOK(true,kx,ky))SEG_H[ky][kx]=0;
  for(let kx=0;kx<=NC;kx++)for(let ky=0;ky<NC;ky++)if(SEG_V[kx][ky]&&!segOK(false,kx,ky))SEG_V[kx][ky]=0;
  {const comp=new Int16Array(NN*NN).fill(-1);let best=-1,bestN=0,id=0;
    for(let ky=0;ky<=NC;ky++)for(let kx=0;kx<=NC;kx++){if(comp[nid(kx,ky)]>=0||!nodeOn(kx,ky))continue;let n=0;const st=[[kx,ky]];comp[nid(kx,ky)]=id;
      while(st.length){const [x,y]=st.pop();n++;for(const [a,b] of nbrs(x,y)){const k=nid(a,b);if(comp[k]<0){comp[k]=id;st.push([a,b]);}}}
      if(n>bestN){bestN=n;best=id;}id++;}
    for(let ky=0;ky<=NC;ky++)for(let kx=0;kx<NC;kx++)if(SEG_H[ky][kx]&&comp[nid(kx,ky)]!==best)SEG_H[ky][kx]=0;
    for(let kx=0;kx<=NC;kx++)for(let ky=0;ky<NC;ky++)if(SEG_V[kx][ky]&&comp[nid(kx,ky)]!==best)SEG_V[kx][ky]=0;}
  const road=(x,y,t)=>{if(!inMap(x,y))return;const i=idx(x,y);tiles[i]=water[i]?TBR:TRD;treeK[i]=0;if(!rtype[i]||t===1)rtype[i]=t;};
  for(let ky=0;ky<=NC;ky++)for(let kx=0;kx<NC;kx++){const t=segH(kx,ky);if(t)for(let x=kx*CELL;x<(kx+1)*CELL+4;x++)for(let y=ky*CELL;y<ky*CELL+4;y++)road(x,y,t);}
  for(let kx=0;kx<=NC;kx++)for(let ky=0;ky<NC;ky++){const t=segV(kx,ky);if(t)for(let y=ky*CELL;y<(ky+1)*CELL+4;y++)for(let x=kx*CELL;x<kx*CELL+4;x++)road(x,y,t);}
  // clear trees/rock right next to the asphalt
  for(let ty=1;ty<MT-1;ty++)for(let tx=1;tx<MT-1;tx++){const i=idx(tx,ty);if(tiles[i]!==TTR&&tiles[i]!==TROCK)continue;
    if(isRoadT(tAt(tx+1,ty))||isRoadT(tAt(tx-1,ty))||isRoadT(tAt(tx,ty+1))||isRoadT(tAt(tx,ty-1))){tiles[i]=zoneT[i]===7?TDIRT:zoneT[i]===5?TSAND:TG;treeK[i]=0;}}
  // ---- city blocks + specials
  const SPEC={downtown:[['BANK','FIRST PIXEL BANK','#8a8a70',0.16,'bank'],['HQ','DOTCOM HQ','#3e5a78',0.26,'hq','glass'],['MART1','ROUND-THE-CLOCK','#30a050',0.07,'mart']],
    midtown:[['POLICE','POLICE','#304880',0.12],['HOSPITAL','HOSPITAL','#d8d8d8',0.13],['REWIND VIDEO','REWIND VIDEO','#b02878',0.08],['GARAGE','GARAGE','#7a5a3a',0.07],['BOOM DEPOT','BOOM DEPOT','#6a6a30',0.08,'guns'],['PIXEL CUSTOMS','PIXEL CUSTOMS','#2a7a8a',0.07],['THRIFT SHOP','THRIFT SHOP','#c07a30',0.08,'clothes'],['SCOOPS','SCOOPS','#e890b8',0.07],['ARCADE','PIXEL ARCADE','#7a2a9a',0.08]],
    suburb:[['MOTEL','NO-TELL MOTEL','#8a6aa0',0.07,'motel'],['PIZZA','PIZZA.NET','#c85a18',0.07],['MART2','ROUND-THE-CLOCK','#30a050',0.06,'mart']]};
  const role={};
  const bySub=s=>cityCells.filter(c=>c.sub===s).sort((a,b)=>Math.atan2(a.cy*CELL-CITY.y,a.cx*CELL-CITY.x)-Math.atan2(b.cy*CELL-CITY.y,b.cx*CELL-CITY.x));
  const assign=(list,specs,extra)=>{const n=specs.length+extra.length,step=list.length/n;if(list.length<n)throw new Error('not enough city cells for '+specs.map(s=>s[0]).join(','));
    let k=0;for(const s of specs){const c=list[Math.floor(k*step)];role[c.cx+','+c.cy]={spec:s};k++;}
    for(const e of extra){const c=list[Math.floor(k*step)];if(!role[c.cx+','+c.cy])role[c.cx+','+c.cy]={kind:e};k++;}};
  assign(bySub('downtown'),SPEC.downtown,['lot']);
  assign(bySub('midtown'),SPEC.midtown,['park','lot','park']);
  assign(bySub('suburb'),SPEC.suburb,['park']);
  for(const c of cityCells){
    const x0=cell0(c.cx),y0=cell0(c.cy),R=role[c.cx+','+c.cy];
    for(let j=0;j<12;j++)for(let i=0;i<12;i++){setT(x0+i,y0+j,(i===0||j===0||i===11||j===11)?TSW:TG);treeK[idx(x0+i,y0+j)]=0;}
    if(R&&R.spec)placeSpecial(x0,y0,R.spec,r);
    else if(R&&R.kind==='park'){for(let j=1;j<=10;j++)for(let i=1;i<=10;i++){if(i===5||i===6||j===5||j===6)setT(x0+i,y0+j,TPATH);else if(hash(x0+i,y0+j,33)<0.22){setT(x0+i,y0+j,TTR);treeK[idx(x0+i,y0+j)]=hash(x0+i,y0+j,34)<0.3?3:1;}}
      for(let k=0;k<4;k++)decor.push({k:'bench',x:(x0+5)*T+(k<2?-8:40),y:(y0+3+k*2)*T});weaponSpots.push({x:(x0+6)*T,y:(y0+6)*T,kind:'smg'});}
    else if(R&&R.kind==='lot'){for(let j=1;j<=10;j++)for(let i=1;i<=10;i++)setT(x0+i,y0+j,TLOT);lotsList.push({x0:x0+1,y0:y0+1});
      for(let i=1;i<=10;i++)for(const row of [3,8])if(r()<0.55)vehSpawns.push({x:(x0+i)*T+8,y:(y0+row)*T,a:PI/2,type:null});
      if(!spots.GOLD)spots.GOLD={x:(x0+6)*T,y:(y0+5)*T+8};}
    else if(c.sub==='suburb'){
      for(let q=0;q<4;q++){
        const qx=x0+1+(q%2)*5+(q%2),qy=y0+1+(q>>1)*5+(q>>1);
        for(let j=0;j<5;j++)setT(x0+5,qy+j,TAL);if(q===0)for(let i=0;i<10;i++)setT(x0+1+i,y0+6,TAL);
        addBuilding(qx,qy,3,3,{hf:0.04+r()*0.02,style:'pitched',col:pick2(r,['#a04030','#7a4a3a','#506070','#8a6a40','#5a5a5a'])},r);
        if(r()<0.6){setT(qx+1,qy+4,TPOOL);setT(qx+2,qy+4,TPOOL);}else{setT(qx+3,qy+4,TTR);treeK[idx(qx+3,qy+4)]=1;}
      }
      if(!spots.CUSTOMER)spots.CUSTOMER={x:(x0+6)*T,y:y0*T+8};
    }
    else subdivide(x0+1,y0+1,10,10,0,r,c.sub);
  }
  // ---- gas station out in the county, beside a rural road
  {let best=null;for(let cy=0;cy<NC;cy++)for(let cxl=0;cxl<NC;cxl++){const z=zoneT[idx(cxl*CELL+10,cy*CELL+10)];if(z!==8&&z!==9&&z!==6)continue;
      if(!segH(cxl,cy+1)&&!segH(cxl,cy)&&!segV(cxl,cy)&&!segV(cxl+1,cy))continue;let ok=true;for(let j=0;j<12&&ok;j++)for(let i=0;i<12;i++){const ii=idx(cell0(cxl)+i,cell0(cy)+j);if(water[ii]||zoneT[ii]===7||zoneT[ii]===10){ok=false;break;}}
      const d=Math.abs(Math.hypot(cxl*CELL-CITY.x,cy*CELL-CITY.y)-sc(110));if(ok&&(!best||d<best.d))best={cxl,cy,d};}
    const x0=cell0(best.cxl),y0=cell0(best.cy);for(let j=0;j<12;j++)for(let i=0;i<12;i++){setT(x0+i,y0+j,(i===0||j===0||i===11||j===11)?TSW:TG);treeK[idx(x0+i,y0+j)]=0;}
    placeSpecial(x0,y0,['MART3','GAS & MART','#d0a020',0.06,'mart'],r);for(const px of [3,9])pumps.push({x:(x0+px)*T,y:(y0+9)*T});}
  // ---- Fort Pixel (restricted military base)
  for(let y=FORTB.y0;y<=FORTB.y1;y++)for(let x=FORTB.x0;x<=FORTB.x1;x++){if(isRoadT(tAt(x,y)))continue;const edge=x===FORTB.x0||x===FORTB.x1||y===FORTB.y0||y===FORTB.y1;setT(x,y,edge?TFENCE:TDIRT);treeK[idx(x,y)]=0;}
  {const x0=FORTB.x0,y0=FORTB.y0;
    addBuilding(x0+2,y0+2,8,4,{hf:0.06,style:'flat',col:'#5a6a3a',label:'BARRACKS'},r);addBuilding(x0+18,y0+2,8,5,{hf:0.08,style:'flat',col:'#4a5a3a',label:'HANGAR'},r);
    addBuilding(x0+2,y0+18,4,7,{hf:0.05,style:'flat',col:'#6a6a4a'},r);
    const wt=addBuilding(FORTB.x1-3,y0+20,2,2,{hf:0.16,style:'flat',col:'#5a5a4a'},r);const s=mkStair(wt,'w');if(s)stairs.push(s);
    for(let y=y0+20;y<=y0+25;y++)for(let x=x0+8;x<=x0+20;x++)if(!isRoadT(tAt(x,y)))setT(x,y,TLOT);
    spots.FORT={x:(x0+10)*T,y:(y0+22)*T};vehSpawns.push({x:(x0+9)*T,y:(y0+23)*T,a:0,type:'tank',keep:1},{x:(x0+18)*T+8,y:(y0+23)*T,a:0,type:'jeep',keep:1},{x:(x0+6)*T,y:(y0+10)*T,a:PI/2,type:'jeep',keep:1});
    weaponSpots.push({x:(x0+6)*T,y:(y0+14)*T+8,kind:'rifle'},{x:(x0+21)*T,y:(y0+14)*T+8,kind:'armor'});}
  // ---- airfield
  {const A=AIRB;for(let y=A.y0;y<=A.y1;y++)for(let x=A.x0;x<=A.x1;x++){setT(x,y,TG);treeK[idx(x,y)]=0;}
    for(let y=A.y0+2;y<=A.y0+7;y++)for(let x=A.x0+2;x<=A.x1-2;x++)setT(x,y,TLOT);
    for(let y=A.y0+17;y<=A.y0+20;y++)for(let x=A.x0+1;x<=A.x1-1;x++)setT(x,y,TRUN);
    for(let y=A.y0+8;y<=A.y0+16;y++)for(let x=A.x0+18;x<=A.x0+21;x++)setT(x,y,TLOT);
    for(let x=A.x0+18;x<=A.x0+21;x++)for(let y=A.y0-1;y<A.y0+2;y++)if(!isRoadT(tAt(x,y)))setT(x,y,TLOT);
    addBuilding(A.x0+4,A.y0+9,9,6,{hf:0.07,style:'flat',col:'#8a8a92',label:'HANGAR 1'},r);
    addBuilding(A.x0+26,A.y0+9,9,6,{hf:0.07,style:'flat',col:'#8a8a92',label:'HANGAR 2'},r);
    const tb=addBuilding(A.x1-5,A.y0+10,3,3,{hf:0.2,style:'glass',col:'#3e5a78'},r);const s=mkStair(tb,'s');if(s)stairs.push(s);
    spots.AIRFIELD={x:(A.x0+20)*T,y:(A.y0+5)*T};
    vehSpawns.push({x:(A.x0+8)*T,y:(A.y0+5)*T,a:0,type:'heli',keep:1},{x:(A.x0+32)*T,y:(A.y0+5)*T,a:0,type:'heli',keep:1},
      {x:(A.x0+6)*T,y:(A.y0+19)*T,a:0,type:'stuntplane',keep:1},{x:(A.x0+14)*T,y:(A.y0+4)*T+8,a:0,type:'duster',keep:1},{x:(A.x0+40)*T,y:(A.y0+5)*T,a:PI,type:'stunt',keep:1});
    weaponSpots.push({x:(A.x0+24)*T,y:(A.y0+5)*T,kind:'grenade'});}
  // ---- observatory on the highest mountain road node
  {let best=null;for(let ky=0;ky<=NC;ky++)for(let kx=0;kx<=NC;kx++){if(!nodeOn(kx,ky))continue;const h=hT(kx*CELL+2,ky*CELL+2);if(!best||h>best.h)best={kx,ky,h};}
    const nx=best.kx*CELL,ny=best.ky*CELL;let ox=nx+5,oy=ny+5;
    // pick the quadrant next to the node that is fully on land
    for(const [dx,dy] of [[5,5],[-14,5],[5,-14],[-14,-14]]){let ok=true;for(let j=-1;j<9&&ok;j++)for(let i=-1;i<10;i++){const x=nx+dx+i,y=ny+dy+j;if(!inMap(x,y)||water[idx(x,y)]||isRoadT(tAt(x,y))){ok=false;break;}}if(ok){ox=nx+dx;oy=ny+dy;break;}}
    for(let j=-1;j<9;j++)for(let i=-1;i<10;i++){const x=ox+i,y=oy+j;if(inMap(x,y)&&!isRoadT(tAt(x,y))&&!water[idx(x,y)]){setT(x,y,TDIRT);treeK[idx(x,y)]=0;}}
    addBuilding(ox+1,oy+1,6,4,{hf:0.08,style:'dome',col:'#d0d0d8',id:'OBS'},r);
    spots.OBSERVATORY={x:(ox+4)*T,y:(oy+7)*T};spots.CLIFF={x:(ox+8)*T,y:(oy+3)*T};
    weaponSpots.push({x:spots.OBSERVATORY.x+30,y:spots.OBSERVATORY.y,kind:'chute'},{x:spots.OBSERVATORY.x-30,y:spots.OBSERVATORY.y,kind:'rocket'});}
  // ---- marina on the city coast
  {let best=null;for(let ty=CITY.y-50;ty<CITY.y+50;ty++)for(let tx=2;tx<CITY.x;tx++){const i=idx(tx,ty);if(water[i]===1&&coastD[i]===1&&tAt(tx+1,ty)===TSAND&&tAt(tx+1,ty+1)===TSAND&&water[idx(tx-9,ty)]===1){if(!best||Math.abs(ty-CITY.y)<Math.abs(best.y-CITY.y))best={x:tx,y:ty};}}
    if(best){for(let k=0;k<9;k++)for(const o of [0,1])if(water[idx(best.x-k,best.y+o)]===1)setT(best.x-k,best.y+o,TDOCK);
      vehSpawns.push({x:(best.x-4)*T,y:(best.y-1)*T,a:PI,type:'speedboat',keep:1},{x:(best.x-7)*T,y:(best.y+3)*T+8,a:PI,type:'jetski',keep:1},{x:(best.x-2)*T,y:(best.y+3)*T+8,a:PI,type:'policeboat',keep:1});
      spots.BEACH={x:(best.x+3)*T,y:(best.y+6)*T};}}
  {let best=null;for(let ty=LAKE.y-LAKE.r;ty<=LAKE.y+LAKE.r;ty++)for(let tx=LAKE.x-LAKE.r;tx<=LAKE.x+LAKE.r;tx++){let ok=true;for(let j=-1;j<=1&&ok;j++)for(let i=-2;i<=2;i++)if(water[idx(tx+i,ty+j)]!==2){ok=false;break;}
    const d=Math.hypot(tx-(LAKE.x-LAKE.r*0.6),ty-LAKE.y);if(ok&&(!best||d<best.d))best={tx,ty,d};}
    if(best)vehSpawns.push({x:best.tx*T+8,y:best.ty*T+8,a:0,type:'dinghy',keep:1});}
  // ---- farms
  for(let cy=0;cy<NC;cy++)for(let cxl=0;cxl<NC;cxl++){
    const x0=cell0(cxl),y0=cell0(cy);if(zoneT[idx(x0+6,y0+6)]!==8||hash(cxl,cy,40)<0.62)continue;
    let ok=true;for(let j=0;j<6&&ok;j++)for(let i=0;i<7;i++){const t=tAt(x0+i,y0+j);if(t!==TFIELD&&t!==TG&&t!==TTR){ok=false;break;}}
    if(!ok)continue;farmCells.push({cx:cxl,cy});
    for(let j=0;j<6;j++)for(let i=0;i<7;i++){setT(x0+i,y0+j,TDIRT);treeK[idx(x0+i,y0+j)]=0;}
    addBuilding(x0,y0,3,3,{hf:0.05,style:'pitched',col:'#7a4a3a'},r);addBuilding(x0+3,y0,3,4,{hf:0.07,style:'barn',col:'#a83020'},r);addBuilding(x0,y0+3,2,2,{hf:0.12,style:'silo',col:'#9a9a9a'},r);
    for(let k=0;k<3;k++)decor.push({k:'hay',x:(x0+3+k*1.3)*T,y:(y0+5)*T});
    if(farmCells.length===1)vehSpawns.push({x:(x0+5)*T,y:(y0+5)*T,a:0,type:'tractor',keep:1});
    if(farmCells.length===2)vehSpawns.push({x:(x0+5)*T,y:(y0+5)*T,a:0,type:'monster',keep:1});
  }
  // ---- fire escapes on city buildings, lifeguard towers on beaches
  for(const b of buildings){
    if(b.label||b.style!=='flat'&&b.style!=='glass'||b.w<48)continue;const z=zoneAtP(b.cx,b.cy);if(z!=='downtown'&&z!=='midtown')continue;
    if(hash(b.x,b.y,11)<0.4){const s=mkStair(b,'s');if(s){stairs.push(s);if(hash(b.x,b.y,12)<0.6)roofLoot.push({x:b.cx,y:b.cy,b,kind:pick2(r,['armor','rifle','sniper','cash','smg','health'])});}}
  }
  {let n=0;for(let ty=10;ty<MT-10&&n<6;ty+=19)for(let tx=6;tx<MT-6;tx++){const i=idx(tx,ty);if(zoneT[i]===5&&coastD[i]===4&&[[0,0],[1,0],[0,1],[1,1],[0,2],[1,2]].every(([a,b])=>tAt(tx+a,ty+b)===TSAND)){const bb=addBuilding(tx,ty,2,2,{hf:0.06,style:'flat',col:'#e0e0e0'},r);const s=mkStair(bb,'s');if(s){stairs.push(s);n++;}break;}}}
  // ---- street furniture + nature decor
  for(let ty=1;ty<MT-1;ty++)for(let tx=1;tx<MT-1;tx++){
    const i=idx(tx,ty),t=tiles[i],x=tx*T,y=ty*T,h=hash(tx,ty,21),z=zoneT[i];
    if(t===TSW){
      let side=null;if(isRoadT(tAt(tx,ty-1)))side='n';else if(isRoadT(tAt(tx,ty+1)))side='s';else if(isRoadT(tAt(tx-1,ty)))side='w';else if(isRoadT(tAt(tx+1,ty)))side='e';
      if(!side)continue;
      const px=side==='w'?x+3:side==='e'?x+12:x+8,py=side==='n'?y+3:side==='s'?y+12:y+8;
      if((tx+ty)%4===0)lamps.push({x:px,y:py,side});
      else if(h<0.06)decor.push({k:'hydrant',x:px,y:py});else if(h<0.11)decor.push({k:'bin',x:px,y:py});else if(h<0.14)decor.push({k:'news',x:px,y:py});
    }else if(isRoadT(t)&&rtype[i]===2&&(tx+ty)%11===0&&!isRoadT(tAt(tx,ty-1))&&!(z>=1&&z<=4))lamps.push({x:x+8,y:y,side:'n',pole:1});
    else if(t===TG&&!(z>=1&&z<=4)&&z!==10){
      if(h<0.04)decor.push({k:'bush',x:x+4+((h*1000)|0)%8,y:y+4+((h*3000)|0)%8,s:z===6?1:0});
      else if(h<0.07&&z!==5)decor.push({k:'flowers',x:x+2,y:y+2,col:pick2(r,['#f0e040','#f0f0f0','#f080c0','#c080ff','#ff6040'])});
      else if(h<0.08)decor.push({k:'rock',x:x+8,y:y+8,s:1+((h*1e4)|0)%3});
      if(water[idx(tx+1,ty)]===2||water[idx(tx-1,ty)]===2||water[idx(tx,ty+1)]===2||water[idx(tx,ty-1)]===2)decor.push({k:'reeds',x,y});
    }else if(t===TDIRT&&z===7&&h<0.06)decor.push({k:'rock',x:x+8,y:y+8,s:2+((h*1e4)|0)%3});
    else if(t===TSAND&&z===5&&h<0.012&&coastD[i]>=3)decor.push({k:'umbrella',x:x+8,y:y+8,col:pick2(r,['#e04040','#3a6ad8','#f0d040','#40c060'])});
    else if(t===TWA&&water[i]===2&&Math.hypot(tx-LAKE.x,ty-LAKE.y)<LAKE.r&&h<0.06)decor.push({k:'lily',x:x+8,y:y+8});
  }
  // ---- PIXELWOOD sign on the mountain's south face
  for(let ty=MOUNT.y+sc(8);ty<MOUNT.y+sc(70)&&!signPos;ty+=2)for(let tx=MOUNT.x-sc(90);tx<MOUNT.x+sc(20)&&!signPos;tx+=2){
    let ok=true;for(let j=0;j<5&&ok;j++)for(let i=0;i<40;i++){const tt=tAt(tx+i,ty+j);if(isRoadT(tt)||tt===TBL||!inMap(tx+i,ty+j)||water[idx(tx+i,ty+j)]){ok=false;break;}}
    if(ok&&hT(tx+20,ty)>28)signPos={x:tx*T,y:ty*T};
  }
  // ---- stunt ramps on straight road stretches across the island
  {const segs=[];for(let ky=0;ky<=NC;ky++)for(let kx=0;kx<NC;kx++)if(segH(kx,ky))segs.push([1,kx,ky]);for(let kx=0;kx<=NC;kx++)for(let ky=0;ky<NC;ky++)if(segV(kx,ky))segs.push([0,kx,ky]);
    const rr=rng(77);for(let tries=0;tries<600&&ramps.length<10;tries++){const s=segs[Math.floor(rr()*segs.length)],h=s[0],t=h?segH(s[1],s[2]):segV(s[1],s[2]);
      const x=h?(s[1]*CELL+11)*T:(s[1]*CELL+LANES[t][1][0])*T,y=h?(s[2]*CELL+LANES[t][0][0])*T:(s[2]*CELL+11)*T;
      if(tAtP(x,y)!==TRD||ramps.some(p=>Math.hypot(p.x-x,p.y-y)<700))continue;ramps.push({x,y,a:h?0:PI/2,done:false});}}
  // ---- collectibles, rampages, key spots
  const cand=[];for(let ty=0;ty<MT;ty+=3)for(let tx=0;tx<MT;tx+=3){const t=tAt(tx,ty),z=zoneT[idx(tx,ty)];if(t===TAL||t===TDOCK||t===TPATH||t===TSNOW||(t===TSAND&&z===5)||(t===TG&&(z===6||z===7)))cand.push({x:tx*T+8,y:ty*T+8});}
  const rr=rng(42);for(let tries=0;tries<8000&&secrets.length<12;tries++){const c=cand[Math.floor(rr()*cand.length)];if(secrets.every(s=>Math.hypot(s.x-c.x,s.y-c.y)>700))secrets.push({...c,id:secrets.length});}
  const suburbs=cityCells.filter(c=>c.sub==='suburb'),inds=cityCells.filter(c=>c.sub==='industrial'),dts=cityCells.filter(c=>c.sub==='downtown');
  const sw=c=>({x:(cell0(c.cx)+6)*T,y:(cell0(c.cy)+11)*T+8});
  const free=c=>!role[c.cx+','+c.cy];
  skulls.push({...sw(dts.find(free)||dts[0]),w:3},{...sw(suburbs.filter(free)[1]||suburbs[0]),w:7},{x:spots.OBSERVATORY.x-60,y:spots.OBSERVATORY.y,w:9});
  if(!landAt(skulls[2].x,skulls[2].y))skulls[2]={...sw(inds[0]||suburbs[0]),w:9};
  spots.START={x:spots.POLICE.x,y:spots.POLICE.y+40};
  spots.TAMA={x:spots.ARCADE.x-40,y:spots.ARCADE.y};
  spots.CUSTOMER=spots.CUSTOMER||sw(suburbs[0]);
  if(!spots.BEACH){for(let i=0;i<N2&&!spots.BEACH;i++)if(tiles[i]===TSAND&&coastD[i]===3)spots.BEACH={x:(i%MT)*T+8,y:Math.floor(i/MT)*T+8};}
  const hq=buildings.find(b=>b.id==='HQ');spots.HQROOF={x:hq.cx,y:hq.cy,roof:hq};vehSpawns.push({x:hq.cx+20,y:hq.cy,a:0,type:'heli',keep:1,roof:hq});
  weaponSpots.push({x:spots.START.x-60,y:spots.START.y,kind:'pistol'},{x:spots.HOSPITAL.x+40,y:spots.HOSPITAL.y,kind:'health'},{x:spots.POLICE.x+40,y:spots.POLICE.y,kind:'armor'},
    {x:spots.BEACH.x,y:spots.BEACH.y,kind:'health'},{x:spots.GARAGE.x+40,y:spots.GARAGE.y,kind:'bat'},{x:spots.HQROOF.x-30,y:spots.HQROOF.y,kind:'chute',roof:hq});
  if(inds.length){const c=inds[0];weaponSpots.push({...sw(c),kind:'flame'});}
  if(suburbs.length>2){const c=suburbs[2];weaponSpots.push({x:(cell0(c.cx)+6)*T,y:cell0(c.cy)*T+8,kind:'shotgun'});}
  // bikes, carts and buggies parked around the island
  const extra=[['gokart',spots.ARCADE],['golfcart',spots.MOTEL],['sportbike',spots.GARAGE],['chopperbike',spots['REWIND VIDEO']],['atv',{x:(LAKE.x-LAKE.r-6)*T,y:(LAKE.y+8)*T}],['bmx',spots.PIZZA],['vintage',spots['PIXEL CUSTOMS']],['firetruck',spots.HOSPITAL],['hearse',spots.SCOOPS],['wagon',spots.MOTEL]];
  for(const [type,p] of extra){if(!p)continue;for(const dx of [-30,30,-60,60]){if(landAt(p.x+dx,p.y)&&!vehSpawns.some(v=>Math.hypot(v.x-p.x-dx,v.y-p.y)<20)){vehSpawns.push({x:p.x+dx,y:p.y,a:0,type,keep:1});break;}}}
  collectTrees();
}
function placeSpecial(x0,y0,s,r){
  const [id,label,col,hf,interior,style]=s;
  const b=addBuilding(x0+1,y0+1,10,6,{hf,style:style||'flat',col,label,id},r);
  for(let j=7;j<=10;j++)for(let i=1;i<=10;i++)setT(x0+i,y0+j,TLOT);
  spots[id]={x:(x0+6)*T,y:(y0+9)*T};
  if(interior)doors.push({x:(x0+6)*T,y:(y0+7)*T+5,interior,id,b});
}
function mkStair(b,side){
  const cxp=b.x+Math.floor(b.w/T/2)*T+8;
  let x,y,rx,ry;
  if(side==='s'){x=cxp;y=b.y+b.h+6;rx=cxp;ry=b.y+b.h-8;}
  else if(side==='n'){x=cxp;y=b.y-6;rx=cxp;ry=b.y+8;}
  else if(side==='w'){x=b.x-6;y=b.y+b.h/2;rx=b.x+8;ry=b.y+b.h/2;}
  else{x=b.x+b.w+6;y=b.y+b.h/2;rx=b.x+b.w-8;ry=b.y+b.h/2;}
  if(!landAt(x,y)){if(side==='s')return mkStair(b,'n');if(side==='w')return mkStair(b,'e');return null;}
  return {b,x,y,rx,ry,side};
}
const roofAt=(x,y)=>{const tx=Math.floor(x/T),ty=Math.floor(y/T);if(!inMap(tx,ty))return null;const i=bmap[idx(tx,ty)];return i?buildings[i-1]:null;};
function streetName(x,y){
  const tx=Math.floor(x/T),ty=Math.floor(y/T);if(!isRoadT(tAt(tx,ty)))return null;
  const onH=ty%CELL<4,onV=tx%CELL<4,ky=Math.floor(ty/CELL),kx=Math.floor(tx/CELL);
  if(onH&&onV)return H_NAMES[ky]+' & '+V_NAMES[kx];
  return onH?H_NAMES[ky]:V_NAMES[kx];
}

// ============================================================ ROUTING (GPS)
const NN=NC+1,nid=(kx,ky)=>ky*NN+kx;
function nbrs(kx,ky){const o=[];if(segH(kx,ky))o.push([kx+1,ky]);if(segH(kx-1,ky))o.push([kx-1,ky]);if(segV(kx,ky))o.push([kx,ky+1]);if(segV(kx,ky-1))o.push([kx,ky-1]);return o;}
function snapRoad(p){
  let best=null;
  const test=(x,y,ends,h)=>{const d=Math.hypot(x-p.x,y-p.y);if(!best||d<best.d)best={x,y,d,ends,h};};
  for(let ky=0;ky<=NC;ky++)for(let kx=0;kx<NC;kx++)if(segH(kx,ky)){const y=rc(ky),x=clamp(p.x,rc(kx),rc(kx+1));test(x,y,[[kx,ky],[kx+1,ky]],true);}
  for(let kx=0;kx<=NC;kx++)for(let ky=0;ky<NC;ky++)if(segV(kx,ky)){const x=rc(kx),y=clamp(p.y,rc(ky),rc(ky+1));test(x,y,[[kx,ky],[kx,ky+1]],false);}
  return best;
}
function nodePath(a,b){
  const prev=new Map([[nid(a[0],a[1]),null]]),q=[a];
  while(q.length){const [x,y]=q.shift();if(x===b[0]&&y===b[1])break;for(const n of nbrs(x,y)){const k=nid(n[0],n[1]);if(!prev.has(k)){prev.set(k,nid(x,y));q.push(n);}}}
  const out=[];let k=nid(b[0],b[1]);if(!prev.has(k))return [a];
  for(;k!==null;k=prev.get(k))out.unshift([k%NN,Math.floor(k/NN)]);return out;
}
const nearestNode=p=>{const s=snapRoad(p);const [a,b]=s.ends;return Math.hypot(rc(a[0])-p.x,rc(a[1])-p.y)<Math.hypot(rc(b[0])-p.x,rc(b[1])-p.y)?a:b;};
function route(a,b){
  const A=snapRoad(a),Bp=snapRoad(b);if(!A||!Bp)return [a,b];
  const sameSeg=A.ends[0]+''===Bp.ends[0]+''&&A.ends[1]+''===Bp.ends[1]+'';
  if(sameSeg)return [a,{x:A.x,y:A.y},{x:Bp.x,y:Bp.y},b];
  const dist=new Map(),prev=new Map(),Q=[];
  for(const e of A.ends){const k=nid(e[0],e[1]),d=Math.hypot(rc(e[0])-A.x,rc(e[1])-A.y);if(!dist.has(k)||d<dist.get(k)){dist.set(k,d);prev.set(k,null);Q.push([d,e[0],e[1]]);}}
  const goal=new Map();for(const e of Bp.ends)goal.set(nid(e[0],e[1]),Math.hypot(rc(e[0])-Bp.x,rc(e[1])-Bp.y));
  let bestEnd=null,bestD=Infinity;
  while(Q.length){
    Q.sort((p,q)=>p[0]-q[0]);const [d,kx,ky]=Q.shift(),k=nid(kx,ky);if(d>dist.get(k))continue;
    if(goal.has(k)&&d+goal.get(k)<bestD){bestD=d+goal.get(k);bestEnd=k;}
    if(d>bestD)break;
    for(const [nx,ny] of nbrs(kx,ky)){const nk=nid(nx,ny),nd=d+CELL*T;if(!dist.has(nk)||nd<dist.get(nk)){dist.set(nk,nd);prev.set(nk,k);Q.push([nd,nx,ny]);}}
  }
  if(bestEnd===null)return [a,b];
  const path=[];for(let k=bestEnd;k!==null&&k!==undefined;k=prev.get(k))path.unshift({x:rc(k%NN),y:rc(Math.floor(k/NN))});
  return [a,{x:A.x,y:A.y},...path,{x:Bp.x,y:Bp.y},b];
}
// a spawn point in a driving lane on the nearest road, pointing along it
function laneSpawn(p){
  const s=snapRoad(p);
  if(s.h){const ky=s.ends[0][1],t=segH(s.ends[0][0],ky)||2;return {x:clamp(s.x,rc(s.ends[0][0])+48,rc(s.ends[1][0])-48),y:(ky*CELL+LANES[t][0][0])*T,a:0};}
  const kx=s.ends[0][0],t=segV(kx,s.ends[0][1])||2;return {x:(kx*CELL+LANES[t][1][0])*T,y:clamp(s.y,rc(s.ends[0][1])+48,rc(s.ends[1][1])-48),a:PI/2};
}

// ============================================================ GROUND RENDER (512px chunks, drawn on demand)
const CHUNK=256,CT=CHUNK/T,NCH=Math.ceil(MP/CHUNK),chunks=new Array(NCH*NCH).fill(null),chunkUse=new Float64Array(NCH*NCH);let chunkLive=0,chunkTick=0;
let radarImg;
const WATER_COL=d=>d<=1?'#3aa8d8':d<=3?'#2a88c8':d<=7?'#1f6ab8':d<=14?'#1a54a4':'#163f8e';
function drawTree(g,t){
  const x=t.x,y=t.y,k=t.k,rad=t.big?9:7;
  if(k===4){disc(g,x+3,y+3,6,'rgba(0,30,0,0.3)');
    for(let a=0;a<7;a++){const ca=Math.cos(a*0.9+t.s),sa=Math.sin(a*0.9+t.s);for(let i=1;i<8;i++){g.fillStyle=i<4?'#3a8a2a':'#5aa83a';g.fillRect(Math.round(x+ca*i),Math.round(y+sa*i),2,2);}}
    disc(g,x,y,2,'#7a5a3a');return;}
  disc(g,x+3,y+3,rad,'rgba(0,30,0,0.32)');
  if(k===2){disc(g,x,y,rad,'#0e3a1a');disc(g,x,y,rad-2,'#1a5228');disc(g,x-1,y-1,rad-4,'#266a34');g.fillStyle='#3a8a48';g.fillRect(x-1,y-1,2,2);
    g.fillStyle='#0e3a1a';for(let a=0;a<8;a++)g.fillRect(Math.round(x+Math.cos(a*0.8)*(rad+1)),Math.round(y+Math.sin(a*0.8)*(rad+1)),1,1);}
  else if(k===3){disc(g,x,y,rad-1,'#3a7a2a');disc(g,x-1,y-1,rad-3,'#5a9a3a');disc(g,x-2,y-2,2,'#8aba5a');g.fillStyle='#e8e8e0';g.fillRect(x+2,y+1,1,2);g.fillRect(x-3,y+3,1,2);}
  else{disc(g,x+2,y-1,rad-2,'#14400f');disc(g,x-2,y+1,rad-1,'#14400f');disc(g,x,y,rad-1,'#1f5a1c');disc(g,x-1,y-1,rad-2,'#2e7a28');disc(g,x-2,y-2,Math.max(1,rad-5),'#3e9234');
    g.fillStyle='#58a848';for(let i=0;i<4;i++)g.fillRect(x-4+Math.floor(hash(x,y,i)*7),y-4+Math.floor(hash(y,x,i)*7),1,1);}
}
function renderChunk(ci,cj){
  const [c,g]=mkCanvas(CHUNK,CHUNK),ox=ci*CHUNK,oy=cj*CHUNK;g.translate(-ox,-oy);
  const tx0=Math.max(0,ci*CT-1),ty0=Math.max(0,cj*CT-1),tx1=Math.min(MT-1,(ci+1)*CT),ty1=Math.min(MT-1,(cj+1)*CT);
  const F=(cl,x,y,w=1,h=1)=>{g.fillStyle=cl;g.fillRect(x,y,w,h);};
  for(let ty=ty0;ty<=ty1;ty++)for(let tx=tx0;tx<=tx1;tx++){
    const i=idx(tx,ty),t=tiles[i],x=tx*T,y=ty*T,rt=rtype[i],r=rng((tx*73856093^ty*19349663)>>>0);
    const speck=(col,n)=>{g.fillStyle=col;for(let k=0;k<n;k++)g.fillRect(x+Math.floor(r()*T),y+Math.floor(r()*T),1,1);};
    switch(t){
      case TRD:case TBR:
        F('#3a3a42',x,y,T,T);speck('#45454d',10);speck('#303037',10);
        if(rt===2&&t===TRD){const inH=ty%CELL<4,inV=tx%CELL<4;if(inH!==inV){const o=inH?ty%CELL:tx%CELL;if(o===0){if(inH)F('#6a6050',x,y,T,3);else F('#6a6050',x,y,3,T);}if(o===3){if(inH)F('#6a6050',x,y+T-3,T,3);else F('#6a6050',x+T-3,y,3,T);}}}
        if(r()<0.05){let px=x+4+Math.floor(r()*8),py=y+4+Math.floor(r()*8);for(let k=0;k<7;k++){F('#26262c',px,py);px+=r()<0.5?1:0;py+=r()<0.5?1:-1;}}
        if(r()<0.04)disc(g,x+8,y+8,2,'#2e2e34');
        if(r()<0.015){disc(g,x+8,y+8,4,'#24242a');disc(g,x+8,y+8,3,'#55555c');F('#3a3a40',x+5,y+8,7,1);F('#3a3a40',x+8,y+5,1,7);}
        break;
      case TLOT:F('#4a4a52',x,y,T,T);speck('#55555c',8);speck('#3e3e45',8);if(r()<0.08)disc(g,x+8,y+8,2,'#38383e');break;
      case TRUN:F('#2e2e34',x,y,T,T);speck('#38383e',8);break;
      case TSW:for(const [sx,sy] of [[0,0],[8,0],[0,8],[8,8]]){F(shade('#a8a49a',(hash(tx*2+sx,ty*2+sy,1)-0.5)*0.1),x+sx,y+sy,8,8);F('#8c887e',x+sx,y+sy,8,1);F('#8c887e',x+sx,y+sy,1,8);F('#b8b4aa',x+sx+1,y+sy+7,7,1);}break;
      case TG:case TTR:{
        const z=zoneT[i],hh=hgt[i];let base=z===7&&hh>80?'#5a7a3a':z===6?'#2f7a2a':z===5?'#6a9a40':'#3c8a34';
        if(t===TTR&&hh>118)base='#e8eef4';else if(t===TTR&&hh>85)base='#8a6a44';else if(t===TTR&&z===5)base='#e0cc90';
        F(base,x,y,T,T);speck(shade(base,0.12),14);speck(shade(base,-0.14),10);
        if(t===TG){for(let k=0;k<3;k++){const px=x+Math.floor(r()*14),py=y+Math.floor(r()*14);F(shade(base,-0.25),px,py,1,2);F(shade(base,-0.25),px+1,py+1,1,1);}}
        break;}
      case TWA:{const fresh=water[i]===2,col=fresh?'#2a6ab0':WATER_COL(coastD[i]);F(col,x,y,T,T);for(let k=0;k<3;k++)F(r()<0.5?shade(col,0.15):shade(col,-0.12),x+Math.floor(r()*12),y+Math.floor(r()*15),4,1);break;}
      case TPOOL:F('#e0e0e0',x,y,T,T);F('#3aa8e8',x+1,y+1,T-2,T-2);F('#6ac8f8',x+3,y+4,5,1);F('#6ac8f8',x+8,y+9,5,1);break;
      case TAL:F('#4a443e',x,y,T,T);speck('#57514a',8);speck('#3a352f',8);
        if(r()<0.1){F('#2e6a2e',x+3,y+4,9,6);F('#1e4a1e',x+3,y+4,9,1);F('#3e7a3e',x+4,y+5,7,1);}else if(r()<0.1)disc(g,x+8,y+8,2,'#3a4450');else if(r()<0.1){F('#8a6a3a',x+4,y+4,5,4);F('#6a4a2a',x+4,y+4,5,1);}break;
      case TPATH:F('#b8a888',x,y,T,T);speck('#a89878',14);speck('#c8b898',10);break;
      case TDOCK:F(WATER_COL(1),x,y,T,T);F('#8a6a42',x,y+1,T,T-2);for(let k=1;k<T;k+=4)F('#6a4a2a',x,y+k,T,1);F('#3a2a1a',x+2,y+2);F('#3a2a1a',x+12,y+10);break;
      case TSAND:{const wet=coastD[i]<=1;F(wet?'#c8b47c':'#e0cc90',x,y,T,T);speck('#ecd8a0',12);speck('#cbb67c',10);if(r()<0.08)F('#f0f0f0',x+Math.floor(r()*12),y+Math.floor(r()*12),2,1);break;}
      case TFIELD:{const k=fieldKind(tx,ty),C=[['#c8b050','#a89040'],['#5a8a28','#4a7420'],['#7a5a3a','#6a4a2a'],['#e0c040','#5a8a28'],['#9a7ac8','#5a8a3a']][k];F(C[0],x,y,T,T);
        if(k===3){for(let yy=1;yy<T;yy+=4)for(let xx=((yy>>2)%2)*2;xx<T;xx+=4)F('#6a4a1a',x+xx,y+yy,2,2);}
        else for(let k2=0;k2<T;k2+=3)F(C[1],x,y+k2,T,1);
        speck(shade(C[0],0.2),5);break;}
      case TDIRT:F('#8a6a44',x,y,T,T);speck('#9a7a52',10);speck('#76583a',10);break;
      case TROCK:F('#6a6460',x,y,T,T);speck('#7e7874',14);speck('#55504c',12);F('#4a4540',x+2+Math.floor(r()*8),y+3,1,6);F('#8a8480',x+1,y+1,6,1);break;
      case TSNOW:F('#e8eef4',x,y,T,T);speck('#ffffff',10);speck('#c8d4e0',8);break;
      case TFENCE:F('#8a6a44',x,y,T,T);F('#9a9aa2',x,y+7,T,2);F('#9a9aa2',x+7,y,2,T);g.fillStyle='#6a6a72';for(let k=0;k<T;k+=3)g.fillRect(x+k,y+3,1,10);break;
      case TBL:F('#1a1a1a',x,y,T,T);break;
    }
  }
  // road markings
  for(let ty=ty0;ty<=ty1;ty++)for(let tx=tx0;tx<=tx1;tx++){
    const t=tAt(tx,ty);if(!isRoadT(t))continue;
    const x=tx*T,y=ty*T,rt=rtype[idx(tx,ty)],ox2=tx%CELL,oy2=ty%CELL,inH=oy2<4,inV=ox2<4;
    if(inH&&inV)continue;
    const horiz=inH,o=horiz?oy2:ox2,al=horiz?ox2:oy2;
    const R=(a,b,w,h)=>horiz?F(g.fillStyle,x+a,y+b,w,h):F(g.fillStyle,x+b,y+a,h,w);
    if(rt===1){
      g.fillStyle='#e0c030';if(o===1)R(0,T-2,T,1);if(o===2)R(0,1,T,1);
      g.fillStyle='#c8c8c0';if(o===0)R(0,1,T,1);if(o===3)R(0,T-2,T,1);
      if((o===1||o===3)&&al%2===0){g.fillStyle='#d8d8d0';R(3,0,9,1);}
      if(al===4||al===15){g.fillStyle='#d8d8d8';for(let s=1;s<T;s+=4)R(3,s,10,2);}
      g.fillStyle='#ffffff';
      if(al===14&&(o===2||o===3)&&horiz)R(T-3,0,2,T);if(al===5&&(o===0||o===1)&&horiz)R(1,0,2,T);
      if(al===14&&(o===0||o===1)&&!horiz)R(T-3,0,2,T);if(al===5&&(o===2||o===3)&&!horiz)R(1,0,2,T);
    }else{g.fillStyle='#e0c030';if(o===2&&al%2===0)R(2,-1,11,2);g.fillStyle='#b8b8b0';if(o===0)R(0,3,T,1);if(o===3)R(0,T-4,T,1);}
    if(t===TBR){g.fillStyle='#9a9a9a';if(o===0)R(0,0,T,3);if(o===3)R(0,T-3,T,3);g.fillStyle='#5a5a5a';for(let s=0;s<T;s+=4){if(o===0)R(s,0,1,3);if(o===3)R(s,T-3,1,3);}}
  }
  // curbs + shoreline foam
  for(let ty=Math.max(1,ty0);ty<=Math.min(MT-2,ty1);ty++)for(let tx=Math.max(1,tx0);tx<=Math.min(MT-2,tx1);tx++){
    const t=tAt(tx,ty),x=tx*T,y=ty*T;
    if(t===TSW){g.fillStyle='#6c685e';if(isRoadT(tAt(tx-1,ty)))g.fillRect(x,y,2,T);if(isRoadT(tAt(tx+1,ty)))g.fillRect(x+T-2,y,2,T);if(isRoadT(tAt(tx,ty-1)))g.fillRect(x,y,T,2);if(isRoadT(tAt(tx,ty+1)))g.fillRect(x,y+T-2,T,2);}
    if(t===TWA){const land=(a,b)=>{const q=tAt(a,b);return !isWater(q)&&q!==TBR&&q!==TDOCK;};g.fillStyle='rgba(230,245,255,0.5)';if(land(tx-1,ty))g.fillRect(x,y,2,T);if(land(tx+1,ty))g.fillRect(x+T-2,y,2,T);if(land(tx,ty-1))g.fillRect(x,y,T,2);if(land(tx,ty+1))g.fillRect(x,y+T-2,T,2);}
  }
  // runway + helipads + parking
  {const A=AIRB,ry=(A.y0+17)*T;g.fillStyle='#e8e8e8';for(let x=(A.x0+3)*T;x<(A.x1-2)*T;x+=28)g.fillRect(x,ry+31,16,2);for(let k=0;k<6;k++){g.fillRect((A.x0+2)*T,ry+6+k*9,14,4);g.fillRect((A.x1-2)*T,ry+6+k*9,14,4);}
    for(const hx of [8,32]){const px=(A.x0+hx)*T,py=(A.y0+5)*T;g.fillStyle='#d8c020';g.fillRect(px-10,py-10,20,20);g.fillStyle='#4a4a52';g.fillRect(px-8,py-8,16,16);text('H',px-4,py-6,'#d8c020',2,null,g);}}
  g.fillStyle='#d0d0d0';for(const l of lotsList)for(let k=0;k<=10;k++){g.fillRect((l.x0+k)*T,(l.y0+1)*T+2,1,2*T-4);g.fillRect((l.x0+k)*T,(l.y0+6)*T+2,1,2*T-4);}
  // smooth hillshade: 4px sub-blocks, bilinear between per-tile shade values
  const sh=(x,y)=>(hT(x-1,y-1)-hT(x+1,y+1))*0.011;
  for(let ty=ty0;ty<=ty1;ty++)for(let tx=tx0;tx<=tx1;tx++){
    if(hgt[idx(tx,ty)]<2&&hT(tx+1,ty+1)<2)continue;
    const a=sh(tx,ty),b=sh(tx+1,ty),c2=sh(tx,ty+1),d=sh(tx+1,ty+1);
    for(let sy=0;sy<4;sy++)for(let sx=0;sx<4;sx++){const u=(sx+0.5)/4,v=(sy+0.5)/4,s=a*(1-u)*(1-v)+b*u*(1-v)+c2*(1-u)*v+d*u*v;
      if(Math.abs(s)<0.015)continue;g.fillStyle=s>0?`rgba(255,250,225,${Math.min(0.32,s).toFixed(3)})`:`rgba(0,10,40,${Math.min(0.42,-s).toFixed(3)})`;g.fillRect(tx*T+sx*4,ty*T+sy*4,4,4);}
  }
  // building ground shadows
  g.fillStyle='rgba(0,0,0,0.28)';const bx0=tx0*T-64,by0=ty0*T-64,bx1=(tx1+1)*T+64,by1=(ty1+1)*T+64;
  for(const b of buildings){if(b.x>bx1||b.y>by1||b.x+b.w<bx0||b.y+b.h<by0)continue;g.fillRect(b.x+b.w,b.y+5,5,b.h);g.fillRect(b.x+5,b.y+b.h,b.w,5);}
  // decor + trees + sign
  const inR=(x,y,m)=>x>tx0*T-m&&x<(tx1+1)*T+m&&y>ty0*T-m&&y<(ty1+1)*T+m;
  for(const d of decor){
    if(!inR(d.x,d.y,24))continue;
    switch(d.k){
      case 'bench':F('#00000040',d.x+1,d.y+1,10,4);F('#7a4a2a',d.x,d.y,10,3);F('#5a3a1a',d.x,d.y+3,10,1);break;
      case 'hydrant':F('#00000050',d.x,d.y,4,4);F('#c82020',d.x-1,d.y-1,3,3);F('#ff6060',d.x-1,d.y-1);break;
      case 'bin':disc(g,d.x+1,d.y+1,2,'#00000050');disc(g,d.x,d.y,2,'#2a5a2a');F('#4a8a4a',d.x-1,d.y-1,2,1);break;
      case 'news':F('#00000050',d.x,d.y,4,4);F('#2050c0',d.x-1,d.y-1,4,3);F('#e0e0e0',d.x,d.y-1,2,1);break;
      case 'umbrella':disc(g,d.x+2,d.y+2,6,'#00000040');disc(g,d.x,d.y,6,d.col);for(let a=0;a<6;a++)F('#ffffff',d.x+Math.round(Math.cos(a)*4),d.y+Math.round(Math.sin(a)*4));F('#e8e8e8',d.x+8,d.y-2,6,3);F(d.col,d.x+8,d.y+4,6,3);break;
      case 'bush':disc(g,d.x+1,d.y+1,3,'rgba(0,30,0,0.35)');disc(g,d.x,d.y,3,d.s?'#1f5a1c':'#2e6a24');disc(g,d.x-1,d.y-1,1,'#4a9a3a');if(!d.s&&hash(d.x,d.y,5)<0.4){F('#e04040',d.x+1,d.y);F('#e04040',d.x-1,d.y+1);}break;
      case 'flowers':for(let k=0;k<6;k++)F(k%3?d.col:'#ffffff',d.x+Math.floor(hash(d.x,k,1)*12),d.y+Math.floor(hash(d.y,k,2)*12));break;
      case 'rock':{const s=d.s+1;disc(g,d.x+1,d.y+1,s,'rgba(0,0,0,0.35)');disc(g,d.x,d.y,s,'#7a7470');disc(g,d.x-1,d.y-1,Math.max(1,s-1),'#a09a94');break;}
      case 'reeds':for(let k=0;k<5;k++){const px=d.x+Math.floor(hash(d.x,k,3)*14),py=d.y+Math.floor(hash(d.y,k,4)*12);F('#4a7a2a',px,py,1,4);F('#6a4a2a',px,py-1,1,1);}break;
      case 'lily':disc(g,d.x,d.y,2,'#3a8a3a');F('#2a6ab0',d.x,d.y-2,1,2);if(hash(d.x,d.y,6)<0.5)F('#ff90c0',d.x-1,d.y);break;
      case 'hay':disc(g,d.x+2,d.y+2,4,'rgba(0,0,0,0.3)');disc(g,d.x,d.y,4,'#c8a850');disc(g,d.x,d.y,2,'#a88838');break;
    }
  }
  for(const t of trees)if(inR(t.x,t.y,14))drawTree(g,t);
  if(signPos&&inR(signPos.x+150,signPos.y+20,220)){const s='PIXELWOOD',sx=signPos.x,sy=signPos.y;g.fillStyle='rgba(0,0,0,0.35)';g.fillRect(sx+4,sy+44,tw(s,7)+6,4);
    for(let k=0;k<s.length;k++){F('#5a4a3a',sx+k*42+12,sy+48,3,14);F('#5a4a3a',sx+k*42+26,sy+48,3,14);}text(s,sx,sy,'#f4f4f4',7,'#4a4a4a',g);}
  return c;
}
function collectTrees(){for(let ty=0;ty<MT;ty++)for(let tx=0;tx<MT;tx++){const i=idx(tx,ty);if(tiles[i]===TTR)trees.push({x:tx*T+8,y:ty*T+8,k:treeK[i]||1,big:hash(tx,ty,17)<0.3,s:hash(tx,ty,18)*6});}}
// chunks are rendered when first needed, prefetched around the camera, and the least recently used are dropped
function getChunk(ci,cj){const k=cj*NCH+ci;chunkUse[k]=chunkTick;if(!chunks[k]){chunks[k]=renderChunk(ci,cj);chunkLive++;if(chunkLive>160)evictChunks();}return chunks[k];}
function evictChunks(){const live=[];for(let k=0;k<chunks.length;k++)if(chunks[k])live.push(k);live.sort((a,b)=>chunkUse[a]-chunkUse[b]);for(const k of live.slice(0,live.length-120)){if(chunkUse[k]>=chunkTick-1)continue;chunks[k]=null;chunkLive--;}}
function prefetchChunks(px,py,budgetMs){
  const t0=performance.now(),ci=Math.floor(px/CHUNK),cj=Math.floor(py/CHUNK);
  for(let rr=0;rr<=4;rr++)for(let j=cj-rr;j<=cj+rr;j++)for(let i=ci-rr;i<=ci+rr;i++){
    if(Math.max(Math.abs(i-ci),Math.abs(j-cj))!==rr||i<0||j<0||i>=NCH||j>=NCH)continue;
    const k=j*NCH+i;if(chunks[k]){chunkUse[k]=chunkTick;continue;}
    if(performance.now()-t0>budgetMs)return false;getChunk(i,j);
  }
  return true;
}
function drawGround(){
  chunkTick++;
  cx.fillStyle=WATER_COL(20);cx.fillRect(0,0,W,H);
  const c0=Math.floor(camX/CHUNK),c1=Math.floor((camX+W)/CHUNK),r0=Math.floor(camY/CHUNK),r1=Math.floor((camY+H)/CHUNK);
  for(let j=r0;j<=r1;j++)for(let i=c0;i<=c1;i++)if(i>=0&&j>=0&&i<NCH&&j<NCH)cx.drawImage(getChunk(i,j),i*CHUNK-camX,j*CHUNK-camY);
  prefetchChunks(camX+W/2,camY+H/2,4);
}
const RADAR_PAD=60;
function renderRadar(){
  const [c,g]=mkCanvas(MT+RADAR_PAD*2,MT+RADAR_PAD*2);g.fillStyle='#163a70';g.fillRect(0,0,c.width,c.height);
  const COL={[TG]:'#4a8a38',[TRD]:'#9a9aa2',[TSW]:'#6a6a64',[TBL]:'#2a2a32',[TTR]:'#1a4a16',[TBR]:'#9a9aa2',[TAL]:'#4a443e',[TLOT]:'#5a5a62',[TPATH]:'#a89878',[TDOCK]:'#8a6a42',[TSAND]:'#d8c488',[TFIELD]:'#8a9a3a',[TDIRT]:'#7a6040',[TROCK]:'#6a6460',[TPOOL]:'#3aa8e8',[TRUN]:'#505058',[TSNOW]:'#e0e8f0',[TFENCE]:'#c0c0c0'};
  for(let y=0;y<MT;y++)for(let x=0;x<MT;x++){const i=idx(x,y),t=tiles[i];let col=t===TWA?(water[i]===2?'#2a6ab0':shade(WATER_COL(coastD[i]),-0.15)):COL[t];
    if(hgt[i]>4&&!isRoadT(t)&&t!==TWA)col=shade(col,clamp((hT(x-1,y-1)-hT(x+1,y+1))*0.02,-0.4,0.3));g.fillStyle=col;g.fillRect(x+RADAR_PAD,y+RADAR_PAD,1,1);}
  return c;
}
