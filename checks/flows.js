// Drives the real app flows on a phone-sized screen, served from /Notes/ like GitHub Pages.
const {chromium,startServer,newDevice,T,H}=require('./harness');
(async()=>{
  const srv=await startServer();
  const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome'});
  const dev=await newDevice(browser), page=dev.page;
  H.openNote=async(pg,start)=>{ await pg.click('#main .note:has-text("'+start+'") .ntab'); await H.waitSheet(pg,'sheet-note'); };
  try{
    T.section('First load');
    await H.open(page);
    T.eq(await page.title(),'Notes','page title is Notes');
    T.eq(await page.evaluate(()=>Array.from(document.querySelectorAll('#tabs .tab')).map(t=>t.textContent.replace(/\d+$/,''))),['All','Unsorted','Idea','To-do','List','Link','Question','Thought'],'tabs: All, Unsorted, then the six starter types');
    T.ok((await page.textContent('#main')).includes('No notes yet'),'empty state invites a first note');
    const stamp=await page.textContent('#build'), inCode=await page.evaluate(()=>APP.build);
    T.ok(/^Build \d+ · \d{1,2} [A-Z][a-z]{2} \d{4}$/.test(stamp)&&stamp===inCode,'build stamp is shaped right and matches the code',stamp);
    T.eq(await page.evaluate(()=>liveRules().length),6,'six starter rules');

    T.section('Capture and rules');
    await page.click('#fab'); await H.waitSheet(page,'sheet-new');
    T.ok(await page.evaluate(()=>document.activeElement.id==='new-text'),'new note box is focused');
    await page.fill('#new-text','idea build a notes app');
    T.eq(await page.textContent('#new-stamp'),'Idea','live stamp shows Idea while typing');
    T.eq(await page.textContent('#new-why'),'Rule 1: starts with “idea” or “app idea”.','stamp explains which rule matched');
    await page.fill('#new-text','ideal weather today');
    T.eq(await page.textContent('#new-stamp'),'Unsorted','"ideal" does not trip the "idea" rule');
    await page.fill('#new-text','idea build a notes app');
    await page.click('#new-save'); await H.waitSheet(page,null);
    T.eq(await H.toast(page),'Saved as Idea.','toast confirms where it was filed');
    T.eq(await H.cards(page),[{tab:'Idea',text:'idea build a notes app'}],'card shows under an Idea tab, text verbatim with the trigger word');

    const samples=[
      ['todo call the bank','To-do'],['Remind me to renew the passport','To-do'],['To do: fix the gate','To-do'],
      ['ideal weather today','Unsorted'],['- milk\n- eggs\n- bread','List'],['see https://example.com/page for specs','Link'],
      ['Thought: rules first, AI later','Thought'],['question why is the sky blue','Question'],['random musing about lunch','Unsorted'],
      ['App idea — voice capture from the lock screen','Idea'],['1. first\n2. second','List'],['www.wikipedia.org','Link'],
      ['todo\n- buy tape\n- label boxes','To-do'],['  Idea with leading spaces  ','Idea'],['don’t forget this is unsorted','Unsorted']
    ];
    for(const [text] of samples) await H.addNote(page,text);
    let all=await H.notes(page);
    for(const [text,want] of samples){ const n=all.find(x=>x.text===text.trim()); T.ok(n&&n.type===want,JSON.stringify(text.slice(0,34))+' → '+want,n&&n.type); }
    T.ok(all.every(n=>samples.some(s=>s[0].trim()===n.text)||n.text==='idea build a notes app'),'every note text is stored exactly as typed (only outer whitespace trimmed)');
    T.eq(await page.evaluate(()=>document.querySelector('#tabs .tab.uns i').textContent),'3','Unsorted tab counts 3');

    T.section('Order and dates');
    await page.evaluate(()=>{ const a=data.notes.find(n=>n.text==='todo call the bank'), b=data.notes.find(n=>n.text==='www.wikipedia.org'); a.created=Date.UTC(2024,3,28,15); b.created=Date.UTC(2025,0,27,15); draw(); });
    T.ok(/2024/.test(await page.textContent('#main .note:has-text("todo call the bank") .ndate')),'each card shows the date it was written, with the year when it is not this year');
    const firstNote=()=>page.evaluate(()=>{ const c=document.querySelector('#main .cols .col .note'); return c.querySelector('.ntext,.nlist').textContent; });
    T.eq(await page.textContent('#main .sortbtn'),'Order: Newest first','the order shows at the top of the list');
    await page.click('#main .sortbtn');
    T.ok(await page.textContent('#main .sortbtn')==='Order: Oldest first'&&await firstNote()==='todo call the bank','tapping it switches to oldest first, by the date written');
    await page.click('#main .sortbtn'); T.eq(await page.textContent('#main .sortbtn'),'Order: Recently changed','then recently changed');
    await page.click('#main .sortbtn'); T.eq(await page.textContent('#main .sortbtn'),'Order: Newest first','then back to newest first');
    await page.evaluate(()=>{ const now=Date.now(); data.notes.forEach((n,i)=>{ if(n.created<now-1e9) n.created=now-5000+i; }); draw(); });

    T.eq(await page.evaluate(()=>[isChecklist('Packing\n- socks\n- charger\n- book'),isChecklist(Array.from({length:300},(x,i)=>(i+1)+'. item '+i).join('\n')),
      isChecklist('What is bothering me\n1. '+'It is one thing to do something out of respect and another to hide it. '.repeat(4)+'\n2. '+'If I said no that would be a different conversation entirely. '.repeat(4)),
      isChecklist('A long reflection\n'+'I was thinking about how the week went and what I want from it.\n'.repeat(8)+'- one point\n- another point\n- a third'),
      isChecklist('Passport\n- [ ] Fill out the form using the online filler, print it single-sided, and do not sign it yet\n- [ ] Get the original birth certificate with the raised seal on it\n- [ ] Make photocopies of both IDs, front and back, single-sided')]),
      [true,true,false,false,true],'the list rule: short and long lists count, numbered paragraphs and a few bullets inside a reflection do not, long-item checklists still do');

    T.section('By hand');
    await H.addNote(page,'idea but really a question',{hand:'Question'});
    let n=await H.note(page,'idea but really');
    T.ok(n.type==='Question'&&n.by==='hand','picking a type in the new-note sheet overrides the rules');
    await H.openNote(page,'random musing');
    T.eq(await page.textContent('#note-why'),'No rule matched this note.','open note says no rule matched');
    await page.click('#note-types .chip:has-text("Thought")');
    T.eq(await page.textContent('#note-why'),'Filed by hand.','after picking a type: filed by hand');
    await page.click('#note-rerun');
    T.eq(await page.textContent('#note-why'),'No rule matched this note.','re-run rules puts it back to what the rules say');
    await page.fill('#note-text','todo random musing about lunch');
    await page.click('#note-done'); await H.waitSheet(page,null);
    n=await H.note(page,'todo random musing');
    T.ok(n&&n.type==='To-do'&&n.by==='rule','editing an Unsorted note re-checks the rules (now To-do)');
    await H.openNote(page,'idea build a notes');
    await page.fill('#note-text','build a notes app, no trigger word now');
    await page.click('#note-done'); await H.waitSheet(page,null);
    n=await H.note(page,'build a notes app, no trigger');
    T.ok(n&&n.type==='Idea','editing an already-filed note leaves its type alone');
    await H.openNote(page,'build a notes app, no trigger');
    await page.fill('#note-text','   ');
    await page.click('#note-done'); await H.waitSheet(page,null);
    T.ok(!!(await H.note(page,'build a notes app, no trigger')),'emptying a note keeps the last text instead of saving a blank');
    T.ok((await H.toast(page)).includes('can’t be empty'),'and says so');

    T.section('Labels, pin, archive, trash');
    await H.openNote(page,'todo call the bank');
    await page.click('#note-labels .chip.add'); await page.fill('#note-newlabel','Money'); await page.click('#note-newlabel-add');
    await page.click('#note-done'); await H.waitSheet(page,null);
    await H.menu(page,'todo call the bank'); await page.click('#note-pin'); await H.waitSheet(page,null);
    await H.menu(page,'todo call the bank'); T.eq(await page.textContent('#note-pin'),'Unpin','pin button flips to Unpin'); await H.close(page);
    n=await H.note(page,'todo call the bank');
    T.ok(n.pinned&&n.labels[0]==='Money','note is pinned and labelled Money');
    T.eq(await page.evaluate(()=>Array.from(document.querySelectorAll('#main .sec')).map(s=>s.textContent)),['Pinned','Everything else'],'Pinned and Everything else sections appear');
    T.ok(await page.evaluate(()=>document.querySelector('#main .cols .note .ntext').textContent==='todo call the bank'),'pinned note is first');
    await page.click('#btn-labels'); await H.waitSheet(page,'sheet-labels');
    T.eq(await page.textContent('#labels-list .lpick'),'Money1','labels sheet lists Money with its count');
    await page.click('#labels-list .lpick'); await H.waitSheet(page,null);
    T.eq((await H.cards(page)).length,1,'filtering by label shows only its note');
    T.ok((await page.textContent('#labelrow')).includes('Label: Money'),'active label shows as a chip');
    await page.click('#labelrow .chip');
    T.ok((await H.cards(page)).length>10,'clearing the label brings everything back');

    await H.menu(page,'question why is the sky'); await page.click('#note-arch'); await H.waitSheet(page,null);
    T.eq(await H.toast(page),'Archived.','archive toast');
    T.ok((await H.note(page,'question why')).archived,'note archived');
    await page.click('#foot-act');
    T.ok(!(await H.note(page,'question why')).archived,'Undo brings it back');
    await H.menu(page,'question why is the sky'); await page.click('#note-arch'); await H.waitSheet(page,null);
    await page.click('#nav button[data-id="archive"]');
    T.eq(await H.cards(page),[{tab:'Question',text:'question why is the sky blue'}],'Archive screen shows the archived note');
    await H.menu(page,'question why is the sky');
    T.eq(await page.textContent('#note-arch'),'Unarchive','archived note offers Unarchive');
    T.ok(await page.isHidden('#note-pin'),'no pin button on an archived note');
    await page.click('#note-del'); await H.waitSheet(page,null);
    await page.click('#tabs .tab:has-text("Trash")');
    T.eq((await H.cards(page)).length,1,'deleted note waits in the trash');
    await H.openNote(page,'question why is the sky');
    T.ok(await page.evaluate(()=>document.getElementById('note-text').readOnly),'trashed note is read-only');
    await H.close(page); await H.menu(page,'question why is the sky'); await page.click('#note-arch'); await H.waitSheet(page,null);
    T.ok(!(await H.note(page,'question why')).trashed,'Restore takes it out of the trash');
    await page.click('#nav button[data-id="notes"]');
    await H.menu(page,'ideal weather'); await page.click('#note-del'); await H.waitSheet(page,null);
    await page.click('#nav button[data-id="archive"]'); await page.click('#tabs .tab:has-text("Trash")');
    await H.menu(page,'ideal weather');
    await page.click('#note-del');
    T.eq(await page.textContent('#note-del'),'Delete forever? Tap again','deleting forever asks for a second tap');
    T.ok(!!(await H.note(page,'ideal weather')),'one tap does not delete');
    await page.click('#note-del'); await H.waitSheet(page,null);
    T.ok(!(await H.note(page,'ideal weather')),'second tap deletes for good');
    T.eq(await page.evaluate(()=>Object.keys(data.gone).length),1,'and leaves a marker so sync cannot bring it back');
    await page.click('#nav button[data-id="notes"]');

    T.section('Search and checklists');
    await page.click('#btn-search'); await page.fill('#q','bank');
    T.eq((await H.cards(page)).map(c=>c.text),['todo call the bank'],'search finds the bank note');
    await page.fill('#q','link');
    T.eq((await H.cards(page)).length,2,'search also matches type names (Link)');
    await page.fill('#q','sky');
    T.eq(await page.evaluate(()=>Array.from(document.querySelectorAll('#main .sec')).map(s=>s.textContent)),['Archived'],'search reaches archived notes, under their own heading');
    await page.fill('#q','zzzz');
    T.ok((await page.textContent('#main')).includes('Nothing matches “zzzz”'),'no results says so');
    await page.click('#btn-search');
    T.ok((await H.cards(page)).length>10,'closing search clears it');
    await page.click('#main .note:has-text("milk") .ck:has-text("eggs") input');
    T.eq((await H.note(page,'- milk')).text,'- milk\n- [x] eggs\n- bread','ticking a line rewrites just that line');
    T.ok(await page.evaluate(()=>!!document.querySelector('#main .ck.done')&&document.querySelector('#main .ck.done span').textContent==='eggs'),'ticked line shows as done');
    T.eq(await H.sheet(page),null,'ticking does not open the note');
    await page.click('#main .note:has-text("milk") .ck:has-text("eggs") span');
    T.eq((await H.note(page,'- milk')).text,'- milk\n- [ ] eggs\n- bread','tapping the words unticks it');

    T.section('Rules screen');
    await page.click('#nav button[data-id="rules"]');
    T.eq(await page.textContent('#apptitle'),'Rules','header says Rules');
    T.eq(await page.evaluate(()=>document.querySelectorAll('#main .rule').length),7,'six rules plus the "anything else" row');
    T.ok(await page.isHidden('#fab'),'no + button on the Rules screen');
    await page.fill('#try','remember to pay rent');
    T.eq(await page.textContent('#try-out'),'Rule 2 files this as To-do because it starts with “todo”, “to do”, “to-do”, “task”, “remember to” or “remind me to”.','Try a note names the rule and the reason');
    await page.fill('#try','nothing special');
    T.ok((await page.textContent('#try-out')).includes('No rule matches'),'Try a note reports no match');
    await H.close(page).catch(()=>{});
    // add a rule with a new type, a new label and pin
    await page.click('#nav button[data-id="notes"]');
    await H.addNote(page,'grandma’s recipe for kugel'); await H.addNote(page,'Recipes are hard');
    await page.click('#nav button[data-id="rules"]');
    await page.click('#main [data-act="add-rule"]'); await H.waitSheet(page,'sheet-rule');
    await page.click('#rule-save');
    T.eq(await H.toast(page),'Add at least one word or phrase.','a words rule needs words');
    await page.selectOption('#rule-cond','contains'); await page.fill('#rule-words','recipe, Recipe ,  kugel');
    T.eq(await page.textContent('#rule-match'),'1 note fits this out of '+(await page.evaluate(()=>data.notes.filter(n=>!n.trashed).length))+'.','live count: whole words only ("Recipes" is not "recipe")');
    await page.selectOption('#rule-type','+'); await page.fill('#rule-newtype','Recipe');
    await page.selectOption('#rule-label','+'); await page.fill('#rule-newlabel','Food');
    await page.check('#rule-pin');
    await page.click('#rule-save'); await H.waitSheet(page,null);
    T.eq(await H.toast(page),'Rule saved. It catches 1 Unsorted note.','saving a rule offers to sort what it catches');
    T.eq(await page.evaluate(()=>liveRules()[6].words),['recipe','kugel'],'duplicate words are dropped, order kept');
    T.eq((await H.note(page,'grandma')).type,'Unsorted','nothing is re-filed until asked');
    await page.click('#foot-act');
    n=await H.note(page,'grandma');
    T.ok(n.type==='Recipe'&&n.pinned&&n.labels[0]==='Food','Sort now files it as Recipe, adds the label and pins it',n);
    T.ok((await H.toast(page)).startsWith('Sorted 1 note.'),'and reports the count');
    // order matters
    await page.click('#nav button[data-id="notes"]');
    await H.addNote(page,'idea https://example.org/a');
    T.eq((await H.note(page,'idea https://example.org/a')).type,'Idea','with Idea above Link, an idea with a link is an Idea');
    await page.click('#nav button[data-id="rules"]');
    for(let i=0;i<5;i++) await page.click('#main .rule:has-text("has a link") [data-act="rule-up"]');
    T.ok((await page.textContent('#main .rule:first-child')).includes('has a link'),'moving a rule up changes the order');
    T.ok(await page.isDisabled('#main .rule:first-child [data-act="rule-up"]'),'top rule cannot move up');
    await page.click('#nav button[data-id="notes"]');
    await H.addNote(page,'idea https://example.org/b');
    T.eq((await H.note(page,'idea https://example.org/b')).type,'Link','with Link on top, the same kind of note is a Link');
    T.eq((await H.note(page,'idea https://example.org/a')).type,'Idea','notes already filed are not re-filed by a reorder');
    // off + delete + undo
    await page.click('#nav button[data-id="rules"]');
    await page.click('#main .rule:first-child .rmain'); await H.waitSheet(page,'sheet-rule');
    T.eq(await page.textContent('#rule-title'),'Edit rule','tapping a rule opens it for editing');
    T.ok(await page.isHidden('#rule-words-wrap'),'no words box for "has a link"');
    await page.uncheck('#rule-on'); await page.click('#rule-save'); await H.waitSheet(page,null);
    T.eq(await page.evaluate(()=>(classify('idea https://x.io')||{type:{}}).type.name),'Idea','a rule that is off is skipped');
    await page.click('#main .rule:first-child .rmain'); await H.waitSheet(page,'sheet-rule');
    await page.click('#rule-del'); await H.waitSheet(page,null);
    T.eq(await page.evaluate(()=>liveRules().length),6,'rule deleted');
    await page.click('#foot-act');
    T.eq(await page.evaluate(()=>liveRules().length),7,'Undo restores it');

    T.section('Types');
    await page.click('#main [data-act="edit-type"]:has-text("Thought")'); await H.waitSheet(page,'sheet-type');
    await page.fill('#type-name','Musing'); await page.click('#type-colors .swatch:nth-child(8)'); await page.click('#type-save'); await H.waitSheet(page,null);
    T.eq(await page.evaluate(()=>{ const t=typeById('t-thought'); return [t.name,t.color]; }),['Musing','#1F8A96'],'type renamed and recoloured');
    T.eq((await H.note(page,'Thought: rules first')).type,'Musing','notes follow the rename');
    await page.click('#main [data-act="add-type"]'); await H.waitSheet(page,'sheet-type');
    await page.fill('#type-name','musing'); await page.click('#type-save');
    T.eq(await H.toast(page),'There is already a type with that name.','duplicate type names are refused');
    await page.fill('#type-name','Quote'); await page.click('#type-save'); await H.waitSheet(page,null);
    T.ok(await page.evaluate(()=>liveTypes().some(t=>t.name==='Quote')),'new type added');
    await page.click('#main [data-act="edit-type"]:has-text("Recipe")'); await H.waitSheet(page,'sheet-type');
    T.ok((await page.textContent('#type-impact')).startsWith('1 note uses this type and 1 rule files into it.'),'deleting a type spells out what it affects');
    await page.click('#type-del'); await page.click('#type-del'); await H.waitSheet(page,null);
    n=await H.note(page,'grandma');
    T.ok(n.type==='Unsorted'&&n.by==='','deleting a type sends its notes back to Unsorted');
    T.ok(await page.evaluate(()=>!liveRules().some(r=>r.words.includes('recipe'))),'and removes the rule that fed it');

    T.section('Back button, draft, reload');
    await page.click('#nav button[data-id="notes"]');
    await H.openNote(page,'todo call the bank');
    await page.goBack(); await H.waitSheet(page,null);
    T.ok(page.url().endsWith('/Notes/'),'back closes the sheet and stays in the app');
    await page.click('#fab'); await H.waitSheet(page,'sheet-new'); await page.fill('#new-text','half a thou');
    await page.click('#scrim',{position:{x:20,y:20}}); await H.waitSheet(page,null);
    T.eq(await H.toast(page),'Kept as a draft. Tap it to carry on.','closing an unsaved note keeps it as a draft');
    await H.sleep(700);
    const before=(await H.notes(page)).length;
    await page.reload(); await H.open(page);
    T.eq((await H.notes(page)).length,before,'notes survive a reload');
    T.eq(await page.evaluate(()=>liveTypes().map(t=>t.name)),['Idea','To-do','List','Link','Question','Musing','Quote','Draft'],'types survive a reload, in order');
    await page.click('#fab'); await H.waitSheet(page,'sheet-new');
    T.eq(await page.inputValue('#new-text'),'','a kept draft is a note now, so the box starts empty');
    await page.click('#new-cont'); await H.sleep(200);
    T.eq(await page.inputValue('#new-text'),'half a thou','Continue draft brings it back');
    await page.click('#new-discard'); await H.waitSheet(page,null);
    await page.click('#fab'); await H.waitSheet(page,'sheet-new');
    T.eq(await page.inputValue('#new-text'),'','Discard clears the draft');
    T.ok(await page.isHidden('#new-cont'),'and there is no draft left to continue');
    await page.keyboard.press('Escape'); await H.waitSheet(page,null);

    T.section('Settings, backup, start over');
    await page.click('#gear'); await H.waitSheet(page,'sheet-set');
    T.eq(await page.textContent('#syncword'),'Not connected','without Firebase loaded, sync says Not connected');
    T.eq(await page.evaluate(()=>Array.from(document.querySelectorAll('#links a')).map(a=>a.textContent)),['Stored data','Firebase console','GitHub repository','Deploy history'],'four links');
    await page.click('#seg-layout button[data-id="list"]');
    T.eq(await page.evaluate(()=>document.querySelector('#main .cols').children.length),1,'List layout is one column');
    await page.click('#seg-layout button[data-id="grid"]');
    T.eq(await page.evaluate(()=>document.querySelector('#main .cols').children.length),2,'Grid layout is two columns on a phone');
    const [dl]=await Promise.all([page.waitForEvent('download'),page.click('#exp')]);
    const file='/tmp/notes-backup.json'; await dl.saveAs(file);
    const backup=JSON.parse(require('fs').readFileSync(file,'utf8'));
    T.ok(dl.suggestedFilename()==='notes-v1-backup.json'&&backup.notes.length===before,'backup file downloads with every note');
    await page.click('#wipe');
    T.eq(await page.textContent('#wipe'),'Erase all data? Tap again','Clear everything asks twice');
    await page.click('#wipe'); await H.waitSheet(page,null);
    T.eq((await H.notes(page)).length,0,'everything cleared');
    T.eq(await page.evaluate(()=>liveTypes().map(t=>t.name)),['Idea','To-do','List','Link','Question','Thought'],'types back to the starter set');
    T.eq(await page.evaluate(()=>liveRules().length),6,'rules back to the starter set');
    await page.click('#gear'); await H.waitSheet(page,'sheet-set');
    await page.setInputFiles('#imp-file',file); await H.waitSheet(page,null);
    T.eq((await H.notes(page)).length,before,'restoring the backup brings every note back');
    T.ok(await page.evaluate(()=>liveTypes().some(t=>t.name==='Quote')&&typeById('t-thought').name==='Musing'),'and the types that were wiped');
    T.eq((await H.note(page,'Thought: rules first')).type,'Musing','restored notes keep their types');
    await page.click('#gear'); await H.waitSheet(page,'sheet-set');
    const [dl2]=await Promise.all([page.waitForEvent('download'),page.click('#exp-log')]);
    await dl2.saveAs('/tmp/notes-log.txt');
    const logTxt=require('fs').readFileSync('/tmp/notes-log.txt','utf8');
    T.ok(/TAP\s+New note/.test(logTxt)&&/note-add\s+"idea build a notes app" → Idea · rule 1/.test(logTxt)&&/stamp\s+Idea · Rule 1/.test(logTxt),'log has the tap, the live stamp and the filing decision with its rule');
    T.ok(/sheet\s+opened new/.test(logTxt)&&/view\s+showing/.test(logTxt)&&/typing\s+new-text/.test(logTxt)&&/says\s+Saved as Idea\./.test(logTxt)&&/app\s+opened · Build \d+/.test(logTxt),'log has sheets, views, typing, messages and sessions');
    T.ok(/#\d{6}  /.test(logTxt)&&/device: d[a-z0-9]{5} · /.test(logTxt)&&!/ERROR/.test(logTxt.split('-'.repeat(66))[1]),'entries are numbered, the device is named, and no ERROR entries were recorded');
    T.ok(await page.evaluate(async()=>{ flushLog(); const raw=await STORE.get(LOG_KEY); const n=actlog.length, b=logBase; const back=unpackLog(raw); return back.length===n&&logBase===b&&back[n-1].k===actlog[n-1].k; }),'the packed log on disk unpacks to the same entries');
    await H.close(page);

    T.section('Installable from a subfolder');
    const man=await page.evaluate(async()=>{ const r=await fetch(document.querySelector('link[rel=manifest]').href); return {url:r.url,status:r.status,json:await r.json()}; });
    T.ok(man.status===200&&man.url.endsWith('/Notes/manifest.webmanifest')&&man.json.start_url==='./'&&man.json.scope==='./','manifest loads from /Notes/ with relative start_url and scope');
    const sw=await page.evaluate(async()=>{ const r=await navigator.serviceWorker.ready; return {scope:r.scope,script:r.active&&r.active.scriptURL}; });
    T.ok(sw.scope.endsWith('/Notes/')&&sw.script.endsWith('/Notes/sw.js'),'service worker registers under /Notes/',sw);
    const ic=await page.evaluate(async()=>Promise.all(['icon-192.png','icon-512.png','icon-maskable-512.png','apple-touch-icon.png'].map(async f=>(await fetch(f)).status)));
    T.eq(ic,[200,200,200,200],'all four icons load');

    T.section('Deep links');
    await H.open(page,'?new=1'); await H.waitSheet(page,'sheet-new');
    T.ok(page.url().endsWith('/Notes/'),'?new=1 opens the new-note box and tidies the address');
    await H.close(page);

    T.section('Errors');
    T.eq(dev.errors,[],'zero page errors and zero console errors across every flow');
  }catch(e){ T.fail++; console.log('  FAIL  test run threw: '+e.message.split('\n')[0]); console.log('        last toast: '+(await H.toast(page).catch(()=>'?'))+' | sheet: '+(await H.sheet(page).catch(()=>'?'))); if(dev.errors.length) console.log('        page errors: '+JSON.stringify(dev.errors)); }
  console.log('\n'+T.pass+' passed, '+T.fail+' failed');
  await browser.close(); srv.close(); process.exit(T.fail?1:0);
})();
