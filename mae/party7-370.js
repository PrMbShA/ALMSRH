/* MAE 3.7.0 · data validation, time, clip lifetimes. Pure JS, milliseconds. */
((R)=>{
'use strict';
const channels='root body legs armL armR eyes pupils brows mouth fx'.split(' ');
const isNum=Number.isFinite, point=v=>Array.isArray(v)&&v.length===2&&v.every(isNum);
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
function check(ok,key){if(!ok)throw new TypeError('MAE · '+key)}
function validateClip(c,key){
 check(c?.fps===undefined||[12,24].includes(c.fps),key+'.fps');
 check(!c?.layers||Object.values(c.layers).every(isNum),key+'.layers');
 check(c&&c.duration>0&&isNum(c.duration),key+'.duration');
 check(Array.isArray(c.channels)&&new Set(c.channels).size===c.channels.length&&c.channels.every(k=>channels.includes(k)),key+'.channels');
 check(Array.isArray(c.needs)&&isNum(c.priority)&&c.priority>=0&&c.priority<=100,key+'.priority/needs');
 check(c.keys&&Object.keys(c.keys).every(k=>c.channels.includes(k)),key+'.keys');
 for(const k of c.channels){
   const keys=c.keys[k];check(Array.isArray(keys)&&keys[0]?.[0]===0,key+'.keys.'+k);
   let last=-1;for(const row of keys){
     check(Array.isArray(row)&&row.length>=2&&row.length===keys[0].length&&isNum(row[0])&&row[0]>last&&row[0]<=c.duration&&row.every(x=>isNum(x)||typeof x==='string'),key+'.keys.'+k+'.time');
     last=row[0];
   }
 }
 let lastFrame=-1;
 for(const f of c.frames||[]){
   check(isNum(f.at)&&f.at>lastFrame&&f.at<=c.duration&&typeof f.pose==='string',key+'.frames');lastFrame=f.at;
 }
 for(const m of c.markers||[])check(typeof m.type==='string'&&m.at>=0&&m.at<=c.duration,key+'.markers');
 for(const q of c.locks||[])check(point(q)&&q[0]>=0&&q[1]>q[0]&&q[1]<=c.duration,key+'.locks');
}
function validate(d){
 check(d?.schemaVersion===1,'schemaVersion');check(/^[a-z][a-z0-9_-]*$/i.test(d.id||'')&&d.revision,'id/revision');
 check(point(d.ground)&&d.reference?.width>0&&d.reference.height>0,'reference');
 for(const key of ['nodes','assets','clips','parts','layers','hoses','sockets','neutral','style'])check(d[key]&&typeof d[key]==='object',key);
 check(Array.isArray(d.capabilities),'capabilities');
 check(point(d.style.shadow)&&d.style.liftMax>0,'style.shadow/liftMax');
 check(d.nodes.ground?.parent===null,'nodes.ground');
 check(d.neutral.body?.length===3&&d.neutral.body[0]>0&&d.neutral.root?.length,'neutral.body/root');
 if(!d.idlePose)check(d.parts.body&&d.nodes.body,'parts.body');
 if(d.idlePose)check(d.poses?.[d.idlePose],'idlePose');
 for(const [k,p] of Object.entries(d.poses||{})){
   check(d.assets[p.asset]&&point(p.at)&&isNum(p.z),'poses.'+k+'.asset/at/z');
   check(Array.isArray(p.hides)&&p.hides.every(ch=>channels.includes(ch)),'poses.'+k+'.hides');
   for(const pt of Object.values(p.sockets||{}))check(point(pt),'poses.'+k+'.sockets');
 }
 for(const [k,n] of Object.entries(d.nodes)){
   check(point(n.xy),'nodes.'+k+'.xy');const seen=new Set([k]);
   let p=n.parent;while(p!==null){check(own(d.nodes,p)&&!seen.has(p),'nodes.'+k+'.parent');seen.add(p);p=d.nodes[p].parent}
 }
 const page=d.atlases?.[0];check(page?.file&&page.width>0&&page.height>0,'atlases.0');
 for(const [id,s] of Object.entries(d.assets)){
   const [x,y,w,h]=s.rect||[];
   check([x,y,w,h].every(Number.isInteger)&&w>0&&h>0&&x>=0&&y>=0&&x+w<=page.width&&y+h<=page.height,'assets.'+id+'.rect');
   check(point(s.size)&&s.size.every(v=>v>0)&&point(s.pivot)&&s.pivot.every(v=>v>=0&&v<=1)&&s.drawScale>0,'assets.'+id+'.size/pivot');
 }
 for(const [part,id] of Object.entries(d.parts))check(own(d.assets,id),'parts.'+part);
 for(const [name,h] of Object.entries(d.hoses)){
   check(d.nodes[h.base]&&d.nodes[h.end]&&d.assets[h.tip]&&(!h.up||d.assets[h.up]),'hoses.'+name+'.anchor');
   check(h.rest>0&&h.width>0&&h.limit>=1&&[1,-1].includes(h.side),'hoses.'+name+'.range');
   if(h.channel==='legs')check(point(d.contacts[name]?.sole)&&point(d.contacts[name]?.point),'contacts.'+name);
 }
 if(d.face){
   for(const type of ['eyes','brows','mouth']){
     check(d.face[type]?.length,'face.'+type);
     for(const e of d.face[type]){
       const ids=type==='mouth'?['mouth/'+e]:d.face.eyeParts.flatMap(s=>type==='eyes'&&e==='idle'?['eyes/blank_'+s,'eyes/pupil_'+s]:[type+'/'+e+'_'+s]);
       for(const id of ids)check(own(d.assets,id),'assets.'+id);
     }
   }
 }
 for(const [k,c] of Object.entries(d.clips)){
   validateClip(c,'clips.'+k);
   for(const frame of c.frames||[]){
     const p=d.poses?.[frame.pose];
     check(p&&p.hides.every(ch=>c.channels.includes(ch)),'clips.'+k+'.frames.'+frame.pose);
   }
   for(const [ch,rows] of Object.entries(c.keys)){
     if(!d.face)continue;
     if(['eyes','brows','mouth'].includes(ch))for(const row of rows){
       const id=row[ch==='mouth'?1:2];if(id!==undefined)check(d.face[ch].includes(id),'clips.'+k+'.'+ch);
     }
   }
 }
 for(const k of Object.keys(d.fallback||{})){
   let p=k,visited=new Set();while(own(d.fallback,p)){check(!visited.has(p),'fallback.'+k);visited.add(p);p=d.fallback[p]}
 }
 return d;
}
function makeClock(now){
 let raw=now(), time=0, paused=false,rate=1;
 if(!isNum(raw))throw new TypeError('clock');
 return {tick(){
   const q=now(),dt=q-raw;raw=q;
   if(!paused&&isNum(dt))time=Math.max(0,time+dt*rate);
   return {time,gap:paused||dt<=0||dt>250};
 },get time(){return time},get paused(){return paused},get rate(){return rate},
 pause(){paused=true},resume(){raw=now();paused=false},
 seek(t){if(t>=0&&isNum(t)){time=t;raw=now();return true}return false},
 setRate(r){if(r>=.25&&r<=2&&isNum(r)){rate=r;return true}return false}};
}
const reject=reason=>({accepted:false,reason,fallback:null,status:'rejected',done:Promise.resolve('rejected'),stop:()=>false,cancel:()=>false});
function performer(d,shared,getTime,emit){
 let records=[],dead=false,serial=0,previous=getTime(),seen=new Set(),lastReject=null;
 const resolve=k=>own(d.clips,k)?d.clips[k]:shared.get(k);
 const supports=k=>{
   if(dead)return false;
   const c=resolve(k);
   return !!c&&c.needs.every(n=>d.capabilities.includes(n))&&(c.frames||[]).every(f=>d.poses?.[f.pose]?.hides.every(ch=>c.channels.includes(ch)));
 };
 function rejectHere(code){lastReject=code;return reject(code)}
 function finish(r,status){
   if(r.state!=='running')return false;
   r.state=status;r.resolve(status);return true;
 }
 function end(r){return Math.min(r.at+r.clip.duration,r.cut??Infinity)}
 function running(r,t){return r.at<=t&&t<end(r)}
 function stop(r,mode='stopped',t=getTime()){
   if(dead||r.state!=='running')return false;
   r.cut=Math.min(end(r),t);r.release=mode==='cancelled'?0:r.clip.blend??110;
   return finish(r,mode);
 }
 function make(name,clip,at,priority,params,eventId,fallback=null){
   const rec={name,clip,at,priority,params,id:++serial,eventId:eventId??('auto:'+serial),state:'running',fired:new Set(),release:0};
   const done=new Promise(res=>rec.resolve=res);
   rec.handle={accepted:true,reason:null,fallback,get status(){return rec.state},done,
    cancel:()=>stop(rec,'cancelled'),stop:()=>stop(rec)};
   return rec;
 }
 function play(name,opts={}){
   try{
     if(dead)return reject('destroyed');
     if(typeof name!=='string'||!resolve(name))return rejectHere('unknown-clip');
     const now=getTime(),at=opts.at??now;
     if(!isNum(at)||at<0||!isNum(opts.priority??0)||opts.params!=null&&typeof opts.params!=='object')return rejectHere('invalid-params');
     if(at>now)return rejectHere('future-at');
     let k=name;
     while(!supports(k)){k=d.fallback?.[k];if(!k||!resolve(k))return rejectHere('unsupported')}
     const clip=resolve(k),pri=opts.priority??clip.priority;
     if(pri<0||pri>100)return rejectHere('invalid-params');
     if(opts.eventId!=null&&seen.has(opts.eventId))return rejectHere('duplicate');
     const r=make(k,clip,at,pri,structuredClone(opts.params||{}),opts.eventId,k!==name?k:null);
     if(now>=end(r)){finish(r,'completed');if(opts.eventId!=null)seen.add(opts.eventId);return r.handle}
     const clashes=records.filter(o=>running(o,now)&&((clip.layer&&o.clip.layer===clip.layer)||clip.channels.some(key=>o.clip.channels.includes(key))));
     for(const o of clashes){
       if(pri<100&&o.clip.locks?.some(([a,b])=>now-o.at>=a&&now-o.at<b))return rejectHere('locked');
       if(pri<o.priority||(o.priority===pri&&o.at>at))return rejectHere('busy');
     }
     for(const o of clashes){o.cut=now;o.release=110;finish(o,'interrupted')}
     if(opts.eventId!=null)seen.add(opts.eventId);
     records.push(r);lastReject=null;return r.handle;
   }catch{return rejectHere('invalid-params')}
 }
 // A local, non-overlapping rehearsal score. It is never a queue for rejected commands.
 function sequence(entries){
   if(dead||!Array.isArray(entries))return false;
   const next=[];
   for(const e of entries){
     if(!e||typeof e.name!=='string')return false;
     const clip=resolve(e.name);
     if(!e||!supports(e.name)||!isNum(e.at)||e.at<0||next.some(o=>o.at<e.at+clip.duration&&e.at<end(o)&&clip.channels.some(k=>o.clip.channels.includes(k))))return false;
     next.push(make(e.name,clip,e.at,clip.priority,{},null));
   }
   for(const r of records)finish(r,'cancelled');
   records=next;seen.clear();previous=getTime();lastReject=null;return true;
 }
 function advance(t,silent=false){
   if(dead)return;
   const events=[];
   for(const r of records){
     if(!silent&&t>previous)for(const [i,m] of (r.clip.markers||[]).entries()){
       const at=r.at+m.at;
       if(previous<at&&at<=t&&(at<end(r)||(at===end(r)&&r.cut===undefined))&&!r.fired.has(i)&&r.state==='running'){
         r.fired.add(i);events.push({type:m.type,at,eventId:r.eventId,name:r.name});
       }
     }
     if(t>=end(r))finish(r,'completed');
   }
   previous=t;
   for(const e of events)if(!dead)emit(e);
 }
 function sample(t){
   const active=[],out={},tail=[];
   for(const r of records){
     if(running(r,t)){
       active.push(r);
       for(const ch of r.clip.channels)out[ch]={name:r.name,priority:r.priority};
     }else if(r.cut!==undefined&&t>=r.cut&&t<r.cut+r.release)tail.push(r);
   }
   return {active,tail,owners:out,rejection:lastReject};
 }
 return {play,supports,sequence,advance,sample,
   stop(key){let ok=false;for(const r of records)if(running(r,getTime())&&r.clip.channels.includes(key))ok=stop(r)||ok;return ok},
   stopAll(){for(const r of records)if(r.state==='running')stop(r,r.at>getTime()?'cancelled':'stopped')},
   replay(){if(dead)return;previous=0;records=records.map(o=>{finish(o,'cancelled');let r=make(o.name,o.clip,o.at,o.priority,o.params,o.eventId);r.cut=o.cut;r.release=o.release;return r})},
   fail(){for(const r of records)finish(r,'failed');records=[]},
   remove(){if(dead)return;for(const r of records)finish(r,'cancelled');dead=true;records=[];seen.clear()}
 };
}
Object.assign(R,{validate,validateClip,makeClock,performer,reject,channels});
})(globalThis.MAERuntime??={});

/* Pose evaluation. Root-local design coordinates, feet pinned independently. */
((R)=>{
'use strict';
const rad=Math.PI/180, clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),mix=(a,b,u)=>a+(b-a)*u,ease=x=>x*x*(3-2*x);
const hash=(seed,index)=>{let a=Math.imul(seed^Math.imul(index,2654435761),2246822519);a=Math.imul(a^(a>>>15),3266489917);return ((a^(a>>>16))>>>0)/4294967296};
function interp(a,b,u){return a.map((x,i)=>typeof x==='number'&&typeof b[i]==='number'?mix(x,b[i],u):u>=1?b[i]:x)}
function keys(list,t,linear=false){
 let i=0;while(i+1<list.length&&t>=list[i+1][0]-1e-7)i++;
 const a=list[i],b=list[i+1];if(!b)return a.slice(1);
 const u=clamp((t-a[0])/(b[0]-a[0]),0,1);
 return interp(a.slice(1),b.slice(1),linear?u:ease(u));
}
function motion(d,records,ms,options){
 const {seed=1,fps=12,manual={},reduced=false,ambient=true}=options;
 const fixed=t=>Math.floor(t*fps/1000+1e-7)*1000/fps;
 const t=fixed(ms),u=d.style,pose={...d.neutral},face=d.face;
 const calm=reduced||!ambient;
 let breath=calm||!u.breath?0:Math.sin(t*Math.PI*2/u.period)*u.breath;
 if(!calm&&face){
   const n=Math.floor(t/u.blinkPeriod),delta=t-n*u.blinkPeriod-570-u.blinkJitter*hash(seed,n+1);
   if(delta>=0&&delta<250)pose.eyes=[delta<66?.45:delta<168?0:.56,'idle'];
   const j=Math.floor(t/1600),g=ease(Math.min(1,(t%1600)/230));
   pose.pupils=[mix(hash(seed,j),hash(seed,j+1),g)*1.8-.9,hash(seed,j+6)*.6-.3];
 }
 if(manual.eyes&&manual.eyes!=='idle')pose.eyes=[1,manual.eyes];
 if(manual.mouth)pose.mouth=[manual.mouth];
 if(manual.brows)pose.brows=[0,manual.brows];
 if(manual.gaze)pose.pupils=manual.gaze;
 const drawClip=(r,at,exit)=>{
   const rate=r.clip.fps||fps;
   const dt=clamp(Math.floor((at-r.at)*rate/1000+1e-7)*1000/rate,0,r.clip.duration);
   if(r.clip.frames)for(const f of r.clip.frames){if(f.at>dt)break;pose.image=f.pose}
   if(r.clip.layers)pose.layers={...pose.layers,...r.clip.layers};
   if(r.clip.layer==='breath')breath=reduced?0:Math.sin(dt*Math.PI*2/u.period)*u.breath;
   for(const ch of r.clip.channels){
     if(!d.neutral[ch])continue;
     const v=keys(r.clip.keys[ch],dt,ch==='root');
     if(v.length===1&&ch==='eyes')v.push('idle');
     let alpha=exit??1;
     if(exit===undefined&&r.clip.blend>0&&records.tail.length)alpha=ease(clamp((at-r.at)/r.clip.blend,0,1));
     pose[ch]=alpha===1?v:interp(pose[ch],v,alpha);
   }
 };
 for(const r of records.tail)drawClip(r,r.cut,1-ease((ms-r.cut)/r.release));
 for(const r of records.active)drawClip(r,ms);
 if(reduced){
   for(const k of ['body','root','legs','armL','armR'])pose[k]=d.neutral[k];
   if(pose.eyes?.[1]==='idle')pose.eyes=[1,'idle'];
 }
 const weight=records.owners.legs?.name?0.08:1;
 pose.body=pose.body.slice();pose.body[0]+=breath*weight;
 return {pose,breath,t};
}
function arc([a,b,c,d]){
 let x=a[0],y=a[1],l=0;
 for(let i=1;i<=24;i++){
   const t=i/24,u=1-t,p=u*u*u,q=3*u*u*t,r=3*u*t*t,s=t*t*t;
   const xx=p*a[0]+q*b[0]+r*c[0]+s*d[0],yy=p*a[1]+q*b[1]+r*c[1]+s*d[1];
   l+=Math.sqrt((xx-x)**2+(yy-y)**2);x=xx;y=yy;
 }
 return l;
}
function makeHose(h,curve,tip,z){
 const len=arc(curve),ratio=len/h.rest;
 return {kind:'hose',curve,arc:len,ratio,width:h.width*(1+.30*Math.max(0,ratio-1)),ink:h.ink,z,tip};
}
function solve(d,records,ms,options={}){
 const {pose:p,breath,t}=motion(d,records,ms,options), {pose:lag}=motion(d,records,Math.max(0,ms-d.style.delay),options);
 const cal=options.calibration||{},xy=id=>cal[id]||d.nodes[id].xy;
 const parts=[],points={},tubes={},sockets={},constraints=[];
 const scaleY=p.body[0],scaleX=1/scaleY, lift=Math.max(0,p.root[0]);
 const torso=d.nodes.body?xy('body'):[0,0],baseY=p.body[1]-lift;
 // Pose-space translations of face nodes are children of the scaled torso.
 for(const [id,n] of Object.entries(d.nodes)){
   let [x,y]=xy(id);if(n.parent==='body'){x+=torso[0];y+=torso[1]}
   const follow=id==='body'||n.parent==='body';
   points[id]=follow?[x*scaleX,y*scaleY+baseY]:[x,y];
 }
 const delayed=clamp((lag.body[0]-scaleY)*65+(p.root[0]-lag.root[0])*.09,-11,11);
 const add=(id,at,z,angle=0,sx=scaleX,sy=scaleY,clip=null)=>{
   if(!d.assets[id])throw Error('assets.'+id);
   const a={kind:'sprite',id,at,angle,sx,sy,z,clip};parts.push(a);return a;
 };
 const setSocket=(key,at,angle=0,scale=1)=>{sockets[key]={x:at[0],y:at[1],angle,scale}};
 const {layers:L,face:F}=d;
 const plate=d.poses?.[p.image||d.idlePose];
 const hidden=new Set(plate?.hides||[]);
 if(plate){
   const pos=[plate.at[0]*scaleX,plate.at[1]*scaleY+baseY];
   add(plate.asset,pos,plate.z);
   for(const [k,pt] of Object.entries(plate.sockets||{}))setSocket(k,[pos[0]+pt[0]*scaleX,pos[1]+pt[1]*scaleY],0,scaleY);
   if(plate.full)return {parts,points,sockets,tubes,lift,sx:scaleX,sy:scaleY,frame:t,root:[0,0],constraints,face:{},owners:records.owners,rejection:records.rejection};
 }
 if(!hidden.has('body'))add(d.parts.body,points.body,L.body);
 let faceState={};
 if(d.parts.stem&&!hidden.has('body')){
 const stemAngle=(p.body[2]+delayed+breath*90)*rad;
 add(d.parts.stem,points.stem,L.stem,stemAngle);
 setSocket('head',points.stem,stemAngle,scaleY);
 }
 if(F){
 const [open,expr='idle']=p.eyes, closed=expr==='closed'||open<.12;
 for(const [i,s] of F.eyeParts.entries()){
   const key=i?'R':'L', eye=points['eye'+key],brow=points['brow'+key];
   const type=closed?'closed':expr;
   if(!hidden.has('eyes')){
   if(type==='idle'){
     const blank='eyes/blank_'+s,[w,h]=d.assets[blank].size;
     add(blank,eye,L.eye,0,scaleX,scaleY*open);
     const pupil=eye.map((v,k)=>v+(F.pupilOffset[k]+clamp(p.pupils[k],-1,1)*F.pupilTravel[k])*(k?scaleY*open:scaleX));
     if(!hidden.has('pupils'))add('eyes/pupil_'+s,pupil,L.pupil,0,scaleX,scaleY*open,[...eye,w*.438*scaleX,h*.445*scaleY*open]);
   }else add('eyes/'+type+'_'+s,[eye[0],eye[1]+(['closed','happy'].includes(type)?3:0)],L.eye,0,scaleX,scaleY*(closed?1:open));
   }
   brow[1]+=p.brows[0]+(closed?2:0);
   if(!hidden.has('brows'))add('brows/'+p.brows[1]+'_'+s,brow,L.brow);
 }
 const mouth='mouth/'+p.mouth[0];
 points.mouth[1]+=Math.max(0,(d.assets[mouth].size[1]-F.mouthBase)*.5)*scaleY;
 if(d.parts.nose){
   points.nose[1]+=delayed*.24;
   add(d.parts.nose,points.nose,L.nose);setSocket('nose',points.nose,0,scaleY);
 }
 if(!hidden.has('mouth')){add(mouth,points.mouth,L.mouth);setSocket('mouth',points.mouth,0,scaleY)}
 faceState={eyes:closed?'closed':expr,mouth:p.mouth[0],brows:p.brows[1]};
 }
 for(const [name,h] of Object.entries(d.hoses)){
   if(hidden.has(h.channel))continue;
   const side=h.side,P=points[h.base],leg=h.channel==='legs',z=p.layers?.[name]??h.z;
   let Q,B,C,key=h.tip;
   if(leg){
     const [tuck,spread,tilt]=p.legs,planted=lift<.0001;
     const target=options.plants?.[name]||d.contacts[name].point;
     const n=xy(h.end),base=d.nodes[h.end].xy;
     Q=[target[0]+n[0]-base[0]+(planted?0:side*spread),target[1]+n[1]-base[1]-d.contacts[name].sole[1]-lift-(planted?0:tuck)];
     const dx=Q[0]-P[0],dy=Q[1]-P[1],span=Math.hypot(dx,dy);
     const angle=rad*(d.assets[key].axis+(planted?0:side*tilt));
     const flex=Math.sqrt(Math.max(0,1-Math.pow(span/h.rest,2))),k=clamp(dy*.31,5,25);
     const bow=Math.min(h.flex*(.73+flex*.72),.38*span);
     B=[P[0]+dx*.34+side*bow,P[1]+dy*.30];C=[Q[0]-Math.cos(angle)*k,Q[1]-Math.sin(angle)*k];
     const v=d.contacts[name].sole[1],a=angle-Math.PI/2;
     points['sole'+(side===1?'R':'L')]=[Q[0]-v*Math.sin(a),Q[1]+v*Math.cos(a)];
   }else{
     let [phi,r,bend]=p[h.channel];
     const free=!records.owners[h.channel]&&!records.tail.length&&!options.reduced;
     if(free){phi+=breath*100;r+=breath*90}
     if(phi>=h.turn)key=h.up;
     const theta=phi*rad,dx=side*Math.sin(theta),dy=Math.cos(theta),nx=side*dy,ny=-Math.sin(theta);
     const max=h.rest*h.limit;
     r=clamp(r,1,max);
     Q=[P[0]+dx*r,P[1]+dy*r];
     // A single signed scalar controls both handles. Crossing zero straightens the arm.
     const flex=clamp((h.rest-r)/h.rest,0,1),v=Math.tan(rad*bend)*r*.345;
     const v1=v*(1+flex*.38);
     B=[P[0]+dx*r*.345-nx*v1,P[1]+dy*r*.345-ny*v1];
     C=[Q[0]-dx*r*.345-nx*v,Q[1]-dy*r*.345-ny*v];
   }
   const curve=[P,B,C,Q];let hose=makeHose(h,curve,key,z);
   if(!leg&&hose.ratio>h.limit){
     const f=h.limit/hose.ratio;for(const v of [B,C,Q])for(let j=0;j<2;j++)v[j]=P[j]+(v[j]-P[j])*f;
     hose=makeHose(h,curve,key,z);
   }
   if(hose.ratio>h.limit+1e-5){
     // Reject unreachable calibration before committing it, never split a joint.
     constraints.push(name);
   }
   const asset=d.assets[key],angle=Math.atan2(Q[1]-C[1],Q[0]-C[0])-asset.axis*rad;
   const rot=Math.atan2(Math.sin(angle),Math.cos(angle));
   points[h.end]=Q;tubes[name]=hose;parts.push(hose);
   const tip=add(key,Q,z+1,rot,1,1);
   hose.endAngle=rot;hose.endId=key;hose.planted=leg&&lift<.0001;
   setSocket(h.base,P,0,scaleY);setSocket(h.end,Q,rot,asset.drawScale);
 }
 for(const [k,target] of Object.entries(d.sockets)){
   if(!sockets[k]&&sockets[target])sockets[k]=sockets[target];
   if(!sockets[k]&&points[target]&&!hidden.size)setSocket(k,points[target]);
 }
 parts.sort((a,b)=>a.z-b.z);
 return {parts,points,sockets,tubes,lift,sx:scaleX,sy:scaleY,frame:t,root:[0,0],constraints,
   face:faceState,owners:records.owners,rejection:records.rejection};
}
function world(socket,transform){
 if(!socket)return null;
 const {x,y,scale,facing}=transform;
 return {x:x+scale*facing*socket.x,y:y+scale*socket.y,angle:facing===1?socket.angle:Math.PI-socket.angle,scale:scale*socket.scale,mirrored:facing===-1};
}
Object.assign(R,{solve,world});
})(globalThis.MAERuntime);

/* Canvas2D consumes solved draw calls only. */
((R)=>{
'use strict';
function tube(c,h){
 const [a,b,d,e]=h.curve;
 c.lineCap='round';c.lineJoin='round';
 const path=(width,color,offset)=>{
   c.beginPath();c.moveTo(a[0]+offset,a[1]+offset);
   c.bezierCurveTo(b[0]+offset,b[1]+offset,d[0]+offset,d[1]+offset,e[0]+offset,e[1]+offset);
   c.lineWidth=width;c.strokeStyle=color;c.stroke();
 };
 path(h.width,h.ink[0],0);path(h.width-6.6,h.ink[1],0);path(h.width*.14,h.ink[2],-1.8);
}
function item(c,dict,img,a){
 if(a.kind==='hose'){tube(c,a);return}
 const data=dict[a.id],[w,h]=data.size;
 c.save();
 try{
  if(a.clip){c.beginPath();c.ellipse(...a.clip,0,0,Math.PI*2);c.clip()}
  c.translate(...a.at);if(a.angle)c.rotate(a.angle);c.scale(a.sx,a.sy);
  c.drawImage(img,...data.rect,-data.pivot[0]*w,-data.pivot[1]*h,w,h);
 }finally{c.restore()}
}
function marks(c,p){
 c.save();
 c.lineWidth=1.75;c.strokeStyle='#ffe9a4';c.setLineDash([4,4]);
 for(const h of Object.values(p.tubes)){
   const [a,b,d,e]=h.curve;c.beginPath();c.moveTo(...a);c.bezierCurveTo(...b,...d,...e);c.stroke();
 }
 c.setLineDash([]);c.strokeStyle='#341c16';
 for(const {x,y} of Object.values(p.sockets)){
   c.fillStyle='#ffcb4d';c.beginPath();c.arc(x,y,4.6,0,Math.PI*2);c.fill();c.stroke();
 }
 c.lineWidth=2;c.beginPath();c.moveTo(-10,0);c.lineTo(10,0);c.moveTo(0,-10);c.lineTo(0,10);c.stroke();c.restore();
}
function draw(c,d,img,pose,tr,debug=false,staticOnly=false){
 c.save();
 try{
   c.translate(tr.x,tr.y);c.scale(tr.facing*tr.scale,tr.scale);
   const [w,h]=d.style.shadow,u=pose?Math.min(1,pose.lift/d.style.liftMax):0;
   c.fillStyle='rgba(46,16,10,'+(.33-u*.16)+')';c.beginPath();c.ellipse(0,3,w*(1-u*.29),h*(1-u*.25),0,0,2*Math.PI);c.fill();
   if(staticOnly){const f=d.emergency.height;const ww=f*img.width/img.height;c.drawImage(img,-ww*.5,-f,ww,f);return}
   for(const a of pose.parts)item(c,d.assets,img,a);
   if(debug)marks(c,pose);
 }finally{c.restore()}
}
Object.assign(R,{draw,item});
})(globalThis.MAERuntime);

/* Shared, lazy, ref-counted pages. Single atlas for this release. */
((R)=>{
'use strict';
const pages=new Map();
function acquire(d,urls,forceMissing){
 const k=d.id+'@'+d.revision+(forceMissing?':offline':'');
 let p=pages.get(k);
 if(!p){
   p={count:0,closed:false,img:null};pages.set(k,p);
   const load=async(file)=>{
     if(p.closed)return null;
     const img=p.img=new Image();img.decoding='async';
     img.src=urls?.[file]||file;
     try{await img.decode();return p.closed?null:img}catch{return null}
   };
   p.ready=(async()=>{
     const a=d.atlases[0];
     const image=forceMissing?null:await load(a.file);
     if(image&&image.naturalWidth===a.width&&image.naturalHeight===a.height)return {image,status:'ready'};
     const still=d.emergency?.file&&!p.closed?await load(d.emergency.file):null;
     return {image:still,status:p.closed?'destroyed':still?'degraded':'failed'};
   })();
 }
 p.count++;let released=false;
 return {ready:p.ready,release(){
   if(released)return;released=true;
   if(--p.count===0){p.closed=true;pages.delete(k);p.img?.removeAttribute('src');p.img=null}
 }};
}
R.acquire=acquire;
R.pages=()=>[...pages].map(([key,v])=>({key,users:v.count}));
})(globalThis.MAERuntime);

/* MAE public stage. Only this layer owns the browser clock and scheduling. */
((scope,R)=>{
'use strict';
const packages=new Map(),shared=new Map(),isNum=Number.isFinite;
function define(spec){
 const data=R.validate(structuredClone(spec));
 if(packages.has(data.id))throw Error('Duplicate package '+data.id);
 packages.set(data.id,data);return data.id;
}
function registerClip(k,c){
 if(typeof k!=='string'||!k||shared.has(k))throw Error('Duplicate/invalid clip '+k);
 R.validateClip(c,k);shared.set(k,structuredClone(c));
}
function createStage(canvas,options={}){
 const ctx=canvas.getContext('2d'),clock=R.makeClock(options.clock??(()=>performance.now()));
 const actors=new Set(),events=new Map(),timings=[],drawTimes=[];
 let seq=0,removed=false,dirty=true,hidden=false,inView=true,manualHidden=false,frame=0;
 let fps=options.fps===24?24:12,seed=Number.isInteger(options.seed)?options.seed:1;
 let reduced=!!options.reducedMotion,loop=0,pass=0,marks=false,ratio=1;
 let quality=options.quality||'auto',width=canvas.width,height=canvas.height;
 let failures=0,rendering=false,forced=false,autoLow=false;
 const canDraw=()=>!removed&&!hidden&&!manualHidden&&inView;
 const emit=(type,e)=>{if(!removed)for(const f of [...(events.get(type)||[])]){try{f(e)}catch{ /* Isolate subscriber errors. */ }}};
 function fail(a,err){failures++;a.core.fail();a.pose=null;a.status='failed';emit('error',{serial:a.serial,reason:String(err.message||err)})}
 function need(){
   dirty=true;
   if(!options.manual&&canDraw()&&!frame&&!rendering)frame=requestAnimationFrame(tick);
 }
 function resetSchedule(){cancelAnimationFrame(frame);frame=0;need()}
 function refreshHidden(){
   hidden=document.hidden;
   clock.seek(clock.time);
   resetSchedule();
 }
 const observer=typeof IntersectionObserver==='function'&&!options.manual?new IntersectionObserver(([e])=>{inView=e.isIntersecting;refreshHidden()}):null;
 if(observer)observer.observe(canvas);
 if(!options.manual){hidden=document.hidden;document.addEventListener('visibilitychange',refreshHidden)}
 function size(w,h,dpr=1){
   if(removed||![w,h,dpr].every(v=>isNum(v)&&v>0))return false;
   width=w;height=h;ratio=Math.min(quality==='low'||autoLow?1.5:2,dpr);
   canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);need();return true;
 }
 const transformOK=t=>isNum(t.x)&&isNum(t.y)&&isNum(t.scale)&&t.scale>0&&[-1,1].includes(t.facing);
 function evaluate(a,t){
   return R.solve(a.d,a.core.sample(t),t,{fps:a.fps||fps,seed:seed+a.offset,manual:a.manual,ambient:a.ambient,reduced,calibration:a.calibration,plants:a.plants});
 }
 function add(id,opt={}){
   if(removed)return null;
   const d=packages.get(id);if(!d)throw new Error('Unknown package '+id);
   const tr={x:opt.x??width/2,y:opt.y??height,scale:opt.scale??1,facing:opt.facing??1};
   if(!transformOK(tr))throw new Error('Invalid transform');
   const a={d,tr,serial:++seq,fps:[12,24].includes(opt.fps)?opt.fps:0,offset:opt.seedOffset??0,manual:{},ambient:opt.ambient!==false,calibration:{},plants:{},
     pose:null,dead:false,status:'loading',img:null,resource:R.acquire(d,options.urls,!!opt.missing)};
   a.core=R.performer(d,shared,()=>clock.time,e=>{if(!a.dead)emit(e.type,{...e,serial:a.serial})});
   actors.add(a);
   const ready=a.resource.ready.then(r=>{
     if(removed||a.dead)return 'destroyed';
     a.img=r.image;a.status=r.status;need();return r.status;
   });
   function safe(){return !removed&&!a.dead}
   function request(k,o){
     if(!safe())return R.reject('destroyed');
     if(a.status!=='ready')return R.reject('not-ready');
     const h=a.core.play(k,o);need();if(h.accepted)for(const k of ['stop','cancel']){const finish=h[k];h[k]=()=>{const ok=finish();if(ok)need();return ok}}return h;
   }
   function remove(){
     if(a.dead)return false;
     a.dead=true;a.core.remove();actors.delete(a);a.resource.release();a.resource=a.img=a.pose=null;a.status='destroyed';if(!rendering&&canDraw())paint();else need();return true;
   }
   function move(patch){
     if(!safe())return false;
     const t={...a.tr,...patch};if(!transformOK(t))return false;
     a.tr=t;need();return true;
   }
   function setPose(patch){
     if(!safe()||!d.face||!patch||typeof patch!=='object')return false;
     const channels=a.core.sample(clock.time).owners;
     for(const [key,value] of Object.entries(patch)){
       if(!['eyes','brows','mouth'].includes(key)||value!=null&&!d.face[key].includes(value)||channels[key])return false;
     }
     Object.assign(a.manual,patch);need();return true;
   }
   function calibrate(patch){
     if(!safe()||!patch)return false;
     const prev=a.calibration,next={...prev};
     for(const [k,v] of Object.entries(patch)){
       if(k==='ground'||!d.nodes[k]||!Array.isArray(v)||v.length!==2||!v.every((n,i)=>isNum(n)&&Math.abs(n-d.nodes[k].xy[i])<=6))return false;
       next[k]=v.slice();
     }
     a.calibration=next;
     if(evaluate(a,clock.time).constraints.length){a.calibration=prev;return false}
     need();return true;
   }
   const api={ready,play:request,remove,setTransform:move,setPose,previewCalibration:calibrate,
     exportCalibration:()=>safe()?structuredClone({id:d.id,schemaVersion:d.schemaVersion,revision:d.revision,nodes:Object.fromEntries(Object.entries(d.nodes).map(([k,n])=>[k,{...n,xy:a.calibration[k]||n.xy}]))}):null,
     sequence(entries){if(!safe()||a.status!=='ready')return false;const ok=a.core.sequence(entries);if(ok)need();return ok},
     supports:k=>safe()&&a.core.supports(k),
     lookAt(x,y){
       if(!safe()||x!==null&&a.core.sample(clock.time).owners.pupils)return false;
       if(x===null)a.manual.gaze=null;
       else if(isNum(x)&&isNum(y)){
         const r=d.reference;
         a.manual.gaze=[(x-a.tr.x)*a.tr.facing/(r.width*a.tr.scale*.45),(y-a.tr.y+r.height*.58*a.tr.scale)/(r.height*a.tr.scale*.45)];
       }else return false;
       need();return true;
     },
     socket(k){if(!safe()||a.status!=='ready')return null;return R.world(evaluate(a,clock.time).sockets[k],a.tr)},
     stop(ch){if(!safe())return false;const ok=a.core.stop(ch);need();return ok},
     stopAll(){if(!safe())return false;a.core.stopAll();need();return true},
     setAmbient(v){if(!safe())return false;a.ambient=!!v;need();return true},
     get status(){return a.status}
   };
   return Object.freeze(api);
 }
 function paint(){
   if(!canDraw())return;
   const start=performance.now();
   ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,canvas.width,canvas.height);
   ctx.setTransform(canvas.width/width,0,0,canvas.height/height,0,0);
   ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality=quality==='low'||autoLow?'low':'medium';
   for(const a of actors){
     if(!a.img||a.dead||a.status==='failed')continue;
     const radius=Math.max(a.d.reference.width,a.d.reference.height)*a.tr.scale*1.6;
     if(a.tr.x+radius<0||a.tr.x-radius>width||a.tr.y+radius<0||a.tr.y-radius>height)continue;
     try{
       if(forced){forced=false;throw Error('test-fault')}
       a.pose=a.status==='ready'?evaluate(a,clock.time):null;
       R.draw(ctx,a.d,a.img,a.pose,a.tr,marks,a.status==='degraded');
     }catch(err){fail(a,err)}
   }
   dirty=false;timings.push(performance.now()-start);if(timings.length>600)timings.shift();
 }
 function advance(){
   const before=clock.time,res=clock.tick();let t=res.time;
   const wrap=loop&&t>=loop;
   if(wrap){pass+=Math.floor(t/loop);clock.seek(t%loop);t=clock.time}
   for(const a of actors){
     if(a.status!=='ready')continue;
     if(wrap){a.core.advance(loop,res.gap);a.core.replay()}
     a.core.advance(t,res.gap);
   }
   const hz=Array.from(actors).some(a=>a.fps===24)?24:fps;
   if(wrap||Math.floor(t*hz/1000+1e-7)!==Math.floor(before*hz/1000+1e-7))dirty=true;
 }
 function tick(){
   frame=0;if(!canDraw())return;
   rendering=true;
   try{
     if(!clock.paused)advance();
     if(dirty){
       if(quality==='auto'&&!autoLow&&ratio>1.5&&timings.length>=60&&timings.slice(-60).filter(n=>n>8).length>=12){
         autoLow=true;size(width,height,1.5);
       }
       paint();
     }
     if(!clock.paused){
       const now=performance.now();drawTimes.push(now);
       while(drawTimes.length>1&&now-drawTimes[0]>1000)drawTimes.shift();
     }
     emit('frame',{time:clock.time,pass,paused:clock.paused});
   }finally{rendering=false;if(!removed&&!options.manual&&canDraw()&&(!clock.paused||dirty)&&!frame)frame=requestAnimationFrame(tick)}
 }
 function seek(ms){
   if(removed||!clock.seek(ms))return false;
   for(const a of actors)a.core.advance(ms,true);
   need();return true;
 }
 function snapshot(){
   const list=[...actors].map(a=>{
     const s=a.core.sample(clock.time);
     return {id:a.d.id,serial:a.serial,fps:a.fps||fps,status:a.status,transform:a.tr,pose:a.status==='ready'?evaluate(a,clock.time):null,owners:s.owners,rejection:s.rejection};
   });
   return structuredClone({time:clock.time,rate:clock.rate,pass,actors:list,seed,fps,paused:clock.paused,reduced,marks,quality,destroyed:removed,failures});
 }
 function stats(){
   const s=timings.slice().sort((a,b)=>a-b);
   return {frames:drawTimes.length>1&&!clock.paused?(drawTimes.length-1)*1000/Math.max(1,drawTimes.at(-1)-drawTimes[0]):0,
     median:s[Math.floor(s.length/2)]||0,p95:s[Math.floor(s.length*.95)]||0,samples:s.length,quality,autoLow,dpr:ratio,count:actors.size,failures,resources:R.pages()};
 }
 function destroy(){
   if(removed)return;
   removed=true;cancelAnimationFrame(frame);frame=0;
   observer?.disconnect();document.removeEventListener('visibilitychange',refreshHidden);
   for(const a of actors){a.dead=true;a.core.remove();a.resource.release();a.resource=a.pose=a.img=null;a.status='destroyed'}
   actors.clear();events.clear();timings.length=drawTimes.length=0;
   ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,canvas.width,canvas.height);
 }
 const api={add,resize:size,snapshot,stats,destroy,seek,
   on(k,fn){if(removed||typeof fn!=='function')return false;if(!events.has(k))events.set(k,new Set());events.get(k).add(fn);return true},
   off(k,fn){return !!events.get(k)?.delete(fn)},
   pause(){if(removed)return false;clock.pause();drawTimes.length=0;need();return true},
   resume(){if(removed)return false;clock.resume();need();return true},
   replay(){if(removed)return false;clock.seek(0);for(const a of actors)a.core.replay();pass=0;need();return true},
   render(){if(!canDraw())return false;paint();return true},
   update(){if(removed)return false;tick();return true},
   step(n=1,hz=fps){if(removed||![12,24,60].includes(hz))return false;clock.pause();return seek(Math.max(0,(Math.floor(clock.time*hz/1000+1e-7)+n)*1000/hz))},
   setLoop(ms){if(removed||!isNum(ms)||ms<0)return false;loop=ms;return true},
   setRate:v=>!removed&&clock.setRate(v),
   setSeed(n){if(removed||!Number.isInteger(n))return false;seed=n;need();return true},
   setFPS(n){if(removed||![12,24].includes(n))return false;fps=n;need();return true},
   setReducedMotion(v){if(removed)return false;reduced=!!v;need();return true},
   setGuides(v){if(removed)return false;marks=!!v;need();return true},
   setHidden(v){if(removed)return false;manualHidden=!!v;refreshHidden();return true},
   setQuality(v){if(removed||!['auto','normal','low'].includes(v))return false;quality=v;autoLow=false;return size(width,height,options.dpr||devicePixelRatio||1)},
   testFault(){if(removed||!options.diagnostics)return false;forced=true;need();return true}
 };
 need();return Object.freeze(api);
}
scope.MAE=Object.freeze({define,registerClip,createStage,version:'3.7.0-2B'});
})(globalThis,globalThis.MAERuntime);

globalThis.MAEPackage={"id":"felfool","schemaVersion":1,"revision":"3.7.0-2B","reference":{"width":380,"height":555},"ground":[187,535],"nodes":{"body":{"parent":"ground","xy":[-7.79297,-183.88712],"part":"split"},"stem":{"parent":"body","xy":[26.56629,-250.56168],"part":"split"},"eyeL":{"parent":"body","xy":[-47.20703,-146.11288],"part":"split"},"eyeR":{"parent":"body","xy":[22.79297,-146.11288],"part":"split"},"browL":{"parent":"body","xy":[-47.20703,-198.11288],"part":"split"},"browR":{"parent":"body","xy":[28.79297,-196.11288],"part":"split"},"nose":{"parent":"body","xy":[-31.20703,-105.11288],"part":"split"},"mouth":{"parent":"body","xy":[-3.20703,-81.11288],"part":"split"},"shoulderL":{"parent":"body","xy":[-68.20703,-80.11288],"part":"split"},"shoulderR":{"parent":"body","xy":[92.79297,-75.11288],"part":"split"},"wristL":{"parent":"ground","xy":[-127,-195],"part":"split"},"wristR":{"parent":"ground","xy":[126,-188],"part":"split"},"hipL":{"parent":"body","xy":[-56.20703,65.88712],"part":"split"},"hipR":{"parent":"body","xy":[33.79297,41.88712],"part":"split"},"ankleL":{"parent":"ground","xy":[-68,-63.99],"part":"split"},"ankleR":{"parent":"ground","xy":[45,-66.36],"part":"split"},"ground":{"parent":null,"xy":[0,0],"part":"split"}},"assets":{"body/torso":{"rect":[4,4,451,781],"pivot":[0.42129,0.73624],"axis":0,"drawScale":0.45898,"size":[207,337],"level":"split","status":"source"},"body/stem":{"rect":[401,793,422,294],"pivot":[0.53318,0.64626],"axis":0,"drawScale":0.41232,"size":[174,120],"level":"split","status":"source"},"body/nose":{"rect":[937,2083,181,133],"pivot":[0.5,0.5],"axis":0,"drawScale":0.1989,"size":[36,26],"level":"split","status":"source"},"mouth/smile":{"rect":[414,2083,397,142],"pivot":[0.5,0.5],"axis":0,"drawScale":0.25693,"size":[102,36.48363],"level":"split","status":"source"},"mouth/grin":{"rect":[390,1382,419,242],"pivot":[0.5,0.5],"axis":0,"drawScale":0.24582,"size":[103,59.48926],"level":"split","status":"source"},"mouth/laugh":{"rect":[4,793,389,305],"pivot":[0.5,0.5],"axis":0,"drawScale":0.27763,"size":[108,84.67866],"level":"split","status":"source"},"mouth/sly":{"rect":[4,1106,413,268],"pivot":[0.5,0.5],"axis":0,"drawScale":0.25182,"size":[104,67.48668],"level":"split","status":"source"},"mouth/angry":{"rect":[543,1639,426,210],"pivot":[0.5,0.5],"axis":0,"drawScale":0.24178,"size":[103,50.77465],"level":"split","status":"source"},"mouth/shout":{"rect":[463,4,361,404],"pivot":[0.5,0.5],"axis":0,"drawScale":0.23546,"size":[85,95.12465],"level":"split","status":"source"},"mouth/shock":{"rect":[832,4,205,335],"pivot":[0.5,0.5],"axis":0,"drawScale":0.22927,"size":[47,76.80488],"level":"split","status":"source"},"mouth/sad":{"rect":[4,2083,402,148],"pivot":[0.5,0.5],"axis":0,"drawScale":0.23881,"size":[96,35.34328],"level":"split","status":"source"},"mouth/fear":{"rect":[4,1878,419,197],"pivot":[0.5,0.5],"axis":0,"drawScale":0.24105,"size":[101,47.48687],"level":"split","status":"source"},"mouth/pucker":{"rect":[977,1639,223,209],"pivot":[0.5,0.5],"axis":0,"drawScale":0.17937,"size":[40,37.48879],"level":"split","status":"source"},"mouth/talk_small":{"rect":[4,1382,378,249],"pivot":[0.5,0.5],"axis":0,"drawScale":0.2672,"size":[101,66.53175],"level":"split","status":"source"},"mouth/talk_wide":{"rect":[831,793,441,277],"pivot":[0.5,0.5],"axis":0,"drawScale":0.24717,"size":[109,68.46485],"level":"split","status":"source"},"eyes/blank_left":{"rect":[992,1382,167,231],"pivot":[0.5,0.5],"axis":0,"drawScale":0.24551,"size":[41,70],"level":"split","status":"source"},"eyes/pupil_left":{"rect":[1236,4,78,136],"pivot":[0.5,0.5],"axis":0,"drawScale":0.25231,"size":[19.68,39.9],"level":"split","status":"source"},"eyes/closed_left":{"rect":[4,2598,194,53],"pivot":[0.5,0.5],"axis":0,"drawScale":0.24699,"size":[47.91566,13.09036],"level":"split","status":"source"},"eyes/happy_left":{"rect":[715,2493,190,71],"pivot":[0.5,0.5],"axis":0,"drawScale":0.24699,"size":[46.92771,17.53614],"level":"split","status":"source"},"eyes/wide_left":{"rect":[615,1106,171,253],"pivot":[0.5,0.5],"axis":0,"drawScale":0.26675,"size":[45.61373,67.48699],"level":"split","status":"source"},"eyes/angry_left":{"rect":[431,1878,210,174],"pivot":[0.5,0.5],"axis":0,"drawScale":0.25934,"size":[54.46084,45.1247],"level":"split","status":"source"},"eyes/fear_left":{"rect":[1045,4,183,259],"pivot":[0.5,0.5],"axis":0,"drawScale":0.25934,"size":[47.45873,67.16837],"level":"split","status":"source"},"eyes/sad_left":{"rect":[973,1106,181,234],"pivot":[0.5,0.5],"axis":0,"drawScale":0.25687,"size":[46.49301,60.10699],"level":"split","status":"source"},"eyes/sly_left":{"rect":[583,2374,199,107],"pivot":[0.5,0.5],"axis":0,"drawScale":0.2544,"size":[50.62512,27.22054],"level":"split","status":"source"},"eyes/confused_left":{"rect":[4,1639,168,231],"pivot":[0.5,0.5],"axis":0,"drawScale":0.24699,"size":[41.49398,57.05422],"level":"split","status":"source"},"brows/idle_left":{"rect":[157,2493,173,75],"pivot":[0.5,0.5],"axis":0,"drawScale":0.19653,"size":[34,14.73988],"level":"split","status":"source"},"brows/happy_left":{"rect":[4,2493,145,97],"pivot":[0.5,0.5],"axis":0,"drawScale":0.23448,"size":[34,22.74483],"level":"split","status":"source"},"brows/angry_left":{"rect":[733,2239,216,120],"pivot":[0.5,0.5],"axis":0,"drawScale":0.17315,"size":[37.4,20.77778],"level":"split","status":"source"},"brows/shock_left":{"rect":[4,2239,140,127],"pivot":[0.5,0.5],"axis":0,"drawScale":0.24286,"size":[34,30.84286],"level":"split","status":"source"},"brows/fear_left":{"rect":[957,2239,197,118],"pivot":[0.5,0.5],"axis":0,"drawScale":0.17259,"size":[34,20.36548],"level":"split","status":"source"},"brows/sly_left":{"rect":[790,2374,190,107],"pivot":[0.5,0.5],"axis":0,"drawScale":0.17895,"size":[34,19.14737],"level":"split","status":"source"},"brows/sad_left":{"rect":[1126,2083,173,130],"pivot":[0.5,0.5],"axis":0,"drawScale":0.19653,"size":[34,25.54913],"level":"split","status":"source"},"brows/sleepy_left":{"rect":[212,2374,178,109],"pivot":[0.5,0.5],"axis":0,"drawScale":0.19101,"size":[34,20.82022],"level":"split","status":"source"},"eyes/blank_right":{"rect":[817,1382,167,232],"pivot":[0.5,0.5],"axis":0,"drawScale":0.29341,"size":[49,76],"level":"split","status":"source"},"eyes/pupil_right":{"rect":[1208,1639,80,136],"pivot":[0.5,0.5],"axis":0,"drawScale":0.294,"size":[23.52,43.32],"level":"split","status":"source"},"eyes/closed_right":{"rect":[206,2598,196,53],"pivot":[0.5,0.5],"axis":0,"drawScale":0.29341,"size":[57.50898,15.5509],"level":"split","status":"source"},"eyes/happy_right":{"rect":[520,2493,187,72],"pivot":[0.5,0.5],"axis":0,"drawScale":0.29341,"size":[54.86826,21.12575],"level":"split","status":"source"},"eyes/wide_right":{"rect":[794,1106,171,252],"pivot":[0.5,0.5],"axis":0,"drawScale":0.31689,"size":[54.18754,79.85533],"level":"split","status":"source"},"eyes/angry_right":{"rect":[649,1878,210,174],"pivot":[0.5,0.5],"axis":0,"drawScale":0.30808,"size":[64.6976,53.60659],"level":"split","status":"source"},"eyes/fear_right":{"rect":[425,1106,182,259],"pivot":[0.5,0.5],"axis":0,"drawScale":0.30808,"size":[56.07126,79.79371],"level":"split","status":"source"},"eyes/sad_right":{"rect":[354,1639,181,217],"pivot":[0.5,0.5],"axis":0,"drawScale":0.30515,"size":[55.2321,66.21749],"level":"split","status":"source"},"eyes/sly_right":{"rect":[4,2374,200,111],"pivot":[0.5,0.5],"axis":0,"drawScale":0.30222,"size":[60.44311,33.54593],"level":"split","status":"source"},"eyes/confused_right":{"rect":[180,1639,166,231],"pivot":[0.5,0.5],"axis":0,"drawScale":0.29341,"size":[48.70659,67.77844],"level":"split","status":"source"},"brows/idle_right":{"rect":[338,2493,174,75],"pivot":[0.5,0.5],"axis":0,"drawScale":0.22414,"size":[39,16.81034],"level":"split","status":"source"},"brows/happy_right":{"rect":[1136,2374,145,98],"pivot":[0.5,0.5],"axis":0,"drawScale":0.26897,"size":[39,26.35862],"level":"split","status":"source"},"brows/angry_right":{"rect":[509,2239,216,121],"pivot":[0.5,0.5],"axis":0,"drawScale":0.19861,"size":[42.9,24.03194],"level":"split","status":"source"},"brows/shock_right":{"rect":[152,2239,140,126],"pivot":[0.5,0.5],"axis":0,"drawScale":0.27857,"size":[39,35.1],"level":"split","status":"source"},"brows/fear_right":{"rect":[300,2239,201,125],"pivot":[0.5,0.5],"axis":0,"drawScale":0.19403,"size":[39,24.25373],"level":"split","status":"source"},"brows/sly_right":{"rect":[913,2493,211,70],"pivot":[0.5,0.5],"axis":0,"drawScale":0.18483,"size":[39,12.93839],"level":"split","status":"source"},"brows/sad_right":{"rect":[1027,1878,201,145],"pivot":[0.5,0.5],"axis":0,"drawScale":0.19403,"size":[39,28.13433],"level":"split","status":"source"},"brows/sleepy_right":{"rect":[398,2374,177,109],"pivot":[0.5,0.5],"axis":0,"drawScale":0.22034,"size":[39,24.01695],"level":"split","status":"source"},"gloves/idle_left":{"rect":[819,2083,110,140],"pivot":[0.45454545454545453,0.12142857142857143],"axis":99,"drawScale":0.74,"size":[81.4,103.6],"level":"split","status":"trimmed-copy"},"gloves/idle_right":{"rect":[1167,1382,110,144],"pivot":[0.5636363636363636,0.1388888888888889],"axis":81,"drawScale":0.74,"size":[81.4,106.56],"level":"split","status":"trimmed-copy"},"gloves/wave":{"rect":[1162,1106,152,154],"pivot":[0.6513157894736842,0.8571428571428571],"axis":-120,"drawScale":0.66,"size":[100.32,101.64],"level":"split","status":"trimmed-copy"},"gloves/raised_right":{"rect":[867,1878,152,154],"pivot":[0.34868421052631576,0.8571428571428571],"axis":-60,"drawScale":0.66,"size":[100.32,101.64],"level":"split","status":"mirrored-trimmed-wave"},"shoes/idle_left":{"rect":[988,2374,140,104],"pivot":[0.6892857142857143,0.18269230769230768],"axis":90,"drawScale":0.79,"size":[110.6,82.16],"level":"split","status":"trimmed-copy"},"shoes/idle_right":{"rect":[1162,2239,138,108],"pivot":[0.3094202898550725,0.19444444444444445],"axis":90,"drawScale":0.79,"size":[109.02,85.32],"level":"split","status":"trimmed-copy"}},"hoses":{"armL":{"side":-1,"channel":"armL","base":"shoulderL","end":"wristL","tip":"gloves/idle_left","up":"gloves/wave","turn":87,"rest":130,"width":22,"limit":1.2,"ink":["#1b1512","#3a3431","#4a4540"],"z":60},"legL":{"side":-1,"channel":"legs","base":"hipL","end":"ankleL","tip":"shoes/idle_left","rest":68,"width":25,"limit":1.2,"ink":["#1b1512","#3a3431","#4a4540"],"z":5,"flex":11},"armR":{"side":1,"channel":"armR","base":"shoulderR","end":"wristR","tip":"gloves/idle_right","up":"gloves/raised_right","turn":87,"rest":130,"width":22,"limit":1.2,"ink":["#1b1512","#3a3431","#4a4540"],"z":60},"legR":{"side":1,"channel":"legs","base":"hipR","end":"ankleR","tip":"shoes/idle_right","rest":86,"width":25,"limit":1.2,"ink":["#1b1512","#3a3431","#4a4540"],"z":5,"flex":22}},"sockets":{"head":"stem","mouth":"mouth","nose":"nose","handL":"wristL","footL":"ankleL","shoulderL":"shoulderL","hipL":"hipL","soleL":"soleL","handR":"wristR","footR":"ankleR","shoulderR":"shoulderR","hipR":"hipR","soleR":"soleR"},"contacts":{"legL":{"point":[-68,0],"sole":[0,63.99]},"legR":{"point":[45,0],"sole":[0,66.36]}},"neutral":{"armL":[36.5,85,-26],"armR":[30,83,-24],"body":[1,0,0],"root":[0],"legs":[0,0,0],"pupils":[0,0],"eyes":[1,"idle"],"brows":[0,"idle"],"mouth":["smile"]},"layers":{"body":20,"stem":23,"eye":30,"pupil":32,"brow":34,"nose":38,"mouth":36},"parts":{"body":"body/torso","stem":"body/stem","nose":"body/nose"},"face":{"eyes":["idle","closed","happy","wide","angry","fear","sad","sly","confused"],"brows":["idle","happy","angry","shock","fear","sly","sad","sleepy"],"mouth":["smile","grin","laugh","sly","angry","shout","shock","sad","fear","pucker","talk_small","talk_wide"],"presets":{"idle":{"label":"طبيعي","eyes":"idle","mouth":"smile","brows":"idle"},"joy":{"label":"فرح","eyes":"happy","mouth":"grin","brows":"happy"},"laugh":{"label":"ضحك","eyes":"happy","mouth":"laugh","brows":"happy"},"angry":{"label":"غضب","eyes":"angry","mouth":"angry","brows":"angry"},"shock":{"label":"صدمة","eyes":"wide","mouth":"shock","brows":"shock"},"fear":{"label":"توتر","eyes":"fear","mouth":"fear","brows":"fear"},"sly":{"label":"مكر","eyes":"sly","mouth":"sly","brows":"sly"},"sad":{"label":"حزن","eyes":"sad","mouth":"sad","brows":"sad"},"sleep":{"label":"نعاس","eyes":"closed","mouth":"pucker","brows":"sleepy"}},"eyeParts":["left","right"],"pupilOffset":[3,4],"pupilTravel":[6,9],"mouthBase":35},"style":{"breath":0.012,"period":3000,"delay":85,"blinkPeriod":3000,"blinkJitter":1300,"shadow":[148,13],"liftMax":105},"capabilities":["armL","armR","plantFeet","freePupils","eyelids","expressions","breath"],"fallback":{},"clips":{"idle":{"duration":4000,"priority":10,"channels":[],"needs":[],"keys":{},"markers":[],"locks":[],"blend":110},"breath":{"duration":3000,"priority":10,"channels":[],"needs":["breath"],"keys":{},"markers":[],"locks":[],"blend":110,"layer":"breath"},"blink":{"duration":250,"priority":10,"channels":["eyes"],"needs":["eyelids"],"keys":{"eyes":[[0,1],[83.33333333333333,0],[166.66666666666666,0.48],[250,1]]},"markers":[],"locks":[],"blend":110},"look":{"duration":2000,"priority":10,"channels":["pupils"],"needs":["freePupils"],"keys":{"pupils":[[0,0,0],[333.3333333333333,-1,-0.22],[833.3333333333334,-1,-0.22],[1166.6666666666667,1,0.08],[1583.3333333333333,1,0.08],[1833.3333333333333,0,0],[2000,0,0]]},"markers":[],"locks":[],"blend":110},"wave":{"duration":3000,"priority":40,"channels":["armL"],"needs":["armL"],"keys":{"armL":[[0,36.5,85,-26],[333.3333333333333,20,78,-19],[500,83,109,0],[666.6666666666666,117,124,14],[833.3333333333334,130,138,10],[1166.6666666666667,146,106,39],[1500,128,141,6],[1833.3333333333333,145,113,36],[2083.3333333333335,129,127,16],[2250,106,112,8],[2416.6666666666665,65,99,0],[2583.3333333333335,28,84,-22],[2750,40,83,-25],[3000,36.5,85,-26]]},"markers":[],"locks":[[333.3333333333333,583.3333333333334]],"blend":110},"jump":{"duration":1500,"priority":40,"channels":["body","root","legs","armL","armR"],"needs":["armL","armR","plantFeet"],"keys":{"body":[[0,1,0,0],[250,0.865,4,-8],[333.3333333333333,1.074,-2,5],[416.6666666666667,1.06,0,2],[625,0.963,0,-5],[750,1,0,-2],[916.6666666666666,1.052,0,5],[1000,0.84,4,13],[1166.6666666666667,1.047,0,-6],[1333.3333333333333,0.986,0,2],[1500,1,0,0]],"root":[[0,0],[333.3333333333333,0],[416.6666666666667,52],[500,86],[583.3333333333334,102],[625,105],[666.6666666666666,102],[750,86],[833.3333333333334,52],[916.6666666666666,0],[1500,0]],"legs":[[0,0,0,0],[333.3333333333333,0,0,0],[416.6666666666667,3,4,6],[625,14,22,19],[750,10,15,11],[916.6666666666666,0,0,0],[1500,0,0,0]],"armL":[[0,36.5,85,-26],[250,18,80,-16],[333.3333333333333,54,95,0],[416.6666666666667,96,114,14],[625,130,125,29],[750,121,124,20],[916.6666666666666,80,106,0],[1000,57,90,-14],[1166.6666666666667,26,83,-20],[1333.3333333333333,39,84,-26],[1500,36.5,85,-26]],"armR":[[0,30,83,-24],[250,15,80,-16],[333.3333333333333,51,95,0],[416.6666666666667,93,114,14],[625,127,125,29],[750,118,124,20],[916.6666666666666,77,106,0],[1000,54,90,-14],[1166.6666666666667,23,83,-20],[1333.3333333333333,36,84,-26],[1500,30,83,-24]]},"markers":[{"at":333.3333333333333,"type":"takeoff"},{"at":916.6666666666666,"type":"land"}],"locks":[[250,1083.3333333333333]],"blend":110},"surprise":{"duration":1500,"priority":60,"channels":["body","armL","armR","eyes","brows","mouth"],"needs":["expressions","armL","armR"],"keys":{"body":[[0,1,0,0],[166.66666666666666,0.936,1,-5],[250,1.066,0,13],[416.6666666666667,1.04,0,-7],[583.3333333333334,1.02,0,4],[916.6666666666666,1.026,0,0],[1166.6666666666667,0.948,1,-5],[1333.3333333333333,1.015,0,3],[1500,1,0,0]],"armL":[[0,36.5,85,-26],[166.66666666666666,21,77,-19],[250,88,104,0],[333.3333333333333,123,122,27],[416.6666666666667,132,122,30],[583.3333333333334,123,109,26],[833.3333333333334,125,112,28],[1000,117,109,22],[1083.3333333333333,89,109,0],[1250,25,83,-24],[1333.3333333333333,36,82,-22],[1500,36.5,85,-26]],"armR":[[0,30,83,-24],[166.66666666666666,25,77,-19],[250,92,104,0],[333.3333333333333,127,122,27],[416.6666666666667,136,122,30],[583.3333333333334,127,109,26],[833.3333333333334,129,112,28],[1000,121,109,22],[1083.3333333333333,93,109,0],[1250,29,83,-24],[1333.3333333333333,40,82,-22],[1500,30,83,-24]],"eyes":[[0,1,"idle"],[166.66666666666666,0,"idle"],[250,1,"wide"],[1000,1,"wide"],[1166.6666666666667,0,"wide"],[1250,0.7,"idle"],[1333.3333333333333,1,"idle"],[1500,1,"idle"]],"brows":[[0,0,"idle"],[166.66666666666666,4,"idle"],[250,-6,"shock"],[416.6666666666667,-3,"shock"],[1083.3333333333333,-2,"shock"],[1166.6666666666667,4,"idle"],[1500,0,"idle"]],"mouth":[[0,"smile"],[166.66666666666666,"pucker"],[250,"shock"],[1083.3333333333333,"shock"],[1166.6666666666667,"pucker"],[1250,"smile"],[1500,"smile"]]},"markers":[{"at":250,"type":"gasp"}],"locks":[[166.66666666666666,500]],"blend":110}},"emergency":{"file":"standby.webp","height":510},"atlases":[{"file":"felfool.webp","width":1320,"height":2655,"bytes":1405974}]};

/* MAE V3.7.0 — موائم العرض فقط. لا تخزين ولا إرسال للشبكة. */
(()=>{
'use strict';
const media=matchMedia('(prefers-reduced-motion: reduce)');
const files='./mae/characters/felfool/',urls={'felfool.webp':files+'felfool.webp','standby.webp':files+'standby.webp'};
const low=new URLSearchParams(location.search).get('maeQuality')==='low';
MAE.define(MAEPackage);
const simple=new URLSearchParams(location.search).get('maeMode')==='idle';
let lightStyle;
let hiddenBefore,pausedBefore,ledge;
let stage,actor,canvas,el,last,observer,serial=0,errors=0,failed=false,ready=false,event=null,still=false,lastRound,seen=new Set(),pose='idle',pauseStamp=0;
function cleanup(){
 serial++;lightStyle?.remove();lightStyle=null;ready=false;hiddenBefore=pausedBefore=undefined;ledge?.remove();ledge=null;observer?.disconnect();observer=null;
 media.removeEventListener('change',refresh);
 try{stage?.destroy()}catch{}stage=actor=null;
 canvas?.remove();canvas=null;event=null;seen.clear();lastRound=null;pose='idle';still=false;pauseStamp=0;
}
function close(){cleanup();el=last=null}
function fail(err){
 if(failed||!el)return;
 console.warn('MAE',String(err?.message||err));errors++;
 if(errors>=3){
   failed=true;cleanup();window.MAEFallback?.();return;
 }
 const token=serial;
 queueMicrotask(()=>{if(token===serial&&last&&!failed){cleanup();guard(()=>mount())}});
}
function guard(fn){try{fn()}catch(e){fail(e)}}
function refresh(){guard(sync)}
function mount(){
 if(!el||failed)return;
 const token=++serial;
 canvas=document.createElement('canvas');canvas.setAttribute('aria-hidden','true');canvas.dataset.mae='felfool';
 canvas.style.pointerEvents='none';canvas.style.visibility='hidden';
 ledge=document.createElement('div');ledge.hidden=true;ledge.dataset.maeShelf='';ledge.setAttribute('aria-hidden','true');
 ledge.style.cssText='position:absolute;pointer-events:none;top:449px;left:calc(var(--ls-wing) / 2 - 64px);width:128px;height:17px;border-radius:50%;background:linear-gradient(#ffd780 0 22%,#994723 24% 60%,#542311 60%);border:3px solid #2e1309;box-shadow:0 4px #2c130c,0 -30px 46px #ffc75c54;z-index:3';
 el.append(ledge,canvas);
 stage=MAE.createStage(canvas,{fps:24,urls,quality:low?'low':'auto',clock:()=>performance.now()});
 stage.resize(244,371,devicePixelRatio||1);
 stage.pause();
 stage.on('frame',f=>{
   if(event&&f.time>=MAEPackage.clips[event.clip].duration){
     event=null;queueMicrotask(()=>{if(token===serial)refresh()})
   }
 });
 stage.on('error',e=>{if(token===serial)fail(e.reason)});
 actor=stage.add('felfool',{x:122,y:354,scale:.428,facing:1});
 actor.ready.then(status=>guard(()=>{
   if(token!==serial)return;
   if(status!=='ready'){errors=2;fail('atlas '+status);return}
   lightStyle=document.createElement('style');
   lightStyle.textContent=(low?'#ls-screen #ls-film{display:none!important}':'')+
     '#ls-screen.pj-on:has([data-mae-shelf]:not([hidden])) .ls-say-b{top:117px;left:calc(var(--ls-wing) / 2 - 90px);width:180px;font-size:21px;padding:6px 5px;text-align:center}';
   el.append(lightStyle);
   ready=true;canvas.className='ff-stage';canvas.style.visibility='';
   observer=new MutationObserver(refresh);observer.observe(el,{attributes:true,attributeFilter:['class']});
   media.addEventListener('change',refresh);sync();
 })).catch(fail)
}
function seedFor(key){let v=17;for(const ch of key)v=(Math.imul(31,v)+ch.charCodeAt(0))|0;return v}
function sync(){
 if(!ready||!last)return;
 const {id,phase,kind,started,finished,win,bell,paused,pausedMs,online,calm,actors,time}=last;
 const now=paused||time(),blocked=!!paused||!online;
 if(!Number.isFinite(now))throw Error('clock');
 if(id!==lastRound){
   seen.clear();actor.sequence([]);event=null;lastRound=id;stage.setSeed(seedFor(String(id)));pauseStamp=0;
 }
 const focus=[2,3,6,7,10].includes(kind)&&phase!=='results';
 const quiet=calm||media.matches||focus||phase==='intro';
 let name='idle',stamp=0;
 if(phase==='results'&&win&&finished){name='jump';stamp=finished}
 else if(phase==='judging'&&kind===1&&bell){name='surprise';stamp=bell}
 else if(phase==='playing'&&started){name='wave';stamp=started}
 const key=[id,name,stamp].join('/');
 const duration=MAEPackage.clips[name].duration;
 if(event&&event.eventId!==key){actor.sequence([]);event=null}
 if(!paused&&pauseStamp&&event&&name!=='wave')event.delay+=Math.max(0,now-pauseStamp);
 pauseStamp=paused||0;
 const age=Math.max(0,now-stamp-(name==='wave'?pausedMs:event?.delay||0));
 const silent=simple||quiet||!actors||name==='idle'||age>=duration;
 if(silent&&event){actor.sequence([]);event=null}
 if(name!=='idle'&&!seen.has(key)){
   seen.add(key);
   if(!silent){
     event={v:1,eventId:key,actor:'felfool',clip:name,startAt:stamp,seed:seedFor(key),params:{},delay:0};
     stage.setSeed(event.seed);
     actor.sequence([{name,at:0}]);stage.seek(age);
   }
 }
 if(event&&!silent&&Math.abs(stage.snapshot().time-age)>85)stage.seek(age);
 pose=event?.clip||'idle';
 if(pose==='wave')actor.lookAt(196,202);else actor.lookAt(null);
 const freeze=quiet||(phase==='judging'&&!event);
 if(freeze!==still){still=freeze;stage.setReducedMotion(still);actor.setAmbient(!still)}
 const side=el.classList;
 const balcony=side.contains('pj-on')&&event&&!el.querySelector('#ls-menu:not([hidden])');
 if(balcony){canvas.style.cssText='display:block!important;width:110px;height:168px;top:295px;left:calc(var(--ls-wing) / 2 - 55px);pointer-events:none'}else canvas.style.cssText='pointer-events:none';
 const hidden=!actors||side.contains('sc-suspend-ff')||side.contains('pj-on')&&!balcony||side.contains('ff-rest');
 if(hidden)canvas.style.setProperty('display','none','important');
 ledge.hidden=!balcony||hidden;
 if(hiddenBefore!==hidden){stage.setHidden(hidden);hiddenBefore=hidden}
 const stop=blocked||freeze;
 if(pausedBefore!==stop){if(stop)stage.pause();else stage.resume();pausedBefore=stop}
 canvas.dataset.pose=pose;
}
function watch(shell,s,on,clock=Date.now){
 if(failed)return;
 if(el!==shell){close();el=shell}
 const q=s.currentRound||{};
 last={id:q.id,kind:q.kind,phase:s.phase,started:q.startedAt,finished:q.finishedAt,
   paused:s.pausedAt,pausedMs:q.pausedMs||0,actors:s.stage?.actors!==false,calm:!!s.stage?.calm,
   bell:s.buzz?.winner?s.buzz.serverTimestamp:0,win:s.phase==='results'&&(q.delta?.a>0||q.delta?.b>0),
   online:on,time:clock};
 guard(()=>{if(!stage){if(last.actors)mount()}else sync()});
}
window.MAEParty=Object.freeze({watch,close,fail,stats:()=>({errors,failed,pose,ready,...stage?.stats()})});
})();
