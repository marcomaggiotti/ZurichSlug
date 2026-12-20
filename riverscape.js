// The Limmat at night, painted by tools/make-limmat-scene.py: the sky with
// Uetliberg, the Altstadt bank from Bellevue to the main station, its
// lights mirrored on the water, the river itself and the stone bridges the
// friends ride under. Images are drawn at 2 pixels per game unit.
const Riverscape=(()=>{
  const S=2;
  const BANK_W=2100, BANK_H=172, WATER_TOP=170;
  // The bank is raised so there is river between the far quay and the lane.
  const BANK_Y=-18, WATERLINE=BANK_Y+WATER_TOP;
  const REFLECT_H=54, TILE_W=192, TILE_H=54;
  const BRIDGE_W=150, BRIDGE_H=166;
  const load=src=>{const im=new Image();im.src=src;return im;};
  const img={sky:load('assets/limmat-sky.png'),bank:load('assets/limmat-bank.png'),
    reflect:load('assets/limmat-reflect.png'),water:load('assets/limmat-water.png'),
    bridge:load('assets/limmat-bridge.png')};
  const ready=im=>im.complete && im.naturalWidth>0;
  // Landmarks on the bank image, in bank units (printed by the script).
  const marks={grossmuenster:363,fraumuenster:649,stpeter:775,ubs:879,rathaus:998,cs:1218,eth:1435,landesmuseum:1880,hb:2015};

  // The bank scrolls slower than the river so it feels far away; it is
  // timed to show the main station when the camera reaches the end.
  const bankShift=(cam,length)=>cam*(BANK_W-W)/Math.max(1,length-W);
  // Where a landmark is in the world, if it should be at screen x.
  const worldAt=(mark,length,screenX=W/2)=>(marks[mark]-screenX)/((BANK_W-W)/Math.max(1,length-W))+screenX;

  function draw(cam,t,length,bridges) {
    ctx.fillStyle='#04040f';ctx.fillRect(0,0,W,H);
    if(ready(img.sky)) ctx.drawImage(img.sky,0,BANK_Y,W,BANK_H);
    drawWater(cam,t);
    const bx=bankShift(cam,length);
    if(ready(img.bank)) ctx.drawImage(img.bank,bx*S,0,W*S,BANK_H*S,0,BANK_Y,W,BANK_H);
    if(ready(img.reflect)) {
      ctx.globalAlpha=.9;
      ctx.drawImage(img.reflect,bx*S,0,W*S,REFLECT_H*S,0,WATERLINE,W,REFLECT_H);
      ctx.globalAlpha=1;
    }
    for(const x of bridges) drawBridge(x-cam,t);
    drawWake(cam,t);
  }
  // The river: deep violet, ripples drifting with the current.
  function drawWater(cam,t) {
    const g=ctx.createLinearGradient(0,WATERLINE,0,H);
    g.addColorStop(0,'#1c1640');g.addColorStop(.5,'#120e2e');g.addColorStop(1,'#08061a');
    ctx.fillStyle=g;ctx.fillRect(0,WATERLINE,W,H-WATERLINE);
    if(!ready(img.water)) return;
    const flow=cam+t*14;
    for(let row=0;row<2;row++) {
      const y=WATERLINE+row*TILE_H, off=((flow*(1+row*.35))%TILE_W+TILE_W)%TILE_W;
      ctx.globalAlpha=row?.55:.8;
      for(let x=-off;x<W;x+=TILE_W) ctx.drawImage(img.water,x,y,TILE_W,TILE_H);
    }
    ctx.globalAlpha=1;
  }
  // Near water: foam streaks that race past faster than the river, for depth.
  function drawWake(cam,t) {
    ctx.fillStyle='#c9c2ff';
    for(let i=0;i<26;i++) {
      const depth=(i%5)/4, y=GROUND_BASE+8+depth*38;
      const speed=1.15+depth*.5, len=6+((i*37)%11)*(1+depth);
      const x=((i*97-(cam*speed+t*24))%(W+60)+W+60)%(W+60)-30;
      ctx.globalAlpha=.12+depth*.16;
      ctx.fillRect(Math.round(x),Math.round(y),Math.round(len),1);
    }
    ctx.globalAlpha=1;
  }
  // A bridge passing overhead. The deck is drawn just under the HUD and
  // the foot of the far pier stands in the river behind the lane, with a
  // ring of foam where it meets the water.
  const DECK={rows:54,y:40}, PIER={rows:56,y:94};
  function drawBridge(x,t) {
    if(x<-BRIDGE_W || x>W+BRIDGE_W) return;
    const left=Math.round(x-BRIDGE_W/2);
    ctx.fillStyle='rgba(4,3,14,.45)';
    ctx.fillRect(left+46,WATERLINE,58,22);
    if(ready(img.bridge)) {
      const k=img.bridge.naturalHeight/BRIDGE_H;
      ctx.drawImage(img.bridge,0,(BRIDGE_H-PIER.rows)*k,BRIDGE_W*S,PIER.rows*k,left,PIER.y,BRIDGE_W,PIER.rows);
      ctx.drawImage(img.bridge,0,0,BRIDGE_W*S,DECK.rows*k,left,DECK.y,BRIDGE_W,DECK.rows);
    }
    ctx.fillStyle='#d8d0ff';
    for(let k=0;k<4;k++) {
      const f=(t*1.6+k/4)%1;
      ctx.globalAlpha=(1-f)*.5;
      ctx.fillRect(left+42-f*8,WATERLINE-1+f*3,64+f*16,1);
    }
    ctx.globalAlpha=1;
  }
  return {draw,worldAt,bankShift,WATERLINE,marks};
})();
