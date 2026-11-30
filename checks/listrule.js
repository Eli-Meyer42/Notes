// The list rule, against the shapes that actually turn up in his notes.
const {chromium,startServer,newDevice,makeCloud,T,H}=require('./harness');
const CASES=[
 [true ,'Passport',"Passport\n- [ ] Birth certificate\n- [ ] Form DS-11\n- [ ] Photo 2x2\n- [ ] Both parents present\n- [ ] $100 fee"],
 [true ,'Under the Bed',"Under the Bed\n• Yoga ball\n\n• Curtains\n\n• Dremel\n\n• Camping chairs"],
 [true ,'a numbered packing list',"Packing\n1. passport\n2. charger\n3. snacks\n4. book"],
 [true ,'a list with no title',"- milk\n- eggs\n- bread"],
 [false,'a reflection with two numbered points',"The two aspects of what's bothering me is\n1. It's one thing to do something out of respect, but another to do something because you are hiding it. We probably would've done it anyway but framing it as Abba doesn't know is different than it's the respectful thing to do.\n2. If I would say no that would mean we are not invited?"],
 [false,'a long reflection with bullet summary points',"Reflections on Time & Bandwidth\n\nVerbatim: Add to my notes that I'm a little bit tired right now and I was thinking about how I feel a little bit tired and I need to really figure out how to make time for myself.\n\n• Current State: Feeling a bit tired and recently had an emotional release, which underscores the point being made here.\n\n• The Dilemma: Finding personal time, because the main window to chill without the baby is during breastfeeding."],
 [false,'a two-line thought',"I'm a 40-year-old. Relax.\nNothing to worry about."],
 [false,'a story fragment',"Main character gets an ability that has a high percentage mana cost so people don't take it even though it's good but main character manages to make a build in which his maximum mana is extremely low anyway"],
 [false,'one line with a dash in it',"Call the bank - the card is blocked"],
];
(async()=>{ try{ const srv=await startServer(); const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});
  const dev=await newDevice(b,{cloud:makeCloud()}), page=dev.page;
  await H.open(page);
  T.section('What counts as a list');
  for(const [want,name,text] of CASES){
    const got=await page.evaluate(t=>isChecklist(t),text);
    T.eq(got,want,(want?'a list: ':'not a list: ')+name);
  }
  T.section('And what the rules do with them');
  for(const [want,name,text] of CASES){
    const type=await page.evaluate(t=>{ const c=classify(t); return c?c.type.name:'Unsorted'; },text);
    if(want) T.eq(type,'List',name+' is filed as a List');
    else T.ok(type!=='List',name+' is not filed as a List (it is '+type+')');
  }
  console.log('\n'+T.pass+' passed, '+T.fail+' failed'); await b.close(); srv.close(); process.exit(0);
 }catch(e){ console.log('THREW '+e.message.split('\n').slice(0,3).join(' | ')); process.exit(1); } })();
