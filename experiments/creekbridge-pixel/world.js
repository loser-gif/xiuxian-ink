/* Xiqiao is drawn on a one-pixel world grid. Map anchors are at the feet. */
const W = 1040, H = 640;
const P = (x, y) => ({ x, y });
const place = (kind, x, y, w, h, extra = {}) => ({ kind, x, y, w, h, ...extra });

const objects = [
  place('house',445,279,184,134), place('cottage',229,259,143,102,{flip:true}),
  place('shop',301,351,150,109), place('cottage',109,425,128,96),
  place('cottage',375,188,101,74), place('house',156,192,112,83),
  place('blossom',534,265,101,105), place('blossom',402,467,93,100),
  place('blossom',889,481,101,110), place('blossom',133,267,71,79),
  place('pine',91,299,127,122), place('pine',195,358,96,99,{flip:true}), place('pine',756,244,97,111),
  place('pine',948,362,141,165), place('pine',1036,420,125,141), place('willow',671,477,112,118), place('willow',560,303,84,88,{flip:true}),
  place('willow',84,548,132,137,{flip:true}), place('pine',492,596,141,141,{flip:true}), place('pine',330,602,116,128),
  place('pine',959,584,157,162,{flip:true}), place('pine',-3,458,144,154),
  place('pine',44,656,175,178,{flip:true}), place('bamboo',77,621,60,83),
  place('bamboo',65,614,48,72), place('blossom',1005,652,118,120,{flip:true}),
  place('bamboo',548,228,57,83), place('bamboo',483,188,76,84),
  place('bamboo',77,213,57,64), place('bamboo',710,291,54,75),
  place('bamboo',890,254,68,97), place('bamboo',917,257,53,78),
  place('bamboo',476,526,61,92), place('bamboo',1017,520,78,104),
  place('bamboo',173,511,65,86), place('bamboo',205,506,51,69),
  place('bridge',619,391,156,62,{sortY:332}), place('bridgeFront',619,391,156,62,{sortY:379}), place('platform',827,335,86,43,{sortY:287}),
  place('stele',525,363,30,49), place('lantern',552,346,16,43),
  place('lantern',689,387,18,46), place('lantern',368,337,16,39),
  place('lantern',805,307,14,34), place('lantern',852,307,14,34), place('lantern',145,388,16,35),
  place('basket',249,365,26,16), place('basket',355,355,23,16),
  place('basket',461,286,21,16), place('basket',172,419,21,16),
  place('basket',306,482,24,18),
  place('handcart',274,375,36,27), place('dryingRack',161,276,43,26),
  place('skiff',550,493,38,21,{sortY:473}),
  place('reed',574,319,22,23),place('reed',679,420,25,26),
  place('reed',537,462,25,22),place('reed',483,592,32,31),place('reed',644,555,27,27),
  place('reed',651,234,15,15),place('reed',690,287,21,20),
  place('lotus',554,450,25,11),place('lotus',570,434,17,9),place('lotus',648,481,25,12),
  place('lotus',628,554,28,13),place('lotus',610,580,19,10), place('basket',230,272,19,14),
  place('fence',404,302,48,18), place('fence',455,302,49,17), place('fence',115,392,47,16),
  place('fence',266,458,47,16), place('fence',218,455,47,15),
  place('fence',772,408,52,17), place('fence',825,411,52,17),
  place('rock',563,325,28,24), place('rock',689,391,21,16),
  place('rock',761,326,32,26), place('rock',874,343,29,23),
  place('rock',527,454,25,21), place('rock',114,469,28,21),
  place('rock',828,451,32,24), place('rock',699,258,27,23),
  place('rock',209,282,22,17), place('rock',924,396,31,21)
];
const npcs = [
  {id:'elder',x:433,y:337,route:[P(433,337),P(454,337),P(453,351)]},
  {id:'merchant',x:323,y:378,route:[P(323,378),P(342,369),P(325,369)]},
  {id:'sage',x:780,y:352,route:[P(780,352),P(787,361),P(773,351)]}
];
export const WORLD = {
  width: W, height: H, spawn: P(495,365),
  bridge:{x:619,y:365,w:156,h:53}, platform:{x:827,y:320,r:28}, objects,npcs,
  landmarks: [
    {id:'stele',name:'村口石碑',x:518,y:374}, {id:'bridge',name:'溪石桥',x:619,y:365},
    {id:'platform',name:'听泉台',x:827,y:320}, {id:'elder',name:'老槐庭',x:433,y:337},
    {id:'merchant',name:'溪畔茶肆',x:323,y:378}, {id:'sage',name:'竹里松径',x:780,y:352}
  ]
};
// The physical deck is straight for navigation, while the visible arch rises seventeen pixels.
function archAmount(x) {
  const span = Math.abs(x - WORLD.bridge.x) / 76;
  return span < 1 ? 1-Math.pow(span,1.8) : 0;
}
export function bridgeScreenY(x,y) {
  if(y<352 || y>377) return y;
  const crest=archAmount(x);
  return y-crest*(17+(y-WORLD.bridge.y)*.29);
}
export function bridgeGroundPoint(x,y) {
  const crest=archAmount(x);
  if(!crest || y<bridgeScreenY(x,352) || y>bridgeScreenY(x,377))return {x,y};
  return {x,y:WORLD.bridge.y+(y-WORLD.bridge.y+17*crest)/(1-.29*crest)};
}
const RIVER = [[0,630,15],[90,630,19],[138,652,24],[186,681,32],[236,663,45],
 [278,629,55],[320,620,53],[365,619,49],[401,624,52],[449,599,60],[492,565,62],
 [536,571,65],[582,588,73],[640,575,86]];
const clamp = (n,a,b) => Math.max(a,Math.min(b,n));
export function riverBanks(y) {
  const yy=clamp(y,0,H);
  let i=1; while(i<RIVER.length-1 && yy>RIVER[i][0]) i++;
  const a=RIVER[i-1], b=RIVER[i], t=(yy-a[0])/(b[0]-a[0]), s=t*t*(3-2*t);
  const c=a[1]+(b[1]-a[1])*s;
  const head=clamp((yy-123)/59,0,1);
  const width=(a[2]+(b[2]-a[2])*s)*(.06+.94*head);
  return {left:Math.round(c-width+1.8*Math.sin(yy*.13)+Math.sin(yy*.28)),right: Math.round(c+width+2*Math.sin(yy*.09+.4))};
}
const footprints = {house:[.40,.29], shop:[.36,.26], cottage:[.40,.25], pine:[.085,.085],
  blossom:[.095,.07],bamboo:[.26,.12],rock:[.32,.41],stele:[.35,.15],fence:[.48,.22],
  basket:[.36,.32],lantern:[.16,.1],willow:[.08,.075],handcart:[.39,.30],dryingRack:[.45,.15]};
const solids = objects.filter(o=>footprints[o.kind]).map(o=>{
  const [u,v]=footprints[o.kind];return {x0:o.x-u*o.w-2,x1:o.x+u*o.w+2,y0:o.y-v*o.h-2,y1:o.y+1};
});
export function canWalk(x,y) {
  if (!Number.isFinite(x+y) || x<28 || x>1014 || y<172 || y>604) return false;
  const b=riverBanks(y);
  if (x>b.left-5 && x<b.right+5 && !(y>=353 && y<=376 && x>537 && x<701)) return false;
  return !solids.some(r=>x>r.x0 && x<r.x1 && y>r.y0 && y<r.y1);
}

function rand(seed) {
  return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
}
const brush = (g,c,x,y,w=1,h=1) => {g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),Math.ceil(w),Math.ceil(h));};
// Integer scan conversion keeps thin silk, grass and eaves on the same pixel grid.
function shape(g,c,points) {
  const lo=Math.max(0,Math.ceil(Math.min(...points.map(p=>p[1]))));
  const hi=Math.min(H-1,Math.ceil(Math.max(...points.map(p=>p[1]))));
  g.fillStyle=c;
  for(let y=lo;y<=hi;y++) {
    const hits=[];
    for(let j=0,k=points.length-1;j<points.length;k=j++) {
      const a=points[k],b=points[j];
      if((a[1]<=y+.5 && b[1]>y+.5)||(b[1]<=y+.5 && a[1]>y+.5))
        hits.push(a[0]+(y+.5-a[1])*(b[0]-a[0])/(b[1]-a[1]));
    }
    hits.sort((a,b)=>a-b);
    for(let j=0;j+1<hits.length;j+=2) g.fillRect(Math.round(hits[j]),y,Math.max(1,Math.round(hits[j+1])-Math.round(hits[j])),1);
  }
}
function line(g,c,x1,y1,x2,y2,size=1) {
  const steps=Math.max(Math.abs(x2-x1),Math.abs(y2-y1),1);
  g.fillStyle=c;
  for(let i=0;i<=steps;i++) g.fillRect(Math.round(x1+(x2-x1)*i/steps),Math.round(y1+(y2-y1)*i/steps),size,size);
}
function ellipse(g,c,x,y,rx,ry) {
  g.fillStyle=c;
  for(let h=-Math.floor(ry);h<=ry;h++){
    const span=Math.round(rx*Math.sqrt(Math.max(0,1-h*h/(ry*ry))));
    g.fillRect(Math.round(x-span),Math.round(y+h),span*2+1,1);
  }
}
// Single clumps share an indirect-light purple base, warm higher planes, staggered contour.
function bush(g,x,y,s,colors,r) {
  const [shade,mid,lit,tip]=colors;
  ellipse(g,shade,x+2*s,y+1*s,9*s,2*s);
  const masses=[[-5,-2,5,3],[3,-3,7,4],[-1,-6,5,4],[8,-1,4,2]];
  for(const [dx,dy,rx,ry] of masses) {
    ellipse(g,mid,x+dx*s,y+dy*s,rx*s,ry*s);
    ellipse(g,lit,x+(dx-1)*s,y+(dy-1)*s,(rx-1)*s,Math.max(1,(ry-1)*s));
  }
  for(let i=0;i<9*s;i++){
    const dx=(r()-.5)*14*s,dy=-r()*6*s;
    brush(g,tip,x+dx,y-3*s+dy,1+r()*2*s,1);
  }
}
function farPine(g,x,y,s,shade,lit) {
  line(g,shade,x,y-10*s,x,y,Math.max(1,Math.round(s)));
  for(let j=0;j<3;j++){
    const h=3+j*2;const yy=y-(9-j*2.6)*s;
    shape(g,shade,[[x,yy-3*s],[x-h*s,yy+2*s],[x-1*s,yy+s],[x+h*s,yy+2*s]]);
    line(g,lit,x-1*s,yy,x-h*s,yy+2*s);
  }
}
function backdrop(g,r) {
  brush(g,'#aaC8b6',0,0,W,H);
  for(let yy=0;yy<99;yy++){
    const t=yy/99;const R=Math.round(171+53*t), G=Math.round(205+22*t),B=Math.round(201-4*t);
    brush(g,'rgb('+R+','+G+','+B+')',0,yy,W,1);
  }
  ellipse(g,'#f5e8b8',277,32,13,13); ellipse(g,'#f7ebc6',276,31,10,10);
  for(let i=0;i<29;i++){
    const x=r()*W,y=7+r()*60,w=7+r()*32;
    brush(g,'#dce4ce',x,y,w,1);brush(g,'#e8e9d4',x+3,y+1,w*1.5,1);
  }
  // Peaks are individual folded ridges with illuminated striations and winding mist shelves.
  function peaks(series,base,color,shadow,light,step) {
    for (const [x,top,width,skew] of series) {
      const left=x-width*.59,right=x+width*.64;
      const dh=base-top;
      // The ridges split at saddles and flat ledges, each with its own profile.
      const cleft=Math.sin(x*11)>.04;
      const p=cleft?[[left,base],[x-width*.39,top+dh*.85],[x-width*.30,top+dh*.64],
        [x-width*.23,top+dh*.62],[x-width*.20,top+dh*.37],[x-width*.164,top+dh*.29],
        [x-width*.138,top+dh*.36],[x-width*.121,top+dh*.45],[x-width*.084,top+dh*.26],
        [x-width*.076,top+dh*.1],[x-width*.038,top+1],[x,top],[x+width*.032,top+4],
        [x+width*.046,top+dh*.21],[x+width*.077,top+dh*.28],[x+width*.106,top+dh*.23],
        [x+width*.134,top+dh*.25],[x+width*.149,top+dh*.43],[x+width*.218,top+dh*.68],
        [x+width*.339,top+dh*.72],[right,base]]:
        [[left,base],[left+width*.14,base-9],[x-width*.22,top+dh*.57],[x-width*.14,top+dh*.44],
        [x-width*.10,top+dh*.19],[x-width*.069,top+dh*.15],[x-width*.037,top+3],[x,top],
        [x+width*.023,top+2],[x+width*.043,top+dh*.12],[x+width*.08,top+dh*.12],[x+skew,top+dh*.26],
        [x+width*.21,top+dh*.60],[x+width*.29,top+dh*.64],[x+width*.38,top+dh*.78],[right,base]];
      // Hand-broken stone contours keep the silhouettes from reading as pyramids.
      const rim=[];
      for(let i=1;i<p.length;i++){
        const [ax,ay]=p[i-1],[bx,by]=p[i];
        const n=Math.max(1,Math.ceil((Math.abs(bx-ax)+Math.abs(by-ay))/9));
        rim.push([ax,ay]);
        for(let j=1;j<n;j++){
          const t=j/n;
          rim.push([ax+(bx-ax)*t+(r()-.5)*3.7,ay+(by-ay)*t+(r()-.5)*4.4]);
        }
      }
      rim.push(p[p.length-1]);shape(g,color,rim);
      shape(g,shadow,[[x,top+2],[x+skew,top+13],[x+width*.25,top+(base-top)*.68],[right,base],[x-width*.07,base],[x+3,top+(base-top)*.58],[x-3,top+(base-top)*.49],[x+width*.025,top+12]]);
      for(let j=0;j<3;j++){
        const t=.23+j*.18,xx=x-width*(.025+t*.18),yy=top+t*(base-top);
        shape(g,light,[[xx-1,yy],[xx+width*.02,yy+3],[xx-width*.023,yy+9],[xx-width*.011,yy+8],
          [xx-width*.039,yy+17],[xx-width*.09,yy+22],[xx-width*.056,yy+12],[xx-width*.065,yy+13]]);
      }
      for(let k=0;k<8;k++){
        const yy=top+(base-top)*(.2+k*.086),xx=x-(yy-top)*.27;
        line(g,light,xx-2,yy,xx-3-r()*9*step,yy+3+r()*4*step);
      }
    }
  }
  peaks([[-20,42,235,13],[64,31,156,15],[182,47,224,12],[269,57,188,17],[391,19,320,19],[442,31,139,10],[625,63,330,19],[824,13,213,12],[869,28,124,9],[1010,36,278,25]],112,'#a4c8bf','#92b9b3','#c6d8c8',.7);
  peaks([[-12,42,225,15],[116,63,258,12],[286,75,198,14],[411,45,168,13],[466,51,118,12],[534,65,125,7],[791,54,251,19],[948,39,284,17]],126,'#89b1a7','#75a19d','#abc6b4',1);
  for(let i=0;i<76;i++){
    const x=r()*W,y=73+r()*37;
    brush(g,r()>.5?'#b0c8b5':'#c0d2bd',x,y,7+r()*36,1);
  }
  // A mountain monastery sits on a single narrow spur above the stream's headwater.
  shape(g,'#7b9d8d',[[598,121],[624,102],[640,101],[650,95],[671,95],[685,105],[712,114],[729,132],[598,132]]);
  for(const [cx,base,floors] of [[665,96,3],[647,99,1],[677,100,1]]){
    for(let k=0;k<floors;k++){
      const w=7-k,y=base-k*4;
      brush(g,'#6e8d80',cx-w*.45,y-3,w,3);brush(g,'#b7bba0',cx-1,y-3,2,2);
      shape(g,'#587e76',[[cx-w-1,y-5],[cx-3,y-5],[cx,y-8],[cx+3,y-5],[cx+w,y-5],[cx+w+2,y-6],[cx+w-1,y-3],[cx-w+1,y-3]]);
    }
    if(floors>1)brush(g,'#5d8076',cx,base-18,1,5);
  }
  peaks([[-22,66,235,15],[153,87,260,18],[326,95,160,12],[475,79,207,14],[775,86,175,12],[947,68,275,12]],141,'#67978b','#54867c','#8caf99',.7);
  for(let x=-4;x<W+7;x+=3+r()*5){
    const y=119+7*Math.sin(x*.016)+5*Math.sin(x*.043);
    farPine(g,x,y,.47+r()*.56,'#57867c','#709581');
  }
  for(let x=0;x<W;x++){
    const y=Math.round(122+6*Math.sin(x*.011)+4*Math.sin(x*.027));
    brush(g,'#719883',x,y,1,142-y);brush(g,'#648b78',x,y+6,1,144-y);
  }
}
const lanes = [
  {width:17,points:[[18,435],[102,421],[173,397],[238,397],[297,382],[351,382],[418,363],[474,362],[520,371],[566,365],[674,365],[729,357],[772,340],[819,326],[868,331],[940,352],[1021,343]]},
  {width:12,points:[[423,362],[416,341],[389,318],[372,292],[362,275],[329,267],[270,277],[213,276],[167,292],[120,316],[73,322]]},
  {width:9,points:[[371,294],[399,288],[434,281],[476,286],[510,301],[544,301]]},
  {width:11,points:[[474,362],[459,396],[443,417],[426,435],[403,457],[365,478],[345,504],[326,541],[300,579],[269,626]]},
  {width:9,points:[[238,396],[254,374],[277,360],[312,357]]},
  {width:8,points:[[733,356],[730,385],[746,415],[775,439],[787,470],[812,500],[853,522],[865,551],[888,575],[908,614]]},
  {width:8,points:[[830,329],[846,307],[860,279],[853,260],[828,238],[822,203],[798,181]]},
  {width:7,points:[[172,397],[166,369],[154,350],[137,328],[128,311],[115,290]]}
];
// Distance maps are baked once, then used to align crushed earth, mortar and stone courses.
function laneMask() {
  const mask=new Int8Array(W*H); mask.fill(-32);
  for(const path of lanes) for(let i=1;i<path.points.length;i++) {
    const [ax,ay]=path.points[i-1],[bx,by]=path.points[i];
    const dx=bx-ax,dy=(by-ay)*1.5,len=dx*dx+dy*dy,wide=path.width;
    for(let y=Math.max(145,Math.floor(Math.min(ay,by)-wide));y<Math.min(H,Math.ceil(Math.max(ay,by)+wide));y++)
      for(let x=Math.max(0,Math.floor(Math.min(ax,bx)-wide-3));x<Math.min(W,Math.ceil(Math.max(ax,bx)+wide+4));x++){
        const qx=x-ax,qy=(y-ay)*1.5,t=clamp((qx*dx+qy*dy)/len,0,1);
        const edge=wide-Math.hypot(qx-t*dx,qy-t*dy)+1.5*Math.sin(x*.17+y*.31)+.7*Math.sin(y*.33-x*.43);
        mask[y*W+x]=Math.max(mask[y*W+x],Math.round(edge));
      }
  }
  return mask;
}
function meadow(g,r,mask) {
  // Low terraces darken at the turn of each slope. Individual grass clusters follow these planes.
  const tones=['#8aa078','#90a57a','#96a97d','#9eaf80','#a6b384','#aab788','#afba8c'];
  for(let y=135;y<H;y++){
    let start=0,last=-1;
    for(let x=0;x<=W;x++){
      const v=3+1.21*Math.sin(x*.014+y*.028)+.75*Math.cos(x*.031-y*.041)+.68*Math.sin(x*.009-y*.019)+.32*Math.sin(x*.089+y*.061);
      const grit=.14*Math.sin(x*.71+y*1.05)+.09*Math.cos(x*.17-y*.83);
      const pass=x==W?-2:clamp(Math.floor(v+grit+.5),0,6);
      if (pass!=last){if(last>=0)brush(g,tones[last],start,y,x-start,1);start=x;last=pass;}
    }
  }
  // Horizontal ledges between the distant ridges and the first settlement.
  for(let layer=0;layer<3;layer++){
    const pts=[];for(let x=-8;x<W+10;x+=8)pts.push([x,131+layer*8+8*Math.sin(x*.012+layer)+4*Math.cos(x*.033+layer)+r()*3]);
    shape(g,['#819c80','#829d7a','#93a57c'][layer],[...pts,[W,162+layer*4],[0,162+layer*4]]);
  }
  for(let i=0;i<1880;i++){
    const x=r()*W,y=150+r()*500;
    if(mask[Math.floor(y)*W+Math.floor(x)]>0)continue;
    const s=.6+r()*.85,w=(2+r()*4)*s,h=(1+r()*2.5)*s;
    line(g,'#839969',x-w,y,x+w,y);
    line(g,r()>.55?'#8d9e6c':'#91a471',x,y,x-2*s,y-h);
    line(g,r()>.5?'#b8be83':'#a2b078',x+1,y-1,x+3*s,y-h);
    if(i%4===0)brush(g,'#c4c78e',x-2*s,y-h+1,2,1);
  }
  const meadowColors=['#647e62','#759262','#92a66b','#aeb677'];
  for(let i=0;i<104;i++){
    const x=r()*W,y=165+r()*466;
    if(mask[Math.round(y)*W+Math.round(x)]>-5 || (Math.abs(x-495)<30 && Math.abs(y-365)<20))continue;
    if(i%3===0)bush(g,x,y,.36+r()*.4,meadowColors,r);
  }
}
function stones(g,r,mask) {
  let last=-1,start=0;
  const dust=['#a3ad79','#b1b184','#bdb68c','#c4be97','#c8c29e'];
  for(let y=145;y<H;y++) {
    for(let x=0;x<=W;x++){
      const dist=x<W?mask[y*W+x]:-32;
      const t=dist<0?-1:dist<2?0:dist<4?1:dist<7?2:dist<11?3:4;
      if(t!==last){if(last>=0)brush(g,dust[last],start,y,x-start,1);start=x;last=t;}
    }
  }
  // Fitted shale at the crossroads, spaced rubble beyond. Weathered stones have a light top lip.
  const faces=['#a8ada2','#bac0ac','#bdc0a9','#a4b0a3','#c5c4aa','#b6b6a1','#bec4ae','#aeb9ac'];
  for(let row=0,y=147;y<H;y+=5,row++){
    let x=(row%2?-6:-2)-r()*8;
    while(x<W){
      const width=5+Math.floor(r()*12),yy=y+Math.floor(r()*2),h=2+Math.floor(r()*2);
      const xx=Math.round(x),cx=clamp(Math.floor(x+width/2),0,W-1);
      x+=width+1+Math.floor(r()*3);
      const dist=mask[yy*W+cx],chance=(cx>345 && cx<795 && yy>312 && yy<401)?.94:.72;
      if(dist<3||r()>chance||mask[yy*W+clamp(xx,0,W-1)]<1||mask[yy*W+clamp(xx+width,0,W-1)]<1)continue;
      const l=1+Math.floor(r()*2),face=faces[Math.floor(r()*faces.length)];
      const p=[[xx+l,yy],[xx+width-2,yy],[xx+width,yy+1],[xx+width-1,yy+h],[xx+2,yy+h+1],[xx,yy+h-1]];
      shape(g,'#8f998c',p);shape(g,face,p.map(([px,py])=>[px,py-1]));
      line(g,r()>.45?'#d3d2b8':'#c7cab3',xx+l,yy-1,xx+Math.max(l,width-3),yy-1);
      if(width>11&&r()>.63)line(g,'#a5ad99',xx+width*.55,yy,xx+width*.7,yy+2);
    }
  }
}
function tilledBed(g,r,x,y,w,h,green) {
  shape(g,'#849365',[[x-4,y+2],[x+w-7,y-2],[x+w+10,y+h],[x+4,y+h+4]]);
  shape(g,'#9a9270',[[x,y],[x+w-8,y-3],[x+w+7,y+h-1],[x+5,y+h+2]]);
  for(let j=2;j<h;j+=4){
    const lean=j*.42;
    line(g,'#716d53',x+lean,y+j,x+w-8+lean,y+j-3,2);
    line(g,'#b7a77e',x+lean,y+j-1,x+w-8+lean,y+j-4);
    for(let i=4;i<w-10;i+=5+r()*3){
      const xx=x+i+lean,yy=y+j-i/w*3;
      line(g,'#5c7955',xx,yy,xx-2,yy-3);line(g,green,xx-1,yy-1,xx+1,yy-3);
      if(r()>.48)brush(g,'#c3b879',xx-2,yy-3,2,1);
    }
  }
}
function cottagesLand(g,r) {
  tilledBed(g,r,205,466,67,16,'#a8b576');tilledBed(g,r,201,486,81,13,'#8d9e61');
  tilledBed(g,r,280,494,37,22,'#92a163');tilledBed(g,r,121,440,40,12,'#b2b480');
  tilledBed(g,r,417,217,31,11,'#a7b378');tilledBed(g,r,804,420,51,15,'#95ac71');
  const stones=['#949880','#a5a78b','#b2b39a','#a0a78b'];
  // Village terraces were laid with local slate. Show the retaining faces along the houses.
  const walls=[[140,282,61,-5],[363,310,92,-1],[64,434,65,-5],[769,309,29,-5],[854,319,31,3]];
  for(const [x,y,w,slope] of walls){
    for(let i=0;i<w;i+=7){const xx=x+i,yy=y+Math.round(slope*i/w),h=3+(i%3);
      brush(g,'#76826d',xx,yy,8,h+2);brush(g,stones[(i+w)%4],xx,yy,6,h);brush(g,'#c1c4a3',xx+1,yy-1,5,1);
    }
  }
}
function cobble(g,x,y,s,bright=false) {
  const ax=Math.round(s),ay=Math.max(1,Math.round(s*.53));
  shape(g,'#517d78',[[x-ax-2,y],[x-ax*.4,y+ay+3],[x+ax,y+ay+1],[x+ax+3,y-1]]);
  shape(g,bright?'#748d7e':'#66817a',[[x-ax,y-1],[x-ax*.3,y-ay],[x+ax*.6,y-ay+1],[x+ax,y],[x+ax*.7,y+ay],[x-ax*.55,y+ay]]);
  shape(g,bright?'#acb49a':'#91a99a',[[x-ax,y-1],[x-ax*.4,y-ay-1],[x+ax*.5,y-ay],[x+ax*.72,y-1],[x-ax*.4,y+1]]);
  if(s>5)line(g,'#bcc0a4',x-ax*.75,y-2,x-ax*.15,y-ay);
}
function creek(g,r) {
  for(let y=124;y<H;y++){
    const b=riverBanks(y),width=Math.max(1,b.right-b.left);const edge=Math.min(1,width/44);
    if(width<13){brush(g,width<6?'#a2bba4':'#87b2a4',b.left,y,width,1);continue;}
    const center=(b.left+b.right)/2;
    brush(g,'#89977b',b.left-5,y,width+10);
    brush(g,'#b5b59a',b.left-3,y,width+6);
    brush(g,'#6a8378',b.left,y,width);
    brush(g,'#88b4a0',b.left+2,y,width-4);
    brush(g,'#79b5a5',b.left+5*edge,y,width-10*edge);
    const a=(4+3*Math.sin(y*.031))*edge;
    brush(g,'#61a49b',b.left+(8+a)*edge,y,width-(18+a)*edge);
    brush(g,'#51988f',b.left+(11+3*a)*edge,y,width*.59);
    brush(g,'#4a8d88',center+(-6+Math.sin(y*.03)*9)*edge,y,Math.max(2,width*(.19+.055*Math.sin(y*.085))));
    
  }
  for(let j=0;j<48;j++){
    const y=184+r()*445,b=riverBanks(y),xx=b.left+(b.right-b.left)*(.15+r()*.71);
    const sw=3+r()*7,sh=1+r()*2;
    line(g,'#74ada1',xx-sw,y+sh,xx-sw*.4,y);line(g,'#80b6a6',xx-sw*.4,y,xx+sw*.5,y);
    if(j%3===0)brush(g,'#a7ccae',xx+sw*.55,y,2,1);
  }
  for(let i=0;i<420;i++){
    const y=145+r()*486,b=riverBanks(y),left=r()>.50,off=r()**1.7*14;
    const x=left?b.left+off:b.right-off;
    if(Math.abs(y-365)<17)continue;
    const len=1+r()*6;
    brush(g,r()>.48?'#98bba3':'#84b5a1',x,y,len,1);
    if(i%9===1)brush(g,'#adc9ae',x+3,y-1,len*.6,1);
  }
  // Exposed rock shelves and gravel collect on the inside of each bend.
  const shoals=[[1,173,10],[-1,216,13],[1,271,16],[-1,310,11],[1,332,7],
  [-1,403,16],[1,424,11],[-1,468,14],[1,501,20],[-1,553,15],[1,591,13]];
  for(const [side,cy,n] of shoals)for(let j=0;j<n;j++){
    const y=cy+(r()-.5)*25,b=riverBanks(y),x=(side<0?b.left:b.right)-side*(r()**2*12-2);
    cobble(g,x,y,1+r()**2*6,true);
  }
  for(const [side,cy,dx,scale] of [[-1,243,15,5],[1,284,24,7],[1,328,11,4],[-1,408,18,7],[1,429,16,5],[-1,511,28,8],[1,556,33,6],[-1,469,15,3]]) {
    const b=riverBanks(cy),x=side<0?b.left+dx:b.right-dx;
    cobble(g,x,cy,scale,true);brush(g,'#b2d3ba',x-scale,cy+scale*.62,scale*1.5,1);
    brush(g,'#88b9a7',x+3,cy+scale*.62+2,scale*1.5,1);
  }
  // Reeds bend in light from the upper left. Scale increases toward the near bank.
  for(let j=0;j<128;j++){
    const y=154+r()*478,b=riverBanks(y),side=r()>.5;
    if(Math.abs(y-365)<24)continue;
    const x=side?b.left-r()*4:b.right+r()*4,s=.48+r()*.75;
    for(let i=0;i<4;i++){const xx=x+i*1.4,tilt=(i-1.5)*1.1,h=(3+r()*6)*s;
      line(g,'#698969',xx,y,xx+tilt,y-h);brush(g,'#a0ae78',xx+tilt,y-h,1,2);
      if(j%7===0)brush(g,'#967a55',xx+tilt,y-h-2,1,2);}
  }
}
function flowerPatch(g,r,x,y,w,h,palette,count) {
  for(let i=0;i<count;i++){
    const a=r()*Math.PI*2,d=Math.sqrt(r()),xx=x+Math.cos(a)*w*d,yy=y+Math.sin(a)*h*d;
    const stem=2+Math.floor(r()*4);
    line(g,'#6d8d66',xx,yy,xx-1,yy-stem);brush(g,palette[i%palette.length],xx-2,yy-stem-1,2+(i%3===0),1);
    if(i%3===0){brush(g,'#d8c992',xx,yy-stem-1);brush(g,'#8a9d6c',xx+1,yy-2,2,1);}
  }
}
function accents(g,r) {
  const sage=['#637d61','#718b61','#8ba26a','#a8b677'];
  const dark=['#536f5b','#648563','#7c9868','#9baa70'];
  const patches=[[505,337,19,6],[529,394,22,7],[480,318,12,4],[373,359,11,5],
    [400,384,17,4],[438,450,21,8],[494,438,16,5],[293,414,20,6],[268,295,15,5],
    [559,290,21,7],[719,315,21,6],[735,382,15,5],[763,377,13,6],[855,354,12,5],
    [871,389,24,9],[811,290,17,4],[683,456,18,7],[545,484,11,5],[993,391,17,6],
    [342,318,22,4],[472,258,9,4],[217,346,9,4],[166,448,12,6],[203,532,19,5],
    [354,511,10,6],[796,453,11,4],[945,540,16,8],[472,553,21,8]];
  const flowers=[['#eee5b6','#d9dba9','#e9dfa3'],['#a597ad','#c5acc0','#dcbbcb'],['#e2c76d','#ddd48b','#c8bd6c']];
  for(let i=0;i<patches.length;i++){
    const [x,y,w,h]=patches[i];bush(g,x+w*.6,y+3,.43+r()*.40,i%3===0?dark:sage,r);
    if(i%2===0)bush(g,x-w*.85,y,.36+r()*.4,sage,r);
    flowerPatch(g,r,x,y,w,h,flowers[i%3],Math.floor(w*.85));
  }
  // A little boathouse landing and mooring stakes on the lower reach.
  const dockX=525,dockY=476;
  for(let j=0;j<6;j++){
    brush(g,'#746e52',dockX,dockY+j*2,21,2);brush(g,j%2?'#a69a71':'#b7a882',dockX,dockY+j*2,21,1);
  }
  for(const xx of [dockX+1,dockX+19]){brush(g,'#77755a',xx,dockY-4,2,9);brush(g,'#c9b491',xx,dockY-5,2,1);}
}
let cached;
export function createGround() {
  if(cached)return cached;
  const c=document.createElement('canvas');c.width=W;c.height=H;
  const g=c.getContext('2d',{alpha:false});g.imageSmoothingEnabled=false;
  const r=rand(726451),mask=laneMask();
  backdrop(g,r);meadow(g,r,mask);woodland(g,r,mask);forecourts(g,r);stones(g,r,mask);cottagesLand(g,r);courtyards(g,r);creek(g,r);streamHead(g,r);accents(g,r);homestead(g,r);
  cached=c;return c;
}
function woodland(g,r,mask) {
  const formations=[
    [75,285,79,24],[210,251,59,21],[514,218,71,22],[731,244,69,24],[907,251,62,23],
    [965,351,70,24],[163,509,90,31],[41,526,89,40],[453,536,65,31],[680,538,61,31],
    [942,564,110,40],[52,625,110,35],[374,606,61,25],[1011,503,70,28],[860,468,55,18]];
  const palettes=[['#657f68','#6f8d66','#89a472','#a7b681'],['#617d65','#6e8c63','#87a06a','#a0b079']];
  for(let i=0;i<formations.length;i++){
    const [cx,cy,rx,ry]=formations[i];
    const points=[];
    for(let j=0;j<28;j++){const a=j/28*6.283,k=.81+r()*.23;points.push([cx+Math.cos(a)*rx*k,cy+Math.sin(a)*ry*k]);}
    shape(g,'#8ba178',points);
    shape(g,'#829b73',points.map(([x,y])=>[cx+(x-cx)*.77,cy+(y-cy)*.79]));
    const spots=[];
    for(let j=0;j<Math.floor(rx*.31);j++){
      const a=r()*6.283,k=Math.sqrt(r()),x=cx+Math.cos(a)*rx*k,y=cy+Math.sin(a)*ry*k;
      if(mask[clamp(Math.floor(y),0,H-1)*W+clamp(Math.floor(x),0,W-1)]>-4)continue;
      spots.push([x,y,.28+r()*.65]);
    }
    for(const [x,y,s] of spots.sort((a,b)=>a[1]-b[1])) {
      if(r()>.65){
        for(let n=-2;n<=2;n++){
          const h=(4+r()*4)*s,dx=n*(1.1+s*.7),yy=y-(3-Math.abs(n))*s;
          line(g,'#6e8b65',x,y,x+dx*1.6,yy-h);
          brush(g,'#a4b478',x+dx*1.6,yy-h,2,1);
        }
      }else bush(g,x,y,s,palettes[i%2],r);
    }
  }
}
function homestead(g,r) {
  // Soft deposited silt glints along the lower mooring.
  for(let j=0;j<8;j++)brush(g,j%2?'#94b6a0':'#9ac2aa',538+j,481+Math.sin(j)*2,j%3+2,1);
  // A stack of split fuel, and two earthenware jars next to the old house.
  for(const [xx,yy] of [[488,281],[127,419]]){
    for(let j=0;j<3;j++)for(let i=0;i<4-j;i++){
      const a=xx+i*4+j*1.8,b=yy-j*2;
      line(g,'#797258',a,b,a+7,b-3,2);brush(g,'#c6ab82',a,b-1,3,2);brush(g,'#9d875f',a+1,b,1,1);
    }
    for(let i=0;i<2;i++){const a=xx-9-i*5,b=yy-1-i;
      ellipse(g,'#8e7963',a,b-2,3,3);brush(g,'#b59072',a-2,b-4,3,3);
      brush(g,'#675c4d',a-1,b-5,3,1);brush(g,'#c3a788',a-2,b-5,1,1);}
  }
  // Fallen blossom drifts break gently across the green verge below each crown.
  for (const b of objects.filter(o=>o.kind==='blossom')) for(let i=0;i<45;i++) {
    const dx=(r()-.4)*b.w*.87,y=b.y+2+(r()-.5)*11+dx*.09;
    if(y>=H)continue;
    brush(g,i%3===0?'#dcb1a6':'#c9ae9a',b.x+dx,y,i%4===0?2:1,1);
  }
}
function courtyards(g,r) {
  // The meditation platform sits on an older ring of broken shale and moss.
  for(let i=0;i<20;i++){
    const a=(i/20)*Math.PI*2,rx=48+(i%3)*2,ry=19+(i%3);
    if(Math.sin(a)>.18&&Math.cos(a)<-.3)continue;
    const x=827+Math.cos(a)*rx,y=321+Math.sin(a)*ry;
    const w=3+r()*4;
    shape(g,'#879782',[[x-w,y],[x-1,y-2],[x+w-1,y-2],[x+w,y+1],[x+1,y+2],[x-w,y+1]]);
    brush(g,'#bfc0a1',x-w+2,y-2,w,1);
    if(i%3===0)brush(g,'#8eaa78',x+w-1,y,3,1);
  }
  // Weathered stone doorsteps and a woven mat ground each occupied house.
  for(const [cx,y,w] of [[445,278,28],[229,257,19],[301,351,37],[109,423,19]]){
    for(let j=0;j<3;j++){
      const left=cx-w-j*.8,len=w*2+j*2;
      brush(g,'#8c9a89',left,y+j*2,len,2);brush(g,'#b8baa4',left+1,y+j*2,len-2,1);
      brush(g,'#949e8d',left+w+(j%2)*3,y+j*2,1,2);
    }
  }
  for(let j=0;j<5;j++){brush(g,j%2?'#a9956e':'#b9a37b',304,358+j,11,1);}
  for(let i=0;i<5;i++)brush(g,'#d1bc92',304+i*2,358,1,4);
}
function forecourts(g,r) {
  const yards=[[443,273,83,26],[295,348,63,24],[221,251,56,20],[108,420,46,19],[159,183,40,12],[371,181,32,12]];
  for(const [cx,cy,rx,ry] of yards){
    const p=[];
    for(let i=0;i<19;i++){const a=i/19*Math.PI*2,k=.84+r()*.19;p.push([cx+Math.cos(a)*rx*k,cy+Math.sin(a)*ry*k]);}
    shape(g,'#a5ad87',p);
    shape(g,'#b0b28f',p.map(([x,y])=>[cx+(x-cx)*.84,cy+(y-cy)*.83]));
    for(let i=0;i<rx*.7;i++){
      const a=r()*6.283,k=Math.sqrt(r()),xx=cx+Math.cos(a)*rx*.89*k,yy=cy+Math.sin(a)*ry*.92*k;
      brush(g,i%3===0?'#9da787':'#babe9b',xx,yy,1+r()*3,1);
    }
  }
}
function streamHead(g,r) {
  // A stand of far river birch and conifers hides where the valley turns upstream.
  for(let i=0;i<4;i++) {
    const cx=[592,625,662,689][i],cy=[145,135,144,150][i];
    for(let j=0;j<12;j++){
      const xx=cx+(r()-.5)*42, yy=cy+(r()-.5)*8;
      farPine(g,xx,yy,.40+r()*.53,'#72927d','#88a387');
    }
  }
  for(let i=0;i<15;i++){
    const x=597+r()*86,y=128+r()*10;
    brush(g,i%2?'#aac0ac':'#a7bda8',x,y,4+r()*9,1);
  }
}
