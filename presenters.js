(()=>{
'use strict';
const cast=[
 ['المسرح','المايسترو','يرفع عصاه، يحيّي الجمهور ويسلّم المسرح لمقدّم الفقرة.'],
 ['الجرس السريع','برق','ما عنده وقت حتى ينتظر عقرب الساعة!'],
 ['وش شفت؟','أبو فلاش','ابتسموا يا جمهور… الصورة الجاية عليكم!'],
 ['الترتيب','الأستاذ مضبوط','حتى الأرقام اللي فوق راسه لازم تصفّ بالدور.'],
 ['التوافق','نسخة ولصقة','نفس الخطوة، نفس القفزة، ونفس التحية.'],
 ['الاختلاف','نسخة ضد لصقة','واحد يقول فوق، الثاني يقول تحت. حتى القفزة اختلفوا عليها!'],
 ['تخمين المعنى','المفتّش شكّاك','يشك في كل شيء… حتى البصمة على عدسته.'],
 ['الصورة المغبشة','أبو ضباب','يلفّ المسرح بالدخان ويترك لكم فكّ السحر.']
];
function make(k){
 k=Number(k);
 if(!cast[k]||!k)return '<div class="mc mc-0">'+StageCast.puppet(0)+'</div>';
 const n=[0,0,1,2,3,3,4,5][k];
 const extra=['','<i class="mc-tick"></i>','<i class="mc-flash"></i>','','','','<i class="mc-lens"></i><b>؟</b>','<i class="mc-spark">✦</i>'][k];
 const fig='<div class="mc-fig">'+extra+'</div>';
 const props=k===3?'<div class="mc-numbers"><b>1</b><b>2</b><b>3</b></div>':k===7?'<div class="mc-smoke">'+[0,1,2,3,4].map(i=>'<i style="--j:'+i+'"></i>').join('')+'</div>':k===5?'<strong>ϟ</strong>':'';
 return '<div class="mc mc-'+k+'" role="img" aria-label="'+cast[k][1]+'" style="--cell:'+n%3*50+'% '+Math.floor(n/3)*100+'%">'+fig+(n===3?fig:'')+props+'</div>';
}
function direct(shell,s,clock){
 let chief=shell.querySelector('.mc-chief');
 const q=s.currentRound;
 shell.classList.toggle("mc-photo",s.phase==="intro"&&q?.kind===2);
 if(chief&&chief.dataset.round!==String(q?.id)){chief.remove();chief=null}
 if(s.phase!=='intro'||!q||!cast[q.kind]){chief?.remove();return}
 if(!chief){
   chief=document.createElement('div');chief.className='mc-chief';
   chief.innerHTML='<span></span>'+StageCast.puppet(0);
   chief.dataset.round=String(q.id);shell.append(chief);
 }
 chief.querySelector('span').textContent='معكم '+cast[q.kind][1]+'!';
 chief.querySelector('.mt-p').classList.add('mt-act');
 const mc=shell.querySelector('.cue .mc');
 if(mc){
   const t=Math.max(0,Math.min(4000,4000+(s.pausedAt||clock())-s.until))||0;
   mc.style.setProperty('--t',-t+'ms');
   mc.classList.toggle('mc-pause',!!s.pausedAt);
 }
}
window.Presenters={make,direct};
const choices=document.getElementById('choices');
if(!choices)return;
const spot=document.getElementById('spot');
let active=1;
function pick(i){
 active=i;
 [...choices.children].forEach((el,j)=>el.setAttribute('aria-pressed',String(i===j)));
 spot.innerHTML='<div class="mc-ring">'+make(i)+'</div><h2>'+cast[i][1]+'</h2><p>'+cast[i][2]+'</p><button type="button">↻ &nbsp; أعد الحركة</button>';
 spot.querySelector('.mt-p')?.classList.add('mt-act');
 spot.querySelector('button').onclick=()=>{pick(i);spot.querySelector('button').focus({preventScroll:true})};
}
cast.forEach(([name],i)=>{
 const btn=document.createElement('button');
 btn.dataset.pick=i;
 btn.innerHTML='<b>'+(i||'★')+'</b>'+name;
 btn.onclick=()=>pick(i);
 choices.append(btn);
});
choices.onkeydown=e=>{
 const delta={ArrowDown:1,ArrowLeft:1,ArrowRight:-1,ArrowUp:-1}[e.key];
 if(delta){e.preventDefault();pick((active+delta+8)%8);choices.children[active].focus()}
};
pick(active);
})();
