import {GROWTH, ITEMS, PEOPLE} from './game-data.js';

export const SAVE_KEY = 'zhishangxiantu.pixel.xiqiao.v1';

export function freshProgress() {
  return {qi: 0, maxQi: GROWTH.maxQi, realm: GROWTH.realms[0], rank: 0,
    visits: [], items: [], records: [], method: GROWTH.method};
}

function restoreProgress(input) {
  const progress = freshProgress();
  progress.qi = Number.isFinite(input.qi) ? Math.min(progress.maxQi, Math.max(0, input.qi)) : 0;
  progress.rank = Number(progress.qi >= progress.maxQi);
  progress.realm = GROWTH.realms[progress.rank];
  const visits = Array.isArray(input.visits) ? input.visits : [];
  const knownPeople = Object.keys(PEOPLE);
  progress.visits = [...new Set(visits.filter(id => knownPeople.includes(id)))];
  for (const id of progress.visits) {
    const person = PEOPLE[id];
    progress.records.push(person.record);
    if (person.gift) progress.items.push({...ITEMS[person.gift]});
  }
  if (progress.rank) progress.records.push('在石台初次引气入体，步入炼气一层。');
  if (input.seal && progress.rank && progress.visits.length === Object.keys(PEOPLE).length) {
    progress.items.push({...ITEMS.seal});
    progress.records.push('闻岫赠我听溪小印。溪桥这一页，可以合上了。');
  }
  if (Array.isArray(input.journal)) {
    const known = new Set(progress.records);
    progress.records = [...new Set([...input.journal.filter(line => known.has(line)), ...progress.records])];
  }
  return progress;
}

export function readSave(spawn, canWalk) {
  const fresh = {progress: freshProgress(), x: spawn.x, y: spawn.y, dir: 'down'};
  try {
    const raw = globalThis.localStorage.getItem(SAVE_KEY);
    const data = raw && JSON.parse(raw);
    if (!data || data.version !== 1) return fresh;
    fresh.progress = restoreProgress(data);
    if (Number.isFinite(data.x) && Number.isFinite(data.y) && canWalk(data.x, data.y)) {
      fresh.x = data.x;
      fresh.y = data.y;
    }
    if (['up','down','left','right'].includes(data.dir)) fresh.dir = data.dir;
  } catch {
    // An unavailable storage backend or a damaged experimental save starts a fresh session.
  }
  return fresh;
}

export function writeSave(player, progress) {
  try {
    let previous = null;
    try { previous = JSON.parse(globalThis.localStorage.getItem(SAVE_KEY)); }
    catch { /* Replace a damaged experimental save on the first successful write. */ }
    const prior = previous && previous.version === 1 ? restoreProgress(previous) : freshProgress();
    const visits = [...new Set([...prior.visits, ...progress.visits])];
    const journal = [...new Set([...prior.records, ...progress.records])];
    globalThis.localStorage.setItem(SAVE_KEY, JSON.stringify({
      version: 1, x: player.x, y: player.y, dir: player.dir, qi: Math.max(progress.qi, prior.qi),
      visits, journal, seal: [...prior.items, ...progress.items].some(item => item.id === 'seal')
    }));
    return true;
  } catch {
    return false;
  }
}
