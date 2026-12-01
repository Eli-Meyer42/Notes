const {chromium,startServer,newDevice,makeCloud,H}=require('./harness');
(async()=>{ const srv=await startServer(); const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});
  for(const scheme of ['light','dark']){
    const dev=await newDevice(b,{cloud:makeCloud(),context:{viewport:{width:384,height:832},colorScheme:scheme}}), page=dev.page; page.__folded=true;
    await H.open(page);
    await page.evaluate(()=>{ data.rules.unshift({id:'r-app',cond:'starts',words:['game notes'],type:addType('Idea').id,label:'',pin:false,on:true,rw:['strip','ticks','tidy'],pos:-5,del:false,u:Date.now()}); save(); });
    await H.addNote(page,'game notes: the nudge button is buggy\nCards with conditions should glow\nthe timer drifts');
    await H.addNote(page,'todo call the bank about the blocked card');
    await H.addNote(page,'Packing\n- [ ] passport\n- [x] charger\n- [ ] snacks');
    await H.addNote(page,'זה פתק בעברית על הטיול שלנו לישראל');
    await H.addNote(page,'A quiet thought about the way the evening light comes through the window.');
    await page.evaluate(()=>{ const n=data.notes.find(x=>/quiet thought/.test(x.text)); n.ask=true; n.pinned=true; save(); draw(); });
    await H.sleep(400); await page.screenshot({path:'/tmp/fin-'+scheme+'-1.png'});
    await page.evaluate(()=>{ ui.tab='changed'; draw(); }); await H.sleep(300); await page.screenshot({path:'/tmp/fin-'+scheme+'-2.png'});
    await page.evaluate(()=>{ ui.tab='all'; draw(); });
    await page.click('#nav button[data-id="rules"]'); await H.sleep(350); await page.screenshot({path:'/tmp/fin-'+scheme+'-3.png'});
    await page.close();
  }
  await b.close(); srv.close(); process.exit(0); })();
