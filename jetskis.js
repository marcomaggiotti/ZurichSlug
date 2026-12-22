// The jet-ski riders of the Limmat, from the hand-drawn sheets: the four
// friends (SkiArt) and the UBS banker (BankerArt), cut and lined up by
// tools/cut-jetskis.py, which prints the two tables. Frames are named
// <who>_<animation><n>, face right and are anchored under the rider's seat
// on the water line. Mirrored to face left, the banker's sticker would read
// "SBU": each of his frames has a patch (<frame>_ubs) drawn over it then.
const SkiArt=spriteAtlas('assets/jetski-heroes.png',
  {"lucky_idle0":[1382,262,88,76,36.3,75.0],"lucky_idle1":[1112,94,86,82,33.3,81.0],"lucky_idle2":[715,0,86,86,33.3,82.0],"lucky_drive0":[1880,179,109,78,58.3,70.0],"lucky_drive1":[1470,179,98,79,46.3,71.0],"lucky_drive2":[802,0,98,86,47.3,78.0],"lucky_drive3":[1160,0,101,85,47.3,76.0],"lucky_punch0":[937,179,94,80,41.3,75.0],"lucky_punch1":[1032,179,80,80,29.3,74.0],"lucky_punch2":[1914,0,78,84,30.3,80.0],"lucky_punch3":[0,94,82,84,27.3,82.0],"lucky_kick0":[0,262,99,78,46.3,70.0],"lucky_kick1":[1471,262,82,76,32.3,71.0],"lucky_kick2":[754,94,64,83,20.3,78.0],"lucky_kick3":[819,94,64,83,27.3,77.0],"lucky_hit0":[84,179,85,81,36.3,72.0],"lucky_hit1":[1262,0,71,85,22.3,77.0],"lucky_hit2":[1113,179,72,80,26.3,72.0],"lucky_knockdown0":[1186,179,97,80,45.3,47.0],"lucky_knockdown1":[0,417,93,62,41.3,47.0],"lucky_knockdown2":[1248,341,116,66,64.3,49.0],"lucky_getup0":[747,341,77,69,30.3,59.0],"lucky_dodge0":[170,179,142,81,95.3,70.0],"lucky_dodge1":[913,341,94,68,44.3,59.0],"lucky_defeat0":[825,341,87,69,36.3,55.0],"lucky_defeat1":[100,262,83,78,33.3,75.0],"lucky_defeat2":[184,262,86,78,38.3,66.0],"uli_idle0":[1554,262,89,76,38.5,75.0],"uli_idle1":[313,179,84,81,33.5,81.0],"uli_idle2":[398,179,88,81,37.5,81.0],"uli_drive0":[609,262,109,77,59.5,75.0],"uli_drive1":[271,262,97,78,50.5,73.0],"uli_drive2":[1334,0,99,85,50.5,77.0],"uli_drive3":[1434,0,101,85,48.5,77.0],"uli_punch0":[0,341,94,75,39.5,74.0],"uli_punch1":[719,262,84,77,31.5,75.0],"uli_punch2":[884,94,76,83,28.5,82.0],"uli_punch3":[1199,94,81,82,27.5,81.0],"uli_kick0":[1644,262,102,76,49.5,73.0],"uli_kick1":[95,341,76,75,28.5,75.0],"uli_kick2":[961,94,64,83,17.5,82.0],"uli_kick3":[1281,94,63,82,25.5,74.0],"uli_hit0":[1345,94,86,82,37.5,77.0],"uli_hit1":[1432,94,72,82,29.5,80.0],"uli_hit2":[1569,179,72,79,24.5,77.0],"uli_knockdown0":[1642,179,94,79,46.5,56.0],"uli_knockdown1":[94,417,93,62,40.5,50.0],"uli_knockdown2":[1640,341,116,64,69.5,48.0],"uli_getup0":[358,417,71,48,39.9,45.0],"uli_getup1":[1008,341,76,68,32.5,60.0],"uli_getup2":[83,94,84,84,36.5,78.0],"uli_getup3":[168,94,86,84,35.5,76.0],"uli_dodge0":[1505,94,141,82,96.5,74.0],"uli_dodge1":[1365,341,91,66,43.5,64.0],"uli_defeat0":[1160,341,87,67,39.5,55.0],"uli_defeat1":[1747,262,84,76,37.5,73.0],"uli_defeat2":[804,262,84,77,42.5,67.0],"marco_idle0":[443,341,91,73,40.2,72.0],"marco_idle1":[255,94,89,84,39.2,83.0],"marco_idle2":[1536,0,90,85,38.2,84.0],"marco_drive0":[889,262,109,77,59.2,69.0],"marco_drive1":[999,262,100,77,47.2,66.0],"marco_drive2":[296,0,98,89,49.2,80.0],"marco_drive3":[901,0,101,86,48.2,75.0],"marco_punch0":[1100,262,94,77,42.2,71.0],"marco_punch1":[487,179,83,81,33.2,76.0],"marco_punch2":[1627,0,76,85,30.2,83.0],"marco_punch3":[345,94,83,84,31.2,81.0],"marco_kick0":[172,341,99,75,49.2,68.0],"marco_kick1":[272,341,83,75,38.2,72.0],"marco_kick2":[1647,94,67,82,24.2,76.0],"marco_kick3":[571,179,63,81,23.2,75.0],"marco_hit0":[369,262,83,78,38.2,73.0],"marco_hit1":[1715,94,73,82,30.2,78.0],"marco_hit2":[453,262,73,78,27.2,74.0],"marco_knockdown0":[1195,262,96,77,45.2,45.0],"marco_knockdown1":[188,417,94,62,42.2,48.0],"marco_knockdown2":[1849,341,116,63,65.2,43.0],"marco_getup0":[1789,94,85,82,37.2,78.0],"marco_getup1":[429,94,85,84,35.2,78.0],"marco_dodge0":[1737,179,142,79,96.2,68.0],"marco_dodge1":[1757,341,91,64,38.2,57.0],"marco_defeat0":[1457,341,88,66,44.2,51.0],"marco_defeat1":[1832,262,83,76,36.2,72.0],"marco_defeat2":[1916,262,84,76,36.2,65.0],"bibi_idle0":[1292,262,89,77,39.1,76.0],"bibi_idle1":[515,94,87,84,37.1,84.0],"bibi_idle2":[1003,0,90,86,39.1,85.0],"bibi_drive0":[635,179,106,81,56.1,76.0],"bibi_drive1":[1284,179,99,80,48.1,71.0],"bibi_drive2":[0,0,103,93,55.1,87.0],"bibi_drive3":[104,0,104,91,50.1,83.0],"bibi_punch0":[742,179,92,81,41.1,77.0],"bibi_punch1":[1384,179,85,80,34.1,76.0],"bibi_punch2":[471,0,74,87,29.1,85.0],"bibi_punch3":[546,0,85,87,32.1,84.0],"bibi_kick0":[835,179,101,81,52.1,77.0],"bibi_kick1":[527,262,81,78,35.1,76.0],"bibi_kick2":[1094,0,65,86,22.1,84.0],"bibi_kick3":[603,94,65,84,26.1,83.0],"bibi_hit0":[632,0,82,87,35.1,83.0],"bibi_hit1":[1704,0,71,85,26.1,81.0],"bibi_hit2":[395,0,75,89,26.1,85.0],"bibi_knockdown0":[1875,94,99,82,49.1,49.0],"bibi_knockdown1":[1546,341,93,65,35.1,52.0],"bibi_knockdown2":[535,341,115,71,67.1,50.0],"bibi_getup0":[283,417,74,51,30.1,46.0],"bibi_getup1":[1085,341,74,68,29.1,63.0],"bibi_getup2":[669,94,84,84,37.1,80.0],"bibi_getup3":[209,0,86,90,37.1,84.0],"bibi_dodge0":[1776,0,137,85,95.1,77.0],"bibi_dodge1":[651,341,95,70,45.1,66.0],"bibi_defeat0":[356,341,86,74,42.1,59.0],"bibi_defeat1":[0,179,83,82,36.1,78.0],"bibi_defeat2":[1026,94,85,83,36.1,70.0]},
  1.75);
const BankerArt=spriteAtlas('assets/ubs-banker.png',
  {"banker_idle0":[231,0,100,73,45.4,72.1],"banker_idle1":[854,0,97,72,42.1,71.5],"banker_idle2":[332,0,92,73,38.8,72.1],"banker_idle3":[425,0,94,73,40.4,72.1],"banker_idle4":[520,0,91,73,38.8,72.6],"banker_idle5":[612,0,89,73,37.7,72.1],"banker_idle6":[702,0,81,73,41.0,72.6],"banker_walk0":[98,81,90,66,36.6,65.5],"banker_walk1":[577,81,90,65,37.1,64.9],"banker_walk2":[668,81,90,65,37.1,64.9],"banker_walk3":[759,81,90,65,37.1,64.4],"banker_walk4":[1045,81,90,64,36.0,63.3],"banker_walk5":[1136,81,91,64,36.6,63.3],"banker_walk6":[1228,81,99,64,37.1,63.3],"banker_run0":[1328,81,101,64,43.2,60.5],"banker_run1":[850,81,103,65,42.6,57.8],"banker_run2":[1430,81,105,64,42.1,58.9],"banker_run3":[1536,81,107,64,39.3,57.2],"banker_run4":[1644,81,106,64,37.7,57.8],"banker_run5":[1751,81,108,64,36.6,57.2],"banker_run6":[1860,81,115,63,38.2,53.4],"banker_shoot0":[1213,0,96,67,37.1,67.1],"banker_shoot1":[1310,0,95,67,37.1,67.1],"banker_shoot2":[1406,0,95,67,37.7,67.1],"banker_shoot3":[1502,0,95,67,36.6,66.6],"banker_shoot4":[1598,0,96,67,37.1,67.1],"banker_shoot5":[1695,0,99,67,37.7,67.1],"banker_shoot6":[1795,0,106,67,37.1,67.1],"banker_throw0":[189,81,95,66,56.9,61.6],"banker_throw1":[285,81,96,66,58.0,61.6],"banker_throw2":[1117,0,95,68,58.0,66.6],"banker_throw3":[1902,0,108,67,56.9,64.9],"banker_throw4":[382,81,108,66,53.6,64.4],"banker_throw5":[491,81,85,66,44.3,63.3],"banker_throw6":[0,81,97,67,56.4,64.4],"banker_hit0":[0,0,72,80,37.1,71.0],"banker_hit1":[73,0,84,79,43.7,71.5],"banker_hit2":[952,0,86,72,50.3,63.8],"banker_hit3":[954,81,90,65,55.8,57.2],"banker_hit4":[242,149,91,50,43.2,39.6],"banker_getup0":[493,149,96,42,54.7,41.2],"banker_getup1":[76,149,82,57,41.5,53.9],"banker_getup2":[1039,0,77,70,33.8,66.6],"banker_getup3":[158,0,72,75,30.0,67.7],"banker_defeat0":[784,0,69,73,37.7,63.8],"banker_defeat1":[159,149,82,56,42.1,50.1],"banker_defeat2":[0,149,75,59,38.8,56.1],"banker_defeat3":[707,149,78,33,36.6,33.6],"banker_defeat4":[430,149,62,45,28.2,43.5],"banker_wreck":[334,149,95,46,43.7,43.5],"banker_goldbar":[1004,149,32,20,16.2,10.2],"banker_flash":[861,149,40,25,19.8,12.7],"banker_smoke":[902,149,32,25,16.2,12.7],"banker_wake":[590,149,116,42,58.0,40.7],"banker_idle0_ubs":[162,209,42,10,11.3,21.5],"banker_idle1_ubs":[205,209,35,10,11.3,21.5],"banker_idle2_ubs":[241,209,35,10,11.3,21.5],"banker_idle3_ubs":[277,209,42,10,11.3,21.5],"banker_idle4_ubs":[320,209,42,10,11.3,21.5],"banker_idle5_ubs":[1723,149,41,11,11.3,22.0],"banker_idle6_ubs":[1765,149,32,11,10.2,22.0],"banker_walk0_ubs":[363,209,41,10,10.2,20.9],"banker_walk1_ubs":[405,209,41,10,10.2,20.9],"banker_walk2_ubs":[1798,149,40,11,9.1,20.9],"banker_walk3_ubs":[447,209,40,10,9.1,20.9],"banker_walk4_ubs":[488,209,40,10,9.1,20.9],"banker_walk5_ubs":[529,209,40,10,9.1,20.9],"banker_walk6_ubs":[1839,149,40,11,9.1,20.9],"banker_run0_ubs":[1528,149,36,12,6.9,19.2],"banker_run1_ubs":[1565,149,36,12,7.4,16.5],"banker_run2_ubs":[1491,149,36,13,8.0,18.7],"banker_run3_ubs":[1370,149,46,14,9.6,20.4],"banker_run4_ubs":[1417,149,36,14,9.6,19.2],"banker_run5_ubs":[1454,149,36,14,10.7,19.2],"banker_run6_ubs":[1037,149,87,20,58.0,15.4],"banker_shoot0_ubs":[1880,149,42,11,11.3,20.9],"banker_shoot1_ubs":[1923,149,42,11,10.7,20.9],"banker_shoot2_ubs":[1966,149,41,11,9.6,20.9],"banker_shoot3_ubs":[570,209,41,10,10.7,20.4],"banker_shoot4_ubs":[1602,149,41,12,10.2,20.9],"banker_shoot5_ubs":[0,209,41,11,10.2,20.9],"banker_shoot6_ubs":[1644,149,42,12,10.7,20.9],"banker_throw0_ubs":[612,209,41,10,31.6,16.0],"banker_throw1_ubs":[654,209,41,10,32.2,16.0],"banker_throw2_ubs":[42,209,41,11,32.2,19.2],"banker_throw3_ubs":[855,209,40,9,32.7,18.7],"banker_throw4_ubs":[84,209,40,11,32.2,19.2],"banker_throw5_ubs":[696,209,40,10,34.9,17.6],"banker_throw6_ubs":[737,209,40,10,34.4,18.2],"banker_hit0_ubs":[1125,149,37,18,28.9,25.9],"banker_hit1_ubs":[1209,149,28,15,17.3,24.2],"banker_hit2_ubs":[1238,149,39,15,27.8,21.5],"banker_hit3_ubs":[786,149,74,29,26.1,28.6],"banker_hit4_ubs":[935,149,68,24,40.4,20.4],"banker_getup0_ubs":[778,209,34,10,32.7,19.8],"banker_getup1_ubs":[1278,149,40,15,22.3,18.2],"banker_getup2_ubs":[813,209,41,10,9.6,22.6],"banker_getup3_ubs":[1687,149,35,12,8.5,24.2],"banker_defeat0_ubs":[1179,149,29,16,17.3,25.3],"banker_defeat2_ubs":[1163,149,15,18,23.9,26.4],"banker_defeat3_ubs":[1319,149,50,15,32.2,24.8],"banker_wreck_ubs":[125,209,36,11,32.2,23.1]},
  1.8);

// Which frame a rider shows, from what they are doing.
const Jetskis=(()=>{
  const SWING=.28;          // a punch or kick, start to finish
  const HURT=.4;            // the hit reaction
  const REMOUNT=.7;         // climbing back on after a lost life
  const BOOST=.35;          // the boost after a perfect dodge
  const DEATH=.75;          // falling off (the player's death timer)
  const FALL_OFF=[['knockdown',0],['knockdown',1],['defeat',1],['defeat',2]];
  const frameCache={};
  function frames(art,name) {
    return frameCache[name] || (frameCache[name]=art.frames(name));
  }
  // The frame k of the way (0..1) through a one-shot animation.
  function through(art,name,k) {
    const list=frames(art,name);
    return list[Math.min(list.length-1,Math.floor(clamp(k,0,.999)*list.length))];
  }
  function loop(art,name,fps,t) {
    const list=frames(art,name);
    return list[Math.floor(t*fps)%list.length];
  }
  function nth(art,name,i) {
    const list=frames(art,name);
    return list[Math.min(i,list.length-1)];
  }
  // A rider facing left is mirrored; the banker's sticker is patched back.
  function draw(art,name,x,foot,facing,tilt=0) {
    art.part(name,x,foot,tilt,facing<0?-1:1,1);
    if(facing<0 && art.has(name+'_ubs')) art.part(name+'_ubs',x,foot,tilt);
  }

  // -- The friends -------------------------------------------------------
  // Attacks are seen as they start: a ranged attack or a close punch is a
  // punch, a close kick or a special is a kick.
  const hero={t:0,swing:null,attackT:0,specialT:0,close:0,boost:0,remount:0,perfects:0};
  function reset() {
    Object.assign(hero,{t:0,swing:null,attackT:0,specialT:0,close:0,boost:0,remount:0,
      perfects:State.missionStats?.perfects||0});
  }
  function track(p,dt) {
    hero.t+=dt;
    hero.boost=Math.max(0,hero.boost-dt);
    hero.remount=Math.max(0,hero.remount-dt);
    if(hero.swing && (hero.swing.t+=dt)>=SWING) hero.swing=null;
    const close=Moves.closePose(p)?.frame||0;
    if(close && close!==hero.close) swing(close===2?'kick':'punch');
    if(p.attackT>hero.attackT+.001) swing('punch');
    if(p.specialT>0 && !(hero.specialT>0)) swing('kick');
    Object.assign(hero,{close,attackT:p.attackT,specialT:p.specialT});
    const perfects=State.missionStats.perfects;
    if(perfects>hero.perfects) hero.boost=BOOST;
    hero.perfects=perfects;
  }
  function swing(kind) {hero.swing={kind,t:0};}
  function remount() {hero.remount=REMOUNT;}
  function heroFrame(p) {
    const id=Crew.current().id, who=id+'_';
    if(!p.alive) {
      const [anim,i]=FALL_OFF[Math.min(FALL_OFF.length-1,Math.floor((1-p.deadTimer/DEATH)*FALL_OFF.length))];
      return nth(SkiArt,who+anim,i);
    }
    if(hero.remount>0) return through(SkiArt,who+'getup',1-hero.remount/REMOUNT);
    if(p.anim==='hurt' && p.animT<HURT) return through(SkiArt,who+'hit',p.animT/HURT);
    if(hero.boost>0) return nth(SkiArt,who+'dodge',0);
    if(hero.swing) return through(SkiArt,who+hero.swing.kind,hero.swing.t/SWING);
    if(p.crouch) return nth(SkiArt,who+'dodge',1);
    if(!p.onGround) return nth(SkiArt,who+'drive',1);
    if(Math.abs(p.vx)>.4) return loop(SkiArt,who+'drive',12,hero.t);
    return loop(SkiArt,who+'idle',5,hero.t);
  }
  // The friend on the jet-ski, bobbing on the water, nose up in a jump.
  function drawHero(p,foot) {
    const tilt=p.onGround ? 0 : clamp(-p.vy*.03,-.14,.14)*p.facing;
    ctx.save();
    if(p.alive && p.invuln>0 && Math.floor(p.invuln*14)%2===0) ctx.globalAlpha=.53;
    draw(SkiArt,heroFrame(p),p.x+p.w/2,foot,p.facing,tilt);
    ctx.restore();
  }

  // -- The UBS banker ----------------------------------------------------
  // The throw raises the bar over three frames, then lets it fly; the
  // pistol aims over two, flashes on every shot and comes back down.
  function bankerFrame(b,t) {
    const k=b.elapsed/Math.max(.001,b.duration);
    if(b.action==='stagger') {
      const reel=frames(BankerArt,'banker_hit').slice(2).concat(frames(BankerArt,'banker_getup'));
      return reel[Math.min(reel.length-1,Math.floor(k*reel.length))];
    }
    if(b.hurtT>.02) return nth(BankerArt,'banker_hit',b.hurtT>.07?0:1);
    switch(b.action) {
      case 'enter': case 'ram': return loop(BankerArt,'banker_run',14,t);
      case 'windup':
        if(b.attack==='gold') return nth(BankerArt,'banker_throw',Math.floor(k*3));
        if(b.attack==='pistol') return nth(BankerArt,'banker_shoot',k<.5?0:1);
        return loop(BankerArt,'banker_run',8,t);
      case 'fire': return nth(BankerArt,'banker_shoot',b.flash>0?2:3);
      case 'slap': return nth(BankerArt,'banker_throw',4);
      case 'recover':
        if(b.attack==='gold') return nth(BankerArt,'banker_throw',3+Math.floor(Math.min(1,b.elapsed/.4)*4));
        if(b.attack==='pistol') return nth(BankerArt,'banker_shoot',4+Math.floor(Math.min(1,b.elapsed/.36)*3));
    }
    return Math.abs(b.vx)>25 ? loop(BankerArt,'banker_walk',10,t) : loop(BankerArt,'banker_idle',6,t);
  }
  function drawBanker(b,x,foot,tilt,t) {
    draw(BankerArt,bankerFrame(b,t),x,foot,b.facing,tilt);
  }
  // Knocked out: he goes over and sinks, frame by frame (k from 0 to 1).
  function drawSinking(b,x,foot,k) {
    draw(BankerArt,through(BankerArt,'banker_defeat',k),x,foot,b.facing);
  }
  function drawWreck(x,foot,facing,tilt) {draw(BankerArt,'banker_wreck',x,foot,facing,tilt);}
  function drawProp(name,x,y,facing=1,turn=0) {BankerArt.part('banker_'+name,x,y,turn,facing<0?-1:1,1);}

  return {reset,track,remount,drawHero,drawBanker,drawSinking,drawWreck,drawProp,
    heroFrame,bankerFrame};
})();
