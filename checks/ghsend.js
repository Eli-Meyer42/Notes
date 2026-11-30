// Sending the log to GitHub, against a stand-in for api.github.com.
const {chromium,startServer,newDevice,T,H}=require('./harness');
(async()=>{
  const srv=await startServer(); const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome'});
  const dev=await newDevice(browser), page=dev.page, puts=[]; let mode='ok';
  await dev.ctx.route('https://api.github.com/**',async r=>{
    const q=r.request();
    if(q.method()==='PUT'){ const b=JSON.parse(q.postData()); const body=JSON.parse(Buffer.from(b.content,'base64').toString('utf8'));
      if(mode==='401') return r.fulfill({status:401,body:'{}'});
      if(puts.some(p=>p.url===q.url())) return r.fulfill({status:422,body:'{}'});
      puts.push({url:q.url(),auth:q.headers()['authorization'],msg:b.message,body}); return r.fulfill({status:201,contentType:'application/json',body:'{}'}); }
    const hit=puts.find(p=>p.url===q.url()); return r.fulfill(hit?{status:200,contentType:'application/json',body:JSON.stringify(hit.body)}:{status:404,body:'{}'});
  });
  try{
    T.section('No token');
    await H.open(page); await H.addNote(page,'idea first');
    await page.click('#gear'); await H.waitSheet(page,'sheet-set');
    T.ok((await page.textContent('#ghstate')).startsWith('Not sending: no GitHub token'),'says plainly that nothing is being sent');
    await page.evaluate(()=>sendLog(true,false)); await H.sleep(250);
    T.eq(await H.toast(page),'Paste a GitHub token first.','sending asks for a token');
    await H.close(page);
    T.section('Token saved by the Shopping app on the same device');
    await page.evaluate(()=>localStorage.setItem('shop-gh-1','tok_from_shopping'));
    await page.reload(); await H.open(page); await H.sleep(300);
    await page.click('#gear'); await H.waitSheet(page,'sheet-set');
    T.ok((await page.textContent('#ghstate')).startsWith('Sending to Eli-Meyer42/shopping-logs.'),'Notes picks up the Shopping token by itself');
    await page.evaluate(()=>sendLog(true,false)); await page.waitForFunction(()=>ghMeta.n>0);
    T.eq(puts.length,1,'one file written');
    T.ok(/\/repos\/Eli-Meyer42\/shopping-logs\/contents\/notes\/logs\/d[a-z0-9]{5}\/b000\/n000000000\.json$/.test(puts[0].url),'under notes/logs/<device>/ in the shared repo',puts[0].url);
    T.eq(puts[0].auth,'Bearer tok_from_shopping','using that token');
    const b=puts[0].body;
    T.ok(b.app==='Notes'&&b.from===0&&b.to===b.entries.length-1&&b.entries.some(e=>e[1]==='note-add')&&b.rules.length===6,'file carries numbered entries, the build, the device and the rules');
    T.ok((await H.toast(page)).startsWith('Log sent:'),'and says it was sent');
    const n1=await page.evaluate(()=>ghMeta.n);
    await page.evaluate(()=>sendLog(true,false)); await H.sleep(500);
    T.ok(puts.length===2&&puts[1].body.from===n1,'the next send starts at the next number: nothing twice, nothing skipped');
    await H.close(page);
    T.section('Leaving the app sends by itself');
    await H.addNote(page,'todo second'); const before=puts.length;
    await page.evaluate(()=>{ Object.defineProperty(document,'hidden',{value:true,configurable:true}); document.dispatchEvent(new Event('visibilitychange')); });
    await H.sleep(700);
    T.ok(puts.length===before+1&&puts[before].body.entries.some(e=>e[1]==='note-add'&&/todo second/.test(e[2])),'leaving the app sends what was waiting');
    await page.evaluate(()=>{ Object.defineProperty(document,'hidden',{value:false,configurable:true}); document.dispatchEvent(new Event('visibilitychange')); });
    T.section('A send that landed without an answer');
    await H.addNote(page,'idea third');
    await page.evaluate(()=>{ ghMeta.n=0; });
    await page.evaluate(()=>sendLog(false,false)); await H.sleep(900);
    T.ok(await page.evaluate(()=>unsentCount()<=2),'finding the file already there, it reads how far that went and carries on after it');
    T.section('A refused token');
    mode='401'; await H.addNote(page,'idea fourth');
    await page.click('#gear'); await H.waitSheet(page,'sheet-set'); await page.evaluate(()=>sendLog(true,false)); await H.sleep(500);
    T.eq(await page.textContent('#ghstate'),'Not sent: the token was refused (expired or revoked).','a refused token is explained, and nothing is marked as sent');
    mode='ok'; await page.fill('#gh-token','tok_new'); await page.click('#gh-save'); await H.sleep(600);
    T.ok(puts[puts.length-1].auth==='Bearer tok_new'&&await page.inputValue('#gh-token')==='','pasting a new token saves it, clears the box and sends');
    T.eq(dev.errors.filter(e=>!/40[14]|422/.test(e)),[],'zero page errors beyond the stand-in’s deliberate failures');
  }catch(e){ T.fail++; console.log('  FAIL threw: '+e.message.split('\n')[0]); }
  console.log('\n'+T.pass+' passed, '+T.fail+' failed'); await browser.close(); srv.close(); process.exit(T.fail?1:0);
})();
