(function(){
 const btn=document.getElementById('foyer-music');
 if(!btn||new URLSearchParams(location.search).has('room'))return;
 const key='masrah30.foyerMusic',song=new Audio('./m341-intro.mp3?v=341');
 song.loop=true;song.volume=.55;
 let enabled=true,attempt=0;
 try{enabled=localStorage.getItem(key)!=='off'}catch{}
 function show(on){
   btn.setAttribute('aria-pressed',String(on));
   btn.textContent=on?'Ⅱ إيقاف الموسيقى':'♫ تشغيل الموسيقى';
 }
 async function start(){
   if(!enabled||document.hidden)return;
   const n=++attempt;
   try{await song.play();if(n===attempt)show(true)}
   catch{if(n===attempt)show(false)}
 }
 function stop(){++attempt;song.pause();show(false)}
 btn.onclick=()=>{
   enabled=song.paused;
   try{localStorage.setItem(key,enabled?'on':'off')}catch{}
   if(enabled)start();else stop()
 };
 function unlock(e){if(enabled&&song.paused&&!btn.contains(e.target))start()}
 for(const event of ['click','keydown','touchend'])document.addEventListener(event,unlock,true);
 addEventListener('pagehide',stop);
 addEventListener('pageshow',e=>{if(e.persisted)start()});
 document.addEventListener('visibilitychange',()=>document.hidden?stop():start());
 start();
})();
