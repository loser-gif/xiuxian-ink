const scenery = ['house', 'cottage', 'shop', 'pine', 'bamboo', 'blossom', 'bridge', 'bridgeFront',
  'stele', 'platform', 'lantern', 'rock', 'basket', 'fence', 'willow', 'skiff',
  'handcart', 'dryingRack', 'reed', 'lotus'];
const people = ['hero', 'elder', 'merchant', 'sage'];
const directions = ['down', 'left', 'right', 'up'];
const aliases = { houseA: 'house', houseB: 'cottage', stall: 'shop', flowerTree: 'blossom' };
const cache = new Map();
let loading;
export const spriteImage = key => cache.get(key);

export function loadArt() {
  if (loading) return loading;
  const keys = scenery.concat(people.map(name => 'actor-' + name), people.map(name => 'face-' + name));
  loading = Promise.all(keys.map(key => new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => { cache.set(key, image); resolve(); };
    image.onerror = () => reject(new Error('美术素材读取失败 ' + key));
    image.src = new URL('./assets/' + key + '.png', import.meta.url).href;
  })));
  return loading;
}

export function drawObject(ctx, obj, t = 0, light = 1) {
  const kind = aliases[obj.kind] || obj.kind;
  const img = cache.get(kind);
  if (!img) return;
  const w = Math.round(obj.w || img.width), h = Math.round(obj.h || img.height);
  const x = Math.round(obj.x - w / 2), y = Math.round(obj.y - h);
  ctx.imageSmoothingEnabled = false;
  // Foliage crowns move a single texture pixel in wind. The trunk stays rooted.
  const vegetation = kind === 'bamboo' || kind === 'pine' || kind === 'blossom' || kind === 'willow';
  const shift = vegetation ? Math.round(Math.sin(t * (kind === 'bamboo' ? 1.2 : 0.72) + obj.x) * 0.85) : 0;
  ctx.save();
  if (obj.flip) { ctx.translate(2 * x + w, 0); ctx.scale(-1, 1); }
  if (shift) {
    const cut = Math.round(img.height * (kind === 'bamboo' ? 0.57 : 0.48));
    const split = Math.round(h * cut / img.height);
    ctx.drawImage(img, 0, 0, img.width, cut, x + shift, y, w, split);
    ctx.drawImage(img, 0, cut, img.width, img.height - cut, x, y + split, w, h - split);
  } else ctx.drawImage(img, x, y, w, h);
  ctx.restore();
}

export function drawActor(ctx, actor, t = 0) {
  const kind = people.includes(actor.kind) ? actor.kind : 'hero';
  const img = cache.get('actor-' + kind);
  if (!img) return;
  const cw = img.width/6, ch = img.height/4;
  const row = Math.max(0, directions.indexOf(actor.dir));
  const col = actor.meditating ? 5 : actor.walking ? [1, 2, 3, 4][Math.floor(t * 8.5) % 4] : 0;
  const breathe = !actor.walking && !actor.meditating && Math.sin(t * 2.3 + actor.x) > 0.48;
  const x = Math.round(actor.x) - 16, y = Math.round(actor.y) - 38;
  ctx.imageSmoothingEnabled = false;
  if (cw !== 32) {
    ctx.drawImage(img,col*cw,row*ch,cw,ch,x,y-(breathe?1:0),32,40);
  } else if (breathe) {
    // Lift shoulders and sleeves while keeping the soles in contact with the ground.
    ctx.drawImage(img, col * cw, row * ch, cw, 26, x, y - 1, cw, 27);
    ctx.drawImage(img, col * cw, row * ch + 26, cw, ch - 26, x, y + 26, cw, ch - 26);
  } else ctx.drawImage(img, col * cw, row * ch, cw, ch, x, y, cw, ch);
}

export function drawPortrait(ctx, kind, size) {
  const img = cache.get('face-' + kind);
  if (!img) return;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, 0, 0, size, size);
}

