// The passphrase: setting it, getting it wrong, and what happens to a device that does not know it.
const {chromium,startServer,newDevice,makeCloud,T,H}=require('./harness');
(async()=>{ try{ const srv=await startServer(); const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});
  const cloud=makeCloud();
  const A=await newDevice(b,{cloud,context:{viewport:{width:384,height:832}}}), a=A.page; a.__folded=true;
  const openPass=async(p=a)=>{ await p.click('#gear'); await p.waitForSelector('#sheet-set.on'); await H.sleep(300);
    await p.click('#sheet-set details.grp>summary:has-text("Passphrase")'); await H.sleep(250); };
  await H.open(a);

  T.section('Before one is set');
  T.ok(/passphrase/i.test(await a.textContent('#syncword')),'the sync line says what is missing: “'+await a.textContent('#syncword')+'”');
  await H.addNote(a,'idea something written before any passphrase');
  T.ok(await a.evaluate(()=>data.notes.length===1),'notes still save');
  await openPass();
  T.ok((await a.textContent('#pass-state')).length>10,'settings explains it: “'+(await a.textContent('#pass-state')).slice(0,80)+'”');
  T.eq(await a.getAttribute('#pass','type'),'password','the box hides what is typed');

  T.section('Setting one');
  await a.fill('#pass','correct horse battery'); await a.click('#pass-set');
  await a.waitForFunction(()=>!!encKey,null,{timeout:15000}); await H.sleep(600);
  T.eq(await a.textContent('#pass-val'),'set','the line says it is set');
  T.ok(await a.evaluate(()=>!!(data.notes.length&&encKey)),'and the notes are still here');
  await H.sleep(1500);
  const blob=cloud.data['notes/main'];
  T.ok(blob&&!blob.includes('something written before any passphrase'),'what went online is scrambled: none of the words are in it');
  T.ok(blob&&/"enc"/.test(blob)&&/"salt"/.test(blob)&&/"iv"/.test(blob),'it is stored as an encrypted blob');
  T.ok(!blob.includes('correct horse'),'and the passphrase itself is not in it');
  T.ok(await a.evaluate(()=>{ const s=JSON.stringify(localStorage); return !s.includes('correct horse battery'); }),'nor is it kept in plain text on the phone');
  await H.close(a);

  T.section('A second device with the wrong passphrase');
  const B=await newDevice(b,{cloud,context:{viewport:{width:384,height:832}}}), c=B.page; c.__folded=true;
  await H.open(c); await openPass(c);
  await c.fill('#pass','wrong words entirely'); await c.click('#pass-set'); await H.sleep(2500);
  T.eq(await c.evaluate(()=>data.notes.length),0,'it does not get the notes');
  const word=await c.textContent('#syncword'), state=await c.textContent('#pass-state');
  T.ok(/not|wrong|match|cannot|can’t|unlock/i.test(word+' '+state),'and it says something is wrong: “'+(word+' — '+state).slice(0,100)+'”');
  T.ok(!(await c.evaluate(()=>JSON.stringify(data.notes))).includes('something written'),'nothing of his leaks through');

  T.section('The same device with the right one');
  await c.fill('#pass','correct horse battery'); await c.click('#pass-set');
  await c.waitForFunction(()=>data.notes.length>0,null,{timeout:12000});
  T.eq(await c.evaluate(()=>data.notes[0].text),'idea something written before any passphrase','it unlocks and the notes arrive');
  T.eq(await c.textContent('#pass-val'),'set','and it says so');
  await H.close(c);

  T.section('Forgetting it');
  await c.evaluate(()=>new Promise(res=>{                 /* the key lives in two places on the phone; lose both */
    localStorage.removeItem('notes-v1-key');
    const r=indexedDB.open('app-db',1);
    r.onsuccess=()=>{ const t=r.result.transaction('kv','readwrite'); t.objectStore('kv').delete('notes-v1-key'); t.oncomplete=res; t.onerror=res; };
    r.onerror=res; }));
  await c.reload(); await H.open(c);
  T.eq(await c.evaluate(()=>data.notes.length),1,'the notes already on the phone are still there');
  await c.waitForFunction(()=>/passphrase/i.test(document.getElementById('syncword').textContent),null,{timeout:8000}).catch(()=>{});
  T.ok(/passphrase/i.test(await c.textContent('#syncword')),'but it asks for the passphrase again before syncing: “'+await c.textContent('#syncword')+'”');
  T.eq(A.errors.filter(e=>!/40[0-9]/.test(e)),[],'no page errors on the first device');
  T.eq(B.errors.filter(e=>!/40[0-9]|decrypt|operation-specific/i.test(e)),[],'none on the second');
  console.log('\n'+T.pass+' passed, '+T.fail+' failed'); await b.close(); srv.close(); process.exit(0);
 }catch(e){ console.log('THREW '+e.message.split('\n').slice(0,4).join(' | ')); process.exit(1); } })();
