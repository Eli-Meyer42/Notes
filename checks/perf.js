// How it holds up as the pile grows. His real list is about 100 notes today.
const {chromium,startServer,newDevice,makeCloud,T,H}=require('./harness');
(async()=>{ try{ const srv=await startServer(); const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});
  const dev=await newDevice(b,{cloud:makeCloud(),context:{viewport:{width:384,height:832}}}), page=dev.page;
  await H.open(page);
  const seed=n=>page.evaluate(k=>{ const now=Date.now();
    data.notes=[]; for(let i=0;i<k;i++) data.notes.push({id:'p'+i,
      text:'Note '+i+' — '+'a sentence of text that makes this note look like a real one. '.repeat(1+(i%4)),
      type:'',typeBy:'',rule:'',labels:[],pinned:i%37===0,archived:i%23===0,trashed:i%29===0,
      ask:i%41===0,askWhy:'',was:'',chg:[],chgCut:'',created:now-i*6e5,updated:now-i*6e5,src:'typed'});
    save(); },n);
  const time=fn=>page.evaluate(f=>{ const t=performance.now(); eval(f); return Math.round(performance.now()-t); },fn);
  for(const n of [100,500,1000]){
    await seed(n);
    const draw1=await time('draw()');
    const search=await time("ui.q='Note 777'; ui.searching=true; draw(); ui.q=''; ui.searching=false;");
    const sort=await time("prefs.sort='old'; draw(); prefs.sort='new'; draw();");
    const save1=await time('save()');
    T.ok(draw1<1200,n+' notes: drawing takes '+draw1+'ms');
    T.ok(search<1200,n+' notes: searching takes '+search+'ms');
    T.ok(sort<2000,n+' notes: reordering twice takes '+sort+'ms');
    T.ok(save1<900,n+' notes: saving takes '+save1+'ms');
  }
  await seed(500);
  await page.evaluate(()=>draw());
  const mem=await page.evaluate(()=>({cards:document.querySelectorAll('#main .note').length,html:document.getElementById('main').innerHTML.length}));
  T.ok(mem.cards>300,'every note that belongs on screen is drawn ('+mem.cards+' cards, '+Math.round(mem.html/1024)+'KB of markup)');
  const t0=Date.now(); await page.click('#fab'); await page.waitForSelector('#sheet-new.on'); const open=Date.now()-t0;
  T.ok(open<900,'the writing box still opens quickly with 500 notes ('+open+'ms)');
  await page.fill('#new-text','idea one more on top of five hundred'); const t1=Date.now();
  await page.click('#new-save'); await H.waitSheet(page,null); const add=Date.now()-t1;
  T.ok(add<1500,'and saving a note takes '+add+'ms');
  T.eq(dev.errors,[],'no page errors');
  console.log('\n'+T.pass+' passed, '+T.fail+' failed'); await b.close(); srv.close(); process.exit(0);
 }catch(e){ console.log('THREW '+e.message.split('\n').slice(0,4).join(' | ')); process.exit(1); } })();
