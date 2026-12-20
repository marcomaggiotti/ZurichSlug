// A portable toilet that turns into a walking battle robot. Step up to it,
// press ↑ and the booth shakes, flashes and rises on two legs: the drawn
// TOI-BOT (assets/toibot.png) with its horned head, red siren and machine
// gun. C opens the belly hatch and fires a Feldschlösschen can that catches
// fire and explodes. Arcade super-vehicle rules: it has its own health bar
// and soaks up every hit; ↓ + X ejects; wreck it and the hero pops out
// unhurt. Booths stand in every level. Movement goes through moveActor, so
// the robot walks the Langstrasse, the Badenerstrasse and the train roofs.
const ToiToi=(()=>{
  const ACCENT='#62b8ff', INK='#0a1530', FLAME='#ff8a1f', BOOTH_BLUE='#1f86e0';
  const BOOTH={w:22,h:44};
  // The robot's box in game units, standing and squatting.
  const ROBOT={w:30,h:58,squatH:43};
  // Seconds for each step of climbing in: door, shaking, unfolding.
  const BOARDING={enter:.42,shake:.5,unfold:.7};
  // How far past a booth or parked robot the hero can still reach it.
  const REACH=7;
  // Below this share of its armour the robot smokes and its bar turns red.
  const LOW_ARMOUR=.35;
  // Gameplay tuning: damage in enemy hit points, times in seconds, speeds
  // in game units per frame.
  const TUNE={
    armour:8,                      // hits it soaks on normal difficulty
    walkSpeed:1.3, jumpVy:-4.2, ejectVy:-3.6,
    squatRate:6,                   // a full squat takes 1/6 s
    landingFall:2.2, landingRadius:26, landingDamage:1.2,
    stompDamage:2, stompBounce:-2.6, stompCooldown:.45,
    gunCooldown:.13, gunDamage:.7, gunSpeed:6.2,   // about 5.4 damage a second
    cannonCooldown:2.8, canDamage:4, canRadius:30,
    ramDamage:.5, ramCooldown:.8, ramShove:200,
  };
  const state=()=>State.level?.toitoi||null;
  const robot=()=>state()?.robot||null;
  const riding=()=>!!(robot()?.mounted && robot().alive);
  const mid=e=>e.x+e.w/2;
  const upTap=()=>tapped('arrowup')||tapped('w');

  // The beer can and its explosion, cut from the drawn sheet by
  // tools/cut-beercan.py: [x, y, w, h, anchor x, anchor y] at 3 px per unit.
  const canArt=new Image();
  canArt.src='assets/beercan.png';
  const CAN=[[0,0,56,35,27.0,15.5],[58,0,68,35,40.1,17.3],[128,0,89,39,57.9,17.4],[219,0,126,68,83.4,31.2],[347,0,135,76,86.0,35.1]];
  const BOOM=[[0,78,41,39,20.7,7.2],[43,78,79,77,39.3,30.6],[124,78,112,102,56.1,51.0],[238,78,171,123,85.5,69.6],[411,78,235,151,117.3,94.8],[648,78,203,143,101.4,87.0],[853,78,188,99,93.9,44.4]];
  function canSprite(f,x,y,dir=1,rot=0,size=1) {
    if (!canArt.complete || !canArt.naturalWidth) return false;
    const [sx,sy,w,h,ax,ay]=f;
    ctx.save();
    ctx.imageSmoothingEnabled=true;
    ctx.translate(x,y);ctx.scale(dir,1);ctx.rotate(rot);ctx.scale(size/3,size/3);
    ctx.drawImage(canArt,sx,sy,w,h,-ax,-ay,w,h);
    ctx.restore();
    return true;
  }

  // The drawn TOI-BOT, cut from the sheet by tools/cut-toibot.py:
  // per animation [x, y, w, h, anchor x, anchor y]; the anchor is the
  // siren over the ground line. The sheet faces left.
  const botArt=new Image();
  botArt.src='assets/toibot.png';
  const BOT={"idle":[[0,0,122,149,72.0,151.0],[124,0,119,150,70.0,152.0],[245,0,119,150,69.0,152.0],[366,0,119,150,69.0,152.0],[487,0,119,149,67.5,151.0],[608,0,120,149,69.0,151.0],[730,0,119,150,69.0,152.0]],"walk":[[851,0,129,138,62.5,141.0],[982,0,162,141,62.0,141.0],[1146,0,173,141,71.0,141.0],[0,152,139,141,61.5,141.0],[141,152,149,141,55.0,141.0],[292,152,157,141,80.5,141.0],[451,152,147,141,60.5,141.0],[600,152,120,141,60.0,141.0]],"run":[[722,152,138,135,62.0,140.0],[862,152,192,135,63.0,138.0],[1056,152,181,136,64.0,138.0],[0,295,173,136,63.5,139.0],[175,295,179,138,66.0,140.0],[356,295,170,137,64.0,138.0],[528,295,158,134,62.0,135.0],[688,295,126,135,63.0,135.0]],"shoot":[[816,295,126,133,71.5,135.0],[944,295,147,132,87.0,134.0],[1093,295,146,131,91.0,134.0],[1241,295,147,132,90.5,135.0],[0,435,149,134,93.0,136.0]],"cannon":[[151,435,118,165,62.0,167.0],[271,435,120,164,60.5,167.0],[393,435,120,164,62.0,166.0],[515,435,121,172,80.5,174.0],[638,435,122,179,82.0,181.0],[762,435,124,182,78.5,185.0],[888,435,118,165,61.0,168.0],[1008,435,116,167,62.0,169.0]],"sign":{"idle":[[1126,435,47,47,75.0,55.5],[1175,435,47,47,73.0,56.5],[1224,435,47,47,72.0,56.5],[1273,435,47,47,72.0,56.5],[1322,435,47,47,72.0,55.5],[0,619,47,47,72.0,55.5],[49,619,47,47,72.0,56.5]],"walk":[[98,619,41,41,71.5,49.0],[141,619,45,45,69.5,48.5],[188,619,45,45,78.5,49.5],[235,619,45,45,69.5,48.5],[282,619,41,41,65.5,49.0],[325,619,41,41,86.5,49.0],[368,619,41,41,66.5,49.0],[411,619,41,41,66.5,49.0]],"run":[[454,619,41,41,72.5,44.0],0,0,[497,619,39,39,75.0,43.0],[538,619,39,39,76.0,43.0],[579,619,41,41,74.5,43.0],[622,619,39,39,73.0,44.0],[663,619,39,39,71.0,45.0]],"shoot":[[704,619,41,41,74.5,50.0],[747,619,41,41,90.5,49.0],[790,619,41,41,94.5,49.0],[833,619,41,41,94.5,50.0],[876,619,45,45,97.5,50.5]],"cannon":[[923,619,47,47,67.0,54.5],[972,619,47,47,65.0,55.5],[1021,619,47,47,67.0,54.5],[1070,619,47,47,66.0,63.5],[1119,619,47,47,67.0,70.5],[1168,619,47,47,68.0,75.5],[1217,619,49,49,66.5,57.5],[1268,619,47,47,66.0,56.5]]}};
  const botReady=()=>botArt.complete && botArt.naturalWidth>0;
  const BOT_SCALE=.41;                                   // game units per sheet pixel
  const BOT_SIZE={idle:1,walk:1,run:1,shoot:1.1,cannon:.92}; // rows are drawn at slightly different sizes
  const HIP=60;                                          // sheet pixels from the ground to the hips
  // Belly cannon timeline, [drawn frame, seconds] each. The can leaves at
  // CANNON_LAUNCH_AT and the feet stay planted until CANNON_PLANTED_UNTIL.
  const CANNON=[[0,.05],[1,.05],[2,.05],[3,.05],[4,.16],[5,.08],[6,.08],[7,.08]];
  const CANNON_LAUNCH_AT=.22, CANNON_PLANTED_UNTIL=.36, CANNON_END=CANNON.reduce((t,f)=>t+f[1],0);
  function cannonFrame(t) {
    for (const [f,d] of CANNON) {if (t<d) return f;t-=d;}
    return CANNON[CANNON.length-1][0];
  }

  // -- Booths and boarding ----------------------------------------------
  // Where each level keeps the booths.
  const spots={street:[430,2830],letzi:[140],stadium:[22],train:[44],limmat:[150,1300]};
  function setup(xs) {
    State.level.toitoi={booths:xs.map(x=>({x,w:BOOTH.w,h:BOOTH.h,state:'idle',t:0,shake:0})),robot:null,used:0};
  }
  function clear() {
    const p=State.player;
    if (riding() && p) restoreHeroBox(p);
    if (State.level) State.level.toitoi=null;
  }
  function restoreHeroBox(p) {
    const foot=p.y+p.h;
    Object.assign(p,{w:16,h:p.standingH||32,crouch:false,riding:false,hidden:false});
    p.y=foot-p.h;
  }
  // While mounted the hero IS the robot: same box, same position.
  function fitHeroToRobot(p,r) {
    const foot=r.y+r.h;
    p.riding=true; p.hidden=false;
    p.w=r.w; p.h=r.h; p.x=r.x; p.y=foot-r.h; p.facing=r.facing;
    p.vx=0; p.vy=r.vy; p.onGround=r.onGround;
  }
  function syncRobotToHero(r,p) {
    r.x=p.x; r.y=p.y; r.w=p.w; r.h=p.h; r.vy=p.vy; r.onGround=p.onGround;
  }
  // The parked robot or idle booth the hero is standing at, if any.
  function reachableRide(p) {
    const s=state();
    if (!s || !p?.alive || p.riding || p.boarding) return null;
    const r=s.robot;
    if (r && r.alive && !r.mounted && Math.abs(mid(p)-mid(r))<r.w/2+REACH && p.y+p.h>r.y+8) return r;
    return s.booths.find(b=>b.state==='idle' && Math.abs(mid(p)-b.x)<BOOTH.w/2+REACH && p.onGround)||null;
  }
  // Horizontal limits for the robot in the current scene.
  function bounds() {
    const len=State.level?.length||W;
    if (typeof Letzi!=='undefined' && Letzi.active()) return [Letzi.left(),Math.min(len,Letzi.right())];
    if (typeof Limmat!=='undefined' && Limmat.active()) return [State.camX+4,Math.min(len,State.camX+W-4)];
    if (Train.active()) return [-1e5,1e5];
    return [Math.max(0,State.camX+2),Math.min(len,State.camX+W-2)];
  }

  // Runs before the normal hero update. Returns true while the booth or the
  // robot owns the player.
  function drive(p,dt) {
    const s=state();
    if (!s) return false;
    for (const b of s.booths) advanceBooth(b,p,dt);
    const r=s.robot;
    if (r) tickRobot(r,dt);
    if (p.boarding) {walkIntoBooth(p,dt);return true;}
    if (!p.alive) return false;
    if (!p.riding) return tryBoarding(p,s);
    if (!r || !r.alive) {restoreHeroBox(p);return false;}
    pilot(p,r,dt);
    return true;
  }
  // Climbing in: the door shuts, the booth shakes, then it unfolds.
  function advanceBooth(b,p,dt) {
    b.t+=dt; b.shake=Math.max(0,b.shake-dt);
    if (b.state==='enter' && b.t>=BOARDING.enter) {b.state='shake';b.t=0;AudioFX.dent();}
    else if (b.state==='shake' && b.t>=BOARDING.shake) {b.state='unfold';b.t=0;AudioFX.heavy();burst(b.x,GROUND_BASE-4,12,ACCENT);}
    else if (b.state==='unfold' && b.t>=BOARDING.unfold) {
      b.state='gone';
      assembleRobot(b,p);
    }
  }
  function walkIntoBooth(p,dt) {
    const b=p.boarding;
    p.vx=0;p.vy=0;
    if (b.state==='enter') p.x+=(b.x-p.w/2-p.x)*Math.min(1,dt*14);
    if (b.state==='gone') p.boarding=null;
  }
  // ↑ at a booth starts climbing in; at a parked robot it remounts.
  function tryBoarding(p,s) {
    const target=reachableRide(p);
    if (!target || !upTap()) return false;
    if (target.robot) mount(p,target);
    else enterBooth(p,target,s);
    return true;
  }
  function enterBooth(p,b,s) {
    b.state='enter';b.t=0;b.shake=.5;
    p.boarding=b;p.hidden=true;p.vx=0;
    s.used++;
    AudioFX.ui();
    caption('Besetzt!', Crew.current().name, 1);
  }

  // -- The robot ---------------------------------------------------------
  function assembleRobot(b,p) {
    const s=state();
    const hp=robotArmour();
    s.robot={robot:true,x:b.x-ROBOT.w/2,y:GROUND_BASE-ROBOT.h,w:ROBOT.w,h:ROBOT.h,hp,maxHp:hp,alive:true,mounted:false,
      facing:p.facing||1,vx:0,vy:0,onGround:true,shootCd:0,blastCd:0,flash:0,hurt:0,t:0,walk:0,
      squat:0,unfold:1,stompCd:0,ramCd:0,explodeT:0,barrel:0,lean:0,boot:0,shootT:0,shots:0,cannonT:null};
    p.y=GROUND_BASE-p.h;
    mount(p,s.robot);
    State.shake=4;
    floatText(b.x-24,GROUND_BASE-70,'TOI-BOT!',ACCENT);
    caption('TOI-BOT online. Bier-Kanone bereit!', 'TOI-BOT', 2);
  }
  // A shield, not a free pass: a little more armour on easy, less on hard.
  function robotArmour() {
    const cfg=difficultyConfig();
    return Math.round(TUNE.armour*(cfg.playerHp>=9?1.25:cfg.playerHp<=6?.85:1));
  }
  function mount(p,r) {
    r.mounted=true;r.boot=.5;
    p.boarding=null;
    fitHeroToRobot(p,r);
    p.invuln=Math.max(p.invuln,.3);
    AudioFX.pickup();
  }
  function eject(p,r,hurt=false) {
    r.mounted=false;r.cannonT=null;
    syncRobotToHero(r,p);
    restoreHeroBox(p);
    p.x=mid(r)-p.w/2;
    p.y=r.y-p.h+12;
    p.vy=TUNE.ejectVy;p.vx=0;p.onGround=false;
    p._airJumpReady=true;
    p.invuln=Math.max(p.invuln,hurt?1.6:.6);
    standRobotUp(r);
    AudioFX.jump();
  }
  // Stand an empty robot back up to full height.
  function standRobotUp(r) {
    const foot=r.y+r.h;r.h=ROBOT.h;r.y=foot-ROBOT.h;r.squat=0;
  }

  const TIMERS=['flash','hurt','shootCd','blastCd','stompCd','ramCd','boot'];
  function tickRobot(r,dt) {
    r.t+=dt;
    for (const k of TIMERS) r[k]=Math.max(0,r[k]-dt);
    r.shootT=Math.max(0,(r.shootT||0)-dt);
    if (!r.alive) {
      r.explodeT=Math.max(0,r.explodeT-dt);
      if (r.explodeT===0) state().robot=null;
      return;
    }
    if (!r.mounted) settleParked(r,dt);
  }
  // A parked robot settles and powers down, head bowed.
  function settleParked(r,dt) {
    r.vx=0;
    r.vy=Math.min(6,r.vy+.2);r.y+=r.vy;
    if (r.y+r.h>=GROUND_BASE) {r.y=GROUND_BASE-r.h;r.vy=0;r.onGround=true;}
    r.lean+=(0-r.lean)*Math.min(1,dt*6);
  }

  // The hero's box is the truth (a train fall or a shove moves the hero,
  // not the robot), so the robot copies it before and after every move.
  function pilot(p,r,dt) {
    const mx=moveX();
    syncRobotToHero(r,p);
    const crouch=crouchHeld() && p.onGround;
    if (crouch && jumpTap()) {eject(p,r);return;}
    r.squat=clamp(r.squat+(crouch?dt*TUNE.squatRate:-dt*TUNE.squatRate),0,1);
    const planted=advanceCannon(r,dt);
    const speed=steer(r,mx,crouch,planted,dt);
    footsteps(p,r,speed,dt);
    if (jumpTap() && p.onGround && !crouch && !planted) {p.vy=TUNE.jumpVy;p.onGround=false;AudioFX.jump();}
    const wasAir=!p.onGround, fall=p.vy;
    walk(p,r,speed,dt);
    if (State.level.train?.fall) {syncRobotToHero(r,p);return;}
    if (p.onGround && wasAir && fall>TUNE.landingFall) heavyLanding(p);
    if (p.vy>1 && r.stompCd<=0) stomp(p,r);
    syncRobotToHero(r,p);
    p.crouch=r.squat>.5;
    p.anim='idle';
    if ((shootHeld()||shootTap()) && r.shootCd<=0 && !planted) fireGun(p,r,speed);
    if (grenadeTap() && r.blastCd<=0 && r.cannonT==null) fireCannon(p,r);
    if (r.ramCd<=0 && Math.abs(speed)>.2) ram(r);
  }
  // Belly cannon: the robot plants its feet, the hatch drops open and the
  // can leaves on the fire frame. True while the feet are planted.
  function advanceCannon(r,dt) {
    if (r.cannonT==null) return false;
    const before=r.cannonT;
    r.cannonT+=dt;
    if (before<CANNON_LAUNCH_AT && r.cannonT>=CANNON_LAUNCH_AT) launchCan(r);
    const planted=r.cannonT<CANNON_PLANTED_UNTIL;
    if (r.cannonT>=CANNON_END) r.cannonT=null;
    return planted;
  }
  // Turning, walking speed and the forward lean. Returns the speed.
  function steer(r,mx,crouch,planted,dt) {
    if (mx && !crouch && !planted) r.facing=Math.sign(mx);
    const speed=crouch||planted?0:mx*TUNE.walkSpeed;
    r.vx=speed;
    r.lean+=((speed?.09*Math.sign(speed)*r.facing:0)-r.lean)*Math.min(1,dt*8);
    return speed;
  }
  // Every step lands with a thud, a little shake and a puff of dust.
  function footsteps(p,r,speed,dt) {
    const before=r.walk;
    r.walk+=Math.abs(speed)*dt*6.5;
    const newStep=Math.floor(r.walk/Math.PI)!==Math.floor(before/Math.PI);
    if (!(p.onGround && Math.abs(speed)>.1 && newStep)) return;
    State.shake=Math.max(State.shake,1.2);
    AudioFX.land();
    State.particles.push({x:mid(r)-r.facing*6,y:p.y+p.h-2,vx:-r.facing*.3,vy:-.25,t:.3,col:'#b8c4dd',s:2});
  }
  // Height first (squatting), then move like any actor in this scene,
  // kept inside the scene's limits.
  function walk(p,r,speed,dt) {
    const h=Math.round(ROBOT.h-r.squat*(ROBOT.h-ROBOT.squatH));
    if (h!==p.h) {p.y+=p.h-h;p.h=h;}
    p.facing=r.facing;
    p.vx=speed;
    moveActor(p,dt);
    const [left,right]=bounds();
    if (p.x<left) {p.x=left;p.vx=0;}
    if (p.x>right-p.w) {p.x=right-p.w;p.vx=0;}
  }
  // Super-vehicle landing: a heavy thud that rattles nearby enemies.
  function heavyLanding(p) {
    State.shake=Math.max(State.shake,3);
    AudioFX.heavy();
    burst(mid(p),p.y+p.h-2,10,'#cfd8ec');
    for (const en of State.entities) {
      if (!en.alive || en.type!=='enemy' || en.boss) continue;
      if (Math.abs(mid(en)-mid(p))<TUNE.landingRadius && en.y+en.h>p.y+p.h-6) damageEnemy(en,TUNE.landingDamage,mid(p));
    }
  }
  // Landing on an enemy stomps it and bounces the robot back up.
  function stomp(p,r) {
    const feet={x:p.x+3,y:p.y+p.h-4,w:p.w-6,h:6};
    for (const en of State.entities) {
      if (!en.alive || en.type!=='enemy') continue;
      if (aabb(feet,en)) {damageEnemy(en,TUNE.stompDamage,mid(p));p.vy=TUNE.stompBounce;r.stompCd=TUNE.stompCooldown;AudioFX.dent();break;}
    }
  }
  // Twin vulcan, out of the drawn gun's muzzle. It sinks with the squat, so
  // a crouching robot still hits kneeling cashiers and shopping trolleys.
  function fireGun(p,r,speed) {
    r.shootCd=TUNE.gunCooldown;r.flash=.06;r.barrel=(r.barrel+1)%2;
    r.shootT=.18;r.shots=(r.shots||0)+1;
    const y=r.y+26.5+r.barrel*2;
    const x=r.facing>0?mid(r)+30:mid(r)-36;
    fireBullet({x,y,vx:TUNE.gunSpeed*r.facing,vy:(r.barrel?.12:-.12),dmg:TUNE.gunDamage,from:'player',kind:'heavy',w:6,h:3,life:.9});
    // Standing, the drawn firing frames carry their own flash.
    if (!botReady() || Math.abs(speed)>.1 || !p.onGround) State.particles.push({x,y:y+1,vx:.4*r.facing,vy:0,t:.06,col:'#fff',s:8,sprite:'muzzle'});
    if (r.barrel) AudioFX.heavy();
  }
  // C: on the ground the hatch opens first (see advanceCannon); in the air
  // the can leaves at once.
  function fireCannon(p,r) {
    r.blastCd=TUNE.cannonCooldown;
    if (p.onGround && botReady()) {r.cannonT=0;AudioFX.dent();}
    else launchCan(r);
  }
  // Walking into an enemy deals light damage and shoves it away.
  function ram(r) {
    for (const en of State.entities) {
      if (!en.alive || en.type!=='enemy' || en.boss) continue;
      if (aabb(r,en)) {damageEnemy(en,TUNE.ramDamage,mid(r));Night.launch(en,r.facing,TUNE.ramShove);r.ramCd=TUNE.ramCooldown;break;}
    }
  }
  // A Feldschlösschen can out of the belly hatch. It leaves slowly, picks up
  // speed, catches fire and blows up on whatever it hits.
  function launchCan(r) {
    r.flash=.1;
    const y=r.y+20, x=mid(r)+r.facing*6-5;
    fireBullet({x,y,vx:2.2*r.facing,dmg:TUNE.canDamage,from:'player',kind:'beer',w:10,h:7,life:1.8,radius:TUNE.canRadius,accel:.32,max:7.2});
    for (let i=0;i<5;i++) State.particles.push({x:mid(r)+r.facing*(4+i*2),y:y+4,vx:r.facing*(.3+Math.random()*.6),vy:-.2-Math.random()*.4,t:.5,col:'#d8c8b0',s:3});
    AudioFX.grenade();
    floatText(mid(r)-14,r.y-12,'PROST!',ACCENT);
  }

  // Called by damagePlayer. The robot soaks up the hit for its pilot.
  function absorb(dmg=1) {
    const p=State.player, r=robot();
    if (!p?.riding || !r?.alive || p.invuln>0) return false;
    breakCombo();
    r.hp-=dmg;r.hurt=.2;
    p.invuln=.4;
    AudioFX.dent();
    State.shake=Math.max(State.shake,2);
    burst(mid(r),r.y+20,6,'#9fd2ff');
    if (r.hp<=2 && r.hp+dmg>2) caption('TOI-BOT: Warnung! Tank fast voll!', 'TOI-BOT', 1.6);
    if (r.hp<=0) wreck(p,r);
    return true;
  }
  function wreck(p,r) {
    r.alive=false;r.explodeT=.9;r.hp=0;
    eject(p,r,true);
    for (const [dx,dy,size] of [[0,10,1.2],[-8,26,1],[9,40,1.1]]) explosionBurst(mid(r)+dx,r.y+dy,size,'#7cc4ff');
    AudioFX.explode(1.2);
    State.shake=6;
    caption('TOI-BOT kaputt! Raus da!', Crew.current().name, 1.4);
  }
  function respawn(p) {
    const r=robot();
    if (r && r.mounted) {r.mounted=false;syncRobotToHero(r,p);standRobotUp(r);}
    restoreHeroBox(p);
    p.boarding=null;
  }
  // Leave the robot behind when the scene changes.
  function park(p) {
    const r=robot();
    if (r?.mounted) {r.mounted=false;restoreHeroBox(p);}
    if (state()) state().robot=null;
  }

  // -- Drawing -----------------------------------------------------------
  const rect=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
  // The street booth from the mecha atlas, foot at (0,0). The door swings
  // open (door 0..1) as the hero steps in. A plain box until the art loads.
  function drawCabin(shake=0,door=0) {
    ctx.save();
    if (shake) ctx.translate(Math.sin(State.runTime*70)*shake*1.6,0);
    if (!Mecha.part('booth',0,0)) rect(-BOOTH.w/2,-BOOTH.h,BOOTH.w,BOOTH.h,BOOTH_BLUE);
    else if (door>0) {
      rect(-8.4,-BOOTH.h+7,16.8*door,BOOTH.h-8,'#08142c');
      rect(-8.4+16.8*door,-BOOTH.h+7,1.2,BOOTH.h-8,ACCENT);
    }
    ctx.restore();
  }
  // Which drawn frame the robot shows.
  function botPose(r) {
    if (!r.alive || !r.mounted) return ['idle',0];
    if (r.cannonT!=null) return ['cannon',cannonFrame(r.cannonT)];
    if (!r.onGround) return ['run',r.vy<-1.2?4:r.vy<1.2?3:0];
    if (Math.abs(r.vx)>.1) return ['walk',Math.floor(r.walk/(Math.PI*2)*8)%8];
    if (r.shootT>0) return ['shoot',r.flash>0?1+r.shots%4:0];
    return ['idle',Math.floor(r.t*7)%7];
  }
  // One frame, feet on the ground under the robot's box. Squatting folds
  // the legs and sinks the body onto them; rise<1 grows the legs out from
  // under the booth (the transformation).
  function drawBot(r,anim,i,rise=1) {
    const [sx,sy,w,h,ax,ay]=BOT[anim][i];
    const scale=BOT_SCALE*(BOT_SIZE[anim]||1);
    const squatDrop=Math.max(0,ROBOT.h-r.h)/scale;      // in sheet pixels
    const legTop=Math.round(ay-HIP);
    let legStretch=1, bodyDrop=0;
    if (rise<1) {legStretch=Math.max(.06,rise);bodyDrop=HIP*(1-legStretch);}
    else if (squatDrop>.5) {legStretch=(HIP-squatDrop*.7)/HIP;bodyDrop=squatDrop;}
    ctx.save();
    ctx.translate(Math.round(mid(r)*4)/4,Math.round(r.y+r.h));
    ctx.scale(-r.facing*scale,scale);
    ctx.imageSmoothingEnabled=true;
    if (legStretch<1 && legTop>0) {
      // Squashed legs, then the body lowered onto them.
      ctx.drawImage(botArt,sx,sy+legTop,w,h-legTop,-ax,-HIP*legStretch,w,(h-legTop)*legStretch);
      ctx.drawImage(botArt,sx,sy,w,legTop,-ax,-ay+bodyDrop,w,legTop);
    } else {bodyDrop=0;ctx.drawImage(botArt,sx,sy,w,h,-ax,-ay,w,h);}
    if (r.facing>0) drawUprightSticker(anim,i,ax,ay,bodyDrop);
    ctx.restore();
  }
  // Facing right the frame is mirrored: lay the TOI TOI sticker back on the
  // right way round so it doesn't read "IOT IOT".
  function drawUprightSticker(anim,i,ax,ay,bodyDrop) {
    const sticker=BOT.sign[anim]?.[i];
    if (!sticker) return;
    const [px,py,pw,ph,cx,cy]=sticker;
    ctx.translate(cx-ax,cy-ay+bodyDrop);
    ctx.scale(-1,1);
    ctx.drawImage(botArt,px,py,pw,ph,-pw/2,-ph/2,pw,ph);
  }
  function drawRobot(r) {
    const x=mid(r), foot=r.y+r.h;
    ctx.save();
    if (!r.alive) ctx.globalAlpha=clamp(r.explodeT/.9,0,1);
    ctx.fillStyle='rgba(0,0,0,.35)';
    ctx.beginPath();ctx.ellipse(x,foot-1,19,3.2,0,0,Math.PI*2);ctx.fill();
    if (r.hurt>0 && Math.floor(r.hurt*40)%2===0) ctx.filter='brightness(1.9)';
    else if (!r.mounted && r.alive) ctx.filter='brightness(.72) saturate(.85)';
    if (botReady()) {
      const [anim,i]=botPose(r);
      drawBot(r,anim,i);
    } else {
      // Until the robot art loads, it looks like its booth.
      ctx.save();ctx.translate(x,foot);drawCabin();ctx.restore();
    }
    ctx.filter='none';
    if (r.alive && r.hp<=r.maxHp*LOW_ARMOUR) drawDamageSmoke(r,x);
    ctx.restore();
    if (r.alive && r.mounted) drawRobotHealth(r,x);
  }
  // Low armour: sparks and smoke from the seams of the booth.
  function drawDamageSmoke(r,x) {
    const top=r.y+(r.h<ROBOT.h?4:0);
    if (Math.floor(r.t*9)%3===0) rect(x-9+((r.t*31)%18),top+6+((r.t*53)%22),1.5,1.5,'#ffd65c');
    if (Math.floor(r.t*5)%4===0) State.particles.push({x:x+((r.t*37)%12)-6,y:top+8,vx:0,vy:-.4,t:.6,col:'#5a5a62',s:3});
  }
  function drawRobotHealth(r,x) {
    const w=30,bx=Math.round(x-w/2),by=Math.round(r.y-12);
    rect(bx-1,by-1,w+2,4,INK);
    rect(bx,by,w*clamp(r.hp/r.maxHp,0,1),2,r.hp<=r.maxHp*LOW_ARMOUR?'#ff6a7a':ACCENT);
  }
  function drawBooth(b) {
    if (b.state==='gone') return;
    if (b.state==='unfold' && botReady()) {drawRobotRising(b);return;}
    ctx.save();
    ctx.fillStyle='rgba(0,0,0,.3)';
    ctx.beginPath();ctx.ellipse(b.x,GROUND_BASE-1,13,2.5,0,0,Math.PI*2);ctx.fill();
    ctx.translate(b.x,GROUND_BASE);
    const door=b.state==='enter'?Math.sin(clamp(b.t/BOARDING.enter,0,1)*Math.PI):0;
    drawCabin(b.state==='shake'?1:b.shake>0?.35:0,door);
    if (b.state==='shake') {
      for (let i=0;i<3;i++) rect(-14+i*12,-BOOTH.h-4-((b.t*40+i*7)%9),2,2,'#cfe8ff');
    }
    ctx.restore();
    drawBoothPrompt(b);
  }
  // A flash, then the legs push the robot up out of the booth.
  function drawRobotRising(b) {
    const u=clamp(b.t/BOARDING.unfold,0,1), rise=1-(1-u)*(1-u);
    const pose={x:b.x-ROBOT.w/2,y:GROUND_BASE-ROBOT.h,w:ROBOT.w,h:ROBOT.h,facing:State.player?.facing||1};
    ctx.save();
    ctx.fillStyle='rgba(0,0,0,.35)';
    ctx.beginPath();ctx.ellipse(b.x,GROUND_BASE-1,19,3.2,0,0,Math.PI*2);ctx.fill();
    ctx.filter='brightness('+(1+2.2*(1-u)*(1-u)).toFixed(2)+')';
    drawBot(pose,'idle',0,rise);
    ctx.restore();
    if (Math.floor(b.t*20)%3===0) rect(b.x-12+((b.t*97)%24),GROUND_BASE-8-((b.t*61)%30),1.5,1.5,'#fff2c8');
  }
  function drawBoothPrompt(b) {
    const p=State.player;
    if (!(b.state==='idle' && p && Math.abs(mid(p)-b.x)<60 && !p.riding)) return;
    const y=GROUND_BASE-BOOTH.h-15+Math.sin(State.runTime*6)*1.5;
    rect(b.x-22,y,44,11,'#0a1530e8');rect(b.x-22,y,44,1,ACCENT);
    ctx.fillStyle=ACCENT;ctx.font='bold 7px monospace';ctx.textAlign='center';ctx.textBaseline='alphabetic';
    ctx.fillText('↑ TOI-BOT',b.x,y+8.5);
    ctx.textAlign='left';
  }
  function draw() {
    const s=state();
    if (!s) return;
    for (const b of s.booths) drawBooth(b);
    const r=s.robot, p=State.player;
    if (r && (r.alive || r.explodeT>0) && !(r.mounted && p && !p.alive) && !State.level.train?.fall) drawRobot(r);
    if (r && r.alive && !r.mounted && p && !p.riding && Math.abs(mid(p)-mid(r))<50) drawRidePrompt(r);
  }
  function drawRidePrompt(r) {
    const y=r.y-26;
    rect(mid(r)-15,y,30,10,'#0a1530e8');
    ctx.fillStyle=ACCENT;ctx.font='bold 7px monospace';ctx.textAlign='center';
    ctx.fillText('↑ RIDE',mid(r),y+8);ctx.textAlign='left';
  }
  // The can in flight: plain, streaking, then on fire with sparks.
  function drawBullet(b) {
    if (b.kind!=='beer') return false;
    const age=b.age||0, dir=Math.sign(b.vx)||1;
    const i=age<.06?0:age<.13?1:age<.2?2:3+Math.floor(age*16)%2;
    const x=b.x+b.w/2, y=b.y+b.h/2;
    if (!canSprite(CAN[i],x,y,dir,.22+Math.sin(age*30)*.04)) {
      rect(b.x,b.y,b.w,b.h,INK);rect(b.x+1,b.y+1,b.w-2,b.h-2,'#3a5aa8');rect(b.x+3,b.y+2,b.w-6,b.h-4,'#f0e2c0');
    }
    return true;
  }
  // The blast, frame by frame from the first spark to the last smoke.
  function canBlast(x,y,b) {
    explodeAt(x,y,b.radius||30,b.dmg,'player',true);
    boom(x,y);
  }
  // The drawn explosion on its own, at any size (the Coop going up uses it too).
  function boom(x,y,size=1) {
    State.particles.push({x,y,vx:0,vy:0,t:.72,life:.72,s:size,gravity:0,sprite:'beerboom',col:FLAME});
  }
  function drawBoom(pt,ratio) {
    const f=Math.min(6,Math.floor((1-ratio)*7));
    ctx.globalAlpha=Math.min(1,ratio*3.5);
    if (!canSprite(BOOM[f],pt.x,pt.y,1,0,pt.s||1)) {ctx.fillStyle=FLAME;ctx.fillRect(pt.x-4,pt.y-4,8,8);}
    ctx.globalAlpha=1;
    return true;
  }
  // The robot's health in the HUD, in every level.
  function hud() {
    const r=robot();
    if (!r || !r.alive || !r.mounted) return;
    ctx.save();
    rect(0,55,76,13,'#0a1530f0');rect(0,55,2,13,ACCENT);
    ctx.fillStyle=ACCENT;ctx.font='bold 8px monospace';ctx.textAlign='left';ctx.textBaseline='alphabetic';
    ctx.fillText('TOI-BOT',5,64);
    for (let i=0;i<r.maxHp;i++) rect(44+i*2.2,59,1.6,5,i<r.hp?ACCENT:'#2a3550');
    ctx.restore();
  }
  function status() {
    const s=state(), r=s?.robot;
    return s ? {booths:s.booths.map(b=>b.state),used:s.used,riding:riding(),
      robot:r?{hp:r.hp,maxHp:r.maxHp,alive:r.alive,mounted:r.mounted,x:r.x,h:r.h}:null} : null;
  }
  return {setup,clear,drive,absorb,respawn,park,draw,drawBullet,canBlast,drawBoom,boom,hud,riding,robot,status,
    near:reachableRide,spots,botPose,hidden:()=>!!State.player?.hidden};
})();
