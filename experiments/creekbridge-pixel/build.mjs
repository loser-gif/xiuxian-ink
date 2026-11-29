// Build a self-contained browser edition with Node.js. No package installation required.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const output = path.resolve(process.argv[2] || path.join(root, 'dist'));
const read = name => fs.readFileSync(path.join(root, name), 'utf8').replace(/\r\n/g,'\n');
const uri = (mime, bytes) => 'data:' + mime + ';base64,' + Buffer.from(bytes).toString('base64');
const formats = {'.png':'image/png', '.webp':'image/webp', '.svg':'image/svg+xml', '.woff2':'font/woff2'};
const assets = {};
const licenses = [];
function collectAssets(directory) {
  for (const name of fs.readdirSync(path.join(root,directory)).sort()) {
    const key=directory+'/'+name, file=path.join(root,key);
    if(fs.statSync(file).isDirectory()) {collectAssets(key);continue;}
    if (name.startsWith('OFL-') && name.endsWith('.txt')) {
      licenses.push({name:key, text:read(key)});
      continue;
    }
    const mime = formats[path.extname(name)];
    if (mime) assets[key] = uri(mime, path.extname(name)==='.svg'?read(key):fs.readFileSync(file));
  }
}
collectAssets('assets');
licenses.push({name:'vendor/LICENSE-three.txt',text:read('vendor/LICENSE-three.txt')});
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
const resolverId=moduleId('offline-assets');
// All texture loaders, sprite sheets and image elements share one decoded manifest.
modules[resolverId]=uri('text/javascript;charset=utf-8',`
  const images=JSON.parse(document.getElementById('embedded-images').textContent);
  export function resolveAsset(reference,dir){
    const name=new URL(reference,'https://offline.invalid/'+dir).pathname.slice(1);
    if(!Object.hasOwn(images,name))throw new Error('缺少随包图像 '+name);
    return images[name];
  }
`);
function include(name) {
  const id = moduleId(name);
  if (Object.hasOwn(modules, id)) return;
  modules[id] = '';
  let js = read(name);
  js = js.replace(/(\bfrom\s*|\bimport\s*(?:\(\s*)?)(['"])(\.{1,2}\/[^'"\r\n]+\.m?js)\2/g, (_, head,quote,relative) => {
    const dependency=path.posix.normalize(path.posix.join(path.posix.dirname(name),relative));
    if(dependency.startsWith('../'))throw new Error('Module outside game directory: '+dependency);
    include(dependency);
    return head + quote + moduleId(dependency) + quote;
  });
  let usesImages=false;
  js=js.replace(/new\s+URL\(\s*([^,\n]+?)\s*,\s*import\.meta\.url\s*\)\.href/g,(_,expression)=>{
    usesImages=true;return '__asset('+expression+','+JSON.stringify(name)+')';
  });
  if(usesImages){
    js='import {resolveAsset as __asset} from "'+resolverId+'";\n'+js;
  }
  modules[id] = uri('text/javascript;charset=utf-8', js);
}
include('main.js');

const images = Object.fromEntries(Object.entries(assets).filter(([name]) => /\.(png|webp|svg)$/.test(name)));
const json = data => JSON.stringify(data).replaceAll('<', '\\u003c');
let html = read('index.html').replace(/\b(src|href)="(assets\/[^"]+)"/g,
  (_, attribute, name) => attribute + '="' + asset(name) + '"');
html=html.replace(/<link\s+rel="stylesheet"\s+href="([^"]+\.css)"\s*\/?>/g,(_,sheet)=>{
  const css=read(sheet).replace(/url\((["']?)([^)"']+)\1\)/g,(_,q,url)=>{
    if(url.startsWith('data:')||url.startsWith('#'))return 'url("'+url+'")';
    return 'url("'+asset(path.posix.normalize(path.posix.join(path.posix.dirname(sheet),url)))+'")';
  });
  return '<style>\n'+css+'\n</style>';
});
const entry = [
  '<script type="application/json" id="third-party-licenses">' + json(licenses) + '</script>',
  '<script type="application/json" id="embedded-images">' + json(images) + '</script>',
  '<script type="importmap">' + json({imports:modules}) + '</script>',
  '<script type="module">import "xiqiao/main.js";</script>'
].join('\n');
html = replaceOnce(html, '<script type="module" src="main.js"></script>', entry);
fs.mkdirSync(output, {recursive:true});
const file = path.join(output, '纸上仙途-HD2D.html');
fs.writeFileSync(file, html);
console.log(file);

