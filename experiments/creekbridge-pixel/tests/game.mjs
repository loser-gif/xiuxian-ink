import assert from 'node:assert/strict';
import {performance} from 'node:perf_hooks';
import {Game} from '../game.js';
import {WORLD, canWalk, riverBanks} from '../world.js';
import {SAVE_KEY} from '../save.js';

const store = new Map([['moxian.v1', 'leave this game untouched'], ['moxian.slots','keep all three']]);
globalThis.localStorage = {
  getItem: key => store.get(key) || null,
  setItem: (key, value) => store.set(key,value)
};
const g = new Game();
const oldTab = new Game();
assert.equal(g.progress.realm,'凡躯');
let frames = 0, crossings = 0;
function tick(count = 1) {
  for(let i=0;i<count;i++) {
    const p = g.player;
    const x0 = p.x;
    g.update(1/60);
    assert(canWalk(p.x,p.y), 'player entered a blocked footprint');
    if ((x0 < 619) !== (p.x < 619)) {
      const banks = riverBanks(p.y);
      if (p.x > banks.left && p.x < banks.right) {
        assert(p.y>=353 && p.y<=376,'river crossing outside bridge deck');
        crossings++;
      }
    }
    frames++;
  }
}
function visit(id) {
  assert(g.interact(id),'unreachable ' + id);
  for(let i=0;i<1800 && g.destination;i++) tick();
  assert.equal(g.destination,null,'arrival '+id);
  if(id !== 'platform') assert.equal(g.dialogue.id,id,'dialogue '+id);
}
function finish() { while(g.dialogue) assert(g.nextDialogue()); }

const x = g.player.x;
g.moveInput(-1,0); tick(14); g.moveInput(0,0);
assert(g.player.x<x && g.player.dir==='left');
visit('elder'); g.closeDialogue();
assert(!g.progress.visits.includes('elder'),'cancelled convo grants knowledge');
visit('elder'); finish();
visit('merchant'); finish(); visit('merchant'); finish();
assert.equal(g.progress.items.filter(x=>x.id==='tea').length,1);
visit('stele'); finish();
visit('sage'); finish();
assert(crossings>=1);
visit('platform'); assert(g.player.meditating);
assert(Math.hypot(g.player.x-WORLD.platform.x,g.player.y-WORLD.platform.y)<2);
tick(150); assert(g.progress.qi>9 && g.progress.qi<11);
g.stopMeditation(); const partial=g.progress.qi; tick(60); assert.equal(g.progress.qi,partial);
visit('platform'); tick(1420); assert.equal(g.progress.realm,'炼气一层'); assert(!g.player.meditating);
visit('sage'); finish();
assert.equal(g.progress.items.filter(item=>item.id==='seal').length,1);
visit('sage'); finish(); assert.equal(g.progress.items.length,3);
const restored = new Game();
assert.equal(restored.progress.qi,100);
assert.deepEqual(restored.progress.items.map(item=>item.id).sort(), ['rubbing','seal','tea']);
assert.deepEqual(restored.progress.records,g.progress.records);
oldTab.save(); assert.equal(new Game().progress.qi,100);
assert.deepEqual(new Game().progress.records,g.progress.records);
assert.equal(store.get('moxian.v1'),'leave this game untouched'); assert.equal(store.get('moxian.slots'),'keep all three');
assert.equal(store.size,3);
store.set(SAVE_KEY, '{truncated');
const fresh = new Game(); assert.equal(fresh.player.x,WORLD.spawn.x); assert.equal(fresh.progress.qi,0);
assert.equal(canWalk(625,420),false); assert.equal(canWalk(619,365),true);

const marks = [WORLD.spawn,...WORLD.landmarks];
const ms = [];
for(const from of marks) for(const to of marks) {
  const t = performance.now();
  const route = g.nav.path(from,to);
  ms.push(performance.now()-t);
  assert(route,'no path '+from.id+' to '+to.id);
  let start = from;
  for(const point of route) { assert(g.nav.clear(start,point)); start = point; }
}
ms.sort((a,b)=>a-b);
console.log(JSON.stringify({frames,crossings,routes:ms.length,navigationMedianMs:+ms[Math.floor(ms.length*.5)].toFixed(2),
  navigationP95Ms:+ms[Math.floor(ms.length*.95)].toFixed(2),realm:restored.progress.realm,bag:restored.progress.items.map(x=>x.name),
  checks:'movement, swept collision, bridge crossing, approach NPC, page/cancel/repeat, 4 records, 3 gifts, stop/restart meditation, growth, save round trip/corruption and key isolation'},null,2));
