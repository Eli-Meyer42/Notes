// Reading new notes on its own, and the brakes on it.
const {chromium,startServer,newDevice,T,H}=require('./harness');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{ try{ const srv=await startServer(); const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});
  const dev=await newDevice(b,{context:{viewport:{width:384,height:832}}}), page=dev.page; page.__folded=true;
  await H.open(page);
  // the real wait is twenty seconds, so a burst of notes goes as one request; the tests shorten it
  await page.evaluate(async()=>{ aiKey='sk-ant-test0000'; await STORE.set(AI_KEY,aiKey);
    aiWaitMs=1500; aiWaitMaxMs=6000; aiPaint(); });
  const answer=(type)=>(b)=>{ const t=b.messages[0].content[1].text, n=(t.match(/^Note \d+/gm)||['Note 1']).length;
    return JSON.stringify({d:Array.from({length:n},(_,i)=>({n:i+1,type:type,why:'Because of what it says.'}))}); };
  dev.ai.reply=answer('Memory');

  T.section('A note no rule catches goes to the AI by itself');
  T.ok(await page.evaluate(()=>aiAuto===true),'it is on to begin with');
  const before=dev.ai.calls.length;
  await H.addNote(page,'watching the rain come in over the water on the way home');
  await H.addNote(page,'something that could be a small tool for the shopping app');
  await sleep(3000);
  T.eq(dev.ai.calls.length,before+1,'both notes go in one request, not one each');
  T.eq(await page.evaluate(()=>aiPending().length),2,'and come back as two suggestions');
  T.eq((await H.note(page,'watching the rain')).type,'Unsorted','nothing is filed yet, because it is set to ask');
  T.ok(/suggestion/.test(await page.textContent('#foot')),'it says there is something to look at');
  T.ok(/The AI has 2 suggestions/.test(await page.textContent('#main')),'and the list says whose they are');

  T.section('A note a rule catches never reaches it');
  const n2=dev.ai.calls.length;
  await H.addNote(page,'idea for a thing that sorts itself');
  await sleep(2600);
  T.eq(dev.ai.calls.length,n2,'no request at all');
  T.eq((await H.note(page,'idea for a thing')).type,'Idea','the rule filed it for nothing');

  T.section('He can turn it off');
  await page.evaluate(()=>setAuto(false));
  const n3=dev.ai.calls.length;
  await H.addNote(page,'another unsorted thing entirely');
  await sleep(2600);
  T.eq(dev.ai.calls.length,n3,'with it off, nothing is sent');
  T.ok(await page.evaluate(()=>localStorage.getItem('notes-v1-aiauto')==='0'),'and it stays off on this phone');
  await page.evaluate(()=>setAuto(true)); await sleep(2600);
  T.eq(dev.ai.calls.length,n3+1,'turning it back on picks up what is waiting');

  T.section('It cannot run away with his money');
  await page.evaluate(()=>{ aiRunsThisHour=new Array(12).fill(Date.now()); });
  const n4=dev.ai.calls.length;
  await H.addNote(page,'one more note after a dozen runs');
  await sleep(2600);
  T.eq(dev.ai.calls.length,n4,'after twelve runs in an hour it stops reading on its own');
  T.ok(await page.evaluate(()=>unsortedPool().length>0),'the notes just wait, nothing is lost');
  await page.evaluate(()=>{ aiRunsThisHour=[]; });

  T.section('Offline, and when the key goes bad');
  await page.evaluate(()=>{ Object.defineProperty(navigator,'onLine',{value:false,configurable:true}); });
  const n5=dev.ai.calls.length;
  await page.evaluate(()=>aiNudge()); await sleep(2400);
  T.eq(dev.ai.calls.length,n5,'offline it does not try');
  await page.evaluate(()=>{ Object.defineProperty(navigator,'onLine',{value:true,configurable:true}); });
  dev.ai.fail={status:401,message:'invalid x-api-key'};
  await page.evaluate(()=>aiNudge()); await sleep(2800);
  T.eq(await page.evaluate(()=>aiAuto),false,'a refused key switches reading-on-its-own off instead of trying again and again');
  T.ok(/stopped/.test(await page.textContent('#foot')),'and says so');

  T.section('On “just do it” the note is simply sorted');
  dev.ai.fail=null;
  dev.ai.reply=answer('Memory');
  await page.evaluate(()=>{ setDial('auto'); setAuto(true); }); await sleep(3200);
  T.ok(await page.evaluate(()=>unsortedPool().length===0),'everything unsorted is filed');
  T.ok(await page.evaluate(()=>data.notes.filter(n=>n.typeBy==='ai').length>=2),'and marked as the AI’s work, not his');
  T.eq(dev.errors.filter(e=>!/401/.test(e)),[],'no page errors');
  console.log('\n'+T.pass+' passed, '+T.fail+' failed'); await b.close(); srv.close(); process.exit(T.fail?1:0);
 }catch(e){ console.log('THREW '+e.message.split('\n').slice(0,4).join(' | ')); process.exit(1); } })();
