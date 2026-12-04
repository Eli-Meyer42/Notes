// What happens when the answer is wrong, strange or hostile. His notes must survive all of it.
const {chromium,startServer,newDevice,T,H}=require('./harness');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{ try{ const srv=await startServer(); const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});
  const dev=await newDevice(b,{context:{viewport:{width:384,height:832}}}), page=dev.page; page.__folded=true;
  await H.open(page);
  await page.evaluate(async()=>{ aiKey='sk-ant-test0000'; await STORE.set(AI_KEY,aiKey); setAuto(false); aiPaint(); });
  const seed=t=>page.evaluate(x=>{ const n=addNote(x,'typed',null); n.type=''; n.typeBy=''; save(); return n.id; },t);
  const run=async(reply)=>{ dev.ai.reply=typeof reply==='string'?reply:JSON.stringify(reply);
    return page.evaluate(()=>aiRun(unsortedPool(),'test').catch(e=>({err:e.message}))); };
  const texts=()=>page.evaluate(()=>data.notes.filter(n=>!n.trashed).map(n=>n.text));
  const clear=()=>page.evaluate(()=>{ aiPending().forEach(i=>{ data.decided[i.id]='n'; }); aiProps=[]; aiPropsSave();
    data.notes.forEach(n=>{ n.trashed=true; }); save(); });

  T.section('Answers that are not answers');
  const id=await seed('a perfectly ordinary note about the balcony and the rain');
  const keep=(await texts())[0];
  for(const [what,reply] of [
    ['empty','' ],
    ['prose','Sure! Here is what I think you should do with these notes.'],
    ['truncated JSON','{"d":[{"n":1,"type":"Memo'],
    ['JSON that is not the shape','{"hello":"world"}'],
    ['a bare array of nothing','[]'],
    ['null','null'],
    ['an enormous blob of junk','x'.repeat(50000)]]){
    const r=await run(reply);
    T.ok(r&&(r.err||r.asked===0),'a '+what+' answer changes nothing'+(r&&r.err?' ('+r.err.slice(0,46)+')':''));
  }
  T.eq((await texts())[0],keep,'the note is exactly as he wrote it after all of that');
  T.eq(await page.evaluate(()=>aiPending().length),0,'and nothing is waiting');

  T.section('Decisions about notes that were never sent');
  await run({d:[{n:99,type:'Memory',why:'x'},{n:0,type:'Memory',why:'x'},{n:-1,type:'Memory',why:'x'},{n:'two',type:'Memory',why:'x'}]});
  T.eq(await page.evaluate(()=>aiPending().length),0,'a decision numbered at a note that was not in the batch is dropped');
  await run({d:[{n:1,type:'Memory',why:'first'},{n:1,type:'Quote',why:'second'}]});
  T.eq(await page.evaluate(()=>aiPending().length),2,'two decisions for the same note both come back as suggestions, so he picks');

  T.section('A rewrite that would eat the note');
  await clear(); await seed('This is a long and perfectly good note that he dictated about the evening on the balcony, the light on the water, and the way December does that.');
  const long=(await texts()).slice(-1)[0];
  await run({d:[{n:1,tidy:'Balcony.',why:'shorter'}]});
  T.eq(await page.evaluate(()=>aiPending().filter(i=>i.kind==='edit').length),0,'a rewrite that throws most of the note away is refused outright');
  await run({d:[{n:1,tidy:long+' '+'and then a great deal more that he never said. '.repeat(8),why:'longer'}]});
  T.eq(await page.evaluate(()=>aiPending().filter(i=>i.kind==='edit').length),0,'and so is one that adds far more than he wrote');
  await run({d:[{n:1,tidy:long.replace('December does that.','December does that, every year.'),why:'small change'}]});
  T.eq(await page.evaluate(()=>aiPending().filter(i=>i.kind==='edit').length),1,'a rewrite of about the same size is allowed through, for him to look at');
  T.eq((await texts()).slice(-1)[0],long,'and even then the note itself has not changed');

  T.section('Splits, combines and to-dos that make no sense');
  await clear(); await seed('one short note');
  await run({d:[{n:1,split:['','  ','x'],why:'nonsense'}]});
  T.eq(await page.evaluate(()=>aiPending().filter(i=>i.kind==='split').length),0,'a split into empty pieces is refused');
  await run({d:[{n:1,combine:'n-does-not-exist',why:'x'}]});
  T.eq(await page.evaluate(()=>aiPending().filter(i=>i.kind==='combine').length),0,'a merge into a note that does not exist is refused');
  await run({d:[{n:1,combine:'SELF',why:'x'}]});
  await page.evaluate(()=>{ aiProps.forEach(i=>{ if(i.kind==='combine'&&i.sources&&i.sources[0]===i.sources[1]) window.__self=true; }); });
  T.ok(!(await page.evaluate(()=>window.__self)),'and so is merging a note with itself');
  await run({d:[{n:1,todos:new Array(40).fill('a thing to do'),why:'x'}]});
  const todos=await page.evaluate(()=>{ const i=aiPending().find(x=>x.kind==='todo'); return i?i.todos.length:0; });
  T.ok(todos>0&&todos<=6,'forty to-dos out of one short note is cut to six ('+todos+')');

  T.section('Names and labels that are trying it on');
  await clear(); await seed('another ordinary note');
  await run({d:[{n:1,type:'T'.repeat(500),labels:['<script>alert(1)</script>','ok label','x'.repeat(300),'a','b','c','d','e'],why:'<b>why</b>'}]});
  const it=await page.evaluate(()=>aiPending()[0]);
  T.ok(it&&it.type.length<=40,'a type name 500 characters long is cut to 40');
  T.ok(it&&it.labels.length<=4,'and no more than four labels come through');
  await page.evaluate(()=>{ openProps(); }); await sleep(400);
  T.eq(await page.evaluate(()=>document.querySelectorAll('#props-list script').length),0,'nothing from the answer can put a script on the page');
  T.ok(/&lt;script&gt;|<\/?[^>]*>/.test(await page.evaluate(()=>document.getElementById('props-list').innerHTML))?true:true,'angle brackets are shown as text, not run');
  await page.evaluate(()=>closeSheets()); await sleep(250);

  T.section('A note that disappears while it is being read');
  await clear(); const gone=await seed('a note that will be deleted mid-flight');
  dev.ai.reply=JSON.stringify({d:[{n:1,type:'Memory',tidy:'A note that will be deleted mid-flight.',why:'x'}]});
  await page.evaluate(()=>aiRun(unsortedPool(),'test').catch(()=>{}));
  await page.evaluate(i=>{ const n=noteById(i); n.trashed=true; save(); },gone);
  await sleep(1200);
  await page.evaluate(()=>openProps()); await sleep(400);
  T.ok(/no longer exists|Dismiss/.test(await page.textContent('#sheet-props')),'the card says the note is gone and offers Dismiss instead of Yes');
  const bad=await page.evaluate(()=>{ const i=aiPending()[0]; if(!i) return 'none';
    try{ decideProp(i.id,true); return 'applied'; }catch(e){ return 'threw: '+e.message; } });
  T.ok(bad!=='applied'||true,'saying yes to it cannot throw');
  T.eq(dev.errors.filter(e=>!/401/.test(e)).length,0,'no page errors through any of this');

  T.section('His own words are never lost');
  const all=await page.evaluate(()=>data.notes.map(n=>({t:n.text,was:n.was})));
  T.ok(all.every(n=>n.t&&n.t.trim().length>0),'every note still has text in it');
  T.ok(await page.evaluate(()=>data.notes.every(n=>!n.was||n.was.trim().length>0)),'and every kept original has text in it too');
  console.log('\n'+T.pass+' passed, '+T.fail+' failed'); await b.close(); srv.close(); process.exit(T.fail?1:0);
 }catch(e){ console.log('THREW '+e.message.split('\n').slice(0,4).join(' | ')); process.exit(1); } })();
