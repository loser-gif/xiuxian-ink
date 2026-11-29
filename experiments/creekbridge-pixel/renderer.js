import {WORLD,createGround,riverBanks,bridgeScreenY,bridgeGroundPoint} from './world.js';
import {drawEnvironment} from './environment.js';
import {drawActor,drawObject} from './sprites.js';
import {bakeLight,drawLight} from './light.js';

const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
const bounds=(o,c)=>o.x+o.w/2>c.x-2 && o.x-o.w/2<c.x+c.w+2 && o.y>c.y && o.y-o.h<c.y+c.h;

export class VillageView {
  constructor(canvas,game) {
    this.canvas=canvas;
    this.ctx=canvas.getContext('2d',{alpha:false});
    this.game=game;
    this.ground=createGround();
    this.light=bakeLight(this.ground);
    this.camera={x:0,y:0,w:0,h:0};
    this.focused=null;
    this.resize();
  }
  resize() {
    const {width:w,height:h}=this.canvas.getBoundingClientRect();
    if(!w||!h)return;
    const zoom=w<h ? Math.max(w/342,h/593) : w<900 ? Math.max(w/900,h/355,1.16) : Math.max(w/983,h/565,1.20);
    this.canvas.width=Math.min(WORLD.width,Math.round(w/zoom));
    this.canvas.height=Math.min(WORLD.height,Math.round(h/zoom));
    this.camera.w=this.canvas.width;
    this.camera.h=this.canvas.height;
    this.ctx.imageSmoothingEnabled=false;
    this.track(1,true);
  }
  track(dt,snap=false) {
    const c=this.camera,p=this.game.player;
    const x=clamp(p.x-c.w*.495,0,WORLD.width-c.w);
    const verticalAnchor=c.w>c.h?(c.h>430?.715:.62):.585;
    const y=clamp(p.y-c.h*verticalAnchor,0,WORLD.height-c.h);
    const lerp=snap?1:1-Math.exp(-dt*6);
    c.x+=(x-c.x)*lerp;c.y+=(y-c.y)*lerp;
  }
  point(e) {
    const b=this.canvas.getBoundingClientRect(),c=this.camera;
    return bridgeGroundPoint((e.clientX-b.left)*c.w/b.width+Math.round(c.x),
      (e.clientY-b.top)*c.h/b.height+Math.round(c.y));
  }
  hit(pt) {
    for(const n of this.game.npcs){if(Math.abs(n.x-pt.x)<14&&pt.y<n.y+5&&pt.y>n.y-41)return n.id;}
    for(const id of ['stele','platform']) {
      const o=WORLD.objects.find(item=>item.kind===id);
      if(o && Math.abs(pt.x-o.x)<o.w*.51 && pt.y>o.y-o.h && pt.y<o.y+3)return id;
    }
    return null;
  }
  render(time,phase,weather,quality) {
    const g=this.ctx,c=this.camera,game=this.game;
    const x=Math.round(c.x),y=Math.round(c.y);
    g.setTransform(1,0,0,1,-x,-y);
    g.drawImage(this.ground,x,y,c.w,c.h,x,y,c.w,c.h);
    drawLight(g,this.light,c,phase);
    const env={time,phase,weather,quality,camera:c,layer:'ground'};
    drawEnvironment(g,env);
    if(game.destination) this.marker(game.destination,time);
    const actors=[...game.npcs,game.player];
    this.shadowActors(actors,phase);
    const scenery=WORLD.objects.filter(o=>bounds(o,c));
    const sorted=scenery.concat(actors).sort((a,b)=>(a.sortY??a.y)-(b.sortY??b.y));
    for (const o of sorted) {
      if(o.dir) {
        if(o.meditating)this.aura(o,time,false,quality);
        const footY=bridgeScreenY(o.x,o.y);
        drawActor(g,footY===o.y?o:{...o,y:footY},time);
        if(o.meditating)this.aura(o,time,true,quality);
      } else drawObject(g,o,time);
    }
    drawEnvironment(g,{...env,layer:'air'});
    for(const n of game.npcs) {
      const active=this.focused===n.id || (game.nearby?.id===n.id && !game.dialogue);
      if(active) this.nameTag(n.x,n.y-45,n.name);
      else if(!game.progress.visits.includes(n.id))this.token(n.x,n.y-41,time,n.id===game.nextObjectiveTarget);
    }
    g.setTransform(1,0,0,1,0,0);
  }
  shadowActors(actors,phase) {
    const g=this.ctx;
    g.save();g.fillStyle=phase>.65?'#172e3866':'#24352952';
    for(const a of actors){const x=Math.round(a.x),y=Math.round(bridgeScreenY(a.x,a.y));g.fillRect(x-5,y-1,13,3);g.fillRect(x-3,y+2,12,1);}
    g.restore();
  }
  marker(p,t) {
    const g=this.ctx,x=Math.round(p.x),y=Math.round(bridgeScreenY(p.x,p.y)),s=6+Math.round(Math.sin(t*4));
    g.fillStyle='#fff1be';g.fillRect(x-s,y,3,1);g.fillRect(x+s-2,y,3,1);g.fillRect(x-1,y-3,3,1);g.fillRect(x-1,y+3,3,1);
  }
  aura(p,t,front,quality) {
    const g=this.ctx,n=quality==='low'?11:22;
    if(!front){
      g.save();
      const glow=g.createRadialGradient(p.x,p.y-7,1,p.x,p.y-7,28);
      glow.addColorStop(0,'#d0ecc960');glow.addColorStop(.52,'#a0e0be38');glow.addColorStop(1,'#a0dcb900');
      g.fillStyle=glow;g.fillRect(p.x-28,p.y-35,56,56);
      for(let i=0;i<42;i++){const a=i*Math.PI/21+t*.35;if((i%8)>5)continue;
        g.fillStyle=i%9===0?'#f6e5ae':'#c0e7c6';g.fillRect(Math.round(p.x+Math.cos(a)*19),Math.round(p.y-2+Math.sin(a)*6),2,1);}
      g.restore();
    }
    for(let i=0;i<n;i++){const a=t*(.6+i%4*.07)+i*2.4;if((Math.sin(a)>0)!==front)continue;
      const v=(i/n+t*.23)%1,r=25*(1-v)+4,x=Math.round(p.x+Math.cos(a)*r),y=Math.round(p.y-2-v*23+Math.sin(a)*r*.28);
      g.fillStyle=i%4?'#d6f4c7':'#fff0a2';g.fillRect(x,y,1+(i%3===0),1);
      if(i%5===0 && (i/n+t*.5)%1>.62){g.fillRect(x-1,y,4,1);g.fillRect(x,y-1,1,3);}}
  }
  token(x,y,t,objective) {
    const g=this.ctx; x=Math.round(x); y=Math.round(y+Math.sin(t*2+x)*.7);
    g.fillStyle='#3c4636';g.fillRect(x-2,y-3,5,7);g.fillStyle='#e6cf8f';g.fillRect(x-1,y-3,3,1);g.fillRect(x-2,y-2,5,3);g.fillRect(x-1,y+1,3,1);g.fillRect(x,y+2,1,1);
    g.fillStyle='#95663e';g.fillRect(x,y-1,1,2);
    if(objective){g.fillStyle='#fbe6a6';g.fillRect(x-3,y-2,1,3);g.fillRect(x+2,y-2,1,3);g.fillStyle='#523d2c';g.fillRect(x,y-2,1,2);}
  }
  nameTag(x,y,text) {
    const g=this.ctx;g.font='11px Wen,KaiTi,serif';const w=Math.ceil(g.measureText(text).width)+10;
    const px=Math.round(x-w/2),py=Math.round(y-9);g.fillStyle='#19372bef';g.fillRect(px,py,w,15);
    g.fillStyle='#e4d7af';g.textAlign='center';g.fillText(text,Math.round(x),py+11);g.textAlign='start';
  }
}

export function renderMap(canvas,game) {
  const g=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
  const sx=w/WORLD.width,sy=h/WORLD.height;
  g.save();g.scale(sx,sy);
  g.fillStyle='#ded8b7';g.fillRect(0,0,WORLD.width,WORLD.height);
  for(let y=0;y<WORLD.height;y+=4){const b=riverBanks(y);g.fillStyle='#a5b9aa';g.fillRect(b.left,y,b.right-b.left,4);}
  g.lineCap='round';
  const road=points=>{g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke();};
  g.strokeStyle='#b4a27c';g.lineWidth=13;road([[100,448],[320,378],[490,370],[619,365],[718,365],[827,320],[940,305]]);road([[450,270],[480,335],[490,370],[416,444],[337,568]]);
  for(const o of WORLD.objects){const x=o.x,y=o.y;
    if(['house','shop','cottage'].includes(o.kind)){g.fillStyle='#8b8571';g.fillRect(x-o.w*.29,y-o.h*.23,o.w*.58,o.h*.24);g.fillStyle='#656f5e';g.fillRect(x-o.w*.36,y-o.h*.38,o.w*.72,o.h*.19);}
    if(['pine','bamboo','blossom'].includes(o.kind)){g.fillStyle=o.kind==='blossom'?'#b89787':'#93a183';g.beginPath();g.moveTo(x,y-o.h*.42);g.lineTo(x+o.w*.22,y);g.lineTo(x-o.w*.22,y);g.fill();}
  }
  g.fillStyle='#9d6148';g.fillRect(766,307,7,7);g.font='29px Wen,serif';g.fillStyle='#485b4b';g.fillText('听泉台',810,294);g.fillText('溪石桥',558,420);g.fillText('茶肆',252,420);
  const p=game.player;g.fillStyle='#fff3c9';g.beginPath();g.arc(p.x,p.y,13,0,Math.PI*2);g.fill();g.fillStyle='#a04230';g.beginPath();g.arc(p.x,p.y,8,0,Math.PI*2);g.fill();
  g.restore();
}
