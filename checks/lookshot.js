const {chromium,startServer,newDevice,H}=require('./harness');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{ const srv=await startServer(); const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});
  const dark=process.argv[2]==='dark';
  const dev=await newDevice(b,{context:{viewport:{width:384,height:860},colorScheme:dark?'dark':'light'}}), page=dev.page;
  const sfx=dark?'-dark':'';
  await H.open(page);
  await page.evaluate(()=>{
    const J=addType('Journal').id, M=addType('Memory').id, Q=addType('Quote').id;
    const mk=(t,ty,o)=>{ const n=addNote(t,'typed',ty); Object.assign(n,o||{}); return n; };
    mk('Had a quiet moment with Mimi on the balcony after the baby went down. The light over the water was doing that thing it does in December.',M,{pinned:true});
    mk('I realised that playing League when I am already tense makes it worse, not better.',J);
    mk('Dovid said the best time to plant a tree was twenty years ago, and the second best time is now.',Q);
    mk('idea for the notes app: it should know what I mean without me saying it',addType('Idea').id);
    mk('to do call the plumber about the leak',addType('To-do').id);
    mk('shopping\n- [ ] olive oil\n- [ ] tinned tomatoes\n- [x] coffee',addType('List').id);
    mk('some half-finished thing I was saying about the week and then stopped',null,{});
    save(); draw();
  });
  await sleep(500); await page.screenshot({path:'/home/claude/shots/look-notes'+sfx+'.png'});
  await page.evaluate(()=>{ const n=data.notes.find(x=>x.text.startsWith('Had a quiet')); openNote(n.id); });
  await sleep(600); await page.screenshot({path:'/home/claude/shots/look-note'+sfx+'.png'});
  await page.evaluate(()=>closeSheets()); await sleep(300);
  await page.evaluate(async()=>{ aiKey='sk-ant-test0000'; await STORE.set(AI_KEY,aiKey); openSettings(); show('sheet-set');
    document.querySelectorAll('#sheet-set details.grp').forEach(d=>{ d.open=d.querySelector('summary').textContent.startsWith('AI'); }); });
  await sleep(600);
  await page.evaluate(()=>{ const d=Array.from(document.querySelectorAll('#sheet-set details.grp')).find(x=>x.querySelector('summary').textContent.startsWith('AI')); d.scrollIntoView(); });
  await sleep(400); await page.screenshot({path:'/home/claude/shots/look-ai'+sfx+'.png'});
  await page.evaluate(()=>closeSheets()); await sleep(400);
  await page.evaluate(()=>{ drawBrief(); show('sheet-brief'); }); await sleep(600); await page.screenshot({path:'/home/claude/shots/look-brief'+sfx+'.png'});
  await page.evaluate(()=>closeSheets()); await sleep(400);
  await page.evaluate(()=>{
    aiProps=[{id:'x1',src:'ai',kind:'edit',note:data.notes.find(n=>!n.type||n.text.startsWith('some half')).id,text:'Some half-finished thing I was saying about the week, and then I stopped.',type:'Journal',why:'It reads like the rest of his journal, and the wording needed a comma.'},
             {id:'x2',src:'ai',kind:'file',note:data.notes.find(n=>n.text.startsWith('Dovid said')).id,ask:true,why:'It could be a Quote or a Memory, and he files both.'}];
    openProps(); });
  await sleep(600); await page.screenshot({path:'/home/claude/shots/look-props'+sfx+'.png'});
  await b.close(); srv.close(); process.exit(0); })();
