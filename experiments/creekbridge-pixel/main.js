import {Game} from './game.js';
import {loadArt} from './sprites.js';
import {VillageView} from './renderer.js';
import {Journal} from './ui.js';
import {StreamSound} from './audio.js';

const canvas=document.getElementById('world'),loading=document.getElementById('loading');
const settings={mode:'auto'};
const directions={KeyW:[0,-1],ArrowUp:[0,-1],KeyS:[0,1],ArrowDown:[0,1],KeyA:[-1,0],ArrowLeft:[-1,0],KeyD:[1,0],ArrowRight:[1,0]};
async function start(){
  await loadArt();
  const game=new Game(),view=new VillageView(canvas,game),sound=new StreamSound(),ui=new Journal(game,sound,settings);
  await view.ready;
  const held=new Set(),stick=document.getElementById('stick');
  let pointer=null,axis={x:0,y:0};
  function release(){pointer=null;axis={x:0,y:0};stick.style.display='none';}
  const motion=()=>!ui.panel&&!game.dialogue;
  window.addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey)return;
    if(e.code==='Escape'){
      if(ui.panel)ui.close();else if(game.dialogue)game.closeDialogue();else if(game.player.meditating)game.stopMeditation();
      ui.syncDialogue();return;
    }
    if(ui.panel)return;
    if(directions[e.code]){e.preventDefault();if(motion())held.add(e.code);return;}
    if(['KeyE','Space','Enter'].includes(e.code)){
      if(e.target instanceof HTMLButtonElement && e.code!=='KeyE')return;
      e.preventDefault();if(!e.repeat){game.interact();ui.syncDialogue();}
    }
  });
  window.addEventListener('keyup',e=>held.delete(e.code));
  window.addEventListener('blur',()=>{held.clear();release();game.moveInput(0,0);game.save();});
  canvas.addEventListener('pointerdown',e=>{
    if(!motion()||pointer||e.button!==0)return;e.preventDefault();canvas.focus({preventScroll:true});
    pointer={id:e.pointerId,x:e.clientX,y:e.clientY,touch:e.pointerType!=='mouse',drag:false};
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove',e=>{
    const pt=view.point(e);
    if(e.pointerType==='mouse'){view.focused=view.hit(pt);canvas.style.cursor=view.focused?'pointer':'crosshair';}
    if(!pointer||e.pointerId!==pointer.id||!pointer.touch)return;
    const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y,l=Math.hypot(dx,dy);
    if(l<9&&!pointer.drag)return;
    pointer.drag=true;const b=canvas.getBoundingClientRect();
    stick.style.display='flex';stick.style.left=(pointer.x-b.left-40)+'px';stick.style.top=(pointer.y-b.top-40)+'px';
    const k=Math.max(25,l);axis={x:dx/k,y:dy/k};stick.firstElementChild.style.transform='translate('+axis.x*22+'px,'+axis.y*22+'px)';
  });
  canvas.addEventListener('pointerleave',()=>view.focused=null);
  canvas.addEventListener('pointerup',e=>{
    if(!pointer||pointer.id!==e.pointerId)return;
    if(!pointer.drag&&motion()){const p=view.point(e),id=view.hit(p);if(id)game.interact(id);else game.goTo(p.x,p.y);}
    release();
  });
  canvas.addEventListener('pointercancel',release);
  canvas.addEventListener('lostpointercapture',release);
  window.addEventListener('resize',()=>view.resize());
  let last=0,elapsed=0,uiAt=-1,request=0,inexpensive=false,slowTime=0,renderAt=0;
  const cycle=240;
  function tick(now){
    if(document.hidden)return;
    const actual=last?Math.max(0,(now-last)/1000):0,dt=Math.min(.08,actual);last=now;
    if(actual>.035&&actual<.2)slowTime+=dt;else slowTime=Math.max(0,slowTime-dt*.25);
    if(slowTime>2)inexpensive=true;
    const quality=settings.mode==='auto'?(inexpensive?'low':'high'):settings.mode;
    if(motion()){
      let dx=axis.x,dy=axis.y;for(const k of held){dx+=directions[k][0];dy+=directions[k][1];}
      game.moveInput(dx,dy);
    }else{held.clear();game.moveInput(0,0);}
    if(!ui.panel)game.update(dt);
    elapsed+=dt;view.track(dt);
    const phase=(.10+elapsed/cycle)%1;
    const rain=elapsed%167>122&&elapsed%167<146;
    const interval=1000/(quality==='low'?30:60);
    if(now+.3>=renderAt){
      view.render(elapsed,phase,rain?'rain':'clear',quality);
      renderAt=renderAt&&now-renderAt<interval?renderAt+interval:now+interval;
    }
    if(elapsed-uiAt>.10){ui.sync(phase,rain);uiAt=elapsed;}
    sound.update(dt,elapsed,game.player.x,phase>.57&&phase<.94);
    request=requestAnimationFrame(tick);
  }
  document.addEventListener('visibilitychange',()=>{
    cancelAnimationFrame(request);last=0;held.clear();release();game.moveInput(0,0);game.save();
    sound.visibility(!document.hidden);if(!document.hidden)request=requestAnimationFrame(tick);
  });
  window.addEventListener('pagehide',()=>game.save());
  ui.sync(.1,false);view.render(0,.1,'clear','high');loading.hidden=true;
  request=requestAnimationFrame(tick);
}
start().catch(error=>{console.error(error);loading.querySelector('span').textContent='村卷未能展开。请用 README 中的本地 HTTP 启动方式重试。';});
