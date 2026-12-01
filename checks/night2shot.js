const {chromium,startServer,newDevice,makeCloud,H}=require('./harness');
(async()=>{ const srv=await startServer(); const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});
  for(const scheme of ['light','dark']){
    const dev=await newDevice(b,{cloud:makeCloud(),context:{viewport:{width:384,height:832},colorScheme:scheme}}), page=dev.page; page.__folded=true;
    await H.open(page);
    const hand=(t,ty)=>page.evaluate(([x,y])=>{ const n=addNote(x,'typed',null); n.type=liveTypes().find(z=>z.name===y).id; n.typeBy='hand'; n.rule=''; save(); },[t,ty]);
    for(const t of ['Reflections on the week and how it went','Reflections on League and why it tires me','Reflections on the trip to Israel']) await hand(t,'Thought');
    await H.addNote(page,'idea a thought about the garden');
    await H.addNote(page,'todo call the bank');
    await page.reload(); await H.open(page);
    await page.click('#nav button[data-id="rules"]'); await H.sleep(500);
    await page.screenshot({path:'/tmp/n2-'+scheme+'-rules.png'});
    await page.evaluate(()=>document.getElementById('main').scrollIntoView&&window.scrollTo(0,520)); await H.sleep(300);
    await page.screenshot({path:'/tmp/n2-'+scheme+'-ideas.png'});
    await page.click('#nav button[data-id="notes"]'); await H.sleep(350);
    const cdp=await dev.ctx.newCDPSession(page);
    const r=await page.locator('#main .note:has-text("garden") .ncard').first().boundingBox();
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:Math.round(r.x+r.width/2),y:Math.round(r.y+r.height/2)}]});
    await H.sleep(700); await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]}); await H.sleep(400);
    await page.click('#menu-file'); await H.sleep(300);
    await page.screenshot({path:'/tmp/n2-'+scheme+'-menu.png'});
    await page.close();
  }
  await b.close(); srv.close(); process.exit(0); })();
