// A rule that changes the note, and the panel that shows both versions.
const {chromium,startServer,newDevice,makeCloud,T,H}=require('./harness');
(async()=>{ try{ const srv=await startServer(); const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});
  const dev=await newDevice(b,{cloud:makeCloud(),context:{viewport:{width:384,height:832}}}), page=dev.page; page.__folded=true;
  const text=t=>page.evaluate(x=>{ const n=data.notes.find(m=>(m.was||m.text).includes(x)); return n?n.text:null; },t);
  const note=t=>page.evaluate(x=>{ const n=data.notes.find(m=>(m.was||m.text).includes(x)); return n?{text:n.text,was:n.was,chg:n.chg,type:typeName(n)}:null; },t);
  await H.open(page);

  T.section('A rule with no changes ticked leaves the words alone');
  await page.evaluate(()=>{ data.rules.unshift({id:'r-app',cond:'starts',words:['game notes'],type:addType('Idea').id,label:'',pin:false,on:true,rw:[],pos:-5,del:false,u:Date.now()}); save(); });
  await H.addNote(page,'game notes: the nudge button is buggy\nthe cards should glow');
  T.eq((await note('nudge')).was,'','nothing is marked as changed');
  T.ok((await text('nudge')).startsWith('game notes:'),'and the opener is still there');

  T.section('Turning the changes on');
  await page.evaluate(()=>{ const r=data.rules.find(x=>x.id==='r-app'); r.rw=['strip','ticks','tidy']; r.u=Date.now(); save(); });
  await H.addNote(page,'game notes: the dice roll feels unfair\nthe cards should glow\n\n\nand the timer drifts   ');
  const n=await note('dice roll');
  T.eq(n.type,'Idea','the rule still files it');
  T.ok(!/game notes/i.test(n.text),'the opener is dropped');
  T.ok(/^- \[ \] /m.test(n.text),'the lines become tick boxes');
  T.ok(!/\n\n\n/.test(n.text)&&!/ +$/m.test(n.text),'the spacing is tidied');
  T.ok(n.was.startsWith('game notes:'),'and what he wrote is kept whole');
  T.eq(n.chg,['strip','ticks','tidy'],'with the three changes recorded');
  T.ok(await page.evaluate(()=>!!document.querySelector('#main .note.rw .rwdot')),'the card says it was changed');

  await H.addNote(page,'game notes: one line only');
  T.eq((await note('one line only')).chg,['strip','tidy'],'a change that would do nothing to this note is not listed');

  T.section('The panel');
  await page.click('#main .note.rw:has-text("dice roll") .ncard'); await page.waitForSelector('#sheet-note.on'); await H.sleep(300);
  T.ok(!(await page.evaluate(()=>document.getElementById('note-chg-grp').hidden)),'the open note offers a Changed line');
  T.eq(await page.textContent('#note-chg-val'),'3 changes kept','which says how many changes are kept');
  await page.click('#note-chg-grp>summary'); await H.sleep(200);
  T.ok((await page.textContent('#note-chg-was')).startsWith('game notes:'),'opening it shows what he wrote');
  T.eq(await page.evaluate(()=>Array.from(document.querySelectorAll('#note-chg-list .chgrow span')).map(e=>e.textContent)),
       ['Dropped the opening words','Made the lines tick boxes','Tidied the spacing and the first letter'],'and names each change');

  T.section('Undoing one change at a time');
  await page.click('#note-chg-list [data-id="ticks"]'); await H.sleep(300);
  const m=await note('dice roll');
  T.ok(!/- \[ \]/.test(m.text),'the tick boxes go');
  T.ok(!/game notes/i.test(m.text),'the dropped opener stays dropped');
  T.eq(m.chg,['strip','tidy'],'and the note remembers which two are kept');
  T.eq(await page.inputValue('#note-text'),m.text,'the text in front of him updates too');
  await page.click('#note-chg-list [data-id="ticks"]'); await H.sleep(300);
  T.ok(/- \[ \]/.test((await note('dice roll')).text),'tapping again puts them back');
  await page.click('#note-chg-list [data-id="strip"]'); await H.sleep(300);
  T.ok(/^game notes/i.test((await note('dice roll')).text),'and the opener can come back on its own');

  T.section('Keep it, or back to what I wrote');
  await page.click('#note-chg-keep'); await H.sleep(350);
  T.eq((await note('dice roll')).was,'','Keep it settles the note and puts the panel away');
  T.ok(await page.evaluate(()=>document.getElementById('note-chg-grp').hidden),'the Changed line is gone');
  await H.close(page); await H.sleep(200);
  await H.addNote(page,'game notes: one more thing to fix\nand another');
  await page.click('#main .note.rw:has-text("one more thing") .ncard'); await page.waitForSelector('#sheet-note.on'); await H.sleep(300);
  await page.click('#note-chg-grp>summary'); await page.click('#note-chg-undo'); await H.sleep(350);
  const u=await note('one more thing');
  T.ok(u.text.startsWith('game notes:'),'Back to what I wrote restores every word');
  T.eq(u.was,'','and the note is settled too');
  T.eq(await H.toast(page),'Back to what you wrote.','with a plain message');
  await H.close(page);

  T.section('A tab for everything that was changed');
  await H.addNote(page,'game notes: a third thing\nand a fourth');
  await H.addNote(page,'just an ordinary note with no rule behind it');
  const tabs=()=>page.evaluate(()=>Array.from(document.querySelectorAll('#tabs .tab')).map(t=>t.textContent.replace(/\s+/g,' ').trim()));
  T.ok((await tabs()).some(t=>/^Changed/.test(t)),'a Changed tab appears: '+(await tabs()).filter(t=>/Changed/.test(t)));
  await page.click('#tabs .tab:has-text("Changed")'); await H.sleep(300);
  const inTab=await page.evaluate(()=>Array.from(document.querySelectorAll('#main .note')).map(c=>noteById(c.dataset.id)).map(n=>!!n.was));
  T.ok(inTab.length&&inTab.every(Boolean),'it holds only the notes a rule changed ('+inTab.length+')');
  await page.click('#main .note:has-text("a third thing") .ncard'); await page.waitForSelector('#sheet-note.on'); await H.sleep(250);
  await page.click('#note-chg-grp>summary'); await page.click('#note-chg-keep'); await H.sleep(400);
  await H.close(page); await H.sleep(300);
  T.ok(await page.evaluate(()=>data.notes.filter(n=>n.was).length)<inTab.length,'settling one takes it off the tab');
  await page.click('#tabs .tab:has-text("All")'); await H.sleep(250);

  T.section('Running the rules again');
  await page.evaluate(()=>{ const t=Date.now();
    data.notes.unshift({id:'u-rerun',text:'game notes: written before the rule changed anything',type:'',typeBy:'',rule:'',
      labels:[],pinned:false,archived:false,trashed:false,ask:false,askWhy:'',was:'',chg:[],chgCut:'',created:t,updated:t,src:'typed'});
    save(); draw(); });
  T.eq(await page.evaluate(()=>typeName(data.notes.find(n=>/written before the rule/i.test(n.text)))),'Unsorted','a note sitting in Unsorted');
  await page.click('#nav button[data-id="rules"]'); await H.sleep(350);
  await page.click('[data-act="run-unsorted"]'); await H.sleep(500);
  const r=await page.evaluate(()=>{ const n=data.notes.find(x=>/written before the rule/i.test(x.was||x.text)); return [typeName(n),!!n.was,n.chg]; });
  T.eq(r[0],'Idea','running the rules files it');
  T.ok(r[1],'and makes the same changes a new note would get');
  T.ok(/changed too/.test(await H.toast(page)),'the message says so: '+await H.toast(page));
  await page.click('#foot-act'); await H.sleep(400);
  T.eq(await page.evaluate(()=>ui.tab),'changed','and “See them” goes straight to the Changed tab');
  await page.evaluate(()=>{ ui.tab='all'; draw(); }); await page.click('#nav button[data-id="notes"]'); await H.sleep(300);

  T.section('The whole pile at once');
  await H.addNote(page,'game notes: batch one\nwith a second line');
  await H.addNote(page,'game notes: batch two\nwith a second line');
  await page.evaluate(()=>{ ui.tab='changed'; draw(); }); await H.sleep(300);
  const bar=await page.textContent('#main .bar');
  T.ok(/notes a rule changed/.test(bar),'the Changed tab offers the whole pile: '+bar.replace(/\s+/g,' ').trim().slice(0,70));
  const n0=await page.evaluate(()=>data.notes.filter(n=>n.was).length);
  await page.click('[data-act="chg-all"][data-id="undo"]'); await H.sleep(400);
  T.eq(await page.evaluate(()=>data.notes.filter(n=>n.was).length),0,'putting them all back clears the pile');
  T.ok(/game notes/i.test((await note('atch one')).text),'and every note has its own words again');
  await page.click('#foot-act'); await H.sleep(400);
  T.eq(await page.evaluate(()=>data.notes.filter(n=>n.was).length),n0,'Undo puts the whole pile back');
  await page.click('[data-act="chg-all"][data-id="keep"]'); await H.sleep(400);
  T.eq(await page.evaluate(()=>data.notes.filter(n=>n.was).length),0,'keeping them all clears it too');
  T.ok(!/game notes/i.test((await note('atch one')).text),'with the changes kept');
  await page.evaluate(()=>{ ui.tab='all'; draw(); }); await H.sleep(250);

  T.section('Writing over it myself');
  await H.addNote(page,'game notes: the board needs a border\nand a shadow');
  await page.click('#main .note.rw:has-text("board needs a border") .ncard'); await page.waitForSelector('#sheet-note.on'); await H.sleep(250);
  await page.fill('#note-text','my own words entirely'); await page.click('#note-done'); await H.sleep(400);
  const own=await note('my own words');
  T.eq([own.text,own.was],['my own words entirely',''],'editing it by hand makes it mine, and the panel stops asking');

  T.section('Undoing the strip still works after the rule changes');
  await H.addNote(page,'game notes: the dock should slide\nnot fade');
  await page.evaluate(()=>{ const r=data.rules.find(x=>x.id==='r-app'); r.words=['something else entirely']; r.u=Date.now()+1; save(); });
  await page.click('#main .note.rw:has-text("dock should slide") .ncard'); await page.waitForSelector('#sheet-note.on'); await H.sleep(250);
  await page.click('#note-chg-grp>summary'); await page.click('#note-chg-list [data-id="strip"]'); await H.sleep(300);
  T.ok(/^game notes/i.test((await note('dock should slide')).text),'the opening words come back');
  await page.click('#note-chg-list [data-id="strip"]'); await H.sleep(300);
  T.ok(!/game notes/i.test((await note('dock should slide')).text),'and go away again');
  await page.evaluate(()=>{ const r=data.rules.find(x=>x.id==='r-app'); r.words=['game notes']; r.u=Date.now()+2; save(); });
  await H.close(page);

  T.section('It is remembered, and it travels');
  T.ok(await page.evaluate(()=>{ const t=JSON.parse(localStorage.getItem('notes-v1-rwuse')||'{}'); return (t['ticks.undone']||0)>0&&(t['strip.undone']||0)>0; }),'how often each change is kept or undone is counted on the device');
  T.ok(await page.evaluate(()=>!JSON.stringify(snap()).includes('rwuse')),'that tally stays on the device');
  await page.reload(); await H.open(page);
  await H.addNote(page,'game notes: after a reload\nstill working');
  T.ok((await note('after a reload')).was.startsWith('game notes:'),'a rewrite still happens after a reload');
  T.ok(await page.evaluate(()=>JSON.stringify(snap()).includes('"was"')),'and what he wrote syncs with the note');

  T.section('The rule editor');
  await page.click('#nav button[data-id="rules"]'); await H.sleep(350);
  await page.click('.rules li.rule:first-of-type [data-act="edit-rule"]'); await page.waitForSelector('#sheet-rule.on'); await H.sleep(250);
  T.eq(await page.evaluate(()=>['strip','ticks','tidy'].map(id=>document.getElementById('rule-rw-'+id).checked)),[true,true,true],'the rule shows which changes it makes');
  await page.uncheck('#rule-rw-ticks'); await page.click('#rule-save'); await H.sleep(400);
  T.eq(await page.evaluate(()=>data.rules.find(r=>r.id==='r-app').rw),['strip','tidy'],'and they can be turned off');
  await page.click('#nav button[data-id="notes"]'); await H.sleep(300);
  await H.addNote(page,'game notes: no more boxes\nplease');
  T.ok(!/- \[ \]/.test((await note('no more boxes')).text),'the next note has no tick boxes');
  T.eq(dev.errors,[],'no page errors');
  console.log('\n'+T.pass+' passed, '+T.fail+' failed'); await b.close(); srv.close(); process.exit(0);
 }catch(e){ console.log('THREW '+e.message.split('\n').slice(0,4).join(' | ')); process.exit(1); } })();
