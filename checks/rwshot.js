const {chromium,startServer,newDevice,makeCloud,H}=require('./harness');
(async()=>{ const srv=await startServer(); const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});
  for(const scheme of ['light','dark']){
    const dev=await newDevice(b,{cloud:makeCloud(),context:{viewport:{width:384,height:832},colorScheme:scheme}}), page=dev.page; page.__folded=true;
    await H.open(page);
    await page.evaluate(()=>{ data.rules.unshift({id:'r-app',cond:'starts',words:['game notes'],type:addType('Idea').id,label:'',pin:false,on:true,rw:['strip','ticks','tidy'],pos:-5,del:false,u:Date.now()}); save(); });
    await H.addNote(page,'game notes: the nudge button is buggy and should go from -1 to nothing to plus 1\nCards that have conditions should glow if the conditions are met\n\n\nthe timer drifts   ');
    await H.addNote(page,'game notes: loot boxes should shake before they open');
    await page.evaluate(()=>{ localStorage.setItem('notes-v1-rwuse',JSON.stringify({'ticks.undone':9,'ticks.kept':1,'strip.kept':7,'strip.undone':1})); });
    await H.sleep(400); await page.screenshot({path:'/tmp/rw-'+scheme+'-list.png'});
    await page.click('#main .note.rw .ncard'); await page.waitForSelector('#sheet-note.on'); await H.sleep(300);
    await page.click('#note-chg-grp>summary'); await H.sleep(350); await page.screenshot({path:'/tmp/rw-'+scheme+'-panel.png'});
    await page.evaluate(()=>closeSheets()); await H.sleep(200);
    await page.click('#nav button[data-id="rules"]'); await H.sleep(350);
    await page.click('.rules li.rule:first-of-type [data-act="edit-rule"]'); await page.waitForSelector('#sheet-rule.on'); await H.sleep(300);
    await page.evaluate(()=>document.getElementById('sheet-rule').scrollTo(0,260)); await H.sleep(250);
    await page.screenshot({path:'/tmp/rw-'+scheme+'-rule.png'});
    await page.close();
  }
  await b.close(); srv.close(); process.exit(0); })();
