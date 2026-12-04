const {chromium,startServer,newDevice,H}=require('./harness');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{ const srv=await startServer(); const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});
  const dark=process.argv[2]==='dark', sfx=dark?'-dark':'';
  const dev=await newDevice(b,{context:{viewport:{width:384,height:860},colorScheme:dark?'dark':'light'}}), page=dev.page;
  await H.open(page);
  await page.evaluate(()=>{
    const M=addType('Memory').id;
    ['the balcony at night and the light on the water','the drive up north with the windows down','what the baby did with the ceiling fan']
      .forEach(t=>{ const n=addNote('Something about '+t,'typed',null); n.type=''; n.typeBy=''; });
    const src=addNote('Packing for the trip: passports and the charger','typed',addType('List').id);
    aiProps=[];
    data.notes.filter(n=>!n.type).forEach((n,i)=>aiProps.push({id:'g'+i,src:'ai',kind:'file',note:n.id,type:'Memory',
      why:['It is a moment, like his other memories.','Same shape as the balcony one.','A moment of his own.'][i]}));
    save(); openProps();
  });
  await sleep(700); await page.screenshot({path:'/home/claude/shots/new-group'+sfx+'.png'});
  await page.evaluate(()=>closeSheets()); await sleep(400);
  await page.evaluate(()=>{ const n=addNote('Also for the trip, the sun cream and the passports','typed',null); save(); draw(); openCombine(n.id); });
  await sleep(700); await page.screenshot({path:'/home/claude/shots/new-comb'+sfx+'.png'});
  await b.close(); srv.close(); process.exit(0); })();
