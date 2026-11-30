// The risky corners: two devices at once, a suggestion for a note that moved on,
// importing the same export twice, and a type deleted on one device while in use on another.
const {chromium,startServer,newDevice,makeCloud,T,H}=require('./harness');
const fs=require('fs');
(async()=>{ try{ const srv=await startServer(); const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});
  const cloud=makeCloud();
  const A=await newDevice(b,{cloud,context:{viewport:{width:384,height:832}}});
  const B=await newDevice(b,{cloud,context:{viewport:{width:384,height:832}}});
  const a=A.page, c=B.page;
  await H.open(a); await H.pass(a,'correct horse battery');
  await H.addNote(a,'idea the shared note everyone edits');
  await H.sleep(1500);
  await H.open(c); await H.pass(c,'correct horse battery');
  await c.waitForFunction(()=>data.notes.length===1,null,{timeout:9000});

  T.section('Both devices edit the same note');
  await a.evaluate(()=>{ const n=data.notes[0]; n.text=n.text+'\nline from the phone'; n.updated=Date.now(); save(); });
  await c.evaluate(()=>{ const n=data.notes[0]; n.text=n.text+'\nline from the tablet'; n.updated=Date.now()+5000; save(); });
  await H.sleep(2500);
  const ta=await a.evaluate(()=>data.notes[0].text), tc=await c.evaluate(()=>data.notes[0].text);
  T.eq(ta,tc,'both devices end up with the same text');
  T.ok(/tablet/.test(ta),'the later edit is the one that stands');
  T.eq(await a.evaluate(()=>data.notes.length),1,'and it is still one note, not two');

  T.section('A note deleted here while it is being edited there');
  await H.addNote(a,'todo the note that gets deleted underneath');
  await H.sleep(1800);
  await c.waitForFunction(()=>data.notes.length===2,null,{timeout:9000});
  await c.evaluate(()=>{ const n=data.notes.find(x=>/deleted underneath/.test(x.text)); n.text='edited just as it went'; n.updated=Date.now(); save(); });
  await a.evaluate(()=>{ const n=data.notes.find(x=>/deleted underneath/.test(x.text)); n.trashed=true; n.updated=Date.now()+4000; save(); });
  await H.sleep(2500);
  T.eq(await c.evaluate(()=>data.notes.find(x=>/edited just as it went|deleted underneath/.test(x.text)).trashed),true,'the delete wins when it came later');
  T.eq(await a.evaluate(()=>data.notes.filter(n=>!n.trashed).length),await c.evaluate(()=>data.notes.filter(n=>!n.trashed).length),'and both agree on what is left');

  T.section('A suggestion for a note that has moved on');
  const id=await a.evaluate(()=>data.notes[0].id);
  await a.evaluate(i=>{ props={id:'p1',items:[{id:'p1-1',kind:'edit',note:i,text:'the suggested wording',seen:{[i]:1}}]}; fillProps&&0; openProps(); },id);
  await H.sleep(400);
  T.ok(/chang|since|different/i.test(await a.textContent('#sheet-props')),'the card warns that the note changed since I read it');
  await a.evaluate(()=>closeSheets());

  T.section('Importing the same backup twice');
  const dump=await a.evaluate(()=>JSON.stringify(snap()));
  fs.writeFileSync('/tmp/backup.json',dump);
  const before=await a.evaluate(()=>data.notes.length);
  for(let i=0;i<2;i++){
    await a.click('#gear'); await H.waitSheet(a,'sheet-set');
    const fc=a.waitForEvent('filechooser'); await a.click('#imp'); await (await fc).setFiles('/tmp/backup.json');
    await H.sleep(900); await H.close(a);
  }
  T.eq(await a.evaluate(()=>data.notes.length),before,'restoring the same backup twice adds nothing the second time');
  T.ok(await a.evaluate(()=>data.notes.filter(n=>!n.trashed).length)>0,'and the notes are all still there');

  T.section('A type deleted on one device while the other is using it');
  await a.evaluate(()=>{ const t=liveTypes()[0]; const n=data.notes.find(x=>!x.trashed); n.type=t.id; n.typeBy='hand'; n.updated=Date.now(); save(); });
  await H.sleep(1500);
  await c.evaluate(()=>{ const t=liveTypes()[0]; t.del=true; t.u=Date.now()+5000; save(); });
  await H.sleep(2500);
  T.eq(await a.evaluate(()=>{ const n=data.notes.find(x=>!x.trashed); return typeName(n); }),'Unsorted','the note falls back to Unsorted rather than showing a dead type');
  T.ok(await a.evaluate(()=>!document.querySelector('#main .note .ntab.tint[style*="undefined"]')),'and nothing on the card breaks');
  T.eq(A.errors.filter(e=>!/40[0-9]/.test(e)),[],'no page errors on the first device');
  T.eq(B.errors.filter(e=>!/40[0-9]/.test(e)),[],'none on the second');
  console.log('\n'+T.pass+' passed, '+T.fail+' failed'); await b.close(); srv.close(); process.exit(0);
 }catch(e){ console.log('THREW '+e.message.split('\n').slice(0,4).join(' | ')); process.exit(1); } })();
