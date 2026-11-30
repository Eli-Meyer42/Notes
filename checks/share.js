const {chromium,startServer,newDevice,T,H}=require('./harness');
(async()=>{ try{ const srv=await startServer(); const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});
  const dev=await newDevice(b), page=dev.page, files={};
  await dev.ctx.route('https://api.github.com/**',async r=>{ const q=r.request(), path=decodeURIComponent(q.url().split('/contents/')[1]);
    if(q.method()==='PUT'){ const body=JSON.parse(q.postData()); if(files[path]&&body.sha!==files[path].sha) return r.fulfill({status:409,body:'{}'}); files[path]={text:Buffer.from(body.content,'base64').toString('utf8'),sha:'s'+Math.random()}; return r.fulfill({status:201,contentType:'application/json',body:'{}'}); }
    if(!files[path]) return r.fulfill({status:404,body:'{}'});
    const raw=(q.headers()['accept']||'').includes('raw'); r.fulfill({status:200,contentType:'application/json',body:raw?files[path].text:JSON.stringify({sha:files[path].sha})}); });
  await H.open(page); await page.evaluate(()=>localStorage.setItem('shop-gh-1','tok')); await page.reload(); await H.open(page); await H.sleep(300);
  for(const t of ['fence needs paint','buy paint brushes','the gate latch is loose','call mom about sunday','random: xyz','Dentist appointment thursday\n3pm bring forms']) await H.addNote(page,t);
  await page.click('#nav button[data-id="orig"]'); await page.click('#main [data-act="freeze"]'); await page.click('#nav button[data-id="notes"]');
  await page.click('#gear'); await H.waitSheet(page,'sheet-set'); await page.click('#share-send'); await page.waitForFunction(()=>/^Sent 6 notes/.test(document.getElementById('share-state').textContent));
  const sent=JSON.parse(files['notes/share/notes.json'].text);
  T.ok(sent.notes.length===6&&sent.notes.every(n=>n.id&&n.text&&n.type&&n.updated)&&sent.rules.length===6&&sent.counts.originals===6,'Send notes writes a readable copy with every note, its type, the rules and the originals count');
  await page.evaluate(()=>{ document.getElementById('share-state').textContent=''; }); await page.click('#share-send');
  await page.waitForFunction(()=>/^Sent 6 notes/.test(document.getElementById('share-state').textContent)); T.ok(true,'sending again replaces the copy (no clash)');
  await H.close(page);
  const id=s=>sent.notes.find(n=>n.text.startsWith(s)).id, seen=(...xs)=>Object.fromEntries(xs.map(x=>[x,sent.notes.find(n=>n.id===x).updated]));
  const P={id:'r1',note:'First pass at the house notes.',items:[
    {id:'r1-1',kind:'combine',title:'One note for the fence and gate',why:'All three are about the same job.',sources:[id('fence'),id('buy paint'),id('the gate')],text:'Fence and gate\n- fence needs paint\n- buy paint brushes\n- the gate latch is loose',type:'To-do',labels:['Home'],seen:seen(id('fence'),id('buy paint'),id('the gate'))},
    {id:'r1-2',kind:'file',note:id('call mom'),type:'To-do',labels:['Family'],seen:seen(id('call mom'))},
    {id:'r1-3',kind:'rule',title:'Calls are to-dos',cond:'starts',words:['call'],type:'To-do',first:true},
    {id:'r1-4',kind:'trash',note:id('random'),why:'Looks like a test.'},
    {id:'r1-5',kind:'edit',note:id('Dentist'),text:'Thursday 3pm\nbring forms',type:'Appointment',drops:['Dentist appointment thursday']},
    {id:'r1-6',kind:'file',note:'nope',type:'Idea'}]};
  files['notes/share/proposals.json']={text:JSON.stringify(P),sha:'p1'};
  await page.click('#gear'); await H.waitSheet(page,'sheet-set'); await page.click('#share-check'); await H.waitSheet(page,'sheet-props');
  T.eq(await page.evaluate(()=>document.querySelectorAll('#props-list .prop').length),6,'Check for suggestions opens the list with all six');
  T.eq((await H.notes(page)).filter(n=>!n.trashed).length,6,'nothing has changed yet');
  T.ok(await page.evaluate(()=>{ const last=document.querySelectorAll('#props-list .prop')[5]; return /no longer exists/.test(last.textContent)&&!last.querySelector('[data-act="prop-yes"]'); }),'a suggestion about a note that is gone cannot be applied');
  await page.click('#props-list [data-act="prop-yes"][data-id="r1-1"]');
  let all=await H.notes(page), live=all.filter(n=>!n.trashed);
  const comb=live.find(n=>n.text.startsWith('Fence and gate'));
  T.ok(comb&&comb.type==='To-do'&&comb.labels.includes('Home')&&comb.by==='hand'&&live.length===4&&all.filter(n=>n.trashed).length===2,'Yes on combine: one note holds all three, filed and labelled; the other two go to the trash');
  T.ok((await page.textContent('#props-check')).startsWith('Nothing lost'),'and the nothing-lost check passes straight away');
  await page.click('#props-list [data-act="prop-no"][data-id="r1-4"]');
  T.ok(!(await H.note(page,'random')).trashed,'No leaves the note alone');
  await page.click('#props-all'); await page.click('#props-all');
  all=await H.notes(page);
  T.ok((await H.note(page,'call mom')).type==='To-do'&&(await H.note(page,'call mom')).labels[0]==='Family','Yes to all: the note is filed and labelled');
  T.eq(await page.evaluate(()=>{ const r=liveRules()[0]; return [r.cond,r.words.join(),typeById(r.type).name]; }),['starts','call','To-do'],'the rule is added at the top');
  T.ok((await H.note(page,'Thursday 3pm')).type==='Appointment'&&await page.evaluate(()=>liveTypes().some(t=>t.name==='Appointment')),'the rewrite is applied and its new type is created');
  T.ok((await page.textContent('#props-check')).startsWith('Nothing lost'),'a header dropped on purpose does not count as lost');
  T.eq(await page.evaluate(()=>document.querySelectorAll('#props-list .prop').length),1,'only the one that cannot be applied is left');
  await page.click('#props-list [data-act="prop-no"]'); await page.click('#props-done'); await H.waitSheet(page,null); await H.sleep(900);
  const back=JSON.parse(files['notes/share/notes.json'].text);
  T.ok(back.decided['r1-1']==='y'&&back.decided['r1-4']==='n'&&back.notes.some(n=>n.text.startsWith('Fence and gate'))&&back.missingText.length===0,'closing the list sends the result back: what was accepted, what was declined and the new notes');
  T.ok(!(await page.textContent('#main')).includes('Claude has'),'no banner once everything is decided');
  files['notes/share/proposals.json']={text:JSON.stringify({id:'r2',items:[{id:'r2-1',kind:'label',name:'Errands'}]}),sha:'p2'};
  await page.reload(); await H.open(page); await page.waitForFunction(()=>/Claude has 1 suggestion/.test(document.getElementById('main').textContent),null,{timeout:8000});
  T.ok(true,'a new round shows up as a banner on the main screen when the app opens');
  await page.click('#main [data-act="props"]'); await H.waitSheet(page,'sheet-props');
  T.eq(await page.evaluate(()=>document.querySelectorAll('#props-list .prop').length),1,'and earlier decisions are not asked again');
  await page.click('#props-list [data-act="prop-yes"]'); await H.close(page).catch(()=>{});
  // same change to several notes is one card with a tick each
  const S=JSON.parse(files['notes/share/notes.json'].text), nid=s=>S.notes.find(n=>n.text.startsWith(s)&&!n.trashed).id;
  await page.click('#nav button[data-id="notes"]').catch(()=>{});
  for(const t of ['Death completes a man - kaido','I put the ADD in daddy','Nip this in the butt','Saying\nBetter to feel pain than to feel nothing at all','Car\nSaved seat positions','Kitchen\nPop up sockets']) await H.addNote(page,t);
  const ids=await page.evaluate(()=>Object.fromEntries(data.notes.map(n=>[n.text.split('\n')[0],n.id])));
  files['notes/share/proposals.json']={text:JSON.stringify({id:'r3',items:[
    {id:'r3-1',kind:'file',note:ids['Death completes a man - kaido'],type:'Quote'},{id:'r3-2',kind:'file',note:ids['I put the ADD in daddy'],type:'Quote'},{id:'r3-3',kind:'file',note:ids['Nip this in the butt'],type:'Quote'},
    {id:'r3-4',kind:'edit',note:ids['Saying'],text:'Better to feel pain than to feel nothing at all',type:'Quote',drops:['Saying']},
    {id:'r3-5',kind:'combine',sources:[ids['Car'],ids['Kitchen']],text:'Life Quality\n\nCar\nSaved seat positions\n\nKitchen\nPop up sockets',type:'Wish list',labels:['Home']}]}),sha:'p3'};
  await page.click('#gear'); await H.waitSheet(page,'sheet-set'); await page.click('#share-check'); await H.waitSheet(page,'sheet-props');
  T.eq(await page.evaluate(()=>Array.from(document.querySelectorAll('#props-list .prop h4')).map(h=>h.textContent)),['File 3 notes as Quotea new type','Remove the header and file it as Quotea new type','Combine 2 notes into one and file it as Wish lista new type, label it Home'],'cards read as one plain sentence each, and the three identical filings are one card');
  await H.sleep(250); await page.screenshot({path:'shots/40-props.png',fullPage:false});
  await page.evaluate(()=>{ document.getElementById('sheet-props').scrollTop=700; }); await H.sleep(200); await page.screenshot({path:'shots/41-props.png'});
  await page.evaluate(()=>{ document.getElementById('sheet-props').scrollTop=0; });
  await page.click('#props-list .pk:has-text("Nip this") input'); await page.click('#props-list [data-act="grp-yes"]');
  T.ok((await H.note(page,'Death completes')).type==='Quote'&&(await H.note(page,'I put the ADD')).type==='Quote'&&(await H.note(page,'Nip this')).type==='Unsorted','Yes on a group files the ticked notes and leaves the unticked one');
  T.eq(await page.evaluate(()=>[data.decided['r3-1'],data.decided['r3-3']]),['y','n'],'and records which were which');
  T.ok(await page.evaluate(()=>document.querySelector('#props-list .pnote del').textContent==='Saying'&&!document.querySelector('#props-list .pnote ins')),'a header removal shows the note once, with the header struck through');
  T.eq(dev.errors.filter(e=>!/404|409/.test(e)),[],'zero page errors');
  console.log(T.pass+' passed, '+T.fail+' failed'); await b.close(); srv.close(); process.exit(T.fail?1:0);
 }catch(e){ console.log('THREW '+e.message.split('\n')[0]); process.exit(1); } })();
