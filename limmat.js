// Level 3 · Limmat. After the Letzigrund the friends take jet-skis down the
// Limmat at night, from Bellevue past the Grossmünster, the Rathaus and the
// old Credit Suisse to the Platzspitz. The river carries them along; they
// jump for rösti and fight UBS bankers on their own jet-skis in three
// ambushes. At the Platzspitz the CS mainframe comes down from THE CLOUD.
const Limmat=(()=>{
  const LENGTH=3000;
  const SCROLL=56;          // how fast the river carries the camera
  const CURRENT=14;         // how fast floating things drift
  const ROSTI_HEAL=20;      // rösti for one more heart
  // The screen width W is only defined once all modules have loaded, so
  // everything placed by it is worked out when the level starts.
  let BOSS_CAM=0, arenas=[], bridges=[];
  function layout() {
    BOSS_CAM=LENGTH-W;
    // The river stops in front of these places until the bankers are beaten.
    const facing=mark=>Math.round(Riverscape.worldAt(mark,LENGTH)-W/2);
    arenas=[
      {cam:360, waves:[0,1,0], cap:2, label:'GROSSMÜNSTER', line:'UBS-Jetskis! Die wänd eusi Rösti!'},
      {cam:facing('ubs'), waves:[1,0,1,0,0], cap:3, label:'UBS', line:'D UBS-Filiale schickt Verstärkig!'},
      {cam:facing('cs'), waves:[0,1,0,1,0,1], cap:3, label:'CREDIT SUISSE', line:'D alt CS... do schlaft no öppis.'}
    ];
    // Quaibrücke at the start, Rathausbrücke, Rudolf-Brun-Brücke.
    bridges=[110,Math.round(Riverscape.worldAt('rathaus',LENGTH)),2414];
  }
  // 0: the banker throws gold bars high (DUCK!) or skimming (JUMP!).
  // 1: the bankerin lobs her briefcase at a marked spot (MOVE!).
  // Both rev up and ram across the river (JUMP!).
  const styles=[
    {name:'banker', move:'gold', hp:18, warn:.5, color:'#ff4a4a'},
    {name:'bankerin', move:'case', hp:16, warn:.56, color:'#ff7ad5'}
  ];
  const state=()=>State.level?.limmat||null;
  const active=()=>!!state();
  const mid=e=>e.x+e.w/2;
  const bankers=()=>State.entities.filter(e=>e.alive && e.banker);

  function start(preview=false,part=null) {
    if(preview) {
      hardResetCampaign();
      startMission(0);
      Night.setPractice(true);
      Object.assign(State.level.route,{power:3,bonus:2,refilled:true});
    }
    layout();
    const l=State.level,p=State.player;
    ToiToi.park(p);
    const s=l.limmat={phase:'river',t:0,leg:0,arena:-1,lock:null,wave:null,speed:0,goT:0,
      fade:preview?0:.6,rosti:placeRosti(),eaten:0,floats:[],wrecks:[],cases:[],
      airborne:false,finished:false,boss:null};
    Object.assign(l,{length:LENGTH,solids:[],spawns:[],spawnIndex:0,triggers:[],decors:[]});
    Object.assign(l.route,{active:0,hold:0,upgradeT:0,drops:[]});
    Object.assign(State,{entities:[],bullets:[],particles:[],floats:[],boss:null,vehicle:null,
      camX:0,checkpointX:60,hitstop:0,shake:0,bannerTimer:0,caption:null,captionQueue:[]});
    Object.assign(State.missionStats,{limmat:true,bankers:0,rosti:0,mainframe:0});
    Mainframe.reset();
    Bus.skip(); Moves.reset(); clearInputs(); breakCombo();
    const hp=Math.min(p.maxHp,p.hp+2);
    Object.assign(p,makePlayer(),{x:60,maxHp:p.maxHp,hp});
    ToiToi.setup(ToiToi.spots.limmat);
    Music.play(0);
    State.hudBanner='LEVEL 3 · LIMMAT';State.bannerTimer=2.2;
    caption('Bellevue. Jetskis gschnappt, ab d Limmat ab!', Crew.current().name, 3);
    if(part==='boss') {State.captionQueue=[];State.caption=null;enterBoss(s);}
    return s;
  }
  // Rösti hang over the river in rows: some to ride through, arcs for a
  // jump and a high line that needs the double jump.
  function placeRosti() {
    const list=[], add=(x,y)=>list.push({x,y,taken:false});
    let k=0;
    for(let x=230;x<BOSS_CAM-40;x+=150,k++) {
      const kind=k%4;
      if(kind===0) for(let i=0;i<4;i++) add(x+i*16,GROUND_BASE-14);
      else if(kind===1) for(let i=0;i<5;i++) add(x+i*15,GROUND_BASE-26-Math.sin(i/4*Math.PI)*40);
      else if(kind===2) for(let i=0;i<3;i++) add(x+i*16,GROUND_BASE-92);
      else for(let i=0;i<6;i++) add(x+i*14,GROUND_BASE-14-(i%2)*12);
    }
    return list;
  }

  // -- Bankers ----------------------------------------------------------------
  let riders=0;
  // Riders that come from behind charge straight in: they rev at the edge
  // of the screen (JUMP!) and cross the river before they settle.
  function spawn(variant,side,charge=false) {
    const style=styles[variant], n=riders++;
    const hp=Math.round(style.hp*difficultyConfig().enemyHp);
    // Most come down the river ahead of the hero; some from behind.
    const slot=side>0 ? 236+(n%3)*44 : 44+(n%2)*42;
    const e={type:'enemy',kind:'banker',banker:true,limmat:true,variant,move:style.move,
      x:State.camX+(side>0?W+24:-42),y:GROUND_BASE-34,w:18,h:34,facing:-side,vx:0,vy:0,onGround:true,alive:true,
      hp,maxHp:hp,score:400,hurtT:0,animT:0,walkPhase:0,action:'enter',elapsed:0,duration:0,
      cool:.2+(n%3)*.3,windup:0,throws:0,slot,sway:n*1.7,tilt:0};
    if(charge) {
      e.x=State.camX+(side>0?W-e.w-2:2);
      e.attack='ram';
      phase(e,'windup',.8*difficultyConfig().fireDelay);
    }
    State.entities.push(e);
    return e;
  }
  // Only riders on screen can be hit, as in the arcade.
  function hittable(e) {
    return e.mainframe || (mid(e)>State.camX && mid(e)<State.camX+W);
  }
  function phase(e,action,duration) {
    e.action=action;e.elapsed=0;e.duration=duration;
    e.windup=action==='windup'?duration:0;
  }
  function busy(e) {
    return State.entities.some(a=>a!==e && a.alive && a.banker &&
      (a.action==='windup'||a.action==='ram'||a.action==='slap'));
  }
  function update(e,p,dt) {
    if(e.mainframe) return Mainframe.update(e);
    if(!e.banker || !e.alive) return;
    const cfg=difficultyConfig(), style=styles[e.variant];
    e.cool=Math.max(0,e.cool-dt);
    e.y=GROUND_BASE-e.h;
    if(e.action==='ram') return ram(e,p,dt,cfg);
    cruise(e,dt,e.action==='enter'?230:90);
    if(!p?.alive) return;
    const dx=mid(p)-mid(e), d=Math.abs(dx);
    if(e.action==='enter') {
      if(Math.abs(mid(e)-(State.camX+e.slot))<10) phase(e,'cruise',0);
      return;
    }
    if(e.action==='cruise') {
      e.facing=Math.sign(dx)||e.facing;
      if(e.cool>0 || busy(e)) return;
      if(d<22) {phase(e,'slap',.36*cfg.fireDelay);AudioFX.ui();return;}
      // Throw, ram (when there is room to build up speed), throw again.
      const turn=e.throws++%3;
      e.attack=turn===1 && d>70 ? 'ram' : style.move;
      if(e.attack==='gold') e.high=(e.golds=(e.golds||0)+1)%2===1;
      e.mark=clamp(mid(p),State.camX+14,State.camX+W-14);
      phase(e,'windup',(e.attack==='ram'?.7:style.warn)*cfg.fireDelay);
      AudioFX.ui();
      return;
    }
    e.elapsed+=dt;
    const t=Math.min(1,e.elapsed/Math.max(.001,e.duration));
    if(e.action==='windup') {
      e.windup=e.duration-e.elapsed;
      if(e.attack!=='case') e.facing=Math.sign(dx)||e.facing;
      if(t<1) return;
      release(e,cfg);
      return;
    }
    if(e.action==='slap') {
      if(t<1) return;
      if(d<26 && p.y+p.h>e.y+6) damagePlayer(1);
      burst(mid(e)+e.facing*10,e.y+14,5,style.color);
      AudioFX.slash();
      phase(e,'recover',.55*cfg.fireDelay);
      e.cool=1.1*cfg.fireDelay;
      return;
    }
    if(e.action==='recover' && t>=1) phase(e,'cruise',0);
  }
  // Glide towards the rider's slot on screen, swaying with the river.
  function cruise(e,dt,speed) {
    const aim=State.camX+e.slot+Math.sin(state().t*.7+e.sway)*16;
    const step=clamp(aim-mid(e),-speed*dt,speed*dt);
    e.x+=step+(state().step||0);
    e.vx=step/Math.max(dt,.001);
    e.tilt+=(clamp(e.vx/400,-.12,.12)-e.tilt)*Math.min(1,dt*6);
  }
  function release(e,cfg) {
    if(e.attack==='gold') {
      const y=e.high?GROUND_BASE-27:GROUND_BASE-9;
      State.bullets.push({x:mid(e)+e.facing*8,y,w:9,h:5,vx:2.6*e.facing*cfg.enemySpeed,vy:0,
        dmg:1,from:'enemy',life:2.6,kind:'goldbar',gravity:false,radius:0,spin:0});
      AudioFX.slash();
    } else if(e.attack==='case') {
      state().cases.push({x0:mid(e),y0:e.y+10,mark:e.mark,t:0,life:.82,x:mid(e),y:e.y+10,owner:e});
      AudioFX.jump();
    } else {
      // Across the river to the far side of the screen, low and fast.
      e.from=mid(e);
      e.end=e.facing>0 ? State.camX+W-30 : State.camX+30;
      e.hit=false;
      phase(e,'ram',Math.max(.3,Math.abs(e.end-e.from)/(270*cfg.enemySpeed)));
      AudioFX.engine();
      return;
    }
    phase(e,'recover',.6*cfg.fireDelay);
    e.cool=(1.3+.2*e.variant)*cfg.fireDelay;
  }
  function ram(e,p,dt,cfg) {
    e.elapsed+=dt;
    const t=Math.min(1,e.elapsed/Math.max(.001,e.duration));
    e.x=e.from+(e.end-e.from)*t-e.w/2;
    e.tilt=-e.facing*.08;
    if(Math.floor(e.elapsed*20)!==Math.floor((e.elapsed-dt)*20)) spray(mid(e)-e.facing*18,1);
    if(p?.alive && !e.hit) {
      const box={x:mid(e)-18,y:GROUND_BASE-18,w:36,h:18};
      if(aabb(box,p)) {e.hit=true;damagePlayer(1);}
      else if(!p.onGround && Math.abs(mid(p)-mid(e))<14) {e.hit=true;Night.dodge(e,p);}
    }
    if(t>=1) {
      // Settle on the side it reached.
      e.slot=clamp(mid(e)-State.camX,30,W-30);
      phase(e,'recover',.7*cfg.fireDelay);
      e.cool=1.4*cfg.fireDelay;
    }
  }
  // Briefcases fly in an arc to the marked spot on the water.
  function casesStep(s,dt) {
    const p=State.player;
    for(const c of s.cases) {
      c.t+=dt;
      const k=Math.min(1,c.t/c.life);
      c.x=c.x0+(c.mark-c.x0)*k;
      c.y=c.y0+(GROUND_BASE-6-c.y0)*k-Math.sin(k*Math.PI)*54;
      if(k<1) continue;
      c.done=true;
      splashAt(c.mark,10,.7);
      AudioFX.dent();
      if(!p?.alive) continue;
      if(Math.abs(mid(p)-c.mark)<15 && p.y+p.h>GROUND_BASE-16) damagePlayer(1);
      else if(Math.abs(mid(p)-c.mark)<32) Night.dodge(c.owner,p);
    }
    s.cases=s.cases.filter(c=>!c.done);
  }

  // -- Flow ----------------------------------------------------------------
  function wave(list,cap) {return {list,cap,sent:0,next:.5};}
  function runWave(s,dt) {
    const w=s.wave;
    w.next-=dt;
    const alive=bankers().length;
    if(w.sent<w.list.length && alive<w.cap && w.next<=0) {
      // Every third rider comes from behind, charging.
      const behind=w.sent%3===2;
      spawn(w.list[w.sent],behind?-1:1,behind);
      s.spawned=(s.spawned||0)+1;
      w.sent++;w.next=1.1;
      return false;
    }
    return w.sent===w.list.length && alive===0;
  }
  function riverStep(s,dt) {
    if(s.lock==null) {
      const next=arenas[s.arena+1];
      if(next && State.camX>=next.cam) {
        s.arena++;s.lock=next.cam;
        s.wave=wave(next.waves,next.cap);
        caption(next.line, Crew.current().name, 2.2);
        AudioFX.alarm();
      }
    } else if(runWave(s,dt)) {
      s.lock=null;s.wave=null;s.goT=2.2;
      AudioFX.pickup();
    }
    // The river slows into an ambush and picks up again after it.
    const want=s.lock==null && State.camX<BOSS_CAM ? SCROLL : 0;
    s.speed+=clamp(want-s.speed,-110*dt,50*dt);
    const limit=s.lock!=null ? s.lock : BOSS_CAM;
    const step=Math.max(0,Math.min(s.speed*dt,limit-State.camX));
    State.camX+=step;
    s.step=step;
    carry(step);
    State.checkpointX=State.camX+60;
    if(State.camX>=BOSS_CAM-.01 && s.lock==null) enterBoss(s);
  }
  // The current carries the hero (and the robot they drive).
  function carry(step) {
    const p=State.player;
    if(!step || !p?.alive) return;
    p.x+=step;
    // A parked robot drifts on its pontoon too.
    const r=ToiToi.robot();
    if(r) r.x+=step;
  }
  function enterBoss(s) {
    s.phase='boss';s.lock=null;s.speed=0;s.step=0;
    State.camX=BOSS_CAM;
    State.checkpointX=BOSS_CAM+60;
    const p=State.player;
    if(p.x<BOSS_CAM+4) p.x=BOSS_CAM+60;
    for(const e of bankers()) {e.alive=false;e.deadT=0;}
    s.boss=Mainframe.begin(BOSS_CAM);
  }
  function tick(dt) {
    const s=state();
    s.t+=dt;s.leg+=dt;
    s.fade=Math.max(0,s.fade-dt);
    s.goT=Math.max(0,s.goT-dt);
    if(s.finished) {
      if(s.leg>=2.4) finish();
      return false;
    }
    if(s.phase==='river') riverStep(s,dt);
    else {
      Mainframe.tick(dt);
      if(Mainframe.defeated()) {
        s.finished=true;s.leg=0;
        State.missionStats.mainframe=1;
      }
    }
    casesStep(s,dt);
    driftStep(s,dt);
    return false;
  }
  function finish() {
    const p=State.player;
    ToiToi.park(p);
    ToiToi.clear();
    Mainframe.reset();
    State.level.limmat=null;
    Train.start();
  }
  // Whole update for one frame while the level is running.
  function step(dt) {
    if(tick(dt)) {updateParticles(dt);return;}
    if(!state()) return;
    const p=State.player;
    updatePlayer(dt);
    ride(p,dt);
    updateEnemies(dt);
    if(p.alive && State.mode==='PLAY') Moves.update(dt);
    updateBullets(dt);
    updateParticles(dt);
  }
  // The hero on the jet-ski: kept on screen, splashing down after jumps,
  // throwing spray when steering, and scooping up rösti.
  function ride(p,dt) {
    const s=state();
    if(!p?.alive) return;
    const left=State.camX+4, right=State.camX+W-4;
    const x=clamp(p.x,left,right-p.w);
    if(x!==p.x) {p.x=x;p.vx=0;}
    if(s.airborne && p.onGround) splashAt(mid(p),14,.6);
    s.airborne=!p.onGround;
    if(p.onGround && Math.abs(p.vx)>.4 && Math.floor(s.t*14)!==Math.floor((s.t-dt)*14)) {
      spray(mid(p)-p.facing*18,.6);
    }
    // Nobody pants on a jet-ski.
    p.effort=0;
    collect(s,p);
  }
  function collect(s,p) {
    const box={x:p.x,y:p.y,w:p.w,h:p.h};
    for(const r of s.rosti) {
      if(r.taken || Math.abs(r.x-mid(p))>24) continue;
      if(!aabb(box,{x:r.x-6,y:r.y-6,w:12,h:12})) continue;
      r.taken=true;s.eaten++;State.missionStats.rosti++;
      addScore(100);
      burst(r.x,r.y,5,'#ffd27a');
      AudioFX.pickup();
      if(s.eaten%ROSTI_HEAL===0) {
        p.hp=Math.min(p.maxHp,p.hp+1);
        floatText(r.x-24,r.y-12,'RÖSTI POWER +1','#ffd27a');
      } else if(s.eaten%10===0) floatText(r.x-14,r.y-12,'RÖSTI x'+s.eaten,'#ffd27a');
    }
    for(const f of s.floats) {
      if(f.taken || !aabb(box,{x:f.x-8,y:GROUND_BASE-12,w:16,h:14})) continue;
      f.taken=true;
      AudioFX.pickup();
      if(f.kind==='pan') {
        p.hp=Math.min(p.maxHp,p.hp+1);
        addScore(250);
        floatText(f.x-22,GROUND_BASE-30,'RÖSTI-PFANNE +1','#ffd27a');
      } else {
        addScore(500);
        floatText(f.x-12,GROUND_BASE-30,'GOLD +500','#ffe08a');
      }
    }
  }
  // Wrecked jet-skis, dropped pans and gold bars drift with the current;
  // knocked-out bankers fall into the river.
  function driftStep(s,dt) {
    for(const f of s.floats) {f.x+=CURRENT*dt;f.t+=dt;}
    s.floats=s.floats.filter(f=>!f.taken && f.t<14 && f.x>State.camX-30);
    for(const w of s.wrecks) {w.t+=dt;w.x+=(w.vx*Math.max(0,1-w.t)+CURRENT)*dt;}
    s.wrecks=s.wrecks.filter(w=>w.t<2.6);
    for(const e of State.entities) {
      const k=e.banker && !e.alive ? e.sink : null;
      if(!k) continue;
      k.t+=dt;
      if(!k.wet) {
        k.vy+=520*dt;k.y+=k.vy*dt;k.x+=k.vx*dt;
        if(k.y>=6) {k.wet=true;k.y=6;splashAt(mid(e)+k.x,14,.8);}
      } else k.y+=10*dt;
    }
  }
  function spray(x,power) {
    for(let i=0;i<3;i++) {
      State.particles.push({x:x+rand(-3,3),y:GROUND_BASE+3,vx:rand(-.8,.8),vy:-rand(.6,1.8)*power,
        gravity:.12,t:rand(.25,.45),col:i%2?'#c8d6ff':'#f2f5ff',s:2});
    }
  }
  function splashAt(x,width,power) {
    for(let i=0;i<10*power+4;i++) {
      State.particles.push({x:x+rand(-width/2,width/2),y:GROUND_BASE+4,vx:rand(-1.2,1.2),vy:-rand(1.2,3.2)*power,
        gravity:.14,t:rand(.35,.7),col:i%3?'#bcd2ff':'#f4f6ff',s:i%2?2:3});
    }
  }
  function respawn() {
    const p=State.player;
    ToiToi.respawn(p);
    p.x=State.camX+60;
  }
  function onDefeat(en) {
    if(!en.banker) return;
    const s=state();
    State.missionStats.bankers++;
    en.deadT=1.6;
    en.sink={t:0,x:0,y:-2,vx:(Math.sign(mid(en)-mid(State.player))||1)*50,vy:-170,wet:false};
    s.wrecks.push({x:mid(en),dir:en.facing,vx:(Math.sign(mid(en)-mid(State.player))||1)*70,t:0});
    // Every third banker drops something worth fishing out of the river.
    if(State.missionStats.bankers%3===0) s.floats.push({kind:en.variant?'pan':'gold',x:mid(en),t:0,taken:false});
    if(s.wave && s.wave.sent===s.wave.list.length && bankers().length===0) Night.finisher(en);
  }
  function hit(en,dmg,srcX) {
    if(en.mainframe) return Mainframe.hit(en,dmg,srcX);
    return false;
  }

  // -- Drawing --------------------------------------------------------------
  function draw(cam) {
    const s=state();
    Riverscape.draw(cam,s.t,LENGTH,bridges);
    ctx.save();ctx.translate(-cam,0);
    drawRosti(s,cam);
    drawFloats(s,cam);
    drawWrecks(s);
    drawRafts();
    ctx.restore();
  }
  function drawRosti(s,cam) {
    for(const r of s.rosti) {
      if(r.taken || r.x<cam-10 || r.x>cam+W+10) continue;
      const bob=Math.sin(s.t*3+r.x*.05)*1.5;
      // A slow coin spin, flattened as it turns.
      const turn=Math.cos(s.t*3.2+r.x*.11);
      LimmatArt.part('rosti',r.x,r.y+bob,0,Math.max(.25,Math.abs(turn))*.95,.95);
    }
  }
  function drawFloats(s,cam) {
    for(const f of s.floats) {
      if(f.x<cam-20 || f.x>cam+W+20) continue;
      const bob=Math.sin(s.t*2.6+f.x)*1.2;
      if(f.kind==='pan') LimmatArt.part('rosti_pan',f.x,GROUND_BASE-3+bob);
      else LimmatArt.part('goldbar',f.x,GROUND_BASE-2+bob,.1);
      waterline(f.x,10,s.t);
    }
  }
  function drawWrecks(s) {
    for(const w of s.wrecks) {
      ctx.save();
      ctx.beginPath();ctx.rect(w.x-40,0,80,GROUND_BASE+6);ctx.clip();
      const sink=Math.max(0,w.t-.6)*9;
      LimmatArt.part(w.dir<0?'jetski_ubs_l':'jetski_ubs',w.x,GROUND_BASE+2+sink,-w.dir*Math.min(.5,w.t*.4));
      ctx.restore();
      waterline(w.x,22,s.t);
    }
  }
  // The booths and the robot float on pontoons.
  function drawRafts() {
    const tt=State.level.toitoi;
    if(!tt) return;
    for(const b of tt.booths) if(b.state!=='gone') LimmatArt.part('pontoon',b.x,GROUND_BASE);
    const r=tt.robot;
    if(r && r.alive) LimmatArt.part('pontoon',mid(r),Math.min(GROUND_BASE,r.y+r.h));
  }
  // Foam where a hull meets the water.
  function waterline(x,half,t) {
    ctx.fillStyle='#16123acc';ctx.fillRect(x-half-2,GROUND_BASE+8,half*2+4,6);
    ctx.fillStyle='#e8ecff';
    for(let i=-half;i<half;i+=5) {
      if(Math.floor(t*8+i)%3===0) continue;
      ctx.fillRect(Math.round(x+i),GROUND_BASE+7,3,1);
    }
  }
  function drawSki(name,x,foot,dir,tilt,t) {
    LimmatArt.part(dir<0?name+'_l':name,x,foot,tilt);
    if(foot>=GROUND_BASE-.5) waterline(x,22,t);
  }
  // The hero rides a Zürich-blue jet-ski: drawn under the feet, with the
  // hero standing on the deck (no running legs, no panting).
  function drawRider(p) {
    const s=state();
    if(!s || !p.alive) return false;
    const foot=p.y+p.h, bob=p.onGround ? Math.round(Math.sin(s.t*5)) : 0;
    const tilt=p.onGround ? clamp(p.vx*.04,-.08,.08)*p.facing : -.12*p.facing*Math.sign(-p.vy||1);
    drawSki('jetski',mid(p),foot+bob,p.facing,tilt,s.t);
    Crew.drawPlayer(Object.assign(Object.create(p),{vx:0,y:p.y+bob,breath:null}));
    return true;
  }
  function drawActor(en) {
    if(en.mainframe) return Mainframe.drawActor(en);
    if(!en.banker) return false;
    if(!en.alive) {drawSinking(en);return true;}
    const style=styles[en.variant], s=state();
    const x=mid(en), bob=Math.round(Math.sin(s.t*4.6+en.sway));
    const foot=GROUND_BASE+bob;
    if(en.action==='ram') drawWake(en);
    drawSki('jetski_ubs',x,foot,en.facing,en.tilt,s.t);
    const thrown=en.action==='slap' || (en.action==='recover' && en.elapsed<.22 && en.attack!=='ram');
    const frame=thrown ? 'throw' : en.action==='ram' ? 'step' : 'ride';
    const art=style.name+'_'+(style.name==='bankerin' && frame==='step' ? 'ride' : frame);
    const flip=en.facing===BANKER_FACES[style.name] ? 1 : -1;
    if(en.hurtT>.06) ctx.filter='brightness(2.2)';
    BankerArt.part(art,x-en.facing*5,foot-1,en.action==='ram'?en.facing*.12:0,flip,1);
    ctx.filter='none';
    if(en.action==='windup') drawCarry(en,x,foot);
    tell(en,style);
    return true;
  }
  // What the rider holds up during the wind-up.
  function drawCarry(en,x,foot) {
    if(en.attack==='gold') LimmatArt.part('goldbar',x+en.facing*9,foot-(en.high?30:20),en.facing*.3);
    else if(en.attack==='case') LimmatArt.part('briefcase',x+en.facing*6,foot-38);
  }
  function drawWake(en) {
    const dir=en.facing, x=mid(en);
    ctx.fillStyle='#e8ecffaa';
    for(let i=1;i<6;i++) ctx.fillRect(x-dir*(18+i*9),GROUND_BASE+4-(i%2),dir*-7,1.5);
  }
  function drawSinking(en) {
    const k=en.sink;
    if(!k || !(en.deadT>0)) return;
    const style=styles[en.variant];
    ctx.save();
    ctx.beginPath();ctx.rect(mid(en)+k.x-40,0,80,GROUND_BASE+6);ctx.clip();
    ctx.globalAlpha=clamp(en.deadT/.5,0,1);
    const flip=en.facing===BANKER_FACES[style.name] ? 1 : -1;
    const art=style.name==='bankerin' ? 'bankerin_ko' : 'banker_step';
    const spin=k.wet ? 1.3 : Math.min(1.3,k.t*4);
    BankerArt.part(art,mid(en)+k.x,GROUND_BASE+k.y,-Math.sign(k.vx)*spin,flip,1);
    ctx.restore();
  }
  function tell(e,style) {
    if(e.action!=='windup' && e.action!=='slap') return;
    const x=Math.round(mid(e));
    const call=e.action==='slap' ? '!' : e.attack==='ram' ? 'JUMP!' : e.attack==='case' ? 'MOVE!' : e.high ? 'DUCK!' : 'JUMP!';
    ctx.fillStyle='#100f29';ctx.fillRect(x-19,e.y-22,38,13);
    if(e.action==='windup') {ctx.fillStyle=style.color;ctx.fillRect(x-18,e.y-12,36*e.windup/Math.max(.01,e.duration),2);}
    ctx.fillStyle=style.color;ctx.font='bold 8px monospace';ctx.textAlign='center';ctx.textBaseline='alphabetic';
    ctx.fillText(call,x,e.y-14);ctx.textAlign='left';
    if(e.action!=='windup') return;
    if(e.attack==='case') {
      for(const side of [-1,1]) ctx.fillRect(e.mark+side*15-1,GROUND_BASE-3,2,5);
    } else if(e.attack==='ram') {
      for(let i=14;i<120;i+=8) ctx.fillRect(x+e.facing*i,GROUND_BASE+2,e.facing*4,1);
    }
  }
  function drawBullet(b) {
    if(b.kind!=='goldbar') return false;
    LimmatArt.part('goldbar',b.x+4.5,b.y+2.5,Math.sin(State.runTime*18)*.25);
    return true;
  }
  function drawCases() {
    const s=state();
    for(const c of s.cases) LimmatArt.part('briefcase',c.x,c.y,c.t*9*Math.sign(c.mark-c.x0||1));
  }
  function foreground() {
    const s=state();
    if(!s) return;
    ctx.save();ctx.translate(-State.camX,0);drawCases();ctx.restore();
  }
  function hud() {
    const s=state();
    if(!s) return;
    const box=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
    const txt=(t,x,y,size,c,align='left',max)=>{ctx.fillStyle=c;ctx.font='bold '+size+'px monospace';ctx.textAlign=align;ctx.textBaseline='alphabetic';ctx.fillText(t,x,y,max);};
    ctx.save();
    box(0,27,W,14,'#080e23f7');
    box(0,27,40,13,'#1f5fc8');txt('ZSG',20,37,10,'#fff','center');
    // Bellevue → Rathaus → Platzspitz, with the jet-ski's progress.
    const stops=[['Bellevue',46],['Rathaus',122],['Platzspitz',204]];
    const progress=clamp(State.camX/BOSS_CAM,0,1);
    box(46,38,236,1,'#4b5675');box(46,38,236*progress,1,'#5aeaff');
    const at=s.phase==='boss'?2:progress>.4?1:0;
    stops.forEach(([name,x],i)=>txt(name,x,36,8,i===at?'#ffd27a':'#c8d2ea'));
    let line;
    if(s.phase==='boss') line='MAINFRAME';
    else if(s.lock!=null) line=arenas[s.arena].label+' '+(s.wave.sent-bankers().length)+'/'+s.wave.list.length;
    else line='GO →';
    box(296,27,88,13,'#1b2943');
    txt(line,340,37,8.5,'#ffd27a','center',84);
    // Rösti counter under the bar.
    box(W-62,42,62,12,'#080e23d8');
    LimmatArt.part('rosti',W-54,48,0,.7,.7);
    txt('x '+s.eaten,W-44,51.5,8,'#ffd27a');
    if(s.phase==='river' && s.lock==null && s.goT>0 && Math.floor(s.t*3)%2===0) txt('GO →',W-30,96,14,'#ffd27a','center');
    if(s.phase==='boss') Mainframe.hud();
    const a=s.fade>0 ? s.fade/.6 : 0;
    if(a>0) {ctx.globalAlpha=clamp(a,0,1);box(0,0,W,H,'#080c23');}
    ctx.restore();
  }
  function status() {
    const s=state();
    return s ? {phase:s.phase,arena:s.arena,locked:s.lock!=null,speed:s.speed,cam:State.camX,
      spawned:s.spawned||0,bankers:bankers().length,eaten:s.eaten,rosti:s.rosti.length,
      floats:s.floats.length,cases:s.cases.map(c=>c.mark),finished:s.finished,boss:s.phase==='boss'?Mainframe.status():null,
      toitoi:ToiToi.status()} : null;
  }
  return {active,start,step,update,drawActor,drawBullet,drawRider,draw,foreground,hud,respawn,
    onDefeat,hit,hittable,status,spawn,LENGTH,
    arenas:()=>arenas,bridges:()=>bridges,bossCam:()=>BOSS_CAM,
    wide:active,
    rosti:()=>state()?.rosti||[],
    bossFight:()=>state()?.phase==='boss' && Mainframe.fighting()};
})();
