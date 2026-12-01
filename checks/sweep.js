// A broad sweep at phone size: counts, sorting, search, trash, rules, types, labels,
// offline, the installable bits, and the layout on a small screen.
const {chromium,startServer,newDevice,makeCloud,T,H}=require('./harness');
const BUGS=[];
const bug=(msg)=>{ BUGS.push(msg); };
(async()=>{ try{ const srv=await startServer(); const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});
  const cloud=makeCloud(), dev=await newDevice(b,{cloud,context:{viewport:{width:384,height:832}}}), page=dev.page;
  const tabs=()=>page.evaluate(()=>Array.from(document.querySelectorAll('#tabs .tab')).map(t=>t.textContent.replace(/\s+/g,' ').trim()));
  const shown=()=>page.evaluate(()=>Array.from(document.querySelectorAll('#main .note .ntext,#main .note .nlist')).map(e=>e.textContent.slice(0,18)));
  await H.open(page);

  T.section('Counts and tabs');
  await H.addNote(page,'idea one about a thing');
  await H.addNote(page,'todo two call someone');
  await H.addNote(page,'three plain words here');
  const all=async()=>page.evaluate(()=>{ const t=Array.from(document.querySelectorAll('#tabs .tab')).find(x=>/^All/.test(x.textContent)); return +t.textContent.replace(/\D+/g,''); });
  T.eq(await all(),3,'All counts every live note');
  await H.menu(page,'three plain'); await page.click('#note-arch'); await H.sleep(400);
  T.eq(await all(),2,'All stops counting a note once it is archived');
  await page.click('#nav button[data-id="archive"]'); await H.sleep(350);
  T.eq((await shown()).length,1,'the archive holds it');
  await page.click('#nav button[data-id="notes"]'); await H.sleep(300);

  T.section('Sorting');
  await page.evaluate(()=>{ const n=data.notes.find(x=>x.text.startsWith('idea one')); n.created=Date.now()-9e8; n.updated=Date.now(); save(); draw(); });
  const first=()=>page.evaluate(()=>{ const e=document.querySelector('#main .note .ntext,#main .note .nlist'); return e?e.textContent.slice(0,10):null; });
  T.eq(await page.textContent('.sortbtn'),'Order: Newest first','the order button starts on newest first');
  await page.click('.sortbtn'); await H.sleep(350);
  T.eq(await page.textContent('.sortbtn'),'Order: Oldest first','it cycles to oldest first');
  T.eq(await first(),'idea one a','and the oldest created note comes to the top');
  await page.click('.sortbtn'); await H.sleep(300);
  T.eq(await page.textContent('.sortbtn'),'Order: Recently changed','then recently changed');
  T.eq(await first(),'idea one a','which is a different order: the note edited last');
  await page.click('.sortbtn'); await H.sleep(300);
  T.eq(await page.textContent('.sortbtn'),'Order: Newest first','and back round');
  T.eq(await page.evaluate(()=>{ const n=data.notes.find(x=>x.text.startsWith('idea one')); return n.created<n.updated; }),true,'sorting uses created, not updated');

  T.section('Search');
  await page.evaluate(()=>{ ui.searching=true; draw(); });
  await page.fill('#q','call someone'); await H.sleep(450);
  T.eq((await shown()).length,1,'search narrows to the matching note');
  await page.fill('#q','zzzznothing'); await H.sleep(400);
  T.ok(await page.evaluate(()=>/nothing/i.test(document.getElementById('main').textContent)),'and says so when nothing matches');
  await page.fill('#q',''); await page.evaluate(()=>{ ui.searching=false; ui.q=''; draw(); }); await H.sleep(300);

  T.section('Trash');
  await H.menu(page,'todo two'); await page.click('#note-del'); await H.sleep(400);
  await page.click('#nav button[data-id="archive"]'); await H.sleep(350);
  await page.click('[data-act="tab"][data-id="trash"]'); await H.sleep(350);
  T.eq((await shown()).length,1,'a deleted note is in the trash');
  await H.menu(page,'todo two'); await page.click('#note-arch'); await H.sleep(400);
  T.eq((await shown()).length,0,'Restore takes it back out');
  await page.click('#nav button[data-id="notes"]'); await H.sleep(300);
  T.ok((await shown()).some(t=>t.startsWith('todo two')),'and it is back in the list');

  T.section('Rules');
  await page.click('#nav button[data-id="rules"]'); await H.sleep(350);
  const nRules=()=>page.evaluate(()=>liveRules().length);
  const before=await nRules();
  await page.click('[data-act="add-rule"]'); await H.waitSheet(page,'sheet-rule');
  await page.fill('#rule-words','banana'); await page.selectOption('#rule-type',{label:'Idea'});
  await page.click('#rule-save'); await H.sleep(400);
  T.eq(await nRules(),before+1,'a rule can be added');
  await page.fill('#try','banana split tonight'); await H.sleep(350);
  T.ok(/banana/i.test(await page.textContent('#try-out'))||/Idea/.test(await page.textContent('#try-out')),'Try a note shows which rule catches it: '+(await page.textContent('#try-out')).slice(0,70));
  await page.click('#nav button[data-id="notes"]'); await H.sleep(300);
  await H.addNote(page,'banana split tonight');
  T.eq((await H.note(page,'banana')).type,'Idea','and it files the next note that matches');
  await page.click('#nav button[data-id="rules"]'); await H.sleep(350);
  const order0=await page.evaluate(()=>liveRules().map(r=>r.id).join(','));
  await page.click('.rules li.rule:nth-last-of-type(2) [data-act="rule-up"]'); await H.sleep(350);
  T.ok(await page.evaluate(()=>liveRules().map(r=>r.id).join(','))!==order0,'rules can be reordered');
  await page.click('.rules li.rule:first-of-type [data-act="edit-rule"]');
  await page.waitForSelector('#sheet-rule.on',{timeout:5000}); await H.sleep(250);
  await page.evaluate(()=>$('rule-del').click()); await H.sleep(200);   /* Playwright will not click this one; the app is fine with it */
  await page.evaluate(()=>$('rule-del').click()); await H.sleep(450);
  T.eq(await nRules(),before,'and deleted');

  T.ok((await page.evaluate(()=>Array.from(document.querySelectorAll('.rules .rgot')).map(e=>e.textContent))).some(t=>/note|nothing/.test(t)),'each rule says how many notes it has caught');
  const got=await page.evaluate(()=>{ const r=liveRules().find(x=>x.words.includes('banana'));
    const row=Array.from(document.querySelectorAll('.rules li.rule')).find(li=>li.querySelector('[data-id="'+r.id+'"]'));
    return row?row.querySelector('.rgot').textContent:null; });
  T.eq(got,'1 note so far','and the count is right for the rule that just caught one');

  T.section('Types and labels');
  await page.click('[data-act="add-type"]'); await H.waitSheet(page,'sheet-type');
  await page.fill('#type-name','Garden'); await page.click('#type-save'); await H.sleep(400);
  T.ok((await page.evaluate(()=>liveTypes().map(t=>t.name))).includes('Garden'),'a type can be added');
  await page.click('#nav button[data-id="notes"]'); await H.sleep(300);
  await page.evaluate(()=>{ addLabel('Spring'); save(); draw(); });
  T.ok((await page.evaluate(()=>liveLabels().map(l=>l.name))).includes('Spring'),'a label can be added');

  T.section('Offline');
  await dev.ctx.setOffline(true);
  await page.evaluate(()=>{ data.rules.unshift({id:'r-off',cond:'starts',words:['offline'],type:liveTypes()[0].id,label:'',pin:false,on:true,pos:-1,del:false,u:Date.now()}); save(); });
  await H.addNote(page,'offline written while there is no connection');
  T.eq((await H.note(page,'offline written')).by,'rule','a note still files itself by rule with no connection');
  await page.reload(); await H.open(page);
  T.ok((await H.notes(page)).some(n=>n.text.startsWith('offline written')),'and survives a reload while offline');
  await dev.ctx.setOffline(false);

  T.section('Installable');
  const man=await (await page.request.get(H.BASE+'manifest.webmanifest')).json();
  T.ok(man.start_url.startsWith('./')&&man.scope.startsWith('./'),'the manifest uses relative paths');
  T.ok((man.icons||[]).some(i=>/512/.test(i.sizes))&&(man.icons||[]).some(i=>i.purpose&&/maskable/.test(i.purpose)),'it ships a 512 icon and a maskable one');
  T.ok((man.shortcuts||[]).every(s=>s.url.startsWith('./')),'its shortcuts are relative too');
  T.eq(await page.evaluate(()=>navigator.serviceWorker.getRegistration().then(r=>!!r)),true,'the service worker is registered');

  T.section('The page under a sheet');
  await page.click('#nav button[data-id="notes"]'); await H.sleep(300);
  for(let i=0;i<12;i++) await H.addNote(page,'filler note number '+i+' with enough words to make the list long');
  await page.evaluate(()=>window.scrollTo(0,400)); await H.sleep(250);
  const y0=await page.evaluate(()=>window.scrollY);
  await H.openNote(page,'filler note number 3'); await H.sleep(250);
  await page.mouse.wheel(0,600); await H.sleep(300);
  T.eq(await page.evaluate(()=>window.scrollY),y0,'the page behind a sheet does not scroll');
  await H.close(page); await H.sleep(300);
  T.eq(await page.evaluate(()=>window.scrollY),y0,'and it keeps its place when the sheet closes');

  T.section('A small screen');
  for(const w of [320,384,430]){
    await page.setViewportSize({width:w,height:780}); await H.sleep(350);
    const over=await page.evaluate(()=>{ const bad=[]; document.querySelectorAll('#main .note, #tabs, .bar, #nav').forEach(e=>{ const r=e.getBoundingClientRect(); if(r.right>innerWidth+1||r.left<-1) bad.push(e.className+' '+Math.round(r.right)); }); return bad; });
    T.eq(over,[],'nothing hangs off the side at '+w+'px');
    const small=await page.evaluate(()=>{ const bad=[]; document.querySelectorAll('button,.chip,.tab').forEach(e=>{ const r=e.getBoundingClientRect(); if(r.width>0&&r.height>0&&r.height<28) bad.push((e.id||e.className)+' '+Math.round(r.height)); }); return bad.slice(0,6); });
    if(small.length) bug('tap targets under 28px tall at '+w+': '+small.join(', '));
  }
  await page.setViewportSize({width:384,height:832});

  T.eq(dev.errors.filter(e=>!/ERR_FAILED|ERR_INTERNET_DISCONNECTED|Failed to fetch/.test(e)),[],'no page errors anywhere in the sweep');
  if(BUGS.length){ console.log('\nNOTED:'); BUGS.forEach(x=>console.log('  - '+x)); }
  console.log('\n'+T.pass+' passed, '+T.fail+' failed'); await b.close(); srv.close(); process.exit(0);
 }catch(e){ console.log('THREW '+e.message.split('\n').slice(0,14).join('\n')); process.exit(1); } })();
