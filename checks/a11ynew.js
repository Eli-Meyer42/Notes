// The newer screens, checked the way the older ones are: at 384px, in the dark, and by keyboard.
const {chromium,startServer,newDevice,T,H}=require('./harness');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const run=async(dark)=>{
  const srv=await startServer(); const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});
  const dev=await newDevice(b,{context:{viewport:{width:384,height:832},colorScheme:dark?'dark':'light'}}), page=dev.page; page.__folded=true;
  await H.open(page);
  await page.evaluate(async()=>{ aiKey='sk-ant-test0000'; await STORE.set(AI_KEY,aiKey); setAuto(false); aiPaint();
    const t=addType('To-do').id;
    addNote('Call the plumber about the leak under the sink and ask about the boiler too','typed',t);
    const d=addNote('Send Dovid the photos','typed',t); d.done=Date.now();
    addNote('Before the trip\n- [ ] passports\n- [ ] charger','typed',t);
    addNote('Packing for the trip: passports and the charger','typed',addType('List').id);
    const u=addNote('Also for the trip, the sun cream','typed',null); u.type=''; u.typeBy='';
    aiProps=[{id:'a1',src:'ai',kind:'file',note:u.id,ask:true,why:'It could go two ways.'}];
    ui.tab=t; save(); draw(); });
  await sleep(400);
  // the tab strip scrolls sideways on purpose, so what is inside it does not count
  const over=()=>page.evaluate(()=>{ const w=document.documentElement.clientWidth, strip=document.getElementById('tabs');
    return Array.from(document.querySelectorAll('body *')).filter(e=>{ if(strip&&strip.contains(e)) return false;
      const r=e.getBoundingClientRect();
      return r.width>0&&r.height>0&&(r.right>w+1||r.left<-1); }).map(e=>e.id||e.className||e.tagName).slice(0,5); });
  const small=sel=>page.evaluate(s=>Array.from(document.querySelectorAll(s)).filter(e=>{ const r=e.getBoundingClientRect();
    return r.width>0&&(r.width<24||r.height<24); }).map(e=>e.className+' '+Math.round(e.getBoundingClientRect().height)),sel);
  const where=dark?'in the dark':'in the light';

  T.section('The to-do list '+where);
  T.eq(await over(),[],'nothing runs off the side of a 384px screen');
  T.eq(await small('.tdtick, .tdline'),[],'every tick is big enough for a thumb');
  T.ok(await page.evaluate(()=>Array.from(document.querySelectorAll('.tdtick')).every(b=>b.getAttribute('aria-label'))),'each tick says what it does');
  T.ok(await page.evaluate(()=>!!document.querySelector('#td-new').getAttribute('aria-label')),'the add box is labelled');
  T.ok(await page.evaluate(()=>{ const f=document.getElementById('td-new'); f.focus(); return document.activeElement===f; }),'it can be reached by keyboard');

  T.section('The AI settings '+where);
  await page.click('#gear'); await sleep(300);
  await page.click('#sheet-set details.grp>summary:has-text("AI")'); await sleep(350);
  T.eq(await over(),[],'the dial fits the screen');
  T.ok(await page.evaluate(()=>Array.from(document.querySelectorAll('#ai-dial .dialrow')).every(r=>{
    const box=r.querySelector('input').getBoundingClientRect(), txt=r.querySelector('b').getBoundingClientRect();
    return box.width<=24&&txt.left>box.right&&txt.right<=document.documentElement.clientWidth; })),'each setting is a small button with its words beside it');
  T.ok(await page.evaluate(()=>{ const r=document.querySelector('#ai-auto-row input'); r.focus(); return document.activeElement===r; }),'the on-its-own switch takes focus');
  T.ok(await page.evaluate(()=>{ const t=document.getElementById('ai-dial').textContent; return t.includes('Ask me about everything')&&t.includes('Just do it'); }),'all three settings are readable');

  T.section('The review sheet and the combine sheet '+where);
  await page.evaluate(()=>{ closeSheets(); openProps(); }); await sleep(450);
  T.eq(await over(),[],'the review sheet fits');
  T.eq(await small('.askpick .chip'),[],'the type chips on an “I can’t tell” card are big enough to tap');
  await page.evaluate(()=>{ closeSheets(); }); await sleep(300);
  await page.evaluate(()=>{ const n=data.notes.find(x=>x.text.startsWith('Also for the trip')); openCombine(n.id); }); await sleep(450);
  T.eq(await over(),[],'the combine sheet fits');
  T.ok(await page.evaluate(()=>Array.from(document.querySelectorAll('.combrow')).every(r=>r.getBoundingClientRect().height>=44)),'every row is big enough to tap');
  T.ok(await page.evaluate(()=>!document.querySelector('.combrow .pnew')),'an unsorted note is shown as Unsorted, not as “a new type”');
  T.eq(dev.errors.filter(e=>!/401/.test(e)),[],'no page errors');
  await b.close(); srv.close();
};
(async()=>{ try{ await run(false); await run(true);
  console.log('\n'+T.pass+' passed, '+T.fail+' failed'); process.exit(T.fail?1:0);
 }catch(e){ console.log('THREW '+e.message.split('\n').slice(0,4).join(' | ')); process.exit(1); } })();
