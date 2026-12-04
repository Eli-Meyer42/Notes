// The loop that matters: a correction teaches it, and it tells him what it did while he was away.
const {chromium,startServer,newDevice,T,H}=require('./harness');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{ try{ const srv=await startServer(); const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});
  const dev=await newDevice(b,{context:{viewport:{width:384,height:832}}}), page=dev.page; page.__folded=true;
  await H.open(page);
  await page.evaluate(async()=>{ aiKey='sk-ant-test0000'; await STORE.set(AI_KEY,aiKey); setAuto(false); aiWaitMs=600; aiPaint(); });

  T.section('A correction becomes the example');
  const text='Dovid said the best time to plant a tree was twenty years ago, and the second best time is now';
  await page.evaluate(t=>{ const n=addNote(t,'typed',null); n.type=addType('Memory').id; n.typeBy='ai'; n.aiwhy='I thought it was a moment.'; save(); draw(); },text);
  await page.evaluate(()=>{ const n=data.notes.find(x=>x.text.startsWith('Dovid')); cur=n.id; curOpenText=n.text;
    document.getElementById('note-text').value=n.text; setNoteType(addType('Quote').id); });
  await sleep(350);
  const q=await page.evaluate(()=>{ const t=liveTypes().find(x=>x.name==='Quote'); return {ex:t.ex,first:(noteById(t.ex[0])||{}).text}; });
  T.eq(q.ex.length,1,'the note he moved is now an example of the type he moved it to');
  T.ok(q.first.startsWith('Dovid'),'and it is that note');
  T.ok(await page.evaluate(()=>buildBrief().includes('Dovid said the best time')),'so it goes into the brief from now on');
  T.ok(await page.evaluate(()=>{ const t=liveTypes().find(x=>x.name==='Memory'); return !(t.ex||[]).length; }),'and it is not left as an example of the type it was wrongly in');

  T.section('Only three examples, newest correction first');
  for(const t of ['A second quote someone said at dinner last week','A third thing that was said on the phone','A fourth remark worth keeping from the weekend']){
    await page.evaluate(x=>{ const n=addNote(x,'typed',null); n.type=addType('Memory').id; n.typeBy='ai'; save();
      cur=n.id; curOpenText=n.text; document.getElementById('note-text').value=n.text; setNoteType(addType('Quote').id); },t);
    await sleep(200);
  }
  const ex=await page.evaluate(()=>{ const t=liveTypes().find(x=>x.name==='Quote'); return t.ex.map(id=>(noteById(id)||{}).text.slice(0,8)); });
  T.eq(ex.length,3,'it keeps three');
  T.eq(ex[0],'A fourth','the newest correction is first');
  T.ok(!ex.includes('Dovid sa'),'and the oldest one has dropped off');

  T.section('Filing from the AI’s own question teaches it too');
  await page.evaluate(()=>{ const n=addNote('Something nobody could place at all','typed',null);
    aiProps=[{id:'q1',src:'ai',kind:'file',note:n.id,ask:true,why:'No idea.'}]; aiPropsSave(); save(); openProps(); });
  await sleep(400);
  await page.click('.askpick .chip:has-text("Thought")'); await sleep(400);
  T.eq((await H.note(page,'Something nobody')).type,"Thought","one tap files it");
  T.ok(await page.evaluate(()=>{ const t=liveTypes().find(x=>x.name==="Thought"); return (t.ex||[]).length===1; }),'and that answer becomes the example for that type');
  T.eq(await page.evaluate(()=>aiPending().length),0,'the question is settled');
  await page.evaluate(()=>closeSheets()); await sleep(250);

  T.section('What it did while he was away');
  T.ok(!/while you were away/.test(await page.textContent('#main')),'nothing is said when it has done nothing');
  await page.evaluate(()=>{ setDial('auto'); setAuto(true); });
  dev.ai.reply=b=>{ const n=(b.messages[0].content[1].text.match(/^Note \d+/gm)||['x']).length;
    return JSON.stringify({d:Array.from({length:n},(_,i)=>({n:i+1,type:'Memory',why:'A moment.'}))}); };
  await H.addNote(page,'a first note he left behind');
  await H.addNote(page,'a second note he left behind');
  await sleep(2600);
  T.ok(/The AI sorted 2 notes while you were away/.test(await page.textContent('#main')),'the list says how many it sorted');
  await page.click('[data-act="ai-seen"][data-id="see"]'); await sleep(400);
  T.eq(await page.evaluate(()=>ui.tab),'changed','“See what it did” goes to the Changed tab');
  T.ok(!/while you were away/.test(await page.textContent('#main')),'and the line is gone once he has looked');
  await page.evaluate(()=>{ ui.tab='all'; draw(); }); await sleep(200);

  T.section('It survives a reload');
  await page.evaluate(()=>{ aiDid(3); draw(); }); await sleep(200);
  await page.reload(); await H.open(page); await sleep(400);
  T.ok(/The AI sorted 3 notes/.test(await page.textContent('#main')),'what it did is still there after a restart');
  await page.click('[data-act="ai-seen"][data-id="ok"]'); await sleep(300);
  T.ok(!/while you were away/.test(await page.textContent('#main')),'and OK clears it');
  T.eq(dev.errors.filter(e=>!/401/.test(e)),[],'no page errors');
  console.log('\n'+T.pass+' passed, '+T.fail+' failed'); await b.close(); srv.close(); process.exit(T.fail?1:0);
 }catch(e){ console.log('THREW '+e.message.split('\n').slice(0,4).join(' | ')); process.exit(1); } })();
