// Rules the app offers after watching how he files by hand. It only ever asks.
const {chromium,startServer,newDevice,makeCloud,T,H}=require('./harness');
(async()=>{ try{ const srv=await startServer(); const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});
  const dev=await newDevice(b,{cloud:makeCloud(),context:{viewport:{width:384,height:832}}}), page=dev.page;
  await H.open(page);
  const rules=()=>page.locator('#nav button[data-id="rules"]').click().then(()=>H.sleep(350));
  const ideas=()=>page.evaluate(()=>Array.from(document.querySelectorAll('.idea p')).map(e=>e.textContent.replace(/\s+/g,' ').trim()));
  const fileByHand=(text,type)=>page.evaluate(([t,ty])=>{ const n=addNote(t,'typed',null);
    n.type=liveTypes().find(x=>x.name===ty).id; n.typeBy='hand'; n.rule=''; n.updated=Date.now(); save(); },[text,type]);

  T.section('It waits for a pattern');
  await rules(); T.eq(await ideas(),[],'with nothing filed by hand it offers nothing');
  await fileByHand('Reflections on the week and how it went','Thought');
  await fileByHand('Reflections on League and why it tires me','Thought');
  await page.reload(); await H.open(page); await rules();
  T.eq(await ideas(),[],'two of a kind is not yet a pattern');
  await fileByHand('Reflections on the trip to Israel','Thought');
  await page.reload(); await H.open(page); await rules();
  T.eq(await ideas(),['3 notes starting with “reflections” you filed as Thought'],'three is');

  T.section('What it will not offer');
  for(const t of ['The first ordinary note','The second ordinary note','The third ordinary note']) await fileByHand(t,'Idea');
  await page.reload(); await H.open(page); await rules();
  T.ok(!(await ideas()).some(t=>/“the”/.test(t)),'it does not offer a rule on a word like “the”');
  await page.evaluate(()=>{ data.rules.unshift({id:'r-ref',cond:'starts',words:['Reflections'],type:liveTypes()[0].id,label:'',pin:false,on:true,rw:[],pos:-9,del:false,u:Date.now()}); save(); draw(); });
  T.eq(await ideas(),[],'and not one he already has, whatever the capitals');
  await page.evaluate(()=>{ data.rules.find(r=>r.id==='r-ref').del=true; save(); draw(); });
  T.eq((await ideas()).length,1,'the offer comes back if that rule goes away');

  T.section('Saying yes');
  const before=await page.evaluate(()=>liveRules().length);
  await page.click('[data-act="idea-add"]'); await H.sleep(400);
  T.eq(await page.evaluate(()=>liveRules().length),before+1,'one tap writes the rule');
  const made=await page.evaluate(()=>{ const r=liveRules().find(x=>x.words&&x.words[0]==='reflections'); return r?[r.cond,r.words,(typeById(r.type)||{}).name,r.on,r.rw]:null; });
  T.eq(made,['starts',['reflections'],'Thought',true,[]],'as a plain starts-with rule, with no rewriting attached');
  T.ok(/Rule added/.test(await H.toast(page)),'it says so: '+await H.toast(page));
  T.eq(await ideas(),[],'and stops offering it');
  await page.click('#foot-act'); await H.sleep(400);
  T.eq(await page.evaluate(()=>liveRules().length),before,'Undo takes the rule away again');

  T.section('Saying no');
  await H.sleep(300); await rules();
  T.eq((await ideas()).length,1,'the offer is back after the undo');
  await page.click('[data-act="idea-no"]'); await H.sleep(400);
  T.eq(await ideas(),[],'“Not that one” drops it');
  await page.reload(); await H.open(page); await rules();
  T.eq(await ideas(),[],'and it stays dropped after a reload');
  T.ok(await page.evaluate(()=>!JSON.stringify(snap()).includes('norule')),'what he turned down stays on the device');
  T.eq(await page.evaluate(()=>liveRules().length),before,'and no rule was written behind his back');

  T.section('It never files anything itself');
  const types=await page.evaluate(()=>data.notes.filter(n=>!n.trashed).map(n=>n.typeBy));
  T.ok(types.every(t=>t==='hand'||t==='rule'||t===''),'every note is still filed the way it was');
  T.eq(dev.errors,[],'no page errors');
  console.log('\n'+T.pass+' passed, '+T.fail+' failed'); await b.close(); srv.close(); process.exit(0);
 }catch(e){ console.log('THREW '+e.message.split('\n').slice(0,4).join(' | ')); process.exit(1); } })();
