// المقاعد لها توقيت مستقل ولا تعيد رسم نفسها عند تحديث بيانات الغرفة.
window.TheaterPit=(()=>{
 const svg=(body,w=100,h=100)=>`<svg viewBox="0 0 ${w} ${h}" fill="#fff0ce" stroke="#24130d" stroke-width="4.2" stroke-linejoin="round" stroke-linecap="round">${body}</svg>`;
 const glove=svg('<path d="M23 80C3 68 3 48 10 44Q17 39 25 50L16 25C12 12 24 8 32 18L42 36L34 13C30 1 46 0 51 12L60 34L59 16C58 3 74 3 77 18C90 50 87 68 70 77L72 88L27 93Z"/><path d="M25 50Q40 40 51 58M41 68Q43 56 52 55M20 84Q48 77 76 80" fill="none"/>');
 const kernel='<path d="M2 17Q0 6 10 7Q19 -4 24 6Q36 5 33 18Q40 29 23 29Q17 36 10 28Q-2 29 2 17Z" fill="#ffe198" stroke-width="3"/>';
 const corn=svg(Array.from({length:8},(_,i)=>`<g transform="translate(${5+i%4*18} ${i<4?6+5*Math.cos(i*2):21}) scale(.86)">${kernel}</g>`).join('')+'<path d="M9 37L91 37L80 96H19Z" fill="#fce5a3"/><path fill="#c82d17" stroke="none" d="M14 39L26 39L32 94H21ZM42 39H57L56 94H44ZM73 39H86L78 94H67Z"/><rect x="6" y="34" rx="3" width="88" height="9"/>');
 const drink=svg('<path d="M55 35L66 7L86 5" fill="none" stroke-width="10"/><path d="M55 35L66 7L86 5" fill="none" stroke="#fedc81" stroke-width="4"/><path d="M20 36L29 93H74L80 36Z" fill="#b32521"/><path d="M23 52L78 43L75 63L26 74Z" fill="#fff1c6"/><rect x="14" y="24" width="72" height="14" rx="7"/>');
 const camera=svg('<rect x="4" y="28" width="92" height="58" rx="9" fill="#283434"/><path d="M17 28L24 15H46L54 28M74 25V16H87V26" fill="#bd8241"/><circle cx="56" cy="56" r="23" fill="#dda449"/><circle cx="56" cy="56" r="16" fill="#263939"/><path d="M48 53Q48 48 55 48" stroke="#fff5cb" fill="none"/><path d="M13 41H26" stroke="#ffdf7b"/>');
 const glasses=svg('<path d="M9 48L24 19H40L45 28H58L67 18H81L93 48" fill="#3d2413"/>'+[26,75].map(x=>`<circle cx="${x}" cy="55" r="22" fill="#f3b54f"/><circle cx="${x}" cy="55" r="16" fill="#254948"/><path d="M${x-9} 52q1 -6 8 -6" stroke="#ffecad"/>`).join(''));
 const news='<div class="lp-news"><b>أخبار المسرح</b><i></i><em>★</em></div>';
 const props=[
 '<span class="lp-zzz">z Z</span>',
 '<div class="lp-steal">'+glove+'<i>'+svg(kernel,36,36)+'</i></div>',
 '<div class="lp-corn">'+corn+'</div>',
 '<div class="lp-flag">'+svg('<path d="M25 95L15 7" stroke-width="7"/><path d="M16 10Q45 2 72 16L94 19L74 38L95 57Q57 59 21 48Z" fill="#15937c"/><path d="M39 29l14 -13l10 14l-13 12Z" fill="#ffe199"/>')+'</div>',
 news,'<span class="lp-ha">ها ها</span>',
 '<div class="lp-cup">'+drink+'</div>',
 '<div class="lp-glasses">'+glasses+'</div>',
 '<div class="lp-sign">!</div>',
 '<div class="lp-rate">١٠</div>',
 '<div class="lp-camera">'+camera+'</div>',
 '<div class="lp-flag">'+svg('<path d="M25 95L15 7" stroke-width="7"/><path d="M16 10Q45 2 72 16L94 19L74 38L95 57Q57 59 21 48Z" fill="#d73924"/><path d="M39 29l14 -13l10 14l-13 12Z" fill="#ffe199"/>')+'</div>'
 ];
 const heads=[0,1,2,8,3,5,7,10,6,4,9,11];
 const face=n=>`<div class="lp-face" style="background-position:${n%4*100/3}% ${Math.floor(n/4)*50}%"></div>`;
 const draw=()=>`<div class="lp-rail"></div><div class="lp-far">${Array.from({length:24},(_,j)=>`<i style="height:${52+(j*7%13)*3}px;transform:rotate(${j%2?12:-12}deg)"></i>`).join('')}</div>
 ${heads.map((h,i)=>`<div class="lp-chair lp-c${i}" style="left:${i*132+4}px;--height:${[123,110,128,115,123,102,126,114,124,108,116,123][i]}px;--look:${i<6?1:-1};--coat:${['#785341','#214840','#ac402b','#6d2935','#374540','#804528'][i%6]};--pace:${(i*7%9)*.23+2.7}s;--lag:-${.37*i}s;--delay:${i===8?1.48:(i*13%7)*.05}s">
 <div class="lp-person"><div class="lp-suit"></div><div class="lp-neck"><div class="lp-breath">${face(h)}</div></div>
 <div class="lp-paws"><i>${glove}</i><i>${glove}</i></div>${props[i]}</div><div class="lp-seat"></div></div>`).join('')}
 ${[122,510,808,1080,1468].map((x,j)=>`<div class="lp-table" style="left:${x}px"><span>${j%2?corn:drink}</span><i></i></div>`).join('')}
 <div class="lp-walker"><div class="lp-stride">${face(6)}<i></i><b></b></div></div>`;
 function mount(el){
   el.innerHTML=draw();
   const seats=[...el.querySelectorAll('.lp-chair')],walker=el.querySelector('.lp-walker');
   let current,closed=false,timeout,last=0,queue=[],first=true;
   const busy=new Map(),motion=matchMedia('(prefers-reduced-motion: reduce)');
   const later=(fn,t)=>{const timer=setTimeout(()=>{busy.delete(timer);if(!closed)fn()},t);busy.set(timer,true);return timer};
   function perform(i,name,dur=2700){
     const s=seats[i];if(!s)return;
     clearTimeout(s.timer);busy.delete(s.timer);
     s.className='lp-chair lp-c'+i;
     void s.offsetWidth;
     s.classList.add('lp-'+name);
     s.timer=later(()=>s.classList.remove('lp-'+name),dur);
   }
   function joke(which){
     if(quiet())return;const start=last=Date.now();
     if(which===0){perform(0,'sleep',14000)}
     if(which===1){perform(1,'grab',3100);later(()=>perform(2,'protect',2250),730)}
     if(which===2)perform(4,'read',4900);
     if(which===3)perform(6,'sip',3700);
     if(which===4){
       walker.classList.remove('lp-pass');void walker.offsetWidth;walker.classList.add('lp-pass');
       seats.forEach((_,i)=>later(()=>{if(start===last)perform(i,'annoy',900)},450+i*330));
     }
     if(which===5)perform(5,'laugh',2100);
     if(which===6)perform(10,'photo',2300);
     if(which===7)perform(7,'spy',3100);
     if(which===8)perform(9,'judge',2400);
     if(which===9){const i=Math.random()>.5?11:3;perform(i,'wave',2900)}
     if(which===10)seats.forEach((_,i)=>later(()=>{if(start===last)perform(i,'jump',800)},120*i));
     if(which===11){perform(8,'annoy',1200);later(()=>perform(8,'clap',2400),900)}
   }
   function quiet(){return closed||motion.matches||!current||current.pausedAt||current.stage?.calm||current.stage?.crowd===false||document.hidden}
   function loop(){
     if(!quiet()&&Date.now()-last>3000&&current.phase!=='intro'&&!([2,6,7].includes(current.currentRound?.kind)&&current.phase==='playing')){
       if(!queue.length){queue=Array.from({length:12},(_,i)=>i);for(let i=11;i>0;i--){const j=Math.floor(Math.random()*(i+1));[queue[i],queue[j]]=[queue[j],queue[i]]}}
       if(first){first=false;joke(0);joke(1)}else joke(queue.pop());
     }
     timeout=setTimeout(loop,3600+Math.random()*2900);
   }
   timeout=setTimeout(loop,1550);
   function event(name,team){
     if(quiet())return;
     last=Date.now();const ticket=last;
     if(name==='buzz'){
       perform(0,'wake',1700);[2,4,7,9].forEach(i=>perform(i,'jump',900));
     }else if(name==='wrong'){
       [1,2,3,6,8,10,11].forEach(i=>perform(i,'laugh',2100));
       later(()=>{if(last===ticket&&!quiet())perform(5,'laugh',2150)},2310)
     }else if(name==='win'||name==='final'){
       seats.forEach((_,i)=>perform(i,'clap',i===8?4700:3200));
       if(team)perform(team==='a'?11:3,'wave',3100);
       if(name==='final')perform(10,'photo',2300);
     }else if(name==='steal'){[1,2,6,7,8].forEach(i=>perform(i,'annoy',1400))}
     else if(name==='join')perform(Math.random()>.5?3:11,'wave',2800)
   }
   return {event,state:s=>{current=s},joke,close(){closed=true;clearTimeout(timeout);busy.forEach((_,t)=>clearTimeout(t));busy.clear()}};
 }
 return {mount};
})();
