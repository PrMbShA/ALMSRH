/* المنطق المستقل عن العرض والنقل. الهوست وحده يغيّر حالة الغرفة. */
(function(scope){
'use strict';
const kinds=['','الجرس السريع','وش شفت؟','الترتيب','التوافق','الاختلاف','تخمين المعنى','الصورة المغبشة','في رأس الهوست','أقرب إجابة','التحقيق الجنائي'];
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
 if(k===10){
 const t=m.team,text=clean(msg.text,250);
 if(msg.action!=='answer'||s.bossLock[t]!==m.id||!text||msg.text.length>250)return 'أرسل استنتاجًا صالحًا';
 if(q.closed||!timeLeft(q,now))return 'انتهى استقبال الحلول';
 if(q.tries[t]>=2||r.queue.some(a=>a.team===t)||q.cool[t]>now)return 'انتظر التحكيم أو انتهاء المهلة';
 r.queue.push({team:t,text,ticket:uid(),id:m.id,at:now});r.answers[m.id]={text};q.tries[t]++;touch(r);return '';
 }
 if(k===9){
 const t=m.team,v=number9(msg.text);
 if(msg.action!=='answer'||s.bossLock[t]!==m.id||q.tries[t])return 'التوقع مقفل';
 if(!v||(+v<0&&q.unit!=='درجة مئوية'))return 'اكتب رقمًا صالحًا حتى خمس منازل عشرية';
 r.guesses[t]=v;q.tries[t]=1;touch(r);return '';
 }
 if(k===8){
 const t=m.team,v=clean(msg.text,60);
 if(s.bossLock[t]!==m.id)return 'للريّس فقط';
 if(msg.action==='object'&&q.open){q.dispute=t}
 else if(msg.action==='answer'&&q.lock&&!q.tries[t]&&normalize(v)){
 r.mind[t]=v;q.tries[t]=1;
 }else return 'التوقع مقفل';
 touch(r);return '';
 }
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
bank.push([["اذكر لاعبًا أرجنتينيًا غير ميسي.","",30,null,1,"مسرح 30","دي ماريا، أغويرو، دي بول"],["اذكر أكلة حقيقية تنأكل باليد عادةً.","",30,null,1,"مسرح 30","شاورما، برغر، سمبوسة"],["لو الهوست بيعيّن حارس مرمى من عالم الطيور، اذكر نوع طائر حقيقي.","",30,null,1,"مسرح 30","بطريق، دجاجة، نعامة"],["اذكر دولة عربية غير السعودية.","",30,null,1,"مسرح 30","مصر، الكويت، عُمان"],["العم بروجكتر يبي بديل لمكبر الصوت: اذكر جهاز مطبخ حقيقي يصدر صوتًا عند تشغيله.","",30,null,1,"مسرح 30","خلاط، ميكروويف، غلاية كهربائية"],["اذكر شخصية كرتونية مشهورة لونها الأساسي أصفر.","",30,null,1,"مسرح 30","سبونج بوب، بيكاتشو، هومر سيمبسون"],["اذكر لاعبًا برازيليًا غير نيمار.","",30,null,1,"مسرح 30","مارسيلو، كاكا، رونالدينيو"],["اذكر حيوانًا يعيش في الماء أو بجانبه وله أسنان.","",30,null,1,"مسرح 30","قرش، تمساح، دولفين"],["اذكر حشوة حقيقية للسمبوسة غير اللحم.","",30,null,1,"مسرح 30","جبن، بطاطس، خضار"],["اذكر رياضة تستخدم كرة غير كرة القدم.","",30,null,1,"مسرح 30","تنس، كرة سلة، كرة طائرة"],["لو الطماطم قررت ترمي الجمهور بدل العكس: اذكر فاكهة تُباع عادةً بحجم حبة صغيرة تؤكل دفعة واحدة.","",30,null,1,"مسرح 30","عنب، كرز، توت"],["اذكر ماركة سيارات يابانية.","",30,null,1,"مسرح 30","تويوتا، هوندا، نيسان"],["اذكر شخصية كرتونية ترتدي نظارات.","",30,null,1,"مسرح 30","فيلما من سكوبي دو، ديكستر، كارل من Up"],["فلفول يبي يخرب المقابلة التلفزيونية: اذكر أكلة حقيقية لها رائحة قوية معروفة.","",30,null,1,"مسرح 30","ثوم، بصل، تونة"],["لو الهوست بيلبس درعًا من عالم الحيوان، اذكر حيوانًا معروفًا بقوقعة أو غطاء صلب.","",30,null,1,"مسرح 30","سلحفاة، حلزون، سرطان البحر"],["اذكر دولة تبدأ بحرف الميم إذا تجاهلنا أل التعريف.","",30,null,1,"مسرح 30","مصر، ماليزيا، موريتانيا"],["الهوست عطشان: اذكر مشروبًا حقيقيًا ممكن يكون لونه أخضر.","",30,null,1,"مسرح 30","ماتشا، عصير نعناع، عصير كيوي"],["اذكر شيئًا حقيقيًا يستخدمه الحكم في مباراة كرة القدم.","",30,null,1,"مسرح 30","صافرة، بطاقة صفراء، بطاقة حمراء"],["أبو عدسة يحتاج مشتبهًا به له قرون: اذكر حيوانًا حقيقيًا له قرون.","",30,null,1,"مسرح 30","ماعز، وعل، وحيد القرن"],["اذكر نوع معكرونة معروفًا له شكل مميز.","",30,null,1,"مسرح 30","سباغيتي، بيني، فوسيلي"],["اذكر بطلًا خارقًا مشهورًا يرتدي قناعًا.","",30,null,1,"مسرح 30","باتمان، سبايدرمان، ذا فلاش"],["لو الميكروفون فتح مطعمًا للفطور: اذكر أكلة حقيقية تُحضّر بالبيض.","",30,null,1,"مسرح 30","شكشوكة، أومليت، بيض مسلوق"],["اذكر لاعبًا فرنسيًا غير مبابي وبنزيما.","",30,null,2,"مسرح 30","زين الدين زيدان، غريزمان، كانتي"],["اذكر طائرًا حقيقيًا لا يطير.","",30,null,2,"مسرح 30","نعامة، بطريق، كيوي"],["اذكر لاعبًا لعب لبرشلونة وريال مدريد.","",30,null,2,"مسرح 30","لويس فيغو، رونالدو البرازيلي، لويس إنريكي"],["اذكر أكلة حقيقية في اسمها نسبة إلى مدينة أو منطقة.","",30,null,2,"مسرح 30","بيتزا نابوليتانا، كبسة حساوية، كنافة نابلسية"],["اذكر شخصية من عالم مارفل اسمها الإنجليزي يتضمن اسم حيوان.","",30,null,2,"مسرح 30","Spider-Man، Black Panther، Ant-Man"],["اذكر دولة علمها يحتوي على نجمة واحدة فقط.","",30,null,2,"مسرح 30","المغرب، تركيا، فيتنام"],["العم بروجكتر يبي يختبئ من فلفول: اذكر شيئًا في المنزل له باب غير الغرفة.","",30,null,2,"مسرح 30","ثلاجة، فرن، خزانة"],["اذكر حيوانًا تُعرف بعض أنواعه بتغيير لونها.","",30,null,2,"مسرح 30","حرباء، أخطبوط، حبار"],["اذكر لاعبًا برتغاليًا غير كريستيانو رونالدو.","",30,null,2,"مسرح 30","لويس فيغو، بيبي، برونو فيرنانديز"],["اذكر فيلمًا أو مسلسلًا عنوانه رقم أو يتضمن عددًا في عنوانه الرسمي.","",30,null,2,"مسرح 30","1917، 300، Ocean’s Eleven"],["اذكر نباتًا نأكل جذره.","",30,null,2,"مسرح 30","جزر، فجل، شمندر"],["فلفول يبي وظيفة يلبس فيها خوذة: اذكر مهنة حقيقية يُستخدم فيها هذا النوع من الحماية.","",30,null,2,"مسرح 30","إطفائي، عامل بناء، عامل منجم"],["اذكر عاصمة عربية تبدأ بحرف الباء.","",30,null,2,"مسرح 30","بغداد، بيروت"],["مستر سكوب يبي يكوّن فرقة غنائية من الحيوانات: اذكر حيوانًا له صوت معروف باسمه العربي.","",30,null,2,"مسرح 30","حمار (نهيق)، قط (مواء)، ضفدع (نقيق)"],["اذكر لعبة فيديو مشهورة فيها سباقات سيارات.","",30,null,2,"مسرح 30","Gran Turismo، Forza Horizon، Mario Kart"],["اذكر حيوانًا مفترسًا يظهر في شعار نادٍ معروف لكرة القدم.","",30,null,2,"مسرح 30","أسد (تشيلسي)، ذئب (وولفرهامبتون)، نسر (بنفيكا)"],["اذكر أكلة فيها بطاطس كعنصر أساسي.","",30,null,2,"مسرح 30","بطاطس مقلية، بطاطس مهروسة، عجة بطاطس"],["اذكر ناديًا إنجليزيًا اشتهر بقميصه الأساسي الأحمر.","",30,null,2,"مسرح 30","ليفربول، مانشستر يونايتد، آرسنال"],["أبو عدسة فتح حقيبة طالب ولقى أداة مدرسية غريبة: اذكر أداة مدرسية حقيقية غير الكتب والأقلام.","",30,null,2,"مسرح 30","فرجار، مسطرة، براية"],["اذكر آلة موسيقية تُعزف بالنفخ.","",30,null,2,"مسرح 30","ساكسفون، ترومبيت، فلوت"],["لو المسرح بيبيع فشار على البحر: اذكر مدينة سعودية ساحلية فعلًا.","",30,null,2,"مسرح 30","جدة، الدمام، ينبع"],["اذكر شخصية كرتونية من فصيلة القطط.","",30,null,2,"مسرح 30","توم، غارفيلد، سيمبا"],["اذكر لاعبًا أرجنتينيًا سبق له اللعب في الدوري الإيطالي.","",30,null,3,"مسرح 30","ديبالا، لاوتارو مارتينيز، باتيستوتا"],["اذكر فيلمًا عنوانه الرسمي اسم شخص.","",30,null,3,"مسرح 30","Oppenheimer، Barbie، Forrest Gump"],["اذكر حيوانًا حقيقيًا له منقار لكنه ليس طائرًا.","",30,null,3,"مسرح 30","خلد الماء، سلحفاة، أخطبوط"],["اذكر دولة عاصمتها ليست أكبر مدنها سكانًا.","",30,null,3,"مسرح 30","تركيا، أستراليا، كندا"],["اذكر لاعبًا إسبانيًا سبق له الفوز بكأس العالم 2010.","",30,null,3,"مسرح 30","بويول، تشافي، كاسياس"],["اذكر حيوانًا يحمل صغاره أو بيضه على ظهره في بعض أنواعه.","",30,null,3,"مسرح 30","عقرب، ضفدع سورينام، عنكبوت ذئبي"],["اذكر فيلم رسوم متحركة يحتوي عنوانه الرسمي على اسم حيوان أو نوع حيواني.","",30,null,3,"مسرح 30","The Lion King، Chicken Run، Kung Fu Panda"],["اذكر دولة أوروبية علمها ثلاثة ألوان رأسية بدون شعار إضافي.","",30,null,3,"مسرح 30","فرنسا، إيطاليا، أيرلندا"],["اذكر لاعبًا إفريقيًا لعب سابقًا لتشيلسي.","",30,null,3,"مسرح 30","دروغبا، إيسيان، محمد صلاح"],["اذكر أكلة أو حلوى عربية حقيقية فيها اسم شخص في عنوانها.","",30,null,3,"مسرح 30","أم علي، داوود باشا، أصابع زينب"],["اذكر لعبة فيديو مشهورة فيها بطل غير بشري.","",30,null,3,"مسرح 30","Crash Bandicoot، Sonic the Hedgehog، Spyro"],["اذكر دولة تمتد على أراضي قارتي آسيا وأوروبا.","",30,null,3,"مسرح 30","تركيا، روسيا، كازاخستان"],["اذكر مسلسلًا معروفًا عنوانه الإنجليزي كلمة واحدة.","",30,null,3,"مسرح 30","Dark، Friends، Lost"],["الهوست يبي يربي حيوانًا اسمه يبدأ بحرف الغين: اذكر حيوانًا حقيقيًا بهذه الصفة.","",30,null,3,"مسرح 30","غزال، غراب، غوريلا"],["لو الميكروفون بيفتح محل ذهب: اذكر معدنًا معروفًا لونه الطبيعي فضي غير الفضة.","",30,null,3,"مسرح 30","ألمنيوم، حديد، قصدير"],["اذكر فريقًا سبق له الفوز بلقب الدوري الإنجليزي الممتاز منذ 1992 غير مانشستر سيتي وليفربول.","",30,null,3,"مسرح 30","تشيلسي، آرسنال، بلاكبيرن"],["اذكر بلدًا يقع علمه الوطني على شكل غير مستطيل عادي (يشمل الأعلام المربعة).","",30,null,3,"مسرح 30","نيبال، سويسرا، الفاتيكان"],["اذكر شيئًا يلبسه غواص السكوبا أثناء الغوص.","",30,null,3,"مسرح 30","قناع غوص، زعانف، بدلة غوص"],["اذكر مدينة استضافت أولمبياد الصيف في القرن الحادي والعشرين حتى 2024.","",30,null,3,"مسرح 30","لندن، ريو دي جانيرو، باريس"],["فلفول طلب ناتشوز بدون جبن عادي: اذكر نوع جبن حقيقي غير موزاريلا وشيدر.","",30,null,3,"مسرح 30","بارميزان، فيتا، جودا"],["اذكر فيلمًا مشهورًا تدور أحداثه الرئيسية في الفضاء أو على كوكب آخر.","",30,null,3,"مسرح 30","Gravity، The Martian، Interstellar"],["اذكر لاعبًا برتغاليًا سبق له اللعب لمانشستر يونايتد.","",30,null,3,"مسرح 30","كريستيانو رونالدو، ناني، برونو فيرنانديز"],["الهوست يحتاج مساعدًا يصفق بأكثر من أربع أذرع: اذكر حيوانًا بحريًا يملك أكثر من أربع أذرع.","",30,null,3,"مسرح 30","أخطبوط، نجم البحر، حبار"],["اذكر لاعبًا هولنديًا لعب في الدوري الإنجليزي الممتاز.","",30,null,4,"مسرح 30","بيركامب، فان بيرسي، فيرجيل فان دايك"],["اذكر فيلمًا في عنوانه اسم مدينة حقيقية.","",30,null,4,"مسرح 30","Casablanca، Chicago، Philadelphia"],["اذكر منتخبًا آسيويًا وصل إلى كأس العالم للرجال قبل 2000.","",30,null,4,"مسرح 30","السعودية، كوريا الجنوبية، اليابان"],["لو طلعت بيضة من حيوان ما هو طائر ولا زاحف: اذكر حيوانًا حقيقيًا يبيض وتصح عليه الشروط.","",30,null,4,"مسرح 30","خلد الماء، إكيدنا، سلمون"],["اذكر شخصية رسوم متحركة أو ألعاب ترتدي قبعة في شكلها الأساسي.","",30,null,4,"مسرح 30","ماريو، العم دهب، سبيدي غونزاليس"],["اذكر دولة اسمها الشائع بالعربية مكوّن من كلمتين.","",30,null,4,"مسرح 30","المملكة المتحدة، جنوب إفريقيا، ساحل العاج"],["اذكر لاعبًا مرّ على أياكس وبرشلونة.","",30,null,4,"مسرح 30","يوهان كرويف، باتريك كلويفرت، فرينكي دي يونغ"],["اذكر فيلمًا أخرجه نولان غير سلسلة باتمان وInterstellar وInception.","",30,null,4,"مسرح 30","The Prestige، Dunkirk، Memento"],["مستر سكوب يبي يغيّر نكهته: اذكر نكهة آيس كريم حقيقية غير الفانيلا والشوكولاتة والفراولة.","",30,null,4,"مسرح 30","فستق، عرق سوس، مانجو"],["اذكر جزيرة معروفة في البحر المتوسط.","",30,null,4,"مسرح 30","صقلية، سردينيا، قبرص"],["اذكر لاعبًا فاز بدوري أبطال أوروبا مع ناديين مختلفين.","",30,null,4,"مسرح 30","كلارنس سيدورف، صامويل إيتو، كريستيانو رونالدو"],["اذكر شخصية خيالية تعمل محققًا في فيلم أو مسلسل.","",30,null,4,"مسرح 30","شيرلوك هولمز، هيركيول بوارو، المحقق كونان"],["اذكر لعبة فيديو أول إصدار لها قبل عام 2000.","",30,null,4,"مسرح 30","Pac-Man، Doom، Super Mario Bros."],["أبو عدسة لقى حيوانًا اسمه فيه كلمة «البحر»: اذكر حيوانًا حقيقيًا بهذا الاسم.","",30,null,4,"مسرح 30","أسد البحر، فرس البحر، نجم البحر"],["الهوست فتح مطعمًا يابانيًا وما يعرف السوشي: اذكر أكلة يابانية حقيقية غير السوشي.","",30,null,4,"مسرح 30","رامن، تمبورا، أونيغيري"],["اذكر دولة تقع في أمريكا الجنوبية وليست البرازيل أو الأرجنتين.","",30,null,4,"مسرح 30","بيرو، تشيلي، كولومبيا"],["اذكر لاعبًا إيطاليًا فاز بكأس العالم 2006.","",30,null,4,"مسرح 30","بيرلو، توتي، كانافارو"],["فلفول يبي جائزة باسمه: اذكر ملعبًا أو جائزة كروية موجودة فعلًا تحمل اسم إنسان حقيقي.","",30,null,4,"مسرح 30","ملعب سانتياغو برنابيو، جائزة بوشكاش، ملعب دييغو أرماندو مارادونا"],["اذكر شخصية فيلم مشهورة لها قبعة مميزة.","",30,null,4,"مسرح 30","إنديانا جونز، تشارلي تشابلن (المتشرد)، جاك سبارو"],["اذكر دولة أفريقية علمها يحتوي على لون أسود.","",30,null,4,"مسرح 30","كينيا، أوغندا، جنوب إفريقيا"],["اذكر ممثلًا أدّى شخصية باتمان في فيلم سينمائي حي.","",30,null,4,"مسرح 30","كريستيان بيل، روبرت باتينسون، مايكل كيتون"],["لو الهوست بيحط حيوانًا منقرضًا على لوحة المسرح: اذكر نوعًا أو جنسًا من الديناصورات معروفًا بالاسم.","",30,null,4,"مسرح 30","تيرانوصور، ترايسيراتوبس، فيلوسيرابتور"],["اذكر لاعبًا فاز بجائزة الكرة الذهبية قبل عام 2000 غير رونالدو البرازيلي.","",30,null,5,"مسرح 30","زيدان، فان باستن، روبرتو باجيو"],["لو أبو عدسة يدور على مشتبه به من أفلام ديزني على هيئة حيوان: اذكر شخصية حيوانية غير ميكي ودونالد.","",30,null,5,"مسرح 30","بامبي، دامبو، سيمبا"],["اذكر ناديًا فاز بكأس أوروبا للأندية الأبطال قبل 1990 غير ريال مدريد وميلان وليفربول.","",30,null,5,"مسرح 30","بنفيكا، أياكس، نوتنغهام فورست"],["اذكر دولة حبيسة (ليس لها ساحل بحري) في قارة آسيا.","",30,null,5,"مسرح 30","نيبال، منغوليا، أفغانستان"],["اذكر فيلمًا فاز بأوسكار أفضل فيلم منذ عام 2000 وعنوانه الرسمي كلمة واحدة.","",30,null,5,"مسرح 30","Gladiator، Moonlight، Parasite"],["اذكر لاعبًا برازيليًا سبق له اللعب لريال مدريد وميلان.","",30,null,5,"مسرح 30","كاكا، رونالدو، روبينيو"],["اذكر دولة في أوروبا ليست ضمن الاتحاد الأوروبي.","",30,null,5,"مسرح 30","النرويج، سويسرا، أيسلندا"],["اذكر سلسلة ألعاب فيديو اسمها الرسمي يحتوي على اسم شخصية.","",30,null,5,"مسرح 30","Super Mario، The Legend of Zelda، Sonic the Hedgehog"],["اذكر لاعبًا سجّل في نهائي مونديال الرجال بين 2002 و2022.","",30,null,5,"مسرح 30","زيدان (2006)، غوتزه، دي ماريا"],["اذكر لاعبًا لعب لكلٍّ من يوفنتوس ومانشستر يونايتد.","",30,null,5,"مسرح 30","بوغبا، كريستيانو رونالدو، كارلوس تيفيز"],["اذكر فيلمًا ناطقًا بالإنجليزية يحتوي عنوانه الأصلي على اسم لون.","",30,null,5,"مسرح 30","Black Swan، Green Book، The Color Purple"],["مستر سكوب اختفى طول الشتاء: اذكر حيوانًا ثدييًا معروفًا بأن بعض أنواعه تسبت شتاءً.","",30,null,5,"مسرح 30","قنفذ، مرموط، خفاش"],["اذكر عاصمة أوروبية يبدأ اسمها بحرف الباء.","",30,null,5,"مسرح 30","باريس، برلين، براغ"],["اذكر منتخبًا سبق له الفوز بكأس أمم إفريقيا للرجال غير مصر.","",30,null,5,"مسرح 30","الجزائر، السنغال، الكاميرون"],["اذكر فيلمًا صدر قبل 2000 وفي عنوانه كلمة Star.","",30,null,5,"مسرح 30","Star Wars، Star Trek، A Star Is Born (1976)"],["اذكر لاعبًا فرنسيًا سبق له اللعب لبايرن ميونخ.","",30,null,5,"مسرح 30","ريبيري، كينغسلي كومان، بنجامان بافار"],["اذكر دولة جزرية في المحيط الهندي.","",30,null,5,"مسرح 30","المالديف، موريشيوس، سيشل"],["لو فلفول بيطلع الفضاء لكن ما يعرف اسم المركبة: اذكر مركبة أو برنامج رحلات فضائية مأهولة حقيقيًا.","",30,null,5,"مسرح 30","أبولو، سويوز، شنتشو"],["اذكر منتخبًا وصل لنصف نهائي كأس أمم أوروبا للرجال ولم يفز بالبطولة حتى يورو 2024.","",30,null,5,"مسرح 30","إنجلترا، بلجيكا، تركيا"],["اذكر شخصية من مسلسل طاش ما طاش أو باب الحارة أو مسلسل شباب البومب (اسم الشخصية لا الممثل).","",30,null,5,"مسرح 30","أبو عصام، معتز، عامر"],["اذكر لاعبًا سابقًا في برشلونة فاز بكأس العالم ولم يلعب للمنتخب الإسباني.","",30,null,5,"مسرح 30","رونالدينيو، ميسي، تييري هنري"],["اذكر عاصمة إفريقية لا تطل على البحر.","",30,null,5,"مسرح 30","أديس أبابا، كيغالي، نيروبي"]]);
bank.push([["كم استغرق بولت في رقمه لسباق 100 م ببرلين 2009؟","9.58",0,"ثانية",4,"https://worldathletics.org/news/news/bolt-again-958-world-record-in-berlin-updat","رياضة"],["كم ارتفاع حلقة السلة في NBA؟","10",0,"قدم",1,"https://cdn.nba.com/teams/uploads/sites/1610612760/2022/10/explorers-activity-221101.pdf","رياضة"],["كم ارتفاع عارضة مرمى كرة القدم عن الأرض؟","2.44",0,"متر",4,"https://downloads.theifab.com/downloads/laws-of-the-game-202627-single-pages?l=en","رياضة"],["كم طول سباق الماراثون الرسمي؟","42.195",0,"كم",5,"https://www.worldathletics.org/en/disciplines/road-running/marathon","رياضة"],["كم هدف سُجّل في مونديال قطر؟","172",0,"هدف",2,"https://publications.fifa.com/en/annual-report-2022/2022-at-a-glance/fifa-world-cup-qatar-2022-summary","رياضة"],["كم دفع باريس لفسخ عقد نيمار عام 2017؟","222",0,"مليون يورو",2,"https://uk.investing.com/news/general-news/spains-la-liga-rejects-neymar-payment-over-psg-move--source-505557","رياضة"],["كم تبعد نقطة الجزاء عن خط المرمى؟","11",0,"متر",1,"https://theifab.com/laws/2025-26/the-field-of-play/","رياضة"],["كم هدف رسمي سجّل ميسي لبرشلونة؟","672",0,"هدف",3,"https://www.fcbarcelona.com/en/ficha/2214377/leo-messi","رياضة"],["كم كأس أوروبية للأندية الأبطال صار لريال مدريد بعد نهائي 2024؟","15",0,"لقب",1,"https://www.uefa.com/uefachampionsleague/news/028e-1b07e18d875a-ba78e4b9d9fc-1000--report-madrid-win-champions-league/","رياضة"],["كم مدة فيلم تايتانيك السينمائي بالدقائق؟","194",0,"دقيقة",2,"https://www.filmlinc.org/films/titanic/","ترفيه"],["كم هدف شهد مونديال البرازيل 2014؟","171",0,"هدف",2,"https://inside.fifa.com/tournaments/mens/worldcup/2018russia/news/march-9--wc-countdown-97-days-to-go-2932011","رياضة"],["كم مدة فيلم Interstellar السينمائي؟","169",0,"دقيقة",2,"https://www.bfi.org.uk/film/b07de850-8dd4-5fe1-a1e1-8d27fec041c1/interstellar","ترفيه"],["كم نصف قطر دائرة المنتصف في كرة القدم؟","9.15",0,"متر",4,"https://www.theifab.com/laws/latest/the-field-of-play/?side-menu-open=true","رياضة"],["متى صدر أول بلايستيشن في اليابان؟","1994",0,"سنة",3,"https://www.playstation.com/en-sa/playstation-history/1994-ps-one/","ترفيه"],["كم حلقة في مسلسل صراع العروش الأصلي؟","73",0,"حلقة",2,"https://www.westeros.org/GoT/Epi...","ترفيه"],["كم ترشيح أوسكار لفيلم عودة الملك؟","11",0,"ترشيح",1,"https://www.oscars.org/oscars/ceremonies/2004/memorable-moments?draft=live","ترفيه"],["ما عتبة المبيعات بالملايين التي أعلنت سوني وصول PS2 إليها؟","160",0,"مليون جهاز",2,"https://www.playstation.com/fr-fr/playstation-history/2000-ps2-psp/","ترفيه"],["كم أوسكار فاز بها تايتانيك؟","11",0,"جائزة",1,"https://www.oscars.org/oscars/ceremonies/1998/memorable-moments","ترفيه"],["كم عدد حلقات Breaking Bad؟","62",0,"حلقة",2,"https://en.wikipedia.org/wiki/List_of_Breaking_Bad_episodes","ترفيه"],["متى صدرت سوبر ماريو برذرز الأصلية في اليابان؟","1985",0,"سنة",3,"https://www.nintendo.com/jp/character/mario/en/history/smb/index.html","ترفيه"],["متى عُرض أول فيلم توي ستوري؟","1995",0,"سنة",4,"https://www.pixar.com/our-story","ترفيه"],["كم حلقة في Better Call Saul؟","63",0,"حلقة",2,"https://en.wikipedia.org/wiki/Better_Call_Saul","ترفيه"],["كم عمق تشالنجر ديب التقريبي حسب NOAA؟","10935",0,"متر",4,"https://oceanservice.noaa.gov/facts/oceandepth.html","جغرافيا"],["كم ارتفاع إيفرست بإعلان نيبال والصين 2020؟","8848.86",0,"متر",5,"https://www.guinnessworldrecords.com/world-records/highest-mountain?fb_comment_id=668761399911318_711633705624087","جغرافيا"],["كم طول سور الصين بجميع فروعه بمسح 2012؟","21196.18",0,"كم",5,"https://r.visitbeijing.com.cn/attraction/5","جغرافيا"],["كم مساحة روسيا وفق البنك الدولي؟","17098250",0,"كم²",5,"https://databank.worldbank.org/reports.aspx?country=RUS&source=2","جغرافيا"],["كم مساحة السعودية وفق بيانات البنك الدولي؟","2149690",0,"كم²",5,"https://databank.worldbank.org/id/7fab0830?Report_Name=Saudi-Arabia-Profile","جغرافيا"],["كم تستغرق سنة المريخ تقريبًا؟","687",0,"يوم أرضي",3,"https://www.nasa.gov/learning-resources/nasas-picture-dictionary-y/","فضاء"],["كم سنة أرضية تقريبًا تستغرق دورة نبتون حول الشمس؟","165",0,"سنة أرضية",2,"https://science.nasa.gov/neptune/neptune-facts/","فضاء"],["كم عضوًا بالأمم المتحدة بعد انضمام جنوب السودان 2011؟","193",0,"دولة",2,"https://www.un.org/about-us","جغرافيا"],["كم متوسط المسافة من الأرض للقمر؟","384400",0,"كم",5,"https://solarsystem.nasa.gov/moons/earths-moon/by-the-numbers/","فضاء"],["كم متوسط نصف قطر المشتري؟","69911",0,"كم",5,"https://science.nasa.gov/jupiter/jupiter-facts/","فضاء"],["كم متوسط بُعد زحل عن الشمس لأقرب عُشر مليار كم؟","1.4",0,"مليار كم",4,"https://science.nasa.gov/saturn/facts/","فضاء"],["كم متوسط نصف قطر الأرض؟","6371",0,"كم",4,"https://solarsystem.nasa.gov/planet-compare/","فضاء"],["كم تستغرق الزهرة للدوران حول محورها بالنسبة للنجوم؟","243",0,"يوم أرضي",2,"https://science.nasa.gov/venus/venus-facts/","فضاء"],["لأي طول قد يصل لسان الزرافة حسب حديقة سان دييغو؟","18",0,"بوصة",1,"https://animals.sandiegozoo.org/animals/giraffe?=___psv__p_43182308__t_w_","طبيعة"],["كم عمر الكون المقدّر لأقرب عُشر مليار سنة؟","13.8",0,"مليار سنة",5,"https://spaceplace.nasa.gov/big-bang/en/","فضاء"],["كم يستمر حمل الفيلة تقريبًا؟","22",0,"شهر",1,"https://animals.sandiegozoo.org/animals/elephant","طبيعة"],["كم قلب عند الأخطبوط؟","3",0,"قلب",1,"https://www.visitsealife.com/london/information/news/5-interesting-facts-about-octopus/","طبيعة"],["كم يومًا أرضيًا في سنة عطارد تقريبًا؟","88",0,"يوم أرضي",2,"https://spaceplace.nasa.gov/years-on-other-planets/sp/","فضاء"],["كم بلغ طول التمساح لولونغ؟","6.17",0,"متر",4,"https://www.guinnessworldrecords.com/world-records/117291-largest-crocodile-in-captivity-ever","طبيعة"],["كم بلغت سرعة الشاهين فريتفل في انقضاضه القياسي؟","242",0,"ميل/ساعة",2,"https://www.guinnessworldrecords.com/world-records/70929-fastest-bird-diving?fb_comment_id=932985633406493_1753306598041055%2F","طبيعة"],["كم ارتفاع شجرة جنرال شيرمان حسب خدمة المتنزهات؟","274.9",0,"قدم",5,"https://www.nps.gov/seki/learn/nature/sherman.htm","طبيعة"],["كم سنة كاملة عاشت القطة كريم باف؟","38",0,"سنة كاملة",1,"https://www.guinnessworldrecords.com/world-records/oldest-cat-ever?from=article_link","طبيعة"],["كم بلغ ارتفاع الكلب زيوس عند الكتف عام 2011؟","111.8",0,"سم",5,"https://www.guinnessworldrecords.com/news/icons/zeus-the-tallest-dog","طبيعة"],["كم فقرة في رقبة الزرافة عادة؟","7",0,"فقرة",1,"https://adminzoonooz.sandiegozoo.org/story-hub/zoonooz/when-longer-is-better","طبيعة"],["كم رجل للعنكبوت السليم؟","8",0,"رجل",1,"https://animals.sandiegozoo.org/animals/scorpion","طبيعة"],["كم بلغ طول الأفعى ميدوسا عند قياسها عام 2011؟","7.67",0,"متر",4,"https://www.guinnessworldrecords.com/world-records/longest-snake-ever-captivity-","طبيعة"],["كم ارتفاع جبل فوجي؟","3776",0,"متر",4,"https://www.japan.travel/en/fuji-guide/mt-fuji-more-than-a-mountain/","جغرافيا"],["كم جزيرة رئيسية في اليابان؟","4",0,"جزيرة",1,"https://www.mlit.go.jp/river/basic_info/english/land.html","جغرافيا"],["كم عين للنحلة بما فيها العيون البسيطة؟","5",0,"عين",1,"https://ask.ifas.ufl.edu/publication/4h419","طبيعة"],["كم أقصى عمق لبحيرة بايكال بالقياس الحديث؟","1642",0,"متر",3,"https://www.guinnessworldrecords.com/world-records/deepest-lake","جغرافيا"],["كم طول النيل بالتقدير الشائع؟","6650",0,"كم",4,"https://sis.gov.eg/en/egypt/tourism/landmarks/the-river-nile/","جغرافيا"],["كم شوط لُعب بمباراة إيسنر وماهو 2010؟","183",0,"شوط",2,"https://www.wimbledon.com/pdf/TheWimbledon_Compendium_2019.pdf","رياضة"],["كم ارتفاع كليمنجارو؟","5895",0,"متر",4,"https://www.nbs.go.tz/nbs/takwimu/references/2021_Tanzania_in_Figure_English.pdf","جغرافيا"],["كم الارتفاع الكلي لشلالات آنجل؟","979",0,"متر",3,"https://www.guinnessworldrecords.com/world-records/highest-waterfall","جغرافيا"],["متى افتُتحت قناة السويس؟","1869",0,"سنة",3,"https://www.suezcanal.gov.eg/English/About/SuezCanal/Pages/CanalHistory.aspx","تاريخ"],["متى سقط جدار برلين؟","1989",0,"سنة",3,"https://history.state.gov//milestones/1989-1992/fall-of-communism","تاريخ"],["متى مشى الإنسان على القمر لأول مرة؟","1969",0,"سنة",3,"https://www.nasa.gov/missions/apollo/apollo-11/apollo-11-mission-overview/","تاريخ"],["متى أُعلن توحيد المملكة العربية السعودية؟","1932",0,"سنة",3,"https://saudipedia.com/en/when-was-the-unification-of-saudi-arabia-officially-announced","تاريخ"],["في أي سنة بدأت الألعاب الأولمبية الحديثة؟","1896",0,"سنة",3,"https://stillmed.olympics.com/media/Documents/Olympic-Games/Factsheets/The-Games-of-the-Olympiad.pdf","تاريخ"],["متى غرقت تايتانيك؟","1912",0,"سنة",3,"https://www.si.edu/spotlight/titanic","تاريخ"],["متى اكتشف فريق هوارد كارتر مقبرة توت عنخ آمون؟","1922",0,"سنة",3,"https://egymonuments.gov.eg/en/monuments/tomb-of-tutankhamun/","تاريخ"],["متى سقطت القسطنطينية بيد العثمانيين؟","1453",0,"سنة",3,"https://www.encyclopedia.com/humanities/encyclopedias-almanacs-transcripts-and-maps/constantinople-fall","تاريخ"],["كم طول الفتحة الرئيسية لجسر البوابة الذهبية؟","4200",0,"قدم",4,"https://www.goldengate.org/bridge/bridge-operations/","هندسة"],["متى تأسست الأمم المتحدة؟","1945",0,"سنة",3,"https://www.un.org/about-us","تاريخ"],["كم ارتفاع برج خليفة؟","828",0,"متر",3,"https://bk.emaar.com/en/assets/FACT-SHEET.pdf","هندسة"],["كم ارتفاع برج إيفل بعد إضافة هوائي 2022؟","330",0,"متر",3,"https://www.toureiffel.paris/en/news/history-and-culture/300-330-meters-story-towers-height","هندسة"],["كم طول جسر الملك فهد تقريبًا؟","25",0,"كم",1,"https://saudipedia.com/en/king-fahd-causeway","هندسة"],["متى أُطلق سبوتنيك 1؟","1957",0,"سنة",3,"https://www.nasa.gov/history/65-years-ago-sputnik-ushers-in-the-space-age/","تاريخ"],["كم طول بوينغ 747-8 لأقرب عُشر متر؟","76.3",0,"متر",5,"https://www.boeing.com/content/dam/boeing/boeingdotcom/company/about_bca/startup/pdf/historical/747-8I_-_passenger.pdf","هندسة"],["كم ارتفاع تمثال الحرية من الأرض حتى الشعلة لأقرب قدم؟","305",0,"قدم",3,"https://www.nps.gov/places/000/statue-front.htm","هندسة"],["كم السعة القصوى المعتمدة لركاب A380؟","853",0,"راكب",3,"https://www.airbus.com/en/products-services/commercial-aircraft/passenger-aircraft/a380","هندسة"],["كم بروتونًا في نواة الذهب؟","79",0,"بروتون",2,"https://periodic-table.rsc.org/element/79/Gold","علوم"],["كم عظمة في هيكل الإنسان البالغ عادة؟","206",0,"عظمة",2,"https://bionumbers.hms.harvard.edu/bionumber.aspx?id=102383&s=n&v=2","علوم"],["كم سن دائم مع أضراس العقل في الطقم الكامل؟","32",0,"سن",1,"https://www.merckmanuals.com/home/multimedia/image/identifying-the-permanent-adult-teeth","علوم"],["كم سرعة الضوء في الفراغ بالمتر في الثانية؟","299792458",0,"متر/ث",5,"https://www.nist.gov/pml/owm/si-units-length","علوم"],["كم طابقًا في برج خليفة بحسب إعمار؟","163",0,"طابق",2,"https://www.emaar.com/en/other-emaar-businesses/burj-khalifa","هندسة"],["ما العدد الذري للأوغانيسون؟","118",0,"عنصر",2,"https://periodic-table.rsc.org/element/118/","علوم"],["كم درجة الصفر المطلق بالمئوي؟ اكتب الإشارة السالبة.","-273.15",0,"درجة مئوية",5,"https://www.titech.ac.jp/english/public-relations/about/stories/absolute-zero","علوم"],["كم حجرة في قلب الإنسان؟","4",0,"حجرة",1,"https://www.medlineplus.gov/ency/imagepages/19612.htm","علوم"],["كم زوج كروموسومات في الخلية الجسدية البشرية المعتادة؟","23",0,"زوج",1,"https://www.medlineplus.gov/genetics/understanding/basics/howmanychromosomes/","علوم"],["كم زوج أضلاع عند الإنسان عادة؟","12",0,"زوج",1,"https://www.ncbi.nlm.nih.gov/sites/books/NBK538328/","علوم"],["كم تسارع الجاذبية قرب سطح الأرض لأقرب عُشر؟","9.8",0,"متر/ث²",4,"https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/earth/","علوم"],["كم سعر آيفون 4 جيجا عند إطلاقه الأمريكي مع العقد؟","499",0,"دولار",3,"https://www.apple.com/newsroom/2007/06/28iPhone-Premieres-This-Friday-Night-at-Apple-Retail-Stores/","تقنية"],["كم مل في الجالون السائل الأمريكي لأقرب مل؟","3785",0,"مل",4,"https://www.ams.usda.gov/sites/default/files/media/Pickles_Inspection_Aid_72%5B1%5D.pdf","يوميات"],["كم بت في عنوان IPv4؟","32",0,"بت",1,"https://www.ripe.net/about-us/press-centre/understanding-ip-addressing/","تقنية"],["كم بكسل في صورة UHD بدقة 3840 × 2160؟","8294400",0,"بكسل",5,"https://unepccc.org/wp-content/uploads/sites/2/2016/04/2014-11-eu-electronic-displays-paper.pdf","تقنية"],["متى أُتيح الويب للجمهور على الإنترنت؟","1991",0,"سنة",3,"https://home.cern/science/computing/the-birth-of-the-web/short-history-web?trk=public_post_comment-text","تقنية"],["متى رُفع أول فيديو على يوتيوب؟","2005",0,"سنة",4,"https://www.guinnessworldrecords.com/world-records/109112-first-video-uploaded-to-youtube","تقنية"],["كم سعة أصغر نسخة آيفون عند إطلاقه الأمريكي؟","4",0,"جيجابايت",1,"https://support.apple.com/en-gb/108044","تقنية"],["متى أُطلق PS3 باليابان؟","2006",0,"سنة",4,"https://www.playstation.com/en-us/playstation-history/2007-ps3-ps-vita/","تقنية"],["كم يساوي الرطل الدولي بالجرام لأقرب خمس خانات عشرية؟","453.59237",0,"جرام",5,"https://nvlpubs.nist.gov/nistpubs/Legacy/SP/nistspecialpublication1020-1.pdf","يوميات"],["كم طول شارب رام سينغ عند قياسه عام 2010؟","4.29",0,"متر",4,"https://www.guinnessworldrecords.com/news/2019/9/10-of-the-worlds-biggest-hair-records-589939","غرائب"],["كم أونصة سائلة أمريكية بالجالون الأمريكي؟","128",0,"أونصة سائلة",2,"https://nvlpubs.nist.gov/nistpubs/hb/2026/NIST.HB.44-2026.pdf","يوميات"],["كم قطعة في دزينة الخباز الإنجليزية؟","13",0,"قطعة",1,"https://www.phrases.org.uk/meanings/bakers-dozen.html","يوميات"],["كم ثانية في سبعة أيام كاملة؟","604800",0,"ثانية",5,"https://pmc.ncbi.nlm.nih.gov/articles/PMC8659877/","يوميات"],["كم ملعقة طعام أمريكية في كوب أمريكي؟","16",0,"ملعقة",1,"https://www.inchcalculator.com/convert/cup-to-tablespoon/","يوميات"],["كم دقيقة في سنة كبيسة من 366 يومًا؟","527040",0,"دقيقة",5,"https://www.worldradiohistory.com/Archive-Other-Documments/Archive-Audels-Electric/Audels-XI-Mathematics-Calculations.pdf","يوميات"],["كم سنتيمتر في البوصة؟","2.54",0,"سم",4,"https://www.ars.usda.gov/arsuserfiles/oc/np/commercialstorage/commercialstorage.pdf","يوميات"],["كم وزن يقطينة مايكل جوردان الفائزة عام 2023؟","1246.9",0,"كجم",5,"https://www.guinnessworldrecords.com/world-records/504109-largest-fruit","غرائب"],["كم بلغ طول روبرت وادلو؟","272",0,"سم",3,"https://www.guinnessworldrecords.com/world-records/tallest-man-ever?source=blog","غرائب"],["كم قطعة في سفينة تايتانيك من ليغو رقم 10294؟","9090",0,"قطعة",4,"https://www.lego.com/en-us/service/building-instructions/10294","غرائب"],["كم مساحة بيتزا لوس أنجلوس القياسية في يناير 2023؟","1296.72",0,"م²",5,"https://www.guinnessworldrecords.com/world-records/largest-pizza?fb_comment_id=1000620773287543_1034018819947738","غرائب"],["كم مجموع أطوال أظافر ديانا أرمسترونغ في 2022 لأقرب جزء من مئة؟","13.06",0,"متر",4,"https://www.guinnessworldrecords.com/news/2023/11/the-dutchess-had-worlds-longest-nails-for-five-years-before-cutting-them-760944","غرائب"],["كم بيعت لوحة مخلّص العالم في 2017 لأقرب عُشر مليون شامل الرسوم؟","450.3",0,"مليون دولار",5,"https://www.christies.com/en/stories/the-last-da-vinci-salvator-mundi-e646f1b46c3b4ca1bcdba9cf751c7597","غرائب"],["كم سنة استمرت حازوقة تشارلز أوزبورن تقريبًا؟","68",0,"سنة",2,"https://www.guinnessworldrecords.com/news/2023/7/extreme-measures-person-with-68-year-attack-of-hiccups-took-to-try-and-stop-them-754877","غرائب"],["كم طول أنف محمد أوزيوريك بقياس 2010؟","8.8",0,"سم",4,"https://www.guinnessworldrecords.com/news/2021/11/i-have-been-blessed-mehmet-ozyurek-on-his-record-breaking-nose-683648","غرائب"],["كم طول قناة بنما تقريبًا؟","80",0,"كم",2,"https://pancanal.com/en/history-of-the-panama-canal/","هندسة"],["كم طول الجزء البحري من نفق المانش لأقرب عُشر؟","37.9",0,"كم",5,"https://www.eurostar.com/uk-en/travel-info/eurostar-experience/the-channel-tunnel","هندسة"],["كم بلغ طول شاندرا دانغي أقصر رجل موثّق؟","54.6",0,"سم",5,"https://www.guinnessworldrecords.com/world-records/67521-shortest-man-ever","غرائب"]]
);
bank.push(globalThis.Files362);
function number9(x){
 const v=clean(x,40).replace(/[٠-٩۰-۹]/g,c=>c.charCodeAt(0)&15).replace(/٫/g,'.').replace(/٬/g,',').replace(/−/g,'-');
 if(!/^-?(?:\d{1,10}|\d{1,3}(?:,\d{3}){1,3})(?:\.\d{1,5})?$/.test(v))return '';
 const n=Number(v.replaceAll(',',''));
 return Math.abs(n)<=9999999999?String(n):''
}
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
 if(k===10)q.file=art;
 delete r.guesses;if(k===9){q.unit=art;q.category=example;r.guesses={}}
 delete r.mind;r.card={prompt,key,art,source,example};r.answers={};r.queue=[];r.order={a:[],b:[]};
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
 if(k>=8&&!['a','b'].every(t=>players.some(m=>m.team===t&&m.role==='boss')))return 'نحتاج ريّسين';if(!players.length)return 'بانتظار دخول اللاعبين';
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
 let pool=[1,2,3,4,5,6,7,8,9,10].filter(k=>!missing(r,k));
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
 if(q.kind===10)q.deadline=now+q.file.sec*1000;q.startedAt=now;s.phase='playing';s.until=0;s.hold='';
}
function pause(s,now){s.pausedAt=now}
function resume(s,now){if(s.currentRound?.show)s.currentRound.show+=now-s.pausedAt;
 const duration=now-s.pausedAt;
 if(s.until)s.until+=duration;
 else if(s.currentRound?.startedAt&&!s.currentRound.finishedAt)s.currentRound.pausedMs+=duration;
 s.pausedAt=null;
}
// تُعاد قراءة المواعيد بعد عودة التبويب. لا نتخطى فقرة إذا تأخر مؤقت المتصفح.
function timeLeft(q,now){return Math.max(0,q.frozen??(q.deadline-now))}
function shut(q,now){q.frozen=timeLeft(q,now);q.closed=true}
function investigate(r,action,arg,now){
 const s=r.party7State,q=s.currentRound;
 if(s.phase!=='playing'||arg?.id!==q.id||s.pausedAt)return 'تغيّرت القضية';
 const left=timeLeft(q,now);
 if(action==='filePause'&&!q.closed&&left){
  if(q.frozen!=null){q.deadline=now+left;delete q.frozen}else q.frozen=left;
 }else if(['file10','file20'].includes(action)&&!q.closed&&left){
  const n=action==='file10'?10000:20000;
  if(q.frozen!=null)q.frozen+=n;else q.deadline+=n;
 }else if(action==='fileClose'&&!q.closed)shut(q,now);
 else if(action==='fileYes'||action==='fileNo'){
  const a=r.queue[0];if(!a||arg.ticket!==a.ticket)return 'تم تحكيم الإجابة';
  r.queue.shift();delete r.answers[a.id];
  if(action==='fileYes'){
   shut(q,now);q.winner=a.team;award(s,a.team,q.value);r.queue=[];r.answers={};
  }else{
   q.cool[a.team]=now+3000;q.rejected=a.team;
   if(q.tries.a===2&&q.tries.b===2&&!r.queue.length)shut(q,now);
  }
 }else if(action==='fileReveal'&&q.closed&&!r.queue.length){
  q.solution=r.card.key;q.proof=r.card.source;q.focus=r.card.example?.focus||[];q.replay=now;
  finish(s,q.winner?'حلّها '+s.teams[q.winner].name+' • +'+q.value:'لم يحلّها أحد',now);
  s.span=Math.max(12000,Math.min(20000,10000+Math.ceil(String(q.proof).length/16)*1000));if(!s.over)s.until=now+s.span;
 }else return 'راجع المؤقت والإجابات المعلّقة';
 touch(r);return ''
}

function advance(r,now=Date.now()){
 const s=r.party7State,k=s.currentRound?.kind;
 if(s.over||!k)return false;
 const q=s.currentRound;
 if(k===10&&s.phase==='playing'&&!q.closed&&!timeLeft(q,now)){shut(q,now);touch(r);return true}
 if(k===9&&s.phase==='playing'&&q.show&&!q.open&&!s.pausedAt&&now-q.show>=4200){
 q.open=r.card.key;q.diff={};q.reward={};
 const scaled=x=>Math.round(Number(x)*100000);
 for(const t of ['a','b'])q.diff[t]=Math.abs(scaled(q.showcase[t])-scaled(q.open))/100000;
 for(const t of ['a','b'])q.reward[t]=!q.diff[t]?30:q.diff[t]===Math.min(q.diff.a,q.diff.b)?20:0;
 q.legend=q.level===5&&Object.values(q.reward).includes(30);
 touch(r);return true
 }
 if(k===8&&s.phase==='playing'&&q.show&&!q.open&&!s.pausedAt&&now>=q.show+4100){
 q.open=r.mind.key;
 for(const t of ['a','b'])q.marks[t]=normalize(q.open)===normalize(q.showcase[t]);
 touch(r);return true;
 }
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
 if(k===10){
 if(action==='fileNext'){
  if(s.phase!=='results'||!q.solution||s.over||arg?.id!==q.id)return 'انتهت هذه القضية';
  if(!next(r,now))return 'بانتظار اتصال المشاركين';
  touch(r);return '';
 }
 if(action.startsWith('file'))return investigate(r,action,arg,now);
 if((action==='pause'&&s.phase==='playing')||['correct','wrong','approve','toggle'].includes(action)||q.winner&&s.phase==='playing'&&['skip','final'].includes(action))return 'استخدم لوحة التحقيق';
 }
 if(action==='nearShow'||action==='nearPay'){
 if(k!==9||arg!==q.id||s.phase!=='playing'||s.pausedAt)return 'الدور مغلق';
 if(action==='nearShow'&&!q.show&&q.tries.a&&q.tries.b){q.show=now;q.showcase={...r.guesses}}
 else if(action==='nearPay'&&q.open){
 for(const t of ['a','b'])award(s,t,q.reward[t]);
 const best=Math.min(q.diff.a,q.diff.b);
 const win=q.reward.a===q.reward.b?'تعادل':s.teams[q.reward.a?'a':'b'].name;
 finish(s,win+' • '+(q.legend?'إصابة أسطورية!':!best?'حتى الآلة انصدمت!':best/Math.max(1,Math.abs(+q.open))<.03?'عين الصقر!':q.reward.a===q.reward.b?'الآلة ترفض التصديق!':'الأقرب للرقم'),now)
 }else return 'انتظر اكتمال الكشف';
 touch(r);return ''
 }
 if(action.startsWith('mind')){
 if(k!==8||s.phase!=='playing'||s.pausedAt||arg?.id!==q.id)return 'انتهى الدور';
 const v=clean(arg.v,60);
 if(action==='mindLock'&&!q.lock&&normalize(v)){r.mind={key:v};q.lock=true}
 else if(action==='mindShow'&&!q.show&&r.mind?.a&&r.mind.b){q.show=now;q.showcase={a:r.mind.a,b:r.mind.b}}
 else if(action==='mindFlip'&&q.open&&['a','b'].includes(v))q.marks[v]=!q.marks[v];
 else if(action==='mindVoid'){finish(s,'أُلغي السؤال بلا نقاط',now)}
 else if(action==='mindPay'&&q.open){
 for(const t of ['a','b'])award(s,t,q.marks[t]?30:-5);
 const lines=[['الهوست اختار العنف اليوم!','حتى العم بروجكتر مصدوم!','يرجى إعادة تشغيل مخ الهوست'],['هل بينكم اتفاق سرّي؟','كيف توقعتها؟','تم اختراق عقل الهوست!'],['مخك سهل القراءة يا هوست!','الجميع دخل رأس الهوست!']][+q.marks.a + +q.marks.b];
 r.card.key=q.open;finish(s,shuffle(lines)[0],now);
 }else return 'تحقق من الإجابة ومرحلة الكشف';
 touch(r);return '';
 }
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
   if(!Number.isInteger(count)||count<0||count>1110)return 'عدد الأسئلة غير صالح';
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
   if(party7State.phase==='results'&&(party7State.currentRound.kind!==10||party7State.currentRound.solution))card.key=key;
 }
 return {id,gameMode,code,title,local,rev,party7State,order,members,sent,answers,card};
}
scope.P7={timeLeft,advance,visual,missing,hasScreen,points,uid,kinds,create,player,roster,byId,member,active,questionKind,together,textKind,respondents,ready,touch,join,remove,receive,elapsed,control,view};
})(typeof window==='undefined'?globalThis:window);
