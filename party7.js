(function(){
'use strict';
rememberMode('party7');
document.title=Masrah.party7+' • مسرح 30';
const $=id=>document.getElementById(id),root=$('root'),url=new URL(location.href);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const digits=s=>s.replace(/[٠-٩۰-۹]/g,d=>String(d.charCodeAt(0)&15)).replace(/[^0-9]/g,'');
const label={display:'شاشة العرض',boss:'الريّس',player:'مشارك',host:'الهوست'};
const phases={lobby:'الانتظار',intro:'قبل الجولة',playing:'الجولة شغّالة',judging:'عند الهوست',results:'النتيجة'};
const file=location.protocol==='file:',title=esc(Masrah.party7);
let room,me,net,role='',status='',connected=false,preview,toastTimeout,selection={team:'a',role:'player',name:''},draft='',whichRound,chosen='1',judgeTeam='a',code='',busy=false,ended=false;
const loop=new Audio('./party7-loop.mp3'),laugh=new Audio('./laugh.mp3');
loop.loop=true;loop.volume=.38;laugh.volume=.45;
function say(msg){
 clearTimeout(toastTimeout);$('note').hidden=false;$('note').textContent=msg;
 toastTimeout=setTimeout(()=>$('note').hidden=true,3500);
}
const button=(id,name,cls='',arg='',disabled=false)=>`<button type="button" data-do="${id}" data-arg="${esc(arg)}" class="${cls}" ${disabled?'disabled':''}>${name}</button>`;
const badge=(name,cls='')=>`<span class="tag ${cls}">${name}</span>`;
const icon=(pos='0% 0%',type='')=>`<i class="actor ${type}" style="background-position:${pos}" aria-hidden="true"></i>`;
const card=(content,cls='')=>`<section class="sheet ${cls}">${content}</section>`;
const intro=()=>`<div class="logo">${icon('100% 100%')}<div><small>مسرح 30</small><h1>${title}</h1></div></div>`;
const foot=()=>`<footer><span>✦</span> <bdi>V3.0 ALPHA</bdi> <span>✦</span></footer>`;
const back=()=>`<a class="back" href="./index.html">→ &nbsp; اختيار اللعبة</a>`;
const homeBtn=()=>`<a href="./party7.html" class="btn pale">الرجوع للغرف</a>`;
function paint(html,cls=''){
 const a=document.activeElement,id=a?.id,caret=a?.selectionStart,end=a?.selectionEnd;
 root.className=cls;root.innerHTML=html;
 if(id&&$(id)){const b=$(id);b.focus({preventScroll:true});if(caret!=null)b.setSelectionRange(caret,end)}
 tick();
}
function home(){
 paint(`${back()}${intro()}
 ${file?'<p class="warn">فتحت اللعبة من ملف على جهازك. للعب بالجوالات افتح رابط GitHub Pages. تقدر تجرّب التبويبات على خادم محلي.</p>':''}
 <div class="entry">
 ${card(`<div class="heading">${icon('50% 0%')}<h2>أنا الهوست</h2></div>
 <form id="create">
 <label>اسم الغرفة<input id="title" maxlength="25" placeholder="سهرة المسرح" autocomplete="off"></label>
 <div class="fields"><label>الفريق الأول<input id="a" maxlength="18" placeholder="الأحمر"></label>
 <label>الفريق الثاني<input id="b" maxlength="18" placeholder="الأخضر"></label></div>
 <button class="red" ${file?'disabled':''}>أنشئ غرفة</button>
 ${button('local','تجربة بتبويبات المتصفح','pale small','',file)}
 </form>`)}
 ${card(`<div class="heading">${icon('0% 0%','snack')}<h2>معي رمز</h2></div>
 <form id="join">
 <label>رمز الغرفة<input id="code" dir="ltr" class="code" maxlength="8" inputmode="numeric" placeholder="000000" required autocomplete="off"></label>
 <button class="green" ${file?'disabled':''}>دخول مشارك أو ريّس</button>
 ${button('display','دخول شاشة العرض','pale','',file)}
 <p class="help">الريّس يحجز دوره بعد اختيار الفريق.</p>
 </form>`)}
 </div><p class="guide">لجلسة الأصحاب، افتح غرفة من جهاز واحد وشارك الرمز مع الباقين.</p>${foot()}`,'welcome');
}
function waiting(message,failed=false){
 paint(`${intro()}${card(`<h2>${failed?'تعذّر الدخول':'نتصل بالغرفة'}</h2><div class="code">${esc(code)}</div><p>${esc(message)}</p>
 <div class="line">${failed?button('retry','حاول مجددًا','red'):''}${homeBtn()}</div>`)}`,'compact');
}
function invite(role){
 const a=new URL('./party7.html',location.href);
 a.searchParams.set('room',code);a.searchParams.set('role',role);return a.href;
}
function openSeat(display){
 const value=digits($('code').value);
 if(value.length!==6)return say('الرمز من ستة أرقام');
 code=value;location.assign(invite(display?'display':'player'));
}
function profile(){
 if(!preview||role==='display')return;
 const t=selection.team,boss=preview.boss[t==='a'?0:1],full=preview.counts[t==='a'?0:1]>=6;
 if(boss)selection.role='player';
 paint(`${back()}${intro()}${card(`<small>${esc(preview.title)} • ${code}</small><h2>خذ مقعدك</h2>
 <form id="seat"><label>اسمك<input id="name" maxlength="18" required value="${esc(selection.name)}" placeholder="اسمك على الشاشة" autocomplete="off"></label>
 <p>اختر فريقك</p><div class="fields">${['a','b'].map((id,i)=>button('team',esc(preview.teams[id].name)+' <bdi>'+preview.counts[i]+'/6</bdi>',id===t?(i?'green':'red'):'pale',id)).join('')}</div>
 <p>اختر دورك</p><div class="fields">${button('role','مشارك',selection.role==='player'?'gold':'pale','player')}${button('role',boss?'الريّس محجوز':'★ الريّس',selection.role==='boss'?'gold':'pale','boss',boss)}</div>
 <button class="red" ${!connected||full?'disabled':''}>${full?'الفريق مكتمل':selection.role==='boss'?'تأكيد وحجز دور الريّس':'دخول الفريق'}</button></form>
 <p class="help">الريّس يشارك مع الفريق، ويجاوب باسمه في فقرات الصور والترتيب.</p>`)}${connectionInfo()}`,'compact');
}
function connectionInfo(){
 return !connected?`<p class="warn" role="alert">${esc(status||'نحاول استعادة الاتصال…')}</p>`:'';
}
function top(){
 const online=P7.roster(room).filter(p=>p.online).length,displays=room.members.filter(m=>m.role==='display'&&m.online).length;
 return `<header class="bar"><div class="where">${icon('50% 0%')}<div><small>${title} &nbsp; / &nbsp; ${label[me?.role||role]}</small><h2>${esc(room.title)}</h2></div></div>
 <div class="presence">${badge(room.local?'تجربة محلية':'غرفة مباشرة') }${badge(online+' مشارك • '+displays+' عرض','on')} <bdi class="pin">${code}</bdi></div></header>${connectionInfo()}`;
}
function scores(){
 return `<div class="scores">${['a','b'].map(t=>{
   const a=room.party7State.teams[t];
   return `<div class="score team-${t}">${icon(t==='a'?'0% 0%':'50% 50%','snack')}<h3>${esc(a.name)}</h3><bdi>${a.score}</bdi></div>`;
 }).join('')}</div>`;
}
function lists(admin=false,answers=false){
 const s=room.party7State;
 return `<div class="lists">${['a','b'].map(t=>{
   const people=P7.roster(room,t).filter(m=>!answers||P7.active(room,m.id));
   return `<section><h3 class="color-${t}">${esc(s.teams[t].name)} <bdi>${people.length}/6</bdi></h3>
    ${people.length?people.map((m,i)=>`<div class="person ${m.online?'':'off'}">
     <span>${answers?(i+1)+'. ':''}${m.role==='boss'?'★ ':''}${esc(m.name)}${m.online?'':' (منقطع)'}</span>
     ${answers?`<strong>${esc(room.answers[m.id]?.text||'—')}</strong>`:admin?`<div class="tools">
     ${m.role==='boss'&&['lobby','intro','results'].includes(s.phase)?button('free','فك الحجز','mini pale',m.id):''}
     ${button('remove','إخراج','mini pale',m.id)}</div>`:''}
    </div>`).join(''):'<p class="help">ننتظر اللاعبين…</p>'}
   </section>`;
 }).join('')}</div>`;
}
const samples=['','اضغط الجرس أول ما تشوف الإشارة','وش الشخصية اللي على الشاشة؟','رتّب الأرقام من الأصغر للأكبر','بدون كلام، اكتبوا نفس لون الفاكهة اللي في بالكم','بدون كلام، كل واحد يكتب فاكهة مختلفة','وش يرمز له التاج؟','مين الشخصية ورا الضباب؟'];
function order(t,canMove){
 const a=room.order[t];
 return `<section><h3>${esc(room.party7State.teams[t].name)}</h3>${a.map((v,i)=>`<div class="number"><b>${v}</b>${canMove?`<div>${button('up','↑','pale',i,i===0)} ${button('down','↓','pale',i,i===2)}</div>`:''}</div>`).join('')}</section>`;
}
function board(){
 const s=room.party7State,q=s.currentRound,k=q?.kind,b=s.buzz,large=role==='display';
 if(!q)return card(`<div class="standby">${icon('100% 100%')}<div><small>الغرفة مفتوحة</small><h2>بانتظار إشارة الهوست</h2><p>ادخل «${title}» من جوالك واكتب الرمز</p><div class="code">${code}</div></div></div>`,'board');
 const sent=room.sent||Object.keys(room.answers);
 const feedback=k===1?(b.winner?`<h2>جرس ${esc(b.winner.name)}</h2><p>فريق ${esc(s.teams[b.winner.team].name)}</p>`:b.lockedTo?`<h3>فرصة السرقة لفريق ${esc(s.teams[b.lockedTo].name)}</h3>`:''):
 k===3?(large?`<div class="lists">${order('a',false)}${order('b',false)}</div>`:''):
 `<p>وصلت ${sent.length} من ${P7.respondents(room).length} إجابات</p>`;
 return card(`<div class="strip"><span>جولة ${q.number} • تجربة</span>${badge(s.pausedAt?'متوقفة':phases[s.phase])}<bdi id="clock">00:00</bdi></div>
 <h2>${P7.kinds[k]}</h2>
 ${s.pausedAt?'<h3>الهوست وقّف الجولة مؤقتًا</h3>':s.phase==='intro'?'<p>استعدوا… الهوست بيبدأ الجولة</p>':s.phase==='results'?`<h3>${esc(s.result)}</h3>`:`
 ${[2,6,7].includes(k)?`<div class="pict" ${k===7?'id="mist"':''}>${icon(k===6?'100% 100%':'50% 50%',k===6?'':'snack')}</div>`:''}
 <p class="question">${samples[k]}</p>${feedback}`}
 ${s.revealed?lists(false,true):''}`,'board');
}
function links(){
 const link=(role,text)=>`<div class="invite">${button('copy',text,'pale',role)}<a class="btn green" href="${esc(invite(role))}" target="_blank" rel="noopener">فتح</a></div>`;
 return card(`<small>رمز الغرفة</small><div class="code">${code}</div>${link('player','نسخ دعوة اللاعبين')}${link('display','نسخ رابط العرض')}
 <p class="help">${room.local?'جرّب الأدوار بفتح عدة تبويبات في نفس المتصفح على هذا الجهاز.':'خلّ صفحة الهوست مفتوحة والشاشة شغّالة طول الجلسة.'}</p>`,'tickets');
}
function controls(){
 const s=room.party7State,q=s.currentRound,k=q?.kind,play=['playing','judging'].includes(s.phase);
 const name=s.phase==='intro'?'ابدأ الجولة':'ابدأ التجربة';
 const options=P7.kinds.slice(1).map((v,i)=>`<option value="${i+1}" ${+chosen===i+1?'selected':''}>${v}</option>`).join('');
 const answerTeams=['a','b'].filter(t=>k===3||Object.keys(room.answers).some(id=>P7.byId(room,id)?.team===t));
 if(!answerTeams.includes(judgeTeam))judgeTeam=answerTeams[0]||'a';
 const judge=k===1?!!s.buzz.winner:answerTeams.length>0;
 return card(`<h3>تحكم الهوست</h3>
 ${!play?`<div class="line"><select aria-label="فقرة للتجربة" id="kind">${options}</select>${button('draw','سحب عشوائي','pale')}</div>
 ${button('start',name,'red wide')}`:`
 <div class="fields">${button('pause',s.pausedAt?'استئناف':'إيقاف مؤقت','gold')}${button('skip','تجاوز','pale','',!!s.pausedAt)}</div>
 ${P7.textKind(k)&&!s.revealed?`<div class="private"><small>خاص بالهوست</small>${lists(false,true)}</div>
 ${button('reveal','كشف الإجابات على العرض','gold wide','',s.phase!=='judging'||!!s.pausedAt)}`:''}
 ${k!==1&&judge?`<div class="line">${answerTeams.map(t=>button('judge',esc(s.teams[t].name),judgeTeam===t?'gold':'pale',t)).join('')}</div>`:''}
 <div class="fields">${button('correct','✓ صح','green',judgeTeam,!judge||!!s.pausedAt)}${button('wrong','✕ خطأ','red',judgeTeam,!judge||!!s.pausedAt)}</div>`}
 <div class="line sounds">${button('music','الموسيقى '+(s.sound.music?'✓':'×'),'mini '+(s.sound.music?'green':'pale'))}${button('effects','المؤثرات '+(s.sound.effects?'✓':'×'),'mini '+(s.sound.effects?'green':'pale'))}</div>
 <p class="help">التجربة تحسب نقاط الجرس فقط. باقي الفقرات لاختبار الأدوار والمزامنة.</p>`,'controls');
}

function myPanel(){
 const s=room.party7State,q=s.currentRound,k=q?.kind,t=me.team,b=s.buzz;
 const heading=`<h2>${esc(me.name)}</h2><div>${badge(esc(s.teams[t].name),'team-'+t)} ${badge(label[me.role])}</div>`;
 let input='';
 if(s.phase==='lobby'||s.phase==='results'||s.phase==='intro'){
   if(me.role==='boss')input=button('release','التنازل عن دور الريّس','pale');
   else if(!s.bossLock[t])input=button('claim','★ تأكيد وحجز دور الريّس','gold');
   else input=`<p>ريّس فريقك • ${esc(P7.byId(room,s.bossLock[t])?.name)}</p>`;
 }else if(!P7.active(room,me.id))input='<p>انضمّيت بعد البداية، تلعب الجولة الجاية.</p>';
 else if(s.pausedAt)input='<p>انتظر استئناف الجولة</p>';
 else if(k===1){
   const mine=b.winner?.id===me.id,disabled=!!b.winner||b.tried.includes(t)||!connected;
   input=button('buzz',mine?'جاوب!':disabled?'مقفول':'الجرس','buzzer','',disabled);
   if(mine)input+='<p>أنت الأسرع، جاوب بصوتك!</p>';
 }else if(!P7.together(k)&&me.role!=='boss')input='<p>الدور على الريّس. تابعوا شاشة العرض.</p>';
 else if(k===3)input=order(t,true);
 else if(room.sent.includes(me.id))input=`<p>✓ وصلت إجابتك للهوست</p>`;
 else input=`<form id="answer"><label>${P7.together(k)?'جوابك السرّي • ممنوع الكلام':'جواب الفريق'}<input id="reply" maxlength="100" autocomplete="off" value="${esc(draft)}" placeholder="اكتب هنا" required></label>
 <button class="green" ${connected?'':'disabled'}>إرسال الإجابة</button></form>`;
 return card(heading+input,'personal');
}
function render(){
 if(!room)return;
 const s=room.party7State;
 if(whichRound!==s.currentRound?.id){draft='';whichRound=s.currentRound?.id}
 const host=role==='host',display=role==='display';
 const end=host?button('end','إنهاء الغرفة','ghost'):button('exit',display?'خروج من العرض':'مغادرة الغرفة','ghost');
 let content;
 if(host){
   content=`<div class="desk"><div class="stage">${scores()}${board()}${controls()}</div>
   <aside>${links()}${card(`<h3>الفريقان</h3>${lists(true)}<p class="help">★ الريّس • ضمن الستة في كل فريق</p>`,'manage')}</aside></div>`;
 }else if(display){
   content=`${scores()}${board()}${s.phase==='lobby'?card(lists(),'audience'):''}`;
 }else content=`${scores()}${myPanel()}${board()}`;
 paint(`${top()}<div class="roomcontent">${content}</div><div class="bottom">${end}${foot()}</div>`,'room '+(host?'host':display?'display':'player'));
 if(!connected)root.querySelectorAll('.roomcontent button').forEach(b=>b.disabled=true);
}
function tick(){
 const e=$('clock');if(!e||!room)return;
 const ms=P7.elapsed(room.party7State,net?.time?.()||Date.now()),sec=Math.floor(ms/1000);
 const text=String(Math.floor(sec/60)).padStart(2,'0')+':'+String(sec%60).padStart(2,'0');
 if(e.textContent!==text)e.textContent=text;
 const mist=$('mist');if(mist)mist.style.filter='blur('+Math.max(0,18*(1-sec/30))+'px)';
}
setInterval(tick,250);
function update(r,m){
 room=r;me=m;busy=false;
 const s=r.party7State;
 if(role==='host'){
   if(s.sound.music&&loop.paused)loop.play().catch(()=>{});
   if(!s.sound.music)loop.pause();
 }
 render();
}
function state(ok,note=''){
 connected=ok;status=note;
 if(room)render();
 else if(preview&&role!=='display')profile();
 else if(!ok)waiting(note);
}
function finish(message){
 ended=true;loop.pause();
 paint(`${intro()}${card(`<h2>${esc(message)}</h2><div class="line">${homeBtn()}<a class="btn red" href="./index.html">اختيار اللعبة</a></div>`)}`,'compact');
}
function fail(message){
 net?.close();waiting(message,true);busy=false;
}
const events={status:state,change:update,fail,error:msg=>{busy=false;say(msg)},end:k=>finish(k==='ended'?'انتهت الغرفة':'خرجت من الغرفة'),
 preview:(info,stored)=>{
   if(!preview&&stored.name){selection={name:stored.name,team:stored.team,role:stored.role}}
   room=null;me=null;preview=info;busy=false;profile();
 }};
function host(r){
 role='host';code=r.code;waiting('نجهّز مقاعد الفريقين…');
 net=P7Net.openHost(r,events);
}
function make(local){
 if(file||busy)return;
 const a=$('a').value.trim()||'الأحمر',b=$('b').value.trim()||'الأخضر';
 if(a===b)return say('خلّ لكل فريق اسم مختلف');
 const r=P7.create(P7Net.code(local),$('title').value,a,b,local);
 busy=true;
 history.replaceState(null,'','./party7.html?host='+r.code);
 P7Net.write('host-'+r.code,r,true);host(r);
}
async function copy(role){
 const text=invite(role);
 try{await navigator.clipboard.writeText(text);say('تم نسخ '+(role==='display'?'رابط العرض':'دعوة اللاعبين'))}
 catch(e){window.prompt('انسخ الرابط',text)}
}
function sound(action){
 const s=room.party7State;
 if(action==='wrong'&&s.sound.effects){laugh.currentTime=0;laugh.play().catch(()=>{})}
 if(action==='music'&&!s.sound.music)loop.play().catch(()=>say('تعذّر تشغيل الموسيقى، تأكد من رفع ملف الصوت'));
}
root.addEventListener('input',e=>{
 if(e.target.id==='reply')draft=e.target.value;
 if(e.target.id==='name')selection.name=e.target.value;
});
root.addEventListener('change',e=>{
 if(e.target.id!=='kind')return;
 chosen=e.target.value;
 if(room.party7State.phase==='intro')net.act('draw',chosen);
});
root.addEventListener('submit',e=>{
 e.preventDefault();if(busy)return;
 switch(e.target.id){
   case 'create':make(false);break;
   case 'join':openSeat(false);break;
   case 'seat':
    selection.name=$('name').value.trim();
    if(!selection.name)return say('اكتب اسمك');
    if(!connected)return say('انتظر الاتصال');
    busy=true;net.send({type:'join',...selection});break;
   case 'answer':
    if(!$('reply').value.trim())return say('اكتب إجابة');
    busy=true;net.send({type:'act',action:'answer',text:$('reply').value,round:whichRound});break;
 }
});
root.addEventListener('click',e=>{
 const el=e.target.closest('button[data-do]');if(!el||el.disabled)return;
 const a=el.dataset.do,arg=el.dataset.arg;
 if(a==='retry')return location.reload();
 if(a==='local')return make(true);
 if(a==='display')return openSeat(true);
 if(a==='role'||a==='team'){selection[a]=arg;profile();return}
 if(a==='copy')return copy(arg);
 if(a==='exit'||a==='end'){
   if(role!=='display'&&!confirm(a==='end'?'تنهي الغرفة وتخرج الجميع؟':'تغادر وتحرّر مقعدك؟'))return;
   net.close(true);finish(a==='end'?'انتهت الغرفة':'غادرت الغرفة');
   history.replaceState(null,'','./party7.html');return;
 }
 if(!connected)return say('انتظر الاتصال');
 if(role==='host'){
   if(a==='judge'){judgeTeam=arg;render();return}
   if(['remove','free'].includes(a)&&!confirm((a==='free'?'تفك حجز الريّس عن ':'تخرج ')+P7.byId(room,arg)?.name+'؟'))return;
   if(a==='start'){
     const kind=room.party7State.phase==='intro'?P7.questionKind(room):Number(chosen);
     if(!P7.roster(room).some(m=>m.online))return say('دخّل مشارك واحد على الأقل للتجربة');
     if(!P7.together(kind)&&kind!==1&&!P7.roster(room).some(m=>m.online&&m.role==='boss'))return say('هذي الفقرة تحتاج ريّس متصل');
     if(room.party7State.phase!=='intro')net.act('draw',chosen);
   }
   sound(a);net.act(a,arg);
   if(a==='draw'){chosen=String(P7.questionKind(room));render()}
 }else{
   const msg={type:'act',action:a,round:whichRound};
   if(a==='up'||a==='down')Object.assign(msg,{action:'move',index:Number(arg),step:a==='up'?-1:1,version:room.order[me.team].join('')});
   net.send(msg);
 }
});
window.addEventListener('pagehide',()=>{if(!ended)net?.close()});
window.addEventListener('pageshow',e=>{if(e.persisted&&!ended)location.reload()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)net?.wake?.()});
const owner=url.searchParams.get('host'),roomCode=url.searchParams.get('room');
if(file)home();
else if(owner&&/^\d{6}$/.test(owner)){
 code=owner;
 const r=P7Net.restore(code);
 if(r){chosen=String(P7.questionKind(r)||1);host(r)}else waiting('تحكم الهوست متاح من التبويب اللي أنشأ الغرفة فقط.');
}else if(roomCode&&/^\d{6}$/.test(roomCode)){
 code=roomCode;role=url.searchParams.get('role')==='display'?'display':'player';
 waiting('ننتظر رد الهوست…');net=P7Net.client(code,role==='display',events);
}else home();
})();
