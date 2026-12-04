// Everything the AI and the to-do list add has to survive sync, backup and a second phone.
const {chromium,startServer,newDevice,makeCloud,T,H}=require('./harness');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{ try{ const srv=await startServer(); const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});
  const cloud=makeCloud();
  const one=await newDevice(b,{cloud}), two=await newDevice(b,{cloud});
  const A=one.page, B=two.page; A.__folded=true; B.__folded=true;
  const pass=async page=>{ await page.click('#gear'); await page.waitForSelector('#sheet-set.on'); await sleep(250);
    await page.click('#sheet-set details.grp>summary:has-text("Passphrase")'); await sleep(200);
    await page.fill('#pass','correct horse battery'); await page.click('#pass-set');
    await page.waitForFunction(()=>!!encKey,null,{timeout:15000}); await H.close(page); await sleep(250); };
  await H.open(A); await pass(A);

  T.section('Set up on the first phone');
  await A.evaluate(()=>{
    const td=addType('To-do').id, M=addType('Memory').id;
    const t=typeById(M); t.def='A moment I want to be able to go back to.'; t.u=Date.now();
    const src=addNote('a journal entry with a job buried in it','typed',addType('Journal').id);
    const done=addNote('Send Dovid the photos','typed',td); done.done=Date.now()-3600000;
    const from=addNote('Ring the dentist back','typed',td); from.from=src.id; from.typeBy='ai';
    const tidied=addNote('Bought milk. Also the plumber.','typed',M);
    tidied.was='bought milk also the plumber'; tidied.aiedit='Dictation ran the two together.';
    tidied.aiwhy='It reads like one of his memories.'; tidied.typeBy='ai';
    t.ex=[tidied.id]; t.u=Date.now();
    data.rules.push({id:'r-learned',pos:nextPos(data.rules),del:false,cond:'starts',words:['recipe'],type:M,label:'',pin:false,on:true,rw:[],u:Date.now(),born:'ai',bad:1});
    save();
  });
  await sleep(1600);

  T.section('It all arrives on the second phone');
  await H.open(B); await pass(B); await sleep(2000);
  const got=await B.evaluate(()=>{
    const done=data.notes.find(n=>n.text.startsWith('Send Dovid')), from=data.notes.find(n=>n.text.startsWith('Ring the dentist'));
    const tidied=data.notes.find(n=>n.text.startsWith('Bought milk')), t=liveTypes().find(x=>x.name==='Memory');
    const r=data.rules.find(x=>x.id==='r-learned');
    return {done:!!done&&done.done>0,fromSet:!!from&&!!from.from&&!!noteById(from.from),fromBy:from&&from.typeBy,
      was:tidied&&tidied.was,aiedit:tidied&&tidied.aiedit,aiwhy:tidied&&tidied.aiwhy,def:t&&t.def,ex:t&&t.ex,born:r&&r.born,bad:r&&r.bad};
  });
  T.ok(got.done,'a ticked to-do is still ticked');
  T.ok(got.fromSet,'a to-do still knows which note it came out of');
  T.eq(got.fromBy,'ai','and that the AI filed it, not him');
  T.eq(got.was,'bought milk also the plumber','his own words are still kept beside the tidied note');
  T.eq(got.aiedit,'Dictation ran the two together.','with the reason it gave for changing the words');
  T.eq(got.aiwhy,'It reads like one of his memories.','and the reason it gave for filing it there');
  T.eq(got.def,'A moment I want to be able to go back to.','what he said a type means came across');
  T.eq(got.ex.length,1,'and the example he chose for it');
  T.eq([got.born,got.bad],['ai',1],'a rule the app learned arrives as a learned rule, with its corrections counted');

  T.section('A ticked to-do on one phone is ticked on the other');
  await B.evaluate(()=>{ const n=data.notes.find(x=>x.text.startsWith('Ring the dentist')); todoTick(n.id); });
  await sleep(2200);
  T.ok(await A.evaluate(()=>{ const n=data.notes.find(x=>x.text.startsWith('Ring the dentist')); return n.done>0; }),'ticking it there ticks it here');
  await A.evaluate(()=>{ const n=data.notes.find(x=>x.text.startsWith('Ring the dentist')); todoTick(n.id); });
  await sleep(2200);
  T.ok(await B.evaluate(()=>{ const n=data.notes.find(x=>x.text.startsWith('Ring the dentist')); return !n.done; }),'and unticking it comes back the other way');

  T.section('Through a backup and out again');
  const backup=await A.evaluate(()=>JSON.stringify(snap()));
  const after=await A.evaluate(j=>{ data=normalize(JSON.parse(j));
    const t=liveTypes().find(x=>x.name==='Memory'), n=data.notes.find(x=>x.text.startsWith('Send Dovid'));
    const tid=data.notes.find(x=>x.text.startsWith('Bought milk')), r=data.rules.find(x=>x.id==='r-learned');
    return {done:n.done>0,def:t.def,ex:t.ex.length,aiedit:tid.aiedit,aiwhy:tid.aiwhy,by:tid.typeBy,born:r.born}; },backup);
  T.eq(after,{done:true,def:'A moment I want to be able to go back to.',ex:1,aiedit:'Dictation ran the two together.',
    aiwhy:'It reads like one of his memories.',by:'ai',born:'ai'},'a backup carries every one of them');

  T.section('And what the cloud holds is still only scrambled');
  const raw=JSON.stringify(cloud.data['notes/main']||'');
  T.ok(!/Dovid|dentist|plumber|moment I want/.test(raw),'none of the words are readable in the cloud copy');
  T.ok(!/aiwhy|aiedit|typeBy/.test(raw),'not even the field names');
  T.eq(one.errors.concat(two.errors),[],'no page errors');
  console.log('\n'+T.pass+' passed, '+T.fail+' failed'); await b.close(); srv.close(); process.exit(T.fail?1:0);
 }catch(e){ console.log('THREW '+e.message.split('\n').slice(0,4).join(' | ')); process.exit(1); } })();
