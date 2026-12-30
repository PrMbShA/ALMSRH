/* عرض 1600×900. تظل طبقة الجمهور منفصلة عن بطاقة اللعب وتعيش بين تحديثات الغرفة. */
window.LivingStage=(()=>{
 'use strict';
 const $=id=>document.getElementById(id),root=$('root');
 const warnings=['','إصبعك على الجرس!','نظرة واحدة تكفي!','رتّبها قبل خصمك!','ممنوع الكلام!','إيّاك والتكرار!','الريّس على أهبة الاستعداد!','كل ثانية تفرق!'];
 const taglines=['','أول ضغطة تحسم الدور','ركّز في التفاصيل','الأسرع يفوز','على قلب واحد','خلّك مختلف','فكّ الرموز','قبل ما توضح الصورة'];
 const labels={actors:'شخصيات الجوانب',crowd:'الجمهور والطاولات',film:'شريط السينما',calm:'حركة مخفّفة'};
 const enabled=(s,key)=>s.stage?.[key]??(key!=='calm');
 const canPlay=s=>enabled(s,'crowd')&&!enabled(s,'calm')&&!s.pausedAt&&s.phase!=='intro'&&!(s.phase==='playing'&&P7.visual(s.currentRound?.kind));
 const options=s=>`<section class="ls-panel"><h3>المسرح الحي</h3><div>${Object.keys(labels).map(k=>`<button class="mini ${enabled(s,k)?'green':'pale'}" data-do="stage" data-arg="${k}" aria-pressed="${enabled(s,k)}">${labels[k]} ${enabled(s,k)?'✓':'−'}</button>`).join('')}</div><button type="button" class="gold wide" data-do="encore" ${canPlay(s)?'':'disabled'}>شغّل مقلب في الجمهور</button></section>`;
 const frame=`<div class="ls-light" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
 <div class="ls-swag" aria-hidden="true"></div>
 <div class="ls-spark" aria-hidden="true">${Array.from({length:22},(_,i)=>`<i style="left:${(i%2===0?0:1390)+((i*41)%192)}px;top:${112+(i*79)%428}px;animation-delay:-${(i%7)*.6}s;font-size:${10+(i*13)%21}px">✦</i>`).join('')}</div>
 <div id="ls-stage" aria-hidden="true"><div class="ls-beam"></div><div class="ls-beam"></div></div>
 <div id="ls-pit" aria-hidden="true"></div>
 <div id="ls-effects" aria-hidden="true"></div>
 <div class="ls-curtain" aria-hidden="true"><i></i><i></i></div>
 <div id="ls-film" aria-hidden="true"><div class="ls-noise"></div><div class="ls-flicker"></div><div class="ls-dust"></div><div class="ls-lines"></div></div>`;
 let shell,pit,last={},menu=false,active,connected=true,pausedDemo=false;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const quiet=()=>reduced.matches||active?.stage?.calm||active?.pausedAt;
 function fit(){
   if(!shell)return;
   const vw=innerWidth,vh=innerHeight;
   if(!vw||!vh)return;
   const scale=Math.min(vw/1600,vh/900),w=vw/scale;
   shell.style.width=w+'px';
   shell.style.setProperty('--ls-wing',Math.min(394,247+(w-1600)*.16)+'px');
   shell.style.setProperty('--ls-wide',Math.min(1.35,w/1600));
   // نوزع المقاعد على عرض الخشبة مع الحفاظ على نسب الوجوه.
   const stretch=w/1600,seatScale=Math.min(1.32,stretch);
   shell.querySelectorAll('.lp-chair').forEach((seat,i)=>{
     seat.style.left=((i+.5)*w/12-68)+'px';
     seat.style.transformOrigin='50% 100%';
     seat.style.scale=seatScale;
   });
   shell.querySelectorAll('.lp-table').forEach((table,i)=>table.style.left=([122,510,808,1080,1468][i]*stretch)+'px');
   shell.querySelectorAll('.ls-spark i').forEach((star,i)=>star.style.left=((i%2?w-210:0)+(i*41)%192)+'px');
   shell.style.transform='translate(-50%,-50%) scale('+scale+')';
   document.body.classList.toggle('ls-portrait',innerHeight>innerWidth);
 }
 // التكبير محلي على شاشة العرض ولا يكشف نص التلميح.
 let zoom=null,zoomRound=null,zoomIndex=0;
 function dismiss(){
   const old=zoom;zoom=null;zoomRound=null;
   if(old){old.close();old.remove();root.querySelectorAll('.ls-symbol')[zoomIndex]?.focus({preventScroll:true})}
 }
 function enlarge(index){
   const icons=[...root.querySelectorAll('.ls-symbol')];
   if(!icons.length)return;
   if(!zoom){
     zoomRound=active.currentRound.id;
     zoom=document.createElement('dialog');zoom.className='ls-viewer';zoom.setAttribute('aria-label','تكبير رموز السؤال');
     zoom.innerHTML='<button type="button" class="ls-vclose" aria-label="إغلاق">×</button><button type="button" class="ls-vprev" aria-label="الرمز السابق">‹</button><div class="ls-enlarged"></div><button type="button" class="ls-vnext" aria-label="الرمز التالي">›</button><output dir="ltr" aria-live="polite"></output>';
     document.body.append(zoom);
     zoom.addEventListener('click',e=>{
       if(e.target.closest('.ls-vprev'))enlarge(zoomIndex-1);
       else if(e.target.closest('.ls-vnext'))enlarge(zoomIndex+1);
       else dismiss();
     });
     zoom.addEventListener('cancel',e=>{e.preventDefault();dismiss()});
     zoom.addEventListener('keydown',e=>{
       if(['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();enlarge(zoomIndex+(e.key==='ArrowRight'?1:-1))}
     });
     zoom.showModal();
   }
   zoomIndex=(index+icons.length)%icons.length;
   zoom.querySelector('.ls-enlarged').replaceChildren(icons[zoomIndex].firstElementChild.cloneNode(true));
   zoom.querySelector('output').textContent=(zoomIndex+1)+' / '+icons.length;
   for(const b of zoom.querySelectorAll('.ls-vprev,.ls-vnext'))b.hidden=icons.length===1;
 }
 root.addEventListener('click',e=>{
   const icon=e.target.closest('.ls-symbol');
   if(icon&&shell)enlarge(Number(icon.dataset.index))
 });
 function mount(){
   shell=document.createElement('div');shell.id='ls-screen';
   shell.innerHTML=frame;
   document.body.classList.add('ls-on');
   document.body.append(shell);
   shell.append(root,$('mt-wings'));
   pit=TheaterPit.mount($('ls-pit'));
   addEventListener('resize',fit);
   window.visualViewport?.addEventListener('resize',fit);
   fit();
 }
 const button=(key,label,arg='',cls='')=>`<button type="button" data-do="${key}" data-arg="${arg}" class="${cls}">${label}</button>`;
 function toggleMenu(){
   menu=!menu;const nav=$('ls-menu');if(nav)nav.hidden=!menu;
 }
 async function full(){
   try{
     if(document.fullscreenElement)await document.exitFullscreen();
     else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();
     else if(document.documentElement.webkitRequestFullscreen)document.documentElement.webkitRequestFullscreen();
     else throw Error('fullscreen')
   }catch{const n=$('note');n.textContent='استخدم وضع ملء الشاشة في المتصفح';n.hidden=false;setTimeout(()=>n.hidden=true,3200)}
 }
 // قناعا الكوميديا والتراجيديا يتفاعلان مع نتيجة كل فريق.
 function mask(t,s){
   const q=s.currentRound,d=s.over?s.teams[t].score-s.teams[t==='a'?'b':'a'].score:q?.delta[t];
   const end=s.phase==='results';
   const m=s.pausedAt?'rest':end?(d>0?'joy':d<0?'shock':'rest'):
     s.buzz.winner?(s.buzz.winner.team===t?'joy':'shock'):
     s.buzz.lockedTo?(s.buzz.lockedTo===t?'joy':'shock'):
     q?.lastMiss?.team===t?'shock':s.phase==='intro'||!q?'joy':'rest';
   const mouth=m==='joy'?'<path d="M20 45Q36 54 53 43Q38 79 20 45Z" fill="#391709"/><path stroke="none" fill="#e9633a" d="M29 55Q36 51 43 55Q36 62 29 55"/>':m==='shock'?'<ellipse cx="36" cy="52" rx="7" ry="9" fill="#391509"/>':'<path d="M26 48Q35 52 47 46" fill="none"/>';
   const eyes=m==='joy'?'<path d="M14 31Q20 18 28 29M43 29Q52 17 58 31" fill="none"/>':
     [22,50].map(x=>'<ellipse fill="#fff4cd" cx="'+x+'" cy="29" rx="8" ry="10"/><ellipse cx="'+(x+3)+'" cy="30" rx="'+(m==='shock'?2:4)+'" ry="5" fill="#261409" stroke="none"/>').join('');
   return '<span class="ls-mask ls-face-'+m+'" aria-hidden="true"><svg viewBox="0 0 72 74" stroke="#391609" stroke-width="3.6" stroke-linejoin="round" stroke-linecap="round"><path d="M4 9Q34 0 68 9L62 44Q54 66 36 71Q12 61 9 41Z" fill="#ffa530"/><path d="M9 12Q34 5 63 12L57 41Q51 59 36 64Q18 54 14 39Z" fill="#ffdb79" stroke="none"/><path d="M15 17L26 14M45 14L55 16M36 30L33 39L38 39" fill="none"/><g>'+eyes+'</g>'+mouth+'</svg></span>';
 }
 function talk(team,text){
   if(quiet()||!enabled(active,'actors')||shell.classList.contains('ls-photo-round'))return;
   const node=document.createElement('div');node.className='ls-aside ls-say-'+team;
   node.textContent=text;
   const pane=$('ls-effects');pane.querySelector('.ls-say-'+team)?.remove();pane.append(node);
   setTimeout(()=>node.remove(),3050)
 }
 function header(r,tour){
   const old=root.querySelector('.bar'),unlock=$('unlock'),status=old.querySelector('.on').textContent;
   const name=old.querySelector('.where h2').textContent;
   old.className='ls-top';
   old.innerHTML=`<div class="ls-sign"><div class="ls-brand"><i>✦</i>مسرح <b>30</b><i>✦</i></div><div class="ls-sub"></div></div>
   <div class="ls-tools">${button('backstage','خيارات العرض')}<div id="ls-menu" ${menu?'':'hidden'}>${button('full','ملء الشاشة')}${button('exit',tour?'رجوع':'خروج')}</div></div>
   <div class="ls-id"></div>`;
   old.querySelector('.ls-sub').textContent=tour?'بروفة المسرح':name;
   old.querySelector('.ls-id').textContent=tour?'عرض تجريبي':r.code+'   •   '+status;
   if(unlock)old.querySelector('.ls-tools').append(unlock);
   root.querySelector('.bottom').remove();
   if(tour){
     const demo=document.createElement('div');demo.id='ls-demo';
     demo.innerHTML=[['next','الفقرة التالية'],['buzz','جرس'],['wrong','خطأ'],['win','فوز'],['act','مقلب'],['stop',pausedDemo?'متابعة':'تثبيت المشهد']].map(([a,t])=>button('demo',t,a)).join('');
     root.append(demo)
   }
 }
 function layout(r,tour){
   const s=r.party7State,q=s.currentRound,k=q?.kind||0;
   header(r,tour);
   for(const t of ['a','b'])root.querySelector('.score.team-'+t).insertAdjacentHTML('beforeend',mask(t,s));
   const board=root.querySelector('.board');
   const content=document.createElement('div');content.className='ls-content';
   const paper=document.createElement('div');paper.className='ls-print';
   const strip=board.querySelector('.strip'),heading=board.querySelector(':scope > h2');
   const oldTitle=heading?.querySelector('.level');
   const activePlay=!s.pausedAt&&['playing','judging'].includes(s.phase);
   if(strip&&heading){
     if(activePlay)strip.children[1].textContent=s.buzz?.lockedTo&&!s.buzz?.winner?'فرصة سرقة':taglines[k]||'توقّع جواب الهوست';
     const badge=strip.children[1];badge.className='ls-caption';
     if(oldTitle){oldTitle.remove();strip.firstElementChild.append('  •  ',oldTitle)}
     strip.insertBefore(heading,strip.children[1]);
     strip.removeChild(badge);paper.append(strip);
     if(activePlay&&[1,4,5].includes(k)&&!s.revealed&&!s.buzz.winner&&!s.buzz.lockedTo)content.append(badge)
   }
   if(!q){
     const standby=board.querySelector('.standby');
     standby.querySelector('h2').textContent='حيّاكم في المسرح!';
     standby.querySelector('small').textContent='دعوة لحضور العرض';
     content.append(standby,root.querySelector('.audience .lists'));root.querySelector('.audience').remove();
   }else if(s.phase==='intro'&&!s.pausedAt&&k!==10){
     const sign=document.createElement('div');sign.className='ls-warning';sign.textContent=k===10?'افتحوا الملف مع أبو عدسة':k===9?'العم حسّاب • قرّب الرقم!':warnings[k]||'الدكتور مخ • ممنوع الكلام!';content.append(sign);
   }
   if(activePlay&&(k===2||k===7)){
     const media=board.querySelector('#memory,#mist');
     const holder=document.createElement('div');holder.className='ls-photo';
     const text=document.createElement('div');text.className='ls-sidecopy';
     const details=document.createElement('div');details.className='ls-details';
     if(media)holder.append(media);
     for(const item of [...board.children]){
       (item.id==='memorize'||item.id==='prompt'?text:details).append(item)
     }
     content.append(text,holder,details);content.classList.add('ls-visual');
     content.classList.toggle('ls-gone',!!media?.hidden);
     if(k===2)content.classList.add('ls-memory');
   }else content.append(...Array.from(board.children));
   paper.append(content);board.append(paper);
   if(s.revealed)content.classList.add('ls-revealed');
   if(!q)board.classList.add('ls-lobby');
   if(s.over)board.classList.add('ls-final');
   if(k===7&&activePlay)content.classList.add('ls-mist');
   // إعادة ضبط الحجم بعد تحميل الخط أو إظهار الإجابات ذات النصوص الطويلة.
   const resize=()=>{
     if(!paper.isConnected)return;
     const h=content.clientHeight;
     if(!h)return;
     let scale=1;
     for(const item of root.querySelectorAll('.score h3,.ls-sub')){
       if(item.scrollWidth>item.clientWidth)item.style.fontSize=Math.max(12,parseFloat(getComputedStyle(item).fontSize)*item.clientWidth/item.scrollWidth)+'px'
     }
     if(!content.classList.contains('ls-visual')){
       content.style.transform='';
       content.style.justifyContent='flex-start';
       const total=content.scrollHeight;
       if(total>h+2){
         scale=(h-3)/total;
         content.style.transform='scale('+scale+')';
         content.style.transformOrigin='50% 0%';
         content.style.justifyContent='flex-start';
       }else content.style.justifyContent='center';
     }
   };
   resize();
   if(document.fonts?.status==='loading')document.fonts.ready.then(resize);
   if(!connected)shell.classList.add('ls-off');else shell.classList.remove('ls-off')
 }
 function burst(type,team){
   if(!shell||quiet())return;
   const layer=$('ls-effects');
   const zone=document.createElement('div');
   zone.className='ls-zone ls-'+type+' ls-'+(team||'both');
   layer.append(zone);
   if(type==='miss'){
     zone.innerHTML=Array.from({length:3},(_,i)=>`<div class="ls-impact" style="--px:${[35,100,56][i]}px;--py:${[348,247,405][i]}px;--t:${i*.16}s"><i></i><b></b></div>`).join('');
   }else if(type==='bell'||type==='steal'){
     zone.innerHTML=`<div class="ls-ink"><strong>${type==='bell'?'رنّ!':'سرقة!'}</strong></div>`;
   }else if(type==='win'||type==='final'){
     zone.innerHTML=Array.from({length:type==='final'?72:38},(_,i)=>{
       const x=Math.random()*175;
       return `<i class="ls-conf" style="left:${i%2?1396+x:20+x}px;background:${['#d43c1a','#ffda58','#40b99f','#ffefc0'][i%4]};--t:${Math.random()*.9}s;--dx:${Math.random()*32-16}px;--sw:${300+Math.random()*480}deg;--time:${1.5+Math.random()*.8}s"></i>`
     }).join('');
   }
   if(type==='smoke'){
     zone.innerHTML=Array.from({length:6},(_,i)=>`<i class="ls-puff" style="left:${25+i*29}px;--t:${i*.07}s"></i>`).join('')
   }else if(type!=='miss'){
     for(let j=0;j<12;j++){
       const star=document.createElement('i');star.textContent='✦';star.className='ls-popstar';
       star.style.cssText='left:'+(22+Math.random()*148)+'px;top:'+(160+Math.random()*348)+'px;animation-delay:'+Math.random()*.45+'s;font-size:'+(15+Math.random()*32)+'px';
       zone.append(star);
     }
   }
   setTimeout(()=>zone.remove(),3500);
 }
 function react(s,online,time){
   const q=s.currentRound,t=time(),tick=s.pausedAt||t,miss=q?.lastMiss,buzz=s.buzz;
   const id=q?.id;
   const incoming={encore:s.encore?.at,id,phase:s.phase,miss:miss?.at,buzz:buzz.serverTimestamp,online,over:s.over,lead:Math.sign(s.teams.a.score-s.teams.b.score)};
   if(!connected)return;
   if(s.pausedAt)return;
   if(canPlay(s)&&s.encore&&last.encore!==s.encore.at&&t-s.encore.at<2000)pit.joke(s.encore.index);
   if(last.online<online&&!q)pit.event('join');
   if(last.id!==id){
     $('ls-effects').textContent='';
     if(q&&s.phase==='intro'){
       ['a','b'].forEach(x=>burst('smoke',x));
       if(s.until-tick>2800&&!quiet()){
         const curtain=shell.querySelector('.ls-curtain');
         curtain.classList.remove('ls-drop');void curtain.offsetWidth;curtain.classList.add('ls-drop');
       }
     }
   }
   if(s.phase!=='intro')shell.querySelector('.ls-curtain').classList.remove('ls-drop');
   if(buzz.winner&&buzz.serverTimestamp!==last.buzz&&t-buzz.serverTimestamp<1800){
     pit.event('buzz');burst('bell',buzz.winner.team);
   }
   if(miss?.at&&last.miss!==miss.at&&t-miss.at<1600){
     pit.event('wrong');burst('miss',miss.team);
     if(buzz.lockedTo&&!buzz.winner&&s.phase==='playing'){burst('steal',buzz.lockedTo);pit.event('steal')}
   }
   if(s.phase==='results'&&(last.phase!=='results'||last.id!==id||s.over!==last.over)&&
      (t-q.finishedAt<1900||s.over&&!last.over)){
     const win=q.delta.a>0||q.delta.b>0;
     if(s.over||win){
       const team=s.over?(incoming.lead===1?'a':incoming.lead===-1?'b':''):q.winner||(q.delta.a===q.delta.b?'':q.delta.a>q.delta.b?'a':'b');
       const type=s.over?'final':'win';
       pit.event(type,team);burst(type,team);
       if(team){
         const other=team==='a'?'b':'a';
         if(last.lead*incoming.lead<0){talk(team,'قلبناها!');talk(other,'كيف كذا؟')}
         else if(s.over){talk(team,'الكأس لنا!');talk(other,'نعيدها؟')}
         else if(buzz.lockedTo===team){talk(team,'خطفناها!');talk(other,'يا ليل!')}
         else if(q.number%2){talk(team,['يا سلام!','ما قلت لكم؟','اللي بعده!'][q.number%3])}
       }else if(win){talk('a','كفو!');talk('b','حتى حنّا!')}
     }else if(!miss&&(q.delta.a<0||q.delta.b<0))pit.event('wrong');
     if(!miss&&!s.over)for(const x of ['a','b'])if(q.delta[x]<0)burst('miss',x)
   }
   last=incoming;
 }
 // التجربة محلية لشاشة العرض وحدها، والمفتاح مغلق افتراضيًا.
 const trial=new URLSearchParams(location.search).get('mae')==='1';
 let load=null,broken=false,legacy=false,stillImage,latest=null,strikes=0;
 function previous(){
   if(!latest)return;
   if(window.Felfool?.watch){
     try{window.Felfool.watch(...latest);legacy=true;return}catch{try{window.Felfool?.close()}catch{}}
   }
   if(!stillImage){
     const img=stillImage=new Image();img.alt='';img.className='ff-stage';
     img.style.cssText='object-fit:contain;box-sizing:border-box;padding:130px 0 14px;pointer-events:none';
     img.onerror=()=>img.remove();img.src='./mae/characters/felfool/standby.webp';
     latest[0].append(img);
   }
 }
 function fallback(){
   broken=true;try{window.MAEParty?.close()}catch{}
   try{previous()}catch{}
 }
 function dispatch(){
   if(!latest)return;
   if(broken)return previous();
   try{window.MAEParty.watch(...latest)}catch(e){
     if(++strikes>=3)fallback();
     else try{window.MAEParty?.fail(e)}catch{}
   }
 }
 function experimental(host,state,online,clock){
   latest=[host,state,online,clock||Date.now];
   if(broken)return previous();
   if(load){if(window.MAEParty)dispatch();return}
   if(state.stage?.actors===false)return;
   window.MAEFallback=fallback;
   load=document.createElement('script');
   load.src='./mae/party7-370.js';load.async=true;
   load.onerror=fallback;
   load.onload=()=>{try{if(window.MAEParty)dispatch();else fallback()}catch{fallback()}};
   document.head.append(load);
 }
 function detach(){
   latest=null;
   try{window.MAEParty?.close()}catch{}
   if(legacy)try{window.Felfool?.close()}catch{}
   legacy=false;stillImage?.remove();stillImage=null;
 }
 function show(r,tour,online,clock=Date.now){
   if(!shell)mount();
   connected=online;
   const s=active=r.party7State;
   if(zoom&&(zoomRound!==s.currentRound?.id||s.currentRound?.kind!==6||!['playing','judging'].includes(s.phase)||s.pausedAt||s.over||!online))dismiss();
   pit.state(s);
   for(const k of ['actors','film','crowd'])shell.classList.toggle('ls-no-'+k,!enabled(s,k));
   shell.classList.toggle('ls-calm',enabled(s,'calm'));
   shell.classList.toggle('ls-frozen',!!s.pausedAt||!online);
   shell.classList.toggle('ls-photo-round',[2,7].includes(s.currentRound?.kind)&&['playing','judging'].includes(s.phase)&&!s.pausedAt);
   shell.classList.toggle('ls-case-round',s.currentRound?.kind===10&&(!s.pausedAt||s.phase==='results'));
   shell.classList.toggle('ls-preview',tour);
   shell.dataset.phase=s.over?'final':s.phase;
   shell.dataset.lead=s.teams.a.score===s.teams.b.score?'tie':s.teams.a.score>s.teams.b.score?'a':'b';
   layout(r,tour);
   Presenters.direct(shell,s,clock||Date.now);
   try{if(trial)experimental(shell,s,online,clock);else window.Felfool?.watch(shell,s,online)}catch(e){if(trial)fallback()}
   window.Scoop?.watch(shell,s,online,clock||Date.now);
   window.Projector?.watch(shell,s,online,clock||Date.now);
   react(s,r.members.filter(m=>P7.player(m)&&m.online).length,clock);
 }
 function close(){
   if(!shell)return;
   removeEventListener('resize',fit);
   window.visualViewport?.removeEventListener('resize',fit);
   dismiss();
   document.body.classList.remove('ls-on','ls-portrait');
   document.body.prepend(root);window.Projector?.close();window.Scoop?.close();try{if(trial)detach();else window.Felfool?.close()}catch{}shell.remove();shell=null;pit.close();last={};menu=false
 }
 return {options,show,close,toggleMenu,full,prank:n=>pit?.joke(n),hold:v=>pausedDemo=v};
})();
