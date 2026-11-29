import {WORLD, canWalk} from './world.js';
import {PEOPLE, ITEMS, GROWTH, ENDING} from './game-data.js';
import {readSave, writeSave} from './save.js';
import {Navigator} from './navigation.js';

const SPEED = 77;
const TALK_RANGE = 29;
const OBJECTIVES = {
  elder:'去桥头，问问守桥老人', platform:'过石桥，到溪东石台吐纳',
  merchant:'寻茶商陶阿棠，讨一碗山茶', stele:'抄下村口旧碑的刻字',
  sage:'去桥东，找闻岫谈谈这趟村游'
};
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

function face(actor, dx, dy) {
  if (Math.abs(dx) + Math.abs(dy) < .01) return;
  actor.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
}

function move(actor, dx, dy) {
  const start = {x:actor.x, y:actor.y};
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 1.75));
  const sx = dx / steps, sy = dy / steps;
  for (let i = 0; i < steps; i++) {
    if (canWalk(actor.x + sx, actor.y + sy)) {
      actor.x += sx;
      actor.y += sy;
    } else {
      if (canWalk(actor.x + sx, actor.y)) actor.x += sx;
      if (canWalk(actor.x, actor.y + sy)) actor.y += sy;
    }
  }
  face(actor, dx, dy);
  actor.walking = dist(start, actor) > .005;
  return actor.walking;
}

export class Game {
  constructor() {
    const saved = readSave(WORLD.spawn, canWalk);
    this.player = {kind:'hero', id:'hero', name:'游人', x:saved.x, y:saved.y,
      dir:saved.dir, walking:false, meditating:false};
    this.progress = saved.progress;
    this.npcs = WORLD.npcs.map((entry, i) => {
      const info = PEOPLE[entry.id];
      return {...entry, kind:entry.id, name:info.name, role:info.role, dir:'down',
        walking:false, meditating:false, waypoint:0, wait:2.5 + i * 2, pace:9 + i};
    });
    this.targets = new Map(this.npcs.map(npc => [npc.id, npc]));
    this.targets.set('platform', {id:'platform', name:'修炼石台', ...WORLD.platform});
    const stele = WORLD.landmarks.find(mark => mark.id === 'stele');
    if (stele) this.targets.set('stele', {...stele, name:PEOPLE.stele.name});
    this.nav = new Navigator(WORLD.width, WORLD.height, canWalk);
    this.keys = {x:0, y:0};
    this.path = [];
    this.destination = null;
    this.pendingId = null;
    this.dialogue = null;
    this.nearby = null;
    this.hint = '';
    this.notice = '';
    this.noticeTime = 0;
    this.dirty = false;
    this.saveTime = 0;
    this.refreshNearby();
  }

  get nextObjectiveTarget() {
    if (!this.progress.visits.includes('elder')) return 'elder';
    if (!this.progress.rank) return 'platform';
    if (!this.progress.visits.includes('merchant')) return 'merchant';
    if (this.targets.has('stele') && !this.progress.visits.includes('stele')) return 'stele';
    if (!this.progress.items.some(item => item.id === 'seal')) return 'sage';
    return null;
  }

  get objective() {
    return OBJECTIVES[this.nextObjectiveTarget] || '溪桥行记已成 · 自在游历';
  }

  announce(text, duration = 3.6) {
    this.notice = text;
    this.noticeTime = duration;
  }

  moveInput(dx, dy) {
    this.keys.x = Number.isFinite(dx) ? dx : 0;
    this.keys.y = Number.isFinite(dy) ? dy : 0;
  }

  clearPath() {
    this.path = [];
    this.destination = null;
    this.pendingId = null;
  }

  follow(path, pendingId = null) {
    if (!path || !path.length) {
      this.announce('此处难行，沿石径另寻落脚处。');
      return false;
    }
    this.path = path;
    this.destination = {...path[path.length - 1]};
    this.pendingId = pendingId;
    return true;
  }

  goTo(x, y) {
    if (this.dialogue || !Number.isFinite(x) || !Number.isFinite(y)) return false;
    this.clearPath();
    if (this.player.meditating) this.stopMeditation();
    return this.follow(this.nav.path(this.player, {x,y}));
  }

  inRange(target) {
    const range = target.id === 'platform' ? WORLD.platform.r : TALK_RANGE;
    return dist(this.player, target) <= range;
  }

  refreshNearby() {
    let best = null;
    for (const target of this.targets.values()) {
      if (this.inRange(target) && (!best || dist(this.player,target) < dist(this.player,best))) best = target;
    }
    this.nearby = best;
    this.hint = this.player.meditating ? '结束吐纳' : !best ? '' :
      best.id === 'platform' ? '盘坐吐纳' : best.id === 'stele' ? '读碑' : '与' + best.name + '交谈';
  }

  interact(id) {
    if (this.dialogue) return this.nextDialogue();
    if (this.player.meditating) {
      this.stopMeditation();
      return true;
    }
    const target = id ? this.targets.get(id) : this.nearby;
    if (!target) return false;
    this.clearPath();
    if(target.id==='platform' && dist(this.player,target)>2)
      return this.follow(this.nav.path(this.player,target),target.id);
    if (this.inRange(target)) return this.beginInteraction(target);
    const angle = Math.atan2(this.player.y - target.y, this.player.x - target.x);
    const radius = 17;
    for (const offset of [0, .8, -.8, 1.6, -1.6, 2.4, -2.4, Math.PI]) {
      const point = {x:target.x + radius * Math.cos(angle + offset), y:target.y + radius * Math.sin(angle + offset)};
      if (!canWalk(point.x, point.y)) continue;
      const path = this.nav.path(this.player, point);
      if (path) return this.follow(path, target.id);
    }
    return this.follow(null);
  }

  beginInteraction(target) {
    this.player.walking = false;
    if (target.id === 'platform') {
      this.player.meditating = true;
      this.player.dir = 'down';
      this.announce(this.progress.rank ? '松风入座，静听溪声。' : '合目听溪，灵气渐次入体。');
      this.refreshNearby();
      return true;
    }
    const info = PEOPLE[target.id];
    const visited = this.progress.visits.includes(target.id);
    const eligible = target.id === 'sage' && this.progress.rank &&
      ['elder','merchant','stele'].every(id => this.progress.visits.includes(id)) &&
      !this.progress.items.some(item => item.id === 'seal');
    const lines = eligible ? (visited ? ENDING : [...info.first, ...ENDING]) : (visited ? info.again : info.first);
    face(this.player, target.x - this.player.x, target.y - this.player.y);
    if (target.kind) {
      target.walking = false;
      face(target, this.player.x - target.x, this.player.y - target.y);
    }
    this.lines = lines;
    this.ending = eligible;
    this.dialogue = {id:target.id, name:info.name, role:info.role, portrait:info.portrait,
      portraitUrl:info.portraitUrl || null, index:0, count:lines.length, text:lines[0]};
    return true;
  }

  nextDialogue() {
    if (!this.dialogue) return false;
    const d = this.dialogue;
    if (d.index + 1 < d.count) {
      d.index++;
      d.text = this.lines[d.index];
      return true;
    }
    const info = PEOPLE[d.id];
    if (!this.progress.visits.includes(d.id)) {
      this.progress.visits.push(d.id);
      this.progress.records.push(info.record);
      if (info.gift) this.progress.items.push({...ITEMS[info.gift]});
      this.announce(info.gift ? '收入行囊 · ' + ITEMS[info.gift].name : '已记入溪桥行记');
    }
    if (this.ending) {
      this.progress.items.push({...ITEMS.seal});
      this.progress.records.push('闻岫赠我听溪小印。溪桥这一页，可以合上了。');
      this.announce('行记已成 · 获得听溪小印', 5);
    }
    this.closeDialogue();
    this.save();
    return true;
  }

  closeDialogue() {
    this.dialogue = null;
    this.lines = null;
    this.ending = false;
  }

  stopMeditation() {
    if (!this.player.meditating) return;
    this.player.meditating = false;
    this.announce('起身收功，溪声如故。');
    this.refreshNearby();
    this.save();
  }

  cultivate(dt) {
    const progress = this.progress;
    if (progress.rank) return;
    progress.qi = Math.min(progress.maxQi, progress.qi + GROWTH.qiPerSecond * dt);
    this.dirty = true;
    if (progress.qi < progress.maxQi) return;
    progress.rank = 1;
    progress.realm = GROWTH.realms[1];
    progress.records.push('在石台初次引气入体，步入炼气一层。');
    this.player.meditating = false;
    this.announce('初入仙途 · 炼气一层', 6);
    this.save();
  }

  walkPath(dt) {
    const goal = this.path[0];
    const distance = dist(this.player, goal);
    if (distance > .02) {
      const factor = Math.min(1, SPEED * dt / distance);
      if (!move(this.player, (goal.x - this.player.x) * factor, (goal.y - this.player.y) * factor)) {
        this.clearPath();
        return;
      }
      this.dirty = true;
    }
    if (dist(this.player, goal) > .16) return;
    this.path.shift();
    if (this.path.length) return;
    const pending = this.targets.get(this.pendingId);
    this.clearPath();
    this.player.walking = false;
    if (pending && this.inRange(pending)) this.beginInteraction(pending);
  }

  patrol(npc, dt) {
    npc.walking = false;
    if (!npc.route || !npc.route.length || this.pendingId === npc.id ||
      (this.dialogue && this.dialogue.id === npc.id) || dist(npc, this.player) < 25) return;
    if (npc.wait > 0) {
      npc.wait -= dt;
      return;
    }
    const point = npc.route[npc.waypoint];
    const d = dist(npc, point);
    if (d > 1) {
      const fraction = Math.min(1, dt * npc.pace / d);
      if (move(npc, (point.x - npc.x) * fraction, (point.y - npc.y) * fraction)) return;
    }
    npc.wait = 2.4 + npc.waypoint * .85;
    npc.waypoint = (npc.waypoint + 1) % npc.route.length;
    npc.dir = 'down';
  }

  update(elapsed) {
    const dt = Math.min(.12, Math.max(0, elapsed));
    if (!Number.isFinite(dt) || dt === 0) return;
    this.noticeTime = Math.max(0, this.noticeTime - dt);
    if (!this.noticeTime) this.notice = '';
    this.player.walking = false;
    const magnitude = Math.hypot(this.keys.x, this.keys.y);
    if (!this.dialogue) {
      if (magnitude > .01) {
        this.clearPath();
        if (this.player.meditating) this.stopMeditation();
        const scale = SPEED * dt / Math.max(1, magnitude);
        if (move(this.player, this.keys.x * scale, this.keys.y * scale)) this.dirty = true;
      } else if (this.path.length) this.walkPath(dt);
      else if (this.player.meditating) this.cultivate(dt);
    }
    for (const npc of this.npcs) this.patrol(npc, dt);
    this.refreshNearby();
    this.saveTime += dt;
    if (this.saveTime >= 8 && this.dirty) this.save();
  }

  save() {
    const success = writeSave(this.player, this.progress);
    this.saveTime = 0;
    this.dirty = false;
    return success;
  }
}
