import {icon,paintIcons} from './icons.js';
import {drawPortrait} from './sprites.js';
import {renderMap} from './renderer.js';
import {WORLD} from './world.js';

const $=id=>document.getElementById(id);
const panelIcons={人物:'person',功法:'book',行囊:'bag',地图:'map',设置:'adjust'};
const el=(tag,txt,css)=>{const n=document.createElement(tag);if(txt!==undefined)n.textContent=txt;if(css)n.className=css;return n;};
const times=['卯时','辰时','巳时','午时','未时','申时','酉时','戌时','亥时','子时','丑时','寅时'];
export class Journal {
  constructor(game,sound,settings) {
    this.game=game;this.sound=sound;this.settings=settings;this.panel=null;this.last={};
    paintIcons();
    document.querySelectorAll('[data-panel]').forEach(b=>b.onclick=()=>this.open(b.dataset.panel,b));
    $('close').onclick=()=>this.close();
    $('overlay').onclick=e=>{if(e.target===$('overlay'))this.close();};
    $('next').onclick=()=>{game.nextDialogue();this.syncDialogue();};
    $('leave').onclick=()=>{game.closeDialogue();this.syncDialogue();};
    $('action').onclick=()=>{game.interact();this.syncDialogue();};
    $('sound').onclick=async()=>{await sound.toggle();this.audioIcon();};
    $('overlay').addEventListener('keydown',e=>{
      if(e.key!=='Tab')return;
      const all=[...$('overlay').querySelectorAll('button:not(:disabled)')],i=all.indexOf(document.activeElement);
      if(e.shiftKey&&i===0){all[all.length-1].focus();e.preventDefault();}
      if(!e.shiftKey&&i===all.length-1){all[0].focus();e.preventDefault();}
    });
  }
  audioIcon() {
    const on=this.sound.enabled,b=$('sound');b.innerHTML=icon(on?'sound':'mute');b.firstChild.style.width='19px';b.firstChild.style.height='19px';
    b.setAttribute('aria-label',on?'关闭环境声':'开启环境声');b.setAttribute('aria-pressed',String(on));b.title=b.getAttribute('aria-label');
  }
  text(id,val){if(this.last[id]!==val){$(id).textContent=val;this.last[id]=val;}}
  sync(phase,rain) {
    const g=this.game,prog=g.progress,q=Math.floor(prog.qi),night=phase>.58&&phase<.93;
    if(this.last.rank===0&&prog.rank===1){$('breakthrough').hidden=false;setTimeout(()=>{$('breakthrough').hidden=true;},4400);}
    this.last.rank=prog.rank;
    this.text('realm',prog.realm);this.text('qi','修为 '+q+' / '+prog.maxQi);$('qi-bar').style.width=(q/prog.maxQi*100)+'%';
    this.text('objective',g.objective);this.text('clock',times[Math.floor(phase*12)%12]);this.text('weather',rain?'细雨':'晴');
    if(this.last.night!==night){document.querySelector('.clock i').innerHTML=icon(night?'moon':'sun');this.last.night=night;}
    this.text('toast',g.dialogue||this.panel?'':g.notice);
    const h=g.dialogue||this.panel?'':g.hint;
    $('action').hidden=!h;
    if(h&&this.last.h!==h){$('action').replaceChildren(el('kbd','E'),document.createTextNode(h));this.last.h=h;}
    this.syncDialogue();
  }
  syncDialogue() {
    const d=this.game.dialogue,key=d?d.id+'/'+d.index+'/'+d.text:'';
    if(key===this.last.dialogue)return;
    this.last.dialogue=key;$('conversation').hidden=!d;
    if(!d)return;
    this.text('speaker',d.name);this.text('role',d.role);this.text('line',d.text);
    this.text('next',d.index+1===d.count?'收卷　◆':'续读　'+(d.index+1)+' / '+d.count+'　›');
    const c=$('dialog-portrait'),g=c.getContext('2d');g.clearRect(0,0,c.width,c.height);
    c.parentElement.hidden=!d.portrait&&!d.portraitUrl;
    if(d.portraitUrl){const img=new Image();img.onload=()=>{if(this.game.dialogue?.id===d.id)g.drawImage(img,0,0,80,80);};img.src=d.portraitUrl;}
    else if(d.portrait)drawPortrait(g,d.portrait,c.width);
    if(d.index===0)$('next').focus({preventScroll:true});
  }
  close(){
    if(!this.panel)return;
    this.panel=null;$('overlay').hidden=true;
    (this.returnTo||$('world')).focus({preventScroll:true});
  }
  open(name,opener) {
    if(this.game.dialogue)return;
    this.returnTo=opener||$('world');this.panel=name;
    const s=$('sheet'),p=this.game.progress;
    s.replaceChildren();
    const heading=el('div',undefined,'folio-head'),mark=el('i');mark.innerHTML=icon(panelIcons[name]);
    const title=el('h2',name==='设置'?'操作与设置':name);title.id='panel-title';heading.append(mark,title);s.append(heading,el('hr',undefined,'folio-rule'));
    const para=(str,cl)=>s.append(el('p',str,cl));
    const choice=(text,fn,cl='')=>{const b=el('button',text,'choice '+cl);b.onclick=fn;s.append(b);return b;};
    if(name==='人物'){
      const grid=el('div',undefined,'detail-grid'),c=el('canvas');c.width=80;c.height=80;drawPortrait(c.getContext('2d'),'hero',80);
      const lines=el('div');lines.append(el('p','青衫游人 · '+p.realm),el('p','修为 '+Math.floor(p.qi)+' / '+p.maxQi,'subtle'));grid.append(c,lines);s.append(grid);
      s.append(el('h3','溪桥行记'));
      if(p.records.length){const list=el('ul');for(const v of p.records)list.append(el('li',v));s.append(list);}
      else para('新到村口，册中还空着。先和守桥老人说说话。');
    }
    if(name==='功法'){
      s.append(el('h3',p.method));para('坐听流水，吐尽胸中浊气，再纳山间清息。');
      para('在溪东听泉台盘坐，每息可得 4 点修为。修为满 100，即入炼气一层。分次修习亦可。','subtle');
      choice('前往听泉台',()=>{this.close();this.game.interact('platform');});
    }
    if(name==='行囊'){
      if(!p.items.length){para('布囊里还有余地。茶肆的主人正招呼过路人。');}
      else {const list=el('ul');for(const item of p.items){const li=el('li');li.append(el('strong',item.name+'　× '+item.amount),el('small',item.description));list.append(li);}s.append(list);}
    }
    if(name==='地图'){
      const map=el('canvas',undefined,'map-page');map.width=480;map.height=260;map.setAttribute('aria-label','溪桥村地形，朱点为当前位置');s.append(map);renderMap(map,this.game);
      s.append(el('p','朱点为当前位置。选一处落脚，沿石径前往。','subtle'));
      const list=el('div',undefined,'map-list');
      for(const mark of WORLD.landmarks){const b=el('button',mark.name);b.dataset.waypoint=mark.id;
        b.onclick=()=>{this.close();if(mark.id==='bridge')this.game.goTo(mark.x,mark.y);else this.game.interact(mark.id);};list.append(b);}
      s.append(list);
    }
    if(name==='设置'){
      para('方向键或 WASD 行走，E 键交谈、读碑或吐纳。点击地面可寻路。触屏可轻点目的地，也可按住后拖动行走。');
      para('Esc 合卷。人物、行囊与修为会自动保存在这个浏览器。','subtle');
      s.append(el('h3','画质'));
      for(const [value,label] of [['auto','自动'],['high','细致'],['low','省电']]){const b=choice(label,()=>{this.settings.mode=value;this.open('设置',this.returnTo);},this.settings.mode===value?'':'secondary');b.setAttribute('aria-pressed',String(this.settings.mode===value));}
    }
    $('overlay').hidden=false;$('close').focus({preventScroll:true});
  }
}
