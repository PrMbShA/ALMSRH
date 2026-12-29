(()=>{
'use strict';
const cfg=window.MASRAH_FIREBASE||{};
const enabled=!!(cfg.apiKey&&cfg.projectId&&cfg.appId);
const root='m30:'+location.pathname.replace(/[^/]*$/,'')+':';
const read=(k,d)=>JSON.parse(localStorage.getItem(k)||'null')??d;
const prefix=s=>root+s.id+':';
let lib,task,dirty=false,status='بانتظار المزامنة',timer;
function message(t){
 status=t;
 document.querySelectorAll('[data-cloud-status]').forEach(n=>n.textContent=t);
}
async function connect(){
 if(!enabled)throw Error('لم يتم إعداد Firebase بعد. راجع دليل التفعيل المرفق.');
 if(!lib)lib=(async()=>{
  const url='https://www.gstatic.com/firebasejs/11.10.0/firebase-';
  const [A,H,F]=await Promise.all(['app','auth','firestore'].map(f=>import(url+f+'.js')));
  const app=A.initializeApp(cfg,'masrah350');
  const auth=H.initializeAuth(app,{persistence:H.browserSessionPersistence});
  await auth.authStateReady();
  return {auth,H,F,db:F.getFirestore(app)};
 })().catch(e=>{lib=null;throw e});
 return lib
}
function clean(data){
 const safe={party:{},top:{},version:1};
 for(const [k,t] of Object.entries(data?.party||{}))if(/^(?:[1-9]|10)-(?:0|[1-9]\d?|10\d|110)$/.test(k)&&Number.isSafeInteger(t)&&t>0)safe.party[k]=t;
 for(const [k,t] of Object.entries(data?.top||{}))if(k.includes('#')&&k.length<700&&Number.isSafeInteger(t)&&t>0)safe.top[k]=t;
 return safe
}
function merge(a,b){
 const out=clean(a),other=clean(b);
 for(const field of ['party','top'])for(const [id,t] of Object.entries(other[field]))out[field][id]=Math.max(out[field][id]||0,t);
 return out
}
function load(p){
 const top=read(p+'v2used',[]),times=read(p+'top-times',{});
 return clean({party:read(p+'p7-history',{}),top:Object.fromEntries(top.map((id,i)=>[id,times[id]||i+1]))})
}
function apply(p,data){
 const value=merge(data,load(p));
 const list=Object.keys(value.top).sort((a,b)=>value.top[a]-value.top[b]);
 localStorage.setItem(p+'p7-history',JSON.stringify(value.party));
 localStorage.setItem(p+'top-times',JSON.stringify(value.top));
 localStorage.setItem(p+'v2used',JSON.stringify(list));
 window.dispatchEvent(new CustomEvent('masrah-history',{detail:list}))
}
function same(a,b){
 return ['party','top'].every(f=>Object.keys(a[f]).length===Object.keys(b[f]).length&&Object.keys(a[f]).every(k=>a[f][k]===b[f][k]))
}
async function send(s){
 const {auth,F,db}=await connect();
 if(!auth.currentUser||auth.currentUser.uid!==s.uid)throw Error('سجّل الدخول السحابي مجددًا');
 const ref=F.doc(db,'masrah350',s.uid),p=prefix(s);
 const result=await F.runTransaction(db,async tr=>{
   const snap=await tr.get(ref),old=clean(snap.data()),next=merge(old,load(p));
   if(!snap.exists()||!same(old,next))tr.set(ref,next);
   return next;
 });
 apply(p,result)
}
const current=()=>JSON.parse(sessionStorage.getItem(root+'seat')||'null');
function sync(){
 const s=current();
 if(!s?.uid)return Promise.resolve(false);
 dirty=true;
 if(task)return task;
 clearTimeout(timer);
 task=(async()=>{
  try{
   message('جارٍ دمج السجل…');
   while(dirty){dirty=false;await send(s)}
   message('تمت المزامنة ✓');return true
  }catch(e){
   message(e.code==='permission-denied'?'الحفظ محلي • راجع قواعد Firestore':'الحفظ محلي • المزامنة معلّقة');
   timer=setTimeout(sync,60000);return false
  }finally{task=null}
 })();
 return task
}
function error(e){
 if(e.code==='auth/email-already-in-use')return 'الاسم محجوز. جرّب الدخول أو اختر اسمًا آخر.';
 if(e.code==='auth/operation-not-allowed')return 'فعّل Email/Password في Firebase.';
 if(e.code==='auth/too-many-requests')return 'محاولات كثيرة. انتظر قليلًا ثم حاول.';
 if(e.code==='auth/weak-password'||e.code==='auth/password-does-not-meet-requirements')return 'اختر كلمة سر أقوى.';
 if(['auth/invalid-credential','auth/wrong-password','auth/user-not-found'].includes(e.code))return 'تأكد من الاسم وكلمة السر السحابية.';
 return 'تعذّر الدخول السحابي. تحقق من الاتصال وإعدادات Firebase.'
}
async function login(name,pw,create,old){
 const normal=name.normalize('NFKC').trim().toLowerCase();
 const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(normal));
 const alias=Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,'0')).join('')+'@masrah.invalid';
 let uid;
 try{
 const {auth,H}=await connect();
 const f=create?H.createUserWithEmailAndPassword:H.signInWithEmailAndPassword;
 uid=(await f(auth,alias,pw)).user.uid;
 }catch(e){throw Error(error(e))}
 const s={name,uid,id:'cloud-'+cfg.projectId+'-'+uid};
 if(old)apply(prefix(s),load(prefix(old)));
 sessionStorage.setItem(root+'seat',JSON.stringify(s));
 // يبقى السجل المحلي في مكانه إلى أن يكتمل الدمج بنجاح.
 await Promise.race([sync(),new Promise(done=>setTimeout(done,9500))]);
 location.reload()
}
function top(id){
 const s=current();if(!s?.uid)return;
 const k=prefix(s)+'top-times',v=read(k,{});v[id]=Date.now();localStorage.setItem(k,JSON.stringify(v));sync()
}
async function logout(){
 clearTimeout(timer);
 if(current()?.uid){
  if(task)await Promise.race([task,new Promise(r=>setTimeout(r,3000))]);
  if(status!=='تمت المزامنة ✓'&&!confirm('قد تبقى تغييرات على هذا الجهاز. تبي تخرج الآن؟'))return;
  try{const {auth,H}=await connect();await H.signOut(auth)}catch{}
 }
 sessionStorage.removeItem(root+'seat');location.reload()
}
window.Cloud350={enabled,login,logout,sync,top,status:()=>status};
const u=new URL(location.href);
if(current()?.uid&&!u.searchParams.has('showcase')&&u.searchParams.get('role')!=='display'){
 window.addEventListener('online',sync);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()});
 sync()
}
})();
