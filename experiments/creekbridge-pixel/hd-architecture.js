import * as THREE from './vendor/three.module.js';

// Local x is the facade, +z is the street. Each static material is submitted once.
function makeTexture(width,height,paint,repeat=true) {
  const c=document.createElement('canvas'); c.width=width; c.height=height;
  const g=c.getContext('2d'); g.imageSmoothingEnabled=false;
  paint(g);
  const texture=new THREE.CanvasTexture(c);
  texture.colorSpace=THREE.SRGBColorSpace;
  texture.magFilter=THREE.NearestFilter;
  texture.minFilter=THREE.LinearMipmapLinearFilter;
  if(repeat){texture.wrapS=THREE.RepeatWrapping;texture.wrapT=THREE.RepeatWrapping;}
  return texture;
}
function seeded(start) {
  let n=start;return ()=>((n=Math.imul(n,1664525)+1013904223|0)>>>0)/4294967296;
}
function surfaces() {
  const rnd=seeded(9137);
  const rect=(g,c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const tile=makeTexture(64,64,g=>{
    rect(g,'#476675',0,0,64,64);
    for(let row=-1;row<5;row++)for(let i=-1;i<9;i++){
    const x=i*8,y=row*16+(i%3===0?3:i%3===1?0:-2), tone=rnd();
      rect(g,tone>.42?'#475f71':'#4c6977',x,y,8,16);
      rect(g,'#2d485a',x,y,2,16);rect(g,'#314d60',x+2,y,1,16);
      rect(g,tone>.67?'#829296':'#69828a',x+3,y,2,15);
      rect(g,'#57747c',x+5,y+1,2,13);
      rect(g,'#304b57',x+1,y+13,7,2);rect(g,'#829397',x+3,y+15,4,1);
      if(rnd()>.54){const a=x+3+Math.floor(rnd()*4),b=y+Math.floor(rnd()*12);rect(g,'#697d70',a,b,2,1);rect(g,'#85917b',a+1,b+1,1,1);}
    }
  });
  const stone=makeTexture(64,40,g=>{
    rect(g,'#767c72',0,0,64,40);
    const shades=['#a4aaa0','#b1afa1','#a6aa9c','#939f95','#adb4a3'];
    for(let j=-1;j<5;j++)for(let k=-1;k<5;k++){
      const x=k*16+(j%2)*8,y=j*10;
      rect(g,shades[Math.floor(rnd()*shades.length)],x+1,y+1,15,9);
      rect(g,'#c1c3ad',x+1,y+1,10+Math.floor(rnd()*4),1);
      rect(g,'#919a8b',x+13,y+3,2,6);
      for(let q=0;q<6;q++)rect(g,rnd()<.5?'#949c90':'#b8baaa',x+2+Math.floor(rnd()*12),y+2+Math.floor(rnd()*7),2,1);
      if(rnd()<.18)rect(g,'#798e77',x+1,y+7,4,2);
    }
  });
  const plaster=makeTexture(48,48,g=>{
    rect(g,'#e0d1ad',0,0,48,48);
    for(let i=0;i<120;i++)rect(g,rnd()>.53?'#cdbea1':'#e8daba',Math.floor(rnd()*48),Math.floor(rnd()*48),1+Math.floor(rnd()*3),1);
    for(let i=0;i<4;i++){const x=Math.floor(rnd()*45),y=Math.floor(rnd()*46);rect(g,'#bcb6a0',x,y,1,3);rect(g,'#cec5a9',x+1,y+2,1,2);}
  });
  const cloth=makeTexture(32,32,g=>{
    rect(g,'#c6985c',0,0,32,32);
    for(let i=0;i<32;i+=8){rect(g,'#d6b885',i,0,4,32);rect(g,'#d9c18f',i+1,0,1,32);rect(g,'#ad8052',i+5,0,1,32);}
    for(let i=0;i<32;i+=4) rect(g,'#b29b71',0,i,32,1);
  });
  const inscription=makeTexture(256,128,g=>{
    const labels=[['#304743','#e4c88b','溪山人家'],['#664637','#edcf94','春山茶肆'],['#6e3c31','#ffda9c','茶'],['#929d8e','#3c5b54','溪　橋']];
    for(let i=0;i<4;i++){
      const [bg,ink,name]=labels[i],y=i*32;
      rect(g,bg,0,y,256,32);g.strokeStyle=i===3?'#748779':'#b8935e';g.strokeRect(2,y+2,251,27);
      g.font=i>=2?'bold 27px KaiTi,serif':'bold 23px KaiTi,serif';g.textAlign='center';g.fillStyle=ink;
      if(i===3){g.fillText('溪',110,y+25);g.fillText('橋',146,y+25);}
      else g.fillText(name,128,y+24);
    }
  },false);
  function mat(color,map){return new THREE.MeshLambertMaterial({color,map:map||null,vertexColors:true});}
  const paperGlow=makeTexture(64,64,g=>{
    const light=g.createRadialGradient(23,36,1,30,35,43);
    light.addColorStop(0,'#fff4ce');light.addColorStop(.46,'#eed6a8');light.addColorStop(1,'#927953');
    g.fillStyle=light;g.fillRect(0,0,64,64);
    for(let i=0;i<85;i++)rect(g,'rgba(101,76,40,.12)',rnd()*64|0,rnd()*64|0,1+rnd()*4|0,1);
  });
  const windows=mat('#c6b898');windows.emissive.set('#ffc477');windows.emissiveMap=paperGlow;
  const shades=mat('#eb9d59');shades.emissive.set('#ff974c');
  return {solid:mat('#ffffff'),tiles:mat('#ffffff',tile),stone:mat('#ffffff',stone),
    lime:mat('#ffffff',plaster),cloth:mat('#ffffff',cloth),ink:mat('#ffffff',inscription),
    windows,shades};
}

function architectureBatch(scene,materials) {
  const cells=new Map(),cache=new Map();
  let pose={x:0,z:0,cos:1,sin:0};
  function local(x,z,angle,fn){
    const p=pose;pose={x,z,cos:Math.cos(angle),sin:Math.sin(angle)};fn();pose=p;
  }
  function point(v){
    return [pose.x+v[0]*pose.cos+v[2]*pose.sin,v[1],pose.z-v[0]*pose.sin+v[2]*pose.cos];
  }
  function face(mat,vertices,color,uv,normalHint) {
    let part=cells.get(mat);
    if(!part){part={p:[],n:[],uv:[],c:[],i:[]};cells.set(mat,part);}
    const v=vertices.map(point),a=v[0],b=v[1],d=v[2];
    const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=d[0]-a[0],vy=d[1]-a[1],vz=d[2]-a[2];
    let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
    const l=Math.hypot(nx,ny,nz);if(l<.00001)return;
    nx/=l;ny/=l;nz/=l;
    const reverse=normalHint && (nx*(normalHint[0]*pose.cos+normalHint[2]*pose.sin)+ny*normalHint[1]+nz*(-normalHint[0]*pose.sin+normalHint[2]*pose.cos)<0);
    if(reverse){nx=-nx;ny=-ny;nz=-nz;}
    const start=part.p.length/3;
    v.forEach((p,j)=>{
      const value=Array.isArray(color)?color[j]:color;
      let tint=cache.get(value);if(!tint){tint=new THREE.Color(value);cache.set(value,tint);}
      part.p.push(...p);part.n.push(nx,ny,nz);part.c.push(tint.r,tint.g,tint.b);part.uv.push(...uv[j]);
    });
    for(let j=1;j<v.length-1;j++)part.i.push(start,start+(reverse?j+1:j),start+(reverse?j:j+1));
  }
  const uv=(w=1,h=1)=>[[0,0],[w,0],[w,h],[0,h]];
  function box(x,y,z,w,h,d,c,material='solid',period=28){
    const l=x-w/2,r=x+w/2,f=z+d/2,b=z-d/2,t=y+h;
    face(material,[[l,y,f],[r,y,f],[r,t,f],[l,t,f]],c,uv(w/period,h/period),[0,0,1]);
    face(material,[[r,y,b],[l,y,b],[l,t,b],[r,t,b]],c,uv(w/period,h/period),[0,0,-1]);
    face(material,[[l,y,b],[l,y,f],[l,t,f],[l,t,b]],c,uv(d/period,h/period),[-1,0,0]);
    face(material,[[r,y,f],[r,y,b],[r,t,b],[r,t,f]],c,uv(d/period,h/period),[1,0,0]);
    face(material,[[l,t,f],[r,t,f],[r,t,b],[l,t,b]],c,uv(w/period,d/period),[0,1,0]);
    face(material,[[l,y,b],[r,y,b],[r,y,f],[l,y,f]],c,uv(w/period,d/period),[0,-1,0]);
  }
  function rod(a,b,rA,rB,c,mat='solid',segs=7){
    const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),dir=B.clone().sub(A).normalize();
    const cross=new THREE.Vector3().crossVectors(dir,Math.abs(dir.y)>.93?new THREE.Vector3(1,0,0):new THREE.Vector3(0,1,0)).normalize();
    const side=new THREE.Vector3().crossVectors(dir,cross).normalize(),pa=[],pb=[];
    for(let i=0;i<segs;i++){const ang=i/segs*Math.PI*2,ray=cross.clone().multiplyScalar(Math.cos(ang)).addScaledVector(side,Math.sin(ang));
      pa.push(A.clone().addScaledVector(ray,rA).toArray());pb.push(B.clone().addScaledVector(ray,rB).toArray());}
    for(let i=0;i<segs;i++){const j=(i+1)%segs;
      if(rA&&rB)face(mat,[pa[i],pa[j],pb[j],pb[i]],c,uv());
      else if(rA)face(mat,[pa[i],pa[j],b],c,uv());
      else face(mat,[a,pb[j],pb[i]],c,uv());}
    if(rA)face(mat,pa,c,pa.map(p=>[p[0]/20,p[2]/20]),dir.clone().negate().toArray());
    if(rB)face(mat,pb,c,pb.map(p=>[p[0]/20,p[2]/20]),dir.toArray());
  }
  function plaque(x,y,z,w,h,index){
    const v0=1-(index+1)/4+.005,v1=1-index/4-.005;
    const half=index===2?.068:.226;
    face('ink',[[x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z]],'#ffffff',[[.5-half,v0],[.5+half,v0],[.5+half,v1],[.5-half,v1]],[0,0,1]);
  }
  function finish(){
    for(const [name,part] of cells){
      const geo=new THREE.BufferGeometry();
      geo.setAttribute('position',new THREE.Float32BufferAttribute(part.p,3));
      geo.setAttribute('normal',new THREE.Float32BufferAttribute(part.n,3));
      geo.setAttribute('color',new THREE.Float32BufferAttribute(part.c,3));
      geo.setAttribute('uv',new THREE.Float32BufferAttribute(part.uv,2));geo.setIndex(part.i);
      geo.computeBoundingSphere();
      const m=new THREE.Mesh(geo,materials[name]);m.castShadow=name!=='ink';m.receiveShadow=true;m.name='村落 · '+name;scene.add(m);
    }
  }
  return {local,point,face,uv,box,rod,plaque,finish};
}

function hipRoof(b,cx,cz,halfW,halfD,base,rise,options={}){
  const {face,rod,box,uv}=b;
  const ridge=halfW*(options.ridge||.59),lift=Math.min(6.5,rise*.27),edge='#3a5052';
  const panel=options.tone||'#edf2ee';
  const uCuts=[-1,-.91,-.73,-.43,0,.43,.73,.91,1],tCuts=[0,.16,.36,.58,.80,1];
  const corner=u=>Math.pow(Math.abs(u),4.2)*lift;
  const top=(u,t,sign)=>[cx+u*(ridge+(halfW-ridge)*t),base+rise*Math.pow(1-t,1.62)+corner(u)*Math.pow(t,2.2),cz+sign*halfD*t];
  const side=(v,t,s)=>[cx+s*(ridge+(halfW-ridge)*t),base+rise*Math.pow(1-t,1.62)+lift*(.26+.74*v*v)*Math.pow(t,2.2),cz+halfD*t*v];
  function tiles(p,hint,axis){
    // The fall line cuts across successive ceramic courses. An x/z world projection
    // alone would stretch a single course to the ridge on shallow hipped roof faces.
    const tex=p.map(a=>[a[axis]/30,axis===0?-Math.abs(a[2]-cz)/27:-(Math.abs(a[0]-cx)-ridge)/24]);
    face('tiles',p,panel,tex,hint);
  }
  for(const s of [-1,1]){
    for(let n=1;n<tCuts.length;n++)for(let k=1;k<uCuts.length;k++){
      const t=tCuts[n],p=tCuts[n-1],u=uCuts[k],v=uCuts[k-1];
      tiles([top(v,p,s),top(u,p,s),top(u,t,s),top(v,t,s)],[0,1,s],0);
      if(p===0)tiles([side(v,t,s),side(u,t,s),side(0,0,s)],[s,1,0],2);
      else tiles([side(v,p,s),side(u,p,s),side(u,t,s),side(v,t,s)],[s,1,0],2);
    }
    for(let k=1;k<uCuts.length;k++){
      const p=top(uCuts[k-1],1,s),q=top(uCuts[k],1,s);
      const lo=v=>[v[0],v[1]-1.9,v[2]];
      face('solid',[p,q,lo(q),lo(p)],edge,uv(),[0,0,s]);rod(lo(p),lo(q),.57,.57,'#997957','solid',5);
      const a=side(uCuts[k-1],1,s),bb=side(uCuts[k],1,s);
      face('solid',[a,bb,lo(bb),lo(a)],edge,uv(),[s,0,0]);
    }
    for(const end of [-1,1]){
      for(let k=1;k<tCuts.length;k++){
        const a=top(end,tCuts[k-1],s),q=top(end,tCuts[k],s);
        rod(a,q,1.25,1.22,'#637977','solid',6);
      }
      const p=top(end,1,s);
      const q=[p[0]+end*2.2,p[1]+1.4,p[2]+s*1.8];
      const tip=[q[0]+end*2.4,q[1]+3.1,q[2]+s*.8];
      rod(p,q,1.2,.94,'#657c78');rod(q,tip,.94,.25,'#727e75');
    }
  }
  // Lifted ridge finials and painted rafter tips remain legible in silhouette.
  box(cx,base+rise-.75,cz,ridge*2+1,2.35,2.65,'#526d6a');
  box(cx,base+rise+1.62,cz,ridge*2+1.8,.60,2.1,'#8e9a86');
  for(const s of [-1,1]){
    const x=cx+s*ridge,y=base+rise;
    rod([x-s*1.6,y+1,cz],[x+s*1.5,y+3.9,cz],1.44,.9,'#647c71');
    rod([x+s*1.5,y+3.9,cz],[x+s*3.3,y+5.2,cz],1.1,.28,'#82968a');
  }
  const count=Math.floor(halfW/3.4);
  for(let i=0;i<count;i++){
    const u=-.97+1.94*i/(count-1),p=top(u,1,1);
    rod([p[0],p[1]-.61,p[2]-.38],[p[0],p[1]-.54,p[2]+.38],.68,.68,i%3?'#68817a':'#8f9e87','solid',6);
  }
}

function lattice(b,x,y,z,w,h,tone){
  const {box,rod}=b,trim='#674938';
  box(x,y-.8,z,w+2,1.4,2,trim);box(x,y,z,w,h,.75,'#fff2d4','windows');
  const f=z+.57;
  for(const side of [-1,1])box(x+side*w*.5,y-.2,f,1.05,h+.5,.9,trim);
  for(const level of [0,.22,.79,1])box(x,y+h*level,f+.12,w+.2,.85,1.05,trim);
  for(const s of [-1,1])box(x+s*w*.24,y,f+.20,.80,h+.2,1.12,tone);
  box(x,y,f+.23,.8,h,1.12,tone);
  const a=w*.092,v=h*.12,cy=y+h*.52;
  for(const col of [-1,1]){const cx=x+col*w*.37;
    const corners=[[cx,cy+v,f+.35],[cx+a,cy,f+.35],[cx,cy-v,f+.35],[cx-a,cy,f+.35]];
    for(let j=0;j<4;j++)rod(corners[j],corners[(j+1)%4],.40,.40,tone,'solid',4);
  }
}
function door(b,x,y,z,w,h,main=false){
  const {box}=b;
  box(x,y,z,w,h,1.2,main?'#80513d':'#624735');
  for(let i=0;i<7;i++)box(x-w*.43+i*w*.143,y+.4,z+.72,.43,h-.9,.21,'#846248');
  for(const lev of [.13,.27,.78])box(x,y+h*lev,z+.85,w,.9,.52,'#463e31');
  box(x+.75,y+h*.47,z+1.6,.78,1.2,.5,'#bb9863');
  for(const s of [-1,1])box(x+s*w*.53,y-.2,z+.5,1.8,h+1,2.1,'#61432f');
}
function vessel(b,x,z,size,tone){
  const {rod}=b,p=[[.12,.29],[.29,.50],[.61,.49],[.78,.28],[.86,.24],[.91,.28]];
  for(let i=1;i<p.length;i++)rod([x,p[i-1][0]*size,z],[x,p[i][0]*size,z],size*p[i-1][1],size*p[i][1],
    i===2?'#778e86':tone,'solid',10);
  rod([x,.916*size,z],[x,.926*size,z],size*.22,size*.22,'#3f5048','solid',10);
}
function lantern(b,x,y,z,sz,lamps){
  const {rod,box}=b;
  const radial=sz*.45;
  rod([x,y+sz*.57,z],[x,y+sz*.92,z],.22,.22,'#534733');
  box(x,y+sz*.49,z,radial*1.58,.65,radial*1.59,'#4f3f34');
  const profile=[[-.5,.68],[-.33,.95],[-.15,1],[.18,1],[.35,.92],[.5,.68]];
  for(let i=1;i<profile.length;i++){
    const [a,ra]=profile[i-1],[bb,rb]=profile[i];
    rod([x,y+sz*a,z],[x,y+sz*bb,z],ra*radial,rb*radial,i%2?'#ffd5ad':'#ecc39e','shades',8);
  }
  for(const a of [-.5,-.23,.24,.5])rod([x,y+sz*a,z],[x,y+sz*a+.37,z],radial*(Math.abs(a)>.4?.77:1.04),radial*(Math.abs(a)>.4?.77:1.04),'#966749','solid',8);
  rod([x,y-sz*.55,z],[x,y-sz*.91,z],.37,.64,'#a5563b');lamps.push(b.point([x,y,z]));
}
function building(b,o,lamps){
  const {box,rod,face,uv,plaque}=b;
  const shop=o.kind==='shop',cottage=o.kind==='cottage',main=!cottage&&!shop;
  const w=o.w*.77,d=o.h*.47,H=o.h*(cottage?.31:.38),floor=3.4,base=floor+H,cz=-d/2;
  const red=main?'#765041':'#785641',wood='#705440',trim='#996e48';
  box(0,-2,cz,w+3,5.3,d+2,'#b7bbae','stone',32);
  box(0,3,cz,w+4,1.3,d+3,'#aaa993');
  box(0,floor,cz,w,H,d,'#f6eed9','lime',29);
  // The darker band below a deep overhang is attached to the wall's material.
  // It remains visible in skylight, including hours without a direct sun shadow.
  const occlusionH=Math.min(H*.26,9);
  face('lime',[[-w/2,base-occlusionH,.07],[w/2,base-occlusionH,.07],[w/2,base,.07],[-w/2,base,.07]],
    ['#f6eed9','#f6eed9','#b3a893','#b3a893'],[[0,(H-occlusionH)/29],[w/29,(H-occlusionH)/29],[w/29,H/29],[0,H/29]],[0,0,1]);
  box(0,floor,cz,w+.4,3.8,d+.7,'#a39c86','stone',28);
  // Timber skeleton with bracket arms, tapered bases and under-eave shadow.
  for(const q of [-.5,-.28,0,.28,.5]){
    const x=q*w;
    for(const z of [-d,1.2]){
      box(x,2.1,z,4,2.3,4,'#a3a598','stone',26);
      box(x,4.3,z,2.4,H-.5,2.5,red);
      box(x,base-3,z,3.9,2.25,4.2,'#775a45');
      box(x,base-.8,z,5.6,1.9,5.1,trim);
      if(z>0){box(x,base+.72,z+1.1,8.4,1.6,4.8,'#705142');
        rod([x,base-2.5,z],[x,base+.62,z+4.1],.85,1.04,'#846047','solid',4);}
    }
  }
  for(const z of [-d-.7,1.9]){
    box(0,base-.3,z,w+3,2.6,2.8,'#624a3c');
    box(0,base+1.85,z,w+4,.72,3,'#a58355');
    box(0,base-7.2,z,w,2.2,1.7,red);
  }
  for(const side of [-1,1]){
    box(side*w*.5,base-.4,cz,3,2.4,d+3,'#6e513c');
    box(side*w*.5+side*.2,5.5,cz,1.9,1.4,d+1,'#877051');
  }
  const doorX=shop?w*.29:cottage?-w*.17:0;
  door(b,doorX,floor+.2,1.35,w*(main?.13:.15),H*.74,main);
  const windowXs=main?[-.37,-.17,.17,.37]:cottage?[.18,.40]:[-.36,-.15,.06];
  for(const n of windowXs)lattice(b,n*w,floor+H*.23,1.38,w*(main?.15:.13),H*.48,trim);
  // Framed side openings show the return wall when viewed along the lane.
  for(const side of [-1,1])for(const offset of [-.68,-.28]){
    box(side*(w/2+.2),floor+H*.25,offset*d,.55,H*.43,d*.21,'#c6b69a','windows');
    for(const col of [-1,0,1])box(side*(w/2+.7),floor+H*.25,(offset+col*.105)*d,1,H*.44,.85,wood);
    for(const r of [.25,.45,.67])box(side*(w/2+.7),floor+H*r,offset*d,1,.8,d*.23,wood);
  }
  hipRoof(b,0,cz,w*.57,d*.65,base+2.8,H*.55,{ridge:cottage?.65:.57,tone:cottage?'#d5e1db':'#f4f5ef'});
  if(main){
    for(const side of [-1,1]){
      box(side*w*.13,3,6,3,2.1,3,'#abab93');box(side*w*.13,5,6,1.85,H*.59,1.85,'#86533d');
      box(side*w*.091,6,2.3,2.06,H*.54,.28,'#ab533d');
      for(let j=0;j<5;j++)box(side*w*.091,6.8+j*H*.10,2.50,.9,1.2,.09,'#cdaf71');
    }
    hipRoof(b,0,3,w*.205,7.2,floor+H*.72,H*.17,{ridge:.72,tone:'#e3ebe9'});
    box(0,floor+H*.63,8,w*.23,4,.8,'#463e33');plaque(0,floor+H*.63+.2,8.44,w*.225,3.6,0);
    for(const side of [-1,1])lantern(b,side*w*.155,floor+H*.52,8,5.8,lamps);
    for(const bay of [-.385,-.17,.17,.385]){
      box(bay*w,base-5.8,1.59,w*.16,2.8,.62,'#426c69');
      for(const side of [-1,1]){const xx=(bay+.055*side)*w;
        rod([xx-side*1.7,base-4.6,1.98],[xx,base-4.0,1.98],.29,.34,'#bda178','solid',4);
        rod([xx,base-4.0,1.98],[xx+side*1.2,base-4.6,1.98],.29,.24,'#bda178','solid',4);}
    }
    // The main household has a covered bench and a blue-glazed rain jar.
    const benchX=w*.36;
    for(const s of [-1,1])box(benchX+s*w*.055,.35,5,1.2,4.0,2.0,'#655244');
    box(benchX,4.25,5,w*.145,1.1,4,'#ad865c');
    const jarX=-w*.39;vessel(b,jarX,5,8.3,'#587c7c');
    for(let i=0;i<5;i++){
      const a=[jarX,7.7,5],q=[jarX+(i-2)*1.35,11.2+Math.sin(i*2)*1.6,4.7+(i%2)];
      rod(a,q,.26,.18,'#667353','solid',5);
      rod(q,[q[0]+.8,q[1]+.9,q[2]],.64,.23,i%2?'#b18b72':'#be9590','solid',5);
    }
    if(o.w<150)hipRoof(b,w*.28,-d*.35,w*.23,d*.26,base*.52,H*.22,{ridge:.75,tone:'#cedbd2'});
  }
  for(let i=0;i<3;i++)box(doorX,-.22,3.8+i*1.7,w*(main?.27:.20),3.5-i*.94,3.2,'#c4c3b0','stone',26);
  if(cottage){
    // Jiangnan stepped fire wall: lime plaster, slate cap, little round attic opening.
    const s=o.flip?-1:1;
    for(let i=0;i<5;i++){
      const h=base+2+(.94-Math.abs(i-2)*.3)*H*.49,z=-d+(i+.5)*d/5;
      box(s*(w*.5+.35),floor,z,2.7,h-floor,d/5+.1,'#f7efdc','lime',25);
      box(s*(w*.5+.35),h,z,4,1.2,d/5+1.6,'#60736c');
    }
    const x=-s*w*.40;
    box(x,1.8,3,9,4.2,5.5,'#997255');
    for(let k=0;k<5;k++)rod([x-4+k*1.8,4,6],[x-4+k*1.8,4,2],.78,.85,k%2?'#94704d':'#bc9463','solid',6);
  }
  if(shop){
    const l=-w*.48,r=w*.13,front=13,y=floor+H*.65;
    face('cloth',[[l,y,1.8],[r,y,1.8],[r,y-3.1,front],[l,y-3.1,front]],'#ffefca',uv((r-l)/18,1),[0,1,.2]);
    for(let x=l;x<r;x+=5.1){
      const e=Math.min(x+5.13,r),v=y-3.2;
      face('cloth',[[x,v,front],[e,v,front],[e,v-2.8,front+.5],[x+.6,v-3.65,front+.5]],'#e4c58f',uv(.34,.25),[0,0,1]);
    }
    for(const x of [l+.5,r-.5]){rod([x,.4,front],[x,y-2.8,front],.64,.52,trim);rod([x,y-2.8,front],[x,y+.35,1.8],.55,.55,wood);}
    box((l+r)/2,1.2,7,r-l-4,6,7,'#795842');box((l+r)/2,7.25,7,r-l-1,1.1,8,'#af8657');
    for(let j=0;j<5;j++){
      const x=l+5+j*(r-l-10)/4;rod([x,8.3,7],[x,9.6,7],1.3,2.1,'#9d7856','solid',8);
      rod([x,9.64,7],[x,9.8,7],1.7,1.6,j%3?'#63775d':'#a9774b','solid',8);
    }
    const side=w*.48;
    box(side,base-.65,3,1.1,1,9,wood);rod([side,base-1,6.7],[side,base-4,6.7],.23,.23,wood);
    box(side,base-15.7,6.7,7.5,11.5,.6,'#9e503b');plaque(side,base-14.2,7.04,6.9,8.9,2);
    box(-w*.15,base-7.2,3.4,23,4.8,1,'#614936');plaque(-w*.15,base-6.8,4.1,22.5,4.1,1);
    lantern(b,-w*.36,base-8,5,5.4,lamps);
    vessel(b,side-.5,3,8.6,'#7b6a53');vessel(b,side-5.3,4.8,5.1,'#8b806c');
    for(const q of [-.40,-.22,-.04]){
      const xx=q*w;
      rod([xx,base-5,2.5],[xx,base-13,2.5],.23,.23,'#6e5941','solid',4);
      for(let j=0;j<4;j++)rod([xx,base-8-j*1.2,2.5],[xx+.7,base-9-j*1.2,2.5],.62,.22,j%2?'#8d4f38':'#b46842','solid',5);
    }
  }
}

function bridge(b) {
  const {box,face,uv,rod}=b,span=78,halfRoad=13;
  const deck=x=>3+15*(1-(Math.abs(x)/span)**2);
  const soffit=x=>Math.abs(x)>=64?-8:-8+19*Math.sqrt(1-(x/64)**2);
  const rim=x=>soffit(x)+2.65;
  const xs=[-78,-72,-67,-64,-62,-58,-53,-47,-40,-32,-24,-16,-8,0,8,16,24,32,40,47,53,58,62,64,67,72,78];
  for(let i=1;i<xs.length;i++){
    const a=xs[i-1],c=xs[i],A=deck(a),C=deck(c);
    const shade=i%3===0?'#f4e8c9':i%3===1?'#e4dfc9':'#efe6cf';
    const bottomA=soffit(a),bottomC=soffit(c);
    face('stone',[[a,A,halfRoad],[c,C,halfRoad],[c,C,-halfRoad],[a,A,-halfRoad]],
      shade,[[a/32,0],[c/32,0],[c/32,1.1],[a/32,1.1]],[0,1,0]);
    face('stone',[[a,bottomA,-halfRoad],[c,bottomC,-halfRoad],[c,bottomC,halfRoad],[a,bottomA,halfRoad]],
      '#8c9689',[[a/24,0],[c/24,0],[c/24,1],[a/24,1]],[0,-1,0]);
    for(const s of [-1,1]){
      const z=s*halfRoad;
      face('stone',[[a,bottomA,z],[c,bottomC,z],[c,C,z],[a,A,z]],'#e4dfc8',
        [[a/30,bottomA/20],[c/30,bottomC/20],[c/30,C/20],[a/30,A/20]],[0,0,s]);
      if(a>=-64&&c<=64){
        // Individual granite voussoirs follow the intrados, with narrow mortar joints.
        const m=.2,x0=a+m,x1=c-m,zz=z+s*.60;
        face('solid',[[x0,soffit(x0),zz],[x1,soffit(x1),zz],[x1,rim(x1),zz],[x0,rim(x0),zz]],i%3?'#b0b2a0':'#c2c0a9',uv(),[0,0,s]);
      }
      if(a>=-64&&c<=64){
        const zRail=z+s*.01;
        rod([a,A+6,zRail],[c,C+6,zRail],.92,.92,'#a1a798','solid',6);
        rod([a,A+1.15,zRail],[c,C+1.15,zRail],1.15,1.15,'#919d90','solid',6);
      }
    }
  }
  for(const z of [-halfRoad,halfRoad])for(const x of [-64,-48,-32,-16,0,16,32,48,64]){
    const y=deck(x);
    const tall=x===0||Math.abs(x)===64;
    box(x,y-.35,z,2.7,2,3.25,'#999f90');
    box(x,y+1.3,z,2.05,tall?6.4:5.5,2.4,'#c7c6af','stone',27);
    box(x,y+(tall?7.65:6.75),z,2.8,.9,3.1,'#a9b09a');
    if(tall){
      rod([x,y+8.55,z],[x,y+9.45,z],1.25,1.67,'#c0bfa7','solid',8);
      rod([x,y+9.45,z],[x,y+11.35,z],1.67,.24,'#b4bba5','solid',8);
    }
  }
  for(const x of [-72,72])for(const z of [-halfRoad,halfRoad]){
    const y=deck(x);box(x,-10,z+Math.sign(z)*1.4,10,y+11,6,'#c7c9ad','stone',28);
    box(x,y-.1,z+Math.sign(z)*1.4,11,1.45,6.9,'#a3ac99');
  }
}

function terrace(b){
  const {rod,face,uv}=b;
  rod([0,-1.6,0],[0,.15,0],31,31,'#a7b29d','stone',16);
  rod([0,.15,0],[0,1.3,0],29.8,29.8,'#b1b5a0','stone',16);
  rod([0,1.3,0],[0,2.1,0],27.5,27.2,'#bcc2a8','solid',16);
  function ring(r,w,col,segments){
    for(let i=0;i<segments;i++){
      const a=i/segments*2*Math.PI,c=(i+1)/segments*2*Math.PI;
      const p=(angle,radius)=>[Math.sin(angle)*radius,2.16,Math.cos(angle)*radius];
      face('solid',[p(a,r),p(c,r),p(c,r+w),p(a,r+w)],col,uv(),[0,1,0]);
    }
  }
  ring(23.3,.50,'#7a8c80',32);ring(22,.36,'#ded9b0',32);ring(13.3,.40,'#85998c',32);
  for(let j=0;j<8;j++){const a=j*Math.PI*.25,c=Math.cos(a),s=Math.sin(a);
    const p=(u,v)=>[c*u-s*v,2.19,s*u+c*v];
    for(let i=0;i<3;i++){
      const u=16+i*1.7,segments=(j>>i)&1?[[-3,3]]:[[-3,-.6],[.6,3]];
      for(const [start,end] of segments)face('solid',[p(u,start),p(u,end),p(u+.54,end),p(u+.54,start)],'#7d8c79',uv(),[0,1,0]);
    }
  }
}
function stele(b){
  const {box,rod,face,uv}=b;
  box(0,-1,0,17,3.3,10,'#b0b5a1','stone',25);box(0,2.2,0,15,1.9,8,'#9fa895');
  const outline=[[-6,3.7],[6.1,3.7],[6.1,21.3],[5.6,23.1],[2.4,24.7],[-1.1,24.0],[-4.7,23.8],[-6.3,21.0]];
  const front=outline.map(([x,y])=>[x,y,2.7]),back=outline.map(([x,y])=>[x,y,-2.7]);
  face('stone',front,'#c4c9b2',front.map(p=>[p[0]/19,p[1]/22]),[0,0,1]);
  face('stone',back,'#a5af9e',back.map(p=>[p[0]/19,p[1]/22]),[0,0,-1]);
  for(let i=1;i<outline.length;i++)face('solid',[front[i-1],back[i-1],back[i],front[i]],'#9eaa9a',uv());
  for(let i=0;i<2;i++){
    const y=14.4-i*6.35,u=(i?146:110)/256,w=2.96;
    face('ink',[[-w,y,2.75],[w,y,2.75],[w,y+6.35,2.75],[-w,y+6.35,2.75]],'#e2e7d5',
      [[u-.056,.010],[u+.056,.010],[u+.056,.240],[u-.056,.240]],[0,0,1]);
  }
  for(const x of [-5,3.5])rod([x,3.8,3.4],[x+1,5.9,2.9],.9,.2,'#829478','solid',5);
}

export function createArchitecture(scene,world){
  const materials=surfaces(),b=architectureBatch(scene,materials),lights=[];
  for(const o of world.objects){
    if(['house','shop','cottage'].includes(o.kind)){
      const angle=o.kind==='shop'?-.075:o.kind==='house'?.055:o.flip?-.075:.085;
      b.local(o.x,o.y,angle,()=>building(b,o,lights));
    } else if(o.kind==='lantern'){
      b.local(o.x,o.y,0,()=>{
        const h=o.h*.66,side=o.x%2===0?-1:1;
        b.box(0,-.5,0,4.1,2.8,4.1,'#a5ad98','stone',25);
        b.box(0,2,0,1.5,h-1,1.55,'#745541');
        b.box(side*2.3,h-.8,0,6.4,1.15,1.45,'#7c6147');
        b.rod([0,h-4,0],[side*3.2,h-.7,0],.48,.53,'#846b4d');
        lantern(b,side*4.4,h-o.h*.165,0,o.h*.16,lights);
      });
    } else if(o.kind==='stele') b.local(o.x,o.y-1,-.10,()=>stele(b));
  }
  b.local(world.bridge.x,world.bridge.y,0,()=>bridge(b));
  b.local(world.platform.x,world.platform.y,0,()=>terrace(b));
  b.finish();
  const lamps=lights.map(([x,y,z])=>({x,y,z}));
  const update=(light,time=0)=>{
    const night=light.night||0,dusk=light.dusk||0,flicker=.98+.02*Math.sin(time*3.6);
    materials.shades.emissiveIntensity=(.065+.65*dusk+1.50*night)*flicker;
    materials.windows.emissiveIntensity=.025+.25*dusk+.78*night;
  };
  update({day:1});
  return {lamps,update};
}
