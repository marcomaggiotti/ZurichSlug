// Pixel-art parts of the TOI-BOT and Die Kurve, drawn by
// tools/make-mecha-art.py into assets/mecha.png. Each entry is
// [x, y, w, h, pivotX, pivotY] in atlas pixels; parts are painted at 3
// pixels per game unit (4 for the lion head and the capo's kit).
// Regenerate both with: python3 tools/make-mecha-art.py
const Mecha=(()=>{
  const sheet=new Image();
  sheet.src='assets/mecha.png';
  const parts={"lion":[0,0,232,196,112,112],"booth":[233,0,98,149,55,142],"hammer":[332,0,95,143,47.5,19],"chest":[428,0,98,128,55,112],"seg0":[527,0,116,116,58,58],"seg1":[644,0,116,116,58,58],"seg2":[761,0,116,116,58,58],"seg3":[878,0,116,116,58,58],"seg4":[0,197,116,116,58,58],"seg5":[117,197,116,116,58,58],"seg6":[234,197,116,116,58,58],"seg7":[351,197,116,116,58,58],"seg8":[468,197,116,116,58,58],"seg9":[585,197,116,116,58,58],"seg10":[702,197,116,116,58,58],"seg11":[819,197,116,116,58,58],"seg12":[0,314,116,116,58,58],"seg13":[117,314,116,116,58,58],"seg14":[234,314,116,116,58,58],"seg15":[351,314,116,116,58,58],"seg16":[468,314,116,116,58,58],"seg17":[585,314,116,116,58,58],"seg18":[702,314,116,116,58,58],"seg19":[819,314,116,116,58,58],"seg20":[0,431,116,116,58,58],"seg21":[117,431,116,116,58,58],"seg22":[234,431,116,116,58,58],"seg23":[351,431,116,116,58,58],"seg24":[468,431,116,116,58,58],"seg25":[585,431,116,116,58,58],"seg26":[702,431,116,116,58,58],"seg27":[819,431,116,116,58,58],"seg28":[0,548,116,116,58,58],"seg29":[117,548,116,116,58,58],"seg30":[234,548,116,116,58,58],"seg31":[351,548,116,116,58,58],"pylon_flush":[468,548,45,91,22.6,82],"pylon_flush_far":[514,548,45,91,22.6,82],"sickle":[560,548,128,89,13,40],"head_lit":[689,548,68,83,25,67],"head_off":[758,548,68,83,25,67],"thigh":[827,548,38,65,19,13],"thigh_far":[866,548,38,65,19,13],"pylon":[905,548,45,64,22.6,55],"pylon_far":[951,548,45,64,22.6,55],"jaw":[0,665,112,64,24,24],"shin":[113,665,35,62,17.5,13],"shin_far":[149,665,35,62,17.5,13],"megaphone":[185,665,58,60,8,29.6],"arm":[244,665,26,53,13,13],"arm_far":[271,665,26,53,13,13],"kup":[298,665,116,50,25,25],"kup_far":[415,665,116,50,25,25],"scarf":[532,665,56,48,28,12],"gun":[589,665,85,44,22,19],"kjoint":[675,665,44,44,21.7,21.7],"kfore":[720,665,110,44,22,22],"kfore_far":[831,665,110,44,22,22],"foot":[942,665,62,40,28,31],"foot_far":[0,730,62,40,28,31],"claw":[63,730,38,37,19,17.5],"claw_far":[102,730,38,37,19,17.5],"kball_l":[141,730,33,33,16.3,16.3],"kball_l_far":[175,730,33,33,16.3,16.3],"saddle":[209,730,72,32,36,12],"kthigh":[282,730,55,29,14.2,14.2],"kthigh_far":[338,730,55,29,14.2,14.2],"kshin":[394,730,68,29,13,13],"kshin_far":[463,730,68,29,13,13],"eye_calm":[532,730,48,28,24,14.0],"eye_angry":[581,730,48,28,24,14.0],"eye_dazed":[630,730,48,28,24,14.0],"hand":[679,730,26,26,13,13],"kball":[706,730,25,25,12.4,12.4],"kball_far":[732,730,25,25,12.4,12.4]};
  const dense={"lion":4,"jaw":4,"eye_calm":4,"eye_angry":4,"eye_dazed":4,"megaphone":4,"saddle":4,"scarf":4};
  const ready=()=>sheet.complete && sheet.naturalWidth>0;
  // Draw a part with its pivot at (x,y), turned by rot and stretched by
  // sx/sy along its own axes.
  function part(name,x,y,rot=0,sx=1,sy=1) {
    const a=parts[name];
    if(!a || !ready()) return false;
    const k=1/(dense[name]||3);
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
  return {part,limb,ready,has:n=>!!parts[n]};
})();
