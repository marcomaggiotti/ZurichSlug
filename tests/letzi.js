// Level 2: Badenerstrasse shop fronts and bike gang, the Toi-Toi robot,
// tram 2 and Die Kurve. Also: the robot in levels 1 and 3, and level select.
(() => {
  const {step,press,release}=window.RUSTED_CANNON;
  const tap=k=>{press(k);step();release(k);step();};
  const mid=e=>e.x+e.w/2;
  const fresh=(hero=0,diff=1)=>{
    window.dispatchEvent({type:'blur'});
    State.difficultyIndex=diff;State.heroIndex=hero;
    Letzi.start(true);
    assert(Night.practice());
    assert.equal(Letzi.status().phase,'street');
    assert.equal(Drops.level(),5);
  };
  // Idle breathing: effort builds while running and calms down at rest.
  fresh(0);
  const p=State.player;
  press('d');step(60);release('d');
  assert(p.effort>.3,'Running makes the hero pant');
  const e0=p.effort, b0=p.breath;
  let puffs=0;
  for(let i=0;i<120;i++) {step();if(State.particles.some(pt=>pt.col==='#e8f1ff'))puffs++;}
  assert(p.effort<e0 && p.breath>b0,'Breathing continues and calms down');
  assert(puffs>0,'Cold breath puffs while panting');

  // Toi-Toi: enter, transform, fire, absorb a hit, eject, re-enter, wreck.
  fresh(1);
  const q=State.player;
  q.x=ToiToi.status().booths.length && State.level.toitoi.booths[0].x-q.w/2;
  tap('arrowup');
  assert(q.hidden && q.boarding,'Hero steps into the booth');
  step(110);
  let t=ToiToi.status();
  assert(t.riding && t.robot.alive && t.booths[0]==='gone','Booth unfolds into TOI-BOT');
  assert(q.riding && q.w===30 && q.h===58,'Hitbox follows the robot');
  press('s');step(20);assert(q.h<50,'Squat lowers the robot');release('s');step(20);assert.equal(q.h,58);
  const shots=State.bullets.length;
  press('z');step(10);release('z');
  assert(State.bullets.length>shots,'Vulcan fires');
  // C: a beer can that speeds up and explodes on the first enemy it meets.
  const foe=Letzi.spawn(q.x+110,-1,0);
  foe.action='walk';foe.cool=99;
  tap('c');
  assert(ToiToi.robot().cannonT!=null,'C opens the belly hatch');
  let can=null;
  for(let i=0;i<30 && !can;i++) {step();can=State.bullets.find(b=>b.kind==='beer');}
  assert(can,'Beer can');
  assert(Math.sign(can.vx)===q.facing,'The can flies the way the robot faces');
  const v0=Math.abs(can.vx);
  let boom=false;
  for(let i=0;i<60 && !boom;i++) {step();boom=State.particles.some(pt=>pt.sprite==='beerboom');}
  assert(Math.abs(can.vx)>v0*1.5,'The can picks up speed');
  assert(boom && foe.hp<foe.maxHp,'The can explodes on the enemy');
  State.entities=State.entities.filter(e=>e!==foe);
  const hp=q.hp, rhp=t.robot.hp;
  damagePlayer(1);
  assert.equal(q.hp,hp,'Robot soaks the hit');
  assert.equal(ToiToi.status().robot.hp,rhp-1);
  step(30);
  press('s');press('x');step();release('x');release('s');step();
  assert(!ToiToi.riding() && !q.riding && q.w===16,'↓ + X ejects');
  step(60);
  q.x=ToiToi.status().robot.x+6;
  tap('arrowup');
  assert(ToiToi.riding(),'Climb back in');
  for(let i=0;i<40 && ToiToi.status().robot?.alive;i++) {q.invuln=0;damagePlayer(1);step();}
  t=ToiToi.status();
  assert(!t.riding && q.alive && q.invuln>0 && q.hp===hp,'Wrecked robot ejects the pilot unhurt');
  step(70);
  assert(!ToiToi.status().robot,'Wreck burns out');

  // Staff tells: each move warns before it lands and can be dodged.
  fresh(2);
  const r=State.player;
  for(const [variant,dodge] of [[0,null],[1,'x'],[2,'move']]) {
    State.entities=[];State.bullets=[];r.invuln=0;r.hp=r.maxHp;
    const e=Letzi.spawn(r.x+120,-1,variant);
    let warned=false, hit=false;
    const start=r.hp;
    for(let i=0;i<400 && !hit;i++) {
      if(e.action==='windup') {
        warned=true;
        if(e.windup<.15) {
          if(e.move==='throw') press(e.high?'s':'x');
          if(e.move==='cart') press('x');
        }
        if(e.move==='crate') press(e.mark>mid(r)?'a':'d');
      }
      if(e.toss && Math.abs(e.toss.mark-mid(r))<30) press(e.toss.mark>mid(r)?'a':'d');
      for(const b of State.bullets) if(b.from==='enemy' && Math.abs(b.x-mid(r))<30) press(b.kind==='egg'?'s':'x');
      step();
      ['a','d','s','x'].forEach(release);
      if(e.cool>0 && e.action==='walk' && warned && i>40) hit=true;
    }
    assert(warned,'Variant '+variant+' telegraphs');
    assert.equal(r.hp,start,'Variant '+variant+' can be dodged');
  }
  // Bikers: the headlight warns, jump the bike, then duck the pipe.
  {
    State.entities=[];State.bullets=[];r.invuln=0;r.hp=r.maxHp;
    r.x=State.camX+W/2;
    const e=Letzi.spawn(0,1,3,true);
    assert.equal(e.action,'rev','Biker revs off screen first');
    let rode=false, swung=false;
    const start=r.hp;
    for(let i=0;i<600 && !swung;i++) {
      if(e.action==='ride') {rode=true;if(Math.abs(mid(e)-mid(r))<58 && r.onGround) press('x');}
      if(e.action==='windup' && e.move==='pipe' && e.windup<.2) press('s');
      if(e.action==='recover' && rode && !e.bike && e.elapsed>0 && i>0 && State.entities.includes(e) && e.cool>0) swung=true;
      step();
      ['s','x'].forEach(release);
    }
    assert(rode && swung,'Biker rides across, parks and swings');
    assert.equal(State.level.letzi.bikes.length,1,'The bike stays parked');
    assert.equal(r.hp,start,'Bike charge and pipe swing can be dodged');
  }

  // The robot waits in level 1 and on the train platform too.
  {
    hardResetCampaign();startMission(0);Bus.skip();step(2);
    const h=State.player;
    assert.equal(ToiToi.status().booths.length,2,'Two booths on the Langstrasse');
    h.x=State.level.toitoi.booths[0].x-h.w/2;State.camX=h.x-100;
    tap('arrowup');step(110);
    assert(ToiToi.riding(),'TOI-BOT in level 1');
    press('d');step(60);release('d');
    assert(h.x>State.level.toitoi.booths[0].x+20,'Walks the Langstrasse');
    Train.start(true);step(2);
    const t=State.player;
    assert(!ToiToi.riding() && !t.riding && t.w===16,'Robot stays behind between levels');
    t.x=State.level.toitoi.booths[0].x-t.w/2;
    tap('arrowup');step(110);
    assert(ToiToi.riding(),'TOI-BOT on the HB platform');
    press('d');
    for(let i=0;i<240;i++) {step();if(Train.status().coach>=1)break;if(t.onGround && mid(t)>110) {press('x');step();release('x');}}
    release('d');
    assert(Train.status().coach>=1,'The robot jumps onto the train');
    // Its vulcan fires on the train too: shots fly off and expire.
    State.bullets=[];
    press('z');step(3);release('z');
    assert(State.bullets.length>0,'The robot fires on the train');
    const shot=State.bullets[0], x0=shot.x;
    step(4);
    assert(Math.abs(shot.x-x0)>15,'Robot shots fly on the train');
    step(70);
    assert.equal(State.bullets.length,0,'Robot shots expire on the train');
  }
  // Level select: the title menu can start the night at level 2 or 3.
  {
    hardResetCampaign();
    Object.assign(State,{startLevel:1,levelArmed:true});
    startMission(0);
    assert(Letzi.active() && Night.practice(),'Start at level 2 (practice)');
    hardResetCampaign();
    State.startLevel=2;
    startMission(0);
    assert(Limmat.active(),'Start at level 3');
    hardResetCampaign();
    State.startLevel=3;
    startMission(0);
    assert(Train.active(),'Start at level 4');
    Object.assign(State,{startLevel:0,levelArmed:false});
    hardResetCampaign();startMission(0);
    assert(!Letzi.active() && !Limmat.active() && !Train.active(),'Level 1 by default');
  }

  // Full run without the robot, then the formation and every boss pattern.
  fresh(3,1);
  const n=mock.playLetzi(false,{robot:false});
  assert(Limmat.active() && Limmat.status().phase==='river','The Limmat after Letzigrund');
  console.log('PASS Breathing, TOI-BOT ride/eject/wreck in all levels, level select, staff and biker tells, three street fights, three wagons and Die Kurve in',n,'frames');
})();
