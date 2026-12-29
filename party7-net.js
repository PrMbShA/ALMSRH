/* غرف توب 30 تبقى على معرّفاتها القديمة. لا تُرسل رسائل بين اللعبتين. */
(function(){
'use strict';
const prefix='masrah30-p7-v341-',BEAT=3500,DROP=12000;
const read=(name,tab=false)=>{try{return JSON.parse((tab?sessionStorage:localStorage).getItem(prefix+name))}catch(e){return null}};
const write=(name,v,tab=false)=>{try{const store=tab?sessionStorage:localStorage;if(v===null)store.removeItem(prefix+name);else store.setItem(prefix+name,JSON.stringify(v));return true}catch(e){return false}};
const code=local=>String((local?0:100000)+crypto.getRandomValues(new Uint32Array(1))[0]%(local?100000:900000)).padStart(6,'0');
const safe=(c,m)=>{try{c.send(m);return true}catch(e){return false}};
let loading;
function loadPeer(){
 if(window.Peer)return Promise.resolve();
 if(!loading)loading=new Promise((resolve,reject)=>{
  const script=document.createElement('script');
  const fail=()=>{clearTimeout(timer);loading=null;script.remove();reject(new Error('تعذّر تحميل الاتصال. تأكد من الإنترنت، أو جرّب وضع التبويبات.'))};
  const timer=setTimeout(fail,13000);
  script.src='https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js';
  script.onload=()=>{clearTimeout(timer);if(window.Peer)resolve();else fail()};
  script.onerror=fail;document.head.append(script);
 });
 return loading;
}
// القناة المحلية للتجربة داخل نفس المتصفح، والهوست هو مرجع الوقت في المسارين.
function localConnection(channel){
 return {send:m=>channel.postMessage(m),close:()=>channel.close()};
}
function openHost(r,events){
 r.ownerHistory=Pass349.seen();
 let peer,bc,beat,alive=true,online=false,retry,version=0,unlock,restored=false,reopenAttempts=0;
 const channels=new Map(),locals=new Map();
 let warned=false;
 function save(){
   if(!write(Pass349.key('host-'+r.code),r,true)&&!warned){
     warned=true;events.error('التخزين غير متاح، تجنّب تحديث صفحة الهوست');
   }
 }
 function net(ok,note){online=ok;events.status(ok,note)}
 function snapshot(c,full=true,echo){
   const packet={type:'state',me:c.person?.id||null,rev:r.rev,at:Date.now(),echo};
   if(full){
     if(c.person)packet.room=P7.view(r,c.person.role);
     else packet.preview={title:r.title,teams:r.party7State.teams,counts:['a','b'].map(t=>P7.roster(r,t).length),boss:['a','b'].map(t=>!!r.party7State.bossLock[t])};
   }
   safe(c,packet);
 }
 function publish(){
   const q=r.party7State.currentRound;
   if(q?.startedAt&&r.loggedRound!==q.id){
     r.loggedRound=q.id;
     try{Pass349.remember(q)}catch{}
     for(const m of P7.roster(r))if(m.online){
       m.visited=(m.visited||[]).filter(id=>id!==q.questionId);m.visited.push(q.questionId)
     }
   }
   save();for(const c of channels.values())if(c.key)snapshot(c);events.change(r);
 }
 function drop(c,close=true){
   if(!channels.has(c.id))return;
   channels.delete(c.id);locals.delete(c.id);
   if(close)try{c.close()}catch(e){}
   const m=c.person;
   if(!m)return;
   if(m.role==='display')P7.remove(r,m.id);
   else{m.online=false;P7.touch(r)}
   publish();
 }
 const visited=msg=>Array.isArray(msg.visited)?[...new Set(msg.visited.slice(0,1110).filter(x=>typeof x==='string'&&/^(?:[1-9]|10)-(?:0|[1-9]\d?|10\d|110)$/.test(x)))]:[];
 function onMessage(c,msg){
   if(!alive||!channels.has(c.id)||!msg||typeof msg!=='object')return;
   c.last=Date.now();
   if(msg.type==='bye'){drop(c);return}
   if(msg.type==='hello'&&!c.key){
     if(!/^[a-f0-9]{32}$/.test(msg.key))return drop(c);
     if(Array.from(channels.values()).some(x=>x.key===msg.key)){safe(c,{type:'busy'});return}
     c.visited=visited(msg);
     c.key=msg.key;c.person=P7.member(r,c.key);
     if(c.person){c.person.visited=c.visited;c.person.online=true;P7.touch(r);publish()}
     snapshot(c,true,msg.echo);return;
   }
   if(!c.key)return;
   if(msg.type==='ping'){snapshot(c,msg.rev!==r.rev,msg.echo);return}
   if(msg.type==='join'&&!c.person){
     const error=P7.join(r,c.key,msg);
     if(error){safe(c,{type:'error',error});snapshot(c);return}
     c.person=P7.member(r,c.key);c.person.visited=visited(msg);publish();return;
   }
   if(!c.person)return;
   if(msg.type==='leave'){
     P7.remove(r,c.person.id);c.person=null;safe(c,{type:'left'});drop(c,false);setTimeout(()=>c.close(),350);publish();return;
   }
   if(msg.type!=='act')return;
   const error=P7.receive(r,c.person,msg);
   if(error){safe(c,{type:'error',error});snapshot(c)}
   else publish();
 }
 function hook(c,id=P7.uid()){
   c.id=id;c.last=Date.now();channels.set(id,c);
   if(c.on){
     c.on('data',m=>onMessage(c,m));c.on('close',()=>drop(c,false));c.on('error',()=>drop(c));
   }
 }
 function listenLocal(){
   if(!window.BroadcastChannel)throw Error('متصفحك ما يدعم وضع التبويبات');
   bc=new BroadcastChannel(prefix+r.code);
   bc.onmessage=e=>{
     const src=e.data?.src;
     if(!/^[a-f0-9]{32}$/.test(src)||locals.has(src))return;
     // قناة خاصة بكل تبويب حتى لا تصل إجابات المشاركين إلى بقية الشاشات.
     const line=new BroadcastChannel(prefix+r.code+'-'+src);
     const c=localConnection(line);locals.set(src,c);hook(c,src);
     line.onmessage=msg=>onMessage(c,msg.data);
     safe(c,{type:'ready'});
   };
 }
 async function listenRemote(){
   const n=++version;
   try{await loadPeer()}catch(e){if(alive)events.fail(e.message);return}
   if(!alive||n!==version)return;
   let p;
   function lost(reason,occupied=false){
     if(!alive||n!==version)return;
     version++;clearTimeout(retry);try{p?.destroy()}catch(e){}
     for(const c of [...channels.values()])drop(c);
     if(!restored){
       if(occupied&&r.rev>0&&reopenAttempts++<5){
         net(false,'ننتظر تحرير رمز الغرفة من اتصال الهوست السابق…');
         retry=setTimeout(listenRemote,2700);return;
       }
       return events.fail(reason);
     }
     net(false,'نعيد فتح الغرفة بنفس الرمز…');
     retry=setTimeout(listenRemote,3300);
   }
   try{p=peer=new Peer(prefix+r.code,{secure:true})}catch(e){lost('تعذّر فتح الغرفة');return}
   retry=setTimeout(()=>lost('الاتصال تأخر. تأكد من الإنترنت وحاول مرة ثانية.'),16000);
   p.on('open',()=>{if(n!==version||!alive)return;clearTimeout(retry);restored=true;net(true);publish()});
   p.on('connection',c=>{if(alive&&n===version){
     // نبقي بيانات الجلسة منفصلة عن كائن الاتصال الخاص بالمكتبة.
     hook({on:(...args)=>c.on(...args),send:m=>c.send(m),close:()=>c.close()});
   }else c.close()});
   p.on('error',e=>{
     if(e.type==='peer-unavailable'||e.type==='webrtc')return;
     lost(e.type==='unavailable-id'?'الرمز محجوز. تأكد من إغلاق صفحة الهوست القديمة أو أنشئ غرفة ثانية.':'تعذّر الاتصال بخدمة الغرف. حاول مجددًا.',e.type==='unavailable-id');
   });
   p.on('disconnected',()=>{
     if(!alive||n!==version)return;
     net(false,'نعيد اتصال الهوست…');
     clearTimeout(retry);
     retry=setTimeout(()=>lost('انقطع الاتصال'),10000);
     try{p.reconnect()}catch(e){lost('انقطع الاتصال')}
   });
   p.on('close',()=>lost('انقطع الاتصال'));
 }
 function start(){
   if(!alive)return;
   beat=setInterval(()=>{
     if(online&&alive&&P7.advance(r))publish();
     for(const c of [...channels.values()])if(Date.now()-c.last>=DROP)drop(c);
   },150);
   if(r.local){
     try{listenLocal();net(true);publish()}catch(e){events.fail(e.message)}
   }else listenRemote();
 }
 function close(end=false){
   if(!alive)return;
   alive=false;clearInterval(beat);clearTimeout(retry);
   for(const c of channels.values())safe(c,{type:end?'ended':'restart'});
   if(end)write(Pass349.key('host-'+r.code),null,true);else if(online)save();
   unlock?.();setTimeout(()=>{bc?.close();for(const c of locals.values())c.close();peer?.destroy()},120);
 }
 if(navigator.locks?.request){
   navigator.locks.request(prefix+'owner-'+r.code,{ifAvailable:true},lock=>{
     if(!alive)return;
     if(!lock){events.fail('الغرفة مفتوحة في تبويب هوست آخر. ارجع له أو أنشئ غرفة جديدة.');return}
     return new Promise(resolve=>{unlock=resolve;start()});
   });
 }else setTimeout(start,0);
 return {close,act(action,arg){
   const c=action==='remove'&&[...channels.values()].find(x=>x.person?.id===arg);
   if(action==='start')r.ownerHistory=Pass349.seen();
   const error=P7.control(r,action,arg);
   if(error)return events.error(error);
   if(c){c.person=null;safe(c,{type:'left'});drop(c,false);setTimeout(()=>c.close(),350)}
   publish();
 }};
}
function restore(code){
 const r=read(Pass349.key('host-'+code),true);
 if(!r||r.gameMode!=='party7'||r.protocol!==341||r.code!==code)return null;
 r.members=r.members.filter(P7.player);
 for(const m of r.members)m.online=false;
 const s=r.party7State;
 if(s.currentRound?.kind===10&&s.phase==='playing'){const q=s.currentRound;q.frozen=P7.timeLeft(q,Date.now());if(!q.frozen)q.closed=true;s.pausedAt=null}else if(s.currentRound&&!s.over&&!s.pausedAt)s.pausedAt=Date.now();
 P7.touch(r);return r;
}
function client(code,display,events){
 const local=code[0]==='0',seat=code+(display?'-screen':'-player'+Pass349.who);
 // لكل تبويب هوية مستقلة أثناء اختبار عدة لاعبين محليًا.
 let profile=read(seat,true)||(!local&&!display&&read(seat))||{key:P7.uid()};
 write(seat,profile,true);
 let peer,bc,c,tick,retry,version=0,connected=false,alive=true,last=0,rev=-1,offset=0,attempts=0,retries=0;
 const time=()=>Date.now()+offset;
 function clearProfile(){
   if(read(seat)?.key===profile.key)write(seat,null);
   write(seat,null,true);
 }
 function cleanUp(){
   ++version;connected=false;clearTimeout(retry);clearInterval(tick);
   try{bc?.close();if(local)c?.close();peer?.destroy()}catch(e){}
   c=peer=bc=null;
 }
 function close(leave=false){
   if(!alive)return;
   alive=false;if(c)safe(c,{type:leave?'leave':'bye'});
   if(leave)clearProfile();
   setTimeout(cleanUp,120);
 }
 function reconnect(note){
   if(!alive)return;cleanUp();
   events.status(false,note||'نعيد الاتصال بالغرفة…');
   retry=setTimeout(connect,Math.min(5500,1200+500*retries++));
 }
 function handle(msg,n){
   if(!alive||n!==version||!msg)return;
   if(msg.type==='busy'){
     if(++attempts<7)return reconnect('ننتظر إغلاق اتصالك السابق…');
     profile={key:P7.uid()};write(seat,profile,true);return reconnect('نجهّز لك مقعدًا جديدًا…');
   }
   if(msg.type==='restart')return reconnect('الهوست يرجع للغرفة…');
   if(msg.type==='ended'||msg.type==='left'){clearProfile();close();events.end(msg.type);return}
   if(msg.type==='error'){events.error(msg.error);return}
   if(msg.type!=='state')return;
   last=Date.now();
   if(Number.isFinite(msg.echo))offset=msg.at-(msg.echo+last)/2;
   else if(!connected)offset=msg.at-last;
   if(connected&&msg.rev<rev)return;
   if(!connected){connected=true;retries=attempts=0;events.status(true)}
   rev=msg.rev;
   if(msg.preview){
     events.preview(msg.preview,profile);
     if(display)safe(c,{type:'join',role:'display'});
   }else if(msg.room){
     const person=P7.byId(msg.room,msg.me);
     if(!person)return;
     profile={key:profile.key,team:person.team,name:person.name,role:person.role};
     write(seat,profile,true);if(!local&&!display)write(seat,profile);
     if(!display&&person.role!=='display'&&msg.room.party7State.currentRound?.players?.includes(person.id))try{Pass349.remember(msg.room.party7State.currentRound)}catch{}
     events.change(msg.room,person);
   }
 }
 function opened(n){
   if(!alive||n!==version)return;
   last=Date.now();
   safe(c,{type:'hello',key:profile.key,echo:last,visited:!display&&profile.name?Pass349.seen():[]});
   tick=setInterval(()=>{
     if(Date.now()-last>=DROP)return reconnect('ما وصل رد من الهوست. نعيد الاتصال…');
     if(!connected&&Date.now()-last>4000)return reconnect('تأكد من الرمز وأن صفحة الهوست مفتوحة');
     if(connected)safe(c,{type:'ping',rev,echo:Date.now()});
   },BEAT);
 }
 async function connect(){
   if(!alive)return;
   const n=++version;
   if(local){
     if(!window.BroadcastChannel)return events.fail('جرّب متصفح يدعم فتح أكثر من تبويب');
     const src=P7.uid();bc=new BroadcastChannel(prefix+code);
     const line=new BroadcastChannel(prefix+code+'-'+src);
     c=localConnection(line);
     line.onmessage=e=>{
       if(n!==version||!alive)return;
       if(e.data?.type==='ready'){clearTimeout(retry);opened(n)}
       else handle(e.data,n);
     };
     retry=setTimeout(()=>reconnect('تأكد من الرمز وافتح التبويبات في نفس المتصفح.'),3700);
     bc.postMessage({src});return;
   }
   try{await loadPeer()}catch(e){if(alive)reconnect(e.message);return}
   if(!alive||n!==version)return;
   const lost=()=>{if(n===version&&alive)reconnect('ما وصلنا للغرفة. تأكد من الرمز واتصال الهوست.')};
   retry=setTimeout(lost,15000);
   try{
     const p=peer=new Peer({secure:true});
     p.on('error',lost);p.on('disconnected',lost);p.on('close',lost);
     p.on('open',()=>{
       if(n!==version||!alive)return;
       c=p.connect(prefix+code,{reliable:true});
       c.on('data',msg=>handle(msg,n));c.on('close',lost);c.on('error',lost);
       c.on('open',()=>{if(n===version){clearTimeout(retry);opened(n)}});
     });
   }catch(e){lost()}
 }
 connect();
 return {time,close,send(msg){if(!display&&msg.type==="join")msg={...msg,visited:Pass349.seen()};if(!connected||!safe(c,msg))events.error('انتظر رجوع الاتصال')},
   wake(){if(alive&&connected){if(Date.now()-last>=DROP)reconnect();else safe(c,{type:'ping',rev:-1,echo:Date.now()})}}};
}
window.P7Net={code,openHost,client,restore,read,write};
})();
