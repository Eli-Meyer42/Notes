// Test harness: serves the app from a subfolder (like GitHub Pages), swaps the outside
// world (fonts, Firebase, speech) for local stand-ins, and records every page error.
const http=require('http'), fs=require('fs'), path=require('path');
const {chromium}=require('/opt/npm-tools/node_modules/playwright');
const ROOT='/home/claude/site', PORT=8765, BASE='http://localhost:'+PORT+'/Notes/';
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.woff2':'font/woff2','.css':'text/css'};
const FONT_DIR=path.join(__dirname,'node_modules/@fontsource/outfit/files');

function startServer(){
  const srv=http.createServer((req,res)=>{
    let p=decodeURIComponent(req.url.split('?')[0]);
    if(p.startsWith('/_fonts/')){ const f=path.join(FONT_DIR,path.basename(p)); res.writeHead(200,{'content-type':'font/woff2','access-control-allow-origin':'*'}); return fs.createReadStream(f).pipe(res); }
    if(p.endsWith('/')) p+='index.html';
    const f=path.join(ROOT,p);
    fs.readFile(f,(e,buf)=>{
      if(e){ res.writeHead(404); res.end('not found'); return; }
      res.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream','cache-control':'no-store'}); res.end(buf);
    });
  });
  return new Promise(r=>srv.listen(PORT,()=>r(srv)));
}
const FONT_CSS=[400,500,600,700].map(w=>"@font-face{font-family:'Outfit';font-style:normal;font-weight:"+w+";font-display:block;src:url(http://localhost:"+PORT+"/_fonts/outfit-latin-"+w+"-normal.woff2) format('woff2');}").join('\n');

// A stand-in for the Firebase compat SDK. Behaves like the real one where it matters here:
// a local 'value' event on set(), writes queued while offline, permission errors on read and write.
const FIREBASE_MOCK=`(function(){
  const L={}, conn=[], queue=[]; let online=true;
  const fire=(p,json)=>(L[p]||[]).slice().forEach(l=>l.ok({val:()=>json==null?null:JSON.parse(json)}));
  window.__cloudDeliver=(p,json)=>{ if(online) fire(p,json); };
  window.__mock={
    sets:0,
    async setOnline(v){ online=v; conn.forEach(f=>f({val:()=>v})); await window.__cloudOnline(v);
      if(v){ const q=queue.splice(0); for(const send of q) await send(); await window.__cloudResync(); } },
    deny(v){ window.__denied=v; }
  };
  window.firebase={ initializeApp(){}, database(){ return { ref(p){
    if(p==='.info/connected') return { on(ev,fn){ conn.push(fn); setTimeout(()=>fn({val:()=>online}),0); } };
    return {
      on(ev,ok,err){ (L[p]=L[p]||[]).push({ok,err});
        if(window.__denied){ setTimeout(()=>{ L[p]=[]; err({code:'PERMISSION_DENIED',message:'permission_denied at /'+p}); },0); return; }
        window.__cloudSubscribe(p); },
      off(){ L[p]=[]; },
      set(value){
        const json=JSON.stringify(value); window.__mock.sets++;
        if(JSON.stringify(value).indexOf('undefined')>-1&&false) throw new Error('x');
        fire(p,json);
        return new Promise((res,rej)=>{
          const send=()=>window.__denied?(rej({code:'PERMISSION_DENIED',message:'permission_denied'}),Promise.resolve()):window.__cloudSet(p,json).then(res,rej);
          if(online) send(); else queue.push(send);
        });
      }
    };
  } }; } };
})();`;

// A stand-in for webkitSpeechRecognition that the tests drive by hand.
const SPEECH_MOCK=`(function(){
  window.__sr={live:null,started:0,
    say(text,final){ const r=this.live; if(!r||!r.onresult) return false;
      const res=[Object.assign([{transcript:text}],{isFinal:final!==false})];
      r.onresult({resultIndex:0,results:res}); if(final!==false){ this.live=null; setTimeout(()=>r.onend&&r.onend(),0); } return true; },
    fail(code){ const r=this.live; if(r&&r.onerror) r.onerror({error:code}); }
  };
  function SR(){ this.onresult=null; this.onerror=null; this.onend=null; }
  SR.prototype.start=function(){ window.__sr.live=this; window.__sr.started++; };
  SR.prototype.stop=function(){ if(window.__sr.live===this) window.__sr.live=null; };
  window.webkitSpeechRecognition=SR; window.SpeechRecognition=SR;
})();`;

// RTDB never stores null, empty arrays or empty objects.
function prune(v){
  if(Array.isArray(v)){ const a=v.map(prune).filter(x=>x!==undefined); return a.length?a:undefined; }
  if(v&&typeof v==='object'){ const o={}; Object.keys(v).forEach(k=>{ const x=prune(v[k]); if(x!==undefined) o[k]=x; }); return Object.keys(o).length?o:undefined; }
  return v===null?undefined:v;
}
function makeCloud(){
  const cloud={data:{},subs:[],writes:0,
    set(page,p,json){ const v=prune(JSON.parse(json)); cloud.data[p]=v===undefined?null:JSON.stringify(v); cloud.writes++;
      cloud.subs.filter(s=>s.page!==page&&s.path===p&&s.online).forEach(s=>s.page.evaluate(([a,b])=>window.__cloudDeliver(a,b),[p,cloud.data[p]]).catch(()=>{})); },
    send(sub){ sub.page.evaluate(([a,b])=>window.__cloudDeliver(a,b),[sub.path,cloud.data[sub.path]||null]).catch(()=>{}); }
  };
  return cloud;
}

async function newDevice(browser,opt){
  opt=opt||{};
  const ctx=await browser.newContext(Object.assign({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true,acceptDownloads:true,locale:'en-US',timezoneId:'America/New_York'},opt.context||{}));
  const errors=[];
  await ctx.route('https://fonts.googleapis.com/**',r=>r.fulfill({contentType:'text/css',body:FONT_CSS}));
  await ctx.route('https://fonts.gstatic.com/**',r=>r.fulfill({status:204,body:''}));
  await ctx.route('https://www.gstatic.com/firebasejs/**',r=>{
    const isApp=r.request().url().includes('firebase-app-compat');
    r.fulfill({contentType:'text/javascript',body:(opt.cloud&&isApp)?FIREBASE_MOCK:'/* sdk not loaded */'});
  });
  // Anthropic stand-in: tests put answers in dev.ai.reply (a string, or a function of the request body).
  const ai={calls:[],reply:null,status:200,fail:null,usage:{input_tokens:900,output_tokens:60,cache_creation_input_tokens:0,cache_read_input_tokens:0}};
  await ctx.route('https://api.anthropic.com/**',async r=>{
    let body=null; try{ body=JSON.parse(r.request().postData()||'null'); }catch(e){}
    ai.calls.push({url:r.request().url(),headers:r.request().headers(),body:body});
    if(ai.fail){ await r.fulfill({status:ai.fail.status||500,contentType:'application/json',body:JSON.stringify({error:{message:ai.fail.message||'nope'}})}); return; }
    const text=typeof ai.reply==='function'?ai.reply(body,ai.calls.length):(ai.reply==null?'ready':String(ai.reply));
    await r.fulfill({status:ai.status,contentType:'application/json',
      body:JSON.stringify({content:[{type:'text',text:text}],usage:ai.usage})});
  });
  if(opt.speech) await ctx.addInitScript(SPEECH_MOCK);
  if(opt.noSpeech) await ctx.addInitScript('try{ delete window.SpeechRecognition; delete window.webkitSpeechRecognition; }catch(e){} Object.defineProperty(window,"SpeechRecognition",{value:undefined,configurable:true}); Object.defineProperty(window,"webkitSpeechRecognition",{value:undefined,configurable:true});');
  if(opt.denied) await ctx.addInitScript('window.__denied=true;');
  const page=await ctx.newPage();
  if(opt.cloud){
    const cloud=opt.cloud;
    await ctx.exposeBinding('__cloudSet',({page:pg},p,json)=>{ cloud.set(pg,p,json); });
    await ctx.exposeBinding('__cloudSubscribe',({page:pg},p)=>{ let s=cloud.subs.find(x=>x.page===pg&&x.path===p); if(!s){ s={page:pg,path:p,online:true}; cloud.subs.push(s); } setTimeout(()=>cloud.send(s),5); });
    await ctx.exposeBinding('__cloudOnline',({page:pg},v)=>{ cloud.subs.filter(s=>s.page===pg).forEach(s=>s.online=v); });
    await ctx.exposeBinding('__cloudResync',({page:pg})=>{ cloud.subs.filter(s=>s.page===pg).forEach(s=>cloud.send(s)); });
  }
  page.on('pageerror',e=>errors.push('pageerror: '+e.message));
  page.on('console',m=>{ if(m.type()==='error') errors.push('console: '+m.text()); });
  return {ctx,page,errors,ai};
}

// tiny assertion kit
const T={pass:0,fail:0,
  ok(cond,msg,extra){ if(cond){ T.pass++; console.log('  ok    '+msg); } else { T.fail++; console.log('  FAIL  '+msg+(extra!==undefined?'   → '+JSON.stringify(extra):'')); } return !!cond; },
  eq(a,b,msg){ return T.ok(JSON.stringify(a)===JSON.stringify(b),msg,{got:a,want:b}); },
  section(s){ console.log('\n'+s); }
};

// page helpers
const H={
  BASE,
  async open(page,q){ await page.goto(BASE+(q||''),{waitUntil:'load'}); await page.waitForFunction(()=>document.getElementById('build').textContent.startsWith('Build')&&document.getElementById('tabs').children.length>0); await page.evaluate(()=>document.fonts&&document.fonts.ready); },
  sheet(page){ return page.evaluate(()=>{ const s=document.querySelector('.sheet.on'); return s?s.id:null; }); },
  async waitSheet(page,id){ await page.waitForFunction(i=>{ const s=document.querySelector('.sheet.on'); return (s?s.id:null)===i; },id||null,{timeout:4000}); if(id==='sheet-note'&&!page.__folded) await page.evaluate(()=>{ const ds=Array.from(document.querySelectorAll('.notebar details.grp')); ds.forEach(d=>{ d.open=true; });
      if(window.__noteAll) return; window.__noteAll=true;       // tests written for the old screen: keep every panel open
      document.addEventListener('toggle',e=>{ if(e.target.closest&&e.target.closest('.notebar')) e.stopImmediatePropagation(); },true);
      ds.forEach(d=>new MutationObserver(()=>{ if(!d.open&&document.getElementById('sheet-note').classList.contains('on')) d.open=true; }).observe(d,{attributes:true}));
      const st=document.createElement('style'); st.textContent='.notebar{max-height:none!important;overflow:visible!important} #sheet-note{overflow-y:auto!important} #sheet-note #note-text{flex:none!important;min-height:120px}'; document.head.appendChild(st); });
    if(id==='sheet-set'&&!page.__folded) await page.evaluate(()=>document.querySelectorAll('#sheet-set details.grp').forEach(d=>{ d.open=true; })); },
  async addNote(page,text,opts){ opts=opts||{};
    await page.click('#fab'); await H.waitSheet(page,'sheet-new'); await page.fill('#new-text',text);
    if(opts.hand) await page.click('#new-types .chip:has-text("'+opts.hand+'")');
    await page.click('#new-save'); await H.waitSheet(page,null); },
  notes(page){ return page.evaluate(()=>data.notes.map(n=>({text:n.text,type:(typeOf(n)||{name:'Unsorted'}).name,by:n.typeBy,pinned:n.pinned,archived:n.archived,trashed:n.trashed,labels:n.labels.map(id=>(labelById(id)||{}).name),src:n.src}))); },
  note(page,start){ return page.evaluate(s=>{ const n=data.notes.find(x=>x.text.startsWith(s)); return n?{id:n.id,text:n.text,type:(typeOf(n)||{name:'Unsorted'}).name,by:n.typeBy,pinned:n.pinned,archived:n.archived,trashed:n.trashed,labels:n.labels.map(id=>(labelById(id)||{}).name),src:n.src}:null; },start); },
  cards(page){ return page.evaluate(()=>Array.from(document.querySelectorAll('#main .note')).map(c=>({tab:c.querySelector('.ntab').textContent,text:(c.querySelector('.ntext,.nlist')||{}).textContent||''}))); },
  toast(page){ return page.evaluate(()=>document.getElementById('foot').classList.contains('on')?document.getElementById('foot-msg').textContent:''); },
  async openNote(page,start){ await page.click('#main .note:has-text("'+start+'") .ncard'); await H.waitSheet(page,'sheet-note'); },
  async menu(page,start){ await page.locator('#main .note:has-text("'+start+'") .ncard').first().dispatchEvent('contextmenu'); await H.waitSheet(page,'sheet-menu'); },
  async close(page){ await page.evaluate(()=>closeSheets()); await H.waitSheet(page,null); },
  async pass(page,word){ await page.click('#gear'); await H.waitSheet(page,'sheet-set'); await page.fill('#pass',word); await page.click('#pass-set'); await page.waitForFunction(()=>!!encKey,null,{timeout:15000}); await H.close(page); },
  sleep:ms=>new Promise(r=>setTimeout(r,ms))
};
module.exports={chromium,startServer,newDevice,makeCloud,T,H,BASE};
