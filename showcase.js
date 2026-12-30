// البروفة تستخدم العرض نفسه محليًا بلا إنشاء غرفة أو إرسال أي بيانات.
window.StagePreview={
 start(update,code){
   const r=P7.create(code,'بروفة مسرح 30','الصقور','النمور',true),s=r.party7State;
   for(const [i,name] of ['محمد','فهد','بدر','سلمان','باسم','سعود'].entries())P7.join(r,P7.uid(),{name,team:i%2?'b':'a',role:i<2?'boss':'player'});
   P7.join(r,P7.uid(),{role:'display'});
   const me=r.members.find(m=>m.role==='display');
   let timer,auto=true,index=-1,prank=0,count=0;
   s.teams.a.score=70;s.teams.b.score=75;
   const run=()=>update(P7.view(r,'display'),me);
   function schedule(fn,ms){clearTimeout(timer);if(auto)timer=setTimeout(fn,ms)}
   function draw(k){
     index++;count++;
     const kind=k||[10,9,8,1,2,7,3,4,5,6][index%10];
     const ix=kind===10?(new URLSearchParams(location.search).has("case")?Math.min(110,Math.max(0,(parseInt(new URLSearchParams(location.search).get("case"),10)||1)-1)):2):kind===9?66:kind===8?44:Math.floor(index/9)%MasrahQuestions[kind].length;
     const [prompt,key,value,art,level]=MasrahQuestions[kind][ix];
     const q=s.currentRound={id:P7.uid(),number:count,kind,level,index:ix,startedAt:null,finishedAt:null,pausedMs:0,players:P7.roster(r).map(m=>m.id),value:value||0,duration:kind===2?(8-level)*1000:0,tries:{a:0,b:0},cool:{a:0,b:0},delta:{a:0,b:0},marks:{}};
     if(kind===10){q.file=art;if(new URLSearchParams(location.search).get('mae')==='1')r.queue=[]} if(kind===9){q.unit=art;q.category='هندسة'}
     r.card={prompt,key,art,source:MasrahQuestions[kind][ix][5],example:MasrahQuestions[kind][ix][6]};r.answers={};r.order={a:[],b:[]};
     if(kind===3){
       r.card.items=key.split('|');r.order.a=r.card.items.map((_,i)=>i+1).reverse();r.order.b=[...r.order.a]
     }
     s.phase='intro';s.revealed=false;s.over=false;s.buzz={tried:[]};s.until=Date.now()+4000;s.span=4000;s.result='';
     run();schedule(begin,4000)
   }
   function begin(){
     const q=s.currentRound;q.startedAt=Date.now();if(q.kind===10)q.deadline=q.startedAt+q.file.sec*1000;s.phase='playing';s.until=0;run();
     if(q.kind===10){schedule(()=>finish(true),Math.min(q.file.sec*1000,26000));return}
     if(q.kind===9){schedule(()=>{r.guesses={a:'900',b:'800'};q.tries={a:1,b:1};P7.control(r,'nearShow',q.id);run();schedule(()=>{P7.advance(r);run();schedule(()=>{P7.control(r,'nearPay',q.id);run();schedule(()=>draw(),5000)},3400)},4300)},2400);return}
     if(q.kind===8){schedule(()=>{q.lock=true;run();schedule(()=>{q.tries={a:1,b:1};q.show=Date.now();q.showcase={a:'ميسي',b:'دي ماريا'};run();schedule(()=>{q.open='لافيتزي';run();schedule(()=>{r.card.key=q.open;s.result='الهوست اختار العنف اليوم!';for(const t of ['a','b']){q.delta[t]=-5;s.teams[t].score-=5}finish(false)},2600)},4150)},2000)},1500);return}
     if(q.kind===1)schedule(()=>{buzz();schedule(()=>{wrong();schedule(()=>{buzz();schedule(()=>finish(true),1700)},2200)},2000)},4100);
     else if(q.kind===3){
       let i=0;
       const move=()=>{const v=r.order.a;v.unshift(v.splice(v.indexOf(v.length-i),1)[0]);i++;run();
         if(i<v.length)schedule(move,1250);else schedule(()=>finish(true),1000)};
       schedule(move,2100)
     }else if([4,5].includes(q.kind)){
       let i=0;
       const answer=()=>{
         const m=P7.roster(r)[i];r.answers[m.id]={text:q.kind===4?(i===5?'أخضر':'أزرق'):['تفاح','موز','عنب','توت','رمان','موز'][i]};i++;run();
         if(i<6)schedule(answer,800);else schedule(()=>{s.revealed=true;s.phase='judging';run();schedule(()=>finish(true),3500)},1100)
       };schedule(answer,2100);
     }else schedule(()=>finish(true),q.kind===7?30000:q.kind===2?11200:7500);
   }
   function buzz(){
     const team=s.buzz.lockedTo||'a';
     s.buzz={serverTimestamp:Date.now(),winner:r.members.find(m=>m.team===team),tried:[team]};s.phase='judging';run()
   }
   function wrong(){
     const team=s.buzz.winner?.team||'a',q=s.currentRound;
     q.lastMiss={at:Date.now(),team};q.delta[team]-=5;s.teams[team].score-=5;
     s.buzz={lockedTo:team==='a'?'b':'a',tried:[team]};s.phase='playing';run()
   }
   function finish(win){
     const q=s.currentRound,team=s.buzz.winner?.team||'a';
     if(q.kind===10&&s.phase==='playing'){q.closed=true;q.frozen=0;if(win){q.winner=team;q.delta[team]=q.value;s.teams[team].score+=q.value}P7.control(r,'fileReveal',{id:q.id});run();schedule(()=>draw(),s.span);return}
     if(win){
       const pts=P7.together(q.kind)?40:P7.points(q,P7.elapsed(s));
       q.delta[team]+=pts;s.teams[team].score+=pts;q.winner=team;
       s.result='فاز فريق '+s.teams[team].name+'  •  +'+pts
     }
     q.finishedAt=Date.now();s.phase='results';s.span=5000;s.until=q.finishedAt+5000;run();
     schedule(()=>draw(),5000)
   }
   function step(a){
     if(a==='act'){LivingStage.prank([1,3,2,4,6,7,10,8,0,5,9,11][prank++%12]);return}
     clearTimeout(timer);
     if(a==='stop'){auto=!auto;LivingStage.hold(!auto);if(!auto){if(s.phase==='intro')begin();else run()}else draw();return}
     if(a==='next'||a==='begin'){draw();if(!auto)begin();return}
     if(!s.currentRound||s.phase==='results'||s.currentRound.kind!==1&&a!=='win')draw(1);
     if(s.phase==='intro'){begin();clearTimeout(timer)}
     if(a==='buzz'){buzz();schedule(()=>finish(true),3400)}
     if(a==='wrong'){wrong();schedule(()=>draw(),4300)}
     if(a==='win')finish(true)
   }
   return {step,close(){clearTimeout(timer)},time:Date.now}
 }
};
