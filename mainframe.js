// TOO BIG TO FAIL. At the end of the Limmat, by the Platzspitz, a legacy
// Credit Suisse mainframe hangs from THE CLOUD by three cables and flies
// down the river. It fires office chairs from its launcher slot (MOVE!),
// carries a desk over the hero and drops it (MOVE!, then JUMP! over the
// splash waves), swoops low across the water (DUCK!) and, after every round,
// crashes into a blue screen: it sinks into the river to reboot and takes
// extra damage until it comes back up. Its armour soaks up 40% of every
// other hit.
const Mainframe=(()=>{
  // The art is drawn at 80% so THE CLOUD fits on screen above it.
  const SCALE=.8, CLOUD_SCALE=.8;
  const BODY={w:60*SCALE,h:78*SCALE};
  const ROOF=84*SCALE;               // cable ports on the roof, above the base
  const CLOUD_Y=64;                  // where THE CLOUD hangs when it can
  // Heights of the cabinet's underside: cruising, carrying a desk, swooping,
  // and sunk into the river while it reboots.
  const ALT={hover:158,high:118,low:150,sunk:184};
  const PORTS=[-13,0,13];
  const WAVE_RISE=.35;               // seconds a splash wave builds before it rolls
  let b=null;
  const mid=e=>e.x+e.w/2;
  const lerp=(a,c,t)=>a+(c-a)*t;
  const ease=t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;

  function begin(left) {
    const hp=Math.round(230*difficultyConfig().bossHp);
    b={stage:'arrive',t:0,st:0,hp,maxHp:hp,left,angry:false,
      x:left+W+110,y:30,from:null,to:null,cloud:{x:left+W+140,y:-40},
      mode:null,modeT:0,len:0,queue:[],side:1,hatch:0,cue:null,cueT:0,
      props:[],waves:[],marks:[],hurt:0,fall:null,snapped:false,done:false};
    b.entity={type:'enemy',kind:'mainframe',mainframe:true,limmat:true,boss:true,x:0,y:0,w:BODY.w,h:BODY.h,
      alive:true,hp:9999,maxHp:9999,protected:true,action:'boss',onGround:false,facing:-1,score:0,hurtT:0};
    place();
    State.entities.push(b.entity);
    caption('THE CLOUD: Legacy-System online. Ihri Rösti werdet migriert.', 'MAINFRAME', 2.6);
    State.hudBanner='BOSS · TOO BIG TO FAIL';State.bannerTimer=2.4;
    AudioFX.alarm();
    return b;
  }
  const fighting=()=>!!b && b.stage==='fight';
  const defeated=()=>!!b && b.done;
  const screenX=x=>x-b.left;
  const spot=side=>b.left+(side>0?292:92);

  // -- Plan -------------------------------------------------------------------
  function plan() {
    return b.angry
      ? ['chairs','swoop','desk','reboot','swoop','chairs','hover']
      : ['chairs','desk','swoop','reboot','hover'];
  }
  function next() {
    if(!b.queue.length) b.queue=plan();
    setMode(b.queue.shift());
  }
  function setMode(m) {
    const cfg=difficultyConfig(), p=State.player;
    b.mode=m;b.modeT=0;b.cue=null;
    b.from={x:b.x,y:b.y};
    if(m==='hover') {
      b.side=p && mid(p)>b.left+W/2 ? -1 : 1;
      b.to={x:spot(b.side),y:ALT.hover};
      b.len=b.angry?.8:1.2;
    } else if(m==='chairs') {
      b.len=(b.angry?2.5:2)*cfg.fireDelay;
      b.fired=0;b.count=b.angry?5:3;
      b.cue={text:'MOVE!',color:'#ff6ad5'};b.cueT=1;
      AudioFX.ui();
    } else if(m==='desk') {
      b.drops=b.angry?2:1;b.dropped=0;
      b.len=(1.6+(b.drops-1)*1.25)*cfg.fireDelay+.9;
      b.cue={text:'MOVE!',color:'#ff6ad5'};b.cueT=1.2;
    } else if(m==='swoop') {
      const side=b.x>b.left+W/2?1:-1;
      b.side=-side;
      b.to={x:spot(-side),y:ALT.low};
      b.len=(b.angry?1.75:2.1)*cfg.fireDelay;
      b.cue={text:'DUCK!',color:'#ff6a6a'};b.cueT=b.len*.55;
      AudioFX.alarm();
    } else if(m==='reboot') {
      b.len=b.angry?2.2:2.7;
      b.cue={text:'ATTACK!',color:'#ffd24a'};b.cueT=b.len-.4;
      caption('FATAL ERROR. Neustart... bitte warten.', 'MAINFRAME', 1.6);
    }
  }

  // -- Moves ---------------------------------------------------------------
  // Changing sides it arcs up and over the river, clear of the hero's head.
  function hover(t) {
    const crossing=Math.abs(b.to.x-b.from.x)>100;
    b.x=lerp(b.from.x,b.to.x,ease(t));
    b.y=lerp(b.from.y,b.to.y,ease(t))+Math.sin(b.t*2.4)*2-(crossing?Math.sin(t*Math.PI)*48:0);
  }
  function chairs(dt) {
    const p=State.player;
    b.hatch=Math.min(1,b.hatch+dt*4);
    b.y=ALT.hover+Math.sin(b.t*2.4)*2;
    const gap=.34*difficultyConfig().fireDelay;
    if(b.modeT>.45+b.fired*gap && b.fired<b.count && p) {
      // A fan of chairs around where the hero was when the volley began;
      // the first lands right there. All the marks show at once.
      if(!b.fired) {
        const offsets=[0,-38,38,-76,76];
        b.fan=offsets.slice(0,b.count).map(o=>clamp(mid(p)+o,b.left+16,b.left+W-16));
        b.fan.forEach((x,i)=>b.marks.push({x,t:.95+i*gap}));
      }
      launch('chair',b.fan[b.fired],.95);
      b.fired++;
    }
  }
  function desk(dt) {
    const p=State.player, cfg=difficultyConfig();
    const t0=b.dropped*1.25*cfg.fireDelay;
    const local=b.modeT-t0;
    if(b.dropped<b.drops && p) {
      // Climb and track the hero, then hold still over the mark and let go.
      const track=1.05*cfg.fireDelay;
      if(local<track) {
        b.x+=clamp(mid(p)-b.x,-150*dt,150*dt);
        b.y+=clamp(ALT.high-b.y,-120*dt,120*dt);
        b.mark=clamp(b.x,b.left+20,b.left+W-20);
      } else if(local>=track+.45*cfg.fireDelay) {
        b.props.push({kind:'desk',x:b.x,y:b.y-5,vy:0,spin:0,landed:false,t:0,mark:b.x});
        b.dropped++;b.mark=null;
        AudioFX.slash();
      }
      b.hatch=Math.min(1,b.hatch+dt*4);
    } else {
      b.hatch=Math.max(0,b.hatch-dt*3);
      b.y+=clamp(ALT.hover-b.y,-80*dt,80*dt);
    }
  }
  function swoop(t) {
    // Drop low on this side (the thrusters flare: the tell), cross the
    // river at head height, climb back up on the far side.
    const dive=.35, cross=.8;
    if(t<dive) b.y=lerp(b.from.y,ALT.low,ease(t/dive));
    else if(t<cross) b.x=lerp(b.from.x,b.to.x,ease((t-dive)/(cross-dive)));
    else b.y=lerp(ALT.low,ALT.hover,ease((t-cross)/(1-cross)));
  }
  function reboot(t) {
    const sink=Math.min(1,t/.15), rise=Math.max(0,(t-.85)/.15);
    b.y=lerp(b.from.y,ALT.sunk,ease(sink))-(ALT.sunk-ALT.hover)*ease(rise);
    if(t>.15 && !b.splashed) {
      b.splashed=true;
      splash(b.x,40,1.2);
      State.shake=Math.max(State.shake,5);AudioFX.explode(.9);
    }
  }
  function fight(dt) {
    b.modeT+=dt;
    const t=Math.min(1,b.modeT/Math.max(.001,b.len));
    if(b.mode==='hover') hover(t);
    else if(b.mode==='chairs') chairs(dt);
    else if(b.mode==='desk') desk(dt);
    else if(b.mode==='swoop') swoop(t);
    else if(b.mode==='reboot') reboot(t);
    if(b.mode!=='chairs' && b.mode!=='desk') b.hatch=Math.max(0,b.hatch-dt*3);
    if(t>=1) {
      b.splashed=false;
      next();
    }
    contact();
  }
  function launch(kind,mark,life) {
    const x=b.x, y=b.y-12*SCALE;
    b.props.push({kind,x0:x,y0:y,x,y,mark,t:0,life,spin:(mark<x?-1:1)*(8+Math.random()*4),landed:false});
    AudioFX.shoot();
    burst(x,y,4,'#ffe08a');
  }
  function splash(x,width,power) {
    for(let i=0;i<14*power;i++) {
      State.particles.push({x:x+rand(-width/2,width/2),y:GROUND_BASE+4,vx:rand(-1.4,1.4),vy:-rand(1.4,3.6)*power,
        gravity:.14,t:rand(.4,.8),col:i%3?'#bcd2ff':'#f4f6ff',s:i%2?2:3});
    }
  }

  // -- Props ---------------------------------------------------------------
  // Chairs fly in arcs to their marks; desks drop straight down. Both hit
  // the river with a splash, desks also send a wave each way (JUMP!).
  function props(dt) {
    const p=State.player;
    for(const c of b.props) {
      c.t+=dt;
      if(c.landed) continue;
      if(c.kind==='chair') {
        const k=Math.min(1,c.t/c.life);
        c.x=lerp(c.x0,c.mark,k);
        c.y=lerp(c.y0,GROUND_BASE-4,k)-Math.sin(k*Math.PI)*70;
        if(k>=1) land(c,p,14,.8);
      } else {
        c.vy+=520*dt;c.y+=c.vy*dt;
        if(c.y>=GROUND_BASE-6) land(c,p,22,1.3);
      }
    }
    b.props=b.props.filter(c=>!c.landed || c.t<c.sink+1.4);
    for(const m of b.marks) m.t-=dt;
    b.marks=b.marks.filter(m=>m.t>0);
    for(const w of b.waves) {
      w.t+=dt;
      // A wave rises where the desk went in, then rolls away (JUMP!).
      if(w.t<WAVE_RISE) continue;
      w.x+=w.dir*w.speed*dt;
      if(!w.hit && p?.alive) {
        const box={x:w.x-7,y:GROUND_BASE-11,w:14,h:13};
        if(aabb(box,p)) {w.hit=true;damagePlayer(1);}
        else if(!p.onGround && Math.abs(mid(p)-w.x)<10) {w.hit=true;Night.dodge(null,p);}
      }
    }
    b.waves=b.waves.filter(w=>w.t<2.4+WAVE_RISE && w.x>b.left-20 && w.x<b.left+W+20);
  }
  function land(c,p,reach,power) {
    c.landed=true;c.sink=c.t;c.y=GROUND_BASE-4;
    splash(c.kind==='desk'?c.x:c.mark,c.kind==='desk'?30:16,power);
    AudioFX.dent();
    const x=c.kind==='desk'?c.x:c.mark;
    if(c.kind==='desk') {
      State.shake=Math.max(State.shake,4);
      for(const dir of [-1,1]) b.waves.push({x:x+dir*14,dir,speed:150*difficultyConfig().enemySpeed,t:0,hit:false});
      b.cue={text:'JUMP!',color:'#5aeaff'};b.cueT=.9;
    }
    if(!p?.alive) return;
    if(Math.abs(mid(p)-x)<reach && p.y+p.h>GROUND_BASE-18) damagePlayer(1);
    else if(Math.abs(mid(p)-x)<reach+18) Night.dodge(null,p);
  }
  // The swoop hurts. Otherwise the cabinet just shoulders the hero aside.
  function contact() {
    const p=State.player;
    if(!p?.alive || b.mode==='reboot') return;
    const e=b.entity;
    if(!aabb({x:e.x+4,y:e.y+4,w:e.w-8,h:e.h-6},{x:p.x+3,y:p.y+2,w:p.w-6,h:p.h-2})) return;
    if(b.mode==='swoop') {if(p.invuln<=0) damagePlayer(1);return;}
    const dx=mid(p)-b.x, side=Math.sign(dx)||1;
    const push=e.w/2+p.w/2-4-Math.abs(dx);
    if(push>0) p.x=clamp(p.x+side*Math.min(push,3),b.left+4,b.left+W-4-p.w);
  }

  // -- Life and death --------------------------------------------------------
  function arrive(dt) {
    b.st+=dt;
    const t=Math.min(1,b.st/2.6);
    b.x=lerp(b.left+W+110,spot(1),ease(t));
    b.y=lerp(30,ALT.hover,ease(t));
    if(t>=1) {
      b.stage='fight';b.entity.protected=false;
      b.side=1;
      next();
    }
  }
  function die() {
    b.stage='dying';b.st=0;b.cue=null;b.mode=null;
    b.entity.protected=true;
    b.entity.alive=false;b.entity.deadT=99;
    State.kills++;
    caption('ERROR... Bailout... nöd... verfüegbar...', 'MAINFRAME', 2);
    Night.finisher(b.entity);
  }
  function dying(dt) {
    b.st+=dt;
    // Sparks and blasts all over the cabinet, then the cables snap and it
    // falls into the Limmat. THE CLOUD drifts away.
    if(Math.floor(b.st*7)!==Math.floor((b.st-dt)*7) && b.st<1.6) {
      explosionBurst(b.x+rand(-22,22),b.y-rand(8,58),.7,'#ffd24a');
      AudioFX.explode(.6);
    }
    if(b.st>1.1 && !b.snapped) {
      b.snapped=true;b.fall={vy:-30};
      burst(b.x,b.y-ROOF,12,'#7cf0ff');
      AudioFX.explode(1.2);State.shake=8;
    }
    if(b.fall) {
      b.fall.vy+=380*dt;b.y+=b.fall.vy*dt;
      if(b.y>=ALT.sunk+40 && !b.fall.splashed) {
        b.fall.splashed=true;
        splash(b.x,70,2);
        State.shake=10;AudioFX.explode(1.5);
        addScore(5000);
        floatText(b.x-44,GROUND_BASE-60,'TOO BIG TO FAIL  +5000','#ffd24a');
      }
    }
    if(b.snapped) b.cloud.y-=40*dt;
    if(b.st>3.4) b.done=true;
  }
  function tick(dt) {
    if(!b) return;
    b.t+=dt;
    b.hurt=Math.max(0,b.hurt-dt);
    b.cueT=Math.max(0,b.cueT-dt);
    if(b.stage==='arrive') arrive(dt);
    else if(b.stage==='fight') fight(dt);
    else if(b.stage==='dying') dying(dt);
    if(!b.snapped) {
      // THE CLOUD lags behind the mainframe and the cables take the strain.
      b.cloud.x+=(b.x-b.cloud.x)*Math.min(1,dt*1.6);
      const aim=Math.min(CLOUD_Y,b.y-ROOF-22)+Math.sin(b.t*.9)*2;
      b.cloud.y+=(aim-b.cloud.y)*Math.min(1,dt*2);
    }
    props(dt);
    place();
  }
  function place() {
    const e=b.entity;
    e.x=b.x-BODY.w/2;e.y=b.y-BODY.h;
  }
  function update(e) {
    // It flies as one in tick(). Ignore knockback.
    e.shove=null;
  }
  function hit(en,dmg,srcX) {
    if(!b || en.protected || b.stage!=='fight') {
      burst(mid(en),en.y+en.h/2,3,'#cfd8ec');
      return;
    }
    const crit=b.mode==='reboot', amount=dmg*(crit?1.5:.6);
    b.hp=Math.max(0,b.hp-amount);
    en.hurtT=.12;b.hurt=.1;
    impactBurst(clamp(srcX??mid(en),en.x+6,en.x+en.w-6),en.y+en.h*.55,Math.min(1.3,.6+amount*.2),crit?'#7cf0ff':'#ffd24a');
    if(crit && Math.random()<.2) floatText(mid(en)-12,en.y-6,'CRIT!','#7cf0ff');
    State.score+=Math.round(amount*12);
    if(!b.angry && b.hp<=b.maxHp*.5) {
      b.angry=true;b.queue=[];
      State.hudBanner='BOSS PHASE 2';State.bannerTimer=1.2;
      caption('ERROR 500: Kunde nöd gfunde. Alles muss weg!', 'MAINFRAME', 1.8);
    }
    if(b.hp<=0) die();
  }

  // -- Art ---------------------------------------------------------------------
  function face() {
    if(b.stage==='dying' || b.mode==='reboot') return 'mf_bsod';
    return b.angry || b.mode==='swoop' || b.mode==='desk' ? 'mf_angry' : 'mf_calm';
  }
  function drawCables() {
    const c=b.cloud;
    for(let i=0;i<PORTS.length;i++) {
      const x1=c.x+PORTS[i]*CLOUD_SCALE, y1=c.y+4*CLOUD_SCALE, x2=b.x+PORTS[i]*SCALE, y2=b.y-ROOF;
      if(b.snapped) {
        // Torn ends whip about under the cloud and on the cabinet's roof.
        const w=Math.sin(b.t*9+i)*6;
        LimmatArt.limb('cable',x1,y1,x1+w,y1+16,20);
        LimmatArt.limb('cable',x2,y2,x2-w,y2-10,20);
        continue;
      }
      const sag=Math.min(10,Math.abs(y2-y1)*.08);
      const mx=(x1+x2)/2+Math.sin(b.t*1.4+i)*2, my=(y1+y2)/2+sag;
      LimmatArt.limb('cable',x1,y1,mx,my,20);
      LimmatArt.limb('cable',mx,my,x2,y2,20);
      LimmatArt.part('plug',x2,y2,0,SCALE,SCALE);
    }
  }
  function drawThrusters() {
    const flare=b.mode==='swoop' && b.modeT<.4*b.len ? 1.8 : b.mode==='reboot' ? 0 : 1;
    if(!flare) return;
    ctx.save();ctx.globalCompositeOperation='lighter';
    for(const sx of [-35*SCALE,35*SCALE]) {
      const x=b.x+sx, y=b.y+2, len=(6+Math.sin(b.t*40+sx)*2)*flare;
      ctx.fillStyle='#5aeaff88';ctx.fillRect(x-3,y,6,len);
      ctx.fillStyle='#e9fdffcc';ctx.fillRect(x-1.5,y,3,len*.6);
    }
    ctx.restore();
  }
  function drawBody() {
    const x=b.x, y=b.y;
    if(b.hurt>.04) ctx.filter='brightness(1.9)';
    const k=SCALE, at=(name,dx,dy,rot=0)=>LimmatArt.part(name,x+dx*k,y+dy*k,rot,k,k);
    at('mf_body',0,0);
    at(face(),0,-56.5);
    // The tape reels spin, faster when it is angry.
    const spin=b.t*(b.angry?9:4)*(b.stage==='dying'?0:1);
    at('mf_reel',-12,-32,spin);
    at('mf_reel',12,-32,-spin);
    at('mf_hatch',0,-12+b.hatch*5.5);
    ctx.filter='none';
    if(b.mode==='reboot') {
      ctx.fillStyle='#e9f2ff';ctx.font='bold 5px monospace';ctx.textAlign='center';
      ctx.fillText('REBOOTING'+'...'.slice(0,1+Math.floor(b.t*3)%3),x,y-ROOF-6);
      ctx.textAlign='left';
    }
  }
  function drawProps() {
    for(const c of b.props) {
      const sinkY=c.landed ? Math.min(14,(c.t-c.sink)*10) : 0;
      ctx.save();
      if(c.landed) {ctx.beginPath();ctx.rect(c.x-30,0,60,GROUND_BASE+5);ctx.clip();}
      if(c.kind==='chair') LimmatArt.part('cs_chair',c.x,c.y+sinkY-4,c.landed?.3:c.t*c.spin,.9,.9);
      else LimmatArt.part('cs_desk',c.x,c.y+sinkY-6,c.landed?-.12:Math.sin(c.t*6)*.12,.9,.9);
      ctx.restore();
    }
  }
  function drawMarks() {
    ctx.fillStyle='#ff6ad5';
    const pulse=Math.floor(b.t*10)%2;
    for(const m of b.marks) {
      for(const side of [-1,1]) ctx.fillRect(m.x+side*14-1,GROUND_BASE-3,2,5);
      if(pulse) ctx.fillRect(m.x-8,GROUND_BASE+1,16,1);
    }
    if(b.mark!=null && b.mode==='desk') {
      ctx.fillStyle=pulse?'#ff6ad5':'#ffd24a';
      for(const side of [-1,1]) ctx.fillRect(b.mark+side*20-1,GROUND_BASE-4,2,6);
      ctx.fillRect(b.mark-1,GROUND_BASE-1,2,2);
    }
  }
  // A curling wave: foam crest over a blue body, leaning the way it runs.
  function drawWaves() {
    for(const w of b.waves) {
      const x=Math.round(w.x), lean=w.dir*3, a=clamp(2.4+WAVE_RISE-w.t,0,1);
      const rise=clamp(w.t/WAVE_RISE,.2,1);
      ctx.save();
      ctx.translate(x,GROUND_BASE+5);ctx.scale(1,rise);ctx.translate(-x,-(GROUND_BASE+5));
      ctx.globalAlpha=a;
      ctx.fillStyle='#2b3f9a';ctx.beginPath();
      ctx.moveTo(x-9,GROUND_BASE+5);ctx.quadraticCurveTo(x-4+lean,GROUND_BASE-14,x+lean+6,GROUND_BASE-8);
      ctx.lineTo(x+9,GROUND_BASE+5);ctx.closePath();ctx.fill();
      ctx.fillStyle='#dfe8ff';ctx.fillRect(x-4+lean,GROUND_BASE-12,7,2);
      ctx.fillRect(x+lean+3,GROUND_BASE-10,3,3);
      ctx.fillStyle='#9fb8ff';ctx.fillRect(x-8,GROUND_BASE+2,16,1);
      ctx.restore();
    }
  }
  function drawActor(en) {
    if(!b || en!==b.entity) return true;
    LimmatArt.part('cloud',b.cloud.x,b.cloud.y,0,CLOUD_SCALE,CLOUD_SCALE);
    drawCables();
    if(b.y<ALT.sunk+60) {
      ctx.save();
      // Below the waterline only a dark shape shows.
      ctx.beginPath();ctx.rect(b.x-50,-40,100,GROUND_BASE+6+40);ctx.clip();
      drawThrusters();
      drawBody();
      ctx.restore();
      if(b.y>GROUND_BASE+2) {
        ctx.fillStyle='#dfe8ff';
        for(let i=-3;i<=3;i++) ctx.fillRect(b.x+i*9-3+Math.sin(b.t*8+i)*2,GROUND_BASE+5,6,1);
      }
    }
    drawMarks();
    drawProps();
    drawWaves();
    return true;
  }
  function hud() {
    if(!b) return;
    const box=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
    if(b.stage==='fight'||b.stage==='dying') {
      box(100,41,270,9,'#080e23ee');box(100,41,2,9,'#ff3a3a');
      ctx.fillStyle='#f4f6ff';ctx.font='bold 6px monospace';ctx.textAlign='left';ctx.textBaseline='alphabetic';
      ctx.fillText('MAINFRAME',105,47.6);
      box(158,43,206,4,'#2a3550');
      box(158,43,206*clamp(b.hp/b.maxHp,0,1),4,b.angry?'#ff5a3a':'#5aeaff');
      for(let i=1;i<6;i++) box(158+206*i/6,43,1,4,'#080e23');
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
    return b ? {stage:b.stage,mode:b.mode,hp:b.hp,maxHp:b.maxHp,angry:b.angry,x:b.x,y:b.y,
      bottom:b.y,mark:b.mark??null,marks:b.marks.map(m=>m.x),waves:b.waves.map(w=>({x:w.x,dir:w.dir,rolling:w.t>=WAVE_RISE})),
      props:b.props.filter(c=>!c.landed).map(c=>({kind:c.kind,x:c.x,y:c.y,mark:c.mark})),done:b.done} : null;
  }
  return {begin,tick,update,hit,drawActor,hud,status,fighting,defeated,reset(){b=null;},ALT};
})();
