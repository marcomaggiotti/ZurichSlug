// Level 2 · Badenerstrasse. After House of Klaus the friends walk west from
// the Zypressenstrasse corner to the Letzigrund. Coop and Migros staff have
// declared a price war on them, and the Neo-Züri bike gang owns the block
// around the ramen bar. Three street fights (a Toi-Toi robot waits at the
// building site), then tram 2 wagon by wagon from Albisriederplatz, then the
// Südkurve itself: the fans form a giant centipede in the Letzigrund.
const Letzi=(()=>{
  const street=LetziScape.length;
  // Tram 2 waits right of the shelter at the end of the street.
  const tramX=street-215;
  // One Migros (Lochergut), the bike gang at the ramen bar, one Coop.
  const arenas=[
    {cam:250, waves:[0,2,0,0,2], cap:2, label:'MIGROS', line:'Migros Lochergut: Rabatt uf d Fresse!'},
    {cam:820, waves:[3,3,3,3,3], cap:2, label:'NEO-ZÜRI', line:'Neo-Züri Bike Gang! Achtung, Töff!', kebab:true},
    {cam:1414, waves:[1,2,1,0,1,2], cap:3, label:'COOP', line:'Coop: Mir händ no Platz im Kühlregal.'}
  ];
  // The tram fills up with ZFC fans the closer it gets to the stadium.
  const wagons=[[0,1,4],[2,4,1,3],[4,1,0,4,2]];
  // Styles: 0 Migros cashier, 1 Coop with a trolley, 2 butcher, 3 biker, 4 fan.
  const styles=[
    {move:'throw', hp:12, pace:52, keep:112, warn:.52, call:['DUCK!','JUMP!'], color:'#ffb347'},
    {move:'cart', hp:15, pace:58, keep:0, warn:.55, call:['JUMP!'], color:'#ff7a1f'},
    {move:'crate', hp:13, pace:46, keep:96, warn:.5, call:['MOVE!'], color:'#ff6a6a'},
    {move:'pipe', hp:14, pace:64, keep:34, warn:.46, call:['DUCK!'], color:'#ff3a4a'},
    // 4 ZFC fan on the way to the match: a big swinging haymaker.
    {move:'pipe', hp:13, pace:60, keep:34, warn:.5, call:['DUCK!'], color:'#7fb6ff'}
  ];
  const state=()=>State.level?.letzi||null;
  const active=()=>!!state();
  const mid=e=>e.x+e.w/2;
  const staff=()=>State.entities.filter(e=>e.alive && e.grocer);

  function start(preview=false,part=null) {
    if(preview) {
      hardResetCampaign();
      startMission(0);
      Night.setPractice(true);
      Object.assign(State.level.route,{power:3,bonus:2,refilled:true});
    }
    const l=State.level,p=State.player;
    ToiToi.park(p);
    const s=l.letzi={phase:'street',t:0,leg:0,arena:-1,cleared:0,sent:0,next:0,wave:null,lock:null,
      wagon:0,wagonsCleared:0,tram:{speed:0,door:0,arrive:0},bikes:[],fade:preview?0:.5,wipe:null,
      wide:false,finished:false,beaten:0,robots:0,goT:0,boss:null};
    Object.assign(l,{length:street,solids:[],spawns:[],spawnIndex:0,triggers:[],decors:[]});
    Object.assign(l.route,{active:0,hold:0,upgradeT:0,drops:[]});
    Object.assign(State,{entities:[],bullets:[],particles:[],floats:[],boss:null,vehicle:null,
      camX:0,checkpointX:40,hitstop:0,shake:0,bannerTimer:0,caption:null,captionQueue:[]});
    Object.assign(State.missionStats,{letzi:true,staff:0,wagons:0,kurve:0});
    Bus.skip(); Moves.reset(); clearInputs(); breakCombo();
    const hp=Math.min(p.maxHp,p.hp+2);
    Object.assign(p,makePlayer(),{x:40,maxHp:p.maxHp,hp});
    ToiToi.setup(ToiToi.spots.letzi);
    Music.play(0);
    State.hudBanner='LEVEL 2 · BADENERSTRASSE';State.bannerTimer=2.2;
    caption('Zypressestrass. Coop und Migros händ Krieg erklärt. Uf zum Letzigrund!', Crew.current().name, 3);
    // Practice links can start in the tram or straight at the boss.
    if(part==='tram'||part==='stadium') {State.captionQueue=[];State.caption=null;enter(s,part);}
    return s;
  }

  // -- Grocers ------------------------------------------------------------
  let bikes=0;
  function spawn(x,dir,variant,ride=false) {
    const style=styles[variant];
    const hp=Math.round(style.hp*difficultyConfig().enemyHp);
    const biker=variant===3;
    const e={type:'enemy',kind:biker?'biker':'shopper',grocer:true,letzi:true,variant,move:style.move,
      look:biker?(bikes++)%5:shopperLook(variant),
      x,y:GROUND_BASE-34,w:18,h:34,facing:dir,vx:0,vy:0,onGround:true,alive:true,
      hp,maxHp:hp,score:biker?450:350,walkPhase:0,animT:0,hurtT:0,action:'enter',elapsed:0,duration:0,
      cool:.5+(State.entities.length%3)*.35,windup:0,throws:0,entering:false};
    if(biker && ride) {
      // Rev at the edge of the screen first: the headlight is the tell.
      const [left,right]=bounds();
      e.x=(dir>0?left-30:right+12);
      e.from=mid(e);
      e.end=dir>0?right-54:left+54;
      e.bike={x:mid(e),tilt:0,speed:0,parked:false};
      phase(e,'rev',.68*difficultyConfig().fireDelay);
    }
    State.entities.push(e);
    return e;
  }
  // Coop and Migros staff wear their own shop's colours: the arena decides
  // in the street, the tram mixes both. Men and women, work jacket and
  // hoodie take turns. Look = brand*4 + outfit*2 + gender (see Cast).
  let shoppers=0;
  function shopperLook(variant) {
    const s=state(), n=shoppers++;
    const label=s?.phase==='street' ? arenas[s.arena]?.label : null;
    const brand=variant===4 ? 2 : label==='COOP' ? 0 : label==='MIGROS' ? 1 : n%2;
    return brand*4+((n>>1)%2)*2+n%2;
  }
  function phase(e,action,duration) {
    e.action=action;e.elapsed=0;e.duration=duration;
    e.windup=action==='windup'?duration:0;
    e.vx=0;
  }
  function bounds() {
    const s=state();
    if(s.phase==='street') return s.lock!=null ? [s.lock+4,s.lock+W-4] : [State.camX+2,State.camX+W-2];
    if(s.phase==='tram') return [s.wagon*W+16,s.wagon*W+W-(s.wagonsCleared>s.wagon && s.wagonsCleared<3?2:16)];
    return [4,W-4];
  }
  // The bike charge: rev at the edge, tear across low (JUMP!), power slide,
  // then get off and fight with a pipe. The bike stays where it stopped.
  function ride(e,p,dt,cfg) {
    const b=e.bike;
    e.elapsed+=dt;
    const t=Math.min(1,e.elapsed/Math.max(.001,e.duration));
    if(e.action==='rev') {
      e.windup=e.duration-e.elapsed;
      if(t<1) return true;
      e.hit=false;
      phase(e,'ride',Math.max(.4,Math.abs(e.end-e.from)/(300*cfg.enemySpeed)));
      AudioFX.engine();
      return true;
    }
    if(e.action==='ride') {
      e.x=e.from+(e.end-e.from)*t-e.w/2;
      b.x=mid(e);b.speed=300;
      const box={x:mid(e)-20,y:GROUND_BASE-15,w:40,h:15};
      if(!e.hit && p?.alive && aabb(box,p)) {e.hit=true;damagePlayer(1);}
      else if(!e.hit && p?.alive && !p.onGround && Math.abs(mid(p)-mid(e))<14) {e.hit=true;Night.dodge(e,p);}
      if(Math.floor(e.elapsed*12)!==Math.floor((e.elapsed-dt)*12)) AudioFX.engine();
      if(t>=1) {phase(e,'slide',.5);AudioFX.dent();}
      return true;
    }
    if(e.action==='slide') {
      // The famous sideways stop: the bike skids, sparks fly off the kerb.
      const slip=(1-t)*(1-t);
      e.x+=e.facing*120*slip*dt;
      b.x=mid(e);b.speed=120*slip;b.tilt=Math.sin(t*Math.PI)*.3;
      if(Math.floor(e.elapsed*30)!==Math.floor((e.elapsed-dt)*30)) {
        State.particles.push({x:b.x-e.facing*14,y:GROUND_BASE-1,vx:-e.facing*(.6+((e.elapsed*97)%1)*1.2),vy:-.9,gravity:.06,t:.35,col:'#ffd65c',s:1.5});
      }
      if(t>=1) {
        park(e);
        e.y=GROUND_BASE-e.h;
        phase(e,'recover',.3);
        e.facing=Math.sign(mid(p)-mid(e))||-e.facing;
      }
      return true;
    }
    return false;
  }
  function park(e,fallen=false) {
    const s=state();
    if(s && e.bike) s.bikes.push({x:e.bike.x,dir:e.facing,fallen,look:e.look});
    e.bike=null;
    if(fallen) AudioFX.dent();
  }
  function update(e,p,dt) {
    if(e.kurve) return Kurve.update(e,p,dt);
    if(!e.grocer || !e.alive) return;
    const cfg=difficultyConfig(), style=styles[e.variant];
    const [left,right]=bounds();
    e.y=GROUND_BASE-e.h;
    e.cool=Math.max(0,e.cool-dt);
    if(e.toss) tossStep(e,p,dt);
    if(e.bike && ride(e,p,dt,cfg)) return;
    if(!p?.alive) return;
    const dx=mid(p)-mid(e), d=Math.abs(dx);
    if(e.action==='enter') {
      // Walk in from the edge, then pick a fight.
      const dir=Math.sign((left+right)/2-mid(e))||-1;
      e.facing=dir;e.vx=style.pace*1.4*dir*cfg.enemySpeed;
      e.x+=e.vx*dt;e.walkPhase+=Math.abs(e.vx)*dt*.18;
      if(mid(e)>left+14 && mid(e)<right-14) phase(e,'walk',0);
      return;
    }
    if(e.action==='walk') {
      e.facing=Math.sign(dx)||e.facing;
      const busy=State.entities.some(a=>a!==e && a.alive && a.grocer && (a.action==='windup'||a.action==='dash'||a.action==='slap'));
      if(d<17 && e.cool<=0 && !busy) {phase(e,'slap',.36*cfg.fireDelay);AudioFX.ui();return;}
      if(style.move==='pipe' && e.cool<=0 && !busy && d<39) {
        phase(e,'windup',style.warn*cfg.fireDelay);
        AudioFX.ui();
        return;
      }
      if(style.move!=='pipe' && e.cool<=0 && !busy && d<(style.move==='cart'?165:190) && d>(style.move==='cart'?34:46)) {
        e.high=style.move==='throw' ? (e.throws++%2===0) : false;
        e.mark=mid(p);
        phase(e,'windup',style.warn*cfg.fireDelay);
        AudioFX.ui();
        return;
      }
      let want=0;
      if(style.move==='pipe') want=d>36?Math.sign(dx):0;
      else if(style.keep) {
        if(d>style.keep+26) want=Math.sign(dx);
        else if(d<style.keep-34) want=-Math.sign(dx);
      } else if(d>40) want=Math.sign(dx);
      // Never stack on a colleague.
      const crowd=State.entities.some(a=>a!==e && a.alive && a.grocer && a.action!=='enter' &&
        Math.abs(mid(a)-mid(e))<16 && (mid(a)-mid(e))*want>0);
      e.vx=crowd?0:want*style.pace*cfg.enemySpeed;
      e.x=clamp(e.x+e.vx*dt,left,right-e.w);
      e.walkPhase+=Math.abs(e.vx)*dt*.18;
      return;
    }
    e.elapsed+=dt;
    const t=Math.min(1,e.elapsed/Math.max(.001,e.duration));
    if(e.action==='windup') {
      e.windup=e.duration-e.elapsed;
      if(style.move!=='crate') e.facing=Math.sign(dx)||e.facing;
      if(t<1) return;
      if(style.move==='pipe') {
        // A high swing with the pipe: crouch under it.
        const reach=Math.abs(mid(p)-mid(e))<42 && (mid(p)-mid(e))*e.facing>-6;
        if(reach && !p.crouch && p.y<GROUND_BASE-24) damagePlayer(1);
        else if(reach) Night.dodge(e,p);
        burst(mid(e)+e.facing*16,GROUND_BASE-28,6,style.color);
        AudioFX.slash();
        phase(e,'recover',.5*cfg.fireDelay);
        e.cool=1.05*cfg.fireDelay;
        return;
      }
      if(style.move==='throw') throwItem(e);
      else if(style.move==='cart') {
        e.from=mid(e);
        e.end=clamp(mid(e)+e.facing*Math.min(178,Math.abs(e.mark-mid(e))+38),left+10,right-10);
        e.hit=false;
        phase(e,'dash',Math.max(.2,Math.abs(e.end-e.from)/(290*cfg.enemySpeed)));
        AudioFX.slash();
        return;
      } else {
        e.toss={t:0,from:mid(e),y:e.y+4,mark:e.mark,life:.78};
        AudioFX.jump();
      }
      phase(e,'recover',.62*cfg.fireDelay);
      e.cool=(1.25+.25*(e.variant===2))*cfg.fireDelay;
      return;
    }
    if(e.action==='slap') {
      if(t<1) return;
      if(Math.abs(dx)<24 && p.y+p.h>e.y+6) damagePlayer(1);
      burst(mid(e)+e.facing*10,e.y+14,5,style.color);
      AudioFX.slash();
      phase(e,'recover',.55*cfg.fireDelay);
      e.cool=1.1*cfg.fireDelay;
      return;
    }
    if(e.action==='dash') {
      e.x=e.from+(e.end-e.from)*t-e.w/2;
      const cart={x:e.facing>0?e.x+e.w:e.x-16,y:GROUND_BASE-15,w:16,h:15};
      if(!e.hit && aabb(cart,p)) {
        e.hit=true;
        damagePlayer(1);
      } else if(!e.hit && !p.onGround && Math.abs(mid(p)-mid(cart))<12) {
        e.hit=true; Night.dodge(e,p);
      }
      if(t>=1) {phase(e,'recover',.72*cfg.fireDelay);e.cool=1.4*cfg.fireDelay;AudioFX.dent();}
      return;
    }
    if(e.action==='recover' && t>=1) phase(e,'walk',0);
  }
  function throwItem(e) {
    const high=e.high;
    const y=high?GROUND_BASE-27:GROUND_BASE-8;
    State.bullets.push({x:mid(e)+e.facing*8,y,w:7,h:high?5:7,vx:2.55*e.facing*difficultyConfig().enemySpeed,vy:0,
      dmg:1,from:'enemy',life:2.6,kind:high?'egg':'melon',gravity:false,radius:0,spin:0});
    AudioFX.slash();
  }
  function tossStep(e,p,dt) {
    const c=e.toss;
    c.t+=dt;
    if(c.t<c.life) return;
    e.toss=null;
    burst(c.mark,GROUND_BASE-3,9,'#d9a35a');
    AudioFX.dent();
    if(!p?.alive) return;
    if(Math.abs(mid(p)-c.mark)<16 && p.y+p.h>GROUND_BASE-18) damagePlayer(1);
    else if(Math.abs(mid(p)-c.mark)<34) Night.dodge(e,p);
  }

  // -- Flow -----------------------------------------------------------------
  function wave(list,cap) {return {list,cap,sent:0,next:.6};}
  function runWave(s,dt,spawnAt) {
    const w=s.wave;
    if(!w) return false;
    w.next-=dt;
    const alive=staff().length;
    if(w.sent<w.list.length && alive<w.cap && w.next<=0) {
      const [x,dir]=spawnAt(w.sent);
      spawn(x,dir,w.list[w.sent],s.phase==='street');
      s.spawned=(s.spawned||0)+1;
      w.sent++;w.next=1.05;
      return false;
    }
    return w.sent===w.list.length && alive===0;
  }
  function streetStep(s,dt) {
    const p=State.player;
    if(s.lock==null) {
      const next=arenas[s.arena+1];
      if(next && mid(p)>next.cam+W*.42) {
        s.arena++;s.lock=Math.max(next.cam,Math.round(State.camX));
        s.wave=wave(next.waves,next.cap);
        State.checkpointX=next.cam+40;
        caption(next.line,next.label,2.2);
        AudioFX.alarm();
      }
      // The tram waits at the stop: board it at the end of the street.
      if(s.arena===arenas.length-1 && mid(p)>tramX+62 && !s.wipe) {
        if(ToiToi.riding()) caption('S TOI-BOT passt nöd is Tram!', 'VBZ', 1.6);
        go(s,'tram');
      }
      return;
    }
    const a=arenas[s.arena];
    const done=runWave(s,dt,i=>{
      const right=(i%3)!==1;
      return right ? [s.lock+W+6,-1] : [s.lock-24,1];
    });
    if(done) {
      s.lock=null;s.wave=null;s.cleared++;s.goT=2.4;
      p.grenadeCd=0;
      addScore(500);
      if(a.kebab) Street.spawn({kind:'kebab',x:a.cam+W*.6,y:GROUND_BASE-20});
      if(a.label==='COOP') s.wreck={t:0,next:0};
      caption(s.arena===arenas.length-1?'Ups, de Coop brännt! Ab is Tram 2 zum Letzigrund!':'Feierabend! Weiter!', 'BADENERSTRASSE',1.8);
      Night.finisher(p);
    }
  }
  // The Coop goes up: a chain of blasts along the facade, a white flash,
  // and the burning picture fades in over the intact store.
  const blasts=[[0,1450,140,1.1],[.1,1700,150,1.2],[.2,1560,92,1.4],[.3,1800,118,1.1],
    [.42,1400,64,1],[.55,1650,44,1.3],[.7,1770,160,.9],[.85,1520,30,1]];
  function wreckStep(s,dt) {
    const w=s.wreck;
    w.t+=dt;
    while(w.next<blasts.length && w.t>=blasts[w.next][0]) {
      const [,x,y,size]=blasts[w.next++];
      ToiToi.boom(x,y+12,size*1.3);
      if(w.next%2) AudioFX.explode(size);
      State.shake=Math.max(State.shake,5);
    }
  }
  const wreckAlpha=s=>s.wreck ? clamp((s.wreck.t-.32)/.3,0,1) : 0;
  function tramStep(s,dt) {
    const tram=s.tram, p=State.player;
    tram.speed=s.wagonsCleared>=3 ? Math.max(0,tram.speed-90*dt) : Math.min(230,tram.speed+60*dt);
    if(s.wagonsCleared>=3) {
      if(tram.speed>0) return;
      tram.arrive+=dt;
      if(tram.arrive>.6 && !s.wipe) {
        caption('Letzigrund! Uusstiige!', 'VBZ', 1.6);
        go(s,'stadium');
      }
      return;
    }
    if(s.wagonsCleared>s.wagon) {
      // Open the gangway and move on through it.
      tram.door=Math.min(1,tram.door+dt*2.5);
      if(mid(p)>s.wagon*W+W-22 && !s.wipe) go(s,'wagon');
      return;
    }
    tram.door=Math.max(0,tram.door-dt*3);
    const left=s.wagon*W;
    const done=runWave(s,dt,i=>{
      // From the far gangway, or through the middle doors.
      return i%3===2 ? [left+186,-1] : [left+W-30,-1];
    });
    if(done) {
      s.wagonsCleared++;s.wave=null;
      State.missionStats.wagons++;
      p.hp=Math.min(p.maxHp,p.hp+1);p.grenadeCd=0;
      addScore(600);
      burst(mid(p),p.y+9,12,'#75ffe0');
      if(s.wagonsCleared===2) Street.spawn({kind:'kebab',x:left+W*.6,y:GROUND_BASE-20});
      caption(s.wagonsCleared>=3?'Wagen frei! Nächschte Halt: Letzigrund.':'Wagen frei!  +1 HP  ·  Weiter nach vorne →','VBZ',2);
      if(s.wagonsCleared>=3) Night.finisher(p);
    }
  }
  function go(s,to) {
    s.wipe={to,t:0};
  }
  function enter(s,to) {
    const l=State.level,p=State.player;
    State.bullets=[];
    State.entities=[];
    Moves.reset();
    if(to==='tram') {
      ToiToi.park(p);
      ToiToi.clear();
      s.phase='tram';s.wide=true;s.wagon=0;
      l.length=W*3;
      p.x=30;State.camX=0;State.checkpointX=30;
      s.wave=wave(wagons[0],2);
      caption('Im Tram 2: Billett? Nei — Coop-Mitarbeiter!', 'VBZ', 2);
      AudioFX.alarm();
    } else if(to==='wagon') {
      s.wagon++;
      p.x=s.wagon*W+22;State.camX=s.wagon*W;State.checkpointX=p.x;
      s.tram.door=0;
      s.wave=wave(wagons[s.wagon],s.wagon?3:2);
    } else if(to==='stadium') {
      s.phase='stadium';s.wide=true;
      l.length=W;
      p.x=60;State.camX=0;State.checkpointX=60;
      ToiToi.setup(ToiToi.spots.stadium);
      s.boss=Kurve.begin();
      Music.play(0);
    }
    Object.assign(p,{y:GROUND_BASE-p.h,vx:0,vy:0,onGround:true});
  }
  function tick(dt) {
    const s=state();
    s.t+=dt;s.leg+=dt;
    s.fade=Math.max(0,s.fade-dt);
    s.goT=Math.max(0,s.goT-dt);
    if(s.wipe) {
      s.wipe.t+=dt;
      if(s.wipe.t>=.38 && !s.wipe.done) {s.wipe.done=true;enter(s,s.wipe.to);}
      if(s.wipe.t>=.76) s.wipe=null;
      return true;
    }
    if(s.finished) {
      s.leg+=0;
      if(s.leg>=2.4) finish();
      return false;
    }
    if(s.phase==='street') {streetStep(s,dt);if(s.wreck) wreckStep(s,dt);}
    else if(s.phase==='tram') tramStep(s,dt);
    else if(s.phase==='stadium') {
      Kurve.tick(dt);
      if(Kurve.defeated() && !s.finished) {
        s.finished=true;s.leg=0;
        State.missionStats.kurve=1;
      }
    }
    return false;
  }
  function finish() {
    const p=State.player;
    ToiToi.park(p);
    ToiToi.clear();
    State.level.letzi=null;
    Train.start();
  }
  // Whole update for one frame while the level is running.
  function step(dt) {
    const s=state(), p=State.player;
    if(tick(dt)) {updateParticles(dt);return;}
    if(!state()) return;
    updatePlayer(dt);
    clampPlayer(p);
    updateEnemies(dt);
    if(p.alive && State.mode==='PLAY') Moves.update(dt);
    updateBullets(dt);
    updateParticles(dt);
    camera(dt);
  }
  function clampPlayer(p) {
    if(!p?.alive) return;
    const s=state(), [left,right]=bounds();
    const x=clamp(p.x,left,right-p.w);
    if(x!==p.x) {p.x=x;p.vx=0;}
    if(s.phase==='street' && s.arena===arenas.length-1 && s.lock==null) return;
  }
  function camera(dt=0) {
    const s=state(), p=State.player;
    if(!s || !p) return;
    if(s.phase==='street') {
      let aim=s.lock!=null ? s.lock : clamp(mid(p)-W*.4,0,street-W);
      // Metal Slug rule: the camera never scrolls back.
      aim=Math.max(aim,State.camX);
      if(dt) State.camX+=clamp(aim-State.camX,-260*dt,260*dt);
      else State.camX=aim;
    } else if(s.phase==='tram') State.camX=s.wagon*W;
    else State.camX=0;
  }
  function respawn() {
    const p=State.player;
    ToiToi.respawn(p);
    p.x=State.checkpointX;
    camera();
  }
  function left() {return bounds()[0];}
  function right() {return bounds()[1];}

  function onDefeat(en) {
    if(en.grocer) {
      State.missionStats.staff++;
      if(en.bike) park(en,true);
      const s=state();
      if(s?.wave && s.wave.sent===s.wave.list.length && staff().length===0) Night.finisher(en);
    }
  }
  function hit(en,dmg,srcX) {
    if(en.kurve) return Kurve.hit(en,dmg,srcX);
    return false;
  }

  // -- Drawing --------------------------------------------------------------
  function draw(cam) {
    const s=state();
    if(s.phase==='street') {
      LetziScape.drawStreet(cam,s.t,wreckAlpha(s));
      ctx.save();ctx.translate(-cam,0);
      const doors=clamp((State.player?.x-(tramX-50))/60,0,1);
      LetziScape.tramSide(tramX,GROUND_BASE+2,190,doors);
      drawBikes();
      ctx.restore();
    } else if(s.phase==='tram') {
      LetziScape.drawTram(s.t,s.tram.speed,s.wagon,s.tram.door,s.tram.speed/230);
    } else {
      LetziScape.drawStadium(s.t,Kurve.crowd());
    }
  }
  function drawActor(en) {
    if(en.kurve) {Kurve.drawSegment(en);return true;}
    if(!en.grocer) return false;
    if(!en.alive && !(en.deadT>0)) return true;
    const style=styles[en.variant];
    if(en.toss) drawCrate(en);
    if(en.bike) {drawRider(en,style);return true;}
    if(en.alive && en.action==='dash') drawCart(en);
    // Strike frame: the slap, the trolley push, the release of a throw.
    const strike=en.alive && (en.action==='slap' || en.action==='dash' ||
      (en.action==='recover' && en.elapsed<.22 && style.move!=='cart'));
    const run=en.alive && en.action==='enter';
    Cast.draw(Object.assign(Object.create(en),{variant:en.look,strike,run,
      windup:en.action==='windup'?en.windup:0}));
    if(en.alive) tell(en,style);
    if(en.alive && en.action!=='dash' && style.move==='cart') {
      // The trolley waits beside its pusher between charges.
      ctx.save();ctx.globalAlpha=.9;drawCart(en,true);ctx.restore();
    }
    return true;
  }
  // A long red bike with a rounded fairing, twin tail lights and a
  // headlight that throws a beam down the road.
  function drawBike(x,dir,tilt=0,speed=0,fallen=false) {
    const t=State.runTime;
    ctx.save();
    ctx.translate(Math.round(x*2)/2,GROUND_BASE);
    ctx.scale(dir,1);
    ctx.fillStyle='#08041299';ctx.beginPath();ctx.ellipse(0,-.5,24,2.4,0,0,Math.PI*2);ctx.fill();
    if(fallen) {ctx.translate(0,-4);ctx.rotate(-.12);ctx.scale(1,.55);}
    ctx.rotate(-tilt);
    if(speed>20) {
      // Light trails: the tail lights smear out behind the bike.
      ctx.save();ctx.globalCompositeOperation='lighter';
      const len=Math.min(90,speed*.3);
      const f=ctx.createLinearGradient(-22,0,-22-len,0);
      f.addColorStop(0,'#ff2a3acc');f.addColorStop(1,'#ff2a3a00');
      ctx.fillStyle=f;ctx.fillRect(-22-len,-12.5,len,2.2);ctx.fillRect(-22-len*.8,-9.5,len*.8,1.2);
      ctx.restore();
    }
    const wheel=wx=>{
      ctx.fillStyle='#07060c';ctx.beginPath();ctx.arc(wx,-6.5,6.5,0,Math.PI*2);ctx.fill();
      ctx.strokeStyle='#3a3848';ctx.lineWidth=.8;ctx.beginPath();ctx.arc(wx,-6.5,5.2,0,Math.PI*2);ctx.stroke();
      ctx.fillStyle='#c81e2c';ctx.beginPath();ctx.arc(wx,-6.5,3.4,0,Math.PI*2);ctx.fill();
      ctx.save();ctx.translate(wx,-6.5);ctx.rotate(-t*speed*.12);
      ctx.fillStyle='#ffd0d0';for(let k=0;k<3;k++){ctx.rotate(Math.PI*2/3);ctx.fillRect(-.4,-3.2,.8,2.4);}
      ctx.restore();
      ctx.fillStyle='#e8e8f0';ctx.beginPath();ctx.arc(wx,-6.5,1,0,Math.PI*2);ctx.fill();
    };
    wheel(-15);wheel(15);
    // Frame and fork.
    ctx.strokeStyle='#2a2838';ctx.lineWidth=1.6;
    ctx.beginPath();ctx.moveTo(-15,-6.5);ctx.lineTo(-6,-10);ctx.lineTo(10,-11);ctx.lineTo(15,-6.5);ctx.stroke();
    // Body shell: one long sweep from tail to nose.
    ctx.fillStyle='#120610';
    ctx.beginPath();ctx.moveTo(-24,-12);ctx.quadraticCurveTo(-22,-20,-10,-19);ctx.lineTo(-2,-17);
    ctx.quadraticCurveTo(6,-25,16,-21);ctx.quadraticCurveTo(25,-17,24,-10);ctx.lineTo(20,-7);
    ctx.lineTo(8,-8);ctx.lineTo(-8,-8);ctx.lineTo(-20,-9);ctx.closePath();ctx.fill();
    const paint=ctx.createLinearGradient(0,-24,0,-8);
    paint.addColorStop(0,'#ff5a5a');paint.addColorStop(.45,'#e01826');paint.addColorStop(1,'#7a0812');
    ctx.fillStyle=paint;
    ctx.beginPath();ctx.moveTo(-23,-12.5);ctx.quadraticCurveTo(-21,-19,-10,-18);ctx.lineTo(-2,-16);
    ctx.quadraticCurveTo(6,-24,16,-20);ctx.quadraticCurveTo(24,-16.5,23,-10.5);ctx.lineTo(19.5,-8);
    ctx.lineTo(8,-9);ctx.lineTo(-8,-9);ctx.lineTo(-19.5,-9.8);ctx.closePath();ctx.fill();
    // Highlights, the white side panel, the seat and the windscreen.
    ctx.strokeStyle='#ffd0d0';ctx.lineWidth=.7;
    ctx.beginPath();ctx.moveTo(-21,-17);ctx.quadraticCurveTo(-14,-18.6,-9,-17.6);ctx.stroke();
    ctx.beginPath();ctx.moveTo(4,-21.5);ctx.quadraticCurveTo(10,-22.8,16,-20.4);ctx.stroke();
    ctx.fillStyle='#f4eef0';ctx.beginPath();ctx.moveTo(-4,-14);ctx.lineTo(12,-15);ctx.lineTo(14,-12);ctx.lineTo(-2,-11);ctx.fill();
    ctx.fillStyle='#e01826';ctx.fillRect(2,-13.6,6,1.4);
    ctx.fillStyle='#1a1020';ctx.beginPath();ctx.moveTo(-12,-18.4);ctx.quadraticCurveTo(-6,-20,-2,-16.4);ctx.lineTo(-11,-16.4);ctx.fill();
    ctx.fillStyle='#8fe6ffaa';ctx.beginPath();ctx.moveTo(10,-22.5);ctx.quadraticCurveTo(14,-27,19,-24);ctx.lineTo(16,-21);ctx.fill();
    // Exhaust and tail lights.
    ctx.fillStyle='#b8bcc8';ctx.fillRect(-22,-8.6,10,1.8);
    ctx.fillStyle='#ff2a3a';ctx.fillRect(-24.5,-13,2,2.4);ctx.fillRect(-24,-10,1.6,1.4);
    // Headlight and its beam.
    ctx.fillStyle='#fff8d8';ctx.beginPath();ctx.ellipse(22.6,-14,1.6,2.2,0,0,Math.PI*2);ctx.fill();
    ctx.save();ctx.globalCompositeOperation='lighter';
    const beam=ctx.createLinearGradient(22,0,90,0);
    beam.addColorStop(0,'#fff6c860');beam.addColorStop(1,'#fff6c800');
    ctx.fillStyle=beam;ctx.beginPath();ctx.moveTo(22,-15.5);ctx.lineTo(90,-22);ctx.lineTo(90,0);ctx.lineTo(22,-12.5);ctx.fill();
    const halo=ctx.createRadialGradient(23,-14,0,23,-14,8);
    halo.addColorStop(0,'#fffbe0cc');halo.addColorStop(1,'#fffbe000');
    ctx.fillStyle=halo;ctx.fillRect(15,-22,16,16);
    ctx.restore();
    ctx.restore();
  }
  function drawRider(en,style) {
    const b=en.bike, dir=en.facing;
    if(en.action==='rev') {
      // Offscreen: only the headlight glare and the call at the edge.
      const [left,right]=bounds();
      const ex=dir>0?left+2:right-2, pulse=.6+.4*Math.sin(State.runTime*30);
      ctx.save();ctx.globalCompositeOperation='lighter';
      const f=ctx.createRadialGradient(ex,GROUND_BASE-14,0,ex,GROUND_BASE-14,34*pulse);
      f.addColorStop(0,'#fff8e0ee');f.addColorStop(.3,'#ffd89a66');f.addColorStop(1,'#ffd89a00');
      ctx.fillStyle=f;ctx.fillRect(ex-40,GROUND_BASE-54,80,80);
      ctx.restore();
      const x=ex+dir*26;
      ctx.fillStyle='#100f29';ctx.fillRect(x-19,GROUND_BASE-44,38,13);
      ctx.fillStyle=style.color;ctx.fillRect(x-18,GROUND_BASE-34,36*en.windup/Math.max(.01,en.duration),2);
      ctx.font='bold 8px monospace';ctx.textAlign='center';ctx.textBaseline='alphabetic';
      ctx.fillText('JUMP!',x,GROUND_BASE-36);ctx.textAlign='left';
      for(let i=12;i<110;i+=8) {ctx.fillRect(ex+dir*i,GROUND_BASE-2,dir*4,1);}
      return;
    }
    // Rider leaning over the tank; the fairing hides the legs.
    const lean=en.action==='slide'?.25:.42;
    if(en.hurtT>.06) ctx.filter='brightness(2.2)';
    Cast.drawPose('biker',en.look,0,b.x-dir*5,GROUND_BASE-7-Math.abs(Math.sin(State.runTime*40))*.4,dir,lean,.92);
    ctx.filter='none';
    drawBike(b.x,dir,b.tilt,b.speed);
  }
  function drawBikes() {
    const s=state();
    for(const b of s.bikes||[]) {
      if(b.x<State.camX-40 || b.x>State.camX+W+40) continue;
      drawBike(b.x,b.dir,0,0,b.fallen);
    }
  }
  function drawCart(e,parked=false) {
    const x=e.facing>0?e.x+e.w+(parked?-2:0):e.x-16-(parked?-2:0), y=GROUND_BASE-15;
    ctx.save();
    ctx.translate(Math.round(x),y);
    ctx.fillStyle='#0d0f1c';ctx.fillRect(-1,0,18,12);
    ctx.fillStyle='#c9d2de';
    for(let i=0;i<16;i+=3) ctx.fillRect(i,1,1,10);
    for(let j=1;j<11;j+=3) ctx.fillRect(0,j,16,1);
    ctx.fillStyle='#ff6a13';ctx.fillRect(0,0,16,2);
    const hx=e.facing>0?-3:16;
    ctx.fillStyle='#c9d2de';ctx.fillRect(hx,-3,3,2);
    ctx.fillStyle='#222';ctx.beginPath();ctx.arc(3,13.5,1.8,0,Math.PI*2);ctx.arc(13,13.5,1.8,0,Math.PI*2);ctx.fill();
    if(!parked) {ctx.fillStyle='#ffffffaa';for(let i=0;i<3;i++)ctx.fillRect(-e.facing*(6+i*5)+(e.facing>0?-4:16),3+i*3,4,1);}
    ctx.restore();
  }
  function drawCrate(e) {
    const c=e.toss, t=clamp(c.t/c.life,0,1);
    const x=c.from+(c.mark-c.from)*t, y=c.y+(GROUND_BASE-10-c.y)*t-70*t*(1-t)*1.6;
    ctx.save();
    // Landing marker.
    ctx.fillStyle=Math.floor(State.runTime*12)%2?'#ff6a6a':'#ffd0d0';
    for(const side of [-1,1]) ctx.fillRect(c.mark+side*16-1,GROUND_BASE-3,2,4);
    ctx.fillRect(c.mark-10,GROUND_BASE-1,20,1);
    ctx.translate(x,y);ctx.rotate(t*5);
    ctx.fillStyle='#4a2f1a';ctx.fillRect(-6,-5,12,10);
    ctx.fillStyle='#c98a4b';ctx.fillRect(-5,-4,10,8);
    ctx.fillStyle='#8a5a2e';ctx.fillRect(-5,-1,10,1);
    ctx.fillStyle='#e8262f';ctx.fillRect(-3,-3,2,2);ctx.fillStyle='#2b9f4a';ctx.fillRect(1,-3,2,2);
    ctx.restore();
  }
  function tell(e,style) {
    const x=Math.round(mid(e));
    if(e.action==='windup' || e.action==='slap') {
      const call=e.action==='slap'?'!':style.move==='throw'?(e.high?'DUCK!':'JUMP!'):style.call[0];
      ctx.fillStyle='#100f29';ctx.fillRect(x-19,e.y-20,38,13);
      if(e.action==='windup') {ctx.fillStyle=style.color;ctx.fillRect(x-18,e.y-10,36*e.windup/Math.max(.01,e.duration),2);}
      ctx.fillStyle=style.color;ctx.font='bold 8px monospace';ctx.textAlign='center';ctx.textBaseline='alphabetic';
      ctx.fillText(call,x,e.y-12);ctx.textAlign='left';
      if(style.move==='crate' && e.action==='windup') {
        ctx.fillStyle=style.color;
        for(const side of [-1,1]) ctx.fillRect(e.mark+side*16-1,GROUND_BASE-3,2,4);
      }
      if(style.move==='cart' && e.action==='windup') {
        ctx.fillStyle=style.color;
        for(let i=12;i<120;i+=8) ctx.fillRect(x+e.facing*i,GROUND_BASE-2,e.facing*4,1);
      }
    }
  }
  function drawBullet(b) {
    if(b.kind==='egg') {
      ctx.fillStyle='#100f29';ctx.beginPath();ctx.ellipse(b.x+3.5,b.y+2.5,4.6,3.6,0,0,Math.PI*2);ctx.fill();
      ctx.fillStyle='#fffaf0';ctx.beginPath();ctx.ellipse(b.x+3.5,b.y+2.5,3.6,2.6,0,0,Math.PI*2);ctx.fill();
      ctx.fillStyle='#ff6a13';ctx.fillRect(b.x+1,b.y+2,5,1);
      return true;
    }
    if(b.kind==='melon') {
      const a=State.runTime*14*Math.sign(b.vx);
      ctx.save();ctx.translate(b.x+3.5,b.y+3.5);ctx.rotate(a);
      ctx.fillStyle='#100f29';ctx.beginPath();ctx.arc(0,0,4.6,0,Math.PI*2);ctx.fill();
      ctx.fillStyle='#ff8a1a';ctx.beginPath();ctx.arc(0,0,3.6,0,Math.PI*2);ctx.fill();
      ctx.fillStyle='#ffc06a';ctx.fillRect(-3,-.5,6,1);
      ctx.restore();
      return true;
    }
    return Kurve.drawBullet(b);
  }
  function foreground() {
    const s=state();
    if(!s) return;
    if(s.phase==='stadium') Kurve.foreground();
    // The flash of the Coop going up.
    const f=s.wreck && s.phase==='street' ? 1-Math.abs(s.wreck.t-.34)/.22 : 0;
    if(f>0) {ctx.fillStyle='rgba(255,236,200,'+(f*.8).toFixed(3)+')';ctx.fillRect(0,0,W,H);}
  }
  function hud() {
    const s=state();
    if(!s) return;
    const box=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
    const txt=(t,x,y,size,c,align='left',max)=>{ctx.fillStyle=c;ctx.font='bold '+size+'px monospace';ctx.textAlign=align;ctx.textBaseline='alphabetic';ctx.fillText(t,x,y,max);};
    ctx.save();
    box(0,27,W,14,'#080e23f7');
    box(0,27,40,13,'#1f5fc8');txt('VBZ',20,37,10,'#fff','center');
    // Zypressenstrasse → (tram 2) → Letzigrund, with a line between stops.
    const stops=[['Zypressenstr.',46,62],['Tram 2',150,29],['Letzigrund',222,48]];
    const at=s.phase==='street'?0:s.phase==='tram'?1:2;
    stops.forEach(([name,x,w],i)=>{
      txt(name,x,37,8,i===at?'#ffd27a':'#c8d2ea');
      if(i<2) {const a=x+w+4, b=stops[i+1][1]-4;box(a,33,b-a,1.5,i<at?'#5aeaff':'#4b5675');}
    });
    let line='', accent='#ffd27a';
    if(s.phase==='street') {
      line=s.lock!=null ? arenas[s.arena].label+' '+(s.wave.sent-staff().length)+'/'+s.wave.list.length : 'GO →';
    } else if(s.phase==='tram') {
      line=s.wagonsCleared>s.wagon||s.wagonsCleared>=3 ? 'WEITER →' : 'WAGEN '+(s.wagon+1)+'/3';
    } else line='DIE KURVE';
    box(296,27,88,13,'#1b2943');
    txt(line,340,37,8.5,accent,'center',84);
    if(s.phase==='street' && s.lock==null && (s.goT>0 || s.arena<0) && Math.floor(s.t*3)%2===0) {
      txt('GO →',W-30,96,14,'#ffd27a','center');
    }
    if(s.phase==='tram' && (s.wagonsCleared>s.wagon) && s.wagonsCleared<3 && Math.floor(s.t*3)%2===0) {
      txt('→',W-26,120,16,'#5aeaff','center');
    }
    if(s.phase==='stadium') Kurve.hud();
    const fadeIn=s.fade>0 ? s.fade/.5 : 0;
    const wipe=s.wipe ? (s.wipe.t<.38 ? s.wipe.t/.38 : 1-(s.wipe.t-.38)/.38) : 0;
    const a=Math.max(fadeIn,wipe);
    if(a>0) {ctx.globalAlpha=clamp(a,0,1);box(0,0,W,H,'#080c23');}
    ctx.restore();
  }
  function status() {
    const s=state();
    return s ? {spawned:s.spawned||0,phase:s.phase,arena:s.arena,locked:s.lock!=null,cleared:s.cleared,wagon:s.wagon,wrecked:!!s.wreck,
      wagonsCleared:s.wagonsCleared,staff:staff().length,finished:s.finished,
      boss:s.phase==='stadium'?Kurve.status():null,toitoi:ToiToi.status()} : null;
  }
  return {active,start,step,tick,update,drawActor,drawBullet,draw,foreground,hud,camera,respawn,
    onDefeat,hit,status,left,right,spawn,arenas,
    wide:()=>!!state()?.wide,
    bossFight:()=>state()?.phase==='stadium' && Kurve.fighting()};
})();
