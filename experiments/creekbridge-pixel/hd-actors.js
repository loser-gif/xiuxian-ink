import * as T from './vendor/three.module.js';
import {spriteImage} from './sprites.js';

export function deckHeight(x,z,world,land) {
  const d=Math.abs(x-world.bridge.x)/78;
  if(d<1&&z>=351&&z<=379)return 3+15*(1-d*d);
  const p=world.platform;
  if(Math.pow((x-p.x)/40,2)+Math.pow((z-p.y)/20,2)<1)return 2.1;
  return land(x,z);
}
function textureOf(image) {
  const tex=new T.Texture(image);tex.colorSpace=T.SRGBColorSpace;tex.magFilter=T.NearestFilter;
  tex.minFilter=T.NearestFilter;tex.generateMipmaps=false;tex.needsUpdate=true;return tex;
}
function contactMap() {
  const c=document.createElement('canvas');c.width=c.height=48;const g=c.getContext('2d');
  const grad=g.createRadialGradient(24,24,1,24,24,22);grad.addColorStop(0,'rgba(18,31,31,.8)');grad.addColorStop(.52,'rgba(20,34,33,.44)');grad.addColorStop(1,'rgba(23,33,32,0)');
  g.fillStyle=grad;g.fillRect(0,0,48,48);const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return tex;
}
const rows=['down','left','right','up'];
export function createPeople(scene,world,game,land) {
  const actors=[...game.npcs,game.player],body=new Map();
  const shadows=new T.InstancedMesh(new T.PlaneGeometry(24,13).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:contactMap(),transparent:true,depthWrite:false}),actors.length);
  const transform=new T.Object3D();shadows.renderOrder=1;shadows.frustumCulled=false;scene.add(shadows);
  for(const a of actors){
    const image=spriteImage('actor-'+a.kind),map=textureOf(image);
    map.repeat.set(1/6,1/4);
    const hero=a.kind==='hero',h=hero?44:42,w=h*(image.width/6)/(image.height/4);
    const mat=new T.MeshLambertMaterial({map,alphaTest:.40,side:T.DoubleSide,emissiveMap:map,emissive:0x50504b});
    const m=new T.Mesh(new T.PlaneGeometry(w,h).translate(0,h/2-1.2,0),mat);
    m.castShadow=true;m.receiveShadow=true;m.userData.id=a.id;m.userData.height=h;scene.add(m);body.set(a.id,m);
  }
  const stone=world.objects.find(o=>o.kind==='stele');
  const ring=new T.Mesh(new T.RingGeometry(4.8,5.4,36).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0xffe5a1,side:T.DoubleSide,transparent:true,opacity:.9,depthWrite:false}));
  scene.add(ring);
  const gid=new T.BufferGeometry(),count=72,positions=new Float32Array(count*3),colors=new Float32Array(count*3);
  for(let j=0;j<count;j++){const c=new T.Color(j%4===0?'#ffe8aa':'#8deacc');colors.set([c.r,c.g,c.b],j*3);}
  gid.setAttribute('position',new T.BufferAttribute(positions,3).setUsage(T.DynamicDrawUsage));
  gid.setAttribute('color',new T.BufferAttribute(colors,3));
  const particles=new T.Points(gid,new T.PointsMaterial({size:1.25,vertexColors:true,transparent:true,opacity:.94,depthWrite:false,blending:T.AdditiveBlending}));
  particles.frustumCulled=false;scene.add(particles);
  const aura=new T.PointLight(0xa8ffd5,0,82,1.35);scene.add(aura);
  const sRad=30,seal=new T.Mesh(new T.RingGeometry(sRad-.65,sRad,96).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0xb6e3b5,transparent:true,opacity:.75,depthWrite:false}));scene.add(seal);
  const target3=new T.Vector3(),names=new Map();
  function tag(a){
    if(names.has(a.id))return names.get(a.id);
    const el=document.createElement('span');el.className='npc-tag';document.getElementById('stage').append(el);names.set(a.id,el);return el;
  }
  return {body,stone,update(t,light,camera,view,quality) {
    const yaw=Math.atan2(camera.position.x-view.focus.x,camera.position.z-view.focus.z);
    for(let i=0;i<actors.length;i++){
      const a=actors[i],m=body.get(a.id),y=deckHeight(a.x,a.y,world,land),row=a.meditating?0:Math.max(0,rows.indexOf(a.dir)),phase=Math.floor(t*8.3)%4;
      const col=a.meditating?5:a.walking?1+phase:0;
      m.position.set(a.x,y+(a.walking?0:.22*Math.sin(t*2.15+i)),a.y);m.rotation.y=yaw;
      m.material.map.offset.set(col/6,(3-row)/4);
      m.material.emissive.setRGB(.11+light.night*.10,.12+light.night*.09,.14+light.night*.10);
      transform.position.set(a.x,y+.24,a.y);transform.updateMatrix();shadows.setMatrixAt(i,transform.matrix);
      if(a.kind!=='hero'){
        const el=tag(a),active=view.focused===a.id||game.nearby?.id===a.id,quest=game.nextObjectiveTarget===a.id;
        target3.set(a.x,y+45,a.y).project(camera);
        const visible=(active||quest)&&target3.z<1&&Math.abs(target3.x)<1&&Math.abs(target3.y)<.95&&!game.dialogue;
        el.hidden=!visible;
        if(visible){el.textContent=active?a.name:'◆';el.classList.toggle('named',active);
          el.style.left=((target3.x*.5+.5)*100)+'%';el.style.top=((.5-target3.y*.5)*100)+'%';}
      }
    }
    shadows.instanceMatrix.needsUpdate=true;
    const d=game.destination;ring.visible=Boolean(d);
    if(d){ring.position.set(d.x,deckHeight(d.x,d.y,world,land)+.45,d.y);ring.scale.setScalar(1+.13*Math.sin(t*5));}
    const p=game.player,on=p.meditating;particles.visible=seal.visible=on;aura.intensity=on?43+Math.sin(t*2)*6:0;
    if(on){
      const floor=deckHeight(p.x,p.y,world,land);aura.position.set(p.x,floor+12,p.y+2);seal.position.set(p.x,floor+.36,p.y);
      particles.position.set(p.x,floor+.45,p.y);seal.scale.setScalar(.77+.035*Math.sin(t*1.7));
      const n=quality==='low'?36:count;gid.setDrawRange(0,n);
      for(let j=0;j<n;j++){const f=(j/n+t*(.17+j%4*.025))%1,a=t*.8+j*2.399+f*2,r=4+21*(1-f);
        positions[j*3]=Math.cos(a)*r;positions[j*3+1]=3+f*29;positions[j*3+2]=Math.sin(a)*r*.89;}
      gid.attributes.position.needsUpdate=true;
    }
  }};
}

export function createSmallProps(scene,world,land){
  const kinds=['basket','handcart','dryingRack','skiff','reed','lotus','fence'];
  // One textured batch per family. Ground clutter keeps a stable world orientation.
  for(const k of kinds){
    const items=world.objects.filter(o=>o.kind===k);
    if(!items.length)continue;
    const image=spriteImage(k);
    const mat=new T.MeshLambertMaterial({map:textureOf(image),alphaTest:.45,side:T.DoubleSide});
    const form=new T.PlaneGeometry(1,1).translate(0,.5,0);
    const mesh=new T.InstancedMesh(form,mat,items.length);
    const obj=new T.Object3D();
    items.forEach((o,i)=>{const floating=k==='lotus'||k==='skiff';
      obj.position.set(o.x,floating?-3.4:land(o.x,o.y),o.y);
      obj.rotation.set(k==='lotus'?-1.18:0,k==='fence'?.08:-.09,0);obj.scale.set(o.w,o.h*(k==='skiff'?.7:1),1);
      obj.updateMatrix();mesh.setMatrixAt(i,obj.matrix);
    });
    mesh.castShadow=k!=='lotus';mesh.receiveShadow=true;scene.add(mesh);
  }
}
