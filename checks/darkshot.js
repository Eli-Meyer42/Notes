const {chromium,startServer,newDevice,makeCloud,H}=require('./harness');
(async()=>{ const srv=await startServer(); const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});
  for(const scheme of ['light','dark']){
    const dev=await newDevice(b,{cloud:makeCloud(),context:{viewport:{width:384,height:832},colorScheme:scheme}}), page=dev.page;
    await H.open(page);
    await H.addNote(page,'idea a thought about the garden and what to plant in spring');
    await H.addNote(page,'todo call the bank about the card');
    await H.addNote(page,'Packing\n- [ ] passport\n- [x] charger');
    await page.evaluate(()=>{ const n=data.notes[0]; n.ask=true; save(); draw(); });
    await H.sleep(400); await page.screenshot({path:'/tmp/dark-'+scheme+'-list.png'});
    await page.click('#main .note:has-text("garden") .ncard'); await H.sleep(500); await page.screenshot({path:'/tmp/dark-'+scheme+'-note.png'});
    await page.evaluate(()=>closeSheets()); await page.click('#gear'); await H.sleep(500); await page.screenshot({path:'/tmp/dark-'+scheme+'-set.png'});
    console.log(scheme,'theme-color',await page.evaluate(()=>document.querySelector('meta[name=theme-color]').getAttribute('content')));
    const low=await page.evaluate(()=>{
      const bad=[]; const lum=c=>{ const m=c.match(/\d+/g); if(!m) return null; const [r,g,bl]=m.map(Number); return (0.2126*r+0.7152*g+0.0722*bl)/255; };
      document.querySelectorAll('#main *, .sheet.on *').forEach(e=>{ if(!e.textContent.trim()||e.children.length) return;
        const st=getComputedStyle(e), f=lum(st.color); let p=e, bg=null;
        while(p&&!bg){ const c=getComputedStyle(p).backgroundColor; if(c&&!/rgba\(0, 0, 0, 0\)/.test(c)) bg=lum(c); p=p.parentElement; }
        if(f!=null&&bg!=null&&Math.abs(f-bg)<0.16) bad.push((e.className||e.tagName)+' '+st.color+' on '+bg.toFixed(2)); });
      return bad.slice(0,8); });
    console.log(scheme,'low contrast:',low.length?low:'none');
    await page.close();
  }
  await b.close(); srv.close(); process.exit(0); })();
