// Awkward content and awkward moments: other scripts, emoji, huge notes, empty ones,
// checklists, links, clashing names, and a list the size of Eli's real one.
const {chromium,startServer,newDevice,makeCloud,T,H}=require('./harness');
const HEB='זה פתק בעברית על הטיול שלנו לישראל';
const LONG='One very long line. '.repeat(400);
(async()=>{ try{ const srv=await startServer(); const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});
  const dev=await newDevice(b,{cloud:makeCloud(),context:{viewport:{width:384,height:832}}}), page=dev.page;
  await H.open(page);

  T.section('Other scripts and emoji');
  await H.addNote(page,HEB);
  T.eq((await H.note(page,HEB.slice(0,8))).text,HEB,'a Hebrew note is saved exactly as written');
  const dir=await page.evaluate(()=>{ const e=document.querySelector('#main .note .ntext'); return [getComputedStyle(e).direction,getComputedStyle(e).unicodeBidi,Math.round(e.getBoundingClientRect().width)]; });
  T.ok(dir[2]>100,'and it renders with room on the card');
  await H.addNote(page,'🎂 Mimi’s birthday cake idea — חגיגה');
  T.ok((await H.notes(page)).some(n=>n.text.startsWith('🎂')),'emoji and mixed scripts go in fine');

  T.section('Sizes');
  await H.addNote(page,LONG);
  T.eq((await H.note(page,'One very long')).text.length,LONG.trim().length,'an 8,000 character note is kept whole');
  const card=await page.evaluate(()=>{ const c=document.querySelector('#main .note'); return Math.round(c.getBoundingClientRect().height); });
  T.ok(card<700,'its card stays a sane height ('+card+'px)');
  await page.click('#fab'); await H.waitSheet(page,'sheet-new');
  const n0=await page.evaluate(()=>data.notes.length);
  await page.fill('#new-text','   '); await page.click('#new-save'); await H.sleep(400);
  T.eq(await page.evaluate(()=>data.notes.length),n0,'spaces alone do not become a note');
  await page.fill('#new-text',''); await page.keyboard.press('Escape'); await H.waitSheet(page,null);

  T.section('Checklists');
  await H.addNote(page,'Packing\n- [ ] passport\n- [ ] charger\n- [ ] snacks');
  T.eq((await H.note(page,'Packing')).type,'List','a tick-box note files itself as a list');
  await page.click('#main .note:has-text("Packing") .ck'); await H.sleep(400);
  T.ok((await H.note(page,'Packing')).text.includes('[x] passport'),'ticking a box on the card saves it');
  await page.reload(); await H.open(page);
  T.ok((await H.note(page,'Packing')).text.includes('[x] passport'),'and it is still ticked after a reload');
  await page.click('#main .note:has-text("Packing") .ck'); await H.sleep(400);
  T.ok(!(await H.note(page,'Packing')).text.includes('[x] passport'),'tapping again unticks it');

  await H.addNote(page,'One plain line about the week\n- [ ] and one thing to do about it');
  T.ok(await page.evaluate(()=>{ const c=Array.from(document.querySelectorAll('#main .note')).find(e=>/plain line about the week/.test(e.textContent));
    return !!c&&!!c.querySelector('.ck input[type=checkbox]')&&!/\[ \]/.test(c.textContent); }),'a tick box inside a note that is not a list still shows as a tick box');
  await page.click('#main .note:has-text("plain line about the week") .ck'); await H.sleep(400);
  T.ok((await H.note(page,'One plain line')).text.includes('[x]'),'and ticking it works');

  T.section('Links');
  await H.addNote(page,'Lol spreadsheet https://docs.google.com/spreadsheets/d/abc123/edit for the splinter numbers');
  T.eq((await H.note(page,'Lol spreadsheet')).type,'Link','the link rule files a note with a link in it');
  await H.openNote(page,'Lol spreadsheet'); await H.sleep(250);
  const a=await page.evaluate(()=>{ const e=document.querySelector('#note-links a'); return e?[e.getAttribute('href'),e.getAttribute('target'),e.getAttribute('rel'),e.textContent]:null; });
  T.ok(a&&a[0].startsWith('https://docs.google.com'),'opening it offers the link as a button');
  T.eq(a[1],'_blank','which opens in a new tab');
  T.ok(/noopener/.test(a[2]||''),'with noopener, so the page it opens cannot reach back');
  await H.close(page);

  T.section('Names that clash');
  await page.evaluate(()=>{ addType('Garden'); addType('garden'); addLabel('Spring'); addLabel('spring'); save(); });
  T.eq(await page.evaluate(()=>liveTypes().filter(t=>/garden/i.test(t.name)).length),1,'a type name that differs only in case is not added twice');
  T.eq(await page.evaluate(()=>liveLabels().filter(l=>/spring/i.test(l.name)).length),1,'nor is a label');
  await page.evaluate(()=>{ const t=liveTypes().find(x=>/garden/i.test(x.name)); addNote('garden note',null,t.id); save(); draw(); });
  await page.evaluate(()=>{ const t=liveTypes().find(x=>/garden/i.test(x.name)); t.del=true; t.u=Date.now(); save(); draw(); });
  T.eq((await H.note(page,'garden note')).type,'Unsorted','a note whose type was deleted falls back to Unsorted');
  T.ok(await page.evaluate(()=>!document.querySelector('#main .note .ntab.tint[style*="undefined"]')),'and its card does not show a broken tab');

  T.section('A list the size of his');
  await page.evaluate(()=>{ const now=Date.now();
    for(let i=0;i<120;i++) data.notes.push({id:'bulk'+i,text:'Bulk note '+i+' with a sentence of text so the card has something to show.',type:'',typeBy:'',rule:'',labels:[],pinned:false,archived:false,trashed:false,ask:false,askWhy:'',created:now-i*6e5,updated:now-i*6e5,src:'typed'});
    save(); });
  const t0=Date.now(); await page.evaluate(()=>draw()); const ms=Date.now()-t0;
  T.ok(ms<1500,'drawing 120+ notes takes '+ms+'ms');
  T.ok((await page.evaluate(()=>document.querySelectorAll('#main .note').length))>100,'and they are all on screen');
  await page.evaluate(()=>{ ui.q='Bulk note 77'; ui.searching=true; draw(); });
  T.eq(await page.evaluate(()=>document.querySelectorAll('#main .note').length),1,'search still finds one note among them');
  await page.evaluate(()=>{ ui.q=''; ui.searching=false; draw(); });

  T.section('Counts with everything mixed up');
  await page.evaluate(()=>{ const ns=data.notes.filter(n=>/^Bulk/.test(n.text));
    ns[0].archived=true; ns[1].trashed=true; ns[2].archived=true; ns[2].trashed=true; save(); draw(); });
  const counts=await page.evaluate(()=>{ const tab=Array.from(document.querySelectorAll('#tabs .tab')).find(x=>/^All/.test(x.textContent));
    return {all:+tab.textContent.replace(/\D+/g,''),live:data.notes.filter(n=>!n.archived&&!n.trashed).length,
      arch:data.notes.filter(n=>n.archived&&!n.trashed).length,trash:data.notes.filter(n=>n.trashed).length}; });
  T.eq(counts.all,counts.live,'All counts only live notes, never archived or trashed ones');
  T.ok(counts.arch>0&&counts.trash>0,'with '+counts.arch+' archived and '+counts.trash+' in the trash');
  const shownIds=await page.evaluate(()=>Array.from(document.querySelectorAll('#main .note')).map(c=>c.dataset.id));
  T.eq(await page.evaluate(ids=>ids.filter(id=>{ const n=noteById(id); return n.archived||n.trashed; }).length,shownIds),0,'and none of them show on the main screen');

  T.eq(dev.errors,[],'no page errors');
  console.log('\n'+T.pass+' passed, '+T.fail+' failed'); await b.close(); srv.close(); process.exit(0);
 }catch(e){ console.log('THREW '+e.message.split('\n').slice(0,4).join(' | ')); process.exit(1); } })();
