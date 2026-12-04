// The To-do tab as a list you work through.
const {chromium,startServer,newDevice,makeCloud,T,H}=require('./harness');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{ try{ const srv=await startServer(); const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});
  const dev=await newDevice(b,{context:{viewport:{width:384,height:832}}}), page=dev.page; page.__folded=true;
  const toTab=async()=>{ await page.evaluate(()=>{ const t=todoType(); ui.tab=t.id; draw(); }); await sleep(250); };
  const rows=()=>page.evaluate(()=>Array.from(document.querySelectorAll('.td')).map(d=>({
    text:d.querySelector('.tdtext').textContent,meta:d.querySelector('.tdmeta').textContent,done:d.classList.contains('done'),pin:d.classList.contains('pin')})));
  await H.open(page);

  T.section('Adding one without opening anything');
  await toTab();
  T.ok(await page.evaluate(()=>!!document.getElementById('td-new')),'there is a box at the top to add one');
  T.ok(/Nothing to do/.test(await page.textContent('#main')),'and it says so when there is nothing');
  await page.fill('#td-new','Call the plumber about the leak'); await page.click('#tdadd button'); await sleep(350);
  await page.fill('#td-new','Book the car in for a service'); await page.click('#tdadd button'); await sleep(350);
  T.eq((await rows()).map(r=>r.text),['Call the plumber about the leak','Book the car in for a service'],'two to-dos, oldest first, so the one waiting longest nags first');
  T.eq(await page.evaluate(()=>H2=data.notes.filter(n=>lc(typeName(n))==='to-do').length),2,'both are real notes of his To-do type');
  T.eq(await page.evaluate(()=>document.getElementById('td-new').value),'','the box clears itself for the next one');
  T.ok(/2 things to do/.test(await page.textContent('#main')),'the heading counts them');

  T.section('Ticking one off');
  await page.click('.td:has-text("Call the plumber") .tdtick'); await sleep(400);
  const after=await rows();
  T.eq(after.filter(r=>!r.done).map(r=>r.text),['Book the car in for a service'],'the ticked one leaves the list');
  T.ok(/1 done/.test(await page.textContent('#main')),'and is counted under done');
  T.ok(await page.evaluate(()=>{ const n=data.notes.find(x=>x.text.startsWith('Call the plumber')); return !!n.done&&!n.archived&&!n.trashed; }),'it is marked done, not deleted and not archived');
  T.ok(/Undo/.test(await page.textContent('#foot')),'with an undo offered');
  await page.click('#foot-act'); await sleep(400);
  T.eq((await rows()).filter(r=>!r.done).length,2,'undo puts it back on the list');
  await page.click('.td:has-text("Call the plumber") .tdtick'); await sleep(400);
  await page.evaluate(()=>flash(''));

  T.section('The tab count is what is left to do');
  const count=await page.evaluate(()=>{ const t=todoType(); const el=Array.from(document.querySelectorAll('#tabs .tab')).find(x=>x.dataset.id===t.id); return el.querySelector('i').textContent; });
  T.eq(count,'1','the To-do tab shows 1, not 2, because one is done');

  T.section('Clearing the done ones away');
  await page.evaluate(()=>{ document.querySelector('.tddone').open=true; }); await sleep(200);
  await page.click('[data-act="todo-clear"]'); await sleep(450);
  T.ok(await page.evaluate(()=>{ const n=data.notes.find(x=>x.text.startsWith('Call the plumber')); return n.archived&&!!n.done; }),'done ones move to the archive, still marked done');
  T.ok(!/1 done/.test(await page.textContent('#main')),'and leave the list');
  await page.click('#foot-act'); await sleep(400);
  T.ok(await page.evaluate(()=>{ const n=data.notes.find(x=>x.text.startsWith('Call the plumber')); return !n.archived; }),'undo brings them back');

  T.section('A to-do with tick lines works as its own small list');
  await page.evaluate(()=>{ const n=addNote('Before the trip\n- [ ] passports\n- [ ] charger\n- [x] sun cream','typed',todoType().id); save(); draw(); }); await sleep(300);
  const sub=await page.evaluate(()=>Array.from(document.querySelectorAll('.td:has(.tdsub) .tdline')).map(l=>({t:l.textContent.trim(),on:l.classList.contains('on')})));
  T.eq(sub.map(s=>s.t),['passports','charger','sun cream'],'its lines show under it');
  T.eq(sub.map(s=>s.on),[false,false,true],'with the one already ticked shown as ticked');
  T.eq(await page.evaluate(()=>document.querySelector('.td:has(.tdsub) .tdtext').textContent),'Before the trip','and the first line is its name');
  await page.click('.td:has(.tdsub) .tdline:has-text("passports")'); await sleep(400);
  T.ok(await page.evaluate(()=>data.notes.find(n=>n.text.startsWith('Before the trip')).text.includes('- [x] passports')),'ticking a line ticks it in the note itself');

  T.section('Pinned to-dos come first and the rest stays readable');
  await page.evaluate(()=>{ const n=data.notes.find(x=>x.text.startsWith('Book the car')); n.pinned=true; save(); draw(); }); await sleep(300);
  const ord=await rows();
  T.eq(ord[0].text,'Book the car in for a service','the pinned one is at the top');
  T.ok(ord[0].pin&&/Pinned/.test(ord[0].meta),'and says so');
  T.ok(/added today/.test(ord[0].meta),'each line says how long it has been waiting');

  T.section('Tapping the words opens the note');
  await page.click('.td:has-text("Before the trip") .tdbody'); await sleep(450);
  T.eq(await H.sheet(page),'sheet-note','the note opens');
  await page.evaluate(()=>closeSheets()); await sleep(250);

  T.section('One dictation with two jobs in it becomes two to-dos');
  await page.evaluate(async()=>{ aiKey='sk-ant-test0000'; await STORE.set(AI_KEY,aiKey); setAuto(false); setDial('auto'); });
  dev.ai.reply=JSON.stringify({d:[{n:1,type:'To-do',
    todos:['Call the plumber about the leak under the sink','Book the car in before the trip'],
    why:'Two separate jobs.'}]});
  await page.evaluate(()=>{ const n=addNote('need to call the plumber about the leak under the sink and book the car in before the trip','voice',null);
    n.type=''; n.typeBy=''; save(); return aiRun([n],'two jobs'); });
  await sleep(900); await toTab();
  const two=(await rows()).map(r=>r.text);
  T.ok(two.includes('Call the plumber about the leak under the sink'),'the first job is its own to-do');
  T.ok(two.includes('Book the car in before the trip'),'and so is the second');
  T.ok(!two.some(t=>/plumber.*book the car/.test(t)),'the run-on dictation is not left as one to-do with both in it');
  await page.evaluate(()=>setDial('ask'));

  T.section('A to-do the AI pulled out of a note says where it came from');
  await page.evaluate(()=>{ const src=addNote('long journal entry about the week','typed',addType('Journal').id);
    const n=addNote('Ring the dentist back','typed',todoType().id); n.from=src.id; n.typeBy='ai'; save(); draw(); }); await sleep(300);
  T.ok(/from a journal note/.test((await rows()).find(r=>/dentist/.test(r.text)).meta),'the line says which note it came out of');
  T.eq(dev.errors,[],'no page errors');
  console.log('\n'+T.pass+' passed, '+T.fail+' failed'); await b.close(); srv.close(); process.exit(T.fail?1:0);
 }catch(e){ console.log('THREW '+e.message.split('\n').slice(0,4).join(' | ')); process.exit(1); } })();
