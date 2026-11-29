import * as THREE from './vendor/three.module.js';
import {riverBanks} from './world.js';

const X0=-256, Z0=-180, WIDTH=1536, DEPTH=1000, WATER=-4.2;
const saturate=x=>Math.max(0,Math.min(1,x));
const ease=x=>{const n=saturate(x);return n*n*(3-2*n);};
let groundTexture, groundReady;

export function preloadTerrain(url=new URL('./assets/hd-ground.webp',import.meta.url).href) {
  if(!groundReady) {
    groundReady=new Promise((resolve,reject)=>{
      groundTexture=new THREE.TextureLoader().load(url,resolve,undefined,reject);
      groundTexture.colorSpace=THREE.SRGBColorSpace;
      groundTexture.magFilter=THREE.NearestFilter;
      groundTexture.minFilter=THREE.LinearMipmapLinearFilter;
      groundTexture.anisotropy=4;
    });
  }
  return groundReady;
}

function margin(x,z) {
  const b=riverBanks(z);
  return Math.max(b.left-x,x-b.right);
}
function highland(x,z) {
  const far=ease((171-z)/164);
  return far*(-42+18*Math.sin(x*.013+z*.015)+8*Math.sin(x*.036-z*.017));
}
export function landHeight(x,z) {
  const shore=margin(x,z);
  const wet=ease((3-shore)/13);
  const bed=ease((-2-shore)/17);
  return highland(x,z)-8.2*wet-2.6*bed;
}
function terrainGeometry() {
  const pos=[],uv=[],idx=[];
  let count=0;
  const slice=8,westColumns=29,eastColumns=21;
  for(let z=Z0;z<=Z0+DEPTH;z+=slice) {
    const b=riverBanks(z),xs=[];
    const left=b.left-18, right=b.right+18;
    const span=Math.max(.01,b.right-b.left),lip=Math.min(3,span*.12),toe=Math.min(6,span*.23);
    for(let i=0;i<westColumns;i++) xs.push(X0+(left-X0)*i/westColumns);
    xs.push(left,b.left-7,b.left-1,b.left+lip);
    for(let i=0;i<13;i++) xs.push(b.left+toe+(span-toe*2)*i/12);
    xs.push(b.right-lip,b.right+1,b.right+7,right);
    for(let i=1;i<=eastColumns;i++) xs.push(right+(X0+WIDTH-right)*i/eastColumns);
    count=xs.length;
    for(const x of xs) {
      pos.push(x,landHeight(x,z),z);
      uv.push((x-X0)/WIDTH,1-(z-Z0)/DEPTH);
    }
  }
  for(let row=0;row<DEPTH/slice;row++) for(let col=0;col<count-1;col++) {
    const i=row*count+col;idx.push(i,i+count,i+1,i+1,i+count,i+count+1);
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geometry.setIndex(idx);geometry.computeVertexNormals();return geometry;
}

const randomSeed=s=>()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};
function colouredGeometry(positions,colours) {
  const mesh=new THREE.BufferGeometry();
  mesh.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  mesh.setAttribute('color',new THREE.Float32BufferAttribute(colours,3));
  mesh.computeVertexNormals();
  return mesh;
}
function putTriangle(points,col,vertices,colours,light=1) {
  for(const point of points){
    vertices.push(...point);colours.push(col.r*light,col.g*light,col.b*light);
  }
}

// Cleaved schist at the waterline has a dark wet toe and broken moss-capped shelves.
function makeRiverStones() {
  const rand=randomSeed(98177),v=[],cs=[];
  const faces=['#727f7b','#6b7879','#7f8581','#848981','#687975','#849482'].map(c=>new THREE.Color(c));
  const wet=new THREE.Color('#526a65'), moss=new THREE.Color('#809265');
  function block(x,z,rx,rz,height,base,green) {
    const n=7,top=[],belt=[],foot=[];
    const angle=rand()*1.4, colour=faces[Math.floor(rand()*faces.length)];
    for(let j=0;j<n;j++){
      const a=angle+j*6.283/n,rr=.83+.27*rand();
      const dx=Math.cos(a)*rr*rx,dz=Math.sin(a)*rr*rz,cap=.72+.16*rand();
      foot.push([x+dx*.83,base-.25,z+dz*.83]);
      belt.push([x+dx,base+height*(.32+.10*rand()),z+dz]);
      top.push([x+dx*cap,base+height*(.88+.12*rand()),z+dz*cap]);
    }
    const centre=[x-rx*.10,base+height*1.06,z-rz*.05];
    for(let j=0;j<n;j++){
      const k=(j+1)%n;
      putTriangle([foot[j],belt[j],foot[k]],wet,v,cs,.76+rand()*.18);
      putTriangle([foot[k],belt[j],belt[k]],wet,v,cs,.82+rand()*.18);
      const edge=.77+.2*rand();
      putTriangle([belt[j],top[j],belt[k]],colour,v,cs,edge);
      putTriangle([belt[k],top[j],top[k]],colour,v,cs,edge);
      putTriangle([top[k],top[j],centre],green&&rand()>.42?moss:colour,v,cs,1.05+rand()*.19);
    }
  }
  for(let i=0;i<176;i++) {
    const z=150+rand()*569,b=riverBanks(z),left=i%2===0,sign=left?-1:1;
    // Alternating shelves leave quiet gravel coves between the larger outcrops.
    const tide=Math.sin(z*.052+(left?1:3));
    if(tide<-.43 && rand()>.28)continue;
    const edge=left?b.left:b.right,rx=1.9+rand()*4.8+(tide>.60?2:0),rz=rx*(.7+rand()*.85);
    const x=edge+sign*(rand()*8-5);
    block(x,z,rx,rz,1.9+rand()*3.7,Math.max(-5.2,landHeight(x,z)-1.1),true);
    if(rand()>.56)block(x-sign*(rx*.8+1),z+rz*.47,rx*.66,rz*.55,1.2+rand()*2.1,-5,false);
  }
  // A few half-submerged clusters break the current and catch light in the foreground.
  for(const [x,z,scale] of [[598,410,.85],[652,311,.68],[601,272,.8],[541,464,.61],[611,513,1.02],[574,570,.65]]){
    for(let i=0;i<4;i++){
      const s=1.2+rand()*4.8;
      block(x+rand()*8,z+rand()*9,s*1.55*scale,s*scale,1.2+s*.30,-5.2,false);
    }
  }
  // Outcropping strata follow the bank tangent rather than forming a string of boulders.
  for(const [z0,left] of [[311,true],[324,false],[406,true],[454,false],[514,true],[556,false]]){
    for(let i=0;i<5;i++){
      const z=z0+i*4.7+rand()*2,b=riverBanks(z),s=left?-1:1,x=(left?b.left:b.right)+s*(1+rand()*2);
      block(x,z,3.6+rand()*3,5+rand()*3,2.4+rand()*2,-3.8,i%2===0);
      if(i%2===0)block(x-s*3,z+1.5,3+rand()*2,4.1,1.5+rand(),-4.8,false);
    }
  }
  const material=new THREE.MeshLambertMaterial({vertexColors:true});
  const m=new THREE.Mesh(colouredGeometry(v,cs),material);m.name='层岩与溪石';m.receiveShadow=true;m.castShadow=true;return m;
}

// One draw for the grass, herb leaves and native wildflowers. Root and tip have separate values.
function makeHerbs() {
  const rand=randomSeed(64601),v=[],cs=[];
  const palette=['#718b58','#859756','#74894e','#91a25e','#648359','#798e68'].map(c=>new THREE.Color(c));
  const flowers=['#d7b96d','#dcca89','#b2adc8','#dcc6b8','#c9c9a2'].map(c=>new THREE.Color(c));
  const patches=[[420,391,18,9],[457,350,17,8],[540,320,17,13],[512,413,31,16],
    [694,386,19,7],[732,326,22,9],[755,374,21,9],[847,299,16,9],[867,380,29,16],
    [379,398,18,9],[279,409,21,9],[530,462,17,19],[725,441,39,17],[206,407,27,9],
    [362,463,17,17],[487,539,39,22],[758,509,29,16],[861,421,21,13],[246,341,20,9]];
  for(let i=0;i<85;i++){
    const z=161+rand()*501,b=riverBanks(z),side=i%2?-1:1,x=(side===-1?b.left:b.right)+side*(4+rand()*7);
    if(z<389&&z>346)continue;
    patches.push([x,z,5+rand()*7,5+rand()*8]);
  }
  for(const [cx,cz,rx,rz] of patches) {
    const bud=rand()>.65,petal=flowers[Math.floor(rand()*flowers.length)];
    for(let j=0;j<24;j++) {
      const a=rand()*6.283,r=Math.sqrt(rand()),x=cx+Math.cos(a)*rx*r,z=cz+Math.sin(a)*rz*r;
      if(margin(x,z)<1.5)continue;
      const base=landHeight(x,z)+.1, height=1.1+rand()*2.2;
      for(let k=0;k<3;k++){
        const aa=rand()*6.28,dx=Math.cos(aa),dz=Math.sin(aa),h=height*(.7+rand()*.6),w=.22+rand()*.36;
        const col=palette[Math.floor(rand()*palette.length)];
        v.push(x-dz*w,base,z+dx*w,x+dz*w,base,z-dx*w,x+dx*h*.49,base+h,z+dz*h*.49);
        cs.push(col.r*.67,col.g*.67,col.b*.67,col.r*.88,col.g*.88,col.b*.88,col.r*1.21,col.g*1.21,col.b*1.16);
      }
      if(bud && rand()>.58){
        const p=[x+.39,base+height*.98,z-.14],w=.48+rand()*.32;
        putTriangle([[p[0]-w,p[1],p[2]], [p[0]+w,p[1]+.38,p[2]], [p[0],p[1]+w,p[2]+.32]],petal,v,cs,1.2);
      }
    }
  }
  // Dry seed heads in the reeds form warm upright accents against the cool stream.
  const heads=new THREE.Color('#a07e51'),reed=new THREE.Color('#72865a');
  for(const [cz,left] of [[277,true],[314,false],[327,true],[399,false],[427,true],[463,false],[520,true],[576,false]]){
    for(let j=0;j<26;j++){
      const z=cz+(rand()-.5)*13,b=riverBanks(z),side=left?-1:1;
      const x=(left?b.left:b.right)+side*(.7+rand()*4.4),y=landHeight(x,z);
      const h=4.3+rand()*5.6,bend=rand()*1.2+.24;
      putTriangle([[x-.24,y,z],[x+.24,y,z],[x+bend,y+h,z+.24]],reed,v,cs);
      if(j%3!==0)continue;
      const tip=[x+bend,y+h-.3,z+.24];
      putTriangle([[tip[0]-.48,tip[1]-2.2,tip[2]],[tip[0]+.5,tip[1]-2.3,tip[2]],[tip[0]+.19,tip[1]+.25,tip[2]]],heads,v,cs,1.18);
    }
  }
  const m=new THREE.Mesh(colouredGeometry(v,cs),new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}));
  m.name='岸芷与山径野花';m.receiveShadow=true;return m;
}

// Small, irregular conifers soften the rim of the inhabitable terrace. Each copse
// occupies its own depth, and their silhouettes leave the head of the stream open.
function makeFoothillPines() {
  const rand=randomSeed(36609), sheet=document.createElement('canvas');
  sheet.width=256;sheet.height=64;
  const ctx=sheet.getContext('2d'),v=[],cs=[],uv=[],indices=[];
  const needles=['#406c60','#4e7563','#5a7c66','#6a866a','#78926d'];
  for(let species=0;species<4;species++){
    const ox=64*species, lean=(species-1.6)*1.6;
    ctx.fillStyle='#556453';
    for(let y=9;y<64;y++)ctx.fillRect(ox+Math.round(32+lean*Math.sin(y*.052)),y,y>44?3:2,1);
    for(let tier=0;tier<12;tier++){
      const y=8+tier*3.8,reach=3+Math.sin((tier+.8)/14*Math.PI*.66)*(14+species*.8);
      for(const side of [-1,1]){
        const span=reach*(.72+rand()*.40),sag=1+rand()*3,stem=32+lean*Math.sin(y*.052);
        for(let j=0;j<span+2;j+=.8){
          const r=j/span,by=y+3.6*Math.sin(r*Math.PI)-r*sag,xx=ox+stem+side*j;
          ctx.fillStyle=needles[(tier+species)%2];
          ctx.fillRect(Math.round(xx),Math.round(by-1),2,2);
          for(let k=0;k<2;k++){
            const b=(1-r*.46)*(.85+rand()*2.9),yy=by-rand()*2.8;
            ctx.fillStyle=needles[k===0?1+Math.floor(rand()*2):2+Math.floor(rand()*3)];
            ctx.fillRect(Math.round(xx+side*rand()*1.8),Math.round(yy-b),1+Math.floor(rand()*2),Math.ceil(b));
          }
        }
      }
    }
  }
  const tex=new THREE.CanvasTexture(sheet);
  tex.colorSpace=THREE.SRGBColorSpace;tex.magFilter=THREE.NearestFilter;tex.minFilter=THREE.LinearMipMapLinearFilter;
  const clumps=[[221,88,110,21],[367,97,62,14],[469,84,77,20],[535,125,38,13],
    [695,126,41,16],[784,98,64,18],[901,82,103,26],[1043,112,69,16]];
  for(const [cx,cz,spread,count] of clumps){
    for(let i=0;i<count;i++){
      const x=cx+(rand()+rand()-1)*spread,z=cz+(rand()+rand()-1)*32;
      if(margin(x,z)<12)continue;
      const base=landHeight(x,z)-.55,h=10+rand()*13,w=h*(.67+rand()*.17),card=Math.floor(rand()*4);
      const first=v.length/3, tint=new THREE.Color().setScalar(.81+rand()*.34);
      v.push(x-w/2,base,z,x+w/2,base,z,x+w/2,base+h,z,x-w/2,base+h,z);
      for(let k=0;k<4;k++)cs.push(tint.r,tint.g,tint.b);
      const u0=card*.25+.001,u1=(card+1)*.25-.001;
      uv.push(u0,0,u1,0,u1,1,u0,1);
      indices.push(first,first+1,first+2,first,first+2,first+3);
    }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.setAttribute('color',new THREE.Float32BufferAttribute(cs,3));g.setIndex(indices);g.computeVertexNormals();
  const pines=new THREE.Mesh(g,new THREE.MeshLambertMaterial({map:tex,alphaTest:.30,vertexColors:true,side:THREE.DoubleSide}));
  pines.name='北坡·云杉林线';return pines;
}

function waterGeometry() {
  const v=[],uv=[],indices=[];
  for(let z=125;z<=819;z+=4){
    const b=riverBanks(z),r=b.right-b.left;
    const inset=Math.min(r*.35,3.8);
    for(let col=0;col<=8;col++){
      const u=col/8;v.push(b.left+inset+(r-2*inset)*u,WATER+highland(620,z),z);
      uv.push(u,z);
    }
    if(z===125)continue;
    const end=v.length/3-9;
    for(let col=0;col<8;col++){
      const a=end-9+col;indices.push(a,a+9,a+1,a+1,a+9,a+10);
    }
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(indices);return g;
}

const waterVertex = `
  varying vec3 vWorld; varying vec2 vBank; varying vec4 vReflection;
  uniform mat4 mirrorMatrix;
  #include <fog_pars_vertex>
  void main(){
    vec4 wp=modelMatrix*vec4(position,1.0);
    vWorld=wp.xyz; vBank=uv; vReflection=mirrorMatrix*wp;
    vec4 mvPosition=viewMatrix*wp; gl_Position=projectionMatrix*mvPosition;
    #include <fog_vertex>
  }`;
const waterFragment = `
  uniform sampler2D reflection; uniform float elapsed; uniform vec3 lightMix;
  uniform float hasReflection;
  varying vec3 vWorld; varying vec2 vBank; varying vec4 vReflection;
  #include <fog_pars_fragment>
  float wave(vec2 p) {
    return sin(p.x*.27+p.y*.085+elapsed*1.55)*.46+
      sin(p.y*.37-p.x*.12-elapsed*1.02+sin(p.x*.07)*1.7)*.31+
      sin(p.x*.10+p.y*.54-elapsed*1.37)*.23;
  }
  void main(){
    vec2 p=vWorld.xz;
    float night=lightMix.z,dusk=lightMix.y,edge=min(vBank.x,1.0-vBank.x);
    float w=wave(p),wz=wave(p+vec2(.0,.8)),wx=wave(p+vec2(.8,0.));
    vec3 normal=normalize(vec3((w-wx)*.68,1.0,(w-wz)*.95));
    vec3 eye=normalize(cameraPosition-vWorld);
    float facing=clamp(dot(eye,normal),0.,1.);
    vec2 sampleUV=vReflection.xy/max(vReflection.w,.001);
    sampleUV+=normal.xz*(.011+.012*(1.-facing));
    vec3 reflected=texture2D(reflection,clamp(sampleUV,vec2(.001),vec2(.999))).rgb;
    vec3 shallow=mix(vec3(.131,.338,.244),vec3(.023,.105,.099),night);
    vec3 deep=mix(vec3(.016,.163,.150),vec3(.008,.037,.058),night);
      deep=mix(deep,vec3(.112,.145,.117),dusk*.68);
    vec3 colour=mix(shallow,deep,smoothstep(.015,.31,edge));
    float fresnel=.15+pow(1.-facing,2.15)*.53;
    colour=mix(colour,reflected,clamp(fresnel*hasReflection,0.,.78));
    float thread=sin(p.y*.83+elapsed*1.62+sin(p.x*.09+p.y*.042)*3.8+sin(p.x*.25)*.75);
    float glint=smoothstep(.87,.998,thread)*smoothstep(.2,.89,w)*(.20+.8*pow(1.-facing,1.3));
    vec3 sun=mix(vec3(.54,.85,.70),vec3(1.,.62,.25),dusk);
    sun=mix(sun,vec3(.38,.58,.80),night);
    colour+=sun*glint*(.48+.38*dusk);
      // Grazing light catches small facets facing the sunset along one side of the channel.
      vec3 reflectedEye=reflect(-eye,normal);
      vec3 west=normalize(vec3(-.34,.032,-1.));
      float sunset=pow(max(0.,dot(reflectedEye,west)),24.)*dusk;
      colour+=vec3(.65,.286,.088)*sunset*(.11+.82*smoothstep(.62,.98,thread));
    // A pair of loose reflection trails under the bridge lanterns, broken by the current.
    float nearLamp=exp(-abs(p.x-559.)*.17-abs(p.y-359.)*.048)
                  +exp(-abs(p.x-680.)*.18-abs(p.y-394.)*.044);
    colour+=vec3(.92,.40,.09)*nearLamp*(night+dusk*.51)*(.14+.86*smoothstep(.63,.99,thread));
    float riffle=length((p-vec2(598.,409.))*vec2(.95,.63));
    float eddy=(1.-smoothstep(3.,14.,riffle))*smoothstep(.88,.99,sin(riffle*1.6-elapsed*1.85+w*.7));
    colour+=sun*eddy*.22;
    float rim=smoothstep(.96,1.0,sin(p.y*.37-elapsed+sin(p.y*.095)*2.));
    colour+=sun*(1.-smoothstep(.005,.035,edge))*rim*.34;
    // The arch shades the channel locally. Banks and shallow stones remain visible through the Fresnel layer.
    float under=(1.-smoothstep(10.,26.,abs(p.y-365.)))*(1.-smoothstep(57.,76.,abs(p.x-619.)));
    colour*=1.-under*.23;
    float alpha=mix(.37,.96,smoothstep(.012,.33,edge))+.055*night;
    gl_FragColor=vec4(colour,min(alpha,1.));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }`;

// A reflected camera renders into a small colour target; an oblique near plane
// excludes everything below the stream. Its texture matrix belongs to the capture.
function makeWater(scene) {
  const reflection=new THREE.WebGLRenderTarget(272,160,{minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:true});
  reflection.texture.name='溪面镜像';
  const mirror=new THREE.PerspectiveCamera(),matrix=new THREE.Matrix4();
  const bias=new THREE.Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1);
  const uniforms=THREE.UniformsUtils.merge([THREE.UniformsLib.fog,{
    reflection:{value:null},mirrorMatrix:{value:new THREE.Matrix4()}, elapsed:{value:0},
    lightMix:{value:new THREE.Vector3(1,0,0)},hasReflection:{value:0}
  }]);
  uniforms.reflection.value=reflection.texture;
  const m=new THREE.ShaderMaterial({uniforms,vertexShader:waterVertex,fragmentShader:waterFragment,transparent:true,depthWrite:false,fog:true});
  const mesh=new THREE.Mesh(waterGeometry(),m);mesh.name='清溪流与反射';mesh.renderOrder=1;
  const eye=new THREE.Vector3(),forward=new THREE.Vector3(),up=new THREE.Vector3();
  const plane=new THREE.Plane(),clip=new THREE.Vector4(),corner=new THREE.Vector4();
  const surfaceNormal=new THREE.Vector3(0,1,0);
  let lastCapture=-500,low=false;
  mesh.onBeforeRender=(renderer,_,camera)=>{
    const now=uniforms.elapsed.value;
    if(!camera.isPerspectiveCamera||camera.position.y<WATER || now-lastCapture<(low?.92:.30))return;
    lastCapture=now;
    camera.getWorldPosition(eye);camera.getWorldDirection(forward);
    mirror.position.set(eye.x,2*WATER-eye.y,eye.z);
    forward.y*=-1;up.set(0,1,0).applyQuaternion(camera.quaternion);up.y*=-1;
    mirror.up.copy(up);mirror.lookAt(forward.add(mirror.position));
    mirror.far=camera.far;mirror.near=camera.near;mirror.updateMatrixWorld(true);
    mirror.projectionMatrix.copy(camera.projectionMatrix);
    matrix.copy(bias).multiply(mirror.projectionMatrix).multiply(mirror.matrixWorldInverse);
    uniforms.mirrorMatrix.value.copy(matrix);
    plane.setFromNormalAndCoplanarPoint(surfaceNormal,new THREE.Vector3(0,WATER+.08,0)).applyMatrix4(mirror.matrixWorldInverse);
    clip.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant);
    const p=mirror.projectionMatrix.elements;
    corner.set((Math.sign(clip.x)+p[8])/p[0],(Math.sign(clip.y)+p[9])/p[5],-1.,(1.+p[10])/p[14]);
    clip.multiplyScalar(2./clip.dot(corner));
    p[2]=clip.x;p[6]=clip.y;p[10]=clip.z+1.-.002;p[14]=clip.w;
    mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert();
    const original=renderer.getRenderTarget(),xr=renderer.xr.enabled,shadows=renderer.shadowMap.autoUpdate;
    mesh.visible=false;renderer.xr.enabled=false;renderer.shadowMap.autoUpdate=false;
    try{
      renderer.setRenderTarget(reflection);renderer.clear();renderer.render(scene,mirror);uniforms.hasReflection.value=1;
    } finally {
      renderer.setRenderTarget(original);renderer.xr.enabled=xr;renderer.shadowMap.autoUpdate=shadows;mesh.visible=true;
    }
  };
  return {mesh,update(light,time,quality){
    low=quality==='low';uniforms.elapsed.value=time;uniforms.lightMix.value.set(light.day??1,light.dusk??0,light.night??0);
  }};
}

export function createTerrain(scene,world,renderer) {
  const ready=preloadTerrain();
  const ground=new THREE.Mesh(terrainGeometry(),new THREE.MeshLambertMaterial({map:groundTexture}));
  ground.name='溪畔地形与村道';ground.receiveShadow=true;
  const water=makeWater(scene),herbs=makeHerbs(),rock=makeRiverStones();
  scene.add(ground,water.mesh,rock,herbs,makeFoothillPines());
  return {ready,update(light,time,camera,quality){water.update(light,time,quality);}};
}
