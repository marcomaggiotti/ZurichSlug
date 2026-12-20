// Scenery for level 2: the Badenerstrasse from Zypressenstrasse to
// Albisriederplatz (one hand-drawn picture), then the inside of a number 2
// tram and the Letzigrund with its wooden roof ring, painted once at double
// resolution and reused. Texture rolls use their own seed, never the
// gameplay randomness.
const LetziScape=(()=>{
  const ink='#0a0c1f', orange='#ff6a13', white='#f6f4ee';
  let g=null, seed=27;
  const rnd=n=>Math.floor(n*((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296));
  const pick=a=>a[rnd(a.length)];
  function paint(w,h,fn) {
    const tile=document.createElement('canvas');
    tile.width=Math.ceil(w*2);tile.height=Math.ceil(h*2);
    g=tile.getContext('2d');
    g.scale(2,2);
    fn(w,h);
    g=null;
    return {tile,w,h};
  }
  const r=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  function fade(y,Y,...colors) {
    const f=g.createLinearGradient(0,y,0,Y);
    colors.forEach((c,i)=>f.addColorStop(i/(colors.length-1),c));
    return f;
  }
  function glow(x,y,size,c,power='66') {
    const f=g.createRadialGradient(x,y,0,x,y,size);
    f.addColorStop(0,c+power);f.addColorStop(.35,c+'26');f.addColorStop(1,c+'00');
    r(x-size,y-size,size*2,size*2,f);
  }
  function text(s,x,y,size,c,align='left',weight='bold',font='Arial, sans-serif') {
    g.fillStyle=c;g.font=weight+' '+size+'px '+font;g.textAlign=align;g.textBaseline='alphabetic';
    g.fillText(s,x,y);
  }
  function poly(c,...xy) {
    g.fillStyle=c;g.beginPath();g.moveTo(xy[0],xy[1]);
    for(let i=2;i<xy.length;i+=2)g.lineTo(xy[i],xy[i+1]);
    g.closePath();g.fill();
  }
  function line(c,w,...xy) {
    g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(xy[0],xy[1]);
    for(let i=2;i<xy.length;i+=2)g.lineTo(xy[i],xy[i+1]);
    g.stroke();
  }
  function stamp(layer,x,y=0) {
    ctx.drawImage(layer.tile,0,0,layer.tile.width,layer.tile.height,Math.round(x*4)/4,y,layer.w,layer.h);
  }
  const lit=['#ffd796','#ffbf6b','#fff2c4','#f3a35f','#8fb8ff','#ffe6a8'];

  // -- Street ------------------------------------------------------------
  // Badenerstrasse at night, walking west from the Zypressenstrasse corner,
  // all hand-drawn (tools/make-badener-art.py builds one picture of the
  // whole street): the Migros block, the Machida Shoten ramen corner where
  // the bike gang hangs out, houses, the Coop, the underpass and the tram 2
  // shelter, with the night sky and the wet road. When the Coop fight is
  // won the store goes up in flames and the burning picture fades in.
  const STREET=3185, FLOOR=176;
  const load=src=>{const i=new Image();i.src=src;return i;};
  const streetArt=load('assets/badener-street.png'), wreckArt=load('assets/coop-wrecked.png');
  const ready=i=>i.complete && i.naturalWidth>0;
  // Where the burning Coop goes, and the flames in it (x, y, size).
  const WRECK=[1569.8, -0.32, 520.5, 174.0];
  const FIRES=[[1628.2,79.7,10.0],[1645.6,135.2,7.6],[1688.5,33.1,6.7],[1721.4,158.5,7.8],[1743.0,139.1,19.4],[1750.8,163.5,14.2],[1784.3,132.8,7.0],[1817.0,127.4,6.5],[1826.6,129.1,6.7],[1852.9,157.9,19.0],[1861.2,111.0,7.4],[1866.9,126.7,5.0],[1923.3,145.2,8.0],[1993.6,28.9,24.4],[1997.3,128.2,6.8],[2015.4,129.7,10.0],[2041.5,78.3,12.4],[2042.9,170.5,6.1]];
  function drawStreet(cam,t,wreck=0) {
    ctx.save();
    if(ready(streetArt)) {
      // The picture is 2 pixels per unit: copy the part on screen.
      const sx=Math.max(0,Math.min(streetArt.naturalWidth-W*2,cam*2));
      ctx.drawImage(streetArt,sx,0,W*2,H*2,0,0,W,H);
    } else {ctx.fillStyle='#0d0c22';ctx.fillRect(0,0,W,H);}
    if(wreck>0 && ready(wreckArt) && WRECK[0]-cam<W && WRECK[0]+WRECK[2]-cam>0) {
      ctx.globalAlpha=Math.min(1,wreck);
      ctx.drawImage(wreckArt,WRECK[0]-cam,WRECK[1],WRECK[2],WRECK[3]);
      ctx.globalAlpha=1;
    }
    if(wreck>0) flames(cam,t,Math.min(1,wreck));
    // Rain ripples drift over the wet road.
    ctx.globalCompositeOperation='lighter';
    for(let i=0;i<22;i++) {
      const y=FLOOR+8+((i*37)%40), x=((i*97-cam*1.0+t*(8+i%5))%(W+60)+W+60)%(W+60)-30;
      ctx.fillStyle='#9fb8ff'+(i%3?'10':'1c');
      ctx.fillRect(x,y,18+(i%4)*6,.6);
    }
    ctx.globalCompositeOperation='source-over';
    // Drizzle catching the lamp light.
    ctx.fillStyle='#c8d8ff22';
    for(let i=0;i<40;i++) {
      const x=((i*53+t*30)%W), y=((i*89+t*190)%(H-40))+40;
      ctx.fillRect(x,y,.5,3);
    }
    ctx.restore();
  }
  // The burning Coop: every flame in the picture flickers and throws light
  // on the street, embers rise and smoke rolls out of the upper floors.
  function flames(cam,t,k) {
    if(WRECK[0]-cam>W || WRECK[0]+WRECK[2]-cam<0) return;
    ctx.save();
    ctx.translate(-cam,0);
    ctx.globalCompositeOperation='lighter';
    FIRES.forEach(([x,y,size],i)=>{
      const f=.65+.2*Math.sin(t*11+i*2.1)+.15*Math.sin(t*23+i*5.3);
      const rad=size*2.4*f+6;
      const glow=ctx.createRadialGradient(x,y,0,x,y,rad);
      glow.addColorStop(0,'#ffb04a'+(k>.99?'55':'33'));glow.addColorStop(.5,'#ff5a1422');glow.addColorStop(1,'#ff5a1400');
      ctx.fillStyle=glow;ctx.fillRect(x-rad,y-rad,rad*2,rad*2);
      // Embers: each one climbs, drifts and burns out.
      for(let e=0;e<3;e++) {
        const u=(t*.55+i*.37+e*.33)%1;
        const ex=x+Math.sin(u*6+i+e)*size*.6+u*6, ey=y-u*size*3.2;
        ctx.fillStyle=u<.6?'#ffd27acc':'#ff6a2a88';
        ctx.fillRect(ex,ey,1.1,1.1);
      }
    });
    // Light spilling onto the pavement and the road.
    const pool=ctx.createLinearGradient(0,FLOOR-30,0,H);
    pool.addColorStop(0,'#ff6a1a00');pool.addColorStop(.4,'#ff6a1a26');pool.addColorStop(1,'#ff6a1a00');
    ctx.fillStyle=pool;ctx.fillRect(WRECK[0]+20,FLOOR-30,WRECK[2]-40,H-FLOOR+30);
    ctx.globalCompositeOperation='source-over';
    for(let i=0;i<9;i++) {
      const u=(t*.09+i/9)%1, x=WRECK[0]+40+i*WRECK[2]/9.5+u*30, y=96-u*110;
      ctx.fillStyle='#1a1424'+(u<.7?'66':'33');
      ctx.beginPath();ctx.arc(x,y,7+u*18,0,Math.PI*2);ctx.fill();
    }
    ctx.restore();
  }
  // The tram waiting at the stop at the end of the street: a Flexity in
  // VBZ white and blue, lit from inside.
  function tramSide(x,y,len,doorsOpen=0,label='2  Letzigrund') {
    const h=48, wagon=len/3;
    ctx.save();
    ctx.translate(Math.round(x),Math.round(y));
    const R=(a,b,c,d,col)=>{ctx.fillStyle=col;ctx.fillRect(a,b,c,d);};
    const glowAt=(gx,gy,size,c)=>{const f=ctx.createRadialGradient(gx,gy,0,gx,gy,size);f.addColorStop(0,c);f.addColorStop(1,c.slice(0,7)+'00');ctx.fillStyle=f;ctx.fillRect(gx-size,gy-size,size*2,size*2);};
    // Interior light spilling onto the pavement.
    ctx.globalCompositeOperation='lighter';
    for(let i=0;i<3;i++) glowAt(i*wagon+wagon/2,-14,wagon*.7,'#ffe6b030');
    ctx.globalCompositeOperation='source-over';
    R(-2,-h-6,len+4,h+8,ink);
    ctx.fillStyle='#eef1f4';ctx.beginPath();
    if(ctx.roundRect) ctx.roundRect(0,-h-4,len,h+4,[6,10,2,2]); else ctx.rect(0,-h-4,len,h+4);
    ctx.fill();
    R(0,-h-4,len,3,'#ffffff');
    R(0,-14,len,10,'#1f5fc8');R(0,-5,len,5,'#173f87');R(0,-14,len,1,'#5a8ae8');
    for(let i=0;i<3;i++) {
      const wx=i*wagon;
      R(wx+wagon-1,-h-4,2,h+4,'#a8b2c2');
      for(let k=6;k<wagon-10;k+=22) {
        // Lit windows with passengers' heads.
        const f=ctx.createLinearGradient(0,-h+2,0,-h+24);f.addColorStop(0,'#ffeab8');f.addColorStop(1,'#e8b070');
        R(wx+k-1,-h+1,19,24,'#2a3248');R(wx+k,-h+2,17,22,f);
        R(wx+k+3,-h+12,4,10,'#3a2a3acc');R(wx+k+3.5,-h+9,3,3,'#3a2a3acc');
        R(wx+k,-h+2,17,1,'#ffffffaa');
      }
      const dw=18, dx=wx+wagon/2-dw/2, open=doorsOpen*8;
      if(doorsOpen>0) R(dx,-h+2,dw,h-6,'#ffe2a6');
      R(dx-open,-h+2,dw/2,h-6,'#cdd6e2');R(dx+dw/2+open,-h+2,dw/2,h-6,'#cdd6e2');
      R(dx-open+2,-h+5,dw/2-4,20,'#f6d9a0');R(dx+dw/2+open+2,-h+5,dw/2-4,20,'#f6d9a0');
      R(dx-open+dw/2-1,-h+28,1,4,'#2a56b8');
    }
    // Driver's cab with the line display.
    ctx.fillStyle='#1a2a48';ctx.beginPath();ctx.moveTo(len-20,-h+2);ctx.lineTo(len-5,-h+2);ctx.lineTo(len-1.5,-h+21);ctx.lineTo(len-20,-h+22);ctx.fill();
    ctx.fillStyle='#ffffff22';ctx.beginPath();ctx.moveTo(len-14,-h+2);ctx.lineTo(len-9,-h+2);ctx.lineTo(len-16,-h+22);ctx.lineTo(len-20,-h+22);ctx.fill();
    R(len-26,-h-2,22,6,'#0c0c10');
    ctx.fillStyle='#ffb000';ctx.font='bold 4px monospace';ctx.textAlign='right';ctx.fillText(label,len-5,-h+2.5);
    ctx.fillStyle='#fff';ctx.font='900 6px Arial';ctx.textAlign='left';ctx.fillText('VBZ',6,-7);
    ctx.fillStyle='#ffffffcc';ctx.font='bold 3.5px Arial';ctx.fillText('Züri-Linie',24,-7.5);
    R(len-3,-20,3,3,'#fff6c8');
    ctx.globalCompositeOperation='lighter';glowAt(len,-18,18,'#fff4c0aa');ctx.globalCompositeOperation='source-over';
    // Pantograph on the middle wagon, touching the wire.
    ctx.strokeStyle='#3a405a';ctx.lineWidth=1;ctx.beginPath();
    ctx.moveTo(len/2-8,-h-6);ctx.lineTo(len/2+2,-h-20);ctx.lineTo(len/2-4,-h-30);ctx.stroke();
    R(len/2-12,-h-31,16,1.5,'#3a405a');
    // Bogies.
    for(let i=0;i<4;i++) {const bx=14+i*(len-28)/3;R(bx-9,-3,18,4,'#1a1c26');ctx.fillStyle='#111';ctx.beginPath();ctx.arc(bx-5,1,3,0,Math.PI*2);ctx.arc(bx+5,1,3,0,Math.PI*2);ctx.fill();}
    ctx.restore();
  }

  // -- Tram interior -------------------------------------------------------
  // Inside a number 2 at night. Two layers of city slide past the windows,
  // street lamps sweep across the cabin and the straps swing with the ride.
  let cabin=null, cityFar=null, cityNear=null;
  const WIN_TOP=58, WIN_BOT=114;
  const windows=[[22,70],[104,58],[250,58],[320,46]];
  function buildTram() {
    seed=48;
    cityFar=paint(900,WIN_BOT-WIN_TOP+20,(w,h)=>{
      r(0,0,w,h,fade(0,h,'#0b0f2a','#1e1d48','#3a2c58'));
      for(let x=-10;x<w;x+=6+rnd(14)) {
        const bw=14+rnd(30),bh=18+rnd(46);
        r(x,h-bh,bw,bh,pick(['#181c3c','#1f2246','#1b2644']));
        for(let j=3;j<bh-3;j+=5)for(let i=2;i<bw-2;i+=4) if(rnd(3)===0) r(x+i,h-bh+j,2,2.4,pick(lit)+'bb');
      }
      for(let x=200;x<w;x+=450) {poly('#13324a',x,h,x,4,x+16,7,x+19,h);for(let y=8;y<h;y+=3) r(x+2,y,14,.4,'#7fe0d033');}
    });
    cityNear=paint(1200,WIN_BOT-WIN_TOP+20,(w,h)=>{
      // Shopfronts of the Badenerstrasse, smeared by speed.
      for(let x=0;x<w;x+=40+rnd(60)) {
        const bw=40+rnd(60), c=pick(['#ff6a13','#ff3a6a','#5af0ff','#ffd36e','#7dffa0','#ffe8c0']);
        r(x,h-30,bw,30,'#14121e');
        r(x+3,h-22,bw-6,18,fade(h-22,h-4,c+'aa',c+'33'));
        r(x,h-30,bw,6,c+'66');
        for(let k=0;k<4;k++) r(x-20+rnd(bw),h-26+rnd(20),30+rnd(30),.8,c+'55');
      }
      for(let x=60;x<w;x+=150) {r(x,4,2,h,'#2a2d48');r(x,4,14,2,'#2a2d48');glow(x+12,7,22,'#ffd89a','88');}
    });
    cabin=paint(W,H,(w,h)=>{
      // Ceiling panels with an LED band down the middle.
      r(0,0,w,h,'#dfe3ea');
      r(0,0,w,46,fade(0,46,'#8e97a8','#c8cfda','#e4e8ee'));
      r(0,38,w,3,'#fffcee');glow(w/2,40,240,'#fff8e0','30');
      // Advertising frames above the windows.
      const ads=[[22,'ZÜRI FÄSCHT','#e8262f'],[88,'KEBAB 24H','#ff6a13'],[226,'FCZ · LETZIGRUND','#1f5fc8'],[300,'MIGROS -50%','#ff6600']];
      for(const [x,s,c] of ads) {r(x-1,45,60,11,'#b8c0cc');r(x,46,58,9,c);text(s,x+29,52.6,4.6,'#fff','center','900');}
      // Window band, cut out so the city shows through.
      r(0,WIN_TOP-4,w,WIN_BOT-WIN_TOP+8,'#3a4152');
      for(const [x,ww] of windows) {
        g.save();g.globalCompositeOperation='destination-out';
        g.beginPath();if(g.roundRect) g.roundRect(x,WIN_TOP,ww,WIN_BOT-WIN_TOP,4); else g.rect(x,WIN_TOP,ww,WIN_BOT-WIN_TOP);g.fill();
        g.restore();
        g.strokeStyle='#1c212c';g.lineWidth=2.2;g.beginPath();
        if(g.roundRect) g.roundRect(x,WIN_TOP,ww,WIN_BOT-WIN_TOP,4); else g.rect(x,WIN_TOP,ww,WIN_BOT-WIN_TOP);g.stroke();
        g.strokeStyle='#c8d0dc';g.lineWidth=.8;g.beginPath();
        if(g.roundRect) g.roundRect(x-1.4,WIN_TOP-1.4,ww+2.8,WIN_BOT-WIN_TOP+2.8,5); else g.rect(x-1.4,WIN_TOP-1.4,ww+2.8,WIN_BOT-WIN_TOP+2.8);g.stroke();
        r(x+4,WIN_TOP+16,ww-8,1.4,'#1c212c88');
      }
      // Wall under the windows: panels, VBZ band, heater grille.
      r(0,WIN_BOT+4,w,FLOORY-WIN_BOT-4,fade(WIN_BOT+4,FLOORY,'#eef1f5','#cfd5de'));
      r(0,WIN_BOT+3,w,2,'#9aa3b2');
      r(0,124,w,6,'#1f5fc8');r(0,124,w,1,'#6a9ae8');r(0,129,w,1,'#173f87');
      for(let x=0;x<w;x+=64) r(x,WIN_BOT+5,.8,FLOORY-WIN_BOT-5,'#b4bcc8');
      for(let x=10;x<w-10;x+=2.4) r(x,168,1.2,6,'#9aa3b2');
      text('VBZ',8,141,8,'#1f5fc8','left','900');text('Züri-Linie',8,148,4.5,'#1f5fc8','left','bold');
      // Seats seen side-on: a tall moquette backrest, the cushion, a grey
      // shell and pedestal. Late passengers doze in a few of them.
      const seatAt=(sx,dir)=>{
        g.save();g.translate(sx,0);g.scale(dir,1);
        poly('#5a6474',-1,118,4,117,6,154,-1,154);
        poly('#2a5bb0',0,119.5,3.6,119,5,151,0,151);
        for(let j=121;j<150;j+=2.4) r(.6,j,3.6,.5,'#f0a03077');
        r(0,118,4,2.4,'#3a72c8');
        r(-1,150,24,5,'#5a6474');r(0,148,22,4,'#2a5bb0');r(0,148,22,1,'#4a82d8');
        for(let i=1;i<21;i+=2.6) r(i,149.6,1,.8,'#f0a03099');
        r(9,155,3,FLOORY-155,'#7a8494');r(5,FLOORY-2,11,2,'#5a6474');
        g.restore();
      };
      const rider=(sx,dir,coat,skin,hair,sleep)=>{
        g.save();g.translate(sx,0);g.scale(dir,1);
        // Shins, thighs, torso leaning on the backrest, head.
        r(15,151,3.4,FLOORY-153,'#22242e');r(14.5,FLOORY-3,6,3,'#111');
        poly(coat=== '#2a2c3a'?'#33364a':'#2a2c3a',4,146,18,146,18,152,4,152);
        poly(coat,3,121,10,120,13,147,4,148);
        poly('#00000033',3,121,6,121,6,147,4,148);
        r(9,131,7,3,coat);r(15,131,3,3,skin);
        g.fillStyle=skin;g.beginPath();g.arc(sleep?10:8.5,sleep?118:116,4,0,Math.PI*2);g.fill();
        g.fillStyle=hair;g.beginPath();g.arc(sleep?9.5:8,sleep?116.5:114.5,4,Math.PI*.9,Math.PI*2.1);g.fill();
        g.restore();
      };
      for(const [sx,dir] of [[24,1],[100,-1],[232,1],[300,-1],[312,1]]) seatAt(sx,dir);
      rider(24,1,'#3a3a5a','#e0b090','#3a2a1a',true);
      rider(232,1,'#7a2a3a','#c89070','#1a1010',false);
      rider(300,-1,'#2a4a3a','#f0c8a0','#c8a040',true);
      // Middle doors: glass, rubber seals, stop buttons.
      r(150,46,60,FLOORY-46,'#aeb8c6');
      r(152,48,27,FLOORY-48,'#c6cfdb');r(181,48,27,FLOORY-48,'#c6cfdb');
      for(const dx of [156,185]) {
        g.save();g.globalCompositeOperation='destination-out';r(dx,WIN_TOP,19,64,'#000');g.restore();
        g.strokeStyle='#1c212c';g.lineWidth=1.6;g.strokeRect(dx,WIN_TOP,19,64);
      }
      r(179,48,2,FLOORY-48,'#6a7484');
      for(const bx of [142,214]) {r(bx,118,6,10,'#f3c814');g.fillStyle='#1f5fc8';g.beginPath();g.arc(bx+3,123,2,0,Math.PI*2);g.fill();}
      r(150,46,60,3,'#f3c814');
      // Poles in brushed steel with blue grip sleeves.
      for(const px of [76,146,214,300]) {
        r(px,40,3,FLOORY-40,'#c2cad6');r(px,40,1,FLOORY-40,'#ffffff');r(px+2,40,1,FLOORY-40,'#8a94a4');
        r(px-.3,136,3.6,14,'#2a5bb0');
      }
      r(0,40,w,2,'#b4bcc8');
      // Floor: grey speckled lino, yellow edge at the doors.
      r(0,FLOORY,w,h-FLOORY,fade(FLOORY,h,'#5a6070','#2a2d38','#16171f'));
      for(let i=0;i<500;i++) r(rnd(w),FLOORY+2+rnd(h-FLOORY-2),.8,.8,pick(['#ffffff22','#00000033','#8a94a455']));
      r(0,FLOORY,w,1.4,'#8a94a4');
      r(150,FLOORY,60,3,'#f3c814');
      for(let x=0;x<w;x+=16) r(x,FLOORY+10,10,.6,'#ffffff12');
      // Gangway bellows at both ends.
      for(const ex of [0,w-16]) {
        r(ex,40,16,FLOORY-40,'#2c2f38');
        for(let y=42;y<FLOORY;y+=4) {r(ex,y,16,2,'#3e424e');r(ex,y+2,16,.6,'#1a1c22');}
        r(ex+(ex?0:14),40,2,FLOORY-40,'#9aa3b2');
      }
      // Line display hanging from the ceiling.
      r(120,40,6,4,'#5a6070');r(234,40,6,4,'#5a6070');
    });
  }
  const FLOORY=176;
  function drawTram(t,speed,wagon,doorOpen,shake) {
    if(!cabin) buildTram();
    ctx.save();
    const jolt=Math.round(Math.sin(t*23)*shake*2)/4;
    ctx.translate(0,jolt);
    // Two layers of city, the near one fast and smeared.
    const far=(t*speed*.35)%900, near=(t*speed*1.4)%1200;
    const y=WIN_TOP-10;
    stamp(cityFar,-far,y);stamp(cityFar,900-far,y);
    stamp(cityNear,-near,y);stamp(cityNear,1200-near,y);
    // Glass: tint and a soft reflection of the cabin lights.
    ctx.fillStyle='#0a183022';ctx.fillRect(0,WIN_TOP,W,WIN_BOT-WIN_TOP);
    stamp(cabin,0);
    // The line display: orange LEDs, scrolling the next stop.
    ctx.fillStyle='#0b0b10';ctx.fillRect(150,44,64,10);
    ctx.fillStyle='#1a1a22';ctx.fillRect(151,45,62,8);
    ctx.save();ctx.beginPath();ctx.rect(152,45,60,8);ctx.clip();
    ctx.fillStyle='#ffa21a';ctx.font='bold 6px monospace';ctx.textBaseline='alphabetic';
    ctx.shadowColor='#ff8a00';ctx.shadowBlur=3;
    const msg=['2  Farbhof','Nächster Halt: Letzigrund','Badenerstrasse'][wagon]||'2';
    const off=((t*24)%(msg.length*4+66));
    ctx.fillText(msg,212-off,51.5);
    ctx.restore();
    // Straps on their rail, swinging with the ride.
    const sway=Math.sin(t*2.3)*.18*(.3+speed/260);
    for(let x=34;x<W-24;x+=22) {
      if(x>140 && x<220) continue;
      ctx.save();ctx.translate(x,41);ctx.rotate(sway+Math.sin(t*3+x)*.04);
      ctx.fillStyle='#4a5060';ctx.fillRect(-.7,0,1.4,11);
      ctx.strokeStyle='#e8ecf2';ctx.lineWidth=1.6;
      ctx.beginPath();ctx.moveTo(-3,11);ctx.lineTo(3,11);ctx.lineTo(0,17);ctx.closePath();ctx.stroke();
      ctx.restore();
    }
    // A street lamp sweeps through the cabin every so often.
    if(speed>20) {
      const period=1.9, p=((t*speed/120)%period)/period;
      const lx=W+60-p*(W+160);
      const f=ctx.createLinearGradient(lx-50,0,lx+50,0);
      f.addColorStop(0,'#ffd89a00');f.addColorStop(.5,'#ffd89a2c');f.addColorStop(1,'#ffd89a00');
      ctx.globalCompositeOperation='lighter';
      ctx.fillStyle=f;
      ctx.beginPath();ctx.moveTo(lx-20,WIN_TOP);ctx.lineTo(lx+20,WIN_TOP);ctx.lineTo(lx+70,H);ctx.lineTo(lx-30,H);ctx.fill();
      ctx.globalCompositeOperation='source-over';
    }
    // Windows reflect the cabin: a pale diagonal sheen.
    ctx.fillStyle='#ffffff0c';
    for(const [x,ww] of windows) {ctx.beginPath();ctx.moveTo(x+ww*.2,WIN_TOP);ctx.lineTo(x+ww*.45,WIN_TOP);ctx.lineTo(x+ww*.2,WIN_BOT);ctx.lineTo(x,WIN_BOT);ctx.fill();}
    // Gangway door to the next wagon, glowing once it opens.
    if(doorOpen>0) {
      ctx.globalAlpha=doorOpen;
      const g2=ctx.createLinearGradient(W-16,0,W,0);g2.addColorStop(0,'#ffe9a800');g2.addColorStop(1,'#ffe9a8');
      ctx.fillStyle=g2;ctx.fillRect(W-40,40,40,FLOORY-40);
      ctx.globalAlpha=1;
    }
    ctx.restore();
  }

  // -- Stadium ---------------------------------------------------------------
  // The Letzigrund at night: the flat roof on its slim masts, the main stand
  // with its video screen, the Südkurve in blue and white, the pitch and the
  // red running track the fight happens on. Two crowd layers (arms down,
  // arms up) are swapped column by column so the stands jump in waves.
  let bowl=null, crowdA=null, crowdB=null, front=null;
  const SUED=214;
  const skin=['#f1c9a5','#e8b48a','#d9a27a','#b07a52','#8a5a3a'];
  function fan(x,y,s,up,shirt,beanie) {
    // One supporter: shoulders, head, sometimes a beanie, arms up in frame B.
    const lift=up?s*.5:0;
    r(x-s*1.3,y-s*1.6-lift,s*2.6,s*2.2,shirt);
    r(x-s*1.3,y-s*1.6-lift,s*2.6,s*.4,'#ffffff1a');
    g.fillStyle=pick(skin);g.beginPath();g.arc(x,y-s*2.4-lift,s*.95,0,Math.PI*2);g.fill();
    if(beanie) {g.fillStyle=beanie;g.beginPath();g.arc(x,y-s*2.6-lift,s*.95,Math.PI,0);g.fill();}
    if(up) {
      r(x-s*1.5,y-s*4.6,s*.55,s*3.1,shirt);r(x+s*.95,y-s*4.6,s*.55,s*3.1,shirt);
      r(x-s*1.55,y-s*5,s*.6,s*.6,pick(skin));r(x+s*.95,y-s*5,s*.6,s*.6,pick(skin));
    }
  }
  // Tiers: [top, bottom, fan size, row pitch]. The upper ring is far away.
  const tiers=[[30,56,.62,4.4],[66,112,.95,6.2]];
  function crowd(up) {
    return paint(W,H,(w)=>{
      for(const [top,bottom,s,pitch] of tiers) {
        for(let y=top+pitch;y<=bottom;y+=pitch) {
          seed=Math.round(y*31+top);
          for(let x=1+(y%2)*1.6;x<w;x+=s*3.2) {
            const kurve=x>SUED;
            if(!kurve && rnd(10)<1) continue;
            const shirt=kurve ? pick(['#1d4fb8','#1d4fb8','#e9eefc','#16326e','#2a5fd0']) :
              pick(['#2a2f45','#3c3346','#20242e','#4a3e36','#1d4fb8','#e9eefc','#5a2228','#33405e']);
            const hat=rnd(5)<1 ? (kurve?pick(['#e9eefc','#1d4fb8']):pick(['#c4363a','#20242e','#e9eefc'])) : null;
            const jump=kurve ? rnd(10)<8 : rnd(10)<4;
            fan(x+rnd(10)/10,y,s,up&&jump,shirt,hat);
          }
          // Scarves stretched over heads in the curve.
          if(up) for(let x=SUED+6;x<w;x+=10+rnd(10)) {
            const yy=y-s*5.4;
            for(let k=0;k<5;k++) r(x+k*s*1.6,yy,s*1.6,s*.9,k%2?'#e9eefc':'#1d4fb8');
          }
        }
      }
    });
  }
  function buildStadium() {
    seed=91;
    crowdA=crowd(false);crowdB=crowd(true);
    seed=91;
    bowl=paint(W,H,(w,h)=>{
      r(0,0,w,h,'#05060f');
      // Night sky between the roof and the far stand, and the Uetliberg.
      r(0,0,w,30,fade(0,30,'#0a0f2a','#1c1e48'));
      for(let i=0;i<50;i++) r(rnd(w),rnd(24),.6,.6,'#ffffffaa');
      g.beginPath();g.moveTo(0,30);
      for(let x=0;x<=w;x+=8) g.lineTo(x,22-Math.sin(x/70)*5-Math.sin(x/23)*1.4);
      g.lineTo(w,30);g.closePath();g.fillStyle='#0e1428';g.fill();
      // The flat roof: a thin dark slab with a line of lamps under its lip.
      r(0,0,w,13,fade(0,13,'#1a1e2c','#2c3142'));
      r(0,12,w,1.4,'#545c74');
      for(let x=4;x<w;x+=12) {r(x,13.4,6,1.2,'#fff4d0');glow(x+3,15,7,'#fff2c8','55');}
      // Slim roof masts with the floodlight spikes poking above it.
      for(const x of [20,98,186,274,362]) {
        r(x-1,13,2,17,'#3a4256');
        line('#8a94ab',1.1,x,6,x+(x<192?-10:10),-4);
      }
      // Upper ring: seats behind the far crowd.
      r(0,26,w,32,fade(26,58,'#3a0e14','#5a161c'));
      for(let y=30;y<58;y+=4.4) r(0,y,w,.5,'#00000055');
      // VIP balcony: glass boxes with warm light and an LED ribbon.
      r(0,56,w,10,'#141826');
      for(let x=2;x<w;x+=16) {r(x,57.4,13,5,'#ffcf8a33');r(x,57.4,13,.6,'#ffe6b8aa');}
      r(0,63,w,3,'#0a0c18');
      // Lower ring: steeper and closer, red seats in rows.
      r(0,66,w,48,fade(66,114,'#5e1418','#8a1c20'));
      for(let y=68;y<114;y+=6.2) {r(0,y,w,.7,'#00000066');r(0,y+.7,w,.4,'#c4363a55');}
      // Aisles and vomitories.
      for(const x of [70,150,SUED-4,300]) {r(x,66,3.4,48,'#2a0a0e');r(x+1,66,1,48,'#ffffff12');}
      // The curve wall is painted blue and white.
      r(SUED,110,w-SUED,4,'#1d4fb8');for(let x=SUED;x<w;x+=12) r(x,110,6,4,'#e9eefc');
      // Glass fence and the banners hung over it.
      r(0,114,w,9,'#0a0c18');
      r(0,113.4,w,1,'#9fb3d6');
      const banners=[[8,'ALLEZ ZÜRI','#f4f6ff','#1d4fb8'],[84,'KREIS 4','#1d4fb8','#f4f6ff'],[148,'LANGSTRASS','#262838','#ffd24a'],
        [SUED+4,'NIE USENAND GAH','#1d4fb8','#f4f6ff'],[SUED+92,'SÜDKURVE','#f4f6ff','#1d4fb8']];
      for(const [x,t,bg,fg] of banners) {
        const bw=t.length*4.6+10;
        r(x,114.6,bw,7.6,bg);r(x,114.6,bw,.8,'#ffffff40');r(x,121.4,bw,.8,'#00000055');
        text(t,x+bw/2,120.6,6,fg,'center','900');
      }
      // Pitch: mown stripes in perspective, the far goal and the near touchline.
      poly('#1b6a26',0,123,w,123,w,158,0,158);
      for(let i=0;i<16;i++) {
        const a=i*26, b=a+26, c=-40+i*30, d=c+30;
        if(i%2) poly('#238a30',a,123,b,123,d,158,c,158);
      }
      r(0,123,w,2,'#ffffff18');
      line('#e9f5e5',.6,0,124.5,w,124.5);
      line('#e9f5e5',.6,192,124.5,192,158);
      g.strokeStyle='#e9f5e5';g.lineWidth=.6;g.beginPath();g.ellipse(192,140,26,7,0,0,Math.PI*2);g.stroke();
      // Penalty box and goal on the right, in front of the curve.
      line('#e9f5e5',.6,w-60,124.5,w-74,158);line('#e9f5e5',.6,w-60,124.5,w,124.5);
      r(w-40,114,1.6,11,'#ffffff');r(w-6,114,1.6,11,'#ffffff');r(w-40,113.6,35.6,1.6,'#ffffff');
      for(let x=w-38;x<w-6;x+=2) line('#ffffff40',.3,x,115,x+1.5,124);
      for(let y=116;y<125;y+=2) line('#ffffff30',.3,w-39,y,w-6,y);
      // Corner flag on the left.
      line('#f4f6ff',.6,8,116,8,125);poly('#ffd24a',8,116,13,117.5,8,119);
      // LED boards along the touchline (the scroll is animated on top).
      r(0,158,w,9,'#05071a');r(0,158,w,.8,'#3a4a7a');r(0,166.2,w,.8,'#000');
      // Running track: red with lanes, the floor of the fight.
      r(0,167,w,57,fade(167,224,'#b34a33','#6a2a1e'));
      for(let k=0;k<4;k++) line('#f1e2d6',.5,0,169+k*2.2,w,169+k*2.2);
      for(let k=0;k<5;k++) line('#f1e2d6aa',.7,0,180+k*10,w,180+k*10);
      for(let x=12;x<w;x+=96) for(let k=0;k<4;k++) text(String(k+1),x+k*3,186+k*10,6,'#f1e2d6aa','left','900');
      // Track grain.
      for(let i=0;i<500;i++) r(rnd(w),167+rnd(57),.5,.5,pick(['#00000022','#ffffff10']));
    });
    // Photographers crouched along the near edge of the track.
    seed=7;
    front=paint(W,H,(w,h)=>{
      for(const x of [10,46,318,356]) {
        const y=h;
        g.fillStyle='#0b0d18';
        g.beginPath();g.ellipse(x,y-6,11,9,0,Math.PI,0);g.fill();
        g.beginPath();g.arc(x+1,y-16,5,0,Math.PI*2);g.fill();
        // Bib, camera body and a long lens catching the floodlights.
        r(x-6,y-10,12,4,'#c9d93a');text('PRESS',x,y-7,3,'#0b0d18','center','900');
        r(x+3,y-21,7,7,'#151826');r(x+10,y-20,12,5,'#1c2030');r(x+10,y-20,12,1,'#5a6480');
        r(x+21,y-20.6,2,6,'#2c3346');r(x+22,y-19,1,3,'#7fd0ff');
        g.strokeStyle='#3a4466';g.lineWidth=.8;g.beginPath();g.arc(x+1,y-16,5,Math.PI*1.1,Math.PI*1.7);g.stroke();
        g.beginPath();g.ellipse(x,y-6,11,9,0,Math.PI*1.1,Math.PI*1.5);g.stroke();
      }
    });
  }
  function drawStadium(t,crowdK=1) {
    if(!bowl) buildStadium();
    stamp(bowl,0);
    ctx.save();
    // Crowd: column strips switch between arms down and arms up. The curve
    // jumps on the beat, the main stand rolls a slow wave.
    const strip=8;
    for(let x=0;x<W;x+=strip) {
      const kurve=x>=SUED;
      const up=kurve ? Math.sin(t*(4.5+crowdK*2)+Math.floor(x/24)*1.4)>(crowdK>1.2?-.2:.3)
                     : Math.sin(t*2.2-x*.03)>.82-crowdK*.12;
      const layer=up?crowdB:crowdA;
      const by=kurve&&up?-Math.abs(Math.sin(t*(4.5+crowdK*2)+x))*.8:0;
      ctx.drawImage(layer.tile,x*2,0,strip*2,232,x,by,strip,116);
    }
    // Video screen hanging under the roof over the main stand.
    const sx=118, sy=50, sw=76, sh=26;
    ctx.fillStyle='#0a0c18';ctx.fillRect(sx-2,sy-2,sw+4,sh+4);
    ctx.fillStyle='#3a4256';ctx.fillRect(sx+10,sy-24,1,22);ctx.fillRect(sx+sw-11,sy-24,1,22);
    const scr=ctx.createLinearGradient(0,sy,0,sy+sh);scr.addColorStop(0,'#0c1a48');scr.addColorStop(1,'#081030');
    ctx.fillStyle=scr;ctx.fillRect(sx,sy,sw,sh);
    const msg=crowdK>=2?['NIE USENAND','GAH!']:crowdK>1?['DIE KURVE','ALLEZ!']:['LETZIGRUND','ZÜRI  0 : 0'];
    ctx.textAlign='center';ctx.textBaseline='alphabetic';
    ctx.font='900 9px Arial';ctx.fillStyle=Math.floor(t*2)%2&&crowdK>1?'#ffd24a':'#f4f6ff';
    ctx.fillText(msg[0],sx+sw/2,sy+11);
    ctx.font='bold 8px monospace';ctx.fillStyle='#9fd0ff';ctx.fillText(msg[1],sx+sw/2,sy+22);
    ctx.fillStyle='#ffffff10';for(let y=sy;y<sy+sh;y+=2) ctx.fillRect(sx,y,sw,1);
    // LED ribbon on the balcony and the touchline boards, both scrolling.
    ctx.save();ctx.beginPath();ctx.rect(0,63,W,3);ctx.rect(0,159,W,7);ctx.clip();
    ctx.font='900 3px Arial';ctx.textAlign='left';
    for(let i=-1;i<8;i++) {
      const x=((i*64-t*30)%(64*8)+64*8)%(64*8)-64;
      ctx.fillStyle=i%2?'#ffd24a':'#9fd0ff';ctx.fillText('ALLEZ ZÜRI  ·  ',x,65.6);
    }
    const ads=['NIE USENAND GAH','LANGSTRASSE','ZÜRI','SÜDKURVE','TOI-TOI','BORDELLO'];
    ctx.font='900 6px Arial';
    for(let i=-1;i<7;i++) {
      const x=((i*72+t*18)%(72*6)+72*6)%(72*6)-72, k=((i%6)+6)%6;
      ctx.fillStyle=['#1d4fb8','#262838','#f4f6ff','#1d4fb8','#2a6ad8','#ff3d8a'][k];ctx.fillRect(x,159,71,7);
      ctx.fillStyle=k===2?'#1d4fb8':'#f4f6ff';ctx.fillText(ads[k],x+5,165);
    }
    ctx.restore();
    ctx.fillStyle='#ffffff0c';ctx.fillRect(0,159,W,2);
    // Südkurve choreo: giant cards spelling the curve's name.
    const letters='SÜDKURVE';
    for(let i=0;i<letters.length;i++) {
      const x=SUED+10+i*20, y=78+Math.sin(t*(1.7+crowdK)+i*.7)*1.4*crowdK;
      ctx.fillStyle='#0a0c18aa';ctx.fillRect(x+1,y+1,18,28);
      ctx.fillStyle=i%2?'#1d4fb8':'#f4f6ff';ctx.fillRect(x,y,17,27);
      ctx.fillStyle=i%2?'#f4f6ff':'#1d4fb8';ctx.font='900 20px Arial';ctx.textAlign='center';ctx.fillText(letters[i],x+8.5,y+22);
    }
    ctx.textAlign='left';
    // Flags on poles waving over the curve.
    for(let i=0;i<5;i++) {
      const px=SUED+18+i*36, py=62+(i%2)*6, wav=t*6+i*1.7;
      ctx.fillStyle='#c8ccd6';ctx.fillRect(px,py,.8,26);
      for(let k=0;k<12;k++) {
        const fx=px+1+k*2, fy=py+Math.sin(wav-k*.5)*(1.4+k*.18);
        ctx.fillStyle=(Math.floor(k/3)+i)%2?'#f4f6ff':'#1d4fb8';ctx.fillRect(fx,fy,2.1,11);
        ctx.fillStyle='#00000022';if(Math.sin(wav-k*.5)>.3) ctx.fillRect(fx,fy,2.1,11);
      }
    }
    // Floodlight beams through the haze, slowly sweeping.
    ctx.globalCompositeOperation='lighter';
    for(let i=0;i<4;i++) {
      const x=[40,150,236,346][i], sweep=Math.sin(t*.4+i*1.6)*30;
      const beam=ctx.createLinearGradient(x,10,x+sweep,170);
      beam.addColorStop(0,'#fff4d02a');beam.addColorStop(1,'#fff4d000');
      ctx.fillStyle=beam;ctx.beginPath();ctx.moveTo(x-4,12);ctx.lineTo(x+4,12);ctx.lineTo(x+sweep+44,176);ctx.lineTo(x+sweep-44,176);ctx.fill();
    }
    for(const [x,y] of [[20,8],[98,8],[186,8],[274,8],[362,8]]) {
      const f=ctx.createRadialGradient(x,y,0,x,y,30);
      f.addColorStop(0,'#ffffffcc');f.addColorStop(.2,'#fff8d855');f.addColorStop(1,'#fff8d800');
      ctx.fillStyle=f;ctx.fillRect(x-30,y-30,60,60);
    }
    // Blue and red flares burning in the curve, sparks rising.
    for(let i=0;i<7;i++) {
      const x=SUED+14+i*25, y=106-(i%3)*12;
      const on=Math.sin(t*(9+i)+i*3)>-.7;
      if(!on) continue;
      const c=i%3===1?'#ff5a3a':'#3a7cff';
      const f=ctx.createRadialGradient(x,y,0,x,y,12+Math.sin(t*20+i)*2);
      f.addColorStop(0,'#ffffffee');f.addColorStop(.25,c+'cc');f.addColorStop(1,c+'00');
      ctx.fillStyle=f;ctx.fillRect(x-14,y-14,28,28);
      for(let k=0;k<3;k++) {
        const u=(t*1.4+k*.33+i*.17)%1;
        ctx.fillStyle=c;ctx.fillRect(x+Math.sin(u*9+i+k)*4,y-u*22,1,1);
      }
    }
    // Camera flashes popping in the stands.
    for(let i=0;i<5;i++) {
      const k=Math.floor(t*3+i*.37), on=((k*7919+i*104729)%13)===0;
      if(!on) continue;
      const x=(k*97+i*61)%W, y=40+((k*53+i*17)%70);
      const f=ctx.createRadialGradient(x,y,0,x,y,5);f.addColorStop(0,'#ffffffff');f.addColorStop(1,'#ffffff00');
      ctx.fillStyle=f;ctx.fillRect(x-5,y-5,10,10);
    }
    ctx.globalCompositeOperation='source-over';
    // Pyro smoke drifting across the stands.
    for(let i=0;i<10;i++) {
      const x=(SUED-40+i*31+t*7*(1+i%3))%460-40, y=60+((i*37)%50)+Math.sin(t+i)*4;
      const s=ctx.createRadialGradient(x,y,0,x,y,34);
      s.addColorStop(0,(i%3===1?'#e0b0b0':'#b8c4e0')+'40');s.addColorStop(1,'#c8d0e000');
      ctx.fillStyle=s;ctx.fillRect(x-34,y-34,68,68);
    }
    ctx.restore();
  }
  // Drawn over the fight: photographers at the edge of the track.
  function stadiumFront(t) {
    if(!front) return;
    stamp(front,0);
    for(const [i,x] of [[0,30],[1,66],[2,338],[3,376]].map(([i,x])=>[i,x])) {
      const k=Math.floor(t*2.3+i*.61);
      if(((k*31+i*7)%9)!==0) continue;
      const f=ctx.createRadialGradient(x,H-17,0,x,H-17,22);
      f.addColorStop(0,'#ffffffee');f.addColorStop(.3,'#ffffff55');f.addColorStop(1,'#ffffff00');
      ctx.fillStyle=f;ctx.fillRect(x-22,H-39,44,44);
    }
  }
  return {drawStreet,drawTram,drawStadium,stadiumFront,tramSide,length:STREET};
})();
