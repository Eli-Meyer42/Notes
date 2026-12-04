// A walk through what he will actually do the first time, in pictures.
const {chromium,startServer,newDevice,H}=require('./harness');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{ const srv=await startServer(); const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});
  const dark=process.argv[2]==='dark', sfx=dark?'-dark':'';
  const dev=await newDevice(b,{context:{viewport:{width:384,height:860},colorScheme:dark?'dark':'light'}}), page=dev.page;
  const shot=n=>page.screenshot({path:'/home/claude/shots/walk-'+n+sfx+'.png'});
  await H.open(page);
  await page.evaluate(async()=>{
    aiKey='sk-ant-test0000'; await STORE.set(AI_KEY,aiKey); setAuto(false);
    ['Memory','Journal','Quote','Recipes','Story','App notes'].forEach(t=>addType(t));
    ['Mimi','Book'].forEach(l=>addLabel(l));
    const hand=(t,ty)=>{ const n=addNote(t,'typed',null); n.type=addType(ty).id; n.typeBy='hand'; n.rule=''; return n; };
    hand('Had a quiet moment with Mimi on the balcony after the baby went down. The light over the water was doing that thing it does in December.','Memory');
    hand('I realised that playing League when I am already tense makes it worse, not better.','Journal');
    hand('Dovid said the best time to plant a tree was twenty years ago, and the second best is now.','Quote');
    hand('Mum’s soup: chicken, carrots, celery, a lot of dill, four hours.','Recipes');
    const u=t=>{ const n=addNote(t,'voice',null); n.type=''; n.typeBy=''; };
    u('so the thing about the drive up north with the windows down and the whole of that album twice');
    u('need to call the plumber about the leak under the sink and book the car in before the trip');
    u('idea the notes app should know what i mean without me having to say it');
    u('what was that word mimi used for the light on the water at the end of the day');
    save(); draw();
  });
  await sleep(500); await shot('1-list');
  await page.evaluate(()=>{ openSettings(); show('sheet-set');
    document.querySelectorAll('#sheet-set details.grp').forEach(d=>{ d.open=d.querySelector('summary').textContent.startsWith('AI'); }); });
  await sleep(500);
  await page.evaluate(()=>{ const d=Array.from(document.querySelectorAll('#sheet-set details.grp')).find(x=>x.querySelector('summary').textContent.startsWith('AI')); d.scrollIntoView(); });
  await sleep(400); await shot('2-ai-settings');
  dev.ai.reply=JSON.stringify({d:[
    {n:1,type:'Memory',tidy:'So, the thing about the drive up north with the windows down, and the whole of that album twice.',why:'A moment, and the dictation ran it together.'},
    {n:2,type:'To-do',todos:['Call the plumber about the leak under the sink','Book the car in before the trip'],why:'Two jobs, so they go on the list.'},
    {n:3,type:'Idea',tidy:'Idea: the notes app should know what I mean without my having to say it.',labels:['Book'],why:'An idea about one of your apps.'},
    {n:4,ask:true,why:'It reads like a Question, but you also keep things Mimi said as Quotes.'}]});
  await page.evaluate(()=>document.getElementById('ai-sort').click());
  await page.waitForSelector('#sheet-props.on',{timeout:15000}); await sleep(700);
  await shot('3-review');
  await page.evaluate(()=>{ const s=document.getElementById('sheet-props'); s.scrollTop=s.scrollHeight; }); await sleep(400);
  await shot('4-review-end');
  await page.evaluate(()=>{ pendingProps().filter(i=>!propBlocked(i)&&i.ask!==true).forEach(i=>decideProp(i.id,true)); }); await sleep(700);
  await shot('5-after-yes');
  await page.evaluate(()=>{ closeSheets(); ui.tab=todoType().id; draw(); }); await sleep(500);
  await shot('6-todo');
  await page.evaluate(()=>{ ui.tab='changed'; draw(); }); await sleep(400);
  await shot('7-changed');
  await b.close(); srv.close(); process.exit(0); })();
