// غيّر الاسم هنا لتحديث واجهة المسرح والغرف معًا.
window.Masrah = {top30:'توب 30',party7:'تحدي المسرح'};
document.querySelectorAll('[data-party-name]').forEach(el=>el.textContent=Masrah.party7);
function rememberMode(gameMode){try{sessionStorage.setItem('masrah.room',JSON.stringify({gameMode}))}catch(e){}}
document.querySelectorAll('[data-mode]').forEach(a=>a.addEventListener('click',()=>rememberMode(a.dataset.mode)));
