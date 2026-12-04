// A rehearsal at his size: thirteen types, a hundred and twenty notes, several batches.
const {chromium,startServer,newDevice,T,H}=require('./harness');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{ try{ const srv=await startServer(); const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});
  const dev=await newDevice(b,{context:{viewport:{width:384,height:832}}}), page=dev.page; page.__folded=true;
  await H.open(page);
  await page.evaluate(async()=>{ aiKey='sk-ant-test0000'; await STORE.set(AI_KEY,aiKey); setAuto(false); aiPaint(); });

  T.section('A store the size of his');
  await page.evaluate(()=>{
    const types=['Memory','Journal','Quote','Wish list','Story','Recipes','Idea','To-do','List','Link','Question','Draft','App notes'];
    types.forEach(t=>addType(t));
    ['Mimi','Book','Apps'].forEach(l=>addLabel(l));
    const bits=['the balcony at night','the drive up north','what Dovid said at dinner','the kitchen refit',
      'a thing for the shopping app','the light over the water','the baby laughing at the fan','the week that got away from me'];
    for(let i=0;i<90;i++){
      const t=types[i%types.length];
      const n=addNote('Something about '+bits[i%bits.length]+', number '+i+', written out at some length so it reads like a real note of his.','typed',null);
      n.type=addType(t).id; n.typeBy='hand'; n.rule='';
    }
    for(let i=0;i<30;i++) addNote('an unsorted one, number '+i+', about '+bits[i%bits.length]+' and nothing a rule would catch','typed',null);
    save(); draw();
  });
  T.eq(await page.evaluate(()=>liveTypes().length),14,'his thirteen types, five of which the app already had, so fourteen in all');
  T.eq(await page.evaluate(()=>unsortedPool().length),30,'thirty notes no rule catches');

  T.section('The brief stays about a page');
  const brief=await page.evaluate(()=>buildBrief());
  T.ok(brief.length<6000,'the whole brief is '+brief.length+' characters, about '+Math.round(brief.length/4)+' tokens');
  T.eq((brief.match(/^  example: /gm)||[]).length<=19*3,true,'at most three examples a type');
  T.ok(!/sk-ant|ghp_|passphrase/i.test(brief),'with nothing private in it');
  T.ok(await page.evaluate(()=>{ const t=liveTypes().find(x=>x.name==='Memory'); return buildBrief().includes(t.name); }),'and every type named');

  T.section('Thirty notes go in two requests, not thirty');
  dev.ai.reply=b=>{ const n=(b.messages[0].content[1].text.match(/^Note \d+/gm)||[]).length;
    return JSON.stringify({d:Array.from({length:n},(_,i)=>({n:i+1,type:'Memory',why:'It reads like one of his moments.'}))}); };
  const t0=Date.now();
  const r=await page.evaluate(()=>aiRun(unsortedPool(),'rehearsal'));
  const took=Date.now()-t0;
  T.eq(dev.ai.calls.length,2,'two requests for thirty notes, twenty then ten');
  T.eq(r.asked,30,'thirty suggestions come back');
  T.ok(took<20000,'and it took '+(took/1000).toFixed(1)+' seconds against the stand-in');
  const sizes=dev.ai.calls.map(c=>JSON.stringify(c.body).length);
  T.ok(sizes.every(s=>s<80000),'each request is a sensible size: '+sizes.map(s=>Math.round(s/1000)+'k').join(', '));
  T.ok(dev.ai.calls.every(c=>c.body.system[0].cache_control&&c.body.messages[0].content[0].cache_control),'both carry the cache marks, so the brief is paid for once');
  T.ok(dev.ai.calls.every(c=>c.body.messages[0].content[0].text===brief),'and both carry exactly the same brief, which is what makes caching work');

  T.section('One batch going wrong does not throw away the others');
  await page.evaluate(()=>{ aiPending().forEach(i=>{ data.decided[i.id]='n'; }); aiProps=[]; aiPropsSave();
    data.notes.filter(n=>n.typeBy==='ai').forEach(n=>{ n.type=''; n.typeBy=''; });
    for(let i=0;i<25;i++) addNote('a second round, number '+i+', that no rule would catch either','typed',null);
    save(); });
  let turn=0;
  dev.ai.reply=b=>{ turn++; if(turn===2) return 'the model wandered off and wrote prose';
    const n=(b.messages[0].content[1].text.match(/^Note \d+/gm)||[]).length;
    return JSON.stringify({d:Array.from({length:n},(_,i)=>({n:i+1,type:'Idea',why:'Something to build.'}))}); };
  const part=await page.evaluate(()=>aiRun(unsortedPool(),'half broken'));
  T.ok(part.asked>=20,'the batches that worked still came back: '+part.asked+' suggestions');
  T.ok(part.trouble,'and it says what went wrong with the other one: “'+part.trouble+'”');
  T.eq(await page.evaluate(()=>aiPending().length),part.asked,'all of them are saved, not just the last batch');
  T.ok(await page.evaluate(()=>/did not go through/.test(aiLast)),'the line in Settings says some of it did not go through');
  await page.evaluate(()=>{ aiPending().forEach(i=>{ data.decided[i.id]='n'; }); aiProps=[]; aiPropsSave();
    data.notes.filter(n=>/second round|unsorted one/.test(n.text)).forEach(n=>{ n.trashed=true; }); save(); });
  dev.ai.reply=b=>{ const n=(b.messages[0].content[1].text.match(/^Note \d+/gm)||[]).length;
    return JSON.stringify({d:Array.from({length:n},(_,i)=>({n:i+1,type:'Memory',why:'It reads like one of his moments.'}))}); };

  T.section('What it would cost');
  const m=await page.evaluate(()=>({...aiMeter,word:aiMeterWord()}));
  T.ok(m.calls>=2,'the meter counted every request');
  T.ok(m.notes>=30,'and every note it actually read');
  T.ok(/notes read in .* requests this month/.test(m.word),'Settings would say: “'+m.word+'”');

  T.section('Saying yes to the lot');
  await page.evaluate(()=>{ data.notes.filter(n=>n.trashed&&/unsorted one/.test(n.text)).forEach(n=>{ n.trashed=false; }); save(); });
  await page.evaluate(()=>aiRun(unsortedPool(),'again'));
  await page.evaluate(()=>openProps()); await sleep(600);
  const shown=await page.evaluate(()=>document.querySelectorAll('.prop').length);
  T.eq(shown,1,'thirty notes filed the same way are one card with a tick each, not thirty cards');
  T.eq(await page.evaluate(()=>document.querySelectorAll('.prop .pk').length),30,'with all thirty notes listed inside it');
  T.eq(await page.evaluate(()=>document.querySelectorAll('.prop .pwhy.one').length),30,'and a reason beside each one');
  T.ok(/Yes to 30/.test(await page.textContent('#props-list')),'and one button to take the lot');
  await page.evaluate(()=>{ const l=pendingProps().filter(i=>!propBlocked(i)); l.forEach(i=>{ try{ aiApply(i); }catch(e){} }); save(); draw(); });
  await sleep(600);
  T.eq(await page.evaluate(()=>unsortedPool().length),0,'nothing is left unsorted');
  T.eq(await page.evaluate(()=>data.notes.filter(n=>n.typeBy==='ai').length),30,'all thirty are marked as the AI’s work');
  T.eq(await page.evaluate(()=>data.notes.filter(n=>n.typeBy==='hand').length),90,'and his own ninety are untouched');
  T.ok(await page.evaluate(()=>{ const t=liveTypes().find(x=>x.name==='Memory'); return exPool(t).every(n=>n.typeBy==='hand'); }),'the examples in the brief are still only ever his own filing');

  T.section('And it still draws quickly');
  const draws=await page.evaluate(()=>{ const t=performance.now(); for(let i=0;i<5;i++){ ui.tab='all'; draw(); } return Math.round((performance.now()-t)/5); });
  T.ok(draws<400,'the full list of 120 notes draws in '+draws+'ms');
  const tdraw=await page.evaluate(()=>{ ui.tab=todoType().id; const t=performance.now(); for(let i=0;i<5;i++) draw(); return Math.round((performance.now()-t)/5); });
  T.ok(tdraw<300,'and the to-do list in '+tdraw+'ms');
  T.eq(dev.errors.filter(e=>!/401/.test(e)),[],'no page errors');
  console.log('\n'+T.pass+' passed, '+T.fail+' failed'); await b.close(); srv.close(); process.exit(T.fail?1:0);
 }catch(e){ console.log('THREW '+e.message.split('\n').slice(0,4).join(' | ')); process.exit(1); } })();
