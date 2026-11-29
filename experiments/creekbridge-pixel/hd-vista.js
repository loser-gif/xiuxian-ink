import * as THREE from './vendor/three.module.js';

// These are spatially separate scenic flats. Their world-space separation gives
// a moving camera a different silhouette and parallax rate for each rocky ridge.
const ridges=[
  {asset:'haze', z:-1260, width:3900, height:605, bottom:-194, haze:.23},
  {asset:'gate', z:-580, width:2750, height:523, bottom:-146, haze:.08},
  {asset:'valley', z:-200, width:2100, height:443, bottom:-155, haze:.03}
];
const centerX=520, pictureWidth=1792, pictureHeight=330;
const ridgeSpan=5;
const vary='varying vec2 vUv;';
const planeVertex=vary+`
void main(){
  vUv=uv;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`;
const output=`
  gl_FragColor=vec4(pow(max(col,vec3(0.)),vec3(2.2)),alpha);
  #include <colorspace_fragment>
`;

function noiseTable(){
  const size=128,bytes=new Uint8Array(size*size*4);
  let state=41713;
  const random=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
  const periods=[4,8,16,32,64];
  const grids=periods.map(n=>Float32Array.from({length:n*n},random));
  function sample(x,y,index){
    const p=periods[index],g=grids[index],hx=x*p/size,hy=y*p/size;
    const ix=Math.floor(hx),iy=Math.floor(hy),s=hx-ix,t=hy-iy;
    const u=s*s*(3-2*s),v=t*t*(3-2*t);
    const at=(dx,dy)=>g[((iy+dy)%p)*p+(ix+dx)%p];
    return (at(0,0)*(1-u)+at(1,0)*u)*(1-v)+(at(0,1)*(1-u)+at(1,1)*u)*v;
  }
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const i=4*(y*size+x);
    const n=sample(x,y,0)*.44+sample(x,y,1)*.28+sample(x,y,2)*.15+sample(x,y,3)*.09+sample(x,y,4)*.04;
    bytes[i]=Math.round(255*n);bytes[i+1]=Math.round(255*sample(x,y,2));
    bytes[i+2]=Math.round(random()*255);bytes[i+3]=255;
  }
  const texture=new THREE.DataTexture(bytes,size,size,THREE.RGBAFormat);
  texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
  texture.minFilter=texture.magFilter=THREE.LinearFilter;
  texture.needsUpdate=true;
  return texture;
}
function shader(uniforms,fragment,vertex=planeVertex,transparent=false){
  return new THREE.ShaderMaterial({
    uniforms, vertexShader:vertex, fragmentShader:vary+fragment,
    transparent, toneMapped:false, side:THREE.DoubleSide, depthWrite:!transparent
  });
}
export function createVista(scene) {
  const winds=noiseTable(),loader=new THREE.TextureLoader();
  const time={value:0},dusk={value:0},night={value:0};
  const skyUniforms={wind:{value:winds},time,dusk,night,
    viewWorld:{value:new THREE.Matrix4()},invProj:{value:new THREE.Matrix4()}};
  const sky=shader(skyUniforms,`
uniform sampler2D wind;
uniform float time,dusk,night;
uniform mat4 viewWorld,invProj;
void main(){
  vec4 farPoint=invProj*vec4(vUv*2.-1.,1.,1.);
  vec3 ray=normalize(mat3(viewWorld)*farPoint.xyz);
  float elevation=ray.y;
  float gradient=smoothstep(-.12,.30,elevation);
  vec3 day=mix(vec3(.88,.88,.742),vec3(.295,.593,.676),gradient);
  vec3 tea=mix(vec3(.98,.784,.53),vec3(.375,.478,.624),gradient);
  vec3 midnight=mix(vec3(.30,.45,.52),vec3(.062,.121,.239),gradient);
  vec3 col=mix(mix(day,tea,dusk),midnight,night);
  vec2 atlas=ray.xz/(max(-.02,elevation)+.29)*.42;
  float cirrus=texture2D(wind,atlas*vec2(1.,2.3)+vec2(time*.00065,.1)).r;
  float cloud=smoothstep(.52,.70,cirrus)*smoothstep(-.06,.08,elevation)*.69;
  vec3 cloudColor=mix(mix(vec3(.92,.927,.832),vec3(.99,.817,.641),dusk),vec3(.30,.37,.48),night);
  col=mix(col,cloudColor,cloud);
  vec2 stars=vec2(atan(ray.x,-ray.z),asin(ray.y))*575.;
  vec2 cell=floor(stars),star=fract(stars)-.5;
  float dice=fract(sin(dot(cell,vec2(23.14,91.36)))*25411.75);
  float speck=step(.992,dice)*(1.-smoothstep(.06,.34,length(star)))*smoothstep(-.01,.12,elevation);
  col+=vec3(.82,.84,.69)*speck*night;
  vec3 sun=normalize(vec3(-.34,mix(.079,.032,dusk),-1.));
  vec3 moon=normalize(vec3(.088,.097,-1.));
  float s=length(ray-sun),m=length(ray-moon);
  vec3 light=mix(vec3(1.,.922,.704),vec3(1.,.78,.485),dusk);
  col=mix(col,light,.43*exp(-s*10.)*(1.-night));
  col=mix(col,light,(1.-smoothstep(.017,.019,s))*(1.-night)*(.93-cloud*.23));
  col=mix(col,vec3(.65,.78,.80),.28*exp(-m*18.)*night);
  float moonmark=texture2D(wind,ray.xy*23.).g;
  col=mix(col,vec3(.83,.872,.815)+.065*moonmark,(1.-smoothstep(.013,.015,m))*night);
  float alpha=1.;
  ${output}
}`,vary+`
void main(){vUv=uv;gl_Position=vec4(position.xy,.99999,1.);}
`);
  sky.depthTest=false;sky.depthWrite=false;
  const skySheet=new THREE.Mesh(new THREE.PlaneGeometry(2,2),sky);
  skySheet.frustumCulled=false;skySheet.renderOrder=-100;scene.add(skySheet);
  skySheet.onBeforeRender=(_renderer,_scene,camera)=>{
    skyUniforms.invProj.value.copy(camera.projectionMatrixInverse);
    skyUniforms.viewWorld.value.copy(camera.matrixWorld);
  };

  const loads=[];
  for(const [i,r] of ridges.entries()){
    const key=r.asset;
    const url=new URL('./assets/vista-'+key+'.png',import.meta.url).href;
    let texture;
    loads.push(new Promise((resolve,reject)=>{texture=loader.load(url,resolve,undefined,reject);}));
    texture.magFilter=THREE.NearestFilter;
    texture.minFilter=THREE.LinearMipmapLinearFilter;
    const rock=shader({art:{value:texture},dusk,night,haze:{value:r.haze},
      foot:{value:530/r.height},hasGate:{value:i===1?1:0}},`
uniform sampler2D art;
uniform float dusk,night,haze,foot,hasGate;
void main(){
  // Outside the composed painting, fold only the outer foothills. The temple
  // stays unique even at the eastern walk limit on a wide mobile viewport.
  float x=(vUv.x-.5)*${ridgeSpan.toFixed(1)}+.5;
  float overshoot=max(-x,x-1.);
  float foothill=.23-abs(mod(max(overshoot,0.),.46)-.23);
  float u=x<0.?foothill:(x>1.?1.-foothill:x);
  vec2 uv=vec2(u,max(.001,vUv.y*(1.+foot)-foot));
  vec4 painted=texture2D(art,uv);
  if(painted.a<.5)discard;
  float value=dot(painted.rgb,vec3(.23,.59,.18));
  vec3 day=painted.rgb;
  vec3 warm=day*vec3(1.10,.93,.85)+smoothstep(.42,.84,value)*vec3(.082,.028,0.);
  vec3 ink=vec3(.076,.142,.205)+value*vec3(.239,.339,.367);
  vec3 col=mix(mix(day,warm,dusk),ink,night);
  col=mix(col,mix(mix(vec3(.81,.85,.76),vec3(.92,.77,.62),dusk),vec3(.26,.385,.46),night),haze);
  float windows=hasGate*smoothstep(.14,.32,painted.r-painted.b)*
    smoothstep(.53,.56,uv.x)*(1.-smoothstep(.65,.67,uv.x))*smoothstep(.58,.69,uv.y);
  col=mix(col,vec3(.98,.742,.381),windows*(.36*dusk+.97*night));
  float alpha=1.;
  ${output}
}`);
    const mesh=new THREE.Mesh(new THREE.PlaneGeometry(r.width*ridgeSpan,r.height+530),rock);
    mesh.position.set(centerX,r.bottom+(r.height-530)/2,r.z);
    mesh.renderOrder=-80+i*3;mesh.name='Painted ridge '+key;scene.add(mesh);
  }

  const gate=ridges[1];
  const px=x=>centerX+(x/pictureWidth-.5)*gate.width;
  const py=y=>gate.bottom+(1-y/pictureHeight)*gate.height;
  // The cataract separates into two threads at the shrine's western lip.
  const fallMat=shader({wind:{value:winds},time,dusk,night},`
uniform sampler2D wind;uniform float time,dusk,night;
void main(){
  float y=vUv.y;
  float n=texture2D(wind,vec2(vUv.x*.73+sin(y*8.)*.02,y*.70+time*.058)).r;
  float x=vUv.x-.5+sin(y*6.3)*.08;
  float edge=1.-smoothstep(.24,.46,abs(x));
  float strands=smoothstep(.12,.73,.5+.5*sin(x*40.+n*3.));
  float foam=smoothstep(.48,.72,n);
  vec3 col=mix(vec3(.59,.785,.755),vec3(.90,.936,.819),foam*.57+strands*.35);
  col=mix(col,mix(col*vec3(1.03,.93,.76),vec3(.45,.63,.66),night),max(dusk,night));
  float alpha=edge*(.42+.45*strands)*smoothstep(.0,.15,y);
  ${output}
}`,planeVertex,true);
  for(const [x,top,w,h] of [[1045,111,13,169],[1053,128,5,130]]){
    const mesh=new THREE.Mesh(new THREE.PlaneGeometry(w*gate.width/pictureWidth,h*gate.height/pictureHeight),fallMat);
    mesh.position.set(px(x),py(top+h/2),gate.z+3);
    mesh.renderOrder=-75;scene.add(mesh);
  }
  // Broad physical mist ribbons drift in front of the ridges. They are kept
  // above the far canyon floor, below gate roofs and behind the playable canopy.
  for(const [i,z] of [-820,-395,-125].entries()){
    const cloud=shader({wind:{value:winds},time,dusk,night,seed:{value:i*1.79},density:{value:[.80,.71,.42][i]}},`
uniform sampler2D wind;uniform float time,dusk,night,seed,density;
void main(){
  float n=texture2D(wind,vec2(vUv.x*3.4+time*.0015+seed,vUv.y*.87+seed)).r;
  float detail=texture2D(wind,vec2(vUv.x*11.-time*.00065,vUv.y*2.2+seed)).r;
  float crest=.36+(n-.43)*1.12+(detail-.45)*.22+sin(vUv.x*17.+seed)*.09;
  float body=(1.-smoothstep(crest-.16,crest+.12,vUv.y))*smoothstep(.02,.24,vUv.y);
  vec3 lit=mix(mix(vec3(.876,.90,.78),vec3(.946,.813,.661),dusk),vec3(.375,.514,.571),night);
  vec3 sh=mix(mix(vec3(.56,.715,.685),vec3(.68,.651,.644),dusk),vec3(.215,.342,.418),night);
  vec3 col=mix(sh,lit,smoothstep(.23,.65,vUv.y+detail*.13));
  float alpha=body*density*(.34+smoothstep(.31,.64,n)*.65);
  ${output}
}`,planeVertex,true);
    const mesh=new THREE.Mesh(new THREE.PlaneGeometry(3450,[127,102,65][i]),cloud);
    mesh.position.set(centerX,[105,70,30][i],z);
    mesh.renderOrder=-73+i*2;scene.add(mesh);
  }
  return {
    ready:Promise.all(loads),
    update(light,seconds){
      time.value=seconds;dusk.value=light.dusk||0;night.value=light.night||0;
    }
  };
}
