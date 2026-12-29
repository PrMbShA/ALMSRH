/* المنطق المستقل عن العرض والنقل. الهوست وحده يغيّر حالة الغرفة. */
(function(scope){
'use strict';
const kinds=['','الجرس السريع','وش شفت؟','الترتيب','التوافق','الاختلاف','تخمين المعنى','الصورة المغبشة'];
const uid=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
const clean=(s,n=18)=>typeof s==='string'?s.replace(/[\x00-\x1f\u202a-\u202e\u2066-\u2069]/g,'').trim().replace(/\s+/g,' ').slice(0,n):'';
const team=name=>({name,score:0,flipUsed:false});
const buzz=()=>({winner:null,serverTimestamp:null,tried:[],lockedTo:null});
function create(code,title,a,b,local){
 const party7State={
   phase:'lobby',stage:{actors:true,crowd:true,film:true,calm:false},limit:0,difficulty:0,over:false,currentRound:null,pausedAt:null,buzz:buzz(),teams:{a:team(clean(a)||'الأحمر'),b:team(clean(b)||'الأخضر')},
   bossLock:{a:null,b:null},revealed:false,result:'',sound:{music:true,effects:true,crowd:true,levels:{music:28,effects:42,crowd:32}}
 };
 return {gameMode:'party7',protocol:341,id:uid(),code,title:clean(title,25)||'سهرة المسرح',local,rev:0,party7State,
   members:[],answers:{},order:{a:[],b:[]},updated:Date.now()};
}
const player=m=>m.role==='boss'||m.role==='player';
const roster=(room,t)=>room.members.filter(m=>player(m)&&(!t||t===m.team));
const byId=(room,id)=>room.members.find(m=>m.id===id);
const member=(room,key)=>room.members.find(m=>m.key===key);
const active=(room,id)=>room.party7State.currentRound?.players.includes(id);
const questionKind=room=>room.party7State.currentRound?.kind;
const together=k=>k===4||k===5;
const textKind=k=>k!==1&&k!==3;
function respondents(r){
 const s=r.party7State,k=questionKind(r);
 return (s.currentRound?.players||[]).filter(id=>byId(r,id)&&(together(k)||k===1||Object.values(s.bossLock).includes(id)));
}
function ready(r){
 const ids=respondents(r);
 return !!ids.length&&ids.every(id=>r.answers[id]);
}
function touch(r){r.updated=Date.now();r.rev++}
function join(r,key,data){
 if(!/^[a-f0-9]{32}$/.test(key))return 'تعذر تعريف الجهاز';
 let m=member(r,key);
 if(m){m.online=true;touch(r);return ''}
 const display=data.role==='display';
 const t=display?null:data.team,name=display?'شاشة العرض':clean(data.name);
 if(!display){
   if(!['a','b'].includes(t)||!name)return 'أدخل اسمك واختر فريقك';
   if(roster(r,t).length>=6)return 'الفريق مكتمل، الحد 6 مع الريس';
   if(roster(r).some(p=>p.name===name))return 'الاسم مستخدم، اختر اسمًا ثانيًا';
   if(data.role==='boss'&&r.party7State.bossLock[t])return 'سبقك أحد لحجز الريس، ادخل كمشارك';
   if(!['player','boss'].includes(data.role))return 'اختر دورك';
 }
 m={id:uid(),key,name,team:t,role:data.role,online:true};
 r.members.push(m);
 if(m.role==='boss')r.party7State.bossLock[t]=m.id;
 touch(r);return '';
}
function remove(r,id){
 const m=byId(r,id),s=r.party7State;
 if(!m)return;
 if(m.role==='boss')s.bossLock[m.team]=null;
 if(s.currentRound)s.currentRound.players=s.currentRound.players.filter(x=>x!==id);
 if(s.buzz.winner?.id===id&&s.phase==='judging'&&questionKind(r)===1){
   s.buzz.winner=null;s.buzz.serverTimestamp=null;const other=m.team==='a'?'b':'a';
   if(s.buzz.tried.includes(other))finish(s,'انتهت المحاولات',Date.now());
   else{s.buzz.lockedTo=other;s.phase='playing'}
 }
 r.members=r.members.filter(p=>p!==m);delete r.answers[id];
 if(r.queue)r.queue=r.queue.filter(x=>x.id!==id);
 if(s.phase==='playing'&&together(questionKind(r))&&ready(r))s.phase='judging';
 if(['playing','judging'].includes(s.phase)&&s.currentRound&&!respondents(r).length)finish(s,'غادر المشاركون هذه الجولة',Date.now());
 touch(r);
}
function claim(r,m,release=false){
 const s=r.party7State,t=m.team;
 if(!player(m))return 'شاشة العرض للمتابعة فقط';
 if(!['lobby','results','intro'].includes(s.phase))return 'تبديل الريس بين الجولات فقط';
 if(release&&s.bossLock[t]!==m.id)return 'الدور غير محجوز لك';
 if(!release&&s.bossLock[t])return 'الريس محجوز';
 s.bossLock[t]=release?null:m.id;m.role=release?'player':'boss';touch(r);return '';
}
function receive(r,m,msg,now=Date.now()){
 if(!m||!m.online||!player(m))return 'للمشاركين فقط';
 const s=r.party7State,q=s.currentRound;
 if(msg.action==='claim'||msg.action==='release')return claim(r,m,msg.action==='release');
 if(!q||msg.round!==q.id)return 'تغيّر السؤال';
 if(s.pausedAt||s.phase!=='playing'||!active(r,m.id))return 'المشاركة غير مفتوحة الآن';
 const k=q.kind;
 if(k===1&&msg.action==='buzz'){
   const b=s.buzz;
   if(b.winner||b.tried.includes(m.team)||(b.lockedTo&&b.lockedTo!==m.team))return 'الجرس مقفل';
   b.winner={id:m.id,team:m.team,name:m.name};b.serverTimestamp=now;b.tried.push(m.team);s.phase='judging';
 }else if(k===3&&msg.action==='move'&&m.role==='boss'){
   const a=r.order[m.team],i=msg.index,j=i+msg.step;
   if(!Number.isInteger(i)||![-1,1].includes(msg.step)||!a[i]||!a[j]||msg.version!==a.join(''))return 'تغيّر الترتيب';
   [a[i],a[j]]=[a[j],a[i]];
   if(a.map(x=>r.card.items[x-1]).join('|')===r.card.key)win(s,m.team,points(q,elapsed(s,now)),now);
 }else if(textKind(k)&&msg.action==='answer'&&respondents(r).includes(m.id)){
   const text=clean(msg.text,100);
   if(!normalize(text))return 'اكتب إجابة أولًا';
   if(r.answers[m.id])return 'وصلت إجابتك من قبل';
   if(!together(k)){
     const ms=elapsed(s,now),t=m.team;
     if(ms<q.duration)return 'انتظر اختفاء الصورة';
     if(ms<q.cool[t])return 'انتظر ثانيتين';
     if(q.tries[t]>=(k===2?1:k===7?2:Infinity))return 'انتهت محاولاتكم';
     q.tries[t]++;
     r.queue.push({ticket:uid(),team:t,id:m.id,text,score:points(q,ms),ms});
   }
   r.answers[m.id]={text,at:now};
   if(together(k)&&ready(r))s.phase='judging';
 }else return 'هذا الإجراء غير متاح الآن';
 touch(r);return '';
}
function elapsed(s,now=Date.now()){
 const q=s.currentRound;
 return q?.startedAt?Math.max(0,(q.finishedAt||s.pausedAt||now)-q.startedAt-q.pausedMs):0;
}
function finish(s,result,now){
 if(s.limit&&s.currentRound.number>=s.limit)s.over=true;
 s.phase='results';s.result=result;s.hold='';
 s.span=s.revealed?7000:5000;s.until=s.over?0:now+s.span;
 if(s.currentRound)s.currentRound.finishedAt=s.pausedAt||now;
 s.pausedAt=null;
}
// حزمة محلية تعمل من GitHub Pages. الصور تُحدد برقم الخانة في اللوحة.
const bank=globalThis.MasrahQuestions;
if(!bank||bank.length!==8||bank.slice(1).some(g=>g.length!==111))throw Error("questions33.js");
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function candidates(r,k){
 const d=r.party7State.difficulty;
 return bank[k].map((q,i)=>!d||q[4]===d?i:-1).filter(i=>i>=0);
}
function draw(r,k,preferred){
 const s=r.party7State,prev=s.currentRound,number=(prev?.number||0)+1;
 const used=r.used||(r.used={});
 let available=candidates(r,k).filter(i=>!used[k]?.includes(i));
 if(!available.length){
   const last=used[k][used[k].length-1];used[k]=[];
   available=candidates(r,k).filter(i=>i!==last||bank[k].length===1);
 }
 if(prev?.kind===k&&available.length>1)available=available.filter(i=>i!==prev.index);
 if(preferred?.length)available=preferred;
 const index=shuffle(available)[0], [prompt,key,value,art,level,source,example]=bank[k][index];
 const q=s.currentRound={number,id:uid(),kind:k,index,level,questionId:k+'-'+index,startedAt:null,pausedMs:0,finishedAt:null,players:[],value:value||0,duration:k===2?(8-level)*1000:0,tries:{a:0,b:0},cool:{a:0,b:0},delta:{a:0,b:0},marks:{}};
 r.card={prompt,key,art,source,example};r.answers={};r.queue=[];r.order={a:[],b:[]};
 if(k===3){
   const sorted=key.split('|'),items=shuffle([...sorted]);
   if(items.join('|')===key)items.reverse();
   r.card.items=items;
   r.order.a=items.map((_,i)=>i+1);r.order.b=[...r.order.a];
 }
 s.phase='intro';s.buzz=buzz();s.pausedAt=null;s.result='';s.revealed=false;
}
function normalize(x){return x.normalize('NFKC').toLowerCase().replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/[٠-٩]/g,d=>String(d.charCodeAt(0)-1632)).replace(/[\sـً-ٟ،,.!؟?]/g,'')}
function points(q,ms){
 if(q.kind===1)return 10;
 if(together(q.kind))return 40;
 if(q.value)return q.value;
 return ms<10000?25:ms<20000?20:15;
}
function award(s,t,n){s.teams[t].score+=n;s.currentRound.delta[t]+=n}
function win(s,t,n,now){
 award(s,t,n);s.currentRound.winner=t;
 finish(s,'فاز فريق '+s.teams[t].name+' • +'+n,now);
}
function availableTeams(r){return ['a','b'].filter(t=>r.party7State.currentRound.players.some(id=>byId(r,id)?.team===t))}
function suggest(r){
 const q=r.party7State.currentRound;
 for(const t of availableTeams(r)){
   const values=q.players.filter(id=>byId(r,id)?.team===t).map(id=>normalize(r.answers[id].text));
   const count=new Set(values).size;
   q.marks[t]=q.kind===4?count===1:count===values.length;
 }
}
// كل قرار بتغيير الفقرة يصدر من جهاز الهوست مرة واحدة.
const visual=k=>[2,6,7].includes(k);
const hasScreen=r=>r.members.some(m=>m.role==='display'&&m.online);
function missing(r,k){
 const players=roster(r).filter(m=>m.online);
 if(!players.length)return 'بانتظار دخول اللاعبين';
 if(visual(k)&&!hasScreen(r))return 'بانتظار اتصال شاشة العرض';
 if(k!==1&&!together(k)){
   for(const t of ['a','b'])if(players.some(m=>m.team===t)&&!players.some(m=>m.team===t&&m.role==='boss'))
     return 'بانتظار ريّس فريق '+r.party7State.teams[t].name;
 }
 return '';
}
function next(r,now){
 const history=r.history||(r.history=[]);
 // ثلاث نسخ من كل فقرة تسمح بالتكرار، مع استبعاد الرابعة المتتالية.
 let pool=[1,2,3,4,5,6,7].filter(k=>!missing(r,k));
 if(!pool.length)return false;
 // استنفد جميع الأسئلة المتاحة قبل إعادة أي سؤال، حتى لو تغيّر عدد الأجهزة.
 const fresh=pool.filter(k=>candidates(r,k).some(i=>!r.used?.[k]?.includes(i)));
 if(fresh.length)pool=fresh;
 else for(const k of pool)if(r.used)r.used[k]=[];
 // نفضّل ما لم يره أحد، ثم الأقل مشاهدة والأقدم عند نفاد الجديد.
 const counts=new Map(),age=new Map();
 for(const list of [r.ownerHistory,...roster(r).filter(m=>m.online).map(m=>m.visited)]){
   if(!Array.isArray(list))continue;
   list.forEach((id,i)=>{counts.set(id,1+(counts.get(id)||0));age.set(id,Math.max(age.get(id)||0,(1+i)/list.length))})
 }
 let best=Infinity,preferred={};
 for(const k of pool)for(const i of candidates(r,k)){
   if(r.used?.[k]?.includes(i))continue;
   const id=k+'-'+i;
   const cost=2*(counts.get(id)||0)+(age.get(id)||0);
   if(cost<best){best=cost;preferred={}}
   if(cost===best)(preferred[k]||(preferred[k]=[])).push(i);
 }
 pool=pool.filter(k=>preferred[k]?.length);
 if(pool.length>1&&history.length>=3&&history.slice(-3).every(k=>k===history[history.length-1]))pool=pool.filter(k=>k!==history[history.length-1]);
 const bag=r.bag||(r.bag={});
 if(!pool.some(k=>(bag[k]??3)>0))for(const k of pool)bag[k]=3;
 const choices=pool.flatMap(k=>Array(bag[k]??3).fill(k));
 const k=shuffle(choices)[0];bag[k]=(bag[k]??3)-1;
 draw(r,k,preferred[k]);
 const s=r.party7State;
 s.until=now+4000;s.span=4000;s.hold='';s.pausedAt=null;
 return true;
}
function begin(r,now){
 const s=r.party7State,q=s.currentRound;
 q.players=roster(r).filter(m=>m.online).map(m=>m.id);
 (r.used[q.kind]||(r.used[q.kind]=[])).push(q.index);
 r.history.push(q.kind);
 r.ownerHistory=(r.ownerHistory||[]).filter(id=>id!==q.questionId);r.ownerHistory.push(q.questionId);
 q.startedAt=now;s.phase='playing';s.until=0;s.hold='';
}
function pause(s,now){s.pausedAt=now}
function resume(s,now){
 const duration=now-s.pausedAt;
 if(s.until)s.until+=duration;
 else if(s.currentRound?.startedAt&&!s.currentRound.finishedAt)s.currentRound.pausedMs+=duration;
 s.pausedAt=null;
}
// تُعاد قراءة المواعيد بعد عودة التبويب. لا نتخطى فقرة إذا تأخر مؤقت المتصفح.
function advance(r,now=Date.now()){
 const s=r.party7State,k=s.currentRound?.kind;
 if(s.over||!k)return false;
 const reason=s.phase==='results'?missing(r,1):s.phase==='intro'?missing(r,k):
   (visual(k)&&!hasScreen(r)?'بانتظار اتصال شاشة العرض':'');
 if(s.pausedAt&&!s.hold)return false;
 if(reason){
   if(s.hold===reason)return false;
   if(!s.pausedAt)pause(s,now);
   s.hold=reason;
 }else if(s.hold){
   resume(s,now);s.hold='';
 }else if(!s.until||now<s.until)return false;
 else if(s.phase==='results')next(r,now);
 else if(s.phase==='intro')begin(r,now);
 else return false;
 touch(r);return true;
}
function control(r,action,arg,now=Date.now()){
 const s=r.party7State,q=s.currentRound,k=q?.kind;
 if(action==='encore'){
   if(s.stage?.crowd===false||s.stage?.calm||s.pausedAt||s.phase==='intro'||(s.phase==='playing'&&visual(k)))return 'انتظر انتهاء المشهد أو فعّل حركة الجمهور';
   if(s.encore&&now-s.encore.at<3300)return 'المقلب شغّال الحين';
   const old=s.encore?.index;
   const index=(Number.isInteger(old)?old+1+Math.floor(Math.random()*11):Math.floor(Math.random()*12))%12;
   s.encore={at:now,index};
 }else if(action==='stage'){
   if(!['actors','crowd','film','calm'].includes(arg))return 'خيار غير متاح';
   const options=s.stage||(s.stage={actors:true,crowd:true,film:true,calm:false});
   options[arg]=!options[arg];
 }else if(['music','effects','crowd'].includes(action)){
   s.sound[action]=!s.sound[action];
   if(s.sound[action]&&!s.sound.levels[action])s.sound.levels[action]=60;
 }else if(action==='level'){
   if(!['music','effects','crowd'].includes(arg?.name)||!Number.isInteger(arg.value)||arg.value<0||arg.value>100)return 'مستوى الصوت غير صالح';
   s.sound.levels[arg.name]=arg.value;s.sound[arg.name]=arg.value>0;
 }
 else if(action==='remove')remove(r,arg);
 else if(action==='free'){
   const m=byId(r,arg);
   if(!m||m.role!=='boss')return 'الدور غير محجوز';
   return claim(r,m,true);
 }else if(action==='again'&&s.over){
   for(const t of Object.values(s.teams)){t.score=0;t.flipUsed=false}
   Object.assign(s,{over:false,phase:'lobby',currentRound:null,buzz:buzz(),pausedAt:null,until:0,hold:'',result:'',revealed:false});
   Object.assign(r,{used:{},history:[],bag:{},queue:[],answers:{},order:{a:[],b:[]},card:null});
 }else if(s.over)return 'انتهت المباراة';
 else if(action==='final'&&q){
   s.over=true;s.until=0;s.hold='';
   if(s.phase!=='results')finish(s,'انتهت المباراة بقرار الهوست',now);
   s.pausedAt=null;
 }else if(action==='start'&&s.phase==='lobby'){
   const options=arg&&typeof arg==='object'?arg:{count:arg};
   const count=options.count==null||options.count===''?s.limit:options.count;
   const d=options.difficulty??s.difficulty??0;
   if(!Number.isInteger(d)||d<0||d>5)return 'مستوى غير صالح';
   if(!Number.isInteger(count)||count<0||count>777)return 'عدد الأسئلة غير صالح';
   s.difficulty=d;
   if(!next(r,now))return 'دخّل مشارك واحد على الأقل';
   s.limit=count;
 }else if(action==='pause'&&q&&!s.hold){
   if(s.pausedAt)resume(s,now);else pause(s,now);
 }else if(action==='skip'&&['playing','judging','intro'].includes(s.phase)&&(!s.pausedAt||s.hold)){
   s.hold='';finish(s,'تجاوز الهوست السؤال',now);
 }else if(s.pausedAt)return 'استأنف الجولة أولًا';

 else if(action==='reveal'&&together(k)&&s.phase==='judging'&&ready(r)&&!s.revealed){
   s.revealed=true;suggest(r);
 }else if(action==='toggle'&&s.phase==='judging'&&s.revealed&&availableTeams(r).includes(arg)){
   q.marks[arg]=!q.marks[arg];
 }else if(action==='approve'&&s.phase==='judging'&&s.revealed&&ready(r)){
   const results=availableTeams(r).map(t=>{
     const n=q.marks[t]?40:-20;award(s,t,n);
     return s.teams[t].name+(n>0?' +40':' −20');
   });
   finish(s,results.join('  •  '),now);
 }else if(['correct','wrong'].includes(action)&&['playing','judging'].includes(s.phase)){
   const ok=action==='correct',b=s.buzz;
   if(k===1){
     if(!b.winner||arg!==b.winner.id)return 'انتظر الجرس';
     const t=b.winner.team;
     if(ok)win(s,t,10,now);
     else{
       q.lastMiss={team:t,at:now};award(s,t,-5);const other=t==='a'?'b':'a';
       if(!b.tried.includes(other)&&availableTeams(r).includes(other)){
         b.lockedTo=other;b.winner=null;b.serverTimestamp=null;s.phase='playing';
       }else finish(s,'انتهت المحاولات',now);
     }
   }else{
     const first=r.queue[0];
     if(!first||arg!==first.ticket)return 'انتظر الإجابة الحالية';
     const {id,team:t,score}=first;
     r.queue.shift();
     if(ok)win(s,t,score,now);
     else{
       q.lastMiss={team:t,at:now};if(k===2)award(s,t,-5);
       delete r.answers[id];
       if(k===6)q.cool[t]=elapsed(s,now)+2000;
       if(!r.queue.length&&respondents(r).every(x=>q.tries[byId(r,x).team]>=(k===2?1:k===7?2:Infinity)))finish(s,'انتهت المحاولات',now);
     }
   }
 }else return 'هذا الإجراء غير متاح الآن';
 touch(r);return '';
}
// نُنشئ نسخة عامة بقائمة حقول محددة. مفاتيح الاسترجاع والنصوص الخاصة تبقى عند الهوست.
function view(r,role){
 const {id,gameMode,code,title,local,rev,party7State,order}=r;
 const members=r.members.map(({id,name,team,role,online})=>({id,name,team,role,online}));
 const sent=Object.keys(r.answers),answers={};
 if(party7State.revealed)for(const id of sent)answers[id]={text:r.answers[id].text};
 const card={};
 if(r.card&&party7State.phase!=='intro'){
   const {prompt,items,art,key}=r.card;
   Object.assign(card,{prompt,items});
   if(role==='display'&&visual(party7State.currentRound.kind)&&party7State.phase==='playing')card.art=art;
   if(party7State.phase==='results')card.key=key;
 }
 return {id,gameMode,code,title,local,rev,party7State,order,members,sent,answers,card};
}
scope.P7={advance,visual,missing,hasScreen,points,uid,kinds,create,player,roster,byId,member,active,questionKind,together,textKind,respondents,ready,touch,join,remove,receive,elapsed,control,view};
})(typeof window==='undefined'?globalThis:window);
