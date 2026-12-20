// Ordinary movement, fire and specials from Bus 31 to the boss. No teleports,
// direct damage, difficulty tweaks or forced progress on this path.
mock.playStreet = (render=false) => {
  const {press,release,step} = window.RUSTED_CANNON;
  const roster = {2:['bouncer',3], 3:['rocker',5], 4:['pickpocket',3], 4.5:['police',4], 5:['rapper',3]};
  const enemies = new Set(), visited = new Set(), fights = new Set(), powers = new Set();
  const crossings = new Set(), cars = new Set();
  const center = actor => actor.x + actor.w / 2;
  const controls = ['arrowleft','arrowright','c','x'];
  // Jump the marked landings and dash attacks, stay low on a vault.
  const threatened = (p,e) => {
    if(e.action==='leap') return ['slam','dive','drums'].includes(e.move) &&
      e.duration-e.elapsed<.32 && Math.abs(e.end-center(p))<35;
    if(e.action==='windup') return !e.apex && e.windup<.23 && Math.abs(center(e)-center(p))<80;
    return e.action==='dash' && Math.abs(center(e)-center(p))<80;
  };
  let n=0, reachedDoor=false;
  press('z');
  while (State.mode === 'PLAY' && !State.boss && n++ < 8400) {
    const p=State.player, {active,stop,total,refilled}=Street.status();
    visited.add(stop);
    powers.add(State.level.route.power);
    if (p.x%Street.block>=W) crossings.add(Math.floor(p.x/Street.block));
    if (stop===6 && p.x>=6*Street.block+230) reachedDoor=true;
    controls.forEach(release);
    if (!active) {
      // Don't sprint past a bottle in mid-air. Leap over a telegraphed
      // punch or fine and use a ready special against a group.
      const lane=State.entities.filter(e=>e.alive && e.type==='enemy' && e.section!=null);
      const drink=State.entities.some(e=>e.alive && e.kind==='drink' && Math.abs(center(e)-center(p))<7);
      if (!drink || p.onGround) press('arrowright');
      if (p.onGround && !State.hitstop && p.invuln<=0) {
        const fine=State.bullets.some(b=>b.kind==='ticket' && (center(p)-center(b))*b.vx>0 &&
          Math.abs(center(p)-center(b))<61);
        const punch=lane.some(e=>e.kind==='thug' && (e.punch>0 || e.windup>0 && e.windup<.14) &&
          Math.abs(center(p)-center(e))<82);
        if (fine || punch) press('x');
        else if (lane.length>=2 && p.grenadeCd<=0) press('c');
      }
    } else {
      fights.add(stop);
      assert(refilled,'Passing Olé must refill the player');
      assert.equal(State.level.route.power,Math.min(3,Math.ceil(stop)-2));
      assert.equal(total, roster[stop][1]);
      // A Bordello shot can defeat an officer on the very frame the
      // roadblock opens. Count the whole squad, but aim only at live foes.
      const rosterHere=State.entities.filter(e=>e.arena===stop);
      for (const e of rosterHere) {
        if (e.kind==='policeCar') {
          assert.equal(stop,4.5);
          cars.add(e);
          continue;
        }
        assert.equal(e.kind,roster[stop][0]);
        if (e.entering) assert.equal(e.hp,e.maxHp,'Door and stage entrants are outside the combat lane');
        enemies.add(e);
      }
      const rivals=rosterHere.filter(e=>e.alive && e.type==='enemy');
      const dx=rivals.map(e=>center(e)-center(p)).sort((a,b)=>Math.abs(a)-Math.abs(b))[0];
      // The fifth drink is just inside the roadblock. Don't let a ticket
      // dodge carry the player past it while lining up the next target.
      const bottle=stop===4.5 && State.entities.find(e=>e.kind==='drink' && e.alive && e.x>=4.5*Street.block);
      if (bottle) {
        const gap=center(bottle)-center(p);
        if (Math.abs(gap)>6) press(gap>0?'arrowright':'arrowleft');
      } else if (dx && (Math.abs(dx)>125 || p.facing!==Math.sign(dx))) {
        press(dx>0?'arrowright':'arrowleft');
      }
      if (p.onGround && !State.hitstop) {
        const incoming=State.bullets.some(b=>b.from==='enemy' && (center(p)-center(b))*b.vx>0 && Math.abs(center(p)-center(b))<65);
        const close=rivals.some(e=>threatened(p,e));
        if ((incoming || close) && p.invuln<=0) press('x');
        else if (dx && Math.abs(dx)<145 && p.grenadeCd<=0) press('c');
      }
    }
    const kills=State.kills, cam=State.camX;
    if(render && n%35===0) mock.frames(); else step();
    if (p.alive && p===State.player && !State.boss)
      assert(Math.abs(State.camX-cam)<8,'Camera cut at x='+cam);
    if(State.kills>kills) assert(!State.entities.some(e=>!e.alive && e.deadT>0 && e.x>State.camX+W),'No offscreen eliminations');
  }
  controls.forEach(release); release('z');
  assert(State.boss, 'Failed to reach Klaus: '+JSON.stringify(window.RUSTED_CANNON.getState())+' '+JSON.stringify(Street.status()));
  visited.add(Street.status().stop);
  assert.deepEqual([...visited],[0,1,2,3,4,4.5,5,6]);
  assert.deepEqual([...crossings],[0,1,2,3,4,5]);
  assert.deepEqual([...fights],[2,3,4,4.5,5]);
  assert.deepEqual([...powers],[0,1,2,3]);
  assert.equal(cars.size,1,'One police car per run');
  const [car]=cars;
  assert(!car.alive && car.hp<=0,'The car must be destroyed before reaching Gotthard');
  for (const [stop,[kind,count]] of Object.entries(roster)) {
    const rivals=[...enemies].filter(e=>e.arena===Number(stop));
    assert.equal(rivals.length,count,kind+' count');
    assert(rivals.every(e=>!e.alive && e.hp<=0),kind+' must be defeated');
    if(kind==='rocker'||kind==='rapper') assert.equal(new Set(rivals.map(e=>e.variant)).size,count);
  }
  assert(Claus.active());
  assert(reachedDoor, 'The street must continue to the actual door of House of Klaus');
  assert(Math.abs(State.player.x-State.camX-42)<4, 'Enter the lounge on the left');
  assert.equal(State.camX,6*Street.block);
  assert.equal(State.level.route.power,3);
  assert.equal(State.missionStats.drinks,5);
  assert.equal(State.level.spawnIndex,State.level.spawns.length);
  return n;
};

mock.playKlaus = (expectMusic) => {
  const api=window.RUSTED_CANNON;
  const hero=State.player.hero;
  const guards=new Set();
  assert(Claus.active() && State.boss.protected);
  // Keep Z released until the first guard takes off again. With all three
  // upgrades Lucky can defeat every guard before a leap starts on easy.
  api.release('z');
  let phase=0, n=0, dodgedLaser=false, leapt=false;
  while(State.mode==='PLAY' && !Letzi.active() && n++<3200){
    assert(Claus.active());
    const p=State.player, b=State.boss;
    phase=Math.max(b.phase,phase);
    const group=State.entities.filter(e=>e.kind==='bodyguard');
    const target=group.filter(e=>e.alive && !e.flight)
      .sort((a,c)=>Math.abs(a.x-p.x)-Math.abs(c.x-p.x))[0] || b;
    const aimAt = Math.sign(target.x+target.w/2-p.x-p.w/2);
    // In the final round the mirror ball locks onto the player's position
    // between sweeps. Take one sidestep, then turn back to the target.
    if(b.mark!=null && Math.abs(b.mark-p.x-p.w/2)<23)
      api.press(b.mark-State.camX<W/2?'arrowright':'arrowleft');
    else if(aimAt && p.facing!==aimAt) api.press(aimAt===1?'arrowright':'arrowleft');
    for(const e of group) {
      guards.add(e);
      if(!leapt && e.leap && e.flight>0) {
        leapt=true;
        api.press('z');
      }
    }
    if (p.alive && p.onGround && b.alive && State.hitstop<=0) {
      // The floor lights warn of a low sweep. Guards mark their landing spot.
      const laser=b.laserIn>0 && b.laserIn<.4;
      const impact=group.some(g=>g.alive && g.flight>0 && g.flight<.36 && Math.abs(g.landing-p.x-p.w/2)<32);
      if(laser || impact) api.press('x');
      else if(group.some(g=>g.alive && g.windup>0 && !g.leap)) api.press('arrowdown');
      else if(!b.protected && p.grenadeCd<=0) api.press('c');
    }
    if (b.dodgeBonus) dodgedLaser=true;
    if (expectMusic && (n%35===0 || n===2)) mock.frames(); else api.step();
    if (expectMusic && n===2) expectMusic('nachtzug');
    api.release('arrowleft');api.release('arrowright');
    api.release('c');api.release('x');api.release('arrowdown');
  }
  api.release('z');
  assert.equal(phase,3);assert.equal(guards.size,5);
  assert(leapt,'A bodyguard leaps after landing');
  assert(dodgedLaser,hero+' jumped over a Klaus laser');
  assert(Letzi.active());assert.equal(State.mode,'PLAY');assert.equal(Drops.level(),5);
  assert.equal(State.player.hero,hero);
  n+=mock.playLetzi(!!expectMusic);
  assert(Limmat.active());assert.equal(State.mode,'PLAY');
  assert.equal(State.player.hero,hero);
  n+=mock.playLimmat(!!expectMusic);
  assert(Train.active());assert.equal(State.mode,'PLAY');
  assert.equal(State.player.hero,hero);
  n+=mock.rideTrain(!!expectMusic);
  assert(State.missionResult.objectiveComplete);
  return n;
};

// Finish the rail section using ordinary player inputs, including all four gaps.
mock.rideTrain = (render=false) => {
  const {press,release,step}=window.RUSTED_CANNON;
  const mid=e=>e.x+e.w/2;
  const keys=['d','a','x','s','c','z'];
  let n=0;
  while(State.mode==='PLAY' && ++n<4200){
    keys.forEach(release);
    const p=State.player,s=State.level.train,x=mid(p),d=Train.deckAt(x);
    if(p.alive&&!s.fall){
      if(s.phase==='platform'||s.phase==='cross') {
        press('d');
        if(p.onGround && d && d.right-x<14)press('x');
      } else if(s.phase==='fight') {
        const e=State.entities.filter(e=>e.alive&&e.kind==='inspector')
          .sort((a,b)=>Math.abs(mid(a)-x)-Math.abs(mid(b)-x))[0];
        press('z');
        if(s.signal&&!s.signal.hit && s.signal.t>.92)press('s');
        else if(e) {
          const dx=mid(e)-x;
          if(p.facing!==Math.sign(dx)||Math.abs(dx)>140)press(dx>0?'d':'a');
          if(p.grenadeCd<=0&&Math.abs(dx)<145)press('c');
          if(p.onGround&&e.windup>0&&e.windup<.18)press(e.variant===2?'s':'x');
        }
      }
    }
    if(render && n%36===0)mock.frames();else step();
  }
  keys.forEach(release);
  assert.equal(State.mode,'CLEAR',JSON.stringify(Train.status()));
  assert.equal(State.missionStats.controllers,8);
  assert(State.missionStats.home);
  return n;
};

// Level 2: shop fronts (with the Toi-Toi robot), three tram wagons and Die Kurve.
// Plays with ordinary inputs and reacts to the same cues a player sees.
mock.playLetzi = (render=false, opts={}) => {
  const {press,release,step}=window.RUSTED_CANNON;
  const mid=e=>e.x+e.w/2;
  const keys=['d','a','x','s','c','z','arrowup'];
  const seen={robot:false,ejected:false,arenas:0,wagons:0,formed:false,crash:false,dodges:0,moves:new Set(),hammer:false,sweep:false,pyro:false};
  let n=0, hold=0;
  const ride=opts.robot!==false;
  while(State.mode==='PLAY' && Letzi.active() && ++n<16000) {
    keys.forEach(release);
    const p=State.player, s=Letzi.status();
    if(!p.alive) {step();continue;}
    const x=mid(p);
    const foes=State.entities.filter(e=>e.alive && e.grocer);
    const near=foes.slice().sort((a,b)=>Math.abs(mid(a)-x)-Math.abs(mid(b)-x))[0];
    const face=t=>{const dx=t-x; if(Math.sign(dx)&&p.facing!==Math.sign(dx)) press(dx>0?'d':'a');};
    if(s.toitoi?.riding) seen.robot=true;
    if(s.wrecked) seen.wrecked=true;
    if(s.phase==='street' && !s.locked) {
      const booth=State.level.toitoi?.booths?.[0];
      if(ride && booth && booth.state==='idle' && !p.riding && Math.abs(x-booth.x)<9 && p.onGround) press('arrowup');
      else if(!p.boarding) press('d');
      press('z');
    } else if(s.phase==='street' || s.phase==='tram') {
      if(s.phase==='tram' && (s.wagonsCleared>s.wagon || !foes.length && s.wagonsCleared>=3)) press('d');
      else if(near) {
        for(const e of foes) seen.moves.add(e.move);
        const dx=mid(near)-x, d=Math.abs(dx);
        face(mid(near));
        if(d>150 && !near.toss) press(dx>0?'d':'a');
        press('z');
        if(p.grenadeCd<=0 && d<140 && !p.riding) press('c');
        if(p.riding && d<160 && hold++%40===0) press('c');
        // Answer the tells.
        for(const e of foes) {
          if(e.action==='windup' && e.windup<.16) {
            if(e.move==='throw') press(e.high?'s':'x');
            else if(e.move==='cart' && Math.abs(mid(e)-x)<190) press('x');
          }
          if(e.toss && Math.abs(e.toss.mark-x)<24) {release('a');release('d');press(e.toss.mark>x?'a':'d');}
        }
        for(const b of State.bullets) if(b.from==='enemy') {
          const ahead=(x-b.x)*Math.sign(b.vx);
          if(ahead>0 && ahead<34) press(b.kind==='egg'?'s':'x');
        }
      } else press('z');
    } else if(s.phase==='stadium') {
      const k=s.boss;
      if(k && k.stage==='fight') {
        seen.formed=true;
        const head=k.head;
        if(k.mode==='crash') {
          seen.crash=true;
          const dx=head.x-x;
          if(Math.abs(dx)>70) press(dx>0?'d':'a'); else face(head.x);
          if(p.grenadeCd<=0) press('c');
          press('z');
        } else {
          face(head.x);
          press('z');
          if(k.mode==='hammer') {
            seen.hammer=true;
            if(k.mark!=null && !k.hammerDone && Math.abs(k.mark-x)<34) {release('a');release('d');press(k.mark>x||x>W-40?'a':'d');}
          }
          if(k.mode==='sweep') {seen.sweep=true;press('s');release('x');}
          if(k.mode==='pyro') seen.pyro=true;
          for(const b of State.bullets) {
            if(b.kind==='shock') {const ahead=(x-b.x)*Math.sign(b.vx); if(ahead>-4 && ahead<30 && p.onGround) press('x');}
            if(b.kind==='flare' && Math.abs(b.mark-x)<20) {release('a');release('d');press(b.mark>x||x>W-40?'a':'d');}
          }
          if(k.mode==='hover' && p.onGround && n%50===0) press('x');
        }
      }
    }
    if(render && n%40===0) mock.frames(); else step();
  }
  keys.forEach(release);
  assert(!Letzi.active(),'Level 2 should finish. '+JSON.stringify(Letzi.status()));
  assert(Limmat.active(),'The Limmat after Letzigrund');
  assert(seen.formed && seen.crash && seen.hammer && seen.sweep,'Kurve patterns '+JSON.stringify(seen));
  assert(!ride || seen.robot,'Rode the Toi-Toi');
  assert(seen.wrecked,'The Coop goes up after its fight');
  assert.equal(State.missionStats.wagons,3);
  assert(State.missionStats.staff>=27,'Staff '+State.missionStats.staff);
  assert.equal(State.missionStats.kurve,1);
  mock.letziSeen=seen;
  return n;
};

// Level 3: down the Limmat on a jet-ski. Rösti, three banker ambushes and
// the flying mainframe, played with ordinary inputs against the same cues.
mock.playLimmat = (render=false, opts={}) => {
  const {press,release,step}=window.RUSTED_CANNON;
  const mid=e=>e.x+e.w/2;
  const keys=['d','a','x','s','c','z','arrowup'];
  const seen={robot:false,arenas:new Set(),attacks:new Set(),chairs:false,desk:false,waves:false,swoop:false,reboot:false,angry:false,jumps:0};
  const ride=opts.robot!==false;
  // Step out of a mark, but never into the edge of the screen.
  const away=(mark,x)=>{
    release('a');release('d');
    const left=x-State.camX<40, right=State.camX+W-x<40;
    press(right || (!left && mark>x) ? 'a' : 'd');
  };
  // The safest spot within a short ride of x, given marks about to be hit.
  const safest=(marks,x,reach,avoid)=>{
    let best=x, score=-1;
    for(let c=State.camX+24;c<=State.camX+W-24;c+=6) {
      if(Math.abs(c-x)>reach || (avoid!=null && Math.abs(c-avoid)<38)) continue;
      const d=Math.min(...marks.map(m=>Math.abs(m-c)));
      if(d>score+.5 || (Math.abs(d-score)<.5 && Math.abs(c-x)<Math.abs(best-x))) {score=d;best=c;}
    }
    return best;
  };
  let n=0;
  while(State.mode==='PLAY' && Limmat.active() && ++n<24000) {
    keys.forEach(release);
    const p=State.player, s=Limmat.status();
    if(!p.alive) {step();continue;}
    const x=mid(p);
    const face=t=>{const dx=t-x; if(Math.sign(dx) && p.facing!==Math.sign(dx)) press(dx>0?'d':'a');};
    if(s.toitoi?.riding) seen.robot=true;
    if(s.phase==='river') {
      const foes=State.entities.filter(e=>e.alive && e.banker);
      const booth=State.level.toitoi?.booths?.find(b=>b.state==='idle' && b.x>State.camX+10 && b.x<State.camX+W-10);
      if(s.locked) seen.arenas.add(s.arena);
      if(ride && booth && !p.riding && !p.boarding && !seen.robot) {
        if(Math.abs(x-booth.x)<8 && p.onGround) press('arrowup'); else press(booth.x>x?'d':'a');
      } else if(foes.length) {
        const near=foes.slice().sort((a,b)=>Math.abs(mid(a)-x)-Math.abs(mid(b)-x))[0];
        face(mid(near));
        press('z');
        if(p.grenadeCd<=0 && !p.riding) press('c');
        for(const e of foes) {
          if(e.attack) seen.attacks.add(e.attack);
          if(e.action==='windup' && e.windup<.14) {
            if(e.attack==='gold') {if(e.high) press('s'); else press('x');}
            if(e.attack==='case' && Math.abs(e.mark-x)<30) away(e.mark,x);
          }
          if(e.action==='ram' && (x-mid(e))*e.facing>0 && Math.abs(x-mid(e))<46 && p.onGround) press('x');
          if(e.action==='slap' && Math.abs(mid(e)-x)<30) away(mid(e),x);
        }
        for(const m of s.cases) if(Math.abs(m-x)<28) away(m,x);
        for(const b of State.bullets) if(b.from==='enemy') {
          const ahead=(x-b.x)*Math.sign(b.vx);
          const high=b.y<GROUND_BASE-18;
          if(ahead>-6 && ahead<(high?60:36)) {if(high) {release('x');press('s');} else press('x');}
        }
      } else {
        // Between ambushes: steer for the next rösti, jumping for the high ones.
        const next=Limmat.rosti().filter(r=>!r.taken && r.x>x-6 && r.x<State.camX+W-20).sort((a,b)=>a.x-b.x)[0];
        if(next) {
          if(Math.abs(next.x-x)>4) press(next.x>x?'d':'a');
          if(Math.abs(next.x-x)<26 && next.y<GROUND_BASE-30) {
            if(p.onGround) {press('x');seen.jumps++;}
            else if(next.y<GROUND_BASE-70 && p.vy>-1) press('x');
          }
        } else if(x<State.camX+W*.4) press('d');
      }
    } else if(s.boss) {
      const k=s.boss;
      if(k.stage==='fight') {
        if(k.angry) seen.angry=true;
        const dx=k.x-x, gap=Math.abs(dx);
        face(k.x);
        press('z');
        if(k.mode==='reboot') {
          seen.reboot=true;
          if(gap>60) press(dx>0?'d':'a');
          if(p.grenadeCd<=0) press('c');
        } else if(gap<52) {release('a');release('d');press(dx>0?'a':'d');}
        if(k.mode==='chairs') seen.chairs=true;
        if(k.mode==='desk') seen.desk=true;
        if(k.mode==='swoop') {seen.swoop=true;release('x');press('s');}
        if(k.marks.length) {
          const to=safest(k.marks,x,90,k.x);
          if(Math.abs(to-x)>3) {release('a');release('d');press(to>x?'d':'a');}
        }
        if(k.mark!=null && Math.abs(k.mark-x)<34) away(k.mark,x);
        for(const w of k.waves) {
          seen.waves=true;
          const ahead=(x-w.x)*w.dir;
          if(w.rolling && ahead>0 && ahead<26 && p.onGround) {release('s');press('x');}
        }
      }
    }
    if(s.phase==='boss' && !seen.bossAt) seen.bossAt=n;
    if(render && n%40===0) mock.frames(); else step();
  }
  keys.forEach(release);
  seen.frames=n;
  assert(!Limmat.active(),'Level 3 should finish. '+JSON.stringify(Limmat.status()));
  assert(Train.active(),'The last train after the Limmat');
  assert.equal(seen.arenas.size,3,'Three ambushes');
  for(const a of ['gold','case','ram']) assert(seen.attacks.has(a),'Banker attack '+a+' '+JSON.stringify([...seen.attacks]));
  assert(seen.chairs && seen.desk && seen.waves && seen.swoop && seen.reboot && seen.angry,'Mainframe patterns '+JSON.stringify(seen));
  assert(!ride || seen.robot,'Rode the Toi-Toi on the river');
  assert(State.missionStats.bankers>=14,'Bankers '+State.missionStats.bankers);
  assert(State.missionStats.rosti>=20,'Rösti '+State.missionStats.rosti);
  assert.equal(State.missionStats.mainframe,1);
  mock.limmatSeen=seen;
  return n;
};
