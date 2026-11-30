// Static checks from the scaffold rules: script parses, CSS braces balance, every $('id') exists.
const fs=require('fs');
const file=process.argv[2];
const html=fs.readFileSync(file,'utf8');
let fail=0; const bad=m=>{ console.log('FAIL  '+m); fail++; }, ok=m=>console.log('ok    '+m);

// 1. script parses
const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
if(scripts.length!==1) bad('expected exactly one inline script, found '+scripts.length);
try{ new Function(scripts[0]); ok('script parses ('+scripts[0].split('\n').length+' lines)'); }catch(e){ bad('script does not parse: '+e.message); }

// 2. CSS braces
const css=(html.match(/<style>([\s\S]*?)<\/style>/)||[])[1]||'';
const noComments=css.replace(/\/\*[\s\S]*?\*\//g,'').replace(/url\("[^"]*"\)/g,'');
const o=(noComments.match(/{/g)||[]).length, c=(noComments.match(/}/g)||[]).length;
if(o===c) ok('CSS braces balance ('+o+' rules)'); else bad('CSS braces: '+o+' open, '+c+' close');

// 3. every $('id') has an element (in the HTML, or in markup the script builds)
const ids=new Set([...scripts[0].matchAll(/\$\('([^']+)'\)/g)].map(m=>m[1]));
const missing=[...ids].filter(id=>!new RegExp('id="'+id.replace(/[-]/g,'\\-')+'"').test(html));
if(missing.length) bad('no element for: '+missing.join(', ')); else ok('all '+ids.size+' $(id) lookups have an element');

// 4. duplicate ids in the static HTML
const body=html.replace(/<script>[\s\S]*?<\/script>/g,'');
const seen={}, dup=[];
[...body.matchAll(/\sid="([^"]+)"/g)].forEach(m=>{ if(seen[m[1]]) dup.push(m[1]); seen[m[1]]=1; });
if(dup.length) bad('duplicate ids: '+dup.join(', ')); else ok('no duplicate ids ('+Object.keys(seen).length+' ids)');

// 5. data-act values used in markup all have a case in act()
const acts=new Set([...html.matchAll(/data-act="([a-z-]+)"/g)].map(m=>m[1]));
[...html.matchAll(/pickHTML\('([a-z-]+)'/g)].forEach(m=>acts.add(m[1]));
const cases=new Set([...scripts[0].matchAll(/case '([a-z-]+)':/g)].map(m=>m[1]));
const noCase=[...acts].filter(a=>!cases.has(a)), noUse=[...cases].filter(a=>!acts.has(a));
if(noCase.length) bad('data-act with no handler: '+noCase.join(', ')); else ok('all '+acts.size+' data-act values are handled');
if(noUse.length) bad('handler never triggered by markup: '+noUse.join(', '));

// 6. Pages-safety: no absolute same-origin paths, no window.storage, no Netlify
if(/window\.storage/.test(html)) bad('uses window.storage');
if(/netlify/i.test(html)) bad('mentions Netlify');
if(/(href|src)="\/(?!\/)/.test(html)) bad('absolute path in href/src');
ok('no window.storage, no Netlify, no absolute paths');

process.exit(fail?1:0);
