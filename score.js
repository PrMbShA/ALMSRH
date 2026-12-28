// مسرح 30 • مشغل العرض. لا ننشئ سياقًا صوتيًا على أجهزة التحكم أو اللاعبين.
(function(){
'use strict';
const games=['','bell','recall','race','together','opposite','detective','fog'];
const loops=new Set(['lobby',...games.slice(1,7)]);
const channels=['music','effects','crowd'];
const short=new Set(['curtain','ding','laugh','applause','loss']);
const path=id=>'./'+(id==='laugh'?'laugh':'m341-'+id)+'.mp3?v=341';
const gains={music:.83,effects:.96,crowd:.72};
const clamp=v=>Math.max(0,Math.min(1,v));
function scene(s){
 const q=s.currentRound;
 if(!q)return 'lobby';
 if(s.over)return s.teams.a.score===s.teams.b.score?'curtain':'victory';
 if(s.phase==='intro')return 'curtain';
 if(s.phase==='results'){
   if(!s.result?.startsWith('تجاوز')&&!q.winner&&Math.max(q.delta.a,q.delta.b)<=0&&(q.lastMiss||q.delta.a<0||q.delta.b<0))return 'loss';
   return 'outro';
 }
 return games[q.kind];
}
function create(onError,onState=()=>{}){
 let ctx,buses={},active=null,session=0,key='',wanted='',paused=false,stopped=false;
 let lastBuzz='',lastMiss='',lastResult='',latest,now=Date.now,fail='',prepared='';
 const cache=new Map(),positions={},players=new Set();
 function unlocked(){return !!ctx&&ctx.state==='running'&&!fail}
 function report(id){
   if(!stopped){fail=id;onError('تعذّر تشغيل '+path(id).split('?')[0]+' • تأكد من رفع الملف ثم اضغط تفعيل الصوت');}
 }
 function init(){
   if(ctx)return;
   const AudioCtx=window.AudioContext||window.webkitAudioContext;
   if(!AudioCtx)throw Error('audio');
   ctx=new AudioCtx();
   ctx.onstatechange=()=>{if(!stopped&&!paused)onState(unlocked())};
   for(const name of channels){
     const bus=buses[name]=ctx.createGain();
     bus.gain.value=0;bus.connect(ctx.destination);
   }
 }
 function mix(s){
   for(const name of channels){
     const volume=s.sound[name]?(s.sound.levels[name]/100)*gains[name]:0;
     buses[name].gain.setTargetAtTime(volume,ctx.currentTime,.025);
   }
 }
 function buffer(id){
   if(cache.has(id))return cache.get(id);
   const p=fetch(path(id),{cache:'force-cache'}).then(r=>{
     if(!r.ok)throw Error('missing');
     return r.arrayBuffer()
   }).then(data=>ctx.decodeAudioData(data)).catch(e=>{cache.delete(id);throw e});
   cache.set(id,p);
   return p;
 }
 function warm(id){buffer(id).catch(()=>{})}
 function fade(node,target,seconds){
   const t=ctx.currentTime,p=node.gain;
   if(p.cancelAndHoldAtTime)p.cancelAndHoldAtTime(t);
   else{const value=p.value;p.cancelScheduledValues(t);p.setValueAtTime(value,t)}
   p.linearRampToValueAtTime(target,t+seconds);
 }
 function play(buf,id,bus,offset,loop,fadeIn){
   const src=ctx.createBufferSource(),gain=ctx.createGain();
   src.buffer=buf;src.loop=loop;src.connect(gain);gain.connect(buses[bus]);
   gain.gain.value=fadeIn?0:1;
   const entry={src,gain,id,start:ctx.currentTime-offset};
   if(fadeIn)fade(gain,1,fadeIn);
   players.add(entry);
   src.onended=()=>{players.delete(entry);src.disconnect();gain.disconnect();if(active===entry)active=null};
   src.start(0,offset);return entry;
 }
 function retire(duration){
   if(!active)return;
   const {id,src,gain,start}=active;
   if(loops.has(id))positions[id]=(ctx.currentTime-start+duration)%src.buffer.duration;
   fade(gain,0,duration);src.stop(ctx.currentTime+duration+.03);
   if(!short.has(id))cache.delete(id);
   active=null;
 }
 function fx(id,bus){
   if(!latest.sound[bus]||paused||!unlocked())return;
   const at=now(),round=latest.currentRound?.id;
   buffer(id).then(b=>{
     if(!paused&&!stopped&&now()-at<1250&&latest.currentRound?.id===round)play(b,id,bus,0,false,.003)
   }).catch(()=>report(id));
 }
 function cue(s,id){
   const q=s.currentRound,ticket=++session;
   wanted=id;
   if(id==='outro'){
     if(active)fade(active.gain,.22,.38);
     return;
   }
   buffer(id).then(buf=>{
     if(stopped||session!==ticket){if(!short.has(id)&&wanted!==id)cache.delete(id);return}
     const state=latest,clock=state.pausedAt||now();
     let offset=positions[id]||0;
     if(id==='curtain'&&!state.over)offset=Math.max(0,4-(state.until-clock)/1000);
     if(id==='fog')offset=P7.elapsed(state,clock)/1000;
     if(id==='loss')offset=Math.max(0,(clock-q.finishedAt)/1000);
     if(loops.has(id))offset%=buf.duration;
     if(offset>=buf.duration-.05){retire(.28);return}
     const blend=id==='curtain' ? .38 : id==='victory' ? .85 : .62;
     retire(blend);
     active=play(buf,id,'music',offset,loops.has(id),id==='curtain'||id==='victory' ? .055 : blend);
     if(state.phase==='judging')fade(active.gain,.37,.25);
   }).catch(()=>{if(ticket===session){key='';retire(.32);report(id)}});
 }
 function sync(s,time){
   latest=s;now=time||Date.now;
   if(!ctx||stopped)return;
   mix(s);
   if(s.pausedAt){
     if(!paused){paused=true;ctx.suspend().catch(()=>{})}
     return;
   }
   if(paused){paused=false;ctx.resume().then(()=>{if(!stopped)onState(unlocked())}).catch(()=>onState(false))}
   const q=s.currentRound,id=scene(s);
   const newKey=(q?.id||'room')+'/'+id+(s.over?'/final':'');
   if(newKey!==key){
     key=newKey;cue(s,id);
     // نحضّر ملف الفقرة أثناء فتح الستارة، ونحرر ما تجاوزناه.
     const preload=s.phase==='intro'&&!s.over?games[q.kind]:'';
     if(prepared&&prepared!==id&&prepared!==preload)cache.delete(prepared);
     prepared=preload;
     if(prepared)warm(prepared);
   }else if(active&&['playing','judging'].includes(s.phase)){
     fade(active.gain,s.phase==='judging'?.37:1,.23);
   }
   const buzz=s.buzz.serverTimestamp,miss=q?.lastMiss?.at;
   if(buzz&&buzz!==lastBuzz&&now()-buzz<1300)fx('ding','effects');
   if(miss&&miss!==lastMiss&&now()-miss<1500)fx('laugh','crowd');
   lastBuzz=buzz;lastMiss=miss;
   if(s.phase==='results'&&q&&lastResult!==q.id){
     lastResult=q.id;
     if(now()-q.finishedAt<1700){
       if(q.delta.a>0||q.delta.b>0||id==='victory')fx('applause','crowd');
       else if(!miss&&(q.delta.a<0||q.delta.b<0))fx('laugh','crowd');
     }
   }
 }
 async function enable(s,time){
   try{
     init();fail='';paused=false;latest=s;now=time||Date.now;
     if(ctx.state!=='running')await ctx.resume();
     if(stopped)return false;
     for(const a of short)warm(a);
     if(active&&active.id==='fog'&&latest.phase==='playing')key='';
     sync(latest,now);return !fail;
   }catch(e){onError('اضغط تفعيل الصوت على شاشة العرض بعد السماح بالصوت في المتصفح');return false}
 }
 function suspend(){if(ctx&&!stopped){paused=true;ctx.suspend().catch(()=>{})}}
 function close(){
   stopped=true;session++;
   if(ctx){for(const p of players)try{p.src.stop()}catch(e){}ctx.close().catch(()=>{})}
   cache.clear()
 }
 return {enable,sync,close,suspend,unlocked};
}
window.MasrahScore={scene,create};
})();
