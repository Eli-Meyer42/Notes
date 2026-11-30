// Can it be used without seeing the screen, or without a mouse?
const {chromium,startServer,newDevice,makeCloud,T,H}=require('./harness');
(async()=>{ try{ const srv=await startServer(); const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});
  const dev=await newDevice(b,{cloud:makeCloud(),context:{viewport:{width:384,height:832}}}), page=dev.page;
  await H.open(page);
  await H.addNote(page,'idea something to look at');
  const unlabelled=async()=>page.evaluate(()=>{
    const bad=[];
    document.querySelectorAll('button,input,select,textarea,a').forEach(e=>{
      if(e.closest('[hidden]')||e.hidden) return;
      const r=e.getBoundingClientRect(); if(!r.width||!r.height) return;
      const name=(e.getAttribute('aria-label')||e.textContent||'').trim()||
        (e.labels&&e.labels.length?e.labels[0].textContent.trim():'')||e.getAttribute('placeholder')||e.getAttribute('title')||'';
      if(!name) bad.push(e.tagName+'#'+(e.id||e.className));
    });
    return bad; });
  T.section('Every control says what it is');
  T.eq(await unlabelled(),[],'on the notes screen');
  await page.click('#fab'); await H.waitSheet(page,'sheet-new'); T.eq(await unlabelled(),[],'in the writing box');
  await H.close(page);
  await H.openNote(page,'something to look at'); T.eq(await unlabelled(),[],'in an open note');
  await H.close(page);
  await page.click('#gear'); await H.waitSheet(page,'sheet-set'); T.eq(await unlabelled(),[],'in settings');
  await H.close(page);
  await page.click('#nav button[data-id="rules"]'); await H.sleep(350); T.eq(await unlabelled(),[],'on the rules screen');
  await page.click('[data-act="add-rule"]'); await page.waitForSelector('#sheet-rule.on'); await H.sleep(200);
  T.eq(await unlabelled(),[],'in the rule editor');
  await H.close(page); await page.click('#nav button[data-id="notes"]'); await H.sleep(300);

  T.section('A keyboard can get around');
  await page.keyboard.press('Tab'); await page.keyboard.press('Tab');
  const focus=await page.evaluate(()=>{ const e=document.activeElement; const s=getComputedStyle(e);
    return {tag:e.tagName,id:e.id||e.className,outline:s.outlineStyle+' '+s.outlineWidth,shadow:s.boxShadow.slice(0,30)}; });
  T.ok(focus.tag!=='BODY','tabbing moves into the page ('+focus.id+')');
  T.ok(focus.outline!=='none 0px'||/px/.test(focus.shadow),'and what has focus is visible: '+focus.outline+' / '+focus.shadow);

  T.section('Sheets behave like dialogs');
  const sheets=await page.evaluate(()=>Array.from(document.querySelectorAll('.sheet')).map(s=>({id:s.id,role:s.getAttribute('role'),modal:s.getAttribute('aria-modal'),label:s.getAttribute('aria-label')})));
  T.eq(sheets.filter(s=>s.role!=='dialog'||s.modal!=='true'||!s.label).map(s=>s.id),[],'all '+sheets.length+' sheets are dialogs with a name');
  await H.openNote(page,'something to look at');
  await page.keyboard.press('Escape'); await H.sleep(300);
  T.eq(await H.sheet(page),null,'Escape closes one');

  T.section('Text can be made bigger');
  await page.evaluate(()=>{ document.documentElement.style.fontSize='22px'; });
  await H.sleep(400);
  const over=await page.evaluate(()=>{ const bad=[]; document.querySelectorAll('#main .note,#tabs,.nav').forEach(e=>{ const r=e.getBoundingClientRect(); if(r.right>innerWidth+1) bad.push(e.className); }); return bad; });
  T.eq(over,[],'at 22px nothing spills off the side');
  await page.evaluate(()=>{ document.documentElement.style.fontSize=''; });

  T.section('Moving parts can be turned down');
  const motion=await page.evaluate(()=>!!Array.from(document.styleSheets).some(s=>{ try{ return Array.from(s.cssRules).some(r=>/prefers-reduced-motion/.test(r.cssText||'')); }catch(e){ return false; } }));
  T.ok(motion,'the page respects "reduce motion"');
  T.eq(dev.errors,[],'no page errors');
  console.log('\n'+T.pass+' passed, '+T.fail+' failed'); await b.close(); srv.close(); process.exit(0);
 }catch(e){ console.log('THREW '+e.message.split('\n').slice(0,4).join(' | ')); process.exit(1); } })();
