'use strict';
// ============================================================ FEED / SUBTITLES / HELP
let feed=[],subs=[],bigM=null,helpBox=null,tutSeen=new Set(),texts=[];
let carNameT=0,radioT=0,distT=0,distName='',streetT=0,streetLast='';
function notify(from,text){feed.push({from,text,t:7});if(feed.length>3)feed.shift();if(from){texts.unshift({from,text});if(texts.length>40)texts.pop();sfx('text');}}
function say(who,text,dur){subs.push({who,text:fillName(text),t:dur||Math.max(3,text.length*0.06)});}
function bigMsg(text,sub,col='#ffd23a',t=3.5){bigM={text,sub,col,t};}
const TUTS={
  steal:'Walk up to any vehicle and press ~y~F~d~ to get in. Press ~y~F~d~ again to get out.',
  phone:'Press ~y~UP ARROW~d~ to use your phone. Arrow keys navigate, ~y~ENTER~d~ selects, ~y~BACKSPACE~d~ goes back.',
  wheel:'Hold ~y~TAB~d~ for the weapon wheel, or use the ~y~mouse wheel~d~. ~y~LEFT MOUSE~d~ fires toward the cursor, ~y~R~d~ reloads.',
  wanted:'You are wanted. Cops see you inside their ~b~vision~d~. Break line of sight and stay hidden until the stars fade.',
  roof:'You are on the roof. Walk off the edge to drop - with a ~y~parachute~d~ press ~y~SPACE~d~ while falling.',
  heli:'Helicopter: ~y~SPACE~d~ climb, ~y~SHIFT~d~ descend, ~y~W/S~d~ forward/back, ~y~A/D~d~ turn.',
  chute:'Got a parachute. Jump off something tall, then press ~y~SPACE~d~ to open it.',
  interior:'Inside a building. Press ~y~E~d~ near people and things to interact. Walk out the door to leave.',
  shop:'Shopping: ~y~UP/DOWN~d~ choose, ~y~ENTER~d~ buy, ~y~BACKSPACE~d~ leave.',
  map:'Press ~y~P~d~ for the map. Set a waypoint with ~y~ENTER~d~ and follow the purple route.',
  menu:'Press ~y~M~d~ for the interaction menu: quick GPS, snacks, armor and taxi jobs.',
  radio:'Hold ~y~Q~d~ in a vehicle for the radio wheel. ~y~, .~d~ also change stations.',
};
function tutorial(k){if(tutSeen.has(k)||!TUTS[k])return;tutSeen.add(k);helpBox={text:TUTS[k],t:9};}
const fillName=s=>String(s).replace(/\{NAME\}/g,player?player.char.name:'YOU');

// ============================================================ CUTSCENES
let cut=null;
function playCutscene(lines,onDone){cut={lines,i:0,t:0,onDone};state='cutscene';}
function cutsceneUpdate(dt){
  cut.t+=dt;const L=cut.lines[cut.i],full=fillName(L[1]).length/40;
  if(KP('Escape')){endCutscene();return;}
  if(KP('Enter','Space','KeyE')||mouse.pressed[0]){if(cut.t<full)cut.t=99;else{cut.i++;cut.t=0;sfx('nav');if(cut.i>=cut.lines.length)endCutscene();}}
}
function endCutscene(){const f=cut.onDone;cut=null;state='play';if(f)f();}

// ============================================================ STORY
// races are generated from the road graph so every checkpoint is a real, connected intersection
const RACES={};
function makeRace(points){
  const cps=[];let cur=nearestNode(points[0]),len=0;
  for(const p of points.slice(1)){const n=nearestNode(p),path=nodePath(cur,n);for(let i=1;i<path.length;i++){if(i%2===0||i===path.length-1)cps.push(path[i]);len+=CELL*T;}cur=n;}
  const out=cps.filter((c,i)=>i===0||c[0]!==cps[i-1][0]||c[1]!==cps[i-1][1]);
  return {cps:out,time:Math.round(len/120+20)};
}
const STORY=[
 {title:'FRESH OUT',giver:'MODEM',auto:true,reward:500,
  intro:[['NARR','PORT PIXEL, 1996. {NAME} WALKS OUT OF THE COUNTY LOCKUP AFTER FIVE YEARS INSIDE.'],['NARR','A LOT HAS CHANGED. EVERYONE HAS A PAGER. SOMETHING CALLED "THE INTERNET" IS HAPPENING.'],
    ['MODEM','{NAME}! BIG MODEM HERE. I AM CALLING YOU FROM MY CAR. MY CAR HAS A PHONE NOW. WILD, RIGHT?'],['PLAYER','MODEM. YOU SAID YOU WOULD PICK ME UP.'],
    ['MODEM','I WOULD, BUT THE PHONE IS PLUGGED INTO THE CAR, SO THE CAR HAS TO STAY HERE. THAT IS SCIENCE.'],['MODEM','GRAB A RIDE AND COME TO MY GARAGE. YOU REMEMBER HOW. OLD HABITS.']],
  steps:[{type:'anycar',msg:'Steal a ~b~car~d~. Walk up to one and press ~y~F~d~.'},{type:'goto',at:'GARAGE',car:true,msg:'Drive to Big Modem\'s ~y~garage~d~. Follow the ~y~yellow route~d~ on your minimap.'}],
  outro:[['MODEM','LOOK AT YOU. FIVE YEARS AND YOU STILL PARK LIKE A SHOPPING CART.'],['MODEM','I GOT YOU A PHONE. PRESS THE UP ARROW. CALL PEOPLE. TEXT PEOPLE. LIVE IN THE FUTURE.'],['MODEM','AUNTIE VHS WANTS TO SEE YOU AT REWIND VIDEO. SHE HAS WORK. AND CASSEROLE.']]},
 {title:'BE KIND, REWIND',giver:'VHS',reward:1500,call:'SUGAR, COME BY REWIND VIDEO. I GOT A JOB AND A CASSEROLE.',
  intro:[['VHS','WELL IF IT AINT {NAME}. YOU LOOK THINNER. PRISON FOOD OR THE DIET?'],['VHS','A CUSTOMER RETURNED FORTY TAPES. NOT REWOUND. FORTY!'],['VHS','TAKE HIM THIS PACKAGE. IT IS A REWINDER. IT IS ALSO FULL OF BEES.'],['PLAYER','BEES?'],['VHS','LATE FEES. I SAID LATE FEES. HURRY, HE CLOSES AT NOON.']],
  steps:[{type:'goto',at:'CUSTOMER',time:80,msg:'Deliver the package to the ~y~customer~d~ in Grunge Gardens.'},
         {type:'kill',at:'CUSTOMER',n:3,ptype:'grunge',wpn:'fists',msg:'He did not take it well. Deal with his ~r~buddies~d~.'},
         {type:'goto',at:'REWIND VIDEO',msg:'Head back to ~y~Rewind Video~d~.'}],
  outro:[['VHS','HE PAID? GOOD BOY. HERE IS YOUR CUT.'],['VHS','BIG MODEM CALLED. SOMETHING ABOUT A CAR. HE SOUNDED EXCITED. HE ALWAYS SOUNDS EXCITED.']]},
 {title:'IT HAS A CD PLAYER',giver:'MODEM',reward:3000,call:'GET OVER HERE. I FOUND THE MOST BEAUTIFUL CAR IN THE WORLD.',
  intro:[['MODEM','SOME DOT-COM KID PARKED A GOLD COUPE IN A LOT IN DOT-COM HEIGHTS.'],['MODEM','IT HAS A CD PLAYER, {NAME}. A CD PLAYER. IN A CAR.'],['PLAYER','AND YOU WANT IT.'],['MODEM','I WANT IT IN MY GARAGE WITHOUT A SCRATCH. CAREFUL, IT HAS AN ALARM. PROBABLY PLAYS THE MACARENA.']],
  steps:[{type:'getin',car:'gold',where:'GOLD',msg:'Steal the ~b~gold coupe~d~ in Dot-Com Heights.'},{type:'deliver',at:'GARAGE',stars:2,msg:'The alarm went off! Get the car to the ~y~garage~d~.'}],
  outro:[['MODEM','WHAT IS THIS IN THE CD SLOT... A FLOPPY DISK? WHO PUTS A FLOPPY IN A CD PLAYER?'],['MODEM','IT SAYS "PROJECT PORT PIXEL ONLINE - PROPERTY OF CHAD DOTCOM. TOP SECRET."'],['MODEM','LIL TAMA CAN READ THIS. SHE IS A HACKER. SHE IS ALSO TWELVE. SHE HANGS AROUND THE ARCADE.']]},
 {title:'DIAL-UP DASH',giver:'TAMA',reward:4000,call:'YOU ARE THE GUY WITH THE DISK? COME TO THE ARCADE. BRING QUARTERS.',
  intro:[['TAMA','YOU ARE {NAME}? YOU LOOK OLD. LIKE, THIRTY.'],['TAMA','THIS DISK IS ENCRYPTED. I HAVE TO UPLOAD IT THROUGH EVERY PAYPHONE RELAY IN TOWN BEFORE MY MOM PICKS UP THE PHONE.'],['TAMA','TAKE MY UNCLES ROADSTER. HIT EVERY CHECKPOINT. GO GO GO.']],
  steps:[{type:'getin',car:'sport',where:'lane:TAMA',msg:'Get in the ~b~roadster~d~.'},{type:'race',race:'DASH',msg:'Hit every ~y~checkpoint~d~ before the connection drops!'}],
  outro:[['TAMA','UPLOAD COMPLETE. OH NO.'],['TAMA','CHAD DOTCOM IS BUYING THE WHOLE CITY. HE WANTS TO BULLDOZE IT AND BUILD ONE GIANT SERVER.'],['PLAYER','IS THAT BAD?'],['TAMA','REWIND VIDEO. THE GARAGE. MY ARCADE. ALL GONE. YES. IT IS BAD.']]},
 {title:'GUN SHOW',giver:'MODEM',reward:4000,gift:1000,call:'CHAD SENT GOONS TO THE GARAGE. COME HERE. BRING SOMETHING LOUD.',
  intro:[['MODEM','THE DOCK BOYS CAME BY. THEY WORK FOR CHAD NOW. THEY SMASHED MY LAVA LAMP.'],['MODEM','HERE IS A GRAND. BOOM DEPOT SELLS EVERYTHING. GET A SHOTGUN.'],['MODEM','THEN COME BACK. THEY SAID THEY WOULD BE BACK. THEY ARE NOT SUBTLE.']],
  steps:[{type:'own',w:4,at:'BOOM DEPOT',msg:'Go into ~y~Boom Depot~d~ and buy a ~y~shotgun~d~.'},{type:'kill',at:'GARAGE',n:5,ptype:'gang',wpn:'pistol',msg:'The ~r~Dock Boys~d~ are at the garage. Take them out.'}],
  outro:[['MODEM','THEY SAY CHAD PAYS THEM IN STOCK OPTIONS. WHATEVER THOSE ARE.'],['MODEM','STOCKS, {NAME}. CHECK THE STOCK APP ON YOUR PHONE. BUY LOW, CAUSE CHAOS, SELL HIGH.']]},
 {title:'FAX ATTACK',giver:'VHS',reward:6000,stock:['FAXO',-0.7],call:'HONEY, CHAD IS FAXING EVICTION NOTICES. COME TO THE STORE.',
  intro:[['VHS','CHAD IS FAXING EVICTION NOTICES TO EVERY SHOP ON REWIND ROW. FOUR HUNDRED PAGES A DAY.'],['VHS','THE FAX VAN IS DRIVING AROUND TOWN RIGHT NOW. GO SEND IT A REPLY.']],
  steps:[{type:'destroy',car:'fax',where:'traffic',msg:'Wreck the ~r~fax van~d~. Keep hitting it until it goes up.'}],
  outro:[['VHS','NO MORE FAXES. LISTEN TO THAT SILENCE. BEAUTIFUL.']]},
 {title:'ICE COLD CASH',giver:'VHS',reward:5000,call:'WE NEED MONEY TO FIGHT A MILLIONAIRE. I HAVE AN IDEA. A COLD ONE.',
  intro:[['VHS','WE NEED MONEY TO FIGHT A MILLIONAIRE. AND I KNOW A CASH BUSINESS.'],['VHS','MY COUSIN RUNS SCOOPS. TAKE MR. SCOOPS AND SELL TO EIGHT PEOPLE. PARK AND WAIT. THEY COME TO THE MUSIC.']],
  steps:[{type:'getin',car:'icecream',where:'SCOOPS',msg:'Get in ~b~Mr. Scoops~d~ at the Scoops depot.'},{type:'sell',n:8,time:180,msg:'Park near people and ~y~stay still~d~. Sell to 8 customers.'}],
  outro:[['VHS','DAIRY. THE ONLY HONEST CRIME.']]},
 {title:'Y2K COMPLIANT',giver:'MODEM',reward:6000,stock:['Y2KS',1.5],call:'YOU GOTTA SEE THIS. COME TO THE GARAGE. ALSO HIDE.',
  intro:[['DONUT','{NAME}? DETECTIVE DONUT. MR. DOTCOM TELLS ME YOU ARE THE Y2K BUG.'],['PLAYER','THE WHAT?'],['DONUT','THE BUG THAT WILL DESTROY ALL COMPUTERS IN THE YEAR 2000. EVERY COP IN TOWN IS COMING. ENJOY.'],['MODEM','LOSE THEM! BREAK LINE OF SIGHT. OR GET A RESPRAY AT PIXEL CUSTOMS IF THEY CANNOT SEE YOU.']],
  steps:[{type:'lose',stars:4,time:180,msg:'~r~Lose the cops.~d~ Stay out of their sight until the stars fade.'}],
  outro:[['MODEM','YOU ARE OFF THE RADAR. DONUT IS ON CHADS PAYROLL. HE ALWAYS SMELLED LIKE CRULLERS AND CORRUPTION.']]},
 {title:'SPEED BUMP',giver:'TAMA',reward:8000,call:'EMERGENCY. COME TO THE ARCADE. NO TIME TO EXPLAIN. OK SOME TIME.',
  intro:[['TAMA','CHAD PUT A BOMB ON THE NUMBER 7 BUS. BIG MODEM IS ON IT.'],['TAMA','HE TAKES THE BUS BECAUSE HE THINKS CARS HAVE TRACKERS NOW. THEY DO NOT.'],['TAMA','IF IT DROPS UNDER 28 MPH IT BLOWS UP. THE DRIVER JUMPED OUT. SO YOU ARE THE DRIVER NOW.']],
  steps:[{type:'getin',car:'bus',where:'lane:TAMA',msg:'Get on the ~b~bus~d~. Now.'},{type:'speed',min:55,time:40,msg:'Keep the bus ~y~above 28 MPH~d~! Do NOT slow down!'},{type:'goto',at:'HOSPITAL',car:true,msg:'Bomb disarmed. Big Modem fainted. Get him to the ~y~hospital~d~.'}],
  outro:[['MODEM','THE BOMB WAS A TAMAGOTCHI WITH WIRES TAPED TO IT.'],['MODEM','IT DIED WHEN WE STOPPED. I AM WEIRDLY SAD ABOUT IT.']]},
 {title:'HIGH GROUND',giver:'TAMA',reward:8000,call:'CHAD HID A BACKUP SERVER IN THE OBSERVATORY ON MOUNT PIXEL. COME SEE ME.',
  intro:[['TAMA','CHAD HID HIS BACKUP SERVER IN THE OLD OBSERVATORY UP ON MOUNT PIXEL.'],['TAMA','IT HAS EVERYTHING. HIS BRIBES. DONUTS PAYCHECKS. HIS AOL PASSWORD.'],['TAMA','THERE ARE GUARDS. ALSO A PARACHUTE UP THERE. THE CLIFF IS A VERY FAST WAY DOWN.']],
  steps:[{type:'goto',at:'OBSERVATORY',msg:'Drive up ~y~Mount Pixel~d~ to the observatory.'},{type:'kill',at:'OBSERVATORY',n:4,ptype:'guard',wpn:'smg',msg:'Take out Chad\'s ~r~guards~d~.'},
         {type:'collect',items:'OBS',time:0,msg:'Grab the ~b~backup disk~d~.'},{type:'goto',at:'TAMA',time:180,msg:'Get the disk to ~y~Lil Tama~d~ at the arcade. Fast.'}],
  outro:[['TAMA','THIS IS IT. ALL OF IT. WE CAN SINK HIM.'],['TAMA','BUT WE NEED MONEY FOR LAWYERS. AND LAWYERS COST MORE THAN ROCKET LAUNCHERS.']]},
 {title:'THE BIG SCORE',giver:'MODEM',reward:15000,stock:['FPB',-0.3],call:'BIG IDEA. HUGE. BANK SIZED. GARAGE. NOW.',
  intro:[['MODEM','CHAD KEEPS HIS SLUSH FUND AT FIRST PIXEL BANK. IN CASH. IN A VAULT.'],['MODEM','WE TAKE IT. WE PAY THE LAWYERS. WE KEEP THE CHANGE. IT IS THE AMERICAN DREAM.'],['PLAYER','YOU HAVE A PLAN?'],['MODEM','WALK IN, OPEN THE VAULT, GRAB THE BAGS, WALK OUT. THEN RUN. I DREW IT ON A NAPKIN.']],
  steps:[{type:'inside',id:'BANK',at:'BANK',msg:'Go into ~y~First Pixel Bank~d~.'},{type:'heist',msg:'Crack the ~y~vault~d~ (press ~y~E~d~ at the vault door) and grab the ~g~cash bags~d~.'},
         {type:'leave',msg:'Get out of the bank!'},{type:'lose',stars:3,time:0,msg:'~r~Lose the cops~d~ with the money.'}],
  outro:[['MODEM','WE DID IT. WE ARE RICH. WELL, THE LAWYERS ARE RICH. WE ARE FINE.']]},
 {title:'DOT-COM CRASH',giver:'MODEM',reward:10000,stock:['PETZ',-0.8],call:'CHAD IS THROWING AN IPO PARTY. LETS RUIN IT.',
  intro:[['MODEM','CHAD IS HOLDING AN IPO PARTY TONIGHT. HIS INVESTORS ARE PARKED ALL OVER TOWN.'],['MODEM','I GOT YOU A ROCKET LAUNCHER. DO NOT ASK WHERE. WRECK EIGHT CARS IN SIXTY SECONDS.'],['PLAYER','THAT SEEMS EXTREME.'],['MODEM','THE STOCK MARKET CALLS IT A CORRECTION. THE COPS ARE AT THE PARTY, SO NO HEAT.']],
  steps:[{type:'wreck',n:8,time:60,give:[9,20],lock:1,msg:'Wreck ~r~8 cars~d~! RPG selected - ~y~left mouse~d~ to fire.'}],
  outro:[['MODEM','HIS STOCK IS TANKING. HE IS GOING TO RUN. TAMA IS TRACKING HIM.']]},
 {title:'THE IPO',giver:'VHS',reward:50000,final:1,call:'THIS IS IT, SUGAR. COME BY THE STORE. EVERYONE IS HERE.',
  intro:[['TAMA','CHAD IS AT DOTCOM HQ. GUARDS IN THE LOBBY. HIS HELICOPTER IS ON THE ROOF.'],['VHS','END THIS, {NAME}. FOR REWIND ROW.'],['MODEM','AND FOR MY CD PLAYER.'],['PLAYER','LETS GO OFFLINE.']],
  steps:[{type:'inside',id:'HQ',at:'HQ',msg:'Get into ~y~Dotcom HQ~d~.'},{type:'killin',msg:'Take out the ~r~guards~d~ in the lobby.'},{type:'goto',at:'HQROOF',msg:'Take the ~y~elevator~d~ to the roof.'},
         {type:'destroy',car:'heli',where:'chad',msg:'Chad is escaping in his ~r~helicopter~d~! Take it down - grab the roof chopper or shoot it.',stars:2}],
  outro:[['CHAD','YOU CANNOT DO THIS TO ME! I HAVE A WEBSITE!'],['PLAYER','HAD.'],['NARR','CHAD DOTCOM\'S IPO CRASHED HARDER THAN A 1996 PC. DETECTIVE DONUT WAS ARRESTED IN A DONUT SHOP. ALSO EATING.'],
    ['NARR','PORT PIXEL STAYS OFFLINE. FOR NOW.'],['MODEM','SO... WHAT DO WE DO NOW?'],['VHS','I HEARD ABOUT THIS THING. "DVD." SOUNDS LIKE A FAD.'],['TAMA','THANKS FOR PLAYING GTA 7. THE CITY IS YOURS. GO CAUSE TROUBLE.']]},
];
let story={idx:0,readyT:3,called:-1};
let mission=null,step=0,mTimer=0,mCar=null,mTarget=null,mPeds=[],mCount=0,mBase=0,cpIdx=0,slowT=0,grace=0;
const missionHook={enterInterior:null,exitInterior:null,bankHeist:false,openVault:null};
const curStep=()=>mission?mission.steps[step]:null;
const heatLocked=()=>{const s=curStep();return !!(s&&s.lock);};
const sellTruck=()=>{const s=curStep();return s&&s.type==='sell'&&mCar&&player.car===mCar?mCar:null;};
function spotPos(at){
  if(!at)return null;if(typeof at==='object')return at;
  if(at.startsWith('lane:'))return laneSpawn(spots[at.slice(5)]);
  return spots[at];
}
function startStory(){
  const m=STORY[story.idx];
  playCutscene(m.intro,()=>beginMission(m));
}
function beginMission(m){
  mission=m;step=0;mPeds=[];if(m.gift){player.money+=m.gift;floatText(player.x,player.y-10,'+'+fmtMoney(m.gift));}
  bigMsg(m.title,m.side?'':'MISSION '+(STORY.indexOf(m)+1)+' OF '+STORY.length,'#ffffff',3);enterStep();
}
function enterStep(){
  const s=curStep();if(s.race){s.cps=RACES[s.race].cps;s.time=RACES[s.race].time;}mTimer=s.time||0;cpIdx=0;mCount=0;slowT=0;grace=4;missionItems=0;
  if(s.stars)setStars(s.stars);
  if(s.give){giveWeapon(s.give[0],s.give[1]);player.w=s.give[0];player.clip[s.give[0]]=Math.max(1,player.clip[s.give[0]]);}
  if(s.type==='getin'||s.type==='destroy'){
    if(s.where==='traffic'){mCar=spawnTraffic(s.car,350,900,false)||spawnTraffic(s.car,200,1600,false);}
    else if(s.where==='chad'){const r=spots.HQROOF.roof;mCar=makeVeh('heli',r.cx-10,r.cy-10,0,'#ffd020');mCar.z=r.z+20;mCar.ai='mission';mCar.flee=true;mCar.driver=true;cars.push(mCar);mCar.hp=mCar.maxhp=300;}
    else{const p=spotPos(s.where);cars=cars.filter(c=>c===player.car||c.keep&&c!==mCar&&Math.hypot(c.x-p.x,c.y-p.y)>40||Math.hypot(c.x-p.x,c.y-p.y)>40);mCar=makeVeh(s.car,p.x,p.y,p.a||0);cars.push(mCar);}
    if(mCar)mCar.keep=true;
  }
  if(s.type==='kill'){const p=spotPos(s.at);for(let i=0;i<s.n;i++){for(let k=0;k<20;k++){const x=p.x+rnd(-50,50),y=p.y+rnd(-50,50);if(landOk(tAtP(x,y))){const q=newPed(x,y,s.ptype);q.hostile=true;q.wpn=s.wpn;q.target=true;q.gun=rnd(1,2.5);peds.push(q);mPeds.push(q);break;}}}}
  if(s.type==='killin'){mPeds=peds.filter(p=>p.type==='guard'&&!p.dead);for(const q of mPeds){q.hostile=true;q.target=true;q.static=false;q.wpn='smg';}}
  if(s.type==='collect'){
    const items=s.items==='OBS'?[{x:spots.OBSERVATORY.x,y:spots.OBSERVATORY.y-6}]:s.items;
    for(const it of items)pickups.push({x:it.x,y:it.y,kind:'floppy',t:0,mission:1});mCount=items.length;
  }
  if(s.type==='wreck'||s.type==='frenzy')mBase=s.type==='wreck'?stats.wrecks:stats.kills;
  if(s.type==='heist'){missionHook.bankHeist=true;for(const q of peds)if(q.type==='guard'){q.hostile=true;q.target=true;q.static=false;q.wpn='smg';}}
  if(s.type==='leave'){}
  say(mission.side?'':'',s.msg,6);
}
function nextStep(){step++;if(step>=mission.steps.length)completeMission();else enterStep();}
function cleanupMission(){
  if(mCar){mCar.keep=false;if(mCar!==player.car&&!mCar.wreck&&mCar.ai!=='traffic')cars=cars.filter(c=>c!==mCar);if(mCar.flee)cars=cars.filter(c=>c!==mCar);}
  mCar=null;for(const p of mPeds)p.target=false;mPeds=[];pickups=pickups.filter(p=>!p.mission);
  missionHook.bankHeist=false;mission=null;mTimer=0;mTarget=null;
}
function completeMission(){
  const m=mission,rew=m.reward;player.money+=rew;stats.missions++;
  if(m.stock)stockEvent(m.stock[0],m.stock[1]);
  cleanupMission();
  if(m.side){bigMsg('JOB DONE','+'+fmtMoney(rew),'#ffd23a',3);sfx('pass');if(m.next)m.next();return;}
  story.idx++;story.readyT=10;
  const fin=()=>{bigMsg('MISSION PASSED','+'+fmtMoney(rew),'#ffd23a',4.5);sfx('pass');autoSave();if(m.final)setTimeout(()=>bigMsg('THE END?','FREE ROAM UNLOCKED. CAUSE TROUBLE.','#ff80ff',6),5000);};
  if(m.outro)playCutscene(m.outro,fin);else fin();
}
function failMission(why){
  if(!mission)return;const side=mission.side;
  bigMsg('MISSION FAILED',why,'#ff4040',4);sfx('fail');cleanupMission();
  if(!side)story.readyT=5;
}
function missionUpdate(dt){
  if(story.readyT>0)story.readyT-=dt;
  if(!mission){
    mTarget=null;
    // phone call from the next contact
    if(story.idx<STORY.length&&story.readyT<=0&&story.called!==story.idx&&!STORY[story.idx].auto){story.called=story.idx;const m=STORY[story.idx];sfx('ring');setTimeout(()=>{say(m.giver,m.call,5);notify(CONTACTS[m.giver].name,m.call);},900);}
    // walk into a contact's marker to start
    if(story.idx<STORY.length&&story.readyT<=0&&!STORY[story.idx].auto){
      const m=STORY[story.idx],p=spots[CONTACTS[m.giver].spot];
      if(p&&!player.inside&&!player.roof&&Math.hypot(player.x-p.x,player.y-p.y)<16&&(!player.car||Math.abs(player.car.spd)<25)){if(player.car)exitVeh(true);startStory();}
    }
    // side job markers
    if(!player.inside&&!player.roof){
      const pz=spots.PIZZA;if(Math.hypot(player.x-pz.x,player.y-pz.y)<14&&!player.car)startPizza();
      for(const tr of TRIALS)if(Math.hypot(player.x-tr.x,player.y-tr.y)<16&&player.car&&Math.abs(player.car.spd)<30)startTrial(tr);
    }
    return;
  }
  const s=curStep();
  if(s.time&&s.type!=='speed'){mTimer-=dt;if(mTimer<=0)return failMission('OUT OF TIME.');}
  const near=(p,r)=>p&&Math.hypot(player.x-p.x,player.y-p.y)<r;
  switch(s.type){
    case 'anycar':mTarget=null;if(player.car){tutorial('map');nextStep();}break;
    case 'goto':{mTarget=spotPos(s.at);if(mTarget.roof){if(player.roof===mTarget.roof)nextStep();break;}
      if(!player.inside&&near(mTarget,s.car?24:16)&&(!s.car||player.car))nextStep();break;}
    case 'getin':mTarget=mCar;if(!mCar||mCar.wreck||mCar.burn>0||mCar.sink>0)return failMission('THE VEHICLE IS WRECKED.');if(player.car===mCar)nextStep();break;
    case 'deliver':mTarget=spotPos(s.at);if(!mCar||mCar.wreck||mCar.burn>0||mCar.sink>0)return failMission('YOU WRECKED IT!');
      if(player.car!==mCar)mTarget=mCar;else if(near(mTarget,24)&&Math.abs(mCar.spd)<40){exitVeh(true);player.car=null;cars=cars.filter(c=>c!==mCar);mCar=null;nextStep();}break;
    case 'destroy':mTarget=mCar;if(!mCar)return failMission('THE TARGET GOT AWAY.');if(mCar.wreck||mCar.burn>0||mCar.sink>0||mCar.disabled&&mCar.cls==='heli')nextStep();break;
    case 'lose':mTarget=null;if(wanted.stars===0)nextStep();break;
    case 'race':{const c=s.cps[cpIdx];mTarget={x:rc(c[0]),y:rc(c[1]),cp:1};if(player.car&&near(mTarget,30)){cpIdx++;sfx('cp');if(cpIdx>=s.cps.length){if(s.trial)finishTrial(s);nextStep();}}break;}
    case 'own':mTarget=spots[s.at];if(player.hasW[s.w])nextStep();break;
    case 'sell':{mTarget=null;if(!mCar||mCar.wreck)return failMission('MR. SCOOPS IS DESTROYED.');if(player.car!==mCar){mTarget=mCar;break;}
      if(Math.abs(mCar.spd)<12)for(const p of peds)if(!p.dead&&!p.bought&&!p.animal&&!p.law&&Math.hypot(p.x-mCar.x,p.y-mCar.y)<28){p.bought=true;mCount++;player.money+=25;floatText(p.x,p.y-8,'+$25 ICE CREAM!');sfx('coin');}
      if(mCount>=s.n)nextStep();break;}
    case 'speed':{mTarget=null;if(!mCar||mCar.wreck)return failMission('BOOM.');grace-=dt;
      if(player.car!==mCar&&grace<=0||(grace<=0&&Math.abs(mCar.spd)<s.min)){slowT+=dt;if(slowT>0.6){mCar.hp=-mCar.maxhp;mCar.burn=0.3;return failMission('THE BUS WENT BOOM.');}}else slowT=0;
      mTimer-=dt;if(mTimer<=0)nextStep();break;}
    case 'collect':mTarget=pickups.find(p=>p.mission)||null;if(missionItems>=mCount)nextStep();break;
    case 'wreck':mTarget=null;if(stats.wrecks-mBase>=s.n)nextStep();break;
    case 'frenzy':mTarget=null;if(stats.kills-mBase>=s.n)nextStep();break;
    case 'kill':case 'killin':{const alive=mPeds.filter(p=>!p.dead);mTarget=alive[0]||null;if(!alive.length)nextStep();break;}
    case 'inside':mTarget=player.inside?null:(doors.find(d=>d.id===s.id)||spots[s.at]);if(player.inside===s.id)nextStep();break;
    case 'heist':mTarget=player.inside?(inter&&!inter.vaultOpen?vaultPos():pickups.find(p=>p.mission&&p.inside===player.inside)||null):doors.find(d=>d.id==='BANK');if(!player.inside)break;if(inter&&inter.vaultOpen&&missionItems>=6)nextStep();break;
    case 'leave':mTarget=inter?inter.exit:null;if(!player.inside){setStars(3);nextStep();}break;
  }
}
missionHook.openVault=()=>{
  if(!inter||inter.vaultOpen)return;inter.vaultOpen=true;inter.img=renderInterior(inter.def,true);sfx('alarm');shake=5;
  for(let ty=0;ty<inter.h;ty++)for(let tx=0;tx<inter.w;tx++)if(inter.map[ty][tx]==='$'&&(tx+ty)%2===0)pickups.push({x:tx*T+8,y:ty*T+8,kind:'mcash',val:2000,t:0,mission:1,inside:player.inside});
  notify('','VAULT OPEN! ~g~GRAB THE BAGS~d~.');
};
missionHook.enterInterior=inn=>{const s=curStep();if(s&&s.type==='heist'&&inn.kind==='bank')enterStep();if(s&&s.type==='killin')enterStep();};
function missionDrive(c,dt){
  // Chad's helicopter: climbs off the roof and circles away from the player
  const a=Math.atan2(c.y-player.y,c.x-player.x)+Math.sin(worldT*0.5)*0.8;
  heliStep(c,{yaw:clamp(angDiff(c.a,a)*2,-1,1),fwd:0.8,lift:c.z<110?1:0},dt);
  c.x=clamp(c.x,200,MP-200);c.y=clamp(c.y,200,MP-200);
}
// where should the player head right now? (mission objective, then waypoint, then the next contact)
function elevatorPos(){if(!inter)return null;for(let ty=0;ty<inter.h;ty++)for(let tx=0;tx<inter.w;tx++)if(inter.map[ty][tx]==='E')return {x:tx*T+8,y:ty*T+T+8,inside:player.inside};return null;}
function vaultPos(){if(!inter)return null;for(let ty=0;ty<inter.h;ty++)for(let tx=0;tx<inter.w;tx++)if(inter.map[ty][tx]==='V')return {x:tx*T+T,y:ty*T+T+10,inside:player.inside};return null;}
function nextContact(){if(mission||story.idx>=STORY.length||STORY[story.idx].auto||story.readyT>0)return null;const g=CONTACTS[STORY[story.idx].giver],p=spots[g.spot];return {x:p.x,y:p.y,contact:g};}
function guideTarget(){
  const exitPt=()=>inter?{x:inter.exit.x,y:inter.exit.y-6,inside:player.inside,exit:1}:null;
  if(mission){
    const t=mTarget;if(!t)return null;
    if(player.inside){
      if(t.spr||t.inside===player.inside)return t;
      if(t.roof&&inter&&inter.kind==='hq'&&t.roof.id==='HQ')return elevatorPos();
      return exitPt();
    }
    if(t.inside&&!t.interior)return null;
    if(t.roof&&player.roof!==t.roof){const s=stairs.find(q=>q.b===t.roof);if(s)return {x:s.x,y:s.y,via:'stairs'};const d=doors.find(q=>q.b===t.roof);if(d)return {x:d.x,y:d.y,via:'door'};}
    return t;
  }
  if(player.inside)return (waypoint||nextContact())?exitPt():null;
  return waypoint||nextContact();
}
function objectiveText(){
  const s=curStep();if(!s)return null;
  switch(s.type){
    case 'race':return 'CHECKPOINT '+(cpIdx+1)+' / '+s.cps.length;
    case 'sell':return 'SALES '+mCount+' / '+s.n;
    case 'speed':return 'SPEED '+Math.round(Math.abs(mCar?mCar.spd:0)/2)+' MPH   (MIN '+Math.round(s.min/2)+')';
    case 'collect':return 'COLLECTED '+missionItems+' / '+mCount;
    case 'wreck':return 'WRECKED '+(stats.wrecks-mBase)+' / '+s.n;
    case 'frenzy':return 'KILLS '+(stats.kills-mBase)+' / '+s.n;
    case 'kill':case 'killin':return 'TARGETS LEFT: '+mPeds.filter(p=>!p.dead).length;
    case 'heist':return 'CASH BAGS '+missionItems+' / 6';
  }
  return null;
}

// ============================================================ SIDE JOBS
function randomCurbSpot(minD,maxD){
  for(let i=0;i<200;i++){const a=rnd(0,TAU),d=rnd(minD,maxD),x=player.x+Math.cos(a)*d,y=player.y+Math.sin(a)*d;if(tAtP(x,y)===TSW&&isRoadT(tAtP(x,y+16))||tAtP(x,y)===TSW&&isRoadT(tAtP(x,y-16)))return {x,y};}
  return {x:spots.GARAGE.x,y:spots.GARAGE.y};
}
function startTaxi(){
  const fare=()=>{const a=randomCurbSpot(250,800),b=randomCurbSpot(600,1400),pay=Math.round(60+Math.hypot(a.x-b.x,a.y-b.y)*0.2);
    return {title:'TAXI DUTY',side:'taxi',reward:pay,steps:[{type:'goto',at:a,car:true,time:45,msg:'Pick up the ~b~passenger~d~.',pass:1},{type:'goto',at:b,car:true,time:Math.round(Math.hypot(a.x-b.x,a.y-b.y)/90+15),msg:'Take them to their ~y~destination~d~.'}],next:()=>{stats.fares++;if(player.car&&player.car.type==='taxi')setTimeout(()=>{if(!mission&&player.car&&player.car.type==='taxi')beginMission(fare());},2500);}};};
  beginMission(fare());
}
function startPizza(){
  const m={title:'PIZZA.NET DELIVERY',side:'pizza',reward:300,steps:[{type:'getin',car:'moped',where:'lane:PIZZA',msg:'Hop on the delivery ~b~scooter~d~.'}]};
  for(let i=0;i<3;i++)m.steps.push({type:'goto',at:randomCurbSpot(400,1000),car:true,time:40,msg:'Deliver pizza #'+(i+1)+'. Hot and fast!'});
  playCutscene([['PIZZA','PIZZA.NET! YOU ORDER ON THE WEB, WE DELIVER BEFORE THE PAGE LOADS. YOU ARE HIRED.']],()=>beginMission(m));
}
function startMayhem(p){
  if(mission){notify('','FINISH WHAT YOU ARE DOING FIRST.');return false;}
  giveWeapon(p.w,p.w===9?15:p.w===7?600:300);player.w=p.w;
  beginMission({title:'RAMPAGE!',side:'mayhem',reward:5000,steps:[{type:'frenzy',n:15,time:45,lock:1,msg:'~r~RAMPAGE!~d~ Take out 15 people in 45 seconds. The cops are on a donut break.'}]});
}
const TRIALS=[];
function initTrials(){
  RACES.DASH=makeRace([spots.TAMA,spots.MART3,spots.GARAGE]);
  RACES.CITY=makeRace([spots.BEACH,spots.HOSPITAL,spots.MOTEL,spots.POLICE,spots.BEACH]);
  RACES.COUNTY=makeRace([spots.MART3,spots.OBSERVATORY,spots.AIRFIELD,spots.MART3]);
  TRIALS.length=0;
  for(const [name,key] of [['CITY SPRINT','CITY'],['COUNTY LOOP','COUNTY']]){const R=RACES[key],n=R.cps[0],p=laneSpawn({x:rc(n[0])+60,y:rc(n[1])+60});TRIALS.push({name,x:p.x,y:p.y,cps:R.cps,par:R.time});}
}
let trialStart=0;
function startTrial(tr){
  trialStart=worldT;
  beginMission({title:'TIME TRIAL: '+tr.name,side:'trial',reward:1000,steps:[{type:'race',cps:tr.cps,time:tr.par,trial:tr,msg:'Beat the par time: ~y~'+tr.par+'s~d~.'}]});
}
function finishTrial(s){const t=worldT-trialStart,best=bests[s.trial.name];if(!best||t<best){bests[s.trial.name]=t;notify('','NEW BEST TIME: ~y~'+t.toFixed(1)+'s~d~');}}
let bests={};

// ============================================================ STOCK MARKET (PSE)
const STOCKS=[
  {sym:'PETZ',name:'PETS-R-ONLINE',p:42},{sym:'FAXO',name:'FAX-O-MATIC',p:18},{sym:'BEAN',name:'BEANIECORP',p:9},
  {sym:'Y2KS',name:'Y2K SOLUTIONS',p:6},{sym:'MDM',name:'MODEM TELECOM',p:24},{sym:'FPB',name:'FIRST PIXEL BANK',p:55},{sym:'VHS',name:'REWIND HOLDINGS',p:3},
];
let shares={},lastStockHour=-1;
for(const s of STOCKS){s.hist=[s.p];s.base=s.p;}
function stockTick(){const h=Math.floor(gameMin/60);if(h===lastStockHour)return;lastStockHour=h;for(const s of STOCKS){s.p=Math.max(0.5,s.p*(1+rnd(-0.06,0.065)));s.hist.push(s.p);if(s.hist.length>24)s.hist.shift();}}
function stockEvent(sym,ch){const s=STOCKS.find(q=>q.sym===sym);if(!s)return;s.p=Math.max(0.5,s.p*(1+ch));s.hist.push(s.p);notify('PSE NEWS',sym+(ch>0?' ~g~SOARS ':' ~r~CRASHES ')+Math.round(Math.abs(ch)*100)+'%~d~ ON TODAYS EVENTS.');}
