// Sprites of the Limmat level.
// LimmatArt: jet-skis, rösti, the CS furniture and the flying mainframe with
// THE CLOUD, painted at 6 pixels per game unit by tools/make-limmat-art.py.
// BankerArt: the two UBS riders, cut from the hand-drawn bodyguard and
// pickpocket sheets and dressed in UBS red by tools/make-banker-cast.py.
// The men face left on the sheet, the women face right (see BANKER_FACES).
// Jet-skis come in both directions (_l faces left) so their lettering reads.
// Regenerate the tables by running the two scripts: each prints its table.
const LimmatArt=spriteAtlas('assets/limmat.png',
  {"mf_body":[0,0,536,560,268,520],"cloud":[537,0,992,344,496,280],"jetski":[1530,0,290,236,142,166],"jetski_l":[0,561,290,236,148,166],"jetski_ubs":[291,561,290,236,142,166],"jetski_ubs_l":[582,561,290,236,148,166],"cs_desk":[873,561,260,206,130,124],"cs_chair":[1134,561,140,206,70,112],"mf_calm":[1275,561,212,128,106,64],"mf_angry":[1488,561,212,128,106,64],"mf_bsod":[1701,561,212,128,106,64],"cable":[1914,561,35,128,17.2,4],"rosti_pan":[0,798,176,98,100,58],"rosti":[177,798,92,92,46,46],"briefcase":[270,798,104,86,52,46],"mf_reel":[375,798,85,85,42.4,42.4],"pontoon":[461,798,284,74,142,16],"plug":[746,798,56,62,28,10],"goldbar":[803,798,92,56,46,28],"mf_hatch":[896,798,212,52,106,25.6]},
  6);
const BankerArt=spriteAtlas('assets/bankers.png',
  {"banker_ride":[0,0,138,212,66.5,210],"banker_step":[140,0,146,212,71.0,210],"banker_throw":[288,0,234,201,164.1,199],"bankerin_ride":[524,0,91,232,51.0,232],"bankerin_throw":[617,0,236,213,60.1,213],"bankerin_ko":[855,0,233,162,167.3,162]},
  6,
  {"banker_ride":5.889,"banker_step":5.889,"banker_throw":5.889,"bankerin_ride":6.443,"bankerin_throw":6.443,"bankerin_ko":6.443});
const BANKER_FACES={banker:-1,bankerin:1};
