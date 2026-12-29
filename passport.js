(()=>{
'use strict';
const base='m30:'+location.pathname.replace(/[^/]*$/,'')+':',session=base+'seat';
const read=(key,d,store=localStorage)=>{try{return JSON.parse(store.getItem(key))??d}catch{return d}};
const seat=read(session,null,sessionStorage),who=seat?.id||'',name=seat?.name||'';
const key=k=>who?base+who+':'+k:k;
const account=n=>base+'login:'+n.trim().normalize('NFKC').toLowerCase();
const get=()=>read(key('p7-history'),{});
const valid=id=>/^(?:[1-9]|10)-(?:0|[1-9]\d?|10\d|110)$/.test(id);
let warned=false;
function write(k,v){
 try{localStorage.setItem(k,JSON.stringify(v))}
 catch{if(!warned){warned=true;alert('تعذر الحفظ على هذا المتصفح. تأكد من مساحة التخزين.')}throw Error('تعذّر الحفظ')}
}
function remember(q){
 if(!q?.startedAt||!valid(q.questionId))return;
 const h=get();
 if(h[q.questionId]!==q.startedAt){h[q.questionId]=q.startedAt;write(key('p7-history'),h);Cloud350.sync()}
}
const seen=()=>{const h=get();return Object.keys(h).filter(valid).sort((a,b)=>h[a]-h[b])};
const enc=new TextEncoder(),bytes=n=>crypto.getRandomValues(new Uint8Array(n));
const b64=b=>btoa(Array.from(new Uint8Array(b),x=>String.fromCharCode(x)).join(''));
const un64=s=>Uint8Array.from(atob(s),x=>x.charCodeAt(0));
async function derive(pass,salt){
 const s=crypto.subtle;
 if(!s)throw Error('افتح اللعبة من رابط HTTPS لتفعيل الحسابات');
 const material=await s.importKey('raw',enc.encode(pass),'PBKDF2',false,['deriveKey']);
 return s.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:600000},material,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
}
async function pack(value,password,type){
 const salt=bytes(16),iv=bytes(12),k=await derive(password,salt);
 const data=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc.encode(type)},k,enc.encode(JSON.stringify(value)));
 return {salt:b64(salt),iv:b64(iv),data:b64(data)}
}
async function unpack(obj,password,type){
 try{
 const k=await derive(password,un64(obj.salt));
 const v=await crypto.subtle.decrypt({name:'AES-GCM',iv:un64(obj.iv),additionalData:enc.encode(type)},k,un64(obj.data));
 return JSON.parse(new TextDecoder().decode(v))
 }catch{throw Error('تأكد من الاسم وكلمة السر أو ملف الاسترجاع.')}
}
function enter(record){
 sessionStorage.setItem(session,JSON.stringify(record));location.reload()
}
function open(){
 if(document.getElementById('pass349'))return;
 const dialog=document.createElement('dialog');dialog.id='pass349';dialog.dir='rtl';dialog.setAttribute('aria-label','بطاقة مسرح 30');
 document.body.append(dialog);
 const close=()=>{dialog.close();dialog.remove()};
 dialog.oncancel=e=>{e.preventDefault();close()};
 function show(mode){
 const remote=mode==='cloud'||mode==='signup',active=mode==='me',restore=mode==='restore',create=mode==='create'||mode==='signup';
 const titles={cloud:'دخول سحابي',signup:'حساب سحابي جديد',login:'دخول محلي',create:'بطاقة محلية جديدة',restore:'استرجاع السجل',me:'بطاقتي'};
 dialog.innerHTML='<button type="button" class="pass-x" aria-label="إغلاق">×</button><div class="pass-star">★　مسرح 30　★</div><h2>'+titles[mode]+'</h2>'+
 (active?'<strong id="pass-name"></strong><div class="pass-stats"><span>تحدي المسرح<b>'+seen().length+' / 1110</b>سؤال</span><span>توب 30<b>'+read(key('v2used'),[]).length+'</b>فئة</span></div>':'')+
 (active&&seat.uid?'<p data-cloud-status></p><button data-page="sync">مزامنة الآن</button>':'')+
 (active&&seat.uid?'':'<form><label '+(active||restore?'hidden':'')+'>الاسم الشخصي<input id="pass-user" maxlength="18" autocomplete="username" placeholder="مثلاً محمد" '+(active||restore?'':'required')+'></label>'+
 (restore?'<label>نسخة سجل اللعب<input id="pass-file" type="file" accept=".json" required></label>':'')+
 '<label>'+(active?'للنسخ الاحتياطي أدخل كلمة السر':'كلمة السر')+'<input id="pass-pw" type="password" autocomplete="'+(create?'new':'current')+'" minlength="8" maxlength="128" placeholder="٨ أحرف على الأقل" required></label>'+
 (create?'<label>أعد كلمة السر<input type="password" id="pass-repeat" autocomplete="new-password" required></label>'+(remote?'':'<label class="pass-check"><input type="checkbox" id="pass-copy"> ضمّ سجل الضيف على هذا الجهاز</label>')+'':'')+
 (remote&&who?'<label><input type="checkbox" id="pass-move" checked> دمج سجل بطاقتي المحلية مع الحساب السحابي</label>':'')+
 '<small role="alert"></small><button class="pass-primary">'+(active?'حفظ نسخة مشفّرة':restore?'استرجاع ودمج':create?'إنشاء البطاقة':'دخول')+'</button></form>')+
 (Cloud350.enabled&&!seat?.uid?(remote?
 '<button data-page="'+(create?'cloud':'signup')+'">'+(create?'عندي حساب سحابي':'إنشاء حساب سحابي')+'</button><button data-page="'+(who?'me':'login')+'">رجوع للحساب المحلي</button>':
 '<button class="pass-primary" data-page="cloud">'+(who?'ربط سجلي بحساب سحابي':'دخول سحابي')+'</button>'):'')+
 (remote?(!who?'<button data-page="guest">دخول كضيف</button>':''):
 (active?'<button data-page="exit">تسجيل الخروج</button>':(create||restore?'<button data-page="login">رجوع للدخول</button>':'<button data-page="create">إنشاء حساب</button><button data-page="restore">استرجاع نسخة من جهاز آخر</button><button data-page="guest">دخول كضيف</button>')))+
 (remote||seat?.uid?'<p>السحابة تحفظ الأسئلة والفئات التي لعبتها. احفظ اسمك وكلمة السر، ما فيه استعادة بالإيميل.</p>':'<p>البطاقة المحلية محفوظة في هذا المتصفح فقط. '+(Cloud350.enabled?'':'السحابة بانتظار إعداد Firebase.')+'</p>')+'<p>في تحدي المسرح نشارك أرقام الأسئلة السابقة مع الهوست لتجنّب التكرار.</p>';
 const el=id=>dialog.querySelector('#pass-'+id);
 if(active)el('name').textContent=name;
 if(active&&seat.uid)dialog.querySelector('[data-cloud-status]').textContent=Cloud350.status();
 if(remote&&who)el('user').value=name;
 dialog.querySelector('.pass-x').onclick=close;
 dialog.querySelectorAll('[data-page]').forEach(btn=>btn.onclick=()=>{
 const v=btn.dataset.page;
 if(v==='exit')return Cloud350.logout();
 if(v==='sync')return Cloud350.sync();
 else if(v==='guest'){sessionStorage.setItem(session,'{}');close()}
 else show(v)
 });
 if(!dialog.querySelector('form'))return;
 dialog.querySelector('form').onsubmit=async e=>{
 e.preventDefault();
 const submit=dialog.querySelector('.pass-primary'),err=dialog.querySelector('small');
 if(submit.disabled)return;
 submit.disabled=true;err.textContent='لحظة…';
 try{
 const pw=el('pw').value;
 let n=active?name:el('user').value.trim(),copy;
 if(restore){
  const file=el('file').files[0];
  if(!file||file.size>1500000)throw Error('اختر ملف سجل مسرح 30');
  copy=await unpack(JSON.parse(await file.text()),pw,'backup349');n=copy.name;
 }
 if(typeof n!=='string'||!n.trim()||n.length>18||/[<>\x00-\x1f]/.test(n))throw Error('اكتب اسمًا صالحًا حتى 18 حرفًا');
 if(remote){
   if(create&&pw!==el('repeat').value)throw Error('كلمتا السر غير متطابقتين');
   return await Cloud350.login(n,pw,create,el('move')?.checked?seat:null);
 }
 const id=account(n),stored=read(id,null);
 if(create&&stored)throw Error('الاسم موجود على الجهاز. اختر دخول.');
 if(create&&pw!==el('repeat').value)throw Error('كلمتا السر غير متطابقتين');
 let record;
 if(stored)record=await unpack(stored,pw,id.slice(base.length));
 else if(create||restore){
   record={id:b64(bytes(18)),name:n};
   const locked=await pack(record,pw,id.slice(base.length));
   if(read(id,null))throw Error('الاسم موجود الآن. أعد المحاولة.');
   write(id,locked)
 }else throw Error('ما لقينا حسابًا بهذا الاسم في هذا المتصفح.');
 if(active){
  if(record.id!==who)throw Error('أعد تسجيل الدخول');
  const out=await pack({name,p7:get(),top:read(key('v2used'),[])},pw,'backup349');
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(out)],{type:'application/json'}));a.download='Masrah30-'+new Date().toISOString().slice(0,10)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
  el('pw').value='';err.textContent='تم تجهيز نسخة سجل اللعبتين.';return
 }
 if(create&&el('copy').checked)copy={p7:read('p7-history',{}),top:read('v2used',[])};
 if(copy){
  const p=base+record.id+':',h=read(p+'p7-history',{});
  for(const [q,t] of Object.entries(copy.p7||{}))if(valid(q)&&Number.isFinite(t))h[q]=Math.max(h[q]||0,t);
  write(p+'p7-history',h);
  write(p+'v2used',[...new Set([...read(p+'v2used',[]),...copy.top.filter(t=>typeof t==='string')])])
 }
 enter(record)
 }catch(ex){err.textContent=ex instanceof SyntaxError?'ملف غير صالح':ex.message}
 finally{submit.disabled=false}
 };
 }
 show(who?'me':Cloud350.enabled?'cloud':'login');dialog.showModal()
}
window.Pass349={key,name,who,get,seen,remember,open};
const hub=document.querySelector('.foyer');
if(hub){
 const btn=document.createElement('button');btn.id='passport349';btn.textContent=who?'★  '+name+'  ·  بطاقتي':'دخول أو إنشاء حساب';btn.onclick=open;
 hub.querySelector('.brand').append(btn);
 if(seat?.uid){const state=document.createElement('small');state.style.display='block';state.dataset.cloudStatus='';state.textContent=Cloud350.status();btn.after(state)}
 if(!seat)open()
}
window.addEventListener('pageshow',e=>{if(e.persisted&&(read(session,null,sessionStorage)?.id||'')!==who)location.reload()});
})();
