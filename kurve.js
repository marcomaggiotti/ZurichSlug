// DIE KURVE. In front of the Südkurve a capo stands before his fans. He
// gives the signal and leaps. The fans jump after him one by one, each one
// curling into a blue and white body segment, until a giant centipede hangs
// over the running track with a hammer arm and a sickle arm.
// Shoot the head (full damage) or the body (40%). When the head crashes onto
// the track after a sickle sweep it is dazed and takes 60% extra damage.
const Kurve=(()=>{
  const FANS=9, SPACING=21, HEAD=15, SEG=10, LEN=13.5, THICK=10.5;
  const blue='#1d4fb8', sky='#5d8ff0', white='#eef2fb', ink='#0b0d1c', steel='#9aa6bb', dark='#2c3346';
  const fanLook={key:'fan',accent:'#9fd0ff',blue:'#1d4fb8',navy:'#16326e',red:'#f4f6ff',badge:'Z',badgeColor:'#1d4fb8'};
  const capoLook={key:'capo',accent:'#ffd24a',blue:'#262a36',navy:'#14161e',red:'#1d4fb8',badge:'Z',badgeColor:'#1d4fb8'};
  let b=null;
  const mid=e=>e.x+e.w/2;
  const lerp=(a,c,t)=>a+(c-a)*t;
  const ease=t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;

  function begin() {
    const cfg=difficultyConfig();
    const hp=Math.round(170*cfg.bossHp);
    b={stage:'gather',t:0,st:0,hp,maxHp:hp,mode:null,modeT:0,queue:[],round:0,
      H:{x:212,y:-60},T:{x:330,y:-60},C1:{x:250,y:-60},C2:{x:300,y:-60},
      count:FANS,fans:[],capo:null,segs:[],points:[],dropouts:[],flares:[],
      hammer:{raise:0,slam:0,mark:null,hit:false},sickle:{out:0,dir:-1},
      dazed:0,cue:null,cueT:0,hurt:0,deathT:0,dead:false,done:false,score:0,crowd:1,
      arms:0,glow:new Array(FANS+1).fill(0),headIn:null,slots:null};
    // The capo and his fans wait on the track in front of the curve.
    b.capo={x:206,y:GROUND_BASE-36,w:18,h:36,facing:-1,alive:true,vx:0,walkPhase:0,hurtT:0,state:'stand',t:0};
    for(let i=0;i<FANS;i++) b.fans.push({x:232+i*15.5,y:GROUND_BASE-34,w:18,h:34,facing:-1,alive:true,
      vx:0,walkPhase:0,hurtT:0,state:'stand',t:0,i,hop:(i*.37)%1});
    // One hittable entity per segment. They stay protected until the
    // centipede has formed.
    for(let i=0;i<=FANS;i++) {
      const r=i?SEG:HEAD;
      const e={type:'enemy',kind:'kurve',kurve:true,letzi:true,boss:true,idx:i,x:-99,y:-99,w:i?26:r*2,h:r*2,
        alive:true,hp:9999,maxHp:9999,protected:true,action:'boss',onGround:false,facing:-1,score:0,hurtT:0};
      b.segs.push(e);
      State.entities.push(e);
    }
    caption('Südkurve! Formation!', 'CAPO', 2.2);
    State.hudBanner='LETZIGRUND';State.bannerTimer=2;
    return b;
  }
  const fighting=()=>!!b && b.stage==='fight';
  const defeated=()=>!!b && b.done;

  // -- Spine --------------------------------------------------------------
  function bez(t) {
    const u=1-t,{H,C1,C2,T}=b;
    return {x:u*u*u*H.x+3*u*u*t*C1.x+3*u*t*t*C2.x+t*t*t*T.x,
            y:u*u*u*H.y+3*u*u*t*C1.y+3*u*t*t*C2.y+t*t*t*T.y};
  }
  function spine() {
    const samples=[bez(0)], lengths=[0];
    for(let i=1;i<=48;i++) {
      const pt=bez(i/48), prev=samples[i-1];
      samples.push(pt);lengths.push(lengths[i-1]+Math.hypot(pt.x-prev.x,pt.y-prev.y));
    }
    const total=lengths[48];
    const gap=Math.min(SPACING,total/Math.max(1,b.count)), pts=[];
    for(let n=0;n<=b.count;n++) {
      const d=n===0?0:HEAD*.55+n*gap;
      let k=1;while(k<48 && lengths[k]<d)k++;
      const a=lengths[k-1], c=lengths[k], t=c>a?(d-a)/(c-a):0;
      const x=lerp(samples[k-1].x,samples[k].x,clamp(t,0,1)), y=lerp(samples[k-1].y,samples[k].y,clamp(t,0,1));
      const nx=-(samples[k].y-samples[k-1].y), ny=samples[k].x-samples[k-1].x, nl=Math.hypot(nx,ny)||1;
      const wig=n?Math.sin(b.t*6-n*.85)*2.2:0;
      pts.push({x:x+nx/nl*wig,y:y+ny/nl*wig,ang:Math.atan2(ny,nx)-Math.PI/2});
    }
    return pts;
  }
  function approach(pt,tx,ty,k,dt) {
    pt.x+=(tx-pt.x)*Math.min(1,k*dt);
    pt.y+=(ty-pt.y)*Math.min(1,k*dt);
  }
  // Target pose for the current mode. Positions are in arena coordinates.
  function pose(dt) {
    const p=State.player, px=p?mid(p):192, m=b.mode, t=b.modeT, k=m==='sweep'?14:4.2;
    const side=px>192?-1:1;
    let H, T, c1, c2;
    if(m==='hammer') {
      const track=t<.75?px:b.hammer.mark??px;
      H={x:clamp(track-side*4,40,W-40),y:76+Math.sin(b.t*3)*3};
      T={x:side>0?W-30:30,y:58};
    } else if(m==='sweep') {
      const s=b.sickle, run=clamp((t-.72)/s.time,0,1);
      const x=t<.72?s.from:lerp(s.from,s.to,run);
      H={x,y:t<.72?lerp(90,GROUND_BASE-37,ease(t/.72)):GROUND_BASE-37};
      T={x:x-s.dir*120,y:28};
      c1={x:x-s.dir*26,y:H.y-46};c2={x:T.x+s.dir*10,y:T.y+30};
    } else if(m==='crash') {
      const hx=clamp(b.sickle.to,46,W-46);
      H={x:hx,y:GROUND_BASE-HEAD-1};
      T={x:hx-b.sickle.dir*110,y:36};
      c1={x:hx-b.sickle.dir*10,y:H.y-60};c2={x:T.x,y:T.y+22};
    } else if(m==='enter') {
      H={x:192,y:lerp(-60,88,ease(clamp(t/1.3,0,1)))};
      T={x:300,y:lerp(-80,62,ease(clamp(t/1.3,0,1)))};
    } else {
      // Hover or pyro: rear up away from the player, belly sagging.
      const hx=side>0?280:104;
      H={x:hx+Math.sin(b.t*1.3)*26,y:90+Math.sin(b.t*2.1)*9};
      T={x:side>0?W-26:26,y:70+Math.sin(b.t*1.7)*6};
    }
    if(!c1) c1={x:lerp(H.x,T.x,.38),y:GROUND_BASE-26};
    if(!c2) c2={x:lerp(H.x,T.x,.7),y:GROUND_BASE-30};
    approach(b.H,H.x,H.y,m==='sweep'&&t>.72?30:k,dt);
    approach(b.T,T.x,T.y,3,dt);
    approach(b.C1,c1.x,c1.y,4,dt);
    approach(b.C2,c2.x,c2.y,4,dt);
  }

  // -- Fight script ---------------------------------------------------------
  function hard() {return b.hp<=b.maxHp*.55;}
  function plan() {
    b.round++;
    return hard()
      ? ['hover','hammer','hammer','pyro','sweep','sweep','crash']
      : ['hover','hammer','hover','pyro','sweep','crash'];
  }
  function next() {
    if(!b.queue.length) b.queue=plan();
    setMode(b.queue.shift());
  }
  function setMode(m) {
    const p=State.player, cfg=difficultyConfig();
    b.mode=m;b.modeT=0;
    b.cue=null;
    if(m==='hammer') {
      Object.assign(b.hammer,{raise:0,slam:0,mark:null,hit:false,done:false});
      b.len=(hard()?1.35:1.6)*cfg.fireDelay;
    } else if(m==='sweep') {
      const px=p?mid(p):192;
      const dir=b.sickle.dir=b.sickle.next??(px>192?-1:1);
      const from=dir>0?28:W-28, to=dir>0?W-28:28;
      Object.assign(b.sickle,{from,to,out:0,time:(hard()?1.25:1.5)/cfg.enemySpeed,hit:false,dodged:false});
      b.sickle.next=-dir;
      b.len=.72+b.sickle.time+.15;
      b.cue={text:'DUCK!',color:'#ff6a6a'};b.cueT=b.len;
      AudioFX.alarm();
    } else if(m==='crash') {
      b.sickle.next=null;
      b.len=hard()?2.1:2.6;
      b.dazed=b.len;
      State.shake=6;AudioFX.explode(1.1);
      burst(clamp(b.sickle.to,46,W-46),GROUND_BASE-4,16,'#ffd27a');
      b.cue={text:'ATTACK!',color:'#ffd24a'};b.cueT=b.len;
      caption('De Capo isch am Bode! Druff!', Crew.current().name, 1.5);
    } else if(m==='pyro') {
      b.len=1.9;b.thrown=0;
      b.cue={text:'PYRO!',color:'#ff8a3a'};b.cueT=.9;
    } else {
      b.len=(hard()?.9:1.4);
    }
  }
  function lockHammer(p) {
    b.hammer.mark=clamp(mid(p),24,W-24);
    b.cue={text:'MOVE!',color:'#ff6ad5'};b.cueT=.55;
    AudioFX.ui();
  }
  function slam(p) {
    const hm=b.hammer;
    hm.slam=.3;hm.done=true;
    State.shake=7;AudioFX.heavy();AudioFX.explode(.9);
    burst(hm.mark,GROUND_BASE-2,14,'#ffd8a0');
    const close=Math.abs(mid(p)-hm.mark);
    if(close<22 && p.y+p.h>GROUND_BASE-16) damagePlayer(1);
    else if(close<46) Night.dodge(b.segs[0],p);
    if(hard()) {
      for(const dir of [-1,1]) State.bullets.push({x:hm.mark+dir*16,y:GROUND_BASE-9,w:10,h:9,vx:1.7*dir,vy:0,
        dmg:1,from:'enemy',life:2.2,kind:'shock',gravity:false,radius:0});
      b.cue={text:'JUMP!',color:'#7cf0ff'};b.cueT=.8;
    }
  }
  function flare(p) {
    const pool=b.segs.filter(s=>s.idx>0 && s.alive);
    if(!pool.length) return;
    const s=pool[(b.thrown*5+b.round*3)%pool.length];
    b.glow[s.idx]=.45;
    const x=mid(s), y=s.y+SEG;
    const tx=clamp(mid(p)+[-26,0,26][b.thrown%3]*(b.thrown%2?1:-1),16,W-16), ty=GROUND_BASE-6;
    const F=50, grav=.12;
    State.bullets.push({x,y,w:6,h:6,vx:(tx-x)/F,vy:(ty-y-.5*grav*F*F)/F,dmg:1,from:'enemy',life:F/60+.05,
      kind:'flare',gravity:true,gravityAmount:grav,radius:0,mark:tx});
    b.thrown++;
    AudioFX.grenade();
  }
  function fight(dt) {
    const p=State.player, m=b.mode;
    b.modeT+=dt;
    if(!p?.alive) return;
    if(m==='hammer') {
      const hm=b.hammer;
      hm.raise=clamp(b.modeT/(b.len*.55),0,1);
      if(hm.mark==null && b.modeT>b.len*.38) lockHammer(p);
      if(!hm.done && b.modeT>b.len*.62) slam(p);
      hm.slam=Math.max(0,hm.slam-dt);
    } else if(m==='sweep') {
      const s=b.sickle;
      s.out=clamp(b.modeT/.6,0,1);
      if(b.modeT>.72) {
        // Sickle blade sweeps at shoulder height ahead of the head.
        const h=b.segs[0], blade={x:s.dir>0?b.H.x+6:b.H.x-34,y:GROUND_BASE-35,w:28,h:11};
        const box={x:p.x+2,y:p.y,w:p.w-4,h:p.h};
        if(!s.hit && (aabb(blade,box) || aabb({x:h.x+3,y:h.y+3,w:h.w-6,h:h.h-6},box))) {s.hit=true;damagePlayer(1);}
        else if(!s.dodged && !s.hit && p.crouch && Math.abs(mid(p)-b.H.x)<10) {s.dodged=true;Night.dodge(h,p);}
      }
    } else if(m==='pyro') {
      if(b.thrown<3 && b.modeT>.35+b.thrown*.45) flare(p);
    } else if(m==='crash') {
      b.dazed=Math.max(0,b.dazed-dt);
    }
    if(b.modeT>=b.len) next();
  }
  // Fan positions during the intro, then the formation.
  function intro(dt) {
    const c=b.capo;
    b.st+=dt;
    for(const f of b.fans) {
      f.t+=dt;
      if(f.state==='stand') {
        // Bouncing and chanting, scarves up on the beat.
        const hop=Math.max(0,Math.sin((b.t*5.6+f.hop*6.28)));
        f.y=GROUND_BASE-f.h-hop*4;
      }
    }
    if(b.stage==='gather' && b.st>2.3) {b.stage='signal';b.st=0;caption('Allez! Jetzt!', 'CAPO', 1.2);AudioFX.alarm();}
    if(b.stage==='signal') {
      if(b.st>.45 && c.state==='stand') {
        // Fix the slots the fans will fill: the creature's opening pose.
        const side=State.player && mid(State.player)>192?-1:1, hx=side>0?280:104, tx=side>0?W-26:26;
        b.H={x:hx,y:92};b.T={x:tx,y:70};
        b.C1={x:lerp(hx,tx,.38),y:GROUND_BASE-26};b.C2={x:lerp(hx,tx,.7),y:GROUND_BASE-30};
        b.count=FANS;b.slots=spine();
        c.state='leap';c.t=0;c.from={x:c.x,y:c.y};AudioFX.jump();
      }
      if(c.state==='leap') {
        // The capo flips up and lands where the head will be.
        c.t+=dt;const t=clamp(c.t/.8,0,1), to=b.slots[0];
        c.x=lerp(c.from.x,to.x-9,t);c.y=lerp(c.from.y,to.y-18,t)-70*Math.sin(t*Math.PI);
        if(t>=1) {
          c.state='gone';b.stage='leap';b.st=0;b.count=0;b.headIn=.001;b.points=b.slots;
          burst(to.x,to.y,14,'#9fd0ff');explosionBurst(to.x,to.y,.6,'#e9eefc');
          State.shake=4;AudioFX.heavy();
        }
      }
    }
    if(b.stage==='leap') {
      b.headIn=Math.min(1,b.headIn+dt/.35);
      for(const f of b.fans) {
        const at=.35+f.i*.2, to=b.slots[f.i+1];
        if(f.state==='stand' && b.st>at) {f.state='leap';f.t=0;f.from={x:f.x,y:f.y};AudioFX.jump();}
        if(f.state==='leap') {
          // Jump, curl into a shell mid-air and lock on behind the last one.
          const t=clamp(f.t/.62,0,1);
          f.x=lerp(f.from.x,to.x-f.w/2,t);f.y=lerp(f.from.y,to.y-f.h/2,t)-46*Math.sin(t*Math.PI);
          f.curl=clamp((t-.25)/.45,0,1);
          if(t>=1) {
            f.state='gone';b.count=f.i+1;b.glow[f.i+1]=.12;
            burst(to.x,to.y,6,'#e9eefc');AudioFX.dent();State.shake=Math.max(State.shake||0,2);
          }
        }
      }
      if(b.fans.every(f=>f.state==='gone') && b.st>.35+FANS*.2+.9) {
        b.stage='form';b.st=0;b.mode='hover';b.modeT=0;b.count=FANS;
        caption('Allez Züri! Nie usenand!', 'CAPO', 1.4);AudioFX.alarm();
      }
    }
    if(b.stage==='form') {
      b.modeT+=dt;
      b.arms=clamp((b.st-.9)/.6,0,1);
      if(b.st>2) {
        b.stage='fight';b.st=0;
        for(const s of b.segs) s.protected=false;
        State.hudBanner='DIE KURVE';State.bannerTimer=2;
        caption('Nie usenand gah!', 'DIE KURVE', 2);
        AudioFX.alarm();State.shake=5;
        b.queue=[];next();
      }
    }
  }
  function shed() {
    // Lose a fan from the tail every 1/7 of health.
    const want=Math.max(3,Math.min(FANS,3+Math.ceil(6*b.hp/b.maxHp)));
    while(b.count>want) {
      const s=b.segs[b.count];
      b.count--;
      s.alive=false;s.deadT=0;
      b.dropouts.push({x:mid(s),y:s.y+SEG,vx:(mid(s)>192?1:-1)*rand(40,70),vy:-120,t:0,i:s.idx,run:false});
      burst(mid(s),s.y+SEG,8,white);
      AudioFX.dent();
      floatText(mid(s)-12,s.y-6,'FAN DOWN!','#9fd0ff');
    }
  }
  function die() {
    b.stage='dying';b.st=0;b.cue=null;
    for(const s of b.segs) s.protected=true;
    State.kills++;
    caption('Nei! D Kurve... isch... gfalle!', 'CAPO', 2);
    Night.finisher(b.segs[0]);
  }
  function dying(dt) {
    b.st+=dt;
    // Explode from the tail towards the capo, one fan at a time.
    const n=Math.floor(b.st/.22);
    while(b.count>0 && FANS-b.count<n-0 && b.count>=1 && b.st<2.4) {
      const s=b.segs[b.count];
      if(!s) break;
      b.count--;
      s.alive=false;s.deadT=0;
      explosionBurst(mid(s),s.y+SEG,.8,'#9fd0ff');
      b.dropouts.push({x:mid(s),y:s.y+SEG,vx:(mid(s)>192?1:-1)*rand(40,90),vy:-140,t:0,i:s.idx,run:false});
      AudioFX.explode(.7);
    }
    if(b.count===0 && !b.dead && b.st>.4) {
      b.dead=true;
      const h=b.segs[0];
      // Stay in the entity list (not hittable) so the fall keeps drawing.
      h.alive=false;h.deadT=5;
      for(const [dx,dy] of [[0,0],[-10,6],[9,-5]]) explosionBurst(mid(h)+dx,h.y+HEAD+dy,1.3,'#ffd24a');
      AudioFX.explode(1.4);State.shake=9;
      b.capo={x:mid(h)-9,y:h.y,w:18,h:36,facing:-1,alive:false,deadT:.65,vx:0,walkPhase:0,hurtT:0,state:'fall',t:0,vy:-2};
      addScore(5000);
      floatText(mid(h)-30,h.y-10,'DIE KURVE  +5000','#ffd24a');
    }
    if(b.dead) {
      const c=b.capo;
      c.t+=dt;c.vy=Math.min(6,c.vy+.25);c.y=Math.min(GROUND_BASE-c.h,c.y+c.vy);
      c.deadT=Math.max(.3,.65-c.t*.4);
      if(b.st>2.6) b.done=true;
    }
  }
  function tick(dt) {
    if(!b) return;
    b.t+=dt;
    b.hurt=Math.max(0,b.hurt-dt);
    b.cueT=Math.max(0,b.cueT-dt);
    for(let i=0;i<b.glow.length;i++) b.glow[i]=Math.max(0,b.glow[i]-dt);
    b.crowd=b.stage==='fight'?1.4:b.stage==='dying'||b.dead?2:1;
    if(b.stage==='gather'||b.stage==='signal'||b.stage==='leap'||b.stage==='form') intro(dt);
    else if(b.stage==='fight') fight(dt);
    else if(b.stage==='dying') dying(dt);
    if(b.stage==='leap' && b.slots) place();
    if(b.stage==='form'||b.stage==='fight'||b.stage==='dying') {
      if(b.stage!=='dying' || b.count>0) pose(dt);
      b.points=spine();
      place();
      if(b.stage==='fight') contact();
    }
    for(const d of b.dropouts) {
      d.t+=dt;
      if(!d.run) {
        d.vy+=420*dt;d.x+=d.vx*dt;d.y+=d.vy*dt;
        if(d.y>=GROUND_BASE) {d.y=GROUND_BASE;d.run=true;d.vx=Math.sign(d.vx)*110;}
      } else d.x+=d.vx*dt;
    }
    b.dropouts=b.dropouts.filter(d=>d.x>-30 && d.x<W+30);
    // Flares land and burn out on the track.
    for(const f of State.bullets) if(f.kind==='flare' && f.life<=dt*1.2 && !f.landed) {
      f.landed=true;
      b.flares.push({x:f.mark,t:.9});
    }
    for(const f of b.flares) f.t-=dt;
    b.flares=b.flares.filter(f=>f.t>0);
  }
  function place() {
    for(let i=0;i<b.segs.length;i++) {
      const s=b.segs[i], pt=b.points[i];
      if(!pt || !s.alive) continue;
      s.x=pt.x-s.w/2;s.y=pt.y-s.h/2;s.facing=b.H.x>b.points[Math.min(1,b.points.length-1)].x?1:-1;
    }
  }
  function contact() {
    const p=State.player;
    if(!p?.alive || p.invuln>0) return;
    const box={x:p.x+3,y:p.y+2,w:p.w-6,h:p.h-2};
    const h=b.segs[0];
    if(b.mode!=='crash' && aabb({x:h.x+3,y:h.y+3,w:h.w-6,h:h.h-6},box)) {damagePlayer(1);return;}
    if(b.mode==='sweep') {
      for(const s of b.segs) if(s.idx && s.alive && aabb({x:s.x+2,y:s.y+2,w:s.w-4,h:s.h-4},box)) {damagePlayer(1);return;}
    }
  }
  function update(e) {
    // The creature moves as one in tick(). Ignore knockback.
    e.shove=null;
    e.hurtT=Math.max(0,(e.hurtT||0));
  }
  function hit(en,dmg,srcX) {
    if(!b || en.protected || b.stage!=='fight') {
      burst(mid(en),en.y+en.h/2,3,'#cfd8ec');
      return;
    }
    const head=en.idx===0, crit=head && b.mode==='crash';
    const amount=dmg*(head?(crit?1.6:1):.4);
    b.hp=Math.max(0,b.hp-amount);
    en.hp-=.001;en.hurtT=.12;b.hurt=.1;
    impactBurst(mid(en),en.y+en.h/2,Math.min(1.3,.6+amount*.2),head?'#ffd24a':'#9fd0ff');
    if(crit && Math.random()<.25) floatText(mid(en)-12,en.y-6,'CRIT!','#ffd24a');
    State.score+=Math.round(amount*12);
    if(b.hp<=0) die();
    else shed();
  }

  // -- Art ---------------------------------------------------------------------
  // Drawn as vectors on the high resolution canvas, Ouroboros style: a chain
  // of glossy white capsules banded in club blue, each on a pair of gold
  // jointed legs with red claws, a steel lion head with the capo riding it,
  // and two gold arms swinging a sledgehammer and a sickle. Shading is laid in
  // screen space so the light always falls from the floodlights above.
  const gold='#d7a23c', goldLite='#ffe08a', goldDark='#8a5a1c', claw='#d8262f';
  const disc=(x,y,r,c)=>{ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();};
  function topLit(y,r,stops) {
    const f=ctx.createLinearGradient(0,y-r,0,y+r);
    stops.forEach((c,i)=>f.addColorStop(i/(stops.length-1),c));
    return f;
  }
  // The fans are ZFC ultras from the character sheet (beanie and hoodie,
  // pink mohawk and striped top), the capo is the bald bouncer with a
  // megaphone. Fans who rush in use their running frame.
  function drawFan(f,look,raised) {
    const capo=look===capoLook;
    const actor={kind:capo?'bouncer':'shopper',variant:capo?0:8+f.i%4,x:f.x,y:f.y,w:f.w,h:f.h,
      facing:f.facing||-1,alive:f.alive!==false,deadT:f.deadT??.65,vx:f.vx||0,walkPhase:f.walkPhase||0,
      hurtT:0,run:!capo&&(!!f.vx||(raised&&f.i%2===1))};
    if(!Cast.draw(actor)) {disc(mid(f),f.y+f.h/2,8,look.blue);return;}
    if(!actor.alive) return;
    const x=Math.round(mid(f)), top=Math.round(f.y+f.h), dir=actor.facing;
    if(capo) scarf(x,top-30,dir);
    if(raised && !capo && !(f.i%2)) {
      // Scarf held high over the head.
      const y=top-42-Math.sin(b.t*11+f.i)*1.2;
      ctx.fillStyle=ink;ctx.fillRect(x-9,y-1,18,4.4);
      for(let k=0;k<6;k++){ctx.fillStyle=k%2?white:blue;ctx.fillRect(x-8.5+k*2.85,y,2.85,2.6);}
      ctx.fillStyle='#e8b48a';ctx.fillRect(x-10,y,2,3);ctx.fillRect(x+8,y,2,3);
    }
  }
  function scarf(x,neck,dir) {
    ctx.fillStyle=ink;ctx.fillRect(x-5,neck-1,10,4);
    for(let k=0;k<4;k++){ctx.fillStyle=k%2?white:blue;ctx.fillRect(x-4.5+k*2.3,neck,2.3,2.4);}
    ctx.fillStyle=blue;ctx.fillRect(x-dir*3,neck+2,2,6);ctx.fillStyle=white;ctx.fillRect(x-dir*3,neck+4,2,1.4);
  }

  // One body segment. a is the spine angle, belly the side the legs hang on.
  function leg(hx,hy,tx,ty,nx,ny,swing,far) {
    // Hip → knee pushes out from the belly and forward, knee → claw drops.
    const kx=hx+nx*8-tx*(3+swing), ky=hy+ny*8-ty*(3+swing);
    const fx=kx+nx*7+tx*(5-swing*.6)+ (far?0:0), fy=ky+ny*7+ty*(5-swing*.6)+Math.max(0,ny)*2;
    if(Mecha.ready()) {
      const f=far?'_far':'';
      Mecha.limb('kthigh'+f,hx,hy,kx,ky,8.6,'x');
      Mecha.limb('kshin'+f,kx,ky,fx,fy,8.6,'x');
      Mecha.part('kball'+f,kx,ky);Mecha.part('kball'+f,hx,hy);
      return;
    }
    const c=far?['#6e4a1c','#9c6f2a','#c99a4a']:[goldDark,gold,goldLite];
    ctx.lineCap='round';ctx.lineJoin='round';
    ctx.strokeStyle=ink;ctx.lineWidth=5.2;
    ctx.beginPath();ctx.moveTo(hx,hy);ctx.lineTo(kx,ky);ctx.lineTo(fx,fy);ctx.stroke();
    ctx.strokeStyle=c[1];ctx.lineWidth=3.4;
    ctx.beginPath();ctx.moveTo(hx,hy);ctx.lineTo(kx,ky);ctx.stroke();
    ctx.strokeStyle=c[0];ctx.lineWidth=3;
    ctx.beginPath();ctx.moveTo(kx,ky);ctx.lineTo(fx,fy);ctx.stroke();
    ctx.strokeStyle=c[2];ctx.lineWidth=1;
    ctx.beginPath();ctx.moveTo(hx,hy-.8);ctx.lineTo(kx,ky-.8);ctx.stroke();
    // Red claw at the end of the shin, pointing on along it.
    const dx=fx-kx, dy=fy-ky, l=Math.hypot(dx,dy)||1, ux=dx/l, uy=dy/l;
    ctx.fillStyle=ink;ctx.beginPath();
    ctx.moveTo(fx-uy*3.4-ux,fy+ux*3.4-uy);ctx.lineTo(fx+ux*6.5,fy+uy*6.5);ctx.lineTo(fx+uy*3.4-ux,fy-ux*3.4-uy);ctx.fill();
    ctx.fillStyle=far?'#8a1820':claw;ctx.beginPath();
    ctx.moveTo(fx-uy*2.3,fy+ux*2.3);ctx.lineTo(fx+ux*5.2,fy+uy*5.2);ctx.lineTo(fx+uy*2.3,fy-ux*2.3);ctx.fill();
    disc(fx+ux*1.2-uy*.8,fy+uy*1.2+ux*.8,.8,'#ff9a9a');
    // White ball joints.
    for(const [x,y,r] of [[kx,ky,2.3],[hx,hy,2]]) {
      disc(x,y,r+.9,ink);disc(x,y,r,far?'#9aa6bb':white);disc(x-.6,y-.7,r*.45,'#ffffff');
    }
  }
  function capsule(x,y,a,glow,spin=0) {
    if(Mecha.ready()) {
      const turn=((a+spin)/(Math.PI*2)%1+1)%1;
      Mecha.part('seg'+(Math.round(turn*32)%32),x,y);
      if(glow>0) {
        const f=ctx.createRadialGradient(x,y,0,x,y,LEN);
        f.addColorStop(0,'#ff5a2a'+(glow>.2?'cc':'66'));f.addColorStop(1,'#ff5a2a00');
        ctx.fillStyle=f;ctx.fillRect(x-LEN,y-LEN,LEN*2,LEN*2);
      }
      return;
    }
    const base=ctx.getTransform();
    ctx.save();
    ctx.translate(x,y);ctx.rotate(a+spin);
    ctx.beginPath();ctx.roundRect(-LEN,-THICK,LEN*2,THICK*2,THICK);
    ctx.setTransform(base);
    ctx.lineWidth=2.4;ctx.strokeStyle=ink;ctx.stroke();
    ctx.clip();
    ctx.fillStyle=topLit(y,THICK+4,['#ffffff','#eef3fb','#c3d0e6','#7b8db0','#4a5a80']);
    ctx.fillRect(x-LEN-6,y-LEN-6,LEN*2+12,LEN*2+12);
    // Club blue bands and the seams between the plates.
    ctx.translate(x,y);ctx.rotate(a+spin);
    ctx.fillStyle=blue;ctx.fillRect(-4,-THICK-1,8,THICK*2+2);
    ctx.fillStyle='#14347e';ctx.fillRect(2.8,-THICK-1,1.2,THICK*2+2);
    ctx.setTransform(base);
    // Shade the underside, then the floodlight gloss along the top.
    ctx.fillStyle=topLit(y,THICK+3,['#00000000','#00000000','#0a123066']);
    ctx.fillRect(x-LEN-6,y-LEN-6,LEN*2+12,LEN*2+12);
    ctx.fillStyle='#ffffffcc';
    ctx.beginPath();ctx.ellipse(x-1,y-THICK*.55,6.5,1.6,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#ffffff55';
    ctx.beginPath();ctx.ellipse(x-1,y-THICK*.4,11,3,0,0,Math.PI*2);ctx.fill();
    if(glow>0) {
      const f=ctx.createRadialGradient(x,y,0,x,y,LEN);
      f.addColorStop(0,'#ff5a2a'+(glow>.2?'cc':'66'));f.addColorStop(1,'#ff5a2a00');
      ctx.fillStyle=f;ctx.fillRect(x-LEN,y-LEN,LEN*2,LEN*2);
    }
    ctx.restore();
  }
  function joint(x,y) {
    if(Mecha.part('kjoint',x,y)) return;
    disc(x,y,6.2,ink);
    ctx.fillStyle=topLit(y,6,['#c3ccdc','#5a6580','#262c3e']);
    ctx.beginPath();ctx.arc(x,y,5,0,Math.PI*2);ctx.fill();
  }
  function segment(pt,prev,i,belly,glow) {
    const a=pt.ang;
    const tx=Math.cos(a), ty=Math.sin(a), nx=-ty*belly, ny=tx*belly;
    const swing=Math.sin(b.t*9-i*.9)*2.6;
    // Far legs behind, near legs in front of them, both under the shell.
    leg(pt.x+nx*(THICK-3)+tx*5,pt.y+ny*(THICK-3)+ty*5,tx,ty,nx,ny,-swing,true);
    leg(pt.x+nx*(THICK-2)-tx*4,pt.y+ny*(THICK-2)-ty*4,tx,ty,nx,ny,swing,false);
    if(prev) joint((pt.x+prev.x)/2,(pt.y+prev.y)/2);
    capsule(pt.x,pt.y,a,glow);
  }

  // Sledgehammer and sickle, drawn at the hand pointing along +y.
  function hammerTool() {
    if(Mecha.part('hammer',0,0)) return;
    ctx.fillStyle=ink;ctx.fillRect(-2.4,-4,4.8,30);
    ctx.fillStyle='#7a5230';ctx.fillRect(-1.4,-4,2.8,30);
    ctx.fillStyle='#a8784a';ctx.fillRect(-1.4,-4,1,30);
    for(let y=0;y<10;y+=2.5){ctx.fillStyle=blue;ctx.fillRect(-1.6,y,3.2,1.4);}
    ctx.fillStyle=ink;ctx.beginPath();ctx.roundRect(-13,23,26,16,2);ctx.fill();
    ctx.fillStyle=topLit(31,8,['#f2f5fb','#aab4c6','#5b6478']);ctx.beginPath();ctx.roundRect(-12,24,24,14,1.5);ctx.fill();
    ctx.fillStyle=blue;ctx.fillRect(-12,28,24,4);ctx.fillStyle=white;ctx.fillRect(-12,29.4,24,1);
    ctx.fillStyle='#ffffffaa';ctx.fillRect(-11,25,22,1);
    ctx.fillStyle='#3a4256';ctx.fillRect(-14,24,2,14);ctx.fillRect(12,24,2,14);
    for(const x of [-9,9]) for(const y of [26,35]) disc(x,y,.8,'#2c3346');
  }
  function sickleTool(dir) {
    if(Mecha.ready()) {ctx.save();ctx.scale(dir,1);Mecha.part('sickle',0,0);ctx.restore();return;}
    ctx.fillStyle=ink;ctx.fillRect(-2.2,-3,4.4,15);
    ctx.fillStyle='#b8282f';ctx.fillRect(-1.3,-3,2.6,15);
    for(let y=-2;y<11;y+=2){ctx.fillStyle='#6e1218';ctx.fillRect(-1.3,y,2.6,.7);}
    ctx.fillStyle=steel;ctx.fillRect(-2.6,10,5.2,3);
    // Crescent blade sweeping out ahead of the hand.
    ctx.save();ctx.scale(dir,1);
    const blade=()=>{ctx.beginPath();ctx.arc(14,14,22,Math.PI*1.05,Math.PI*1.95);ctx.arc(17,10,16.5,Math.PI*1.9,Math.PI*1.08,true);ctx.closePath();};
    blade();ctx.lineWidth=2.6;ctx.strokeStyle=ink;ctx.stroke();
    const f=ctx.createLinearGradient(0,-10,0,16);f.addColorStop(0,'#e8fbff');f.addColorStop(.45,'#7fb0bb');f.addColorStop(1,'#2d5560');
    ctx.fillStyle=f;blade();ctx.fill();
    ctx.strokeStyle='#ffffff';ctx.lineWidth=1;ctx.beginPath();ctx.arc(14,14,21,Math.PI*1.15,Math.PI*1.7);ctx.stroke();
    ctx.restore();
  }
  // A gold arm: armoured upper arm and forearm with white ball joints.
  function bone(x1,y1,x2,y2,w,c) {
    if(Mecha.ready()) {Mecha.limb((w>6.5?'kup':'kfore')+(c[1]===gold?'':'_far'),x1,y1,x2,y2,22,'x');return;}
    const a=Math.atan2(y2-y1,x2-x1), l=Math.hypot(x2-x1,y2-y1);
    ctx.save();ctx.translate(x1,y1);ctx.rotate(a);
    ctx.fillStyle=ink;ctx.beginPath();ctx.roundRect(-2,-w/2-1.2,l+4,w+2.4,w/2);ctx.fill();
    const f=ctx.createLinearGradient(0,-w/2,0,w/2);f.addColorStop(0,c[2]);f.addColorStop(.45,c[1]);f.addColorStop(1,c[0]);
    ctx.fillStyle=f;ctx.beginPath();ctx.roundRect(-1,-w/2,l+2,w,w/2.2);ctx.fill();
    ctx.fillStyle=c[0];ctx.fillRect(l*.35,-w/2,1,w);ctx.fillRect(l*.7,-w/2,1,w);
    ctx.restore();
  }
  function arm(sx,sy,ex,ey,dir,tool,raise,far) {
    const elbow={x:(sx+ex)/2+dir*7,y:(sy+ey)/2-9};
    const c=far?['#6e4a1c','#9c6f2a','#c99a4a']:[goldDark,gold,goldLite];
    bone(sx,sy,elbow.x,elbow.y,7,c);
    bone(elbow.x,elbow.y,ex,ey,6,c);
    for(const [x,y,r] of [[sx,sy,3.6],[elbow.x,elbow.y,3]]) {
      if(Mecha.part('kball_l'+(far?'_far':''),x,y,0,r/3.6,r/3.6)) continue;
      disc(x,y,r+1,ink);disc(x,y,r,far?'#9aa6bb':white);disc(x-.8,y-.9,r*.4,'#fff');
    }
    ctx.save();ctx.translate(ex,ey);ctx.rotate(raise);
    if(tool==='hammer') hammerTool(); else sickleTool(dir);
    if(Mecha.part('claw'+(far?'_far':''),0,0)) {ctx.restore();return;}
    // Three-fingered claw closed around the handle.
    ctx.fillStyle=ink;ctx.beginPath();ctx.roundRect(-4.4,-4,8.8,7,2);ctx.fill();
    ctx.fillStyle=far?'#9c6f2a':gold;ctx.beginPath();ctx.roundRect(-3.4,-3,6.8,5,1.6);ctx.fill();
    ctx.fillStyle=claw;ctx.fillRect(-3.6,1.4,1.6,2.4);ctx.fillRect(2,1.4,1.6,2.4);
    ctx.restore();
  }
  function drawArms(pts,belly) {
    if(!pts[1] || b.arms<=0) return null;
    const s=pts[1], h=pts[0], dir=h.x>=s.x?1:-1, a=b.arms;
    const hm=b.hammer, sk=b.sickle;
    const sh={x:s.x+dir*2,y:s.y-3};
    // Hammer: raised overhead, then smashed onto its mark.
    let hx=s.x+dir*20*a, hy=s.y+6*a, raise=-dir*.35*a;
    if(b.mode==='hammer' && hm.mark!=null) {
      if(!hm.done) {hx=lerp(hx,hm.mark,.4);hy=s.y-20;raise=Math.PI*.95*hm.raise*dir;}
      else {hx=hm.mark;hy=GROUND_BASE-38;raise=0;}
    } else if(b.mode==='hammer') {hy=s.y-10*hm.raise;raise=Math.PI*.8*hm.raise*dir;}
    const hammer=()=>arm(sh.x-dir*3,sh.y,hx,hy,dir,'hammer',raise,true);
    // Sickle: held low and ready, then thrust forward at shoulder height.
    let kx=s.x+dir*8*a, ky=s.y+14*a, kr=-dir*.4*a;
    if(b.mode==='sweep') {
      const out=sk.out;
      kx=lerp(kx,b.H.x+sk.dir*6,out);ky=lerp(ky,GROUND_BASE-46,out);kr=lerp(kr,-sk.dir*Math.PI*.42,out);
    }
    const sickle=()=>arm(sh.x+dir*3,sh.y+2,kx,ky,b.mode==='sweep'?sk.dir:dir,'sickle',kr,false);
    return {hammer,sickle};
  }
  // Steel lion head with a blue mane, red eyes and the capo in the saddle.
  function head(x,y,dir,tilt) {
    const dazed=b.mode==='crash' && b.stage==='fight';
    const angry=b.mode==='hammer'||b.mode==='sweep'||b.mode==='pyro';
    const open=(angry?.6+.4*Math.abs(Math.sin(b.t*9)):.15+.1*Math.sin(b.t*3))*(dazed?.3:1);
    const pop=b.headIn==null?1:b.headIn<1?.5+.5*Math.sin(b.headIn*Math.PI*.5)+Math.sin(b.headIn*Math.PI)*.25:1;
    ctx.save();ctx.translate(x,y);ctx.scale(dir*1.3*pop,1.3*pop);ctx.rotate(tilt);
    if(Mecha.ready()) {
      // Pixel-art lion: jaw on its hinge, the throat glow, the skull and
      // mane, the eye in the mood colour, then the capo in the saddle.
      Mecha.part('jaw',4,4,open*.45);
      const m=ctx.createRadialGradient(12,5,0,12,5,9);m.addColorStop(0,angry?'#ffb43a':'#7a1420');m.addColorStop(1,'#3a0610');
      ctx.fillStyle=m;ctx.beginPath();ctx.moveTo(4,2);ctx.lineTo(21,2);ctx.lineTo(19,4+open*7);ctx.lineTo(4,6);ctx.fill();
      Mecha.part('lion',0,0);
      const mood=dazed?'dazed':angry?'angry':'calm', eye=dazed?'#ffd24a':angry?'#ff3a2a':'#ff5a5a';
      Mecha.part('eye_'+mood,11,-5.2);
      ctx.save();ctx.globalCompositeOperation='lighter';
      const g=ctx.createRadialGradient(11,-5,0,11,-5,angry?9:6);g.addColorStop(0,eye+'aa');g.addColorStop(1,eye+'00');
      ctx.fillStyle=g;ctx.fillRect(1,-15,20,20);ctx.restore();
      if(b.stage!=='dying' && b.capo?.state!=='fall') {
        ctx.save();ctx.beginPath();ctx.rect(-40,-80,80,69.6);ctx.clip();
        rider(dazed,angry);
        ctx.restore();
      }
      if(angry && Math.floor(b.t*10)%2) {ctx.fillStyle='#ffffff66';for(let k=0;k<3;k++)ctx.fillRect(30+k*3.4,-1+k*2-k,1.5,7-k*2);}
      ctx.restore();
      if(dazed) {
        for(let n=0;n<3;n++) {
          const a=b.t*7+n*2.094, sx=x+11*Math.cos(a), sy=y-HEAD-12+3*Math.sin(a);
          ctx.fillStyle='#ffce54';ctx.fillRect(sx-2,sy,5,1);ctx.fillRect(sx,sy-2,1,5);
        }
      }
      return;
    }
    // Mane: blue and white plates fanned out behind the skull.
    for(let k=0;k<7;k++) {
      const ang=Math.PI*(.62+k*.13)+Math.sin(b.t*4+k)*.04, len=19+(k%2?-3:2);
      const bx=-3, by=0, cx=Math.cos(ang), cy=Math.sin(ang);
      const tipx=bx+cx*len, tipy=by+cy*len;
      ctx.fillStyle=ink;ctx.beginPath();ctx.moveTo(bx-cy*6,by+cx*6);ctx.lineTo(tipx+cx*1.5,tipy+cy*1.5);ctx.lineTo(bx+cy*6,by-cx*6);ctx.fill();
      ctx.fillStyle=k%2?white:blue;ctx.beginPath();ctx.moveTo(bx-cy*4.6,by+cx*4.6);ctx.lineTo(tipx,tipy);ctx.lineTo(bx+cy*4.6,by-cx*4.6);ctx.fill();
      ctx.fillStyle=k%2?'#b8c6e0':sky;ctx.beginPath();ctx.moveTo(bx,by);ctx.lineTo(tipx,tipy);ctx.lineTo(bx+cy*4.6,by-cx*4.6);ctx.fill();
    }
    // The capo rides behind the skull with his megaphone.
    if(b.stage!=='dying' && b.capo?.state!=='fall') rider(dazed,angry);
    // Lower jaw, hinged under the ear.
    ctx.save();ctx.translate(4,4);ctx.rotate(open*.45);
    ctx.fillStyle=ink;ctx.beginPath();ctx.moveTo(-3,-2);ctx.lineTo(19,0);ctx.lineTo(17,7);ctx.lineTo(-2,6);ctx.closePath();ctx.fill();
    ctx.fillStyle=topLit(2,5,['#dfe6f2','#8f9bb4','#4a5470']);
    ctx.beginPath();ctx.moveTo(-2,-1);ctx.lineTo(18,1);ctx.lineTo(16,5.6);ctx.lineTo(-1,5);ctx.closePath();ctx.fill();
    ctx.fillStyle='#fff';for(let k=0;k<4;k++){ctx.beginPath();ctx.moveTo(5+k*3.4,0);ctx.lineTo(6.6+k*3.4,-3);ctx.lineTo(8.2+k*3.4,.2);ctx.fill();}
    ctx.restore();
    // Throat glow behind the teeth.
    const m=ctx.createRadialGradient(12,5,0,12,5,9);m.addColorStop(0,angry?'#ffb43a':'#7a1420');m.addColorStop(1,'#3a0610');
    ctx.fillStyle=m;ctx.beginPath();ctx.moveTo(4,2);ctx.lineTo(21,2);ctx.lineTo(19,4+open*7);ctx.lineTo(4,6);ctx.fill();
    // Skull and muzzle.
    ctx.fillStyle=ink;ctx.beginPath();ctx.ellipse(2,-3,15,13,0,0,Math.PI*2);ctx.fill();
    ctx.beginPath();ctx.moveTo(4,-12);ctx.lineTo(20,-8);ctx.lineTo(26,-3);ctx.lineTo(25,3.5);ctx.lineTo(4,4.5);ctx.fill();
    ctx.fillStyle=topLit(-4,14,['#ffffff','#e6ecf6','#a9b6cf','#5d6b8c']);
    ctx.beginPath();ctx.ellipse(2,-3,13.6,11.6,0,0,Math.PI*2);ctx.fill();
    ctx.beginPath();ctx.moveTo(5,-10.8);ctx.lineTo(19.5,-7);ctx.lineTo(24.6,-2.6);ctx.lineTo(23.8,2.4);ctx.lineTo(5,3.3);ctx.fill();
    // Upper fangs.
    ctx.fillStyle='#fff';
    for(let k=0;k<5;k++){ctx.beginPath();ctx.moveTo(6+k*3.6,2.6);ctx.lineTo(7.7+k*3.6,6+(k===0||k===4?1.6:0));ctx.lineTo(9.4+k*3.6,2.6);ctx.fill();}
    ctx.fillStyle=ink;for(let k=0;k<6;k++) ctx.fillRect(6+k*3.6,2.4,.6,1.4);
    // Brow plate in club blue, a ridge of rivets, the nose.
    ctx.fillStyle=ink;ctx.beginPath();ctx.moveTo(-6,-13);ctx.lineTo(16,-10);ctx.lineTo(18,-6);ctx.lineTo(2,-6.5);ctx.fill();
    ctx.fillStyle=blue;ctx.beginPath();ctx.moveTo(-5,-12);ctx.lineTo(15.4,-9.4);ctx.lineTo(16.4,-7);ctx.lineTo(2,-7.4);ctx.fill();
    ctx.fillStyle=sky;ctx.fillRect(-4,-11.8,18,1);
    for(let k=0;k<4;k++) disc(-1+k*4.4,-12+k*.6,.7,'#cfd8ec');
    disc(24.6,-2.8,2.2,ink);disc(24.2,-3.2,1,'#4a5470');
    // Eye: a glowing slit under the brow.
    const eye=dazed?'#ffd24a':angry?'#ff2a2a':'#ff5a5a';
    const g=ctx.createRadialGradient(11,-5,0,11,-5,7);g.addColorStop(0,eye+'cc');g.addColorStop(1,eye+'00');
    ctx.fillStyle=g;ctx.fillRect(4,-12,14,14);
    ctx.fillStyle=ink;ctx.beginPath();ctx.moveTo(6,-6.8);ctx.lineTo(15.6,-6.4);ctx.lineTo(13,-3.4);ctx.lineTo(7,-4);ctx.fill();
    ctx.fillStyle=eye;ctx.beginPath();ctx.moveTo(7.4,-6);ctx.lineTo(14.4,-5.8);ctx.lineTo(12.6,-4.2);ctx.lineTo(8,-4.6);ctx.fill();
    ctx.fillStyle='#fff';ctx.fillRect(12,-5.8,1.2,1);
    // Cheek armour and whisker vents.
    ctx.fillStyle='#5d6b8c';for(let k=0;k<3;k++) ctx.fillRect(14+k*2.6,-1.4+k*.3,1.6,.7);
    ctx.fillStyle='#ffffffcc';ctx.beginPath();ctx.ellipse(-2,-9,6,1.6,-.15,0,Math.PI*2);ctx.fill();
    // Ear plate.
    ctx.fillStyle=ink;ctx.beginPath();ctx.moveTo(-8,-10);ctx.lineTo(-4,-19);ctx.lineTo(1,-11);ctx.fill();
    ctx.fillStyle=blue;ctx.beginPath();ctx.moveTo(-6.6,-10.6);ctx.lineTo(-4,-16.6);ctx.lineTo(-.4,-11);ctx.fill();
    if(angry && Math.floor(b.t*10)%2) {ctx.fillStyle='#ffffff66';for(let k=0;k<3;k++)ctx.fillRect(30+k*3.4,-1+k*2-k,1.5,7-k*2);}
    ctx.restore();
    if(dazed) {
      for(let n=0;n<3;n++) {
        const a=b.t*7+n*2.094, sx=x+11*Math.cos(a), sy=y-HEAD-12+3*Math.sin(a);
        ctx.fillStyle='#ffce54';ctx.fillRect(sx-2,sy,5,1);ctx.fillRect(sx,sy-2,1,5);
      }
    }
  }
  function rider(dazed,angry) {
    // Bouncer sprite from the hips up, sat in a saddle behind the ears.
    ctx.save();
    ctx.translate(-9,-9);ctx.rotate(dazed?.5:angry?-.12:0);
    if(Mecha.ready()) {
      if(!Cast.drawPose('bouncer',0,angry?1:0,0,9,1,0,.8)) disc(0,-12,6,'#262a36');
      Mecha.part('saddle',0,0);
      Mecha.part('scarf',.5,-13.6);
      Mecha.part('megaphone',5,-18,angry?-.35+Math.sin(b.t*14)*.05:-.1);
      if(angry && Math.floor(b.t*8)%2) {ctx.fillStyle='#ffffffaa';for(let k=0;k<3;k++)ctx.fillRect(17+k*2.6,-24+k*1.4,1.2,6-k*1.6);}
      ctx.restore();
      return;
    }
    ctx.fillStyle=ink;ctx.beginPath();ctx.roundRect(-8,-2,16,6,2);ctx.fill();
    ctx.fillStyle='#6a1a1e';ctx.beginPath();ctx.roundRect(-7,-1.2,14,4.4,1.6);ctx.fill();
    if(!Cast.drawPose('bouncer',0,angry?1:0,0,9,1,0,.8)) disc(0,-12,6,'#262a36');
    scarf(0,-13,1);
    // Megaphone raised to the mouth.
    ctx.save();ctx.translate(5,-18);ctx.rotate(angry?-.35:-.1);
    ctx.fillStyle=ink;ctx.beginPath();ctx.moveTo(0,-2.4);ctx.lineTo(10,-5.4);ctx.lineTo(10,5.4);ctx.lineTo(0,2.4);ctx.fill();
    ctx.fillStyle='#e9e3d0';ctx.beginPath();ctx.moveTo(.5,-1.6);ctx.lineTo(9.2,-4.4);ctx.lineTo(9.2,4.4);ctx.lineTo(.5,1.6);ctx.fill();
    ctx.fillStyle='#d8262f';ctx.fillRect(8.4,-5,1.8,10);
    ctx.restore();
    ctx.restore();
  }
  function drawCreature() {
    const pts=b.points;
    if(!pts.length) return;
    // Legs hang on the outside of the curve, the side away from the tail.
    const belly=pts[pts.length-1].x>=pts[0].x?1:-1;
    ctx.save();
    if(b.hurt>0) ctx.filter='brightness(1.6)';
    for(let i=Math.min(b.count,pts.length-1);i>=1;i--) segment(pts[i],pts[i+1]&&i<b.count?pts[i+1]:null,i,belly,b.glow[i]);
    if(b.stage!=='dying' || !b.dead) {
      const arms=drawArms(pts,belly);
      arms?.hammer();
      if(pts[1]) joint((pts[0].x+pts[1].x)/2,(pts[0].y+pts[1].y)/2);
      const dir=pts[1]&&pts[0].x<pts[1].x?-1:1;
      const tilt=pts[1]?clamp(Math.atan2(pts[0].y-pts[1].y,(pts[0].x-pts[1].x)*dir)*.5,-.45,.45):0;
      head(pts[0].x,pts[0].y,dir,tilt);
      arms?.sickle();
    }
    ctx.restore();
  }
  function drawSegment(en) {
    // Draw the whole creature once, on the first segment in the list.
    if(!b || en!==State.entities.find(e=>e.kurve)) return;
    // Hammer target and sickle height warnings sit under the body.
    if(b.mode==='hammer' && b.hammer.mark!=null && !b.hammer.done) {
      const m=b.hammer.mark, on=Math.floor(b.t*12)%2;
      const f=ctx.createRadialGradient(m,GROUND_BASE,0,m,GROUND_BASE,26);
      f.addColorStop(0,'#ff6ad566');f.addColorStop(1,'#ff6ad500');
      ctx.fillStyle=f;ctx.fillRect(m-26,GROUND_BASE-14,52,20);
      ctx.fillStyle=on?'#ff6ad5':'#ffd0f0';
      for(const side of [-1,1]) ctx.fillRect(m+side*22-1,GROUND_BASE-4,2,5);
      ctx.fillRect(m-14,GROUND_BASE-1,28,1);ctx.fillRect(m-1,GROUND_BASE-6,2,7);
    }
    if(b.mode==='sweep' && b.modeT<.8) {
      ctx.fillStyle='#ff6a6a'+(Math.floor(b.t*12)%2?'aa':'55');
      ctx.fillRect(0,GROUND_BASE-34,W,1);ctx.fillRect(0,GROUND_BASE-24,W,1);
    }
    for(const f of b.flares) {
      const a=clamp(f.t/.9,0,1);
      ctx.fillStyle='#ff7a2a';ctx.globalAlpha=a;
      ctx.fillRect(f.x-5,GROUND_BASE-3-Math.sin(b.t*30)*1.5,10,3);
      ctx.fillStyle='#ffd24a';ctx.fillRect(f.x-2,GROUND_BASE-6-Math.sin(b.t*40+f.x)*2,4,4);
      ctx.globalAlpha=1;
    }
    // Landing marks for flares still in the air.
    for(const f of State.bullets) if(f.kind==='flare') {
      ctx.fillStyle=Math.floor(b.t*14)%2?'#ff8a3a':'#ffe0b0';
      ctx.fillRect(f.mark-8,GROUND_BASE-1,16,1);ctx.fillRect(f.mark-1,GROUND_BASE-4,2,4);
    }
    // The shadow of the creature on the track.
    if(b.points.length && (b.stage==='leap'||b.stage==='form'||b.stage==='fight'||b.stage==='dying')) {
      ctx.fillStyle='#00000040';
      for(let i=0;i<=Math.min(b.count,b.points.length-1);i++) {
        const pt=b.points[i], k=clamp(1-(GROUND_BASE-pt.y)/150,.2,1);
        ctx.beginPath();ctx.ellipse(pt.x,GROUND_BASE+1,13*k,2.4*k,0,0,Math.PI*2);ctx.fill();
      }
    }
    // Intro crowd: capo and fans on the track.
    if(b.capo && b.capo.state==='stand') {
      drawFan(b.capo,capoLook,b.stage==='signal');
      // Megaphone in hand.
      const c=b.capo;
      const up=b.stage==='signal';
      ctx.fillStyle='#e9e3d0';ctx.beginPath();
      ctx.moveTo(c.x+2,c.y+(up?2:9));ctx.lineTo(c.x-7,c.y+(up?-3:6));ctx.lineTo(c.x-7,c.y+(up?5:14));ctx.lineTo(c.x+2,c.y+(up?6:12));ctx.fill();
      ctx.fillStyle='#d8262f';ctx.fillRect(c.x-8,c.y+(up?-3:6),2,8);
      if(Math.floor(b.t*6)%2){ctx.fillStyle='#ffffffaa';for(let k=0;k<3;k++)ctx.fillRect(c.x-12-k*3,c.y+(up?-1:8)+k,1.4,5-k);}
    } else if(b.capo && b.capo.state==='leap') {
      // A flip into the dark above the floodlights.
      const c=b.capo;
      ctx.save();ctx.translate(mid(c),c.y+18);ctx.rotate(-c.t*9);
      Cast.drawPose('bouncer',0,1,0,14,-1,0,.9);
      ctx.restore();
    } else if(b.capo && b.capo.state==='fall') {
      drawFan(b.capo,capoLook,false);
    }
    for(const f of b.fans) {
      if(f.state==='stand') drawFan(f,fanLook,Math.sin(b.t*5.6+f.hop*6.28)>.3);
      else if(f.state==='leap') {
        if(f.curl<1) {ctx.save();ctx.globalAlpha=1-f.curl;drawFan(f,fanLook,true);ctx.restore();}
        if(f.curl>0) {
          // Curling up mid-air into a shell segment, legs folding out.
          ctx.save();ctx.globalAlpha=f.curl;
          const cx=mid(f), cy=f.y+f.h/2, a=f.t*10;
          if(f.curl>.5) leg(cx,cy+6,1,0,0,1,Math.sin(f.t*30)*2,false);
          capsule(cx,cy,0,0,a);
          ctx.restore();
        }
      }
    }
    if(b.stage==='leap'||b.stage==='form'||b.stage==='fight'||b.stage==='dying') drawCreature();
    // Dropped fans tumble off and run for the exit.
    for(const d of b.dropouts) {
      const f={x:d.x-9,y:d.y-34,w:18,h:34,facing:Math.sign(d.vx),alive:true,vx:d.run?d.vx:0,
        walkPhase:d.t*14,hurtT:0,action:null,i:d.i};
      if(!d.run) capsule(d.x,d.y-10,0,0,d.t*10);
      else drawFan(f,fanLook,false);
    }
  }
  function drawBullet(bl) {
    if(bl.kind==='flare') {
      const f=ctx.createRadialGradient(bl.x+3,bl.y+3,0,bl.x+3,bl.y+3,8);
      f.addColorStop(0,'#fff6c8');f.addColorStop(.35,'#ff7a2a');f.addColorStop(1,'#ff3a2a00');
      ctx.fillStyle=f;ctx.fillRect(bl.x-5,bl.y-5,16,16);
      ctx.fillStyle='#d8262f';ctx.fillRect(bl.x+2,bl.y+3,2,5);
      return true;
    }
    if(bl.kind==='shock') {
      ctx.fillStyle='#7cf0ff88';ctx.fillRect(bl.x,bl.y+2,bl.w,bl.h-2);
      ctx.fillStyle='#e9fdff';ctx.fillRect(bl.x+2,bl.y,bl.w-4,2);
      ctx.fillRect(bl.x+(bl.vx>0?bl.w-2:0),bl.y,2,bl.h);
      return true;
    }
    return false;
  }
  function foreground() {
    if(b) LetziScape.stadiumFront(b.t);
  }
  function hud() {
    if(!b) return;
    const box=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
    if(b.stage==='fight'||b.stage==='dying') {
      box(100,41,270,9,'#080e23ee');box(100,41,2,9,blue);
      ctx.fillStyle=white;ctx.font='bold 6px monospace';ctx.textAlign='left';ctx.textBaseline='alphabetic';
      ctx.fillText('DIE KURVE',105,47.6);
      box(158,43,206,4,'#2a3550');
      box(158,43,206*clamp(b.hp/b.maxHp,0,1),4,hard()?'#ff7a3a':'#5d8ff0');
      for(let i=1;i<6;i++) box(158+206*i/6,43,1,4,"#080e23");
    }
    if(b.cue && b.cueT>0 && b.stage==='fight' && State.player?.alive) {
      const pulse=1+.08*Math.sin(b.t*20);
      ctx.save();ctx.translate(W/2,86);ctx.scale(pulse,pulse);
      box(-40,-12,80,18,'#080e23e0');box(-40,-12,80,1.5,b.cue.color);
      ctx.fillStyle=b.cue.color;ctx.font='bold 12px monospace';ctx.textAlign='center';
      ctx.fillText(b.cue.text,0,2);
      ctx.restore();
    }
  }
  function status() {
    return b ? {stage:b.stage,mode:b.mode,hp:b.hp,maxHp:b.maxHp,count:b.count,dazed:b.dazed,
      mark:b.hammer.mark,hammerDone:b.hammer.done,sweepDir:b.sickle.dir,done:b.done,
      head:b.segs[0]?{x:mid(b.segs[0]),y:b.segs[0].y+HEAD}:null} : null;
  }
  return {begin,tick,update,hit,drawSegment,drawBullet,foreground,hud,status,fighting,defeated,
    crowd:()=>b?b.crowd:1,reset(){b=null;}};
})();
