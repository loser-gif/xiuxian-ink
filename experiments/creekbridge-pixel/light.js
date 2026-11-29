import {WORLD} from './world.js';
import {drawObject} from './sprites.js';

function layer(height=WORLD.height) {
  const canvas=document.createElement('canvas');canvas.width=WORLD.width;canvas.height=height;
  const g=canvas.getContext('2d');g.imageSmoothingEnabled=false;
  return [canvas,g];
}
const smooth=x=>{const n=Math.max(0,Math.min(1,x));return n*n*(3-2*n);};

function skyPlate(ground,night) {
  const h=99,[plate,g]=layer(h),px=ground.getContext('2d').getImageData(0,0,WORLD.width,h);
  const grad=g.createLinearGradient(0,0,0,h);
  grad.addColorStop(0,night?'#253e54':'#bec6ab');grad.addColorStop(.55,night?'#426273':'#efd09e');grad.addColorStop(1,night?'#637e82':'#e6b891');
  g.fillStyle=grad;g.fillRect(0,0,plate.width,h);
  if(night){
    for(let i=1;i<77;i++){g.fillStyle=i%3?'#97aaa4':'#d3d6b7';g.fillRect((i*281)%1040,((i*31+i*i*5)%88)+1,i%9?1:2,1);}
  }
  const cx=night?580:241,cy=night?24:52,rad=night?10:15;
  g.fillStyle=night?'#e6e6c1':'#fbe7b5';
  for(let row=-rad;row<=rad;row++){const dx=Math.floor(Math.sqrt(rad*rad-row*row));g.fillRect(cx-dx,cy+row,dx*2+1,1);}
  const platePx=g.getImageData(0,0,plate.width,h);
  for(let y=0;y<h;y++)for(let x=0;x<plate.width;x++){
    const i=(y*plate.width+x)*4,t=y/99;
    const R=px.data[i],G=px.data[i+1],B=px.data[i+2];
    const base=R===Math.round(171+53*t)&&G===Math.round(205+22*t)&&B===Math.round(201-4*t);
    const clear=base||(R===245&&G===232)||(R===247&&G===235)||(R===220&&G===228)||(R===232&&G===233);
    if(!clear)platePx.data[i+3]=0;
  }
  g.putImageData(platePx,0,0);return plate;
}
export function bakeLight(ground) {
  const [shade,s]=layer();
  for(const o of WORLD.objects) {
    if(!['house','shop','cottage','pine','willow','bamboo','blossom','stele','handcart','dryingRack'].includes(o.kind))continue;
    s.save();s.translate(o.x,o.y);s.transform(1,0,-.48,-.19,0,0);
    drawObject(s,{...o,x:0,y:0},0);s.restore();
  }
  s.globalCompositeOperation='source-in';s.fillStyle='#183f39';s.fillRect(0,0,shade.width,shade.height);
  return {shade,dusk:skyPlate(ground,false),night:skyPlate(ground,true)};
}
export function drawLight(g,l,c,phase) {
  const x=Math.round(c.x),y=Math.round(c.y);
  g.save();g.globalAlpha=.13+.12*Math.max(0,Math.cos(phase*Math.PI*2));
  g.drawImage(l.shade,x,y,c.w,c.h,x,y,c.w,c.h);
  if(y<99&&phase>.33){
    g.globalAlpha=smooth((phase-.33)/.17)*smooth((.73-phase)/.13);g.drawImage(l.dusk,0,0);
    g.globalAlpha=smooth((phase-.55)/.15)*smooth((1-phase)/.1);g.drawImage(l.night,0,0);
  }
  g.restore();
}
