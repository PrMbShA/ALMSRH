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
   phase:'lobby',currentRound:null,pausedAt:null,buzz:buzz(),teams:{a:team(clean(a)||'الأحمر'),b:team(clean(b)||'الأخضر')},
   bossLock:{a:null,b:null},revealed:false,result:'',sound:{music:false,effects:true}
 };
 return {gameMode:'party7',protocol:3,id:uid(),code,title:clean(title,25)||'سهرة المسرح',local,rev:0,party7State,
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
   s.buzz.winner=null;s.buzz.serverTimestamp=null;s.buzz.tried=s.buzz.tried.filter(t=>t!==m.team);s.phase='playing';
 }
 r.members=r.members.filter(p=>p!==m);delete r.answers[id];
 if(s.phase==='playing'&&textKind(questionKind(r))&&ready(r))s.phase='judging';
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
 }else if(textKind(k)&&msg.action==='answer'&&respondents(r).includes(m.id)){
   const text=clean(msg.text,100);
   if(!text)return 'اكتب إجابة أولًا';
   if(r.answers[m.id])return 'وصلت إجابتك من قبل';
   r.answers[m.id]={text,at:now};
   if(ready(r))s.phase='judging';
 }else return 'هذا الإجراء غير متاح الآن';
 touch(r);return '';
}
function elapsed(s,now=Date.now()){
 const q=s.currentRound;
 return q?.startedAt?Math.max(0,(q.finishedAt||s.pausedAt||now)-q.startedAt-q.pausedMs):0;
}
function finish(s,result,now){
 s.phase='results';s.result=result;
 if(s.currentRound)s.currentRound.finishedAt=s.pausedAt||now;
 s.pausedAt=null;
}
// لاحقًا نربط السحب ببنك الأسئلة ومحرك توزيع الفقرات السبع.
function draw(r,kind){
 const s=r.party7State;
 s.currentRound={number:(s.currentRound?.number||0)+1,id:uid(),kind,questionId:'sample-'+kind,startedAt:null,pausedMs:0,finishedAt:null,players:[]};
 s.phase='intro';s.buzz=buzz();s.result='';s.pausedAt=null;s.revealed=false;
 r.answers={};r.order={a:[3,1,2],b:[3,1,2]};
}
function control(r,action,arg,now=Date.now()){
 const s=r.party7State,q=s.currentRound,k=q?.kind;
 if(action==='music'||action==='effects')s.sound[action]=!s.sound[action];
 else if(action==='remove')remove(r,arg);
 else if(action==='free'){
   const m=byId(r,arg);
   if(!m||m.role!=='boss')return 'الدور غير محجوز';
   return claim(r,m,true);
 }else if(action==='pause'&&['playing','judging'].includes(s.phase)){
   if(s.pausedAt){q.pausedMs+=Math.max(0,now-s.pausedAt);s.pausedAt=null}else s.pausedAt=now;
 }else if(s.pausedAt)return 'استأنف الجولة أولًا';
 else if(action==='draw'&&['lobby','intro','results'].includes(s.phase)){
   const choice=Number(arg)||1+Math.floor(Math.random()*7);
   if(!Number.isInteger(choice)||!kinds[choice])return 'اختر فقرة';
   if(s.phase==='intro')s.currentRound.number--;
   draw(r,choice);
 }else if(action==='start'&&['intro','lobby','results'].includes(s.phase)){
   if(s.phase!=='intro')draw(r,1);
   const round=s.currentRound;
   round.players=roster(r).filter(m=>m.online).map(m=>m.id);
   round.startedAt=now;s.phase='playing';
 }else if(action==='skip'&&['playing','judging','intro'].includes(s.phase)){
   finish(s,'تجاوز الهوست التجربة',now);
 }else if(action==='reveal'&&textKind(k)&&s.phase==='judging'&&ready(r)){
   s.revealed=true;
 }else if(['correct','wrong'].includes(action)&&['playing','judging'].includes(s.phase)){
   // تحكيم تجريبي. توصل قواعد النقاط الخاصة بكل فقرة هنا في المرحلة التالية.
   const ok=action==='correct',b=s.buzz,t=k===1?b.winner?.team:arg;
   if(!['a','b'].includes(t))return 'انتظر ضغطة الجرس';
   if(k!==1&&k!==3&&!Object.keys(r.answers).some(id=>byId(r,id)?.team===t))return 'ما وصل جواب من هذا الفريق';
   if(k===1){
     s.teams[t].score+=ok?10:-5;
     if(!ok&&b.tried.length<2){
       b.lockedTo=t==='a'?'b':'a';b.winner=null;b.serverTimestamp=null;s.phase='playing';
     }else finish(s,ok?'الجرس لفريق '+s.teams[t].name+'  •  +10':'انتهت محاولات الفريقين',now);
   }else finish(s,s.teams[t].name+(ok?' • إجابة صحيحة':' • إجابة خاطئة')+' (تجريبي)',now);
 }else return 'هذا الإجراء غير متاح الآن';
 touch(r);return '';
}
// نُنشئ نسخة عامة بقائمة حقول محددة. مفاتيح الاسترجاع والنصوص الخاصة تبقى عند الهوست.
function view(r){
 const {id,gameMode,code,title,local,rev,party7State,order}=r;
 const members=r.members.map(({id,name,team,role,online})=>({id,name,team,role,online}));
 const sent=Object.keys(r.answers),answers={};
 if(party7State.revealed)for(const id of sent)answers[id]={text:r.answers[id].text};
 return {id,gameMode,code,title,local,rev,party7State,order,members,sent,answers};
}
scope.P7={uid,kinds,create,player,roster,byId,member,active,questionKind,together,textKind,respondents,ready,touch,join,remove,receive,elapsed,control,view};
})(typeof window==='undefined'?globalThis:window);
