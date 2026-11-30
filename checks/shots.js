const {chromium,startServer,newDevice,T,H}=require('./harness');
(async()=>{
  const srv=await startServer();
  const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome'});
  const dev=await newDevice(browser,{speech:true}), page=dev.page;
  const shot=async name=>{ await H.sleep(380); await page.screenshot({path:'shots/'+name+'.png'}); };
  await H.open(page); await shot('01-empty');
  const samples=[
    'question does the dryer vent need cleaning every year',
    'Thought: the rules should be boring and predictable. Anything clever can wait for the AI pass.',
    'https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API',
    'saturday\n- mow the lawn\n- return library books\n- wash the car\n- fix the gate latch',
    'remind me to move the car before 8',
    'something about the garage door making a noise again, look into it',
    'app idea: one button that starts recording and files the note by its first word',
    'todo call the bank about the wire fee',
    'idea color the tabs by type so the grid reads at a glance',
    'left the spare key with the neighbor'
  ];
  for(const s of samples) await H.addNote(page,s);
  await page.evaluate(()=>{ const now=Date.now();
    const lab=(n)=>addLabel(n).id, home=lab('Home'), trip=lab('Errands'), money=lab('Money');
    const f=s=>data.notes.find(n=>n.text.startsWith(s));
    f('todo call the bank').labels=[money]; f('todo call the bank').pinned=true;
    f('saturday').labels=[trip]; f('saturday').text='saturday\n- [x] mow the lawn\n- [x] return library books\n- wash the car\n- fix the gate latch';
    f('question does').labels=[home]; f('something about').labels=[home];
    data.notes.forEach(n=>n.updated=now); save(); draw(); });
  await page.evaluate(()=>document.getElementById('foot').classList.remove('on'));
  await shot('02-notes');
  await page.click('#tabs .tab:has-text("Unsorted")'); await shot('03-unsorted-tab');
  await page.click('#tabs .tab:has-text("Idea")'); await shot('04-idea-tab');
  await page.click('#tabs .tab:has-text("All")');
  await page.click('#fab'); await H.waitSheet(page,'sheet-new'); await shot('05-new-empty');
  await page.fill('#new-text','idea a weekly review that shows what stayed Unsorted'); await shot('06-new-idea');
  await page.fill('#new-text','need to think about the garage shelves'); await shot('07-new-unsorted');
  await page.click('#new-discard'); await H.waitSheet(page,null);
  await page.click('#fab-mic'); await H.waitSheet(page,'sheet-new'); await page.evaluate(()=>__sr.say('todo book the dentist',false)); await shot('08-new-voice');
  await page.click('#new-mic'); await page.click('#new-discard'); await H.waitSheet(page,null);
  await page.click('#main .note:has-text("todo call the bank") .ntab'); await H.waitSheet(page,'sheet-note'); await shot('09-note');
  await H.close(page);
  await page.click('#main .note:has-text("developer.mozilla") .ntab'); await H.waitSheet(page,'sheet-note'); await shot('10-note-link');
  await H.close(page);
  await page.click('#btn-labels'); await H.waitSheet(page,'sheet-labels'); await shot('11-labels'); await H.close(page);
  await page.click('#btn-search'); await page.fill('#q','garage'); await shot('12-search'); await page.click('#btn-search');
  await page.click('#nav button[data-id="rules"]'); await shot('13-rules');
  await page.fill('#try','remember to pay the electrician'); await page.evaluate(()=>window.scrollTo(0,document.body.scrollHeight)); await shot('14-rules-bottom');
  await page.evaluate(()=>window.scrollTo(0,0));
  await page.click('#main [data-act="add-rule"]'); await H.waitSheet(page,'sheet-rule'); await page.selectOption('#rule-cond','contains'); await page.fill('#rule-words','garage, dryer'); await shot('15-rule-new'); await H.close(page);
  await page.click('#main [data-act="edit-type"]:has-text("Link")'); await H.waitSheet(page,'sheet-type'); await shot('16-type'); await H.close(page);
  await page.click('#nav button[data-id="archive"]'); await shot('17-archive-empty');
  await page.click('#nav button[data-id="notes"]');
  await page.click('#gear'); await H.waitSheet(page,'sheet-set'); await shot('18-settings');
  await page.evaluate(()=>{ const s=document.getElementById('sheet-set'); s.scrollTop=s.scrollHeight; }); await shot('19-settings-bottom'); await H.close(page);
  await page.click('#gear'); await H.waitSheet(page,'sheet-set'); await page.click('#seg-layout button[data-id="list"]'); await H.close(page); await shot('20-list-layout');
  await page.click('#gear'); await H.waitSheet(page,'sheet-set'); await page.click('#seg-layout button[data-id="grid"]'); await H.close(page);
  // toast
  await page.click('#main .note:has-text("left the spare key") .ntab'); await H.close(page); await H.menu(page,'left the spare key'); await page.click('#note-arch'); await H.waitSheet(page,null); await shot('21-toast-undo');
  // small phone and desktop
  await page.setViewportSize({width:340,height:700}); await H.sleep(300); await shot('22-small-phone');
  await page.setViewportSize({width:1280,height:800}); await H.sleep(300); await shot('23-desktop');
  await page.click('#nav button[data-id="rules"]'); await shot('24-desktop-rules');
  console.log('errors:',JSON.stringify(dev.errors));
  await browser.close(); srv.close();
})();
