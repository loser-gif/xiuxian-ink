import { WORLD,riverBanks } from './world.js';
import { drawObject } from './sprites.js';

const W=WORLD.width, H=WORLD.height;
const cut=(n)=>Math.max(0,Math.min(1,n));
const smooth=(n)=>{const t=cut(n);return t*t*(3-2*t);};
function between(v,a,b,c,d) {return smooth((v-a)/(b-a))*(1-smooth((v-c)/(d-c)));}
const smokeVents=[[467,167],[326,260],[249,182],[130,355]];
const lampposts=WORLD.objects.filter(o=>o.kind==='lantern');
const trees=WORLD.objects.filter(o=>['bamboo','pine','blossom','willow'].includes(o.kind));
const huts=WORLD.objects.filter(o=>['house','cottage','shop'].includes(o.kind));
const inShot=(x,y,c,m=24)=>x>=c.x-m&&x<=c.x+c.w+m&&y>=c.y-m&&y<=c.y+c.h+m;
const pix=(g,x,y,w,h)=>g.fillRect(Math.round(x),Math.round(y),w,h);
let seed=17829;
function next(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
const ripples=Array.from({length:154},()=>({y:139+next()*501,u:.09+next()*.82,s:next()*6.29,w:2+next()*9}));
const motes=Array.from({length:67},()=>({x:next()*W,y:next()*H,a:next()*6.28,v:.6+next()*.48}));
const birds=[[0,0],[8,-3],[15,0],[24,3],[31,1]];
const petals=[...WORLD.objects.filter(o=>o.kind==='blossom')].flatMap(tree=>
  Array.from({length:7},()=>({x:tree.x+(next()-.55)*tree.w*.7,y:tree.y-tree.h*.75+next()*9,a:next()*6.29,period:7+next()*7})));
const leafShadows=trees.flatMap(tree=>Array.from({length:8},()=>({
  x:tree.x+(next()-.34)*tree.w*.87,y:tree.y+(next()-.4)*tree.w*.19,
  w:2+Math.floor(next()*6),seed:next()*8
})));
// Bake the inverted bridge, bamboo and willow cutouts through a per-row river mask.
const mirrorArea={x:474,y:196,w:252,h:318};
const mirrorFrames=[];
function reflectedSprites(phase) {
  if(mirrorFrames[phase])return mirrorFrames[phase];
  const box=mirrorArea,c=document.createElement('canvas');
  c.width=box.w;c.height=box.h;
  const v=c.getContext('2d');
  const nearWater=WORLD.objects.filter(o=>['bridge','bamboo','willow'].includes(o.kind) &&
    o.x+o.w/2>box.x && o.x-o.w/2<box.x+box.w && o.y>=box.y && o.y<box.y+box.h);
  for(const o of nearWater){
    const source=document.createElement('canvas');source.width=o.w;source.height=o.h;
    drawObject(source.getContext('2d'),{...o,x:o.w/2,y:o.h},0);
    const end=Math.floor(o.h*.45);
    for(let dy=0;dy<end;dy++){
      const y=o.y+dy-1;
      if((dy+phase)%8===0)continue;
      const b=riverBanks(y),shift=Math.round(Math.sin(dy*.74+phase*1.65)*1.8);
      const x=Math.round(o.x-o.w*.5)+shift,l=Math.max(x,b.left+2),h=Math.min(x+o.w,b.right-2);
      if(h<=l)continue;
      v.globalAlpha=(o.kind==='bridge'?.26:.22)*(1-dy/end);
      v.drawImage(source,l-x,o.h-1-Math.floor(dy/.45),h-l,1,l-box.x,y-box.y,h-l,1);
    }
  }
  mirrorFrames[phase]=c;return c;
}
function water(g,t,p,c,low){
  if(c.x+c.w>mirrorArea.x && c.x<mirrorArea.x+mirrorArea.w &&
      c.y+c.h>mirrorArea.y && c.y<mirrorArea.y+mirrorArea.h){
    g.drawImage(reflectedSprites(low?0:Math.floor(t*2)%3),mirrorArea.x,mirrorArea.y);
  }
  const dusk=between(p,.38,.52,.60,.72),night=between(p,.57,.70,.91,1.01);
  for(let i=0;i<ripples.length;i+=low?2:1){
    const r=ripples[i],y=r.y+Math.sin(t*.22+r.s)*2.1;
    if(y<c.y-2||y>c.y+c.h+2)continue;
    const b=riverBanks(y),x=b.left+(b.right-b.left)*r.u+Math.sin(t*.4+r.s)*2;
    if(!inShot(x,y,c))continue;
    const blink=.5+.5*Math.sin(r.s+t*.83);
    g.fillStyle=night>.5?(blink>.76?'#a0c3b9':'#72a99f'):dusk>.56&&r.u>.2&&r.u<.57?
      (blink>.60?'#edcf8f':'#bbbd91'):(blink>.83?'#c7dcc2':blink>.44?'#a2c8b4':'#80b5a7');
    pix(g,x,y,Math.max(1,Math.round(r.w*(.35+blink*.75))),1);
    if(blink>.82&&!low)pix(g,x+1,y+2,Math.max(1,Math.round(r.w*.5)),1);
  }
  for(const [x,y] of [[652,284],[592,408],[626,429],[535,511],[572,243],[592,468]]){
    if(!inShot(x,y,c))continue;
    const k=(y*.071+t*.37)%1, w=Math.round(3+k*9);
    g.globalAlpha=(1-k)*.57;g.fillStyle='#b9d3ba';
    pix(g,x-w,y+k*4,w*.6|0,1);pix(g,x+w*.25,y+k*4+1,Math.ceil(w*.6),1);
  }
  g.globalAlpha=1;
}
function cast(g,t,p,c,low) {
  const sun=Math.cos(p*6.283-.35),length=5+Math.abs(sun)*9, shade=.13+Math.max(0,sun)*.08;
  g.fillStyle='#3a564f';g.globalAlpha=shade;
  for(const o of huts){
    if(!inShot(o.x,o.y,c,110))continue;
    const dx=sun*(o.w*.12+5),dy=4+Math.abs(sun)*o.h*.12,w=o.w*.39;
    g.beginPath();
    g.moveTo(Math.round(o.x-w),o.y-4);g.lineTo(Math.round(o.x+w),o.y-5);
    g.lineTo(Math.round(o.x+w+dx),Math.round(o.y-3+dy));g.lineTo(Math.round(o.x-w+dx),Math.round(o.y-2+dy));g.closePath();g.fill();
  }
  for(const o of trees) {
    if(!inShot(o.x,o.y,c,100))continue;
    for(let k=0;k<3;k++){
      const offset=(k-1)*o.w*.15,xx=Math.round(o.x+sun*length+offset),yy=Math.round(o.y-1+Math.sin(k*7+o.x)*o.w*.035);
      g.beginPath();g.ellipse(xx,yy,o.w*(.16+.02*k),o.w*(.048+.009*k),0,0,Math.PI*2);g.fill();
    }
  }
  if(!low){g.fillStyle='#597256';g.globalAlpha=.26;
    for(const f of leafShadows) if(inShot(f.x,f.y,c)){
      pix(g,f.x+Math.sin(t*.63+f.seed)*1.1+sun*length,f.y,f.w,1);
    }
  }
  g.globalAlpha=1;
}
function glow(g,x,y,r,rgba) {
  const bloom=g.createRadialGradient(x,y,1,x,y,r);
  bloom.addColorStop(0,'rgba('+rgba+',.60)');bloom.addColorStop(.37,'rgba('+rgba+',.24)');
  bloom.addColorStop(1,'rgba('+rgba+',0)');
  g.fillStyle=bloom;g.fillRect(x-r,y-r,r*2,r*2);
}
function atmosphere(g,t,p,c,low,raining) {
  const dusk=between(p,.36,.52,.59,.7),night=between(p,.56,.73,.90,1.00);
  if(dusk>0){g.fillStyle='rgba(227,157,101,'+(dusk*.14)+')';g.fillRect(c.x,c.y,c.w,c.h);}
  if(night>0){g.fillStyle='rgba(15,36,61,'+(night*.69)+')';g.fillRect(c.x,c.y,c.w,c.h);}
  if(raining){g.fillStyle='rgba(69,97,106,.13)';g.fillRect(c.x,c.y,c.w,c.h);}
  const warmth=Math.min(1,dusk*.65+night);
  if(warmth>.02){
    g.globalAlpha=warmth;
    for(const o of lampposts){if(!inShot(o.x,o.y,c,40))continue;
      const x=o.x+1,y=o.y-o.h*.68,fl=1+Math.sin(t*2.9+x)*.035;
      glow(g,x,y,(low?17:25)*fl,'255,189,98');g.fillStyle='#f7d295';pix(g,x-1,y-1,3,2);}
    for(const o of huts){if(!inShot(o.x,o.y,c,70))continue;
      glow(g,o.x+o.w*.165,o.y-o.h*.21,(low?12:19),'235,169,88');}
    g.globalAlpha=1;
  }
  if(!low&&!raining) {
    for(const [xx,yy] of smokeVents){if(!inShot(xx,yy,c,32))continue;
      for(let j=0;j<4;j++){const a=(t*.14+j*.25)%1, x=xx+Math.sin(a*5+xx)*3+a*7, y=yy-a*26;
        g.fillStyle='#e2e2ce';g.globalAlpha=.26*(1-a);pix(g,x,y,3+Math.floor(a*5),1);pix(g,x+1,y+1,2+Math.floor(a*3),1);}
    }
    g.globalAlpha=1;
  }
  if(!low&&!raining&&p<.64) {
    const bx=(t*4.1+178)%(W+55)-28,by=52+Math.sin(t*.079)*9;
    g.fillStyle='#76938a';
    for(let i=0;i<birds.length;i++){
      const x=bx+birds[i][0],y=by+birds[i][1],f=Math.sin(t*4.3+i)>.2?-1:1;
      if(!inShot(x,y,c))continue;
      pix(g,x,y,2,1);pix(g,x-2,y+f,2,1);pix(g,x+2,y+f,2,1);
    }
  }
  // Mist banks lie in the far gully and over the creek, leaving village roofs and paths clear.
  if(!low){
    for(let i=0;i<10;i++){
      const y=86+(i%3)*13,x=((i*131+t*(1+i%2*.23))%(W+170))-95;
      if(!inShot(x+50,y,c,140))continue;
      g.globalAlpha=.14+.06*Math.sin(t*.13+i);
      g.fillStyle='#d7e2cf';pix(g,x,y,38+i*3,1);pix(g,x+8,y+1,50+i*4,1);
      pix(g,x+20,y+2,21+i*3,1);
    }
  }
  g.globalAlpha=1;
  if(night>.25&&!raining){
    for(let i=0;i<motes.length;i+=low?4:2){
      const m=motes[i],x=m.x+Math.sin(t*.8+m.a)*3,y=m.y+Math.cos(t*.62+m.a)*3;
      if(y<200||!inShot(x,y,c)||Math.sin(t*m.v+m.a)<.25)continue;
      g.fillStyle='#ebd899';pix(g,x,y,1,1);
      if(!low){g.globalAlpha=.29;g.fillStyle='#b5d47d';pix(g,x-1,y-1,3,3);g.globalAlpha=1;}
    }
  }
  for(let i=0;i<petals.length;i+=low?3:1){
    const a=petals[i],f=(t/a.period+a.a)%1, x=a.x+f*16+Math.sin(f*7+a.a)*5,y=a.y+f*59;
    if(!inShot(x,y,c)||f>.90)continue;
    g.fillStyle=night>.6?'#cbadb6':i%3===0?'#d5a5a8':'#ebc4bd';pix(g,x,y,Math.sin(f*12+i)>0?2:1,1);
  }
  if(raining){
    g.fillStyle='#d1e2dd';g.globalAlpha=.54;
    for(let i=0;i<(low?24:57);i++){
      const m=motes[i],x=c.x+((m.x*3+c.w-t*64)%(c.w+10)+(c.w+10))%(c.w+10),y=c.y+(m.y+t*139*m.v)%(c.h+10);
      pix(g,x,y,1,3);pix(g,x-1,y+3,1,2);
    }
    g.globalAlpha=1;
  }
}
export function drawEnvironment(g,{time=0,phase=.1,quality='high',camera,weather='clear',layer='air'}={}) {
  const c=camera||{x:0,y:0,w:W,h:H};
  const low=quality==='low',p=((phase%1)+1)%1;
  g.save();
  if(layer==='ground'){water(g,time,p,c,low);cast(g,time,p,c,low);}
  else atmosphere(g,time,p,c,low,weather==='rain');
  g.restore();
}
