import * as T from './vendor/three.module.js';
import {WORLD} from './world.js';
import {VillageView as PaperView} from './flat-renderer.js';
import {createTerrain,landHeight} from './hd-ground.js';
import {createArchitecture} from './hd-architecture.js';
import {createVista} from './hd-vista.js';
import {createGrove} from './hd-grove.js';
import {createPeople,createSmallProps,deckHeight} from './hd-actors.js';
import {sunlight,createIllumination,createAtmosphere,createLens} from './hd-optics.js';
export {renderMap} from './flat-renderer.js';

const clamp=T.MathUtils.clamp;
export class VillageView {
  constructor(canvas,game){
    let gpu;
    try{gpu=new T.WebGLRenderer({canvas,alpha:false,antialias:false,powerPreference:'high-performance'});}
    catch(error){
      canvas.dataset.renderer='canvas2d';const fallback=new PaperView(canvas,game);
      game.announce('此设备使用二维兼容画面。',6);return fallback;
    }
    this.gpu=gpu;this.canvas=canvas;this.game=game;canvas.dataset.renderer='webgl';
    gpu.outputColorSpace=T.SRGBColorSpace;gpu.shadowMap.enabled=true;gpu.shadowMap.type=T.PCFSoftShadowMap;gpu.shadowMap.autoUpdate=false;
    this.scene=new T.Scene();this.scene.background=new T.Color('#a4c6c3');
    this.camera=new T.PerspectiveCamera(47,1,2,5200);this.focus=new T.Vector3(game.player.x,0,game.player.y);
    this.raycaster=new T.Raycaster();this.ndc=new T.Vector2();this.focused=null;this.shadowAt=-10;
    this.vista=createVista(this.scene);
    this.terrain=createTerrain(this.scene,WORLD,gpu);
    this.arch=createArchitecture(this.scene,WORLD);
    this.grove=createGrove(this.scene,WORLD,landHeight);
    createSmallProps(this.scene,WORLD,landHeight);
    this.people=createPeople(this.scene,WORLD,game,landHeight);
    this.lighting=createIllumination(this.scene,this.arch.lamps);
    this.effects=createAtmosphere(this.scene);this.lens=gpu.capabilities.isWebGL2?createLens(gpu):null;
    this.lastQuality='high';this.ready=Promise.all([this.terrain.ready,this.vista.ready]);
    this.resize();
  }
  resize(){
    const b=this.canvas.getBoundingClientRect();if(!b.width||!b.height)return;
    const aspect=b.width/b.height;
    this.camera.aspect=aspect;this.camera.fov=aspect<.8?54:46;
    this.camera.updateProjectionMatrix();
    const cap=this.lastQuality==='low'?730:1440;
    const ratio=Math.min(1,cap/Math.max(b.width,b.height));
    this.gpu.setSize(Math.round(b.width*ratio),Math.round(b.height*ratio),false);
    if(this.lens)this.lens.resize(this.canvas.width,this.canvas.height);
    this.track(1,true);
  }
  track(dt,snap=false){
    const p=this.game.player,aspect=this.camera.aspect;
    const k=snap?1:1-Math.exp(-dt*4.8);
    this.focus.x+=(p.x-this.focus.x)*k;this.focus.z+=(p.y-this.focus.z)*k;
    const f=this.focus,portrait=aspect<.8;
    const distance=portrait?350:346;
    const eyeHeight=portrait?145:144;
    this.camera.position.set(f.x-46,eyeHeight+landHeight(f.x,f.z),f.z+distance);
    this.camera.lookAt(f.x+(portrait?6:25),eyeHeight-distance*.276,f.z-14);
    this.camera.updateMatrixWorld(true);
  }
  point(e){
    const b=this.canvas.getBoundingClientRect();
    this.ndc.set((e.clientX-b.left)*2/b.width-1,1-(e.clientY-b.top)*2/b.height);
    this.raycaster.setFromCamera(this.ndc,this.camera);
    const ray=this.raycaster.ray;
    if(ray.direction.y>-.02)return {x:NaN,y:NaN};
    const inv=-1/ray.direction.y;
    let t=ray.origin.y*inv,p=new T.Vector3(),id=null;
    for(let i=0;i<4;i++){ray.at(t,p);t=(ray.origin.y-deckHeight(p.x,p.z,WORLD,landHeight))*inv;}
    ray.at(t,p);
    const nearest=this.raycaster.intersectObjects([...this.people.body.values()].filter(m=>m.userData.id!=='hero'),false)[0];
    if(nearest&&nearest.distance<t+4)id=nearest.object.userData.id;
    const projected=new T.Vector3();
    for(const [kind,x,y,z,w,h] of [['stele',525,17,362,16,29],['platform',827,2,320,66,17]]){
      projected.set(x,y,z).project(this.camera);
      const dx=(projected.x-this.ndc.x)*b.width*.5,dy=(projected.y-this.ndc.y)*b.height*.5;
      const distance=this.camera.position.distanceTo(new T.Vector3(x,y,z));
      const scale=b.height/(2*Math.tan(this.camera.fov*Math.PI/360)*distance);
      if(!id&&Math.abs(dx)<w*.5*scale&&Math.abs(dy)<h*.5*scale)id=kind;
    }
    return {x:p.x,y:p.z,id};
  }
  hit(point){return point.id||null;}
  render(t,phase,weather,quality){
    if(quality!==this.lastQuality){this.lastQuality=quality;this.resize();}
    const light=sunlight(phase),camera=this.camera;
    this.lighting.update(light,t,this.focus);this.arch.update(light,t);this.vista.update(light,t,camera);
    this.grove.update(t,this.game.player);this.people.update(t,light,camera,this,quality);
    this.terrain.update(light,t,camera,quality);this.effects.update(t,light,weather,this.focus,quality);
    if(t-this.shadowAt>(quality==='low'?.60:.105)||t<this.shadowAt){this.gpu.shadowMap.needsUpdate=true;this.shadowAt=t;}
    if(this.lens && quality!=='low')this.lens.draw(this.scene,camera,camera.position.distanceTo(this.focus));
    else this.gpu.render(this.scene,camera);
  }
}
