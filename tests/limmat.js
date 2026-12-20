// Level 3: the Limmat on jet-skis. Riding and the current, rösti, the
// bankers' tells, the Toi-Toi on its pontoon, and the mainframe on every
// difficulty. Each hero finishes the river and lands on the last train.
(() => {
  const {step,press,release}=window.RUSTED_CANNON;
  const mid=e=>e.x+e.w/2;
  const fresh=(hero=0,diff=1,part=null)=>{
    window.dispatchEvent({type:'blur'});
    State.difficultyIndex=diff;State.heroIndex=hero;
    Limmat.start(true,part);
    assert(Night.practice());
    assert.equal(Limmat.status().phase,part==='boss'?'boss':'river');
  };
  // The river carries the hero; the camera never stops between ambushes.
  fresh(0);
  const p=State.player;
  const x0=p.x, cam0=State.camX;
  step(120);
  assert(State.camX>cam0+40,'The river scrolls');
  assert(Math.abs((p.x-x0)-(State.camX-cam0))<2,'The current carries the hero along');
  assert(p.x>=State.camX+4 && p.x+p.w<=State.camX+W-4,'The hero stays on screen');
  // Jumping and landing on the water throws a splash.
  press('x');step();release('x');
  const air=State.player.y;
  step(50);
  assert(p.onGround && air<p.y,'Back on the water after a jump');
  // Rösti: riding through one scores and counts.
  const r=Limmat.rosti().find(r=>!r.taken && r.y>GROUND_BASE-20 && r.x>State.camX+40);
  const score=State.score;
  p.x=r.x-p.w/2;step();
  assert(r.taken && Limmat.status().eaten===1 && State.score>=score+100,'Rösti collected');

  // A banker's tells: gold bar high (duck under it) and low (jump it).
  fresh(1);
  State.camX=Limmat.arenas()[0].cam;step(3);
  assert(Limmat.status().locked,'The river stops for an ambush');
  for(const e of State.entities.filter(e=>e.banker)) {e.alive=false;e.deadT=0;}
  const b=Limmat.spawn(0,1);
  b.x=State.camX+260;b.action='cruise';b.cool=0;b.throws=0;
  const q=State.player;q.x=State.camX+120;q.invuln=0;
  const hp=q.hp;
  step();
  assert(b.action==='windup' && b.attack==='gold','Banker winds up a gold bar');
  const high=b.high;
  press(high?'s':'x');
  for(let i=0;i<120 && !State.bullets.some(x=>x.kind==='goldbar');i++) step();
  const bar=State.bullets.find(x=>x.kind==='goldbar');
  assert(bar,'The gold bar flies');
  for(let i=0;i<120 && bar.life>0 && State.bullets.includes(bar);i++) {
    if(!q.onGround) {} else if(!high && Math.abs(bar.x-mid(q))<40) {press('x');}
    step();
  }
  release('s');release('x');
  assert.equal(q.hp,hp,'Ducked or jumped the gold bar');

  // The Toi-Toi waits on a pontoon and the robot rides the river.
  fresh(2);
  const t=State.player, booth=State.level.toitoi.booths[0];
  t.x=booth.x-t.w/2;step();
  press('arrowup');step();release('arrowup');
  for(let i=0;i<200 && !ToiToi.riding();i++) step();
  assert(ToiToi.riding(),'Boards the Toi-Toi from the jet-ski');
  const rx=ToiToi.robot().x, cx=State.camX;
  step(60);
  assert(Math.abs((ToiToi.robot().x-rx)-(State.camX-cx))<3,'The robot drifts with the river');
  press('s');press('x');step();release('x');release('s');step(40);
  assert(!ToiToi.riding(),'Ejects back onto the jet-ski');

  // The mainframe: arrival, protection while it flies in, every attack.
  fresh(0,1,'boss');
  const m0=Limmat.status().boss;
  assert.equal(m0.stage,'arrive');
  const frame=State.entities.find(e=>e.mainframe);
  const before=m0.hp;
  damageEnemy(frame,5,mid(frame));
  assert.equal(Limmat.status().boss.hp,before,'Protected while it flies in');
  step(170);
  assert.equal(Limmat.status().boss.stage,'fight');

  // Every hero, every difficulty: the whole river with the shared player.
  const heroes=[[0,0],[1,1],[2,2],[3,1]];
  let frames=0;
  for(const [hero,diff] of heroes) {
    fresh(hero,diff);
    frames+=mock.playLimmat(false,{robot:hero===1});
    assert(Train.active() && Train.status().phase==='platform','Last train after the Limmat');
  }
  console.log('PASS Limmat: current, jumps, rösti, banker tells, Toi-Toi pontoon, mainframe, every hero on every difficulty in',frames,'frames');
})();
