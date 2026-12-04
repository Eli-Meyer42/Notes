// Combining notes: by hand from the hold menu, and the AI's own suggestion.
const {chromium,startServer,newDevice,T,H}=require('./harness');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{ try{ const srv=await startServer(); const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});
  const dev=await newDevice(b,{context:{viewport:{width:384,height:832}}}), page=dev.page; page.__folded=true;
  const seed=(t,ty,age)=>page.evaluate(([x,y,a])=>{ const n=addNote(x,'typed',y?addType(y).id:null);
    if(a){ n.created-=a; } save(); draw(); return n.id; },[t,ty||'',age||0]);
  const hold=id=>page.evaluate(i=>openMenu(i),id);
  await H.open(page);

  T.section('Picking the note it belongs with');
  const trip=await seed('Packing for the trip: passports and the charger','List',6*86400000);
  await seed('Some completely unrelated thought about the weather','Thought',5*86400000);
  const more=await seed('Also for the trip, remember the passports and sun cream','Unsorted',0);
  await hold(more); await sleep(300);
  T.ok(await page.evaluate(()=>!document.getElementById('menu-comb').hidden),'the hold menu offers Combine with…');
  await page.click('#menu-comb'); await page.waitForSelector('#sheet-comb.on',{timeout:5000}); await sleep(300);
  const cands=await page.evaluate(()=>Array.from(document.querySelectorAll('.combrow')).map(r=>({t:r.querySelector('.combtext').textContent.slice(0,22),near:r.classList.contains('near')})));
  T.eq(cands.length,2,'it lists the other notes');
  T.eq(cands[0].t.startsWith('Packing for the trip'),true,'the one that shares words comes first');
  T.ok(cands[0].near&&!cands[1].near,'and is marked as looking related');
  T.ok(/Also for the trip/.test(await page.textContent('#comb-what')),'the sheet says which note is being combined');
  await page.fill('#comb-q','weather'); await sleep(250);
  T.eq(await page.evaluate(()=>document.querySelectorAll('.combrow').length),1,'the box narrows the list');
  await page.fill('#comb-q',''); await sleep(250);

  T.section('What combining does');
  await page.click('.combrow'); await sleep(450);
  const kept=await H.note(page,'Packing for the trip');
  T.ok(/passports and the charger\n\nAlso for the trip/.test(kept.text),'the older note keeps its place and the newer words go on the end');
  T.eq(kept.type,'List','and it keeps its own type');
  T.eq(await page.evaluate(i=>noteById(i).trashed,more),true,'the note that went in is in the trash, not gone');
  T.eq(await H.sheet(page),null,'the sheet closes');
  T.ok(/Combined/.test(await page.textContent('#foot')),'it says what happened');
  await page.click('#foot-act'); await sleep(400);
  T.eq((await H.note(page,'Packing for the trip')).text,'Packing for the trip: passports and the charger','undo puts the first note back as it was');
  T.eq(await page.evaluate(i=>noteById(i).trashed,more),false,'and takes the other out of the trash');

  T.section('A finished draft says it was connected');
  const home=await seed('The piece about the balcony','Story',3*86400000);
  const d=await seed('and then the part I never finished about the light','Draft',0);
  await hold(d); await sleep(250); await page.click('#menu-comb'); await sleep(400);
  await page.click('.combrow:has-text("balcony")'); await sleep(450);
  T.ok(/Continued from a draft:\nand then the part/.test((await H.note(page,'The piece about')).text),'the draft goes in under a line saying where it came from');

  T.section('The AI suggesting the same thing');
  await page.evaluate(async()=>{ aiKey='sk-ant-test0000'; await STORE.set(AI_KEY,aiKey); aiPaint(); });
  const base=await seed('Everything about the kitchen refit','Idea',2*86400000);
  await seed('more on the kitchen refit, the tiles and the sink',null,0);
  dev.ai.reply=b=>{ const txt=b.messages[0].content[1].text;
    const m=txt.match(/could belong with: \[([^\]]+)\]/);
    return JSON.stringify({d:[{n:1,combine:m?m[1]:'',why:'Both are about the kitchen refit.'}]}); };
  await page.evaluate(()=>{ closeSheets(); openSettings(); show('sheet-set'); });
  await sleep(300);
  await page.evaluate(()=>document.getElementById('ai-sort').click());
  await page.waitForSelector('#sheet-props.on',{timeout:15000}); await sleep(400);
  T.ok(/Combine 2 notes into one/.test(await page.textContent('#sheet-props')),'it comes back as a combine suggestion');
  T.ok(/kitchen refit/.test(await page.textContent('.prop .pwhy')),'with its reason');
  await page.click('.prop [data-act="prop-yes"]'); await sleep(500);
  T.ok(/the tiles and the sink/.test((await H.note(page,'Everything about the kitchen')).text),'saying yes merges them');
  T.ok(await page.evaluate(()=>{ const n=data.notes.find(x=>x.text.startsWith('more on the kitchen')); return n.trashed; }),'and the note that went in is in the trash');
  T.eq(await page.evaluate(i=>noteById(i).type===addType('Idea').id,base),true,'the note that stays keeps its type');

  T.section('It never combines a note with itself or with something gone');
  T.ok(await page.evaluate(()=>{ const n=data.notes.find(x=>!x.trashed); combFrom=n.id; return !combCandidates().some(c=>c.n.id===n.id); }),'a note is never offered as a match for itself');
  T.ok(await page.evaluate(()=>!combCandidates().some(c=>c.n.trashed)),'and trashed notes are never offered');
  T.eq(dev.errors.filter(e=>!/401/.test(e)),[],'no page errors');
  console.log('\n'+T.pass+' passed, '+T.fail+' failed'); await b.close(); srv.close(); process.exit(T.fail?1:0);
 }catch(e){ console.log('THREW '+e.message.split('\n').slice(0,4).join(' | ')); process.exit(1); } })();
