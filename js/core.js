'use strict';
// ============================================================ CORE CONSTANTS
const W=400,H=300,T=16,CELL=16,NC=24,MT=NC*CELL+4,MP=MT*T,PI=Math.PI,TAU=PI*2;
const cv=document.getElementById('c'),cx=cv.getContext('2d');
cv.width=W;cv.height=H;cx.imageSmoothingEnabled=false;
function fit(){const s=Math.max(1,Math.floor(Math.min(innerWidth/W,innerHeight/H)));cv.style.width=W*s+'px';cv.style.height=H*s+'px';}
addEventListener('resize',fit);fit();

function rng(seed){return function(){seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
const rnd=(a,b)=>a+Math.random()*(b-a),ri=(a,b)=>Math.floor(rnd(a,b+1)),pick=a=>a[Math.floor(Math.random()*a.length)];
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const angDiff=(a,b)=>{let d=(b-a)%TAU;if(d>PI)d-=TAU;if(d<-PI)d+=TAU;return d;};
function shade(hex,amt){const n=parseInt(hex.slice(1),16);const f=v=>clamp(Math.round(amt<0?v*(1+amt):v+(255-v)*amt),0,255);return '#'+((1<<24)|(f(n>>16)<<16)|(f(n>>8&255)<<8)|f(n&255)).toString(16).slice(1);}
function mix(a,b,t){const A=parseInt(a.slice(1),16),Bc=parseInt(b.slice(1),16);const m=(s)=>Math.round(((A>>s)&255)*(1-t)+((Bc>>s)&255)*t);return '#'+((1<<24)|(m(16)<<16)|(m(8)<<8)|m(0)).toString(16).slice(1);}
function mkCanvas(w,h){const c=document.createElement('canvas');c.width=Math.max(1,w);c.height=Math.max(1,h);const g=c.getContext('2d');g.imageSmoothingEnabled=false;return [c,g];}
function disc(g,x,y,r,col){g.fillStyle=col;for(let j=-r;j<=r;j++){const w=Math.floor(Math.sqrt(r*r-j*j+r*0.8));g.fillRect(x-w,y+j,w*2+1,1);}}
const hash=(a,b,s=0)=>{let h=(Math.imul(a|0,374761393)+Math.imul(b|0,668265263)+Math.imul(s|0,982451653))|0;h=Math.imul(h^(h>>>13),1274126177);h^=h>>>16;return (h>>>0)/4294967296;};
const wpick=list=>{let t=0;for(const e of list)t+=e[1];let r=Math.random()*t;for(const e of list){r-=e[1];if(r<=0)return e[0];}return list[0][0];};
const fmtMoney=n=>'$'+Math.floor(n).toLocaleString('en-US');

// ============================================================ 5x7 PIXEL FONT (outlined, cached)
const FONT_RAW={A:'01110 10001 10001 11111 10001 10001 10001',B:'11110 10001 10001 11110 10001 10001 11110',C:'01110 10001 10000 10000 10000 10001 01110',D:'11110 10001 10001 10001 10001 10001 11110',E:'11111 10000 10000 11110 10000 10000 11111',F:'11111 10000 10000 11110 10000 10000 10000',G:'01110 10001 10000 10111 10001 10001 01111',H:'10001 10001 10001 11111 10001 10001 10001',I:'01110 00100 00100 00100 00100 00100 01110',J:'00111 00010 00010 00010 00010 10010 01100',K:'10001 10010 10100 11000 10100 10010 10001',L:'10000 10000 10000 10000 10000 10000 11111',M:'10001 11011 10101 10101 10001 10001 10001',N:'10001 10001 11001 10101 10011 10001 10001',O:'01110 10001 10001 10001 10001 10001 01110',P:'11110 10001 10001 11110 10000 10000 10000',Q:'01110 10001 10001 10001 10101 10010 01101',R:'11110 10001 10001 11110 10100 10010 10001',S:'01111 10000 10000 01110 00001 00001 11110',T:'11111 00100 00100 00100 00100 00100 00100',U:'10001 10001 10001 10001 10001 10001 01110',V:'10001 10001 10001 10001 10001 01010 00100',W:'10001 10001 10001 10101 10101 10101 01010',X:'10001 10001 01010 00100 01010 10001 10001',Y:'10001 10001 01010 00100 00100 00100 00100',Z:'11111 00001 00010 00100 01000 10000 11111',
'0':'01110 10001 10011 10101 11001 10001 01110','1':'00100 01100 00100 00100 00100 00100 01110','2':'01110 10001 00001 00010 00100 01000 11111','3':'11111 00010 00100 00010 00001 10001 01110','4':'00010 00110 01010 10010 11111 00010 00010','5':'11111 10000 11110 00001 00001 10001 01110','6':'00110 01000 10000 11110 10001 10001 01110','7':'11111 00001 00010 00100 01000 01000 01000','8':'01110 10001 10001 01110 10001 10001 01110','9':'01110 10001 10001 01111 00001 00010 01100',
'.':'00000 00000 00000 00000 00000 01100 01100',',':'00000 00000 00000 00000 01100 00100 01000','!':'00100 00100 00100 00100 00100 00000 00100','?':'01110 10001 00001 00010 00100 00000 00100',"'":'00100 00100 01000 00000 00000 00000 00000','"':'01010 01010 00000 00000 00000 00000 00000','-':'00000 00000 00000 11111 00000 00000 00000','+':'00000 00100 00100 11111 00100 00100 00000',':':'00000 01100 01100 00000 01100 01100 00000',';':'00000 01100 01100 00000 01100 00100 01000','/':'00001 00001 00010 00100 01000 10000 10000','$':'00100 01111 10100 01110 00101 11110 00100','%':'11000 11001 00010 00100 01000 10011 00011','(':'00010 00100 01000 01000 01000 00100 00010',')':'01000 00100 00010 00010 00010 00100 01000','*':'00000 00100 10101 01110 10101 00100 00000','#':'01010 01010 11111 01010 11111 01010 01010','=':'00000 00000 11111 00000 11111 00000 00000','<':'00010 00100 01000 10000 01000 00100 00010','>':'01000 00100 00010 00001 00010 00100 01000','&':'01100 10010 10100 01000 10101 10010 01101','_':'00000 00000 00000 00000 00000 00000 11111','@':'01110 10001 10111 10101 10111 10000 01110','[':'01110 01000 01000 01000 01000 01000 01110',']':'01110 00010 00010 00010 00010 00010 01110','^':'00100 01010 10001 00000 00000 00000 00000'};
const FONT={};for(const k in FONT_RAW)FONT[k]=FONT_RAW[k].replace(/ /g,'');
const textCache=new Map();
function textImg(s,col,sc,ol){
  const key=s+'\u0001'+col+sc+ol;let c=textCache.get(key);if(c)return c;
  if(textCache.size>900)textCache.clear();
  const n=s.length,[cvs,g]=mkCanvas(n*6*sc+2*sc,9*sc),on=[];
  for(let i=0;i<n;i++){const f=FONT[s[i]];if(!f)continue;for(let p=0;p<35;p++)if(f[p]==='1')on.push(sc+i*6*sc+(p%5)*sc,sc+Math.floor(p/5)*sc);}
  if(ol){g.fillStyle=ol;for(let i=0;i<on.length;i+=2)g.fillRect(on[i]-sc,on[i+1]-sc,3*sc,3*sc);}
  g.fillStyle=col;for(let i=0;i<on.length;i+=2)g.fillRect(on[i],on[i+1],sc,sc);
  textCache.set(key,cvs);return cvs;
}
function text(s,x,y,col='#fff',sc=1,ol='#000',g=cx){s=String(s).toUpperCase();if(!s)return;g.drawImage(textImg(s,col,sc,ol),Math.round(x)-sc,Math.round(y)-sc);}
const tw=(s,sc=1)=>String(s).length*6*sc-sc;
const textC=(s,y,col,sc=1,ol)=>text(s,(W-tw(s,sc))/2,y,col,sc,ol);
const textR=(s,xr,y,col,sc=1,ol)=>text(s,xr-tw(s,sc),y,col,sc,ol);
// rich text: "GO TO THE ~y~GARAGE~d~." colour codes; d = default
const RC={y:'#ffd23a',w:'#ffffff',r:'#ff5a5a',g:'#6aff7a',b:'#6ab0ff',p:'#d880ff',o:'#ffa040',c:'#70f0f0',k:'#888888'};
const stripRich=s=>String(s).replace(/~[a-z]~/g,'');
const richW=(s,sc=1)=>tw(stripRich(s),sc);
function richText(s,x,y,col='#fff',sc=1,ol='#000',g=cx){
  const parts=String(s).split('~');let c=col,px=x;
  for(let i=0;i<parts.length;i++){
    if(i%2){c=parts[i]==='d'?col:(RC[parts[i]]||col);continue;}
    if(!parts[i])continue;text(parts[i],px,y,c,sc,ol,g);px+=parts[i].length*6*sc;
  }
}
const richTextC=(s,y,col,sc=1,ol,xc=W/2)=>richText(s,Math.round(xc-richW(s,sc)/2),y,col,sc,ol);
function wrap(s,n){
  const out=[];let cur='',len=0,col='d',start='d';
  for(const w of String(s).split(' ')){
    const wl=stripRich(w).length;
    if(cur&&len+1+wl>n){out.push('~'+start+'~'+cur);cur=w;len=wl;start=col;}
    else{cur=cur?cur+' '+w:w;len+=(len?1:0)+wl;}
    const m=w.match(/~([a-z])~/g);if(m)col=m[m.length-1][1];
  }
  if(cur)out.push('~'+start+'~'+cur);
  return out;
}
function panel(x,y,w,h,a=0.72){cx.fillStyle=`rgba(0,0,0,${a})`;cx.fillRect(x,y,w,h);}
function bar(x,y,w,h,f,col,bg='#202020'){cx.fillStyle='#000';cx.fillRect(x-1,y-1,w+2,h+2);cx.fillStyle=bg;cx.fillRect(x,y,w,h);cx.fillStyle=col;cx.fillRect(x,y,Math.round(w*clamp(f,0,1)),h);}

// ============================================================ ICONS (pixel art, auto outline)
const IPAL={k:'#000000',g:'#c0c0c8',d:'#5a5a62',b:'#8a5a2a',r:'#e02828',o:'#ff8a20',y:'#ffd830',w:'#ffffff',G:'#48c048',l:'#1e5a1e',B:'#3a6ad8',s:'#e8b890',p:'#ff80c0',n:'#2a2a2a',c:'#60e0f0',u:'#6a4a8a'};
const ICON_SRC={
  fist:['.ssss.','ssssss','ssssss','.ssss.'],
  bat:['......bb','.....bbb','....bbb.','...bbb..','..bbb...','.bb.....','bb......'],
  pistol:['ggggggg','gddddgg','...bb..','...bb..'],
  smg:['ddddddddd','dgggggddd','...b.dd..','...b.dd..','.....dd..'],
  shotgun:['bbbbddddddddddd','bbbbbgggggg....','bb.............'],
  rifle:['bbb.ddddddddddd','bbbbdddddgg....','bb...dd.dd.....','......d..d.....'],
  sniper:['bbb..dddddddddddd','bbbbdddddggg.....','bb...ddd.........','.....nnnn........'],
  flame:['.........oy','dddddddd.yo','dggggggdo.y','..rr.bb....','..rr.bb....'],
  grenade:['..dd.','.lll.','lGlGl','lllll','lGlGl','.lll.'],
  rocket:['dd..............','llllllllllllgrr.','lllllllllllllrrr','llllllllllllgrr.','....bb..........'],
  health:['.rr.rr.','rwrrrrr','rrrrrrr','.rrrrr.','..rrr..','...r...'],
  armor:['BB.BB','BBBBB','BwBwB','BBBBB','BBBBB'],
  chute:['.ooooo.','ooooooo','o.o.o.o','.g.g.g.','..ggg..','...n...'],
  cash:['GGGGGGGGG','GlGGGGGlG','GGGlllGGG','GlGGGGGlG','GGGGGGGGG'],
  bag:['..nn..','.GGGG.','GGlGGG','GlllGG','GGlGGG','.GGGG.'],
  mayhem:['.wwwww.','wwwwwww','wkkwkkw','wwwkwww','.wwwww.','.w.w.w.'],
  floppy:['BBBBBBB','BBwwwBB','BBwwwBB','BBBBBBB','BBnnnBB','BBngnBB'],
  secret:['yyyyyyy','yywwwyy','yywwwyy','yyyyyyy','yynnnyy','yyngnyy'],
  star:['...y...','..yyy..','yyyyyyy','.yyyyy.','..yyy..','.yy.yy.'],
  phone:['nnnn','ncgn','nggn','nnnn','nwwn','nwwn','nnnn'],
};
function buildIcon(rows){
  const h=rows.length,w=Math.max(...rows.map(r=>r.length)),[c,g]=mkCanvas(w+2,h+2);
  g.fillStyle='#000';for(let y=0;y<h;y++)for(let x=0;x<rows[y].length;x++)if(rows[y][x]!=='.')g.fillRect(x,y,3,3);
  for(let y=0;y<h;y++)for(let x=0;x<rows[y].length;x++){const ch=rows[y][x];if(ch!=='.'){g.fillStyle=IPAL[ch];g.fillRect(x+1,y+1,1,1);}}
  return c;
}
const ICONS={};for(const k in ICON_SRC)ICONS[k]=buildIcon(ICON_SRC[k]);
function drawIcon(name,x,y,sc=1){const ic=ICONS[name];if(ic)cx.drawImage(ic,Math.round(x-ic.width*sc/2),Math.round(y-ic.height*sc/2),ic.width*sc,ic.height*sc);}

// ============================================================ INPUT
const keys={},pressed={};let typer=null;
const PREVENT=new Set(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Tab','Backspace']);
addEventListener('keydown',e=>{
  if(typeof initAudio==='function')initAudio();
  if(typer&&typer(e)){e.preventDefault();return;}
  if(PREVENT.has(e.code))e.preventDefault();
  if(!keys[e.code])pressed[e.code]=true;keys[e.code]=true;
});
addEventListener('keyup',e=>{keys[e.code]=false;});
addEventListener('blur',()=>{for(const k in keys)keys[k]=false;});
const K=(...c)=>c.some(k=>keys[k]),KP=(...c)=>c.some(k=>pressed[k]);
// mouse: position in game pixels, buttons (0 left, 2 right), wheel steps
const mouse={x:W/2,y:H/2,down:[false,false,false],pressed:[false,false,false],wheel:0,moved:false};
cv.addEventListener('mousemove',e=>{const r=cv.getBoundingClientRect();mouse.x=(e.clientX-r.left)/r.width*W;mouse.y=(e.clientY-r.top)/r.height*H;mouse.moved=true;});
cv.addEventListener('mousedown',e=>{if(typeof initAudio==='function')initAudio();mouse.down[e.button]=true;mouse.pressed[e.button]=true;e.preventDefault();});
addEventListener('mouseup',e=>{mouse.down[e.button]=false;});
cv.addEventListener('contextmenu',e=>e.preventDefault());
cv.addEventListener('wheel',e=>{mouse.wheel+=Math.sign(e.deltaY);e.preventDefault();},{passive:false});
function endInputFrame(){for(const k in pressed)delete pressed[k];mouse.pressed=[false,false,false];mouse.wheel=0;}
const eat=(...c)=>{for(const k of c)delete pressed[k];};
const OK_KEYS=['Enter','Space','KeyE'],BACK_KEYS=['Backspace','Escape'];

// ============================================================ STORAGE + SETTINGS
const store={get(k){try{return JSON.parse(localStorage.getItem(k));}catch(e){return null;}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true;}catch(e){return false;}}};
const settings=Object.assign({music:6,sfx:8,fps:true},store.get('gta7_settings')||{});
const saveSettings=()=>store.set('gta7_settings',settings);
