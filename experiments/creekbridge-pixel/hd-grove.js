import * as T from './vendor/three.module.js';

function random(seed) {
  let s=seed>>>0;
  return ()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296);
}
const v=(x,y,z)=>new T.Vector3(x,y,z);
const mix=(a,b,t)=>a.clone().lerp(b,t);
const palettes={
  pine:['#172f37','#204541','#2c584d','#456d56','#5e8567','#829c77','#a5b985'],
  willow:['#213f40','#315c4e','#43755b','#598761','#76976c','#9aae7b','#bac58e'],
  blossom:['#593d55','#835568','#ae7886','#cf9399','#e9b2ae','#f4cebd','#ffe3ca'],
  bamboo:['#183d3c','#245144','#36684e','#4c8059','#6c9265','#91a56d','#a9b47d']
};
function foliageArt(kind) {
  const canvas=document.createElement('canvas');canvas.width=112;canvas.height=96;
  const c=canvas.getContext('2d'),r=random(kind.charCodeAt(0)*39+kind.length*17);
  const pal=palettes[kind];
  const line=(x,y,dx,dy,color)=>{c.fillStyle=color;const n=Math.ceil(Math.max(Math.abs(dx),Math.abs(dy)));for(let k=0;k<=n;k++)c.fillRect(Math.round(x+dx*k/n),Math.round(y+dy*k/n),1,1);};
  const islands=[];
  for(let i=0;i<29;i++){
    const a=r()*Math.PI*2,rad=Math.sqrt(r()),x=54+Math.cos(a)*37*rad,y=42+Math.sin(a)*18*rad;
    islands.push([x,y,7+r()*13,kind==='pine'?3+r()*5:4+r()*10]);
  }
  islands.sort((a,b)=>a[1]-b[1]);
  for(const [x,y,w,h] of islands){
    const n=kind==='bamboo'?15:kind==='willow'?22:38;
    for(let i=0;i<n;i++){
      const ang=r()*6.283,rad=Math.sqrt(r()),u=Math.cos(ang)*rad,vy=Math.sin(ang)*rad;
      const px=x+u*w,py=y+vy*h,top=Math.max(0,Math.min(6,Math.floor(2.3-vy*.9-u*.8+r()*2.2+(43-y)*.058)));
      if(kind==='willow'){
        const len=8+r()*27,drift=Math.sin(px*.2)*1.7;
        line(px,py,drift,len,pal[Math.max(0,top-1)]);
        for(let j=0;j<len;j+=2+r()*2)line(px+drift*j/len,py+j,1+r()*2,2+r()*2,pal[Math.min(6,top+Math.floor(r()*1.8))]);
      }else if(kind==='bamboo'){
        line(px,py,u*9-2,4+vy*4,pal[top]);line(px+1,py,u*5-2,2+vy*3,pal[top]);
      }else{
        c.fillStyle=pal[Math.max(0,top-1)];c.fillRect(Math.round(px)-1,Math.round(py),kind==='pine'?6:4,3);
        c.fillStyle=pal[top];c.fillRect(Math.round(px)-2,Math.round(py)-1,kind==='pine'?6:3,2);
        if(r()>.6)line(px,py-1,-1-r()*3,-r()*2,pal[Math.min(6,top+1)]);
      }
    }
  }
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
  tex.magFilter=T.NearestFilter;tex.minFilter=T.LinearMipmapLinearFilter;
  return tex;
}
function meshBuffer(pos,col,norm,uv,idx) {
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(col,3));
  if(uv.length)geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setIndex(idx);if(norm.length)geo.setAttribute('normal',new T.Float32BufferAttribute(norm,3));else geo.computeVertexNormals();
  return geo;
}

function barkTexture(){
  const c=document.createElement('canvas');c.width=48;c.height=96;
  const g=c.getContext('2d'),r=random(6721);g.fillStyle='#eee8de';g.fillRect(0,0,48,96);
  for(let band=0;band<38;band++){
    let x=r()*48,y=r()*96;
    const length=4+r()*31,wide=band%7===0?2:1,startX=x;
    for(let j=0;j<length;j++){
      if(j%3===0)x+=(r()-.48)*1.1;
      const u=(Math.round(x)+48)%48,v=(Math.round(y)+j)%96;
      g.fillStyle=band%3===0?'#b5b3a6':'#d0ccbc';g.fillRect(u,v,wide,1);
      if(band%4===0){g.fillStyle='#fcf2df';g.fillRect((u+wide)%48,v,1,1);}
      if(j>length*.64)x+=(startX-x)*.05;
    }
  }
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;
  tex.magFilter=T.NearestFilter;return tex;
}
export function createGrove(scene,world,height) {
  const bark={p:[],c:[],n:[],uv:[],i:[]},crowns=new Map();
  for(const k of Object.keys(palettes))crowns.set(k,{p:[],c:[],n:[],uv:[],i:[]});
  function limb(points,radii,color,r,sides=7){
    const off=bark.p.length/3,base=new T.Color(color),stride=sides+1;
    let along=0;
    for(let j=0;j<points.length;j++){
      if(j)along+=points[j-1].distanceTo(points[j]);
      const delta=points[Math.min(points.length-1,j+1)].clone().sub(points[Math.max(0,j-1)]).normalize();
      const s1=delta.clone().cross(Math.abs(delta.z)>.88?v(1,0,0):v(0,0,1)).normalize();
      const s2=delta.clone().cross(s1).normalize();
      const tones=Array.from({length:sides},(_,k)=>.76+r()*.25+(k%3===0?.19:0));
      for(let k=0;k<=sides;k++){const a=k/sides*Math.PI*2,q=s1.clone().multiplyScalar(Math.cos(a)).addScaledVector(s2,Math.sin(a)),vtx=points[j].clone().addScaledVector(q,radii[j]);
        const c=base.clone().multiplyScalar(tones[k%sides]);
        bark.p.push(vtx.x,vtx.y,vtx.z);bark.n.push(q.x,q.y,q.z);bark.c.push(c.r,c.g,c.b);
        bark.uv.push(k/sides*Math.max(.25,radii[0]*.24),along/24);
        if(j&&k<sides){const u=off+(j-1)*stride+k;bark.i.push(u,u+1,u+stride,u+1,u+stride+1,u+stride);}
      }
    }
  }
  function leaves(kind,p,w,h,rot,tint=1){
    const b=crowns.get(kind),off=b.p.length/3,ca=Math.cos(rot),sa=Math.sin(rot);
    const normal=v(-.24,.80,.52).normalize();
    for(const [xx,yy] of [[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]]){
      b.p.push(p.x+xx*w*ca,p.y+yy*h,p.z+xx*w*sa);
      const m=(yy<0?.83:1.05)*tint;b.c.push(m,m,m);b.n.push(normal.x,normal.y,normal.z);
      b.uv.push(xx+.5,yy+.5);
    }
    b.i.push(off,off+1,off+2,off,off+2,off+3);
  }
  const trees=world.objects.filter(o=>crowns.has(o.kind));
  for(const [i,o] of trees.entries()){
    const r=random(914+i*8127),kind=o.kind;
    // Keep the framed approach to the bridge open. At the south river bend
    // the old wind-pruned pine is knee-high, while the two outer pines frame the shot.
    let size=1;
    if(o.kind==='pine'&&o.x===492)size=.21;
    if(o.kind==='pine'&&o.x===330)size=.64;
    if(o.kind==='blossom'&&o.x===402)size=.60;
    if(o.kind==='willow'&&o.x===671)size=.62;
    if(o.kind==='willow'&&o.x===560)size=.79;
    const h=o.h*size*(kind==='bamboo'?.91:1.05),w=o.w*size,base=v(o.x,height(o.x,o.y),o.y);
    if(kind==='bamboo'){
      for(let j=0;j<8;j++){
        const a=r()*6.283,rad=r()*w*.41,b=base.clone().add(v(Math.cos(a)*rad,0,Math.sin(a)*rad*.58));
        const top=b.clone().add(v((r()-.47)*w*.41,h*(.56+r()*.50),(r()-.5)*w*.23));
        const mid=mix(b,top,.54).add(v((r()-.6)*1.7,0,.8));
        limb([b,mid,top],[.95,.75,.27],j%2?'#667e51':'#4e7352',r,5);
        for(let l=1;l<7;l++){
          const f=l/7,q=mix(b,top,f);
          if(l<4)limb([q,q.clone().add(v(.05,.9,0))],[.9,.83],'#9b9b6f',r,5);
          else{const sign=(l+j)%2?1:-1,tip=q.clone().add(v(sign*(3+r()*10),3+r()*5,(r()-.5)*9));limb([q,tip],[.38,.1],'#556849',r,4);leaves('bamboo',tip,w*.38,h*.31,(r()-.5)*1.3,.85+r()*.28);}
        }
      }
      continue;
    }
    const side=o.flip?-1:1;
    const trunk=[base,base.clone().add(v(-w*.045*side,h*.20,1)),base.clone().add(v(w*.075*side,h*.40,-w*.035)),base.clone().add(v(w*.035*side,h*.61,w*.02)),base.clone().add(v(w*.14*side,h*.80,-w*.04)),base.clone().add(v(w*.10*side,h*.93,0))];
    limb(trunk,[w*.073,w*.052,w*.043,w*.028,w*.015,.5],kind==='willow'?'#726753':'#645749',r,8);
    for(let k=0;k<5;k++){
      const ang=r()*6.283,tip=base.clone().add(v(Math.cos(ang)*w*.15,.3,Math.sin(ang)*w*.1));
      limb([tip,mix(tip,trunk[1],.44),mix(base,trunk[1],.55)],[.7,w*.032,w*.041],'#655948',r,6);
    }
    const whorl=kind==='pine'?13:16;
    for(let j=0;j<whorl;j++){
      const f=(j+.3)/whorl,angle=(j*2.399+r()*.35),start=trunk[1+Math.min(3,Math.floor(f*4))];
      const width=w*(.24+(1-f)*.21)*(j%2?.9:1.06);
      const tip=base.clone().add(v(Math.cos(angle)*width+w*.10*side,h*(.50+.43*f)+(r()-.5)*h*.08,Math.sin(angle)*width*.62));
      const elbow=mix(start,tip,.52).add(v((r()-.5)*2,-h*(kind==='pine'?.08:.035),0));
      limb([start,elbow,tip],[w*(.025-.012*f),w*.014,.52],'#675b4e',r,6);
      const drift=kind==='willow'?h*.075:0;
      leaves(kind,tip.clone().add(v(0,-drift,0)),w*((kind==='pine'?.54:.45)+.12*r()),h*(kind==='pine'?.22:kind==='willow'?.58:.35),(r()-.5)*.95,.81+r()*.36);
      const sub=mix(elbow,tip,.68).add(v(-Math.sin(angle)*w*.09,h*.08,Math.cos(angle)*w*.08));
      limb([elbow,sub],[w*.013,.35],'#6c604d',r,5);
      leaves(kind,sub,w*.34,h*(kind==='willow'?.44:.24),(r()-.5)*1.6,.9+r()*.28);
    }
  }
  // Cut a feathered, dithered sight line through foreground plants only.
  // View-space coordinates keep the aperture the size of the traveller at any aspect ratio.
  const traveller={value:new T.Vector3()},clock={value:0};
  function sightLine(mat,wind){
    mat.customProgramCacheKey=()=>wind?'leaves-sight':'bark-sight';
    mat.onBeforeCompile=shader=>{
      shader.uniforms.traveller=traveller;shader.uniforms.windTime=clock;
      shader.vertexShader='uniform vec3 traveller; uniform float windTime; varying vec3 toEye; varying vec3 heroEye;\n'+shader.vertexShader
        .replace('#include <project_vertex>','#include <project_vertex>\ntoEye=mvPosition.xyz; heroEye=(viewMatrix*vec4(traveller,1.)).xyz;');
      if(wind)shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.x += (0.25 + uv.y * 0.70) * sin(position.x * 0.055 + position.z * 0.032 + windTime * 1.22);');
      shader.fragmentShader='varying vec3 toEye; varying vec3 heroEye;\n'+shader.fragmentShader.replace('#include <alphatest_fragment>',`#include <alphatest_fragment>
        vec2 dist=(toEye.xy*heroEye.z/min(-0.01,toEye.z)-heroEye.xy)/vec2(20.,31.);
        float cover=(1.-smoothstep(.63,1.19,length(dist)))*smoothstep(1.,15.,toEye.z-heroEye.z);
        float stipple=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
        if(stipple < cover*.98)discard;`);
    };
  }
  const wood=new T.Mesh(meshBuffer(bark.p,bark.c,bark.n,bark.uv,bark.i),new T.MeshLambertMaterial({map:barkTexture(),vertexColors:true,side:T.DoubleSide}));
  sightLine(wood.material,false);
  wood.castShadow=true;wood.receiveShadow=true;scene.add(wood);
  for(const [kind,b] of crowns){
    const mat=new T.MeshLambertMaterial({map:foliageArt(kind),alphaTest:.37,side:T.DoubleSide,vertexColors:true});
    sightLine(mat,true);
    const mesh=new T.Mesh(meshBuffer(b.p,b.c,b.n,b.uv,b.i),mat);mesh.castShadow=true;mesh.receiveShadow=true;scene.add(mesh);
  }
  return {update(time,player){clock.value=time;traveller.value.set(player.x,height(player.x,player.y)+21,player.y);}};
}
