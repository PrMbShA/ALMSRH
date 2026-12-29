// مسرح 30 • مشغل العرض. لا ننشئ سياقًا صوتيًا على أجهزة التحكم أو اللاعبين.
(function(){
'use strict';
const games=['','bell','recall','race','together','opposite','detective','fog','detective','counter','files'];
const loops=new Set(['lobby','counter','files',...games.slice(1,7)]);
const channels=['music','effects','crowd'];
const short=new Set(['curtain','ding','laugh','applause','loss']);
const foley=new Set('open close film gong page type splat chuckle roar giggle polite ovation gasp crash boo whistle'.split(' '));
const path=id=>foley.has(id)?'./fx342-'+id+'.mp3':'./'+(id==='laugh'?'laugh':'m341-'+id)+'.mp3?v=341';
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
     buses[name].gain.cancelScheduledValues(ctx.currentTime);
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
 // تتبدّل التسجيلات والسرعة، مع حد لتتابع المؤثرات أثناء الكتابة والسحب.
 const picks={},lastAt={};
 let previous=null,ambientTimer,enabled=false,attempt=0,currentRoom;
 function choose(group,ids){
   const pool=ids.filter(x=>x!==picks[group]);
   return picks[group]=pool[Math.floor(Math.random()*pool.length)]||ids[0];
 }
 function fx(id,bus='effects',volume=1,delay=0,limit=0){
   if(!latest.sound[bus]||paused||!unlocked()||stopped)return;
   const at=ctx.currentTime,round=latest.currentRound?.id;
   if(at-(lastAt[id]??-100)<limit)return;
   lastAt[id]=at;
   buffer(id).then(b=>{
     if(stopped||paused||latest.currentRound?.id!==round||ctx.currentTime-at>1.2+delay)return;
     const source=ctx.createBufferSource(),gain=ctx.createGain();
     const start=Math.max(at+delay,ctx.currentTime);
     source.buffer=b;
     const rate=choose('speed'+id,[.94,1,1.065]);
     source.playbackRate.value=rate;
     source.connect(gain);gain.connect(buses[bus]);gain.gain.value=volume;
     const entry={src:source,gain,id,round,scheduled:start};
     players.add(entry);
     source.onended=()=>{players.delete(entry);source.disconnect();gain.disconnect()};
     source.start(start);
   }).catch(()=>{if(!stopped)onError('تأكد من رفع ملف المؤثر '+path(id).split('?')[0])});
 }
 function backstage(){
   ambientTimer=setTimeout(()=>{
     if(stopped)return;
     if(!paused&&latest&&!latest.over&&['lobby','playing'].includes(latest.phase)&&
        ![1,2,7].includes(latest.currentRound?.kind)&&!latest.buzz.winner)
       fx('crash','effects',.39);
     backstage();
   },65000+Math.random()*105000);
 }
 function audience(bad){
   if(bad){
     fx('splat','effects',.88,0,.45);
     fx(choose('negative',['laugh','giggle','chuckle','roar','boo','whistle']),'crowd',.92,.17);
   }else{
     fx(choose('positive',['applause','polite','ovation']),'crowd',.95);
   }
 }
 function events(s,room){
   const q=s.currentRound,ts=now(),buzz=s.buzz.serverTimestamp,miss=q?.lastMiss?.at;
   const before=previous;
   previous={show:q?.show,open:q?.open,phase:s.phase,id:q?.id,order:JSON.stringify(room?.order),sent:room?.sent?.length||0,
     revealed:s.revealed,over:s.over,lead:Math.sign(s.teams.a.score-s.teams.b.score)};
   const same=before&&before.id===q?.id;
   if(!same){
     for(const p of players)if(p.scheduled!=null&&p.round!==q?.id){
       if(p.scheduled>ctx.currentTime)p.src.stop();
       else {fade(p.gain,0,.14);p.src.stop(ctx.currentTime+.16)}
     }
   }
   if(!q){if(!before||before.id)fx('film','effects',.34);return}
   if(s.phase==='intro'&&(!same||before.phase!=='intro')){
     const left=(s.until-ts)/1000;
     if(left>3.25)fx('close','effects',.63);
     if(left>2.8)fx('film','effects',.22,.4);
     if(left>.45)fx('open','effects',.68,Math.max(0,left-1.25));
   }
   if(same&&s.phase!=='results'){
     if(q.kind===9&&q.legend&&!before.open){buses.music.gain.setTargetAtTime(0,ctx.currentTime,.03);buses.music.gain.setTargetAtTime(s.sound.music?s.sound.levels.music*gains.music/100:0,ctx.currentTime+1,.05);fx('ovation','crowd',1,1)}
     if(q.kind>=8&&q.show&&!before.show){fx('page','effects',.7);fx('page','effects',.7,.6);fx('film','effects',.25,1)}if(q.kind>=8&&q.open&&!before.open&&!q.legend)fx('gasp','crowd',.74);
     if(q.kind===10&&previous.sent>before.sent)fx('page','effects',.5);
     if(q.kind===3&&before.order!==previous.order)fx('page','effects',.56,0,.45);
     if(!before.revealed&&s.revealed)fx('page','effects',.85);
     else if(previous.sent>before.sent)fx('type','effects',.48,0,1.3);
   }
   if(buzz&&buzz!==lastBuzz&&ts-buzz<1300)fx(choose('bell',['gong','ding']));
   const wrong=miss&&miss!==lastMiss&&ts-miss<1400;
   if(wrong&&!s.over)audience(true);
   lastBuzz=buzz;lastMiss=miss;
   if(s.phase==='results'&&lastResult!==q.id){
     if(q.solution){fx('gasp','crowd',.4);fx('type','effects',.4,.6);fx('gong','effects',.55,2.4)}
     lastResult=q.id;
     if(ts-q.finishedAt<1700){
       const winner=q.delta.a>0||q.delta.b>0;
       const surprise=winner&&before&&before.lead*previous.lead<0;
       if(surprise)fx('gasp','crowd',.98);
       if(s.over&&previous.lead)fx('ovation','crowd',1,surprise ? .72 : 0);
       else if(winner){
         if(surprise)fx('applause','crowd',.9,.8);
         else if(Math.max(q.delta.a,q.delta.b)>=40)fx(choose('big',['ovation','applause']),'crowd');
         else audience(false);
       }else if(!wrong&&(q.delta.a<0||q.delta.b<0))audience(true);
     }
   }else if(s.over&&before&&!before.over&&previous.lead)fx('ovation','crowd');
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
 function sync(s,time,room){
   currentRoom=room;
   latest=s;now=time||Date.now;
   if(!ctx||stopped||!enabled)return;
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
   events(s,room);
 }
 async function enable(s,time,room){
   const turn=++attempt;
   try{
     init();fail='';latest=s;currentRoom=room;now=time||Date.now;
     if(ctx.state!=='running')await ctx.resume();
     if(stopped||turn!==attempt)return unlocked();
     enabled=true;paused=false;
     if(!ambientTimer)backstage();
     sync(latest,now,currentRoom);
     for(const id of [...short,...foley])warm(id);
     return !fail;
   }catch(e){onError('اضغط تفعيل الصوت على شاشة العرض بعد السماح بالصوت في المتصفح');return false}
 }
 function suspend(){if(ctx&&!stopped){paused=true;ctx.suspend().catch(()=>{})}}
 // يمر صوت سكوب عبر ناقل المؤثرات نفسه، ويُزال المستمع عند الخروج.
 function scoopFX(e){
   if(stopped||paused||!enabled||!unlocked()||!latest?.sound?.effects||latest.stage?.actors===false||latest.stage?.calm||latest.pausedAt||document.hidden)return;
   window.ScoopSound?.play(ctx,buses.effects,e.detail,.58)
 }
 function pjFX(e){if(enabled&&!paused&&!stopped&&unlocked()&&latest?.sound?.effects&&!document.hidden)window.Projector?.sound(ctx,buses.effects,e.detail)}
 window.addEventListener("pj-sound",pjFX);
 window.addEventListener('masrah-scoop-sfx',scoopFX);
 function close(){
   window.removeEventListener("pj-sound",pjFX);
   window.removeEventListener('masrah-scoop-sfx',scoopFX);
   stopped=true;session++;clearTimeout(ambientTimer);
   if(ctx){for(const p of players)try{p.src.stop()}catch(e){}ctx.close().catch(()=>{})}
   cache.clear()
 }
 return {enable,sync,close,suspend,unlocked,fileBeat(n){if(ctx&&enabled&&!paused&&!stopped&&latest?.currentRound?.kind===10&&unlocked())fx('type','effects',.08+.018*(10-n),0,.3)}};
}
window.MasrahScore={scene,create};
})();
