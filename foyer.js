// الاستماع في الواجهة الرئيسية اختياري. عند الانضمام تسكت الواجهة بالكامل.
(function(){
 const play=document.getElementById('foyer-music');
 if(!play)return;
 let player;
 play.onclick=async()=>{
   if(!player){player=new Audio('./m341-intro.mp3?v=341');player.loop=true;player.volume=.62}
   if(player.paused){
     try{await player.play();play.textContent='Ⅱ  إيقاف الافتتاحية';play.setAttribute('aria-pressed','true')}
     catch(e){play.textContent='تعذّر التشغيل • حاول مجددًا'}
   }else stop();
 };
 function stop(){
   player?.pause();
   play.setAttribute('aria-pressed','false');
   play.textContent='♫  اسمع الافتتاحية';
 }
 addEventListener('pagehide',stop);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
})();
