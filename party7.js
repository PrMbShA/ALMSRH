(async function(){
'use strict';
rememberMode('party7');
document.title=Masrah.party7+' • مسرح 30';
const $=id=>document.getElementById(id),root=$('root'),url=new URL(location.href);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const digits=s=>s.replace(/[٠-٩۰-۹]/g,d=>String(d.charCodeAt(0)&15)).replace(/[^0-9]/g,'');
const label={display:'شاشة العرض',boss:'الريّس',player:'مشارك',host:'الهوست'};
const phases={lobby:'الانتظار',intro:'قبل الجولة',playing:'الجولة شغّالة',judging:'عند الهوست',results:'النتيجة'};
const tour=url.searchParams.get('showcase')==='1'&&!url.searchParams.has('room')&&!url.searchParams.has('host');
const file=location.protocol==='file:',title=esc(Masrah.party7);
let room,me,net,role='',status='',connected=false,preview,toastTimeout,selection={team:'a',role:'player',name:Pass349.name},draft='',whichRound,code='',busy=false,ended=false;
function say(msg){
 clearTimeout(toastTimeout);$('note').hidden=false;$('note').textContent=msg;
 toastTimeout=setTimeout(()=>$('note').hidden=true,3500);
}
const button=(id,name,cls='',arg='',disabled=false)=>`<button type="button" data-do="${id}" data-arg="${esc(arg)}" class="${cls}" ${disabled?'disabled':''}>${name}</button>`;
const badge=(name,cls='')=>`<span class="tag ${cls}">${name}</span>`;
const icon=(pos='0% 0%',type='')=>`<i class="actor ${type}" style="background-position:${pos}" aria-hidden="true"></i>`;
const card=(content,cls='')=>`<section class="sheet ${cls}">${content}</section>`;
const intro=()=>`<div class="logo">${icon('100% 100%')}<div><small>مسرح 30</small><h1>${title}</h1></div></div>`;
const foot=()=>`<footer><span>✦</span> <bdi>V3.5.4 ALPHA</bdi> <span>✦</span></footer>`;
const back=()=>`<a class="back" href="./index.html">→ &nbsp; اختيار اللعبة</a>`;
const homeBtn=()=>`<a href="./party7.html" class="btn pale">الرجوع للغرف</a>`;
function paint(html,cls=''){
 const a=document.activeElement,id=a?.id,caret=a?.selectionStart,end=a?.selectionEnd;
 root.className=cls;root.innerHTML=html;
 if(id&&$(id)){const b=$(id);b.focus({preventScroll:true});if(caret!=null)b.setSelectionRange(caret,end)}
 tick();
}
let limitDraft=null,difficultyDraft=null;
function limitField(value){
 return `<label class="round-limit">عدد أسئلة المباراة
 <input id="limit" type="text" inputmode="numeric" autocomplete="off" dir="ltr" placeholder="1 – 1110" value="${esc(value||'')}" list="round-presets" aria-describedby="limit-hint">
 <datalist id="round-presets">${[5,10,15,20,21,25,30,40,50,70,105,111,154,161,210,333,555,1110].map(n=>'<option value="'+n+'"></option>').join('')}</datalist>
 <small id="limit-hint">اكتب من ١ إلى ١١١٠ أو اتركه فارغًا لإنهاء المباراة يدويًا.</small></label>
 <label class="round-limit">صعوبة الأسئلة
 <select id="difficulty">${levels.map((l,i)=>'<option value="'+i+'" '+(i===(difficultyDraft??room?.party7State?.difficulty??0)?'selected':'')+'>'+l+' · '+[1110,227,220,223,220,220][i]+' سؤالًا</option>').join('')}</select>
 <small>تبدأ الإعادة بعد نفاد الأسئلة المتاحة للمستوى والأدوار المتصلة.</small></label>`;
}
function readLimit(){
 const field=$('limit'),raw=field.value.trim();
 if(!raw)return 0;
 const value=Number(digits(raw));
 if(!/^[0-9٠-٩۰-۹]+$/.test(raw)||value<1||value>1110){
   say('اختر عددًا صحيحًا من ١ إلى ١١١٠ أو اترك الحقل فارغًا');
   field.focus();return null;
 }
 return value;
}
function home(){
 paint(`${back()}${intro()}
 ${file?'<p class="warn">فتحت اللعبة من ملف على جهازك. للعب بالجوالات افتح رابط GitHub Pages. تقدر تجرّب التبويبات على خادم محلي.</p>':''}
 <div class="line">${button("passport",esc(Pass349.name||"دخول أو إنشاء حساب"),"mini")}</div>
 <div class="entry">
 ${card(`<div class="heading">${icon('50% 0%')}<h2>أنا الهوست</h2></div>
 <form id="create">
 <label>اسم الغرفة<input id="title" maxlength="25" placeholder="سهرة المسرح" autocomplete="off"></label>
 <div class="fields"><label>الفريق الأول<input id="a" maxlength="18" placeholder="الأحمر"></label>
 <label>الفريق الثاني<input id="b" maxlength="18" placeholder="الأخضر"></label></div>
 ${limitField(0)}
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
 </div><p class="guide">١٠ فقرات • ١١١٠ سؤالًا • ٥ مستويات صعوبة</p>${foot()}`,'welcome');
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
 paint(`${back()}${intro()}${card(`<small>${esc(preview.title)} • ${code}</small><h2>خذ مقعدك</h2>${button('passport',esc(Pass349.name?'بطاقتي · '+Pass349.name:'دخول لحفظ أسئلتي'),'mini pale')}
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
 ${role==='display'?'<button id="unlock" data-do="unlock" class="gold">♫ تفعيل الصوت</button>':''}<div class="presence">${badge(room.local?'تجربة محلية':'غرفة مباشرة') }${badge(online+' مشارك • '+displays+' عرض','on')} <bdi class="pin">${code}</bdi></div></header>${connectionInfo()}`;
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
function order(t,canMove){
 const a=room.order[t];
 return `<section><h3>${esc(room.party7State.teams[t].name)}</h3>${a.map((v,i)=>`<div class="number"><b dir="${/[ء-ي]/.test(room.card.items[v-1])?'rtl':'ltr'}">${esc(room.card.items[v-1])}</b>${canMove?`<div>${button('up','↑','pale',i,i===0)} ${button('down','↓','pale',i,i===a.length-1)}</div>`:''}</div>`).join('')}</section>`;
}
function art(icons){
 return icons.map(i=>icon((i%3)*50+'% '+Math.floor(i/3)*50+'%','snack')).join('');
}
const atlases=['mem0','mem1','sheet0','sheet1'];
function warmPictures(){
 for(const id of atlases){
   const img=new Image();
   img.onerror=()=>say('تعذّر تحميل '+id+'.webp، تأكد من رفع ملفات الصور');
   img.src='./'+id+'.webp?v=342';
 }
}
function photo(k,n){
 if(typeof n==='string'&&MasrahPhotos[n])return '<div class="frame33 pin348"><img alt="" src="'+MasrahPhotos[n]+'"></div>';
 if(Array.isArray(n)){
  const cols=n.length===1?1:n.length===4?2:3;
  return '<div dir="ltr" class="frame33 mosaic348 cols'+cols+'" style="grid-template-columns:repeat('+cols+',1fr);grid-template-rows:repeat('+Math.ceil(n.length/cols)+',1fr)">'+puzzle(n)+'</div>';
 }
 const x=n%5,y=Math.floor((n%15)/5),name=atlases[(k===7?2:0)+Math.floor(n/15)];
 return '<div class="frame33"><i style="background-image:url(./'+name+'.webp?v=342);background-position:'+x*25+'% '+y*50+'%"></i></div>';
}
function puzzle(glyphs){
 return glyphs.map(g=>MasrahSymbols[g]?'<img alt="" src="'+MasrahSymbols[g]+'">':'<b>'+esc(g)+'</b>').join('');
}
const levels=['كل المستويات','سهل','سهل - متوسط','متوسط','متوسط - صعب','صعب'];
const rules=['','أسرع ضغطة تفتح الجرس. جاوب بصوتك، وإذا أخطأت تنتقل الفرصة للخصم.','احفظوا المشهد. بعد اختفائه، يرسل كل ريّس إجابة واحدة.','كل ريّس يرتّب بالسهمين. أول ترتيب صحيح يفوز فورًا.','ممنوع الكلام. لازم كل أعضاء فريقك يكتبون نفس الجواب.','ممنوع الكلام. لازم كل واحد في فريقك يكتب جوابًا مختلفًا.','استنتجوا المعنى من الرموز. بعد كل خطأ انتظروا ثانيتين للمحاولة من جديد.','تتضح الصورة خلال 30 ثانية. لكل ريّس محاولتان، والأسرع يكسب أكثر.'];
const prizes=['','صح +10  •  خطأ −5','15 إلى 25 نقطة  •  خطأ −5','25 ثم 20 ثم 15 نقطة','تطابق +40  •  اختلاف −20','اختلاف +40  •  تكرار −20','15 إلى 25 نقطة حسب الصعوبة','25 ثم 20 ثم 15 نقطة'];
function countdown(s){
 return `<div class="countdown"><span>${s.phase==='intro'?'تبدأ الفقرة خلال':'الفقرة التالية خلال'} <b id="remain"></b> ث</span><div class="track"><i id="fill"></i></div></div>`;
}
function teamReport(s,q){
 return `<div class="report">${['a','b'].map(t=>{
   const n=q.delta[t];
   return `<div class="team-${t}">${esc(s.teams[t].name)} <bdi>${n>0?'+':''}${n}</bdi></div>`;
 }).join('')}</div>`;
}
rules.push('الهوست يختار إجابة حقيقية تنطبق على السؤال ويختمها. كل ريّس يتوقعها سرًا. ممنوع الكلام.')
prizes.push('تطابق +30 • خطأ −5')
function mindBoard(s,q,c){
 const seat=t=>`<div class="mh-seat team-${t}"><small>${esc(s.teams[t].name)}</small><strong id="mh-${t}">${q.tries[t]?'مختوم ✓':'…'}</strong></div>`
 return `<section class="mh-box ${s.stage?.calm?'mh-still':''}"><h3>${esc(c.prompt)}</h3><div class="mh-row">${seat('a')}<div class="mh-machine">${s.stage?.actors===false?'':`<svg viewBox="0 0 160 108" width="100%" aria-label="الدكتور مخ" stroke="#321c18" stroke-width="4" fill="#f59686"><path fill="#9cc6b9" d="M20 92V59a60 55 0 0 1 120 0v33Z"/><g class="mh-doc"><path d="M80 24Q55 6 44 32Q22 35 35 62Q28 85 60 83Q80 95 97 83Q135 88 125 62Q141 35 114 31Q103 8 80 24Z"/><path fill="none" d="M80 24v15m-36-7q22-2 13 10m57-11q-21 1-10 11M69 73q11 12 22-2"/><g fill="#fff5ce"><circle cx="60" cy="55" r="16"/><circle cx="100" cy="55" r="16"/></g><path d="M76 54h8M64 49v12m32-12v12" stroke-width="7"/></g><rect x="13" y="88" width="134" height="16" rx="6" fill="#bd7836"/><path stroke="#ffe490" stroke-dasharray="8 7" d="M41 96h79"/></svg>`}</div>${seat('b')}</div>
 <b id="mh-status">${q.open?'الهوست اختار «'+esc(q.open)+'»':q.show?'نفتح الأظرف…':!q.lock?'الهوست يكتب سرّه…':q.tries.a&&q.tries.b?'جاهزين للكشف!':'توقّعوا وش في راسه'}</b>
 ${q.dispute?'<small>اعتراض من '+esc(s.teams[q.dispute].name)+' • بانتظار حكم الهوست</small>':''}</section>`
}
function mindTick(q,s){
 if(!q.show||!$('mh-a'))return;
 const dt=(s.pausedAt||net?.time?.()||Date.now())-q.show;
 for(const t of ['a','b'])if(q.open||dt>=(t==='a'?0:600))$('mh-'+t).textContent=q.showcase[t];
 if(!q.open&&dt>=1100)$('mh-status').textContent=Math.max(1,Math.ceil((4100-dt)/1000));
}

rules.push('كل ريّس يرسل رقمًا واحدًا بسرية. الأقرب يفوز حتى لو أرسل آخر واحد!')
prizes.push('الأقرب +20 • مطابق +30 • بلا خصم')
const fmt9=v=>Number(v).toLocaleString('en-US',{maximumFractionDigits:5})
function nearBoard(q,c,s){
 const side=t=>`<div class="mh-seat team-${t}"><small>${esc(s.teams[t].name)}</small><bdi dir="ltr">${q.show?fmt9(q.showcase[t]):q.tries[t]?'✓ مختوم':'•••'}</bdi>${q.open?'<small>الفرق <bdi>'+fmt9(q.diff[t])+'</bdi> • +'+q.reward[t]+'</small>':''}</div>`
 let bar=''
 if(q.open){
 const x=[+q.showcase.a,+q.open,+q.showcase.b],l=Math.min(...x),h=Math.max(...x)
 bar='<div class="nr-line" dir="ltr">'+x.map((v,i)=>'<i style="left:'+(l===h?50:4+92*(v-l)/(h-l))+'%;background:'+['#972d22','#edb142','#126356'][i]+';top:'+(-9+i*7)+'px"></i>').join('')+'</div>'
 }
 return `<section class="mh-box nr-box ${s.stage?.calm?'mh-still':''} ${q.legend?'nr-star':''}"><h3>${esc(c.prompt)}</h3><small>${esc(q.category)} • الإجابة بوحدة ${esc(q.unit)}</small><div class="mh-row">${side('a')}<div>${s.stage?.actors===false?'':'<div class="nr-man" aria-label="العم حسّاب"><i>◉ ◉</i><strong>⌁</strong></div>'}</div>${side('b')}</div><bdi id="nr-dial" dir="ltr">${q.open?fmt9(q.open):'???'}</bdi>${bar}${q.legend?'<b>★ إصابة أسطورية! ★</b>':''}</section>`
}

rules.push('حلّوا القضية • محاولتان للريّس • يقبل الهوست الشرح المختصر')
prizes.push('٢٠ إلى ٥٠ نقطة')
function exhibit(pic){
 const n=pic.a.length;
 return `<svg viewBox="0 0 ${80*n} 178" xmlns="http://www.w3.org/2000/svg">${[pic.a,pic.b].map((row,j)=>row.map((v,i)=>{
 const symbol=['<circle r="21"/>','<path d="M0 -24L24 18H-24Z"/>','<rect x="-18" y="-18" width="36" height="36"/>','<path d="M0 -25L22 0L0 25L-22 0Z"/>'][v%4];
 return `<g transform="translate(${40+80*i} ${34+104*j})" stroke="#38231e" stroke-width="3"><rect x="-36" y="-30" width="72" height="64" rx="5" fill="#fff2ce"/><g fill="${['#ba402a','#147569','#4166ac','#e8a524'][v>>2]}">${pic.mode===2?'<circle r="25" fill="#ffebbe"/><path d="M0 6V-21" stroke-width="5" transform="rotate('+v%4*90+')"/>':symbol}</g></g>${j?'':'<text x="'+(40+80*i)+'" y="96" fill="#fff4c6" text-anchor="middle" font-size="23">'+(i+1)+'</text>'}`
 }).join('')).join('')}</svg>`
}
function fileView(s,q){
 const f=q.file,done=q.solution,intro=s.phase==='intro';
 return `<article class="cf ${s.stage?.calm?'still':''} ${f.secret?'secret':''} ${done?'solved':''}">
 ${s.stage?.actors===false?'':'<div class="cf-wing"><i class="cf-clock"></i><i class="cf-lamp"></i><div class="lens" aria-label="أبو عدسة"></div><div class="cf-desk"><i></i></div></div>'}
 <section><header>${f.secret?'ملف سرّي • ':''}${esc(f.title)}</header>
 ${intro?'<strong>مع أبو عدسة • '+f.sec+' ثانية • '+q.value+' نقطة</strong>':done?`<div class="cf-trace">${f.clues.slice(0,3).map((v,i)=>'<span style="--i:'+i+'">'+esc(v)+'</span>').join('')}</div><strong>${esc(done)}</strong><div>${esc(q.proof)}</div><b class="cf-stamp">أُغلقت القضية</b> • ${esc(s.result)}${s.over?'<div>نهاية المباراة • '+esc(s.teams.a.score===s.teams.b.score?'تعادل':(s.teams.a.score>s.teams.b.score?s.teams.a:s.teams.b).name)+'</div>':countdown(s)}`:
 `<div class="cf-clues">${f.clues.map(x=>'<div>'+esc(x)+'</div>').join('')}</div>
 ${f.pic?'<button class="cf-pic" type="button" aria-label="تكبير الدليل">'+exhibit(f.pic)+'</button>':''}
 <strong>${esc(f.ask)}</strong><small>${q.closed?(q.winner?'تم اعتماد حل • بانتظار الكشف':'انتهى الاستقبال • بانتظار التحكيم'):q.frozen!=null?'الوقت متوقف • الإجابات مفتوحة':''}</small>`}
 </section></article>`
}
function fileControls(q,s){
 const a=room.queue[0],b=(id,title,cls='gold',ticket='')=>button('file'+id,title,cls,ticket);
 return card(`<h3>ملف الهوست • ${q.value} نقطة</h3><div class="private">${esc(room.card.key)}<p>${esc(room.card.source)}</p><small>اقبل أي صياغة تؤدي المعنى المطلوب</small></div>
 <div class="line">${q.closed?'':b('Pause',q.frozen!=null?'استئناف العد':'تجميد الوقت')+b('10','+10 ث')+b('20','+20 ث')+b('Close','إغلاق الإجابات','red')}</div>
 ${a?room.queue.map((v,i)=>`<div class="private" style="overflow-wrap:anywhere">${i+1} • ${esc(s.teams[v.team].name)}<p>${esc(v.text)}</p>${i?'':b('Yes','صح','green',v.ticket)+b('No','خطأ','red',v.ticket)}</div>`).join(''):q.closed?b('Reveal','كشف الحل','green wide'):'بانتظار الاستنتاجات'}
 ${q.winner?'':button('skip','تجاوز القضية بلا نقاط','pale')+button('final','إنهاء المباراة','pale')}${LivingStage.options(s)}${mixer(s.sound)}`,'controls')
}
function fileTick(q,s,e){
 const now=net?.time?.()||Date.now(),sec=Math.ceil(P7.timeLeft(q,now)/1000),wait=Math.ceil((q.cool[me?.team]-now)/1000);
 if(s.phase==='playing'){
 e.textContent=String(Math.floor(sec/60)).padStart(2,'0')+':'+String(sec%60).padStart(2,'0');e.classList.toggle('cf-hot',sec<=10)
 const b=$('cf-send');if(b){b.disabled=!connected||wait>0||!sec||q.closed;b.textContent=wait>0?'انتظر '+wait+' ث':'إرسال الاستنتاج • متبقي '+(2-q.tries[me.team])}
 }
 if(role==='display'&&s.phase==='playing'&&sec>0&&sec<=10&&q.frozen==null&&e.dataset.beat!==String(sec)){e.dataset.beat=String(sec);speaker?.fileBeat?.(sec)}
 const el=root.querySelector('.lens');if(!el)return;
 const wing=el.parentElement;
 if(!wing.dataset.portrait){
  wing.dataset.portrait='1';
  const people=[['فلفول','ff00'],['سكوب','sc00'],['بروجكتر','pj00'],['الفشار',0],['الطماطم',4],['الذرة',5],['الناتشوز',3],['البطاطس',6]];
  const faces=people.filter(([name])=>q.file.clues.join(' ').includes(name)).slice(0,3);
  wing.querySelector('.cf-desk').innerHTML=faces.map(([name,p])=>'<i title="'+name+'" style="background-image:url(./'+(typeof p==='string'?p:'characters')+'.webp);background-size:'+(typeof p==='string'?'contain':'300% 300%;background-position:'+p%3*50+'% '+Math.floor(p/3)*50+'%')+'"></i>').join('')||'<i></i>';
 }
 const t=(now-(q.replay||q.startedAt||s.until-4000))/1000;
 const i=s.stage?.calm||matchMedia('(prefers-reduced-motion: reduce)').matches?(q.solution?11:1):s.phase==='intro'?(t<1?9:0):q.solution?(t<1?5:t<2.3?8:11):q.winner?5:q.closed?4:q.rejected&&Math.max(...Object.values(q.cool))>now?7:sec<=5?6:[1,3,2,4,1,2,0,10][Math.abs(Math.floor(t/3))%8]
 el.style.backgroundPosition=(i%4*100/3)+'% '+Math.floor(i/4)*50+'%'
}
root.addEventListener('click',ev=>{
 const pic=ev.target.closest('.cf-pic');if(!pic)return;
 const d=document.createElement('dialog');d.id='cf-dialog';d.innerHTML=pic.innerHTML+'<button>إغلاق</button>';document.body.append(d);d.onclick=()=>d.close();d.onclose=()=>d.remove();d.showModal()
})

function board(){
 const s=room.party7State,q=s.currentRound,k=q?.kind,b=s.buzz,c=room.card;
 const screen=role==='display',host=role==='host';
 if(!q)return card(`<div class="standby">${icon('100% 100%')}<div><small>الغرفة مفتوحة</small><h2>بانتظار إشارة الهوست</h2><p>ادخل «${title}» من جوالك واكتب الرمز</p><div class="code">${code}</div></div></div>`,'board');
 const sent=room.sent||Object.keys(room.answers);
 let main='';
 if(s.pausedAt)main=`<h3>${esc(s.hold||'الهوست وقّف الجولة مؤقتًا')}</h3>`;
 else if(k===10&&(s.phase!=='results'||q.solution))main=fileView(s,q)+(s.phase==='intro'?countdown(s):'');
 else if(s.phase==='intro'){
   main=`<div class="cue">${icon(k%2?'50% 0%':'100% 100%')}<div><p>${rules[k]}</p>${badge(prizes[k])}</div></div>${countdown(s)}`;
 }else if(s.phase==='results'){
   const a=s.teams.a,b=s.teams.b;
   if(s.over)main=`<div class="champ">${icon('100% 100%')}<h2>${a.score===b.score?'تعادل الفريقين':'بطل المسرح ★ '+esc((a.score>b.score?a:b).name)}</h2></div>`;
   main+=`<h3>${esc(s.result)}</h3>${c.key?'<p>الإجابة • '+esc(c.key.split('|').join('، '))+'</p>':''}${teamReport(s,q)}`;
   if(me?.team&&P7.active(room,me.id)){
     if(q.delta[me.team]>0)main+='<h2>فزتوا!</h2>';
     else if(q.winner||q.delta[me.team]<0)main+='<div class="splat">'+art([8,8,8])+'</div><p>هاردلك!</p>';
   }
   if(!s.over)main+=countdown(s);
 }else if(k===9)main=nearBoard(q,c,s);else if(k===8)main=mindBoard(s,q,c);else{
   // شاشة العرض لها سجل اتصال مثل اللاعبين. تحديد الدور هو الذي يختار محتوى الشاشة.
   if(screen&&k===2)main=`<div id="memory" class="stripart">${photo(k,c.art)}</div>`;
   if(screen&&k===6)main=`<div class="rebus" dir="ltr">${c.art.map((g,i)=>`<button type="button" class="ls-symbol" data-index="${i}" aria-label="تكبير الرمز ${i+1}">${puzzle([g])}</button>`).join('')}</div>`;
   if(screen&&k===7)main=`<div class="pict" id="mist" style="filter:blur(36px)">${photo(k,c.art)}</div>`;
   if(k===2&&!host)main+='<h3 id="memorize">احفظوا المشهد</h3>';
   if(k!==6||host)main+=`<p class="question" id="prompt">${P7.together(k)?'ممنوع الكلام • ':''}${esc(c.prompt)}</p>`;
   if(me?.team&&P7.visual(k))main+='<p class="help">شوفوا شاشة العرض</p>';
   if(host&&c.example)main+='<div class="key"><small>أمثلة للهوست فقط • تقبل إجابات أخرى</small><h3>'+esc(c.example)+'</h3><p class="help">تأكد من صلة الإجابات بالسؤال قبل اعتماد الحكم.</p></div>';
   if(host&&c.key)main+=`<div class="key"><small>الجواب الصحيح • خاص بالهوست${c.source?" • "+esc(c.source):""}</small><h3>${esc(c.key.split('|').join('، '))}</h3></div>`;
   if(k===1)main+=b.winner?`<div class="callout"><small>صاحب الجرس</small><h2>${esc(b.winner.name)}</h2><p>فريق ${esc(s.teams[b.winner.team].name)}</p></div>`:b.lockedTo?`<h3>فرصة السرقة لفريق ${esc(s.teams[b.lockedTo].name)}</h3>`:'';
   if(k===3&&(screen||host||me?.role!=='boss'))main+=`<div class="lists race">${order('a',false)}${order('b',false)}</div>`;
   if(P7.together(k)&&!s.revealed){
     main+=`<p>وصلت ${sent.length} من ${P7.respondents(room).length} إجابات</p><div class="progressTeams">${['a','b'].map(t=>{
       const ids=q.players.filter(id=>P7.byId(room,id)?.team===t);
       return `<div>${esc(s.teams[t].name)}<div>${ids.map(id=>sent.includes(id)?'●':'○').join(' ')}</div></div>`;
     }).join('')}</div>`;
   }
   if(P7.visual(k)&&!host&&sent.length)main+='<p>إجابة عند الهوست للتحكيم</p>';
   if(q.lastMiss&&me?.team===q.lastMiss.team&&!sent.includes(me.id))main+='<p class="miss">ما ضبطت هالمرة!</p>';
   main+='<p class="help" id="worth"></p>';
   if(k===3||k===7)main+='<div class="track"><i id="speed"></i></div>';
 }
 return card(`<div class="strip"><span>سؤال ${q.number}${s.limit?' من '+s.limit:''}</span>${badge(s.over?'نهاية المباراة':s.pausedAt?'متوقفة':phases[s.phase])}<bdi id="clock">00:00</bdi></div>
 <h2>${P7.kinds[k]} <small class="level level-${q.level}">${levels[q.level]}</small></h2>${main}${s.revealed?lists(false,true):''}`,'board phase-'+s.phase+' kind-'+k);
}

function links(){
 const link=(role,text)=>`<div class="invite">${button('copy',text,'pale',role)}<a class="btn green" href="${esc(invite(role))}" target="_blank" rel="noopener">فتح</a></div>`;
 return card(`<small>رمز الغرفة</small><div class="code">${code}</div>${link('player','نسخ دعوة اللاعبين')}${link('display','نسخ رابط العرض')}
 <p class="help">${room.local?'جرّب الأدوار بفتح عدة تبويبات في نفس المتصفح على هذا الجهاز.':'خلّ صفحة الهوست مفتوحة والشاشة شغّالة طول الجلسة.'}</p>`,'tickets');
}
function controls(){
 const s=room.party7State,q=s.currentRound,k=q?.kind,live=['playing','judging'].includes(s.phase);
 const next=room.queue?.[0],check=k===1?s.buzz.winner?.id:next?.ticket;
 if(k===10&&live)return fileControls(q,s);
 let ui='';
 if(s.over)ui=button('again','مباراة جديدة بنفس الفرق','red wide');
 else if(!q){
   const warns=[!P7.hasScreen(room)?'اربط شاشة العرض لتدخل فقرات الصور في السحب.':'',P7.missing(room,3)].filter(Boolean);
   ui=`${limitField(limitDraft??s.limit)}<p>كل فقرة تبدأ تلقائيًا بعد النتيجة.</p>${button('start','ابدأ المباراة','red wide','',!P7.roster(room).some(m=>m.online))}${warns.map(w=>'<p class="help">'+esc(w)+'</p>').join('')}`;
 }else{
   if(live&&!s.pausedAt){
     if(k===9){
       ui+='<p>الجواب • <bdi>'+fmt9(room.card.key)+'</bdi> '+esc(q.unit)+' • <a target="_blank" rel="noopener noreferrer" href="'+esc(room.card.source)+'">المصدر</a></p>';
       ui+=q.open?button('nearPay','اعتماد النقاط','gold wide',q.id):button('nearShow',q.show?'العداد يدور…':'كشف التوقعات','gold wide',q.id,!!q.show||!q.tries.a||!q.tries.b);
     }else if(k===8){
       if(!q.lock&&room.card.example)ui+='<p class="help">اختر جوابًا حقيقيًا يطابق الشرط. الأمثلة للمساعدة فقط؛ يمكنك اختيار جواب آخر.</p><div class="private"><small>أمثلة للهوست فقط</small><p>'+esc(room.card.example)+'</p></div>';
       if(!q.lock)ui+='<label>جوابك السرّي<input id="reply" maxlength="60" autocomplete="off" value="'+esc(draft)+'"></label>'+button('mindLock','ختم الجواب نهائيًا','gold wide');
       else if(!q.show)ui+=button('mindShow','افتح الأظرف','gold wide','',!q.tries.a||!q.tries.b);
       else if(q.open)ui+='<p>اضغط لتصحيح الحكم قبل الاعتماد</p>'+['a','b'].map(t=>button('mindFlip',esc(s.teams[t].name)+(q.marks[t]?' +30':' −5'),q.marks[t]?'green':'red',t)).join('')+button('mindPay','اعتماد الحكم والنقاط','gold wide');
       ui+=button('mindVoid','إلغاء بلا نقاط','pale')
     }else if(P7.together(k)){
       if(!s.revealed)ui+=`<div class="private"><small>خاص بالهوست</small>${lists(false,true)}</div>${button('reveal','كشف الإجابات للفريقين','gold wide','',!P7.ready(room))}`;
       else ui+=`<p class="help">اضغط على حكم الفريق لتغييره قبل الاعتماد</p><div class="line">${Object.keys(q.marks).map(t=>button('toggle',esc(s.teams[t].name)+(q.marks[t]?' ✓ +40':' ✕ −20'),q.marks[t]?'green':'red',t)).join('')}</div>${button('approve','اعتماد النقاط','gold wide')}`;
     }else if(k===3)ui+='<p>أول ترتيب صحيح يفوز تلقائيًا</p>';
     else{
       if(next)ui+=`<div class="private"><small>${esc(s.teams[next.team].name)} • ${esc(P7.byId(room,next.id)?.name)} • ${next.score} نقطة</small><h3>${esc(next.text)}</h3><small>وصلت بعد ${(next.ms/1000).toFixed(1)} ث • في الانتظار ${room.queue.length-1}</small></div>`;
       if(check)ui+=`<div class="fields">${button('correct','✓ صح','green',check)}${button('wrong','✕ خطأ','red',check)}</div>`;
       else ui+=`<p>${k===1?'بانتظار أول جرس':'بانتظار إجابات الريّسين'}</p>`;
     }
   }
   ui+=`<div class="line">${!s.hold?button('pause',s.pausedAt?'استئناف':'إيقاف مؤقت','gold'):''}${s.phase!=='results'?button('skip','تجاوز','pale','',!!s.pausedAt&&!s.hold):''}</div>${button('final','إنهاء المباراة وإعلان الفائز','pale wide')}`;
 }
 return card(`<h3>تحكم الهوست</h3>${ui}${LivingStage.options(s)}${mixer(s.sound)}`,'controls');
}

function myPanel(){
 const s=room.party7State,q=s.currentRound,k=q?.kind,t=me.team,b=s.buzz;
 const heading=`<h2>${esc(me.name)}</h2><div>${badge(esc(s.teams[t].name),'team-'+t)} ${badge(label[me.role])}</div>`;
 let input='';
 if(s.over)return '';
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
 else if(k===10)input=q.closed?'أُغلق الاستقبال':room.sent.includes(me.id)?'وصلت الإجابة • بانتظار الحكم':q.tries[t]>=2?'انتهت المحاولتان':`<form id="answer"><label>استنتاج الفريق<textarea id="reply" style="width:100%;font:inherit" maxlength="250" rows="3" required>${esc(draft)}</textarea></label><button class="green" id="cf-send">إرسال الاستنتاج</button></form>`;
 else if(k===9&&q.tries[t])input='<p>✓ انقفل توقعكم</p>';
 else if(k===9)input=`<form id="answer"><label>توقعك • ${esc(q.unit)}<input id="reply" dir="ltr" inputmode="${q.unit==='درجة مئوية'?'text':'decimal'}" autocomplete="off" maxlength="20" value="${esc(draft)}" required></label><button class="green">ختم الرقم نهائيًا</button></form>`;
 else if(k===8&&!q.lock)input='<p>انتظر ختم جواب الهوست</p>';
 else if(k===8&&q.tries[t])input=q.open&&!q.dispute?button('object','اعتراض على جواب الهوست','red'):'<p>تم ختم التوقع</p>';
 else if(k===3)input=order(t,true);
 else if((k===2&&q.tries[t]>=1||k===7&&q.tries[t]>=2)&&!room.sent.includes(me.id))input='<p>انتهت محاولات الفريق</p>';
 else if(room.sent.includes(me.id))input=`<p>✓ وصلت إجابتك للهوست</p>`;
 else input=`<form id="answer"><label>${P7.together(k)?'جوابك السرّي • ممنوع الكلام':'جواب الفريق'}<input id="reply" maxlength="${k===8?60:100}"  autocomplete="off" value="${esc(draft)}" placeholder="اكتب هنا" required></label>
 <button id="sendReply" class="green" ${connected?'':'disabled'}>إرسال الإجابة</button></form>`;
 return card(heading+input,'personal');
}
function render(){
 if(!room)return;
 const s=room.party7State;
 if(whichRound!==s.currentRound?.id){if(whichRound)window.scrollTo(0,0);draft='';whichRound=s.currentRound?.id}
 const host=role==='host',display=role==='display';
 const end=host?button('end','إنهاء الغرفة','ghost'):button('exit',display?'خروج من العرض':'مغادرة الغرفة','ghost');
 let content;
 if(host){
   content=`<div class="desk"><div class="stage">${scores()}${board()}${controls()}</div>
   <aside>${links()}${card(`<h3>الفريقان</h3>${lists(true)}<p class="help">★ الريّس • ضمن الستة في كل فريق</p>`,'manage')}</aside></div>`;
 }else if(display){
   content=`${scores()}${board()}${s.phase==='lobby'?card(lists(),'audience'):''}`;
 }else content=`${scores()}${myPanel()}${board()}`;
 paint(`${top()}<div class="roomcontent">${content}</div><div class="bottom">${end}${foot()}</div>`,'room '+(host?(s.currentRound?'host inplay':'host'):display?'display':'player'));
 window.StageCast?.dress(s,display);
 if(display)LivingStage.show(room,tour,connected,net?.time);
 if(s.currentRound?.kind===10)tick();
 if(role==='display'&&$('unlock'))$('unlock').hidden=unlocked;
 if(!connected)root.querySelectorAll('.roomcontent button').forEach(b=>b.disabled=true);
}
function tick(){
 const e=$('clock');if(!e||!room)return;
 const ms=P7.elapsed(room.party7State,net?.time?.()||Date.now()),sec=Math.floor(ms/1000);
 const text=String(Math.floor(sec/60)).padStart(2,'0')+':'+String(sec%60).padStart(2,'0');
 if(e.textContent!==text)e.textContent=text;
 const q=room.party7State.currentRound,k=q.kind;
 const s=room.party7State;
 if(k===10)fileTick(q,s,e);
 if(k===9&&q.show&&!q.open&&$('nr-dial')&&!s.stage?.calm&&!matchMedia('(prefers-reduced-motion: reduce)').matches)$('nr-dial').textContent=String(Math.floor(Math.random()*100000)).padStart(5,'0');
 if(k===8)mindTick(q,s);
 if($('remain')){
   const remaining=Math.max(0,s.until-(s.pausedAt||net?.time?.()||Date.now()));
   $('remain').textContent=Math.ceil(remaining/1000);
   $('fill').style.width=Math.min(100,100*remaining/s.span)+'%';
 }
 if($('speed'))$('speed').style.width=Math.max(0,100-ms/300)+'%';
 const memory=$('memory'),worth=$('worth'),send=$('sendReply');
 if($('memorize')){
   $('memorize').hidden=ms>=q.duration;
   $('prompt').hidden=ms<q.duration;
   $('memorize').textContent='احفظوا المشهد • '+Math.max(0,Math.ceil((q.duration-ms)/1000))+' ث';
 }
 if(memory){memory.hidden=ms>=q.duration;memory.closest('.ls-memory')?.classList.toggle('ls-gone',memory.hidden)}
 const wait=me?.team?Math.ceil((Math.max(q.duration,q.cool[me.team])-ms)/1000):0;
 if(send){send.disabled=!connected||wait>0;send.textContent=wait>0?'انتظر '+wait+' ث':'إرسال الإجابة'+(k===7?' • باقي '+(2-q.tries[me.team]):'')}
 if(worth)worth.textContent=(role==='host'&&ms<q.duration?'الصورة ظاهرة • '+Math.ceil((q.duration-ms)/1000)+' ث • ':'')+P7.points(q,ms)+' نقطة'+(k===1||k===2?' • الخطأ −5':P7.together(k)?' • الخسارة −20':k===7?' • الوضوح '+Math.min(100,Math.floor(sec/30*100))+'٪':'');
 const mist=$('mist');if(mist)mist.style.filter='blur('+Math.max(0,36*(mist.querySelector('.frame33')?.offsetWidth||385)/385*(1-sec/30))+'px)';
}
setInterval(tick,250);
function update(r,m){
 if(whichRound!==r.party7State.currentRound?.id||r.party7State.phase==='results')$('cf-dialog')?.close();
 room=r;me=m;busy=false;
 const s=r.party7State;
 if(m&&r.sent.includes(m.id))draft='';
 render();syncAudio();
}
function state(ok,note=''){
 connected=ok;status=note;if(!ok)speaker?.suspend();
 if(room)render();
 else if(preview&&role!=='display')profile();
 else if(!ok)waiting(note);
}
function finish(message){
 ended=true;LivingStage.close();window.StageCast?.clear();speaker?.close();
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
 const n=readLimit();if(n===null)return;
 r.party7State.limit=n;r.party7State.difficulty=Number($('difficulty').value);difficultyDraft=limitDraft=null;
 busy=true;
 history.replaceState(null,'','./party7.html?host='+r.code);
 P7Net.write(Pass349.key('host-'+r.code),r,true);host(r);
}
async function copy(role){
 const text=invite(role);
 try{await navigator.clipboard.writeText(text);say('تم نسخ '+(role==='display'?'رابط العرض':'دعوة اللاعبين'))}
 catch(e){window.prompt('انسخ الرابط',text)}
}
const stripNames={music:'الموسيقى',effects:'المؤثرات',crowd:'الجمهور'};
function mixer(sound){
 const rows=Object.keys(stripNames).map(name=>{
   const on=sound[name],v=sound.levels[name];
   return `<div class="pit-row">
     <button type="button" aria-label="${on?'كتم':'تشغيل'} ${stripNames[name]}" aria-pressed="${on}" class="mini ${on?'green':'pale'}" data-do="${name}">${stripNames[name]} ${on?'✓':'×'}</button>
     <input type="range" min="0" max="100" step="1" dir="ltr" aria-label="مستوى ${stripNames[name]}" data-fader="${name}" id="mix-${name}" value="${v}">
     <output id="level-${name}" dir="ltr">${v}%</output></div>`;
 }).join('');
 return `<section class="pit"><h3>صوت المسرح</h3>${rows}<p class="help">الصوت يطلع من شاشة العرض. اضغط اسم القناة لكتمها.</p></section>`;
}
let speaker=null,unlocked=false,tried=false;
function markAudio(ready){
 unlocked=ready;
 if($('unlock'))$('unlock').hidden=ready;
}
function enableAudio(){
 if(role!=='display'||!room||ended)return;
 if(!speaker)speaker=MasrahScore.create(msg=>{markAudio(false);say(msg)},markAudio);
 tried=true;
 speaker.enable(room.party7State,net?.time,room).then(ready=>{if(!ended)markAudio(ready)});
}
for(const event of ['click','keydown','touchend'])document.addEventListener(event,e=>{
 if(role==='display'&&connected&&room&&!unlocked&&!room.party7State.pausedAt&&e.target.id!=='unlock')enableAudio();
},true);
function syncAudio(){
 if(role!=='display'||!room||ended)return;
 if(!tried){
   enableAudio();
   return;
 }
 speaker.sync(room.party7State,net?.time,room);

}
root.addEventListener('input',e=>{
 const name=e.target.dataset.fader;
 if(name)$('level-'+name).textContent=e.target.value+'%';
});
root.addEventListener('change',e=>{
 if(e.target.id==='difficulty'&&role==='host')difficultyDraft=Number(e.target.value);
 const name=e.target.dataset.fader;
 if(name&&role==='host'&&connected)net.act('level',{name,value:e.target.valueAsNumber});
});

root.addEventListener('input',e=>{
 if(e.target.id==='limit'&&role==='host')limitDraft=e.target.value;
 if(e.target.id==='reply')draft=e.target.value;
 if(e.target.id==='name')selection.name=e.target.value;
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
    if($('sendReply')?.disabled||$('cf-send')?.disabled)return;
    if(!$('reply').value.trim())return say('اكتب إجابة');
    busy=true;net.send({type:'act',action:'answer',text:$('reply').value,round:whichRound});break;
 }
});
root.addEventListener('click',e=>{
 const el=e.target.closest('button[data-do]');if(!el||el.disabled)return;
 const a=el.dataset.do,arg=el.dataset.arg;
 if(a==='unlock')return enableAudio();
 if(a==='full')return LivingStage.full();
 if(a==='backstage')return LivingStage.toggleMenu();
 if(tour&&a==='exit')return location.assign('./index.html');
 if(tour&&a==='demo')return net.step(arg);
 if(a==='retry')return location.reload();
 if(a==='local')return make(true);
 if(a==='passport')return Pass349.open();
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
   if(['remove','free'].includes(a)&&!confirm((a==='free'?'تفك حجز الريّس عن ':'تخرج ')+P7.byId(room,arg)?.name+'؟'))return;
   if(a==='final'&&!confirm('إعلان الفائز وإنهاء المباراة؟'))return;
   if(a==='start'){
     const n=readLimit();if(n===null)return;
     difficultyDraft=limitDraft=null;return net.act(a,{count:n,difficulty:Number($('difficulty').value)});
   }
   if(a.startsWith('file'))return net.act(a,{id:whichRound,ticket:arg});
   if(a.startsWith('mind')){
     if(a==='mindVoid'&&!confirm('إلغاء السؤال بلا نقاط؟'))return;
     return net.act(a,{id:whichRound,v:a==='mindLock'?$('reply').value:arg})
   }
   net.act(a,arg);

 }else{
   const msg={type:'act',action:a,round:whichRound};
   if(a==='up'||a==='down')Object.assign(msg,{action:'move',index:Number(arg),step:a==='up'?-1:1,version:room.order[me.team].join('')});
   net.send(msg);
 }
});
window.addEventListener('pagehide',()=>{speaker?.close();if(!ended)net?.close()});
window.addEventListener('pageshow',e=>{if(e.persisted&&!ended)location.reload()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){net?.wake?.();if(role==='display'&&connected)syncAudio()}});
const owner=url.searchParams.get('host'),roomCode=url.searchParams.get('room');
// لا يحمّل الهوست أو المشاركون حزمة الرسومات الخاصة بالعرض.
if(tour||(roomCode&&url.searchParams.get('role')==='display')){
 $('boot').textContent='نجهّز الصور للمسرح…';
 try{
   await Promise.all(['symbols33','photos348'].map(id=>new Promise((ok,fail)=>{
     const tag=document.createElement('script');
     tag.src='./'+id+'.js?v=348';tag.onload=ok;tag.onerror=fail;
     document.head.append(tag);
   })));
   if(!window.MasrahSymbols||!window.MasrahPhotos)throw Error();
 }catch(e){
   $('boot').textContent='تعذّر تحميل مكتبة الصور. تأكد من رفع photos348.js وsymbols33.js ثم حدّث الصفحة.';
   return;
 }
}
if(tour){
 role='display';connected=true;code='303045';warmPictures();
 net=StagePreview.start(update,code);net.step('begin');
}else if(file)home();
else if(owner&&/^\d{6}$/.test(owner)){
 code=owner;
 const r=P7Net.restore(code);
 if(r){host(r)}else waiting('تحكم الهوست متاح من التبويب اللي أنشأ الغرفة فقط.');
}else if(roomCode&&/^\d{6}$/.test(roomCode)){
 code=roomCode;role=url.searchParams.get('role')==='display'?'display':'player';if(role==='display')warmPictures();
 waiting('ننتظر رد الهوست…');net=P7Net.client(code,role==='display',events);
}else home();
})();
