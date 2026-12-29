(()=>{
'use strict';
const people=[
 ['الميكروفون','مدير المسرح الواثق','يدقّ عصاه ويسكت المسرح'],
 ['الفشار المملّح','عصبي وتنافسي','إذا عصب، طارت حبّات الفشار من راسه'],
 ['فشار الكراميل','مغرور وأنيق','يحيّي معجبيه ويستعرض لمعته'],
 ['فشار الجبن','بارد الأعصاب','يرفع نظارته وكأنه يعرف الجواب'],
 ['الطماطم','مشاغب وساخر','يحمرّ من الإحراج إذا انقلبت المزحة عليه'],
 ['البطاطس','طيب وعلى نيّاته','يصفّق بحماس حتى لو ما فهم السالفة'],
 ['الذرة','متحمس وصوته عالي','يرفع قبضتيه من الحماس'],
 ['الناتشوز','مخادع ويحب المقالب','يشير لخصمه ويقذف حلقة فلفل'],
 ['علبة المشروب','سريع الانفعال','ينتفخ من التوتر وتفور الفقاعات'],
 ['تذكرة السينما','موظف صارم','يوقف الصف ويختم التذكرة'],
 ['بكرة الفيلم','عجوز كثير النسيان','يحكّ راسه ويحاول يتذكّر'],
 ['المصباح','ذكي ويحب الاستعراض','يلمع أول ما تجيه فكرة']
];
// حدود المفاصل على شبكة ٣٠٠ × ٣٠٠ من اللوحة الأصلية
const parts=[
 [[176,149,-9,'174,115 259,115 259,290 212,290 211,173 178,165']],
 [[199,166,-13,'202,94 287,94 287,190 197,190']],
 [[196,175,-16,'199,103 256,107 255,202 191,198']],
 [[193,129,-6,'98,118 183,99 185,91 235,80 246,148 198,161 183,140 107,152']],
 [[216,165,-16,'222,103 273,96 272,196 188,199 198,180 217,176']],
 [[140,114,7,'91,98 141,95 205,66 225,93 175,119 139,145 105,141'],[199,177,-7,'181,146 216,111 258,112 280,144 261,185 206,197']],
 [[102,152,16,'24,52 75,61 95,118 100,144 83,148 39,141'],[208,143,-20,'200,99 212,46 268,47 274,149 213,155']],
 [[214,145,-13,'197,61 293,65 284,160 215,155 198,121']],
 // extra
 [[200,169,-12,'205,116 264,111 263,190 196,184']],
 [[198,154,-15,'199,63 277,58 275,155 202,169']],
 [[68,125,-8,'26,8 123,8 124,37 82,81 70,130 29,136']],
 [[175,145,-14,'177,28 265,25 258,177 170,170 175,140']]
];
const art=[
 '<path fill="#ffe596" d="M6 22Q-3 9 12 9Q16 -3 25 6Q37 4 35 19Q42 31 27 33Q14 42 6 22Z"/><path fill="none" d="M10 22q8 -9 13 2"/>',
 '<path fill="#fff9b9" d="M20 0Q21 18 40 20Q21 22 20 40Q19 22 0 20Q19 18 20 0Z"/>',
 '<circle cx="20" cy="20" r="16" fill="#fff4c4" fill-opacity=".62"/><path d="M10 20Q11 11 19 10" stroke="white" fill="none"/>',
 '<path d="M3 19Q16 1 36 18L33 32Q19 39 3 27Z" fill="#578536"/><ellipse cx="20" cy="18" rx="16" ry="10" fill="#a9bc37"/><ellipse cx="20" cy="18" rx="8" ry="4" fill="#ffe9a3"/>',
 '<path d="M6 3L17 20L18 4L24 19L34 4L27 28L14 32Z" fill="#ffd14a"/>',
 '<path fill="#fff8da" d="M19 1C20 14 39 22 32 32C24 45 4 39 6 25Z"/>'
];
function glyph(n){return '<svg viewBox="-3 -3 46 46" stroke="#2c170c" stroke-width="3" stroke-linejoin="round">'+art[n]+'</svg>'}
function polygon(points){return points.split(' ').map(p=>p.split(',').map(x=>x/3+'%').join(' ')).join(',')}
function puppet(i){
 const tile=[1,0,1,2,4,6,5,3,0,1,2,3][i],n=i>=8?2:3;
 const src=i===0?'mascot':i>=8?'company344':'characters';
 const style='--sheet:url(./'+src+'.webp);--size:'+100*n+'% '+(i===0?200:n*100)+'%;--pos:'+tile%(n)*100/(n-1)+'% '+Math.floor(tile/n)*100/(n-1)+'%;--period:'+(2.1+i*.117)+'s;--delay:-'+(i*.42)+'s';
 let mask='',arms='';
 for(const [x,y,angle,points] of parts[i]){
    const path=polygon(points),first=path.split(',')[0];
    mask+=',0% 0%,'+path+','+first+',0% 0%';
    arms+='<i class="mt-tile mt-joint" style="clip-path:polygon('+path+');transform-origin:'+x/3+'% '+y/3+'%;--turn:'+angle+'deg"></i>';
 }
 const icon=[1,0,1,1,5,4,4,3,2,1,1,1][i];
 const bits=Array.from({length:[3,7,5,2,3,3,4,1,7,0,0,7][i]},(_,k)=>{
   const dx=[-34,36,-14,21,2,44,-49][k],dy=[-28,-32,-45,-42,-57,-19,-14][k];
   return '<i class="mt-bit" style="--dx:'+dx+'%;--dy:'+dy+'%;--lag:'+k*.059+'s;--angle:'+dx*6+'deg">'+glyph(icon)+'</i>'
 }).join('');
 return '<div class="mt-p mt-n'+i+'" data-cast="'+i+'" style="'+style+'" aria-hidden="true"><div class="mt-move"><div class="mt-breathe"><i class="mt-tile mt-body" style="clip-path:polygon(evenodd,0% 0%,100% 0%,100% 100%,0% 100%'+mask+')"></i>'+arms+'<i class="mt-extra">'+(i===9?'<span>تم</span>':i===10?'<span>؟</span>':'')+'</i></div></div>'+bits+'</div>'
}
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
function act(node,mood='show'){
 if(!node)return;
 clearTimeout(node.end);
 node.classList.remove('mt-act','mt-good','mt-bad');
 void node.offsetWidth;
 node.classList.add('mt-act','mt-'+mood);
 node.end=setTimeout(()=>node.classList.remove('mt-act','mt-'+mood),1900)
}
const get=s=>document.querySelector(s);
function gallery(){
 const link=get('#mt-link');if(!link)return;
 const dlg=document.createElement('div');
 dlg.id='mt-gallery';dlg.hidden=true;dlg.setAttribute('role','dialog');dlg.setAttribute('aria-modal','true');dlg.setAttribute('aria-label','شخصيات المسرح');
 dlg.innerHTML='<div class="mt-paper"><header><button id="mt-close" aria-label="إغلاق">×</button><h2>شخصيات المسرح</h2><bdi id="mt-num"></bdi></header><div class="mt-layout"><section><div id="mt-stage"></div><div id="mt-bio" aria-live="polite"></div><button id="mt-play">جرّب الحركة</button></section><div class="mt-grid">'+people.map(([name],i)=>'<button data-select="'+i+'" aria-label="'+name+'">'+puppet(i)+'<small>'+name+'</small></button>').join('')+'</div></div></div>';
 document.body.append(dlg);
 let current=0;
 function select(i){
   current=(i+12)%12;
   const [name,bio,desc]=people[current];
   get('#mt-stage').innerHTML=puppet(current);
   get('#mt-num').textContent=(current+1)+' / 12';
   get('#mt-bio').innerHTML='<h3>'+name+'</h3><strong>'+bio+'</strong><p>'+desc+'</p>';
   dlg.querySelectorAll('[data-select]').forEach((b,j)=>b.setAttribute('aria-pressed',j===current));
   act(get('#mt-stage .mt-p'))
 }
 function close(){dlg.hidden=true;document.body.style.overflow='';link.focus()}
 link.onclick=()=>{dlg.hidden=false;document.body.style.overflow='hidden';select(current);get('#mt-close').focus()};
 dlg.onclick=e=>{
   const btn=e.target.closest('[data-select]');
   if(btn)select(+btn.dataset.select);
   if(e.target.id==='mt-play')act(get('#mt-stage .mt-p'));
   if(e.target===dlg||e.target.id==='mt-close')close()
 };
 dlg.onkeydown=e=>{
   if(e.key==='Escape')close();
   if(e.key==='ArrowRight'||e.key==='ArrowLeft'){select(current+(e.key==='ArrowLeft'?1:-1));get('[data-select="'+current+'"]').focus()}
   if(e.key==='Tab'){
     let first=get('#mt-close'),last=get('[data-select="11"]');
     if(e.shiftKey&&e.target===first){e.preventDefault();last.focus()}
     if(!e.shiftKey&&e.target===last){e.preventDefault();first.focus()}
   }
 };
 const a=get('.classic .illustration'),b=get('.challenge .illustration');
 a.innerHTML=puppet(0);b.innerHTML=puppet(1)+puppet(4);
}
gallery();
let prev={},wings,duo=[1,4],slot=0;
const pairs=[[1,4],[8,5],[2,7],[3,6],[9,10],[11,0]];
function dress(s,display){
 const q=s.currentRound,num=q?.number||0;
 let lead=get('.standby .actor,.cue .actor,.champ .actor');
 if(lead&&s.phase==="intro")lead.outerHTML=Presenters.make(q.kind);else if(lead)lead.outerHTML='<div class="mt-lead">'+puppet(s.phase==='intro'?[0,1,10,9,5,7,11,8][q.kind]:0)+'</div>';
 if(!display)return;
 if(!wings){
   wings=document.createElement('div');wings.id='mt-wings';document.body.append(wings);
 }
 const pair=pairs[(num?num-1:Math.floor(slot/3))%6];
 if(pair!==duo||!wings.firstChild){
   duo=pair;wings.innerHTML=duo.map((i,j)=>'<div class="mt-side mt-'+(j?'b':'a')+'">'+puppet(i)+'</div>').join('')
 }
 get('#root').classList.add('mt-live');
 document.querySelectorAll('.score .actor').forEach((e,j)=>{e.outerHTML='<div class="mt-small">'+puppet(duo[j])+'</div>'});
 const now={round:q?.id,phase:s.phase,miss:q?.lastMiss?.at,buzz:s.buzz.serverTimestamp,over:s.over,paused:s.pausedAt};
 function react(t,mood){
   const j=t==='a'?0:1;
   act(wings.children[j].firstChild,mood);
   act(get('.team-'+t+' .mt-p'),mood)
 }
 if(!s.pausedAt){
   if(prev.round!==now.round||prev.phase!==s.phase||prev.over!==s.over)act(get('.mt-lead .mt-p'));
   if(now.buzz&&now.buzz!==prev.buzz&&s.buzz.winner)react(s.buzz.winner.team,'good');
   if(now.miss&&now.miss!==prev.miss)react(q.lastMiss.team,'bad');
   if(q&&s.phase==='results'&&(prev.phase!=='results'||prev.over!==s.over)){
     for(const t of ['a','b']){
       const d=s.over?s.teams[t].score-s.teams[t==='a'?'b':'a'].score:q.delta[t];
       if(d)react(t,d>0?'good':'bad')
     }
   }
 }
 wings.classList.toggle('mt-paused',!!s.pausedAt);
 prev=now
}
window.StageCast={puppet,dress,clear(){wings?.remove();wings=null;prev={}}};
function ambient(){
 if(!document.hidden&&!reduced.matches&&!prev.paused){
   if(wings&&!prev.round&&++slot%3===0){
     duo=pairs[Math.floor(slot/3)%6];
     Array.from(wings.children).forEach((e,j)=>{e.innerHTML=puppet(duo[j]);const small=document.querySelectorAll('.mt-small')[j];if(small)small.innerHTML=puppet(duo[j])})
   }
   const nodes=Array.from(document.querySelectorAll('#mt-wings .mt-p,.mt-small .mt-p,.illustration .mt-p,.mt-lead .mt-p')).filter(n=>n.offsetWidth&&!n.classList.contains('mt-act'));
   if(get('#mt-gallery')?.hidden!==false)act(nodes[Math.floor(Math.random()*nodes.length)])
 }
 setTimeout(ambient,3800+Math.random()*4100)
}
setTimeout(ambient,2800);
})();
