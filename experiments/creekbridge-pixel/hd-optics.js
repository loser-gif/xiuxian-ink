import * as T from './vendor/three.module.js';

const smooth=(a,b,x)=>{const t=T.MathUtils.clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
export function sunlight(phase) {
  const dusk=smooth(.31,.49,phase)*(1-smooth(.57,.69,phase));
  const night=smooth(.55,.71,phase)*(1-smooth(.89,1,phase));
  return {night,dusk,day:Math.max(0,1-dusk-night),zenith:Math.max(0,Math.sin(phase*Math.PI*1.55))};
}
function halo() {
  const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),grad=g.createRadialGradient(32,32,0,32,32,32);
  grad.addColorStop(0,'rgba(255,231,163,.92)');grad.addColorStop(.12,'rgba(255,202,117,.60)');grad.addColorStop(.35,'rgba(250,163,82,.19)');grad.addColorStop(1,'rgba(218,131,47,0)');
  g.fillStyle=grad;g.fillRect(0,0,64,64);const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;return tx;
}
export function createIllumination(scene,lamps) {
  const hemi=new T.HemisphereLight(0xe0eee8,0x7b8270,1.28);
  const sun=new T.DirectionalLight(0xffe5ae,2.45);sun.castShadow=true;
  const sc=sun.shadow.camera;Object.assign(sc,{left:-325,right:325,top:265,bottom:-265,near:2,far:1000});
  sun.shadow.mapSize.set(1024,1024);sun.shadow.normalBias=.56;sun.shadow.bias=-.00028;
  sun.target.position.set(550,0,335);scene.add(hemi,sun,sun.target);
  const candle=new T.SpriteMaterial({map:halo(),transparent:true,depthWrite:false,blending:T.AdditiveBlending});
  const glows=lamps.map(p=>{const s=new T.Sprite(candle);s.position.set(p.x,p.y,p.z);s.scale.setScalar(18);scene.add(s);return s;});
  const lanterns=Array.from({length:3},()=>{const p=new T.PointLight(0xffad61,0,82,1.25);scene.add(p);return p;});
  const fog=new T.Fog(0xaec9bc,370,1260);scene.fog=fog;
  const fill=new T.DirectionalLight(0xc0dee4,.35);fill.position.set(721,183,518);fill.target.position.set(520,5,350);scene.add(fill,fill.target);
  const daySun=new T.Color('#ffebc7'),duskSun=new T.Color('#ffa263'),moon=new T.Color('#aabfe2');
  const daySky=new T.Color('#cce6f1'),duskSky=new T.Color('#decdc9'),nightSky=new T.Color('#789eb7');
  const dayFog=new T.Color('#aecabd'),duskFog=new T.Color('#c19892'),nightFog=new T.Color('#385360');
  const ground=new T.Color('#7c836e'),darkGround=new T.Color('#536470');
  return {sun,update(light,t,focus){
    const {night,dusk}=light;
    sun.color.copy(daySun).lerp(duskSun,dusk).lerp(moon,night);
    sun.intensity=2.35+.3*dusk-1.48*night;
    sun.position.set(focus.x-292,284-136*dusk-60*night,focus.z+81-106*dusk);
    fill.intensity=.29+.15*dusk+.10*night;
    sun.target.position.set(focus.x,0,focus.z-20);
    hemi.color.copy(daySky).lerp(duskSky,dusk).lerp(nightSky,night);
    hemi.groundColor.copy(ground).lerp(darkGround,night);hemi.intensity=1.10-.24*dusk-.56*night;
    fog.color.copy(dayFog).lerp(duskFog,dusk).lerp(nightFog,night);
    candle.opacity=(dusk*.42+night*.81)*(.98+.02*Math.sin(t*4));
    glows.forEach(s=>s.visible=candle.opacity>.025);
    const nearest=[...lamps].sort((a,b)=>(a.x-focus.x)**2+(a.z-focus.z)**2-(b.x-focus.x)**2-(b.z-focus.z)**2);
    for(let i=0;i<lanterns.length;i++){const l=lanterns[i],p=nearest[i];if(!p)continue;l.position.set(p.x,p.y-2,p.z+2);l.intensity=(dusk*16+night*55)*(.97+Math.sin(t*3+i)*.03);}
  }};
}
export function createAtmosphere(scene){
  // Shafts enter the clearing through breaks in the willow crown and stop at ground level.
  const mats=[];
  for(const [x,z,w,h] of [[507,295,8,104],[521,300,15,120],[705,307,11,131],[737,298,7,92],[399,314,5,97]]){
    const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{strength:{value:.12},time:{value:0}},
      vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:'varying vec2 v;uniform float strength,time;void main(){float edge=pow(sin(3.14159*v.x),2.5);float band=.76+.24*sin(v.x*12.+v.y*2.+time*.23);float a=edge*band*sin(v.y*3.14159)*strength;gl_FragColor=vec4(1.,.89,.59,a);}'});
    const quad=new T.PlaneGeometry(1,1);const p=quad.attributes.position;
    for(let i=0;i<p.count;i++){const f=p.getY(i)+.5;const xx=p.getX(i)*w*(1.7-f*.7);p.setXYZ(i,x+xx+(1-f)*32,f*h,z+(1-f)*28);}
    const m=new T.Mesh(quad,mat);m.renderOrder=4;scene.add(m);mats.push(mat);
  }
  const count=76,verts=new Float32Array(count*3),colors=new Float32Array(count*3);
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(verts,3).setUsage(T.DynamicDrawUsage));
  for(let i=0;i<count;i++){const c=new T.Color(i%3?'#ede4b1':'#dca6a0');colors.set([c.r,c.g,c.b],i*3);}
  geo.setAttribute('color',new T.BufferAttribute(colors,3));
  const specks=new T.Points(geo,new T.PointsMaterial({size:.82,vertexColors:true,transparent:true,opacity:.74,depthWrite:false}));
  specks.frustumCulled=false;scene.add(specks);
  const rainGeo=new T.BufferGeometry(),drops=new Float32Array(180*6);rainGeo.setAttribute('position',new T.BufferAttribute(drops,3).setUsage(T.DynamicDrawUsage));
  const rain=new T.LineSegments(rainGeo,new T.LineBasicMaterial({color:0xbcd3d0,transparent:true,opacity:.38,depthWrite:false}));rain.frustumCulled=false;scene.add(rain);
  return {update(t,light,weather,focus,quality){
    const wet=weather==='rain',low=quality==='low';
    for(const m of mats){m.uniforms.strength.value=(.080+.058*light.dusk)*(1-light.night)*(wet?.2:1);m.uniforms.time.value=t;}
    const n=low?30:count;geo.setDrawRange(0,n);
    for(let i=0;i<n;i++){
      const x=220+(i*137.47)%650,z=206+(i*59.71)%320,y=5+(i*16.19)%54;
      verts[i*3]=x+Math.sin(t*.31+i)*6;verts[i*3+1]=y+3*Math.sin(i+t*.55);verts[i*3+2]=z+Math.sin(i*2+t*.3)*8;
    }geo.attributes.position.needsUpdate=true;
    specks.material.size=.7+.48*light.night;specks.material.opacity=.48+.26*light.night;rain.visible=wet;
    if(wet){const n=low?60:180;rainGeo.setDrawRange(0,n*2);for(let i=0;i<n;i++){const x=focus.x-225+(i*113.1)%460,z=focus.z-130+(i*69.3)%415,y=142-((i*33.5+t*93)%140);drops.set([x,y,z,x-1.2,y-5.8,z+.6],i*6);}rainGeo.attributes.position.needsUpdate=true;}
  }};
}

export function createLens(renderer) {
  const target=new T.WebGLRenderTarget(2,2,{minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:true});
  target.depthTexture=new T.DepthTexture(2,2,T.UnsignedShortType);
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,0,1);
  const mat=new T.ShaderMaterial({uniforms:{map:{value:target.texture},depth:{value:target.depthTexture},px:{value:new T.Vector2(1,1)},focus:{value:410},near:{value:2},far:{value:3900}},
    vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`varying vec2 v;uniform sampler2D map,depth;uniform vec2 px;uniform float near,far,focus;
      void main(){float d=texture2D(depth,v).x;float z=near*far/(far-d*(far-near));
        float c=(1.-smoothstep(focus*.34,focus*.65,z))*2.6+smoothstep(focus*2.4,focus*4.3,z)*.77;
        vec3 color=texture2D(map,v).rgb;
        if(c>.09){vec2 uvOffset=c*px;vec3 blur=texture2D(map,v+uvOffset).rgb+texture2D(map,v-uvOffset).rgb+texture2D(map,v+vec2(-uvOffset.x,uvOffset.y)).rgb+texture2D(map,v+vec2(uvOffset.x,-uvOffset.y)).rgb;color=mix(color,blur*.25,.65);}
        float edge=smoothstep(.38,.80,length((v-.5)*vec2(.87,1.)));color*=1.-edge*.17;
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
      }`});
  scene.add(new T.Mesh(new T.PlaneGeometry(2,2),mat));
  return {resize(w,h){target.setSize(w,h);mat.uniforms.px.value.set(1/w,1/h);},draw(world,cam,dist){
    mat.uniforms.focus.value=dist;mat.uniforms.near.value=cam.near;mat.uniforms.far.value=cam.far;
    renderer.setRenderTarget(target);renderer.render(world,cam);renderer.setRenderTarget(null);renderer.render(scene,camera);
  }};
}
