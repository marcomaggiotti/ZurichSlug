// DIE KURVE. In front of the Südkurve a capo stands before his fans. He
// gives the signal and leaps. The fans jump after him one by one, each one
// curling into a blue and white body segment, until a giant centipede hangs
// over the running track with a hammer arm and a sickle arm.
// Shoot the head (full damage) or the body (40%). When the head crashes onto
// the track after a sickle sweep it is dazed and takes 60% extra damage.
const Kurve=(()=>{
  const FANS=9, SPACING=13, HEAD=12, SEG=9;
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
      arms:0,glow:new Array(FANS+1).fill(0)};
    // The capo and his fans wait on the track in front of the curve.
    b.capo={x:206,y:GROUND_BASE-36,w:18,h:36,facing:-1,alive:true,vx:0,walkPhase:0,hurtT:0,state:'stand',t:0};
    for(let i=0;i<FANS;i++) b.fans.push({x:232+i*15.5,y:GROUND_BASE-34,w:18,h:34,facing:-1,alive:true,
      vx:0,walkPhase:0,hurtT:0,state:'stand',t:0,i,hop:(i*.37)%1});
    // One hittable entity per segment. They stay protected until the
    // centipede has formed.
    for(let i=0;i<=FANS;i++) {
      const r=i?SEG:HEAD;
      const e={type:'enemy',kind:'kurve',kurve:true,letzi:true,boss:true,idx:i,x:-99,y:-99,w:r*2,h:r*2,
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
      H={x:clamp(track-side*4,40,W-40),y:62+Math.sin(b.t*3)*3};
      T={x:side>0?W-30:30,y:46};
    } else if(m==='sweep') {
      const s=b.sickle, run=clamp((t-.72)/s.time,0,1);
      const x=t<.72?s.from:lerp(s.from,s.to,run);
      H={x,y:t<.72?lerp(70,GROUND_BASE-37,ease(t/.72)):GROUND_BASE-37};
      T={x:x-s.dir*120,y:28};
      c1={x:x-s.dir*26,y:H.y-46};c2={x:T.x+s.dir*10,y:T.y+30};
    } else if(m==='crash') {
      H={x:b.sickle.to,y:GROUND_BASE-HEAD-1};
      T={x:b.sickle.to-b.sickle.dir*110,y:36};
      c1={x:H.x-b.sickle.dir*10,y:H.y-60};c2={x:T.x,y:T.y+22};
    } else if(m==='enter') {
      H={x:192,y:lerp(-60,72,ease(clamp(t/1.3,0,1)))};
      T={x:300,y:lerp(-80,50,ease(clamp(t/1.3,0,1)))};
    } else {
      // Hover or pyro: rear up away from the player, belly sagging.
      const hx=side>0?280:104;
      H={x:hx+Math.sin(b.t*1.3)*26,y:70+Math.sin(b.t*2.1)*9};
      T={x:side>0?W-26:26,y:58+Math.sin(b.t*1.7)*6};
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
      burst(b.sickle.to,GROUND_BASE-4,16,'#ffd27a');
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
      if(b.st>.45 && c.state==='stand') {c.state='leap';c.t=0;c.from={x:c.x,y:c.y};AudioFX.jump();}
      if(c.state==='leap') {
        c.t+=dt;const t=clamp(c.t/.7,0,1);
        c.x=lerp(c.from.x,192,t);c.y=lerp(c.from.y,-70,t)-60*Math.sin(t*Math.PI);
        if(t>=1) {c.state='gone';b.stage='leap';b.st=0;}
      }
    }
    if(b.stage==='leap') {
      for(const f of b.fans) {
        const at=.22+f.i*.2;
        if(f.state==='stand' && b.st>at) {f.state='leap';f.t=0;f.from={x:f.x,y:f.y};AudioFX.jump();}
        if(f.state==='leap') {
          const t=clamp(f.t/.62,0,1);
          f.x=lerp(f.from.x,192+(f.i-4)*6,t);f.y=lerp(f.from.y,-40,t)-50*Math.sin(t*Math.PI);
          f.curl=clamp((t-.35)/.4,0,1);
          if(t>=1) {f.state='gone';burst(f.x,8,5,sky);}
        }
      }
      if(b.fans.every(f=>f.state==='gone') && b.st>2.4) {
        b.stage='form';b.st=0;b.mode='enter';b.modeT=0;
        b.H={x:192,y:-60};b.T={x:300,y:-80};b.C1={x:220,y:-70};b.C2={x:270,y:-75};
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
      const r=i?SEG:HEAD;
      s.x=pt.x-r;s.y=pt.y-r;s.facing=b.H.x>b.points[Math.min(1,b.points.length-1)].x?1:-1;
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
  const disc=(x,y,r,c)=>{ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();};
  // Fans are drawn with the street thugs' sprites: bomber jacket, track
  // suit, hoodie and punk, each with a blue and white scarf. The capo is
  // the bald bouncer with a megaphone.
  function drawFan(f,look,raised) {
    const capo=look===capoLook;
    const actor={kind:capo?'bouncer':'thug',variant:capo?0:f.i%4,x:f.x,y:f.y,w:f.w,h:f.h,
      facing:f.facing||-1,alive:f.alive!==false,deadT:f.deadT??.65,vx:f.vx||0,walkPhase:f.walkPhase||0,
      hurtT:0,punch:raised&&!capo&&f.i%2?1:0};
    if(!Cast.draw(actor)) {disc(mid(f),f.y+f.h/2,8,look.blue);return;}
    if(!actor.alive) return;
    const x=Math.round(mid(f)), top=Math.round(f.y+f.h), dir=actor.facing;
    const neck=top-(capo?30:27);
    // Scarf around the neck with a loose end.
    ctx.fillStyle=ink;ctx.fillRect(x-5,neck-1,10,4);
    for(let k=0;k<4;k++){ctx.fillStyle=k%2?white:blue;ctx.fillRect(x-4.5+k*2.3,neck,2.3,2.4);}
    ctx.fillStyle=blue;ctx.fillRect(x-dir*3,neck+2,2,6);ctx.fillStyle=white;ctx.fillRect(x-dir*3,neck+4,2,1.4);
    if(raised && !capo && !(f.i%2)) {
      // Scarf held high over the head.
      const y=top-41-Math.sin(b.t*11+f.i)*1.2;
      ctx.fillStyle=ink;ctx.fillRect(x-9,y-1,18,4.4);
      for(let k=0;k<6;k++){ctx.fillStyle=k%2?white:blue;ctx.fillRect(x-8.5+k*2.85,y,2.85,2.6);}
      ctx.fillStyle='#e8b48a';ctx.fillRect(x-10,y,2,3);ctx.fillRect(x+8,y,2,3);
    }
  }
  function ball(x,y,r,ang,i,glow) {
    // A curled-up fan: blue hoodie, white scarf rings, two kicking legs.
    const legPhase=b.t*14+i*1.3;
    ctx.save();ctx.translate(x,y);ctx.rotate(ang);
    for(const side of [-1,1]) {
      const kick=Math.sin(legPhase+(side>0?Math.PI:0))*3;
      ctx.strokeStyle=ink;ctx.lineWidth=2.6;ctx.lineCap='round';
      ctx.beginPath();ctx.moveTo(side*4,r-3);ctx.lineTo(side*6+kick,r+5);ctx.lineTo(side*8+kick,r+6);ctx.stroke();
      ctx.strokeStyle='#3a4a7a';ctx.lineWidth=1.4;
      ctx.beginPath();ctx.moveTo(side*4,r-3);ctx.lineTo(side*6+kick,r+5);ctx.stroke();
    }
    disc(0,0,r+1.2,ink);
    disc(0,0,r,blue);
    ctx.save();ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.clip();
    ctx.fillStyle=white;ctx.fillRect(-r,-2.5,r*2,2.4);ctx.fillRect(-r,2.6,r*2,1.6);
    ctx.fillStyle='#0f2a6a';ctx.fillRect(-r,r*.45,r*2,r);
    ctx.fillStyle='#ffffff30';ctx.beginPath();ctx.arc(-r*.3,-r*.35,r*.6,0,Math.PI*2);ctx.fill();
    ctx.restore();
    // A face peeks out of the hood.
    disc(r*.15,-r*.55,2.6,'#f1c9a5');
    ctx.fillStyle=ink;ctx.fillRect(r*.15-1.5,-r*.62,1,1);ctx.fillRect(r*.15+.6,-r*.62,1,1);
    if(i%3===1) {
      // Scarf flag streaming out of every third fan.
      const w=Math.sin(b.t*9+i)*2;
      ctx.fillStyle=white;ctx.fillRect(-2,-r-6,1.2,6);
      ctx.fillStyle=blue;ctx.beginPath();ctx.moveTo(-1,-r-6);ctx.lineTo(9,-r-5+w);ctx.lineTo(-1,-r-2);ctx.fill();
      ctx.fillStyle=white;ctx.fillRect(1,-r-5+w*.5,4,1);
    }
    if(glow>0) {
      const f=ctx.createRadialGradient(0,0,0,0,0,r+6);
      f.addColorStop(0,'#ff5a2a'+(glow>.2?'cc':'66'));f.addColorStop(1,'#ff5a2a00');
      ctx.fillStyle=f;ctx.fillRect(-r-6,-r-6,2*r+12,2*r+12);
      ctx.fillStyle='#ffd24a';ctx.fillRect(-1,-r-3,2,3);
    }
    ctx.restore();
  }
  function head(x,y,dir) {
    const dazed=b.mode==='crash' && b.stage==='fight';
    const angry=b.mode==='hammer'||b.mode==='sweep';
    ctx.save();ctx.translate(x,y);ctx.scale(dir,1);
    disc(0,0,HEAD+1.4,ink);
    disc(0,0,HEAD,'#262a36');
    // Bucket hat in club blue, sunglasses, a grin and the megaphone jaw.
    ctx.fillStyle=blue;ctx.beginPath();ctx.ellipse(0,-HEAD+3,HEAD+3,4,0,0,Math.PI*2);ctx.fill();
    ctx.fillRect(-8,-HEAD-4,16,7);ctx.fillStyle=white;ctx.fillRect(-8,-HEAD+1,16,1.4);
    disc(3,1,7.5,'#f1c9a5');
    ctx.fillStyle=ink;ctx.fillRect(-1,-3,11,3.4);
    ctx.fillStyle=angry?'#ff3a3a':dazed?'#ffd24a':'#5d8ff0';ctx.fillRect(1,-2.4,3,1.6);ctx.fillRect(6,-2.4,3,1.6);
    // Megaphone.
    ctx.fillStyle='#e9e3d0';ctx.beginPath();ctx.moveTo(6,4);ctx.lineTo(19,-1);ctx.lineTo(19,13);ctx.lineTo(6,8);ctx.closePath();ctx.fill();
    ctx.fillStyle='#d8262f';ctx.fillRect(18,-1,2.5,14);
    ctx.fillStyle=ink;ctx.fillRect(4,4,3,4);
    if(angry && Math.floor(b.t*10)%2) {ctx.fillStyle='#fff6';for(let k=0;k<3;k++)ctx.fillRect(23+k*3,2+k*2-k,1.5,6-k*2);}
    ctx.restore();
    if(dazed) {
      for(let n=0;n<3;n++) {
        const a=b.t*7+n*2.094, sx=x+9*Math.cos(a), sy=y-HEAD-6+3*Math.sin(a);
        ctx.fillStyle='#ffce54';ctx.fillRect(sx-2,sy,5,1);ctx.fillRect(sx,sy-2,1,5);
      }
    }
  }
  function arm(sx,sy,ex,ey,dir,tool,raise) {
    // Two-part arm: shoulder → elbow → tool.
    const elbow={x:(sx+ex)/2+dir*6,y:(sy+ey)/2-8};
    ctx.lineCap='round';
    ctx.strokeStyle=ink;ctx.lineWidth=5.5;
    ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(elbow.x,elbow.y);ctx.lineTo(ex,ey);ctx.stroke();
    ctx.strokeStyle=blue;ctx.lineWidth=3.6;
    ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(elbow.x,elbow.y);ctx.lineTo(ex,ey);ctx.stroke();
    ctx.strokeStyle=white;ctx.lineWidth=1;
    ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(elbow.x,elbow.y);ctx.stroke();
    disc(elbow.x,elbow.y,2.2,steel);
    ctx.save();ctx.translate(ex,ey);
    if(tool==='hammer') {
      ctx.rotate(raise);
      ctx.fillStyle='#6a4524';ctx.fillRect(-1.5,-2,3,22);
      ctx.fillStyle=ink;ctx.fillRect(-9,18,18,11);
      ctx.fillStyle=steel;ctx.fillRect(-8,19,16,9);
      ctx.fillStyle='#d9e0ec';ctx.fillRect(-8,19,16,2);
      ctx.fillStyle=dark;ctx.fillRect(-8,26,16,2);
    } else {
      ctx.rotate(raise);
      ctx.fillStyle='#6a4524';ctx.fillRect(-1.5,-2,3,12);
      ctx.strokeStyle=ink;ctx.lineWidth=4.5;
      ctx.beginPath();ctx.arc(dir*9,10,11,Math.PI*.95,Math.PI*1.9,dir<0);ctx.stroke();
      ctx.strokeStyle='#d9e0ec';ctx.lineWidth=2.6;
      ctx.beginPath();ctx.arc(dir*9,10,11,Math.PI*.95,Math.PI*1.9,dir<0);ctx.stroke();
      ctx.strokeStyle='#ffffff';ctx.lineWidth=.8;
      ctx.beginPath();ctx.arc(dir*9,10,9.6,Math.PI*1.2,Math.PI*1.6,dir<0);ctx.stroke();
    }
    ctx.restore();
  }
  function drawArms(pts) {
    if(!pts[1] || b.arms<=0) return;
    const s=pts[1], h=pts[0], dir=h.x>=s.x?1:-1, a=b.arms;
    const hm=b.hammer, sk=b.sickle;
    // Hammer: raised overhead, then smashed onto its mark.
    let hx=s.x+dir*16*a, hy=s.y+12*a, raise=0;
    if(b.mode==='hammer' && hm.mark!=null) {
      if(!hm.done) {hx=lerp(hx,hm.mark,.4);hy=s.y-14;raise=Math.PI*.95*hm.raise*dir;}
      else {hx=hm.mark;hy=GROUND_BASE-30;raise=0;}
    } else if(b.mode==='hammer') {hy=s.y-8*hm.raise;raise=Math.PI*.8*hm.raise*dir;}
    arm(s.x-dir*3,s.y+2,hx,hy,dir,'hammer',raise);
    // Sickle: tucked in, then thrust forward at shoulder height.
    let kx=s.x-dir*14*a, ky=s.y+10*a, kr=0;
    if(b.mode==='sweep') {
      const out=sk.out;
      kx=lerp(kx,b.H.x+sk.dir*16,out);ky=lerp(ky,GROUND_BASE-40,out);kr=lerp(0,-sk.dir*Math.PI*.5,out);
    }
    arm(s.x+dir*3,s.y+2,kx,ky,sk.dir||dir,'sickle',kr);
  }
  function drawCreature() {
    const pts=b.points;
    if(!pts.length) return;
    // Tail first so the capo's head ends up on top.
    ctx.save();
    if(b.hurt>0) ctx.filter='brightness(1.5)';
    for(let i=Math.min(b.count,pts.length-1);i>=1;i--) {
      const pt=pts[i];
      ball(pt.x,pt.y,SEG,pt.ang,i,b.glow[i]);
    }
    if(b.stage!=='dying' || !b.dead) {
      drawArms(pts);
      head(pts[0].x,pts[0].y,pts[1]&&pts[0].x<pts[1].x?-1:1);
    }
    ctx.restore();
  }
  function drawSegment(en) {
    // Draw the whole creature once, on the first segment in the list.
    if(!b || en!==State.entities.find(e=>e.kurve)) return;
    // Hammer target and sickle height warnings sit under the body.
    if(b.mode==='hammer' && b.hammer.mark!=null && !b.hammer.done) {
      const m=b.hammer.mark, on=Math.floor(b.t*12)%2;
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
      const c=b.capo;
      ctx.save();ctx.translate(mid(c),c.y+18);ctx.rotate(c.t*8);
      disc(0,0,HEAD,'#262a36');ctx.fillStyle=blue;ctx.fillRect(-8,-HEAD,16,6);
      ctx.restore();
    } else if(b.capo && b.capo.state==='fall') {
      drawFan(b.capo,capoLook,false);
    }
    for(const f of b.fans) {
      if(f.state==='stand') drawFan(f,fanLook,Math.sin(b.t*5.6+f.hop*6.28)>.3);
      else if(f.state==='leap') {
        if(f.curl<1) {ctx.save();ctx.globalAlpha=1-f.curl;drawFan(f,fanLook,true);ctx.restore();}
        if(f.curl>0) {ctx.save();ctx.globalAlpha=f.curl;ball(mid(f),f.y+f.h/2,SEG,f.t*12,f.i+1,0);ctx.restore();}
      }
    }
    if(b.stage==='form'||b.stage==='fight'||b.stage==='dying') drawCreature();
    // Dropped fans tumble off and run for the exit.
    for(const d of b.dropouts) {
      const f={x:d.x-9,y:d.y-34,w:18,h:34,facing:Math.sign(d.vx),alive:true,vx:d.run?d.vx:0,
        walkPhase:d.t*14,hurtT:0,action:null,i:d.i};
      if(!d.run) {ctx.save();ball(d.x,d.y-10,SEG,d.t*10,d.i,0);ctx.restore();}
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
  function foreground() {}
  function hud() {
    if(!b) return;
    const box=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
    if(b.stage==='fight'||b.stage==='dying') {
      box(100,44,270,12,'#080e23ee');box(100,44,2,12,blue);
      ctx.fillStyle=white;ctx.font='bold 7px monospace';ctx.textAlign='left';ctx.textBaseline='alphabetic';
      ctx.fillText('DIE KURVE',105,52.5);
      box(158,47,206,5,'#2a3550');
      box(158,47,206*clamp(b.hp/b.maxHp,0,1),5,hard()?'#ff7a3a':'#5d8ff0');
      for(let i=1;i<6;i++) box(158+206*i/6,47,1,5,"#080e23");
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
