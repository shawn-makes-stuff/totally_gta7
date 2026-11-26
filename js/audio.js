'use strict';
// ============================================================ AUDIO ENGINE (all synthesized, PC-speaker / 16-bit style)
let AC=null,master,sfxG,musG,noiseBuf,loops={};
function initAudio(){
  if(AC){if(AC.state==='suspended')AC.resume();return;}
  try{AC=new (window.AudioContext||window.webkitAudioContext)();}catch(e){return;}
  master=AC.createGain();master.gain.value=0.45;master.connect(AC.destination);
  sfxG=AC.createGain();sfxG.connect(master);musG=AC.createGain();musG.connect(master);applyVolume();
  noiseBuf=AC.createBuffer(1,AC.sampleRate,AC.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  const osc=(type,filt,fq)=>{const o=AC.createOscillator();o.type=type;const g=AC.createGain();g.gain.value=0;let n=o;if(filt){const f=AC.createBiquadFilter();f.type=filt;f.frequency.value=fq;o.connect(f);n=f;}n.connect(g);g.connect(sfxG);o.start();return {o,g};};
  const nz=(filt,fq,q=1)=>{const s=AC.createBufferSource();s.buffer=noiseBuf;s.loop=true;const f=AC.createBiquadFilter();f.type=filt;f.frequency.value=fq;f.Q.value=q;const g=AC.createGain();g.gain.value=0;s.connect(f);f.connect(g);g.connect(sfxG);s.start();return {o:s,g,f};};
  loops.engine=osc('sawtooth','lowpass',380);loops.siren=osc('square');loops.skid=nz('bandpass',1700,3);loops.rain=nz('highpass',3000);loops.rotor=osc('square','lowpass',260);loops.wind=nz('lowpass',500);loops.boat=osc('sawtooth','lowpass',250);
}
function applyVolume(){if(!AC)return;sfxG.gain.value=settings.sfx/10*0.8;musG.gain.value=settings.music/10*0.45;}
function tone(f,dur,type='square',vol=0.2,f2=0,t=0,dest=sfxG,att=0){
  if(!AC||!(f>0))return;t=t||AC.currentTime;const o=AC.createOscillator(),g=AC.createGain();
  o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+dur);
  if(att){g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(vol,t+att);}else g.gain.setValueAtTime(vol,t);
  g.gain.exponentialRampToValueAtTime(0.0005,t+dur);
  o.connect(g);g.connect(dest);o.start(t);o.stop(t+dur+0.05);
}
function noise(dur,vol=0.3,freq=2000,t=0,dest=sfxG,ftype='lowpass'){
  if(!AC)return;t=t||AC.currentTime;const s=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain();
  s.buffer=noiseBuf;f.type=ftype;f.frequency.value=freq;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(0.0005,t+dur);
  s.connect(f);f.connect(g);g.connect(dest);s.start(t,Math.random()*0.5);s.stop(t+dur+0.05);
}
const now=()=>AC.currentTime;
const SFX={
  shot(){noise(0.15,0.5,2500);tone(180,0.1,'square',0.15,60);},
  smg(){noise(0.06,0.35,3000);},
  rifle(){noise(0.1,0.45,3500);tone(140,0.06,'square',0.1,70);},
  sniper(){noise(0.4,0.6,1800);tone(90,0.3,'sawtooth',0.2,40);},
  shotgun(){noise(0.3,0.7,1500);tone(90,0.2,'square',0.2,40);},
  flame(){noise(0.12,0.2,900,0,sfxG,'bandpass');},
  throw(){tone(500,0.12,'triangle',0.1,200);},
  rocket(){noise(0.5,0.35,1200);tone(200,0.4,'sawtooth',0.1,700);},
  punch(){noise(0.06,0.4,700);tone(120,0.05,'square',0.12,60);},
  swing(){noise(0.08,0.15,2500,0,sfxG,'bandpass');},
  reload(){tone(800,0.03,'square',0.08);tone(500,0.04,'square',0.08,0,now()+0.15);tone(1000,0.03,'square',0.08,0,now()+0.3);},
  empty(){tone(1400,0.02,'square',0.06);},
  boom(){noise(1.4,0.9,500);tone(90,0.9,'sawtooth',0.3,30);},
  crash(){noise(0.2,0.5,900);tone(70,0.15,'square',0.2,40);},
  horn(){tone(370,0.35,'square',0.1);tone(466,0.35,'square',0.08);},
  pickup(){tone(880,0.07,'square',0.15);tone(1320,0.1,'square',0.15,0,now()+0.07);},
  coin(){tone(988,0.06,'square',0.12);tone(1319,0.15,'square',0.12,0,now()+0.06);},
  ring(){for(let i=0;i<8;i++)tone(i%2?1100:850,0.05,'square',0.07,0,now()+i*0.05);},
  text(){tone(1800,0.06,'square',0.06);tone(2400,0.08,'square',0.06,0,now()+0.08);},
  splat(){noise(0.15,0.4,400);tone(200,0.15,'square',0.1,60);},
  pass(){[523,659,784,1047,784,1047].forEach((f,i)=>tone(f,i===5?0.5:0.14,'square',0.14,0,now()+i*0.11));},
  fail(){[392,370,349,330].forEach((f,i)=>tone(f,0.3,'sawtooth',0.12,0,now()+i*0.3));},
  door(){tone(200,0.05,'square',0.1);noise(0.05,0.2,1500);},
  star(){tone(660,0.12,'square',0.12);tone(990,0.18,'square',0.12,0,now()+0.12);},
  menu(){tone(523,0.06,'square',0.12);tone(1047,0.12,'square',0.12,0,now()+0.06);},
  nav(){tone(1200,0.03,'square',0.06);},
  back(){tone(600,0.05,'square',0.08,300);},
  seek(){noise(0.025,0.12,2500,0,sfxG,'bandpass');},
  click(){tone(1500,0.03,'square',0.08);},
  tink(){tone(1800,0.05,'triangle',0.1,900);},
  step(){noise(0.03,0.05,500);},
  jump(){tone(300,0.12,'square',0.06,600);},
  dead(){[300,250,200,150,100].forEach((f,i)=>tone(f,0.25,'square',0.15,0,now()+i*0.2));},
  cp(){[880,1320,1760].forEach((f,i)=>tone(f,0.08,'square',0.12,0,now()+i*0.06));},
  buy(){tone(1200,0.05,'square',0.1);noise(0.08,0.2,4000);tone(1600,0.12,'square',0.1,0,now()+0.08);},
  deny(){tone(150,0.25,'square',0.15);},
  splash(){noise(0.5,0.4,1200);},
  land(){noise(0.15,0.3,600);},
  moo(){tone(140,0.6,'sawtooth',0.08,110);},
  cluck(){tone(900,0.05,'square',0.05,1300);tone(900,0.05,'square',0.05,1300,now()+0.1);},
  alarm(){for(let i=0;i<6;i++)tone(i%2?900:1200,0.15,'square',0.08,0,now()+i*0.15);},
  stunt(){[392,523,659,784,1047].forEach((f,i)=>tone(f,0.1,'square',0.12,0,now()+i*0.07));},
  cheat(){[262,330,392,523].forEach((f,i)=>tone(f,0.1,'triangle',0.15,0,now()+i*0.08));},
  tune(){noise(0.25,0.15,3000,0,sfxG,'bandpass');},
};
function sfx(n,x,y){if(!AC)return;if(x!==undefined&&typeof player!=='undefined'&&player&&Math.hypot(x-player.x,y-player.y)>320)return;try{SFX[n]();}catch(e){}}
function setLoop(name,vol,freq){if(!AC)return;const l=loops[name];if(!l)return;const t=AC.currentTime;l.g.gain.setTargetAtTime(vol,t,0.06);if(freq!==undefined&&l.o.frequency)l.o.frequency.setTargetAtTime(freq,t,0.05);}

// ============================================================ SONG GENERATOR
const nf=n=>440*Math.pow(2,(n-69)/12);
const SCALES={major:[0,2,4,5,7,9,11],minor:[0,2,3,5,7,8,10]};
const PROGS={major:[[0,4,5,3],[0,5,3,4],[0,3,4,3],[0,3,0,4],[5,3,0,4]],minor:[[0,5,2,6],[0,3,6,2],[0,6,5,6],[0,3,4,0],[0,5,3,4]]};
const GEN={
  synthpop:{bpm:118,root:57,lead:'square',bass:'sawtooth',arp:'square',k:'x...x...x...x...',s:'....x.......x...',h:'..x...x...x...x.',bp:'r.r.r.r.r.r.o.r.',arpOn:1},
  hiphop:{bpm:88,root:50,mode:'minor',lead:'triangle',bass:'sine',k:'x......x..x.....',s:'....x.......x...',h:'x.x.x.x.x.x.x.x.',bp:'r......r..r.....',swing:0.3,sparse:0.6,bassLen:6,padOn:1},
  grunge:{bpm:100,root:40,mode:'minor',lead:'sawtooth',bass:'sawtooth',power:1,k:'x.....x.x.......',s:'....x.......x...',h:'x.x.x.x.x.x.x.x.',bp:'r.r.r.r.r.r.r.r.',crash:1},
  techno:{bpm:136,root:45,mode:'minor',lead:'square',bass:'sawtooth',k:'x...x...x...x...',c:'....x.......x...',o:'..x...x...x...x.',h:'xxxxxxxxxxxxxxxx',bp:'.r.r.r.r.r.r.r.r',sparse:0.55,acid:1},
  country:{bpm:112,root:55,mode:'major',lead:'triangle',bass:'triangle',k:'x.......x.......',s:'....x.......x...',bp:'r.......f.......',cp:'....x.......x...',twang:1},
  lounge:{bpm:86,root:53,mode:'major',seventh:1,lead:'sine',bass:'triangle',k:'x.........x.....',h:'x..x..x..x..x..x',bp:'r...f...r...w...',swing:0.33,padOn:1,soft:1},
  latin:{bpm:104,root:52,mode:'minor',lead:'square',bass:'triangle',k:'x.......x.......',rim:'x..x...x..x.x...',h:'..x...x...x...x.',bp:'...r..f....r..f.',cp:'x.xx.x.x.xx.x.x.'},
  baroque:{bpm:116,root:57,mode:'minor',lead:'square',bass:'square',arpOn:1,arp16:1,bp:'r.f.o.f.r.f.o.f.'},
  modem:{bpm:110,root:52,mode:'minor',lead:'square',bass:'square',k:'x.......x.......',h:'..x...x...x...x.',bp:'r...r...r...r...',modem:1},
};
const SONG_A=['DIAL TONE','FLOPPY','PAGER','NEON','MIXTAPE','SUNSET','BEEPER','PIXEL','MODEM','CHROME','LASER','VHS','MIDNIGHT','CD-ROM','JOYSTICK','ARCADE','RADIO','SATELLITE','CASSETTE','VELVET'];
const SONG_B=['LOVE','DREAMS','HIGHWAY','HEART','NIGHTS','CRUSH','FEVER','PARADISE','BLUES','SUMMER','RIDE','SKY','KISS','CITY','RUNNER','GIRL','BOY','DANCE','RAIN','FOREVER'];
const ARTISTS=['THE MODEMS','DJ BAUD RATE','SCSI SISTERS','LIL FLOPPY','CAPTAIN CD-ROM','THE TAMAGOTCHIS','BIG BLUE SCREEN','PAGER BOYS','DIAL-UP DIVAS','THE DEFRAGMENTERS','SOFIA SOUNDBLASTER','HANK FLANNEL','MC MEGAHERTZ','THE SCREENSAVERS','BITRATE BROTHERS','DOT MATRIX','THE CARTRIDGES','KILOBYTE KATE'];
function genMotif(r,G,chorus){
  const m=[],dens=(G.sparse||0.35)*(chorus?0.8:1);let o=0;
  for(let s=0;s<16;s++){
    const strong=s%4===0,on=strong?r()<0.85:r()>dens+0.15;
    if(!on){m.push(null);continue;}
    if(strong)o=pick2(r,[0,2,4,chorus?7:2]);else o=clamp(o+pick2(r,[-1,1,1,-2,2]),-2,9);
    m.push({o,len:r()<0.3?3:1});
  }
  return m;
}
function makeSong(genre,seed){
  const r=rng(seed),G=GEN[genre],mode=G.mode||(r()<0.5?'major':'minor'),scale=SCALES[mode];
  const vp=pick2(r,PROGS[mode]),cp=pick2(r,PROGS[mode]);
  const secs=[['intro',4],['verse',8],['chorus',8],['verse',8],['chorus',8],['bridge',4],['chorus',8],['outro',4]];
  const bars=[];for(const [s,n] of secs)for(let i=0;i<n;i++)bars.push({sec:s,deg:(s==='chorus'?cp:vp)[i%4]});
  return {genre,G,scale,root:G.root+Math.floor(r()*5),vm:genMotif(r,G,false),vm2:genMotif(r,G,false),cm:genMotif(r,G,true),bars,len:bars.length*16,bpm:G.bpm+Math.floor(r()*9)-4,
    title:pick2(r,SONG_A)+' '+pick2(r,SONG_B),artist:pick2(r,ARTISTS)};
}
const sn=(song,deg)=>{const L=song.scale.length,o=Math.floor(deg/L),i=((deg%L)+L)%L;return song.scale[i]+12*o;};
function songStep(song,step,t,sp,vol=1){
  const G=song.G,bi=Math.floor(step/16),s=step%16,bar=song.bars[bi%song.bars.length],d=bar.deg,root=song.root,sec=bar.sec;
  if(G.swing&&s%2===1)t+=sp*G.swing;
  const V=v=>v*vol;
  if(G.modem){
    if(bi%8>=6){if(s%2===0)tone(pick([1200,2100,2400,980,1650]),sp*2,'square',V(0.05),0,t,musG);if(s%4===0)noise(sp*3,V(0.08),5000,t,musG,'highpass');return;}
  }
  // drums
  const hit=(p)=>p&&p[s]==='x';
  if(sec!=='outro'||bi%4<2){
    if(hit(G.k))tone(150,0.14,'sine',V(0.5),40,t,musG);
    if(hit(G.s)){noise(0.12,V(0.2),3200,t,musG);tone(190,0.06,'triangle',V(0.08),0,t,musG);}
    if(hit(G.c)){for(let i=0;i<3;i++)noise(0.04,V(0.15),2500,t+i*0.012,musG,'bandpass');}
    if(hit(G.h))noise(0.03,V(G.soft?0.03:0.05),7000,t,musG,'highpass');
    if(hit(G.o))noise(0.12,V(0.05),6000,t,musG,'highpass');
    if(hit(G.rim))tone(1700,0.03,'square',V(0.05),0,t,musG);
    if(G.crash&&s===0&&bi%4===0)noise(0.8,V(0.08),5000,t,musG,'highpass');
  }
  // bass
  const bc=G.bp&&G.bp[s];
  if(bc&&bc!=='.'){
    let n=sn(song,d);if(bc==='f')n=sn(song,d+4);if(bc==='o')n+=12;
    if(bc==='w'){const nx=song.bars[(bi+1)%song.bars.length].deg;n=sn(song,nx)-1;}
    tone(nf(root-12+n),sp*(G.bassLen||1.8),G.bass,V(G.bass==='sine'?0.32:0.12),G.acid&&s%4===3?nf(root+n):0,t,musG);
  }
  // pad / chord stabs
  const chord=[0,2,4].concat(G.seventh?[6]:[]).map(x=>sn(song,d+x));
  if(G.padOn&&s===0)for(const n of chord)tone(nf(root+n),sp*15,'sine',V(0.035),0,t,musG,sp*2);
  if(G.cp&&G.cp[s]==='x')for(const n of chord)tone(nf(root+12+n),sp*0.9,G.twang?'square':'triangle',V(0.03),0,t,musG);
  if(G.arpOn&&sec!=='intro'&&(G.arp16||s%2===0)){const n=chord[(G.arp16?s:s>>1)%chord.length]+(G.arp16&&s%8>=4?12:0);tone(nf(root+12+n),sp*1.2,G.arp||'square',V(0.03),0,t,musG);}
  // lead
  if(sec==='intro'||sec==='outro')return;
  const motif=sec==='chorus'?song.cm:(bi%2?song.vm2:song.vm),m=motif[s];
  if(m){
    const n=sn(song,d+m.o)+(sec==='chorus'?12:0)+(sec==='bridge'?5:0);
    const lv=G.lead==='sine'||G.lead==='triangle'?0.13:0.06;
    tone(nf(root+12+n),sp*(m.len*1.4),G.lead,V(lv),0,t,musG);
    if(G.power)tone(nf(root+19+n),sp*m.len*1.4,G.lead,V(0.04),0,t,musG);
    if(G.twang)tone(nf(root+24+n),sp*0.5,'square',V(0.025),0,t,musG);
  }
}
function pick2(r,a){return a[Math.floor(r()*a.length)];}

// ============================================================ RADIO STATIONS
const ADS=[
  'PETS-R-ONLINE.COM: BUY A DOG ON THE INTERNET. WE SHIP IT IN A BOX. WITH HOLES. PROBABLY.',
  'FAX-O-MATIC 3000: WHY TALK WHEN YOU CAN WAIT FOUR MINUTES FOR A BLURRY PICTURE?',
  'Y2K SOLUTIONS INC: THE WORLD ENDS IN 2000. OUR BUNKERS START AT $99. FINANCING AVAILABLE UNTIL THE APOCALYPSE.',
  'FIRST PIXEL BANK: WE KEEP YOUR MONEY SAFE. VERY SAFE. PLEASE DO NOT ROB US.',
  'ROUND-THE-CLOCK MART: OPEN 24 HOURS. CLERKS AWAKE FOR 3 OF THEM.',
  'BOOM DEPOT: IF IT GOES BANG, WE SELL IT. IF IT GOES BOOM, WE SELL IT LOUDER.',
  'PIXEL CUSTOMS: HAS YOUR CAR BEEN ON FIRE? WE CAN FIX THAT. NO QUESTIONS.',
  'SCOOPS ICE CREAM: NOW WITH 3 FLAVORS. VANILLA, VANILLA PLUS, AND MYSTERY.',
  'NO-TELL MOTEL: WE DO NOT ASK. YOU DO NOT TELL. CABLE TV INCLUDED, SOMETIMES.',
];
const STATIONS=[
  {name:'RADIO OFF',short:'OFF',col:'#606060'},
  {name:'NON-STOP PIXEL FM',short:'NSP',col:'#ff60c0',genre:'synthpop',dj:'CASSETTE CASSIDY',v:520,lines:['YOU ARE LISTENING TO NON-STOP PIXEL FM. WE NEVER STOP. WE CANNOT. THE BUTTON IS BROKEN.','THAT SONG WAS SO GOOD I TAPED IT OFF THE RADIO. WHILE PLAYING IT. ON THE RADIO.','SHOUT OUT TO EVERYONE STUCK IN TRAFFIC ON MODEM AVE. HONK IF YOU LOVE SYNTHS.']},
  {name:'WEST COAST MODEM',short:'WCM',col:'#ffd040',genre:'hiphop',dj:'LIL BAUD',v:180,lines:['LIL BAUD IN THE BUILDING. THE BUILDING IS MY MOMS GARAGE.','THIS NEXT TRACK GOES OUT TO THE DOCK BOYS. STOP FAXING PEOPLE.','WEST COAST MODEM. 56 THOUSAND BITS OF PURE FIRE PER SECOND.']},
  {name:'FLANNEL FM 92.9',short:'FLN',col:'#c04030',genre:'grunge',dj:'GREG',v:150,lines:['THIS IS GREG. I DO NOT WANT TO BE HERE. NEITHER DOES THE MUSIC.','THAT WAS A SONG ABOUT FEELINGS. WE DO NOT TALK ABOUT FEELINGS. HERE IS ANOTHER ONE.','FLANNEL FM. IT IS RAINING. IT IS ALWAYS RAINING IN OUR HEARTS.']},
  {name:'RAVE CAVE 107',short:'RAV',col:'#40ffe0',genre:'techno',dj:'DJ STROBE',v:300,lines:['UNTZ UNTZ UNTZ. THAT IS ALL I AM ALLOWED TO SAY ON AIR.','RAVE CAVE 107. HYDRATE. GLOW STICKS ARE NOT FOOD.','IT IS 4 AM SOMEWHERE AND SOMEONE IS STILL DANCING TO THIS.']},
  {name:'COUNTRY ROADS 99.9',short:'CR',col:'#d0a050',genre:'country',dj:'HANK HAYBALE',v:140,lines:['HOWDY, BEANIE COUNTY. MY TRUCK BROKE, MY DOG LEFT, BUT THE MUSIC STAYED.','COUNTRY ROADS 99.9. IF YOU CAN HEAR THIS, YOU ARE TOO FAR FROM THE CITY.','THAT ONE GOES OUT TO THE COWS. THEY ARE BIG FANS.']},
  {name:'SMOOTH ELEVATOR 101',short:'SE',col:'#8080ff',genre:'lounge',dj:'VELVET VINCE',v:110,lines:['GOOD EVENING. THIS IS VELVET VINCE. RELAX. YOU ARE PROBABLY BEING CHASED BY POLICE.','SMOOTH ELEVATOR 101. MUSIC FOR GOING UP. AND DOWN. MOSTLY WAITING.','AH, JAZZ. THE NOTES YOU DO NOT PLAY ARE WHY I GET PAID SO LITTLE.']},
  {name:'SALSA.EXE 104',short:'SLS',col:'#ff8030',genre:'latin',dj:'DJ CARLITOS',v:260,lines:['SALSA.EXE ESTA CARGANDO. PLEASE DO NOT TURN OFF YOUR CAR.','DJ CARLITOS HERE. IF YOUR HIPS ARE NOT MOVING, CHECK YOUR SUSPENSION.','SALSA.EXE 104, THE ONLY STATION THAT CRASHES MORE THAN WINDOWS.']},
  {name:'BACH TO THE FUTURE',short:'BTF',col:'#e0e0e0',genre:'baroque',dj:'PROFESSOR HARPSICHORD',v:90,lines:['THAT WAS A FUGUE IN 8 BITS. BACH WOULD HAVE LOVED IT. OR SUED.','BACH TO THE FUTURE: CLASSICAL MUSIC FOR PEOPLE WHO DRIVE TOO FAST.','PLEASE ENJOY THIS SONATA WHILE YOU COMMIT VARIOUS FELONIES.']},
  {name:'K-MODEM 56.6',short:'56K',col:'#60ff60',genre:'modem',dj:'THE HANDSHAKE',v:900,lines:['EEEEEE-KHHHHH-DING. THAT WAS OUR STATION ID.','IF SOMEONE PICKS UP THE PHONE, THIS STATION ENDS.','K-MODEM 56.6. ACTUAL SPEED: 14.4.']},
  {name:'PIXEL TALK RADIO',short:'TLK',col:'#a0a0a0',genre:'talk',dj:'DR. CHIP',v:160,lines:[
    'WELCOME TO PIXEL TALK. TODAYS TOPIC: IS THE INTERNET A FAD? CALLERS SAY YES.','CALLER ONE SAYS HIS VCR HAS BEEN BLINKING 12:00 SINCE 1989. HE IS AT PEACE WITH IT.',
    'A LISTENER ASKS: WHAT IS A WEBSITE? I DO NOT KNOW, AND AT THIS POINT I AM AFRAID TO ASK.','BREAKING: LOCAL MAN STEALS CAR WITH A CD PLAYER. POLICE SAY THE CD WAS ALSO STOLEN.',
    'OUR SPONSOR CHAD DOTCOM SAYS PORT PIXEL WILL BE ONLINE BY 1997. CALLERS ARE CONCERNED.','CALLER FROM BEANIE COUNTY SAYS A COW IS STARING AT HIM. WE ADVISE HE STARE BACK.',
    'TIP OF THE DAY: IF A PAYPHONE RINGS, DO NOT ANSWER. IT IS ALWAYS A JOB.','LISTENER POLL: 60 PERCENT SAY Y2K WILL END THE WORLD. 40 PERCENT ARE STILL ON HOLD.']},
];
// GTA-style: stations keep playing while you're away. Each station has a looping playlist on a global clock.
function buildPlaylist(st,si){
  if(st.list)return st.list;
  const list=[];
  if(st.genre==='talk'){st.lines.forEach(l=>list.push({k:'dj',line:l,dur:Math.max(5,l.length*0.075)}));list.push({k:'ad',line:ADS[si%ADS.length],dur:7});}
  else for(let i=0;i<4;i++){
    const song=makeSong(st.genre,si*1000+i*77+3),sp=60/song.bpm/4;
    list.push({k:'song',song,sp,dur:song.len*sp});
    list.push(i%2?{k:'ad',line:ADS[(si*3+i)%ADS.length],dur:7}:{k:'dj',line:st.lines[i%st.lines.length],dur:6});
  }
  st.list=list;st.total=list.reduce((a,b)=>a+b.dur,0);st.offset=hash(si,9,3)*st.total;
  return list;
}
const radioState={st:1,on:false,item:0,step:0,next:0,itemEnd:0,line:null,lineT:0,nowT:0,babbleEnd:0};
const clockSec=()=>performance.now()/1000;
function tuneIn(si){
  const st=STATIONS[si],R=radioState;R.st=si;R.line=null;R.lineT=0;
  if(si===0||!AC){R.on=false;return;}
  const list=buildPlaylist(st,si);let t=(clockSec()+st.offset)%st.total,i=0;
  while(t>list[i].dur){t-=list[i].dur;i++;}
  R.item=i;R.on=true;R.next=AC.currentTime+0.05;startItem(st,list[i],t);
}
function startItem(st,it,into=0){
  const R=radioState;R.itemEnd=AC.currentTime+(it.dur-into);
  if(it.k==='song'){R.step=Math.floor(into/it.sp);R.nowT=5;R.line=null;}
  else{R.line={who:it.k==='ad'?'ADVERT':st.dj,text:it.line,col:st.col};R.lineT=Math.min(it.dur,it.dur-into);R.babbleEnd=AC.currentTime+Math.max(0.5,R.lineT-0.5);R.babNext=AC.currentTime;}
}
function radioTick(dt){
  const R=radioState;if(!R.on||!AC)return;
  const st=STATIONS[R.st],list=st.list,it=list[R.item];
  if(R.nowT>0)R.nowT-=dt;if(R.lineT>0)R.lineT-=dt;
  if(it.k==='song'){
    while(R.next<AC.currentTime+0.2){if(R.step>=it.song.len)break;songStep(it.song,R.step,R.next,it.sp,1);R.step++;R.next+=it.sp;}
  }else if(AC.currentTime<R.babbleEnd&&R.babNext<AC.currentTime+0.2){
    // DJ babble: syllable blips around the DJ's voice pitch
    const v=it.k==='ad'?300:st.v;tone(v*(0.8+Math.random()*0.5),0.07,it.k==='ad'?'square':'triangle',0.05,0,R.babNext,musG);R.babNext+=0.08+Math.random()*0.05;
  }
  if(AC.currentTime>=R.itemEnd){R.item=(R.item+1)%list.length;R.next=AC.currentTime+0.05;startItem(st,list[R.item],0);}
}
// non-radio music (title / cutscenes / ice cream truck)
const TITLE_SONG=makeSong('synthpop',1996);TITLE_SONG.root=57;TITLE_SONG.bpm=122;
const CUT_SONG=makeSong('lounge',451);
const ICE_MEL=[0,R0(),4,R0(),7,R0(),4,R0(),12,R0(),R0(),R0(),7,R0(),R0(),R0(),5,R0(),9,R0(),12,R0(),9,R0(),5,R0(),R0(),R0(),R0(),R0(),R0(),R0()];
function R0(){return -99;}
const bgm={song:null,step:0,next:0};
function bgmTick(){
  if(!AC)return;
  let want=null;
  if(state==='boot'||state==='title'||state==='slots'||state==='creator')want=TITLE_SONG;
  else if(state==='cutscene')want=CUT_SONG;
  else if(state==='play'&&player&&player.car&&player.car.type==='icecream'&&!player.inside)want='ice';
  if(want!==bgm.song){bgm.song=want;bgm.step=0;bgm.next=AC.currentTime+0.05;}
  if(!want)return;
  if(want==='ice'){const sp=0.11;while(bgm.next<AC.currentTime+0.2){const n=ICE_MEL[bgm.step%ICE_MEL.length];if(n>-50)tone(nf(76+n),sp*2.5,'triangle',0.12,0,bgm.next,musG);if(bgm.step%4===0)tone(nf(52+(bgm.step%32<16?0:5)),sp*3,'sine',0.1,0,bgm.next,musG);bgm.step++;bgm.next+=sp;}return;}
  const sp=60/want.bpm/4;
  while(bgm.next<AC.currentTime+0.2){songStep(want,bgm.step%want.len,bgm.next,sp,want===CUT_SONG?0.6:1);bgm.step++;bgm.next+=sp;}
}
function musicTick(dt){
  bgmTick();
  const inVeh=state==='play'&&player&&player.car&&!player.inside&&player.car.type!=='icecream'&&player.car.cls!=='bike'||(state==='play'&&player&&player.car&&player.car.cls==='heli');
  const R=radioState;
  if(inVeh&&!R.on&&R.st>0)tuneIn(R.st);
  if(!inVeh&&R.on){R.on=false;}
  radioTick(dt);
}
