const {chromium,startServer,newDevice,makeCloud,H}=require('./harness');
(async()=>{ const srv=await startServer(); const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});
  for(const scheme of ['light','dark']){
    const dev=await newDevice(b,{cloud:makeCloud(),speech:true,context:{viewport:{width:384,height:832},colorScheme:scheme}}), page=dev.page; page.__folded=true;
    await H.open(page);
    await page.evaluate(()=>{ data.rules.unshift({id:'r-g',cond:'starts',words:['game notes'],type:addType('Idea').id,label:'',pin:false,on:true,rw:['strip','ticks','tidy'],pos:-5,del:false,u:Date.now()}); save(); });
    await H.addNote(page,'game notes: the nudge button is buggy\nCards with conditions should glow');
    await H.addNote(page,'todo call the bank about the blocked card');
    await H.addNote(page,'Packing\n- [ ] passport\n- [x] charger\n- [ ] snacks');
    await H.addNote(page,'זה פתק בעברית על הטיול שלנו');
    await H.addNote(page,'A quiet thought about the evening light.');
    await page.evaluate(()=>{ const n=data.notes.find(x=>/quiet thought/.test(x.text));
      applyProp({id:'x',kind:'file',note:n.id,ask:true,why:'Two different things in one note.'}); n.pinned=true; save(); draw(); });
    await H.sleep(400); await page.screenshot({path:'/tmp/rv-'+scheme+'-list.png'});
    await page.click('#main .note.rw .ncard'); await page.waitForSelector('#sheet-note.on'); await H.sleep(300);
    await page.click('#note-chg-grp>summary'); await H.sleep(300); await page.screenshot({path:'/tmp/rv-'+scheme+'-chg.png'});
    await page.evaluate(()=>closeSheets()); await H.sleep(200);
    await page.click('#gear'); await page.waitForSelector('#sheet-set.on'); await H.sleep(300);
    await page.click('#sheet-set details.grp>summary:has-text("History")'); await H.sleep(300);
    await page.screenshot({path:'/tmp/rv-'+scheme+'-set.png'});
    await page.close();
  }
  await b.close(); srv.close(); process.exit(0); })();
