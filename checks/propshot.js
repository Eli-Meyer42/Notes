const {chromium,startServer,newDevice,makeCloud,H}=require('./harness');
(async()=>{ const srv=await startServer(); const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});
  const dev=await newDevice(b,{cloud:makeCloud(),context:{viewport:{width:384,height:832}}}), page=dev.page;
  await H.open(page);
  await H.addNote(page,'Reflections on League of Legends\nI realized that being able to play League was really nice cuz it gave me a good break, but it was actually making me feel more pent up.');
  await H.addNote(page,'cool moments\nHe freezes time for what seems like a second');
  await H.addNote(page,'Cool Scenes\nThen, for just a moment, time stops.');
  await H.addNote(page,'karaoke recipe');
  await H.addNote(page,'Packing\n- [ ] passport\n- [ ] charger');
  await page.evaluate(()=>{
    const id=t=>data.notes.find(n=>n.text.startsWith(t)).id;
    props={id:'r9',note:'A few things.',items:[
      {id:'a1',kind:'edit',note:id('Reflections'),text:'I realized that being able to play League was really nice cuz it gave me a good break, but it was actually making me feel more pent up.',drops:['Reflections on League of Legends'],why:'A spoken reflection. You said the title can go.',seen:{[id('Reflections')]:data.notes.find(n=>n.text.startsWith('Reflections')).updated}},
      {id:'a2',kind:'combine',sources:[id('cool moments'),id('Cool Scenes')],text:'Cool Scenes\n\nVerbatim\nHe freezes time for what seems like a second\n\nCleaned up\nThen, for just a moment, time stops.',archived:false,why:'Your original dictation, kept with the cleaned-up version underneath.'},
      {id:'a3',kind:'file',note:id('karaoke'),type:'Recipes',why:'A recipe you still have to write.'},
      {id:'a4',kind:'split',note:id('Packing'),parts:['Packing\n- [ ] passport','- [ ] charger'],type:'List',partTypes:['List','']},
      {id:'a5',kind:'label',name:'Book - Dump Spot',remove:true,why:'The Story type and its two labels replace this one.'}
    ]};
    openProps();
  });
  await H.sleep(600); await page.screenshot({path:'/tmp/prop1.png'});
  await page.evaluate(()=>document.getElementById('sheet-props').scrollTo(0,700)); await H.sleep(300); await page.screenshot({path:'/tmp/prop2.png'});
  await page.evaluate(()=>document.getElementById('sheet-props').scrollTo(0,1500)); await H.sleep(300); await page.screenshot({path:'/tmp/prop3.png'});
  await b.close(); srv.close(); process.exit(0); })();
