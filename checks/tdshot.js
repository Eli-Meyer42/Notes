const {chromium,startServer,newDevice,H}=require('./harness');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{ const srv=await startServer(); const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});
  for(const dark of [false,true]){
    const dev=await newDevice(b,{context:{viewport:{width:384,height:860},colorScheme:dark?'dark':'light'}}), page=dev.page;
    await H.open(page);
    await page.evaluate(()=>{
      const t=todoType().id;
      const mk=(txt,o)=>{ const n=addNote(txt,'typed',t); Object.assign(n,o||{}); return n; };
      const src=addNote('Had a long week, lots going on with the apartment and the car','typed',addType('Journal').id);
      mk('Call the plumber about the leak under the sink',{pinned:true,created:Date.now()-9*86400000});
      mk('Book the car in for a service',{created:Date.now()-3*86400000});
      mk('Ring the dentist back',{from:src.id,typeBy:'ai',created:Date.now()-86400000});
      mk('Before the trip\n- [x] passports\n- [ ] charger\n- [ ] sun cream',{created:Date.now()-2*3600000});
      mk('Send Dovid the photos',{done:Date.now()-3600000});
      mk('Pay the parking ticket',{done:Date.now()-2*86400000});
      ui.tab=t; save(); draw();
    });
    await sleep(600);
    await page.screenshot({path:'/home/claude/shots/todo-'+(dark?'dark':'light')+'.png'});
    await page.evaluate(()=>{ document.querySelector('.tddone').open=true; draw(); document.querySelector('.tddone').open=true; });
    await sleep(400);
    await page.screenshot({path:'/home/claude/shots/todo-done-'+(dark?'dark':'light')+'.png'});
  }
  await b.close(); srv.close(); process.exit(0); })();
