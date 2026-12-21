// Sprite atlases: one image plus a table of parts, each [x, y, w, h,
// pivotX, pivotY] in atlas pixels. Parts are painted at `density` atlas
// pixels per game unit; `dense` overrides that for single parts.
// part() draws a part with its pivot at a point; limb() stretches one
// between two points.
function spriteAtlas(src,parts,density,dense={}) {
  const sheet=new Image();
  sheet.src=src;
  const ready=()=>sheet.complete && sheet.naturalWidth>0;
  const scaleOf=name=>1/(dense[name]||density);
  // Draw a part with its pivot at (x,y), turned by rot and stretched by
  // sx/sy along its own axes.
  function part(name,x,y,rot=0,sx=1,sy=1) {
    const a=parts[name];
    if(!a || !ready()) return false;
    const k=scaleOf(name);
    ctx.save();
    ctx.translate(x,y);
    if(rot) ctx.rotate(rot);
    ctx.scale(sx*k,sy*k);
    ctx.imageSmoothingEnabled=false;
    ctx.drawImage(sheet,a[0],a[1],a[2],a[3],-a[4],-a[5],a[2],a[3]);
    ctx.restore();
    return true;
  }
  // A limb part stretched between two points (drawn along +y or +x).
  function limb(name,x1,y1,x2,y2,nominal,axis='y',width=1) {
    const len=Math.hypot(x2-x1,y2-y1), ang=Math.atan2(y2-y1,x2-x1);
    return axis==='y' ? part(name,x1,y1,ang-Math.PI/2,width,len/nominal)
                      : part(name,x1,y1,ang,len/nominal,width);
  }
  // A part's size in game units.
  function size(name) {
    const a=parts[name];
    return a ? {w:a[2]*scaleOf(name),h:a[3]*scaleOf(name)} : null;
  }
  // The parts of an animation, in order: name0, name1, ...
  function frames(name) {
    const list=[];
    while(parts[name+list.length]) list.push(name+list.length);
    return list;
  }
  return {part,limb,ready,size,frames,has:n=>!!parts[n]};
}
