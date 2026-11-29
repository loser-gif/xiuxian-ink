// Build a self-contained browser edition with Node.js. No package installation required.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const output = path.resolve(process.argv[2] || path.join(root, 'dist'));
const assetDir = path.join(root, 'assets');
const read = name => fs.readFileSync(path.join(root, name), 'utf8');
const uri = (mime, bytes) => 'data:' + mime + ';base64,' + Buffer.from(bytes).toString('base64');
const formats = {'.png':'image/png', '.svg':'image/svg+xml', '.woff2':'font/woff2'};
const assets = {};
const licenses = [];
for (const name of fs.readdirSync(assetDir).sort()) {
  const key = 'assets/' + name;
  if (name.startsWith('OFL-') && name.endsWith('.txt')) {
    licenses.push({name, text:read(key)});
    continue;
  }
  const mime = formats[path.extname(name)];
  if (mime) assets[key] = uri(mime, fs.readFileSync(path.join(root, key)));
}
function asset(reference) {
  if (!assets[reference]) throw new Error('Missing embedded asset ' + reference);
  return assets[reference];
}
function replaceOnce(source, pattern, replacement) {
  if (!source.includes(pattern) || source.indexOf(pattern) !== source.lastIndexOf(pattern)) {
    throw new Error('Expected one occurrence of ' + pattern);
  }
  return source.replace(pattern, () => replacement);
}

const modules = {};
const moduleId = name => 'xiqiao/' + name;
function include(name) {
  const id = moduleId(name);
  if (Object.hasOwn(modules, id)) return;
  modules[id] = '';
  let js = read(name);
  js = js.replace(/(\bfrom\s+['"])\.\/([\w-]+\.js)(['"])/g, (_, head, dependency, tail) => {
    include(dependency);
    return head + moduleId(dependency) + tail;
  });
  if (name === 'sprites.js') {
    const imageSource = "new URL('./assets/' + key + '.png', import.meta.url).href";
    js = replaceOnce(js, imageSource, 'embeddedImages[key]');
    js = "const embeddedImages = JSON.parse(document.getElementById('embedded-images').textContent);\n" + js;
  }
  modules[id] = uri('text/javascript;charset=utf-8', js);
}
include('main.js');

const sprites = Object.fromEntries(Object.entries(assets).filter(([name]) => name.endsWith('.png'))
  .map(([name, value]) => [path.basename(name, '.png'), value]));
const json = data => JSON.stringify(data).replaceAll('<', '\\u003c');
const css = read('style.css').replace(/url\((["']?)(assets\/[^)"']+)\1\)/g,
  (_, quote, name) => 'url("' + asset(name) + '")');
let html = read('index.html').replace(/\b(src|href)="(assets\/[^"]+)"/g,
  (_, attribute, name) => attribute + '="' + asset(name) + '"');
html = replaceOnce(html, '<link rel="stylesheet" href="style.css">', '<style>\n' + css + '\n</style>');
const entry = [
  '<script type="application/json" id="font-licenses">' + json(licenses) + '</script>',
  '<script type="application/json" id="embedded-images">' + json(sprites) + '</script>',
  '<script type="importmap">' + json({imports:modules}) + '</script>',
  '<script type="module">import "xiqiao/main.js";</script>'
].join('\n');
html = replaceOnce(html, '<script type="module" src="main.js"></script>', entry);
fs.mkdirSync(output, {recursive:true});
const file = path.join(output, '纸上仙途.html');
fs.writeFileSync(file, html);
console.log(file);

