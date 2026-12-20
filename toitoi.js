// A blue portable toilet that turns into a walking battle robot. Step up to
// it, press ↑ and the booth shakes, then rises on two long legs: shoulder
// pylons swing up, a horned head pops out of the roof and a twin vulcan arm
// folds down. C fires a Feldschlösschen can that catches fire and explodes. Arcade super-vehicle rules: it has its own health bar and soaks
// up every hit; ↓ + X ejects; wreck it and the hero pops out unhurt.
// Booths stand in every level. Movement goes through moveActor, so the robot
// walks the Langstrasse, the Badenerstrasse and the train's carriage roofs.
const ToiToi=(()=>{
  const blue='#1f86e0', light='#62b8ff', deep='#0b4f9c', ink='#0a1530', steel='#33405e', chrome='#a9bddc';
  const white='#e9eff7', shade='#aeb9cc', orange='#ff8a1f', amber='#ffcf4a', eye='#9dff5a';
  const booth={w:22,h:44}, tall=58, low=43, wide=30;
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

  // Where each level keeps the booths.
  const spots={street:[430,2830],letzi:[140],stadium:[22],train:[44]};
  function setup(xs) {
    State.level.toitoi={booths:xs.map(x=>({x,w:booth.w,h:booth.h,state:'idle',t:0,shake:0})),robot:null,used:0};
  }
  function clear() {
    const p=State.player;
    if (riding() && p) restore(p);
    if (State.level) State.level.toitoi=null;
  }
  function restore(p) {
    const foot=p.y+p.h;
    Object.assign(p,{w:16,h:p.standingH||32,crouch:false,riding:false,hidden:false});
    p.y=foot-p.h;
  }
  // While mounted the player IS the robot: same box, same position.
  function fit(p,r) {
    const foot=r.y+r.h;
    p.riding=true; p.hidden=false;
    p.w=r.w; p.h=r.h; p.x=r.x; p.y=foot-r.h; p.facing=r.facing;
    p.vx=0; p.vy=r.vy; p.onGround=r.onGround;
  }
  function follow(r,p) {
    r.x=p.x; r.y=p.y; r.w=p.w; r.h=p.h; r.vy=p.vy; r.onGround=p.onGround;
  }
  function near(p) {
    const s=state();
    if (!s || !p?.alive || p.riding || p.boarding) return null;
    const r=s.robot;
    if (r && r.alive && !r.mounted && Math.abs(mid(p)-mid(r))<r.w/2+7 && p.y+p.h>r.y+8) return r;
    return s.booths.find(b=>b.state==='idle' && Math.abs(mid(p)-b.x)<booth.w/2+7 && p.onGround)||null;
  }
  // Horizontal limits for the robot in the current scene.
  function bounds() {
    const len=State.level?.length||W;
    if (typeof Letzi!=='undefined' && Letzi.active()) return [Letzi.left(),Math.min(len,Letzi.right())];
    if (Train.active()) return [-1e5,1e5];
    return [Math.max(0,State.camX+2),Math.min(len,State.camX+W-2)];
  }

  // Runs before the normal hero update. Returns true while the booth or the
  // robot owns the player.
  function drive(p,dt) {
    const s=state();
    if (!s) return false;
    for (const b of s.booths) {
      b.t+=dt; b.shake=Math.max(0,b.shake-dt);
      if (b.state==='enter' && b.t>=.42) {b.state='shake';b.t=0;AudioFX.dent();}
      else if (b.state==='shake' && b.t>=.5) {b.state='unfold';b.t=0;AudioFX.heavy();burst(b.x,GROUND_BASE-4,12,light);}
      else if (b.state==='unfold' && b.t>=.7) {
        b.state='gone';
        build(b,p);
      }
    }
    const r=s.robot;
    if (r) tickRobot(r,dt);
    if (p.boarding) {
      const b=p.boarding;
      p.vx=0;p.vy=0;
      if (b.state==='enter') p.x+=(b.x-p.w/2-p.x)*Math.min(1,dt*14);
      if (b.state==='gone') p.boarding=null;
      return true;
    }
    if (!p.alive) return false;
    if (!p.riding) {
      const target=near(p);
      if (target && upTap()) {
        if (target.robot) mount(p,target);
        else {
          target.state='enter';target.t=0;target.shake=.5;
          p.boarding=target;p.hidden=true;p.vx=0;
          s.used++;
          AudioFX.ui();
          caption('Besetzt!', Crew.current().name, 1);
        }
        return true;
      }
      return false;
    }
    if (!r || !r.alive) {restore(p);return false;}
    pilot(p,r,dt);
    return true;
  }

  function build(b,p) {
    const s=state();
    const cfg=difficultyConfig();
    // Eight hits of armour on normal: a shield, not a free pass.
    const hp=Math.round(8*(cfg.playerHp>=9?1.25:cfg.playerHp<=6?.85:1));
    s.robot={robot:true,x:b.x-wide/2,y:GROUND_BASE-tall,w:wide,h:tall,hp,maxHp:hp,alive:true,mounted:false,
      facing:p.facing||1,vx:0,vy:0,onGround:true,shootCd:0,blastCd:0,flash:0,hurt:0,t:0,walk:0,
      squat:0,unfold:1,stompCd:0,ramCd:0,explodeT:0,barrel:0,lean:0,boot:0};
    p.y=GROUND_BASE-p.h;
    mount(p,s.robot);
    State.shake=4;
    floatText(b.x-24,GROUND_BASE-70,'TOI-BOT!',light);
    caption('TOI-BOT online. Spül-Kanone bereit!', 'TOI-BOT', 2);
  }
  function mount(p,r) {
    r.mounted=true;r.boot=.5;
    p.boarding=null;
    fit(p,r);
    p.invuln=Math.max(p.invuln,.3);
    AudioFX.pickup();
  }
  function eject(p,r,hurt=false) {
    r.mounted=false;
    follow(r,p);
    restore(p);
    p.x=mid(r)-p.w/2;
    p.y=r.y-p.h+12;
    p.vy=-3.6;p.vx=0;p.onGround=false;
    p._airJumpReady=true;
    p.invuln=Math.max(p.invuln,hurt?1.6:.6);
    // Stand the empty robot back up to full height.
    const foot=r.y+r.h;r.h=tall;r.y=foot-tall;r.squat=0;
    AudioFX.jump();
  }

  function tickRobot(r,dt) {
    r.t+=dt;
    r.flash=Math.max(0,r.flash-dt);
    r.hurt=Math.max(0,r.hurt-dt);
    r.shootCd=Math.max(0,r.shootCd-dt);
    r.blastCd=Math.max(0,r.blastCd-dt);
    r.stompCd=Math.max(0,r.stompCd-dt);
    r.ramCd=Math.max(0,r.ramCd-dt);
    r.boot=Math.max(0,r.boot-dt);
    if (!r.alive) {
      r.explodeT=Math.max(0,r.explodeT-dt);
      if (r.explodeT===0) state().robot=null;
      return;
    }
    if (!r.mounted) {
      // A parked robot settles and powers down, head bowed.
      r.vx=0;
      r.vy=Math.min(6,r.vy+.2);r.y+=r.vy;
      if (r.y+r.h>=GROUND_BASE) {r.y=GROUND_BASE-r.h;r.vy=0;r.onGround=true;}
      r.lean+=(0-r.lean)*Math.min(1,dt*6);
    }
  }

  function pilot(p,r,dt) {
    const mx=moveX();
    // The player is the truth: a train fall or a shove moves p, not r.
    follow(r,p);
    const crouch=crouchHeld() && p.onGround;
    if (crouch && jumpTap()) {eject(p,r);return;}
    r.squat=clamp(r.squat+(crouch?dt*6:-dt*6),0,1);
    if (mx && !crouch) r.facing=Math.sign(mx);
    const speed=crouch?0:mx*1.3;
    r.vx=speed;
    r.lean+=((speed?.09*Math.sign(speed)*r.facing:0)-r.lean)*Math.min(1,dt*8);
    const before=r.walk;
    r.walk+=Math.abs(speed)*dt*6.5;
    if (p.onGround && Math.abs(speed)>.1 && Math.floor(r.walk/Math.PI)!==Math.floor(before/Math.PI)) {
      State.shake=Math.max(State.shake,1.2);
      AudioFX.land();
      State.particles.push({x:mid(r)-r.facing*6,y:p.y+p.h-2,vx:-r.facing*.3,vy:-.25,t:.3,col:'#b8c4dd',s:2});
    }
    if (jumpTap() && p.onGround && !crouch) {p.vy=-4.2;p.onGround=false;AudioFX.jump();}
    const wasAir=!p.onGround, fall=p.vy;
    // Height first (squatting), then move like any actor in this scene.
    const h=Math.round(tall-r.squat*(tall-low));
    if (h!==p.h) {p.y+=p.h-h;p.h=h;}
    p.facing=r.facing;
    p.vx=speed;
    moveActor(p,dt);
    const [left,right]=bounds();
    if (p.x<left) {p.x=left;p.vx=0;}
    if (p.x>right-p.w) {p.x=right-p.w;p.vx=0;}
    if (State.level.train?.fall) {follow(r,p);return;}
    if (p.onGround && wasAir && fall>2.2) {
      // Super-vehicle landing: a heavy thud that rattles nearby enemies.
      State.shake=Math.max(State.shake,3);
      AudioFX.heavy();
      burst(mid(p),p.y+p.h-2,10,'#cfd8ec');
      for (const en of State.entities) {
        if (!en.alive || en.type!=='enemy' || en.boss) continue;
        if (Math.abs(mid(en)-mid(p))<26 && en.y+en.h>p.y+p.h-6) damageEnemy(en,1.2,mid(p));
      }
    }
    // Stomp anyone the robot lands on.
    if (p.vy>1 && r.stompCd<=0) {
      for (const en of State.entities) {
        if (!en.alive || en.type!=='enemy') continue;
        const feet={x:p.x+3,y:p.y+p.h-4,w:p.w-6,h:6};
        if (aabb(feet,en)) {damageEnemy(en,2,mid(p));p.vy=-2.6;r.stompCd=.45;AudioFX.dent();break;}
      }
    }
    follow(r,p);
    p.crouch=r.squat>.5;
    p.anim='idle';
    // Twin vulcan on the front arm. Low when squatting, so a crouching
    // robot still hits kneeling cashiers and shopping trolleys.
    if ((shootHeld()||shootTap()) && r.shootCd<=0) {
      // About 5.4 damage a second: a little under the pistol, but endless.
      r.shootCd=.13;r.flash=.06;r.barrel=(r.barrel+1)%2;
      const y=r.y+(r.squat>.5?22:27)+r.barrel*3;
      const x=r.facing>0?r.x+r.w+12:r.x-16;
      fireBullet({x,y,vx:6.2*r.facing,vy:(r.barrel?.12:-.12),dmg:.7,from:'player',kind:'heavy',w:6,h:3,life:.9});
      State.particles.push({x,y:y+1,vx:.4*r.facing,vy:0,t:.06,col:'#fff',s:8,sprite:'muzzle'});
      if (r.barrel) AudioFX.heavy();
    }
    // C: a Feldschlösschen can out of the gun arm. It leaves slowly, picks
    // up speed, catches fire and blows up on whatever it hits.
    if (grenadeTap() && r.blastCd<=0) {
      r.blastCd=2.8;r.flash=.1;
      const y=r.y+(r.squat>.5?20:25);
      const x=r.facing>0?r.x+r.w+8:r.x-18;
      fireBullet({x,y,vx:2.2*r.facing,dmg:4,from:'player',kind:'beer',w:10,h:7,life:1.8,radius:30,accel:.32,max:7.2});
      AudioFX.grenade();
      floatText(mid(r)-14,r.y-12,'PROST!',light);
    }
    // Ramming deals light damage and shoves the target away.
    if (r.ramCd<=0 && Math.abs(speed)>.2) {
      for (const en of State.entities) {
        if (!en.alive || en.type!=='enemy' || en.boss) continue;
        if (aabb(r,en)) {damageEnemy(en,.5,mid(r));Night.launch(en,r.facing,200);r.ramCd=.8;break;}
      }
    }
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
    if (r && r.mounted) {r.mounted=false;follow(r,p);const foot=r.y+r.h;r.h=tall;r.y=foot-tall;r.squat=0;}
    restore(p);
    p.boarding=null;
  }
  // Leave the robot behind when the scene changes.
  function park(p) {
    const r=robot();
    if (r?.mounted) {r.mounted=false;restore(p);}
    if (state()) state().robot=null;
  }

  // -- Art --------------------------------------------------------------
  const rect=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
  function round(x,y,w,h,rad,c) {
    ctx.fillStyle=c;ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x,y,w,h,rad); else ctx.rect(x,y,w,h);
    ctx.fill();
  }
  function poly(c,...xy) {
    ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(xy[0],xy[1]);
    for (let i=2;i<xy.length;i+=2) ctx.lineTo(xy[i],xy[i+1]);
    ctx.closePath();ctx.fill();
  }
  function sign(x,y,size) {
    rect(x,y,size,size*1.05,'#f8f9fb');
    ctx.fillStyle='#14151c';
    ctx.font='bold '+(size*.36)+'px Arial, sans-serif';
    ctx.textAlign='center';ctx.textBaseline='alphabetic';
    ctx.fillText('TOI',x+size/2,y+size*.5);
    ctx.fillText('TOI',x+size/2,y+size*.9);
    ctx.fillStyle='#e8262f';
    const hx=x+size*.82, hy=y+size*.14, r=size*.07;
    ctx.beginPath();ctx.arc(hx-r,hy,r,0,Math.PI*2);ctx.arc(hx+r,hy,r,0,Math.PI*2);ctx.fill();
    ctx.beginPath();ctx.moveTo(hx-r*2,hy+r*.2);ctx.lineTo(hx+r*2,hy+r*.2);ctx.lineTo(hx,hy+r*2.4);ctx.fill();
  }
  // The booth itself, drawn with its foot at (0,0), facing +x. As the
  // robot's chest it gets a cockpit slot and armour trim.
  function cabin(h,shake=0,door=0,armour=false) {
    const w=booth.w, top=-h;
    ctx.save();
    if (shake) ctx.translate(Math.sin(State.runTime*70)*shake*1.6,0);
    // Pixel-art booth / chest from the mecha atlas.
    if (Mecha.part(armour?'chest':'booth',0,0)) {
      if (door>0) {
        rect(-8.4,top+7,16.8*door,h-8,'#08142c');
        rect(-8.4+16.8*door,top+7,1.2,h-8,light);
      }
      ctx.restore();
      return;
    }
    rect(-w/2-1,top+3,w+2,h-3,ink);
    round(-w/2,top+2,w,h-2,2,blue);
    round(-w/2-1,top,w+2,5,3,deep);
    rect(-w/2+1,top+1,w-2,1.3,light);
    rect(-w/2+1,top+4,1.4,h-6,light);
    rect(w/2-2.6,top+4,1.6,h-6,deep);
    rect(-w/2+3,top+7,w-6,h-9,'#1a78cf');
    rect(-w/2+4,top+h*.58,w-8,h*.34,'#196fbf');
    rect(-w/2+4,top+h*.58,w-8,.8,light);
    sign(-5.5,top+(armour?11:9),11);
    rect(-w/2+3.2,top+h*.5,2.4,4.2,'#11141c');rect(-w/2+3.6,top+h*.5+.6,1.5,3,'#3a4050');
    rect(w/2-3.2,top+h*.45,1.2,1.2,'#9db7d6');
    rect(-w/2,top-1+h,w,1.5,'#152844');
    if (door>0) {
      rect(-w/2+3,top+7,(w-6)*door,h-9,'#08142c');
      rect(-w/2+3+(w-6)*door,top+7,1.5,h-9,light);
    }
    ctx.restore();
  }
  // Long digitigrade leg: armoured thigh forward, shin back, clawed foot.
  function leg(hipX,hipY,phase,lift,near) {
    const stride=Math.sin(phase)*6, raise=Math.max(0,-Math.cos(phase))*lift;
    const footX=hipX+stride, footY=-raise;
    const len=-hipY;
    const kneeX=hipX+len*.32+stride*.4, kneeY=hipY+len*.42;
    const ankX=footX-len*.14, ankY=footY-len*.2;
    if (Mecha.ready()) {
      const f=near?'':'_far';
      if (len>2) {
        Mecha.part('foot'+f,footX,footY);
        Mecha.limb('thigh'+f,hipX,hipY,kneeX,kneeY,14);
        Mecha.limb('shin'+f,kneeX,kneeY,ankX,ankY,13);
      }
      return;
    }
    ctx.lineCap='round';ctx.lineJoin='round';
    ctx.strokeStyle=ink;ctx.lineWidth=5;
    ctx.beginPath();ctx.moveTo(hipX,hipY);ctx.lineTo(kneeX,kneeY);ctx.lineTo(ankX,ankY);ctx.lineTo(footX,footY-1.5);ctx.stroke();
    ctx.strokeStyle=steel;ctx.lineWidth=3.2;
    ctx.beginPath();ctx.moveTo(hipX,hipY);ctx.lineTo(kneeX,kneeY);ctx.lineTo(ankX,ankY);ctx.lineTo(footX,footY-1.5);ctx.stroke();
    // Thigh armour: a blue plate with a white edge.
    ctx.save();ctx.translate(hipX,hipY);ctx.rotate(Math.atan2(kneeY-hipY,kneeX-hipX)-Math.PI/2);
    const tl=Math.hypot(kneeX-hipX,kneeY-hipY);
    round(-3.6,-1,7.2,tl*.86,2.5,ink);round(-3,-.4,6,tl*.8,2.2,near?blue:deep);
    rect(-3,-.4,1.2,tl*.8,near?light:blue);
    ctx.restore();
    // Shin guard: white armour with a blue stripe, then the knee cap.
    ctx.save();ctx.translate(kneeX,kneeY);ctx.rotate(Math.atan2(ankY-kneeY,ankX-kneeX)-Math.PI/2);
    const sl=Math.hypot(ankX-kneeX,ankY-kneeY);
    round(-3.4,0,6.8,sl+1,2,ink);round(-2.8,.4,5.6,sl,2,near?white:shade);
    rect(-.6,1,1.2,sl-2,near?blue:deep);
    ctx.restore();
    ctx.fillStyle=ink;ctx.beginPath();ctx.arc(kneeX,kneeY,2.8,0,Math.PI*2);ctx.fill();
    ctx.fillStyle=orange;ctx.beginPath();ctx.arc(kneeX,kneeY,1.9,0,Math.PI*2);ctx.fill();
    // Clawed foot.
    poly(ink,footX-6,footY,footX+8,footY,footX+6,footY-4,footX-4,footY-4.6);
    poly(near?'#5a6a8e':'#3e4a66',footX-5,footY-.6,footX+6.4,footY-.6,footX+5,footY-3.4,footX-3.6,footY-3.8);
    rect(footX+5,footY-1.6,3,1.6,ink);
  }
  // Tall angular pylon over each shoulder.
  function pylon(x,y,near,flush) {
    if (Mecha.part((flush?'pylon_flush':'pylon')+(near?'':'_far'),x,y)) return;
    const c=near?blue:deep, edge=near?light:blue;
    ctx.save();ctx.translate(x,y);ctx.scale(.85,.8);ctx.translate(-x,-y);
    poly(ink,x-5.6,y+1,x-6.6,y-15,x+1,y-19,x+6,y-14,x+5.6,y+1);
    poly(c,x-4.6,y,x-5.4,y-14,x+.8,y-17.6,x+4.8,y-13.4,x+4.6,y);
    poly(edge,x-5.4,y-14,x+.8,y-17.6,x+1.4,y-16,x-4.4,y-12.8);
    rect(x-4,y-9,8.4,1.6,orange);
    for (let k=0;k<3;k++) rect(x-3+k*2.4,y-6,1.2,4,ink);
    if (flush) {
      // The flush cannon muzzle on the back pylon.
      round(x-2,y-24,5,7,1.5,steel);rect(x-1.2,y-24.5,3.4,1.4,ink);
      ctx.fillStyle='#bfe7ff';ctx.beginPath();ctx.arc(x+.5,y-22,1.2,0,Math.PI*2);ctx.fill();
    }
    ctx.restore();
  }
  // Long narrow head with a forward horn and a green visor.
  function head(x,y,lit,look) {
    if (Mecha.part(lit?'head_lit':'head_off',x,y,look)) {
      if (lit) {
        ctx.save();ctx.globalCompositeOperation='lighter';
        const g=ctx.createRadialGradient(x+5,y-5.4,0,x+5,y-5.4,8);
        g.addColorStop(0,'#9dff5a66');g.addColorStop(1,'#9dff5a00');
        ctx.fillStyle=g;ctx.fillRect(x-4,y-14,18,18);ctx.restore();
      }
      return;
    }
    ctx.save();ctx.translate(x,y);ctx.rotate(look);ctx.scale(1.2,1.2);
    poly(ink,-5,2,-5.6,-6,-1,-10,6,-8,7.6,-3,5,2);
    poly(blue,-4.2,1.4,-4.6,-5.6,-.6,-9,5.4,-7.2,6.8,-3,4.4,1.4);
    poly(light,-4.6,-5.6,-.6,-9,1,-8.6,-3.4,-5);
    // Jaw guard in white, the horn in amber.
    poly(white,1,1.4,6.4,-1.8,6.8,.4,4.4,2.4);
    poly(ink,0,-8.6,9,-17,10.6,-16.4,3,-7.2);
    poly(amber,.8,-8.4,9.2,-16,10,-15.6,2.6,-7.6);
    // Visor: two eyes and a glow.
    rect(.4,-5.6,6.4,2.2,'#05101e');
    const c=lit?eye:'#2a4a3a';
    rect(1.2,-5.2,2,1.4,c);rect(4,-5.2,2.2,1.4,c);
    if (lit) {
      ctx.save();ctx.globalCompositeOperation='lighter';
      const g=ctx.createRadialGradient(4,-4.5,0,4,-4.5,7);
      g.addColorStop(0,'#9dff5a88');g.addColorStop(1,'#9dff5a00');
      ctx.fillStyle=g;ctx.fillRect(-3,-11,14,13);ctx.restore();
    }
    ctx.restore();
  }
  // Front arm holding the twin vulcan: thin upper arm, armoured forearm.
  function gunArm(sx,sy,recoil,flash,barrel,unfold) {
    const ex=sx+3, ey=sy+8*unfold, hx=sx+9, hy=sy+9*unfold;
    if (Mecha.ready()) {
      Mecha.limb('arm',sx,sy,ex,ey,9);Mecha.limb('arm',ex,ey,hx,hy,9);
      Mecha.part('gun',hx+recoil,hy);
      if (flash>0) {
        ctx.save();ctx.globalCompositeOperation='lighter';
        const y=hy+(barrel?1.6:-1.6), x=hx+recoil+19;
        const g=ctx.createRadialGradient(x+3,y,0,x+3,y,9);
        g.addColorStop(0,'#fff6d0ff');g.addColorStop(.4,'#ffb03a99');g.addColorStop(1,'#ff6a0000');
        ctx.fillStyle=g;ctx.fillRect(x-6,y-9,18,18);ctx.restore();
        ctx.fillStyle='#fff6b0';ctx.beginPath();ctx.moveTo(x,y-3);ctx.lineTo(x+8,y);ctx.lineTo(x,y+3);ctx.fill();
      }
      return;
    }
    ctx.lineCap='round';
    ctx.strokeStyle=ink;ctx.lineWidth=3.4;ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(ex,ey);ctx.lineTo(hx,hy);ctx.stroke();
    ctx.strokeStyle=steel;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(ex,ey);ctx.lineTo(hx,hy);ctx.stroke();
    ctx.save();ctx.translate(hx+recoil,hy);
    // Gun body, drum and two barrels in a slotted shroud.
    round(-4,-4,11,8,2,ink);round(-3.4,-3.4,9.8,6.8,1.8,'#4a5672');
    rect(-3.4,-3.4,9.8,1.2,chrome);
    round(-5,1,5,5,1.4,ink);round(-4.4,1.6,3.8,3.8,1,orange);
    rect(6,-2.8,11,2.2,'#232a3c');rect(6,.6,11,2.2,'#232a3c');
    rect(6,-2.6,11,.7,chrome);rect(6,.8,11,.7,chrome);
    for (let k=8;k<16;k+=3) rect(k,-3.2,1,6.6,ink);
    rect(16,-3.4,2.4,7,ink);
    ctx.restore();
    if (flash>0) {
      ctx.fillStyle='#fff6b0';ctx.beginPath();
      ctx.moveTo(hx+recoil+19,hy-4);ctx.lineTo(hx+recoil+27,hy+(barrel?1.5:-.5));ctx.lineTo(hx+recoil+19,hy+4);ctx.fill();
    }
  }
  function backArm(sx,sy,phase) {
    const swing=Math.sin(phase)*2;
    if (Mecha.ready()) {
      Mecha.limb('arm_far',sx,sy,sx-2+swing,sy+9,9);Mecha.limb('arm_far',sx-2+swing,sy+9,sx+1+swing,sy+16,9);
      Mecha.part('hand',sx+.6+swing,sy+16.6);
      return;
    }
    ctx.lineCap='round';
    ctx.strokeStyle=ink;ctx.lineWidth=3.2;ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(sx-2+swing,sy+9);ctx.lineTo(sx+1+swing,sy+16);ctx.stroke();
    ctx.strokeStyle='#2a3450';ctx.lineWidth=1.8;ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(sx-2+swing,sy+9);ctx.lineTo(sx+1+swing,sy+16);ctx.stroke();
    round(sx-1.6+swing,sy+14.6,4.4,4,1.2,'#2a3450');
  }
  // u: unfold progress 0..1 (staged: legs, pylons, head, arm).
  function drawRobot(r,u=1) {
    const x=Math.round(mid(r)*2)/2, foot=Math.round(r.y+r.h);
    const stage=(a,b)=>clamp((u-a)/(b-a),0,1);
    const legU=stage(0,.5), pyU=stage(.3,.75), headU=stage(.5,.9), armU=stage(.6,1);
    const squat=r.squat||0;
    const L=24*legU*(1-squat*.62);
    const walking=r.onGround && Math.abs(r.vx)>.1;
    const powered=r.mounted && r.alive;
    const breath=powered && !walking ? Math.sin(r.t*3.2)*.5 : 0;
    const bob=walking?Math.abs(Math.sin(r.walk))*1.6:0;
    ctx.save();
    if (!r.alive) ctx.globalAlpha=clamp(r.explodeT/.9,0,1);
    ctx.fillStyle='rgba(0,0,0,.35)';
    ctx.beginPath();ctx.ellipse(x,foot-1,16,3,0,0,Math.PI*2);ctx.fill();
    ctx.translate(x,foot);ctx.scale(r.facing,1);
    if (r.hurt>0 && Math.floor(r.hurt*40)%2===0) ctx.filter='brightness(1.9)';
    const hipY=-L;
    // Far leg first, darker.
    leg(-3,hipY,r.walk+Math.PI,walking?5:0,false);
    ctx.save();
    ctx.translate(0,hipY-bob+breath);
    // Hunched forward like a predator; more when walking.
    ctx.rotate(.06+(r.lean||0)+(powered?0:.05));
    // Hip block with hazard stripes and the exhausts.
    if (!Mecha.ready()) {
      round(-10,-4,20,6,2,ink);rect(-9,-3.2,18,3.6,'#3a4566');
      for (let k=-8;k<8;k+=3) poly(k%2?amber:'#1a1a22',k,-3.2,k+1.5,-3.2,k+.5,.4,k-1,.4);
      rect(-15,-34,3.4,12,ink);rect(-14.4,-33,2.2,10,'#6e7da0');
    }
    if (powered && Math.floor(r.t*6)%4===0) rect(-15,-37-((r.t*20)%4),3,2,'#d8e2f2aa');
    // Back pylon and back arm behind the chest.
    if (pyU>0) {ctx.save();ctx.translate(-11,-29);ctx.rotate(-.18-.5*(1-pyU));ctx.translate(11,29);pylon(-11,-29+6*(1-pyU),false,true);ctx.restore();}
    if (armU>0) backArm(-6,-26,r.walk);
    // The booth is the chest. Cockpit slot shows the pilot.
    cabin(30,0,0,true);
    if (Mecha.ready()) {
      // The pilot in the cockpit window.
      if (r.mounted) {
        const hero=Crew.current();
        rect(-.6,-24.4,5,3.2,hero.color);rect(1.2,-25,2.8,2.2,'#ffe1c2');
      }
    } else {
      round(-7.4,-27,14.8,4.8,1.8,'#06142c');
      if (r.mounted) {
        const hero=Crew.current();
        rect(-1,-26.2,5,3,hero.color);rect(1,-25.6,3,2,'#ffe1c2');
      }
      rect(-6.8,-26.6,2.4,1,'#9fe3ff');
      // Collar plates in white.
      poly(white,-11,-30,11,-30,8,-34,-8,-34);
      rect(-8,-34,16,1,shade);
    }
    // Front pylon, then the head on its neck, out of the roof.
    if (pyU>0) {ctx.save();ctx.translate(11,-29);ctx.rotate(.18+.5*(1-pyU));ctx.translate(-11,29);pylon(11,-29+6*(1-pyU),true,false);ctx.restore();}
    if (headU>0) {
      const hy=-34-7*headU;
      if (!Mecha.limb('arm',0,-33,.6,hy+1,9)) {rect(-1.6,hy+1,3.2,-hy-34+1,ink);rect(-1,hy+1,2,-hy-34,steel);}
      head(1,hy,powered && r.boot<=0 ? true : powered && Math.floor(r.boot*20)%2===0,powered?0:.25);
    }
    if (armU>0) gunArm(9,-25,r.flash>0?-1.5:0,r.flash,r.barrel,armU);
    // Low health: sparks from the seams.
    if (r.alive && r.hp<=r.maxHp*.35 && Math.floor(r.t*9)%3===0) {
      rect(-10+((r.t*31)%18),-30+((r.t*53)%24),1.5,1.5,'#ffd65c');
    }
    ctx.restore();
    leg(4,hipY,r.walk,walking?5:0,true);
    ctx.restore();
    // Health bar above the robot.
    if (r.alive && u>=1) {
      const w=30,bx=Math.round(x-w/2),by=Math.round(r.y-18);
      rect(bx-1,by-1,w+2,4,ink);
      rect(bx,by,w*clamp(r.hp/r.maxHp,0,1),2,r.hp<=r.maxHp*.35?'#ff6a7a':light);
    }
  }
  function drawBooth(b) {
    if (b.state==='gone') return;
    if (b.state==='unfold') {
      // Legs push the booth up, the pylons and head come out, the arm drops.
      drawRobot({x:b.x-wide/2,y:GROUND_BASE-tall,w:wide,h:tall,squat:0,facing:State.player?.facing||1,
        onGround:true,vx:0,walk:0,t:b.t,flash:0,hurt:0,alive:true,mounted:true,hp:1,maxHp:1,boot:.3,lean:0},
        clamp(b.t/.7,0,1));
      if (Math.floor(b.t*20)%3===0) rect(b.x-12+((b.t*97)%24),GROUND_BASE-8-((b.t*61)%30),1.5,1.5,'#cfe8ff');
      return;
    }
    ctx.save();
    ctx.fillStyle='rgba(0,0,0,.3)';
    ctx.beginPath();ctx.ellipse(b.x,GROUND_BASE-1,13,2.5,0,0,Math.PI*2);ctx.fill();
    ctx.translate(b.x,GROUND_BASE);
    const door=b.state==='enter'?Math.sin(clamp(b.t/.42,0,1)*Math.PI):0;
    cabin(booth.h,b.state==='shake'?1:b.shake>0?.35:0,door);
    if (b.state==='shake') {
      for (let i=0;i<3;i++) rect(-14+i*12,-booth.h-4-((b.t*40+i*7)%9),2,2,'#cfe8ff');
    }
    ctx.restore();
    const p=State.player;
    if (b.state==='idle' && p && Math.abs(mid(p)-b.x)<60 && !p.riding) {
      const y=GROUND_BASE-booth.h-15+Math.sin(State.runTime*6)*1.5;
      rect(b.x-22,y,44,11,'#0a1530e8');rect(b.x-22,y,44,1,light);
      ctx.fillStyle=light;ctx.font='bold 7px monospace';ctx.textAlign='center';ctx.textBaseline='alphabetic';
      ctx.fillText('↑ TOI-BOT',b.x,y+8.5);
      ctx.textAlign='left';
    }
  }
  function draw() {
    const s=state();
    if (!s) return;
    for (const b of s.booths) drawBooth(b);
    const r=s.robot, p=State.player;
    if (r && (r.alive || r.explodeT>0) && !(r.mounted && p && !p.alive) && !State.level.train?.fall) drawRobot(r);
    if (r && r.alive && !r.mounted && p && !p.riding && Math.abs(mid(p)-mid(r))<50) {
      const y=r.y-26;
      rect(mid(r)-15,y,30,10,'#0a1530e8');
      ctx.fillStyle=light;ctx.font='bold 7px monospace';ctx.textAlign='center';
      ctx.fillText('↑ RIDE',mid(r),y+8);ctx.textAlign='left';
    }
  }
  // The can in flight: plain, streaking, then on fire with sparks.
  function drawBullet(b) {
    if (b.kind!=='beer') return false;
    const age=b.age||0, dir=Math.sign(b.vx)||1;
    const i=age<.06?0:age<.13?1:age<.2?2:3+Math.floor(age*16)%2;
    const x=b.x+b.w/2, y=b.y+b.h/2;
    if (!canSprite(CAN[i],x,y,dir,.22+Math.sin(age*30)*.04)) {
      rect(b.x,b.y,b.w,b.h,ink);rect(b.x+1,b.y+1,b.w-2,b.h-2,'#3a5aa8');rect(b.x+3,b.y+2,b.w-6,b.h-4,'#f0e2c0');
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
    State.particles.push({x,y,vx:0,vy:0,t:.72,life:.72,s:size,gravity:0,sprite:'beerboom',col:orange});
  }
  function drawBoom(pt,ratio) {
    const f=Math.min(6,Math.floor((1-ratio)*7));
    ctx.globalAlpha=Math.min(1,ratio*3.5);
    if (!canSprite(BOOM[f],pt.x,pt.y,1,0,pt.s||1)) {ctx.fillStyle=orange;ctx.fillRect(pt.x-4,pt.y-4,8,8);}
    ctx.globalAlpha=1;
    return true;
  }
  // The robot's health in the HUD, in every level.
  function hud() {
    const r=robot();
    if (!r || !r.alive || !r.mounted) return;
    ctx.save();
    rect(0,55,76,13,'#0a1530f0');rect(0,55,2,13,light);
    ctx.fillStyle=light;ctx.font='bold 8px monospace';ctx.textAlign='left';ctx.textBaseline='alphabetic';
    ctx.fillText('TOI-BOT',5,64);
    for (let i=0;i<r.maxHp;i++) rect(44+i*2.2,59,1.6,5,i<r.hp?light:'#2a3550');
    ctx.restore();
  }
  function status() {
    const s=state(), r=s?.robot;
    return s ? {booths:s.booths.map(b=>b.state),used:s.used,riding:riding(),
      robot:r?{hp:r.hp,maxHp:r.maxHp,alive:r.alive,mounted:r.mounted,x:r.x,h:r.h}:null} : null;
  }
  return {setup,clear,drive,absorb,respawn,park,draw,drawBullet,canBlast,drawBoom,boom,hud,riding,robot,status,near,spots,
    hidden:()=>!!State.player?.hidden};
})();
