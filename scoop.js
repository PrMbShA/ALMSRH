/* مستر سكوب: مؤثرات محلية وحركات مرسومة من الوضعيات الأصلية.
   المحرك مستقل عن النقاط والشبكة. المشهد الواحد يملك توقيت جميع الشخصيات المشاركة. */
window.Scoop=(()=>{
'use strict';
const N=12, W=620,H=830,FLOOR=750;
const pi=Math.PI,{sin,cos,abs,min,max}=Math,cl=(v,a=0,b=1)=>min(b,max(a,v)),mix=(a,b,t)=>a+(b-a)*cl(t),ease=v=>{v=cl(v);return v*v*(3-2*v)},arc=v=>4*cl(v)*(1-cl(v));
const range=(t,a,b)=>cl((t-a)/(b-a));
const atlas={};
function load(name){const img=new Image();img.src=window.scoopFiles?.[name]||'./'+name;atlas[name]=img;return img}
let ice,pepper,chars,mic,company;
function assets(){
 if(ice)return;
 ice=Array.from({length:N},(_,i)=>load('sc'+String(i).padStart(2,'0')+'.webp'));
 pepper=Array.from({length:N},(_,i)=>load('ff'+String(i).padStart(2,'0')+'.webp'));
 chars=load('characters.webp');mic=load('mascot.webp');company=load('company344.webp');
}
const stages=[
 ['idle','استراحة سكوب',0,'مسرحية'],
 ['entrance','دخول المسرح',4.6,'مسرحية',['pop@0.6','clap@2.3']],
 ['buzz','جرس مفاجئ',2.8,'مسرحية',['gasp@0.1','drop@1.6']],
 ['correct','إجابة صحيحة!',4.4,'مسرحية',['clap@.2','ice@2.4']],
 ['wrong','يا حرام!',4.6,'مسرحية',['gasp@.15','cry@1.4']],
 ['close','أعصاب على المحك',4.8,'مسرحية',['cold@1.2','drop@2.8']],
 ['flip','انقلاب النتيجة',4.1,'مسرحية',['gasp@.1','slide@.5','thud@1.4','clap@2.6']],
 ['final','تحية الفائزين',5.3,'مسرحية',['clap@.2','ice@1.75','clap@3.2']],
 ['tie','تعادل الفريقين',4,'مسرحية',['pop@1.1','clap@2.5']],
 ['thinking','يحاول يحل السؤال',4.3,'حركات سكوب',['drop@2.8','pop@3.6']],
 ['nap','غفوة في المسرح',5.6,'حركات سكوب',['gasp@3.7','thud@4.2']],
 ['drip','قطرة هاربة',4.6,'حركات سكوب',['drop@1.6','pop@2.9']],
 ['meltdown','يذوب ويعيد تشكيل نفسه',7.8,'حركات سكوب',['drop@.5','melt@2','steam@3.2','ice@5.75','pop@6.6']],
 ['frozen','مكعب جليدي',5.4,'حركات سكوب',['ice@1.0','crack@3.8','cold@4.6']],
 ['shot','طلقة ثلجية',4.3,'حركات سكوب',['snow@1.2','ice@2.1','pop@3.4']],
 ['skate','متزلج محترف؟',5.4,'حركات سكوب',['ice@.5','slide@1.25','thud@3.75','laugh@4.4']],
 ['shield','الدرع البارد',5,'حركات سكوب',['gasp@.5','ice@1.4','pop@2.8','crack@3.6']],
 ['duel','حرب النار والثلج',7.2,'فلفول وسكوب',['fire@1.3','snow@1.7','steam@2.6','gasp@4','laugh@5.2']],
 ['chase','مطاردة على الآيس كريم',7.5,'فلفول وسكوب',['fire@.8','drop@1.8','slide@3.35','thud@4.2','laugh@5.2']],
 ['revenge','انتقام بارد',7.3,'فلفول وسكوب',['fire@.7','snow@1.6','ice@2.15','crack@4.3','gasp@4.8']],
 ['handshake','الهدنة الكاذبة',6.7,'فلفول وسكوب',['pop@1.3','ice@2.1','melt@2.6','gasp@3.7']],
 ['puddle','انتقام البركة',8.3,'فلفول وسكوب',['fire@.8','melt@1.65','laugh@3.2','ice@4.4','slide@4.9','thud@5.6','pop@6.7']],
 ['fakesleep','فلفول يتظاهر بالنوم',6.1,'فلفول وسكوب',['gasp@2.8','fire@2.8','slide@3.5']],
 ['snack','هدنة مع الفشار',7.5,'فلفول وسكوب',['pop@1.6','ice@2.4','fire@4.35','gasp@4.9','laugh@6.1']],
 ['allies','فريق ضد الطماطم',7.4,'فلفول وسكوب',['gasp@.7','fire@1.6','snow@2.05','steam@3.2','clap@4.4','pop@5.9']],
 ['microphone','تقديم على طريقة الميكروفون',6,'فرقة المسرح',['pop@1.2','gasp@2.7','clap@4.3']],
 ['salt','فشار في الشعر',5.6,'فرقة المسرح',['pop@1.3','pop@2.8','laugh@4.2']],
 ['caramel','تسريحة بالكراميل',6,'فرقة المسرح',['drop@1.6','pop@2.7','clap@4.2']],
 ['cheese','نكهة جبن؟',5.4,'فرقة المسرح',['pop@1.3','gasp@2.75','laugh@4.3']],
 ['tomato','كمين الطماطم',5.4,'فرقة المسرح',['gasp@.8','thud@2.1','cry@2.7','pop@4.15']],
 ['potato','التزلج الثنائي',6.3,'فرقة المسرح',['ice@.5','slide@1.4','thud@3.6','laugh@4.8']],
 ['corn','حماية الذرة',6.3,'فرقة المسرح',['fire@.8','snow@2.2','ice@2.8','clap@4.7']],
 ['nachos','غمسة الآيس كريم',5.4,'فرقة المسرح',['pop@1.6','gasp@2.45','laugh@4']],
 ['soda','الصديق المنقذ',6.4,'فرقة المسرح',['melt@.75','ice@2.6','pop@4.15','clap@5']],
 ['ticket','ممنوع دخول الذائبين',6,'فرقة المسرح',['drop@1.2','gasp@2.6','melt@3.35','pop@4.9']],
 ['film','متشابك في شريط الفيلم',6.2,'فرقة المسرح',['slide@1.1','gasp@2.6','pop@4.1']],
 ['lamp','الشهرة الحارّة',6.4,'فرقة المسرح',['pop@.8','drop@2','melt@3.2','gasp@4.3']],
 ['hair','هربت التسريحة!',6.1,'لقطات نادرة',['pop@1.3','gasp@2.3','pop@4.4']],
 ['fan','المروحة الخائنة',6.7,'لقطات نادرة',['steam@1.15','pop@2.45','gasp@3.3','pop@5.15']],
 ['fridge','غرفة التبريد',7.4,'لقطات نادرة',['door@1.4','door@2.5','ice@3.3','door@4.1','cold@4.7','crack@6.1']],
 ['mop','لا تنظفني!',7.3,'لقطات نادرة',['melt@1.35','gasp@3.2','pop@4.9','slide@5.45']],
 ['stealice','سرقة مكعب ثلج',6.2,'لقطات نادرة',['ice@2','pop@2.8','gasp@3.55']],
 ['umbrella','المظلة ضد فلفول',6.3,'لقطات نادرة',['fire@1.3','pop@2.05','steam@3.2','laugh@4.8']],
 ['crumb','وين راح البسكويت؟',5.6,'لقطات نادرة',['pop@1.3','gasp@2.6','pop@4.1']],
 ['snowman','رجل الثلج الهارب',7.2,'لقطات نادرة',['ice@1.4','pop@2.3','gasp@3.9','slide@4.3']],
 ['bell','الجرس الممنوع',6.1,'لقطات نادرة',['ice@1.7','gasp@2.6','slide@3.4']],
 ['rebound','الطلقة المرتدة',6.1,'لقطات نادرة',['snow@1.25','pop@2.4','ice@3.35','crack@4.9']],
 ['tears','بركة الدموع',6.5,'لقطات نادرة',['cry@.5','drop@1.7','slide@3.2','thud@4.05','laugh@5.1']],
 ['late','آخر واحد يضحك',5.5,'لقطات نادرة',['laugh@.2','laugh@2.8','gasp@4.6']],
 ['hero','فارس الجليد',7.2,'لقطات نادرة جدًا',['ice@1.3','cold@2.2','gasp@3.3','pop@4.8','laugh@5.8']]
].map(([id,title,duration,group,cues=[]])=>({id,title,duration,group,cues:cues.map(c=>{const [sound,at]=c.split('@');return {sound,at:+at}})}));
const byId=Object.fromEntries(stages.map(s=>[s.id,s]));
const dual=new Set(stages.filter(s=>s.group==='فلفول وسكوب').map(s=>s.id).concat('umbrella','hero'));
const others={microphone:0,salt:1,caramel:2,cheese:3,tomato:4,potato:5,corn:6,nachos:7,soda:8,ticket:9,film:10,lamp:11,mop:9,stealice:8,bell:0,late:2};
const originalCast=[1,0,1,2,4,6,5,3,0,1,2,3];
const available=im=>im&&im.complete&&im.naturalWidth>0;
function actor(canvas,onSound=()=>{}){
 assets();
 const c=canvas.getContext('2d');
 let id='idle',t=0,cursor=0,heat=30,targetHeat=30,overrideHeat=null,paused=false,calm=false,safe=false,active=true,show=true,speed=1,closed=false,randomSeed=0;
 let callback=()=>{},lastPose=0,poseAt=0;
 const sounds=(name)=>{if(!calm&&!safe&&!paused&&!document.hidden&&show)onSound(name)};
 const step=(f,a,b)=>ease(range(f,a,b));
 function path(fill,stroke,width,fn){c.beginPath();fn();if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.lineCap='round';c.lineJoin='round';c.stroke()}}
 const ellipse=(x,y,rx,ry,col,outline=null,sw=3)=>path(col,outline,sw,()=>c.ellipse(x,y,max(.1,rx),max(.1,ry),0,0,2*pi));
 const ln=(x,y,X,Y,col,w=4)=>path(null,col,w,()=>{c.moveTo(x,y);c.lineTo(X,Y)});
 function round(x,y,w,h,r,fill,stroke='#332017',line=4){path(fill,stroke,line,()=>{c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()})}
 function star(x,y,r,col='#f9e0a1',outline='#664027'){path(col,outline,2,()=>{for(let j=0;j<8;j++){const a=j*pi/4-pi/2,l=j%2?r*.29:r;c[j?'lineTo':'moveTo'](x+l*cos(a),y+l*sin(a))}c.closePath()})}
 function snow(x,y,r,col='#e4ffff'){for(let i=0;i<6;i++){const a=i*pi/3;ln(x,y,x+r*cos(a),y+r*sin(a),'#437c91',5);ln(x,y,x+r*cos(a),y+r*sin(a),col,2.6);for(let d of [-1,1])ln(x+r*.65*cos(a),y+r*.65*sin(a),x+r*.66*cos(a+d*.57),y+r*.66*sin(a+d*.57),col,2.4)}}
 function drop(x,y,r,col='#fff0cb'){path(col,'#6f492f',2,()=>{c.moveTo(x,y-r*1.6);c.bezierCurveTo(x-r*1.2,y-r*.1,x-r,y+r,x,y+r);c.bezierCurveTo(x+r,y+r,x+r*1.2,y-r*.1,x,y-r*1.6);c.closePath()});ellipse(x-r*.25,y-r*.25,r*.17,r*.38,'#fff9e3')}
 function puff(x,y,r,color='#f4e5c8',alpha=1){c.save();c.globalAlpha=alpha;for(let i=0;i<9;i++){const a=i*2.4;ellipse(x+cos(a)*r*.7,y+sin(a)*r*.38,r*(.35+i%3*.08),r*.42,color,'#765e48',1.3)}c.restore()}
 function shadow(x,y,w){ellipse(x,y,w*.36,w*.038,'rgba(24,8,5,.42)')}
 function burst(x,y,t,start,duration=1,cold=true){let u=range(t,start,start+duration);if(t<start||u>=1)return;c.save();c.globalAlpha=1-u*.8;for(let i=0;i<10;i++){let a=i*2.399+randomSeed,r=(20+98*u)*(i%3+2)/3;if(cold)snow(x+cos(a)*r,y+sin(a)*r,4+9*(1-u));else star(x+cos(a)*r,y+sin(a)*r,5+9*(1-u),'#ffe679')}c.restore()}
 function projectile(x1,y1,x2,y2,t,start,duration,hot=false){if(t<start||t>start+duration)return;const u=range(t,start,start+duration),x=mix(x1,x2,u),y=mix(y1,y2,u)-10*arc(u);for(let j=4;j>=1;j--){let xx=x-(x2-x1)*.018*j;ellipse(xx,y,8+j*1.5,5+j*.6,hot?'#e986334f':'#a0e8ed76')}ellipse(x,y,14,12,hot?'#dc4321':'#94e1ef','#5f4331');ellipse(x+2,y-1,9,8,hot?'#ffdf76':'#d6ffff');if(!hot)snow(x,y,8)}
 function iceCube(x,y,w,h,opacity=.62){c.save();c.globalAlpha=opacity;round(x-w/2,y-h,w,h,22,'#62c9e8','#224e6e',5);path('#d7fafe88','#e4ffff',3,()=>{c.moveTo(x-w/2+10,y-h+30);c.lineTo(x-w/2+40,y-h+7);c.lineTo(x+w/2-15,y-h+8);c.lineTo(x+w/2-35,y-h+36);c.closePath()});ln(x-w/2+18,y-h+38,x-w/2+18,y-23,'#e5ffff',7);for(let i=0;i<3;i++)snow(x+w*.30-i*16,y-h*.64+i*44,10,'#ecffff');c.restore()}
 function cube(x,y,w=37){iceCube(x,y,w,w,.9)}
 function puddle(x,y,w,alpha=1,col='#f8e4b2'){c.save();c.globalAlpha=alpha;path(col,'#6c412b',3,()=>{c.moveTo(x-w*.48,y);c.bezierCurveTo(x-w*.6,y-12,x-w*.31,y-24,x-w*.16,y-17);c.bezierCurveTo(x+8,y-31,x+w*.27,y-18,x+w*.35,y-11);c.bezierCurveTo(x+w*.58,y-5,x+w*.51,y+14,x+w*.21,y+16);c.bezierCurveTo(x-w*.10,y+25,x-w*.59,y+13,x-w*.48,y);c.closePath()});ellipse(x-w*.19,y-9,w*.15,3,'#fff9df');c.restore()}
 function glove(x,y,r=13){ellipse(x,y,r,r*.86,'#ffe5ad','#33201a',2);ellipse(x-r*.72,y-r*.2,r*.39,r*.65,'#ffe5ad','#33201a',2);for(let i=-1;i<=1;i++)ln(x+i*r*.29,y-r*.65,x+i*r*.23,y-r*.24,'#776044',1.4)}
 function flag(x,y,color){ln(x,y,x-10,y-100,'#39241a',5);path(color,'#3a2320',3,()=>{c.moveTo(x-10,y-100);c.quadraticCurveTo(x+22,y-86,x+53,y-98);c.lineTo(x+56,y-49);c.quadraticCurveTo(x+15,y-43,x-7,y-57);c.closePath()});star(x+23,y-73,11)}
 function fan(x,y,t){ln(x,y,x,y-58,'#412a21',8);ellipse(x,y+5,31,7,'#ac7841','#3b2115');ellipse(x,y-73,38,38,'#b9d1ca','#3e3023',4);c.save();c.translate(x,y-73);c.rotate(t*19);for(let i=0;i<3;i++){c.rotate(pi*2/3);ellipse(0,-18,9,17,'#547f7b','#234c4e',2)}c.restore();ellipse(x,y-73,7,7,'#edca8c','#3f3024');for(let i=0;i<3;i++)ln(x+46+(t*75%26),y-95+i*20,x+83+(t*75%26),y-98+i*20,'#e1f8ef',3)}
 function fridge(x,y,open,frost=false){round(x-74,y-209,148,210,18,'#bad2cd','#34251e',6);round(x-62,y-196,124,185,12,open?'#234d5d':'#d9e7d9','#446363',4);if(open){round(x+51,y-198,64,190,12,'#e2ece0','#405f60',5);for(let i=0;i<2;i++)ln(x-58,y-139+i*68,x+58,y-139+i*68,'#a9cfce',4);snow(x-15,y-163,16);snow(x+18,y-100,13)}else {ln(x-59,y-152,x+55,y-152,'#66817c',3);ln(x+37,y-134,x+37,y-98,'#4e706c',8);if(frost)snow(x,y-87,25)}}
 function umbrella(x,y){ln(x,y,x-12,y-123,'#3d2c25',5);path('#9bdde2','#43271c',4,()=>{c.moveTo(x-102,y-105);c.quadraticCurveTo(x-16,y-192,x+89,y-105);c.quadraticCurveTo(x+60,y-121,x+31,y-105);c.quadraticCurveTo(x,y-121,x-31,y-105);c.quadraticCurveTo(x-70,y-121,x-102,y-105);c.closePath()})}
 function cup(x,y){path('#b43024','#3a2118',3,()=>{c.moveTo(x-25,y-63);c.lineTo(x+25,y-63);c.lineTo(x+18,y);c.lineTo(x-17,y);c.closePath()});ellipse(x,y-60,28,7,'#ffe4b4','#3a2118');ln(x+6,y-66,x+13,y-93,'#573324',5);ln(x+13,y-93,x+29,y-93,'#573324',5);star(x,y-28,11)}
 function popcorn(x,y){for(let i=0;i<8;i++)ellipse(x+(i%4-1.5)*13,y-64+sin(i*2)*9,10,10,'#ffe5a1','#6f4426',2);path('#f4d895','#3b251c',3,()=>{c.moveTo(x-31,y-57);c.lineTo(x+31,y-57);c.lineTo(x+21,y);c.lineTo(x-21,y);c.closePath()});for(let i=-1;i<=1;i++)ln(x+i*18,y-53,x+i*13,y-4,'#b72e20',8)}
 function kernel(x,y,r=9){for(let i=0;i<4;i++)ellipse(x+cos(i*pi/2)*r*.45,y+sin(i*pi/2)*r*.45,r*.64,r*.59,'#ffe4a3','#ad814e',1.6)}
 function tomato(x,y,r=20){ellipse(x,y,r,r*.84,'#d9452e','#391f13',3);ellipse(x-r*.27,y-r*.21,r*.21,r*.27,'#ef9773');path('#557c2e','#375326',2,()=>{c.moveTo(x,y-r*.63);c.lineTo(x-r*.6,y-r);c.lineTo(x,y-r*.83);c.lineTo(x+r*.55,y-r);c.lineTo(x+r*.2,y-r*.56);c.closePath()})}
 function snowman(x,y,rot=0){c.save();c.translate(x,y);c.rotate(rot);ellipse(0,-25,27,28,'#fff6de','#4c7281',3);ellipse(0,-64,20,22,'#fff9e1','#4c7281',3);ellipse(-7,-66,3,5,'#382b28');ellipse(7,-66,3,5,'#382b28');path('#e88b33','#865025',2,()=>{c.moveTo(1,-60);c.lineTo(20,-56);c.lineTo(1,-52);c.closePath()});ln(-22,-30,-37,-52,'#6d472c',4);ln(22,-30,37,-48,'#6d472c',4);c.restore()}
 function label(x,y,txt){c.save();c.fillStyle='#f9e0b0';c.strokeStyle='#412417';c.lineWidth=3;c.textAlign='center';c.font='bold 27px Arial';c.strokeText(txt,x,y);c.fillText(txt,x,y);c.restore()}
 function drawOriginal(img,x,y,size,rot=0,flip=false,jump=0,sq=0,alpha=1,options={}){
  if(!available(img))return;
  c.save();c.globalAlpha=cl(alpha);c.translate(x,y-jump);c.rotate(rot);
  const z=size/512;c.scale(z*(flip?-1:1)*(1+sq*.22),z*(1-sq));
  c.translate(-256,-493);
  if(options.segment){
   const b=options.breath||0,head=options.head||0,cut=276,stem=114;
   // الجسم السفلي يظل على الأرض، والرأس يتنفس ويتأخر عن الحركة.
   c.drawImage(img,0,cut,512,512-cut,0,cut,512,512-cut);
   c.drawImage(img,0,stem,512,cut-stem,-b*3,stem-head,512+b*6,cut-stem+head);
   if(!options.noHair)c.drawImage(img,0,0,512,stem,-b*2,-head-b*3,512+b*4,stem+b*3);
   else path('#ffedc9','#68472f',3,()=>{c.moveTo(171,stem-head+1);c.quadraticCurveTo(212,stem-head-19,254,stem-head-12);c.quadraticCurveTo(289,stem-head-24,325,stem-head+1);c.closePath()});
   if(options.blink){
    for(const X of [210,281]){ellipse(X,173-head,19,25,'#ffebc4');ln(X-15,173-head,X+13,173-head,'#42281a',4)}
   }
  }else c.drawImage(img,0,0);
  c.restore()
 }
 function drawCast(i,x,y,size,rot=0,flip=false,jump=0,sq=0){
  const image=i===0?mic:i>=8?company:chars,n=i>=8?2:3,tile=originalCast[i],row=i===0?2:n;
  if(!available(image))return;
  const w=image.naturalWidth/n,h=image.naturalHeight/row;
  c.save();c.translate(x,y-jump);c.rotate(rot);c.scale(flip?-1:1,1-sq);c.drawImage(image,tile%n*w,Math.floor(tile/n)*h,w,h,-size/2,-size,size,size);c.restore()
 }
 function drawScoop(s){
  const {x,y,size,rot,flip,jump,sq}=s,p=s.p===12?11:s.p,actual=cl(s.melt||0),m=actual;
  shadow(x,y,size);
  if(m>.15)puddle(x,y-4,size*(.24+m*.65),cl(m*1.4));
  if(m>.85){
   // بركة تحمل ملامح سكوب نفسها، بقايا البسكويت والقفازين.
   puddle(x,y-8,size*.76,1);
   if(available(ice[4])){
    c.save();c.translate(x,y-22);c.scale(1,.34);c.drawImage(ice[4],135,121,240,148,-size*.27,-size*.25,size*.54,size*.49);c.restore();
    c.save();c.translate(x+size*.27,y-16);c.rotate(1.42);c.drawImage(ice[0],148,264,214,119,-size*.09,-size*.15,size*.18,size*.18);c.restore();
   }
   glove(x-size*.27,y-4,size*.04);glove(x+size*.31,y-3,size*.04);return
  }
  if(p!==lastPose){lastPose=p;poseAt=t}
  const squashed=cl(sq+m*.65+(calm?0:.033*sin((t-poseAt)*15)*max(0,1-(t-poseAt)*3)),0,.82);
  const breathing=calm?0:sin(t*2.1);
  const seg=p===0&&!s.noHair||s.noHair;
  const blink=!calm&&p===0&&(t+randomSeed*.4)%4.7<.15;
  drawOriginal(ice[p],x,y,size,rot,flip,jump,squashed,s.alpha??1,{segment:seg,breath:breathing,head:breathing*4,noHair:s.noHair,blink});
  if(m>.14&&s.p!==4&&s.p!==6){for(let i=0;i<3;i++){let u=(t*.82+i*.31)%1;drop(x+(i-1)*size*.15,y-size*.47+(u*size*.45),size*.014*(.65+actual))}}
  if(s.frozen){iceCube(x,y+2,size*.59,size*.89,.54);snow(x-size*.2,y-size*.68,size*.04)}
  if(s.chill){for(let i=0;i<3;i++)snow(x+(i-1)*size*.22,y-size*.84+sin(t*3+i)*14,9)}
 }
 function defaultS(){return{x:310,y:FLOOR,size:580,p:0,rot:0,flip:false,jump:0,sq:0,melt:0}}
 function render(){
  c.clearRect(0,0,W,H);
  if(!show)return;
  let s=defaultS(),other=null,fx=[],tt=t;
  const add=f=>fx.push(f),f=sin(tt*13),b=sin(tt*2.1),phase=(a,z)=>step(tt,a,z);
  // الحفاظ على المشهد في نصف المسرح حتى عند حدوث مطاردة.
  const two=dual.has(id)||Object.prototype.hasOwnProperty.call(others,id);
  if(two){s.x=160;s.size=382;other={x:465,y:FLOOR,size:330,p:0,rot:0,flip:true,jump:0,sq:0,alpha:1,kind:dual.has(id)?'pepper':'cast',i:others[id]}}
  const px=()=>s.x,py=()=>s.y-s.size*.55,ox=()=>other.x,oy=()=>other.y-other.size*.55;
  const duoIce=(start=2,d=1)=>add(()=>projectile(px()+64,py(),ox()-60,oy(),tt,start,d,false));
  const duoFire=(start=1,d=1)=>add(()=>projectile(ox()-65,oy(),px()+63,py(),tt,start,d,true));
  const laugh=()=>{s.p=2;s.sq=.03+.035*abs(f)};
  const jump=(start,duration,height=82)=>height*arc(range(tt,start,start+duration));
  const warm=(v)=>{s.melt=max(s.melt,v)};
  switch(id){
   case 'idle':
    s.p=heat<15?3:heat>67?4:heat>50?8:0;s.chill=heat<15;s.melt=heat>55?cl((heat-55)/85,0,.55):0;
    s.sq=.013+.013*b;
    if(!calm&&heat>40) add(()=>drop(s.x+93,s.y-241+(tt*77%193),7));
    if(!calm&&tt%13>9&&tt%13<10.8&&heat<55)s.p=8;
    if(!calm&&tt%19>16.8&&tt%19<18.7)s.p=7;
    break;
   case 'entrance':s.p=tt<1.45?10:tt<2.3?12:tt<3.8?1:0;s.x=mix(-230,310,phase(0,1.5));s.jump=tt<1.5?abs(f)*25:jump(2.28,1.2,62);s.sq=.05*abs(f);add(()=>burst(310,365,tt,2.3,1.5));break;
   case 'buzz':s.p=tt<.8?5:tt<1.85?3:8;s.jump=jump(0,.95,122);s.sq=.04*abs(f);add(()=>{if(tt<1)star(310,218,30*(1-tt),'#fff4c2');if(tt>1.25&&tt<2.5)drop(407,365+(tt-1.25)*122,9,'#82d1e7')});break;
   case 'correct':case 'final':s.p=tt<1.6?1:tt<3?12:2;s.jump=jump(.7,1,69)+jump(2,1.1,105);s.sq=.04*abs(f);add(()=>{burst(310,310,tt,1.9,1.9);burst(310,440,tt,3.2,1.3,false)});break;
   case 'wrong':s.p=tt<.65?5:tt<1.35?3:6;s.jump=jump(0,.6,78);s.sq=.02+.035*abs(f);warm(.22*phase(1.5,3.7));add(()=>{for(let i=0;i<5;i++)drop(310+(i-2)*48,420+(tt*182+i*54)%288,8,'#9cdaef');puddle(310,742,160,.7,'#9ecad2')});break;
   case 'close':s.p=tt<1.2?8:4;s.melt=.12+.29*phase(1,4.5);s.rot=sin(tt*9)*.017;add(()=>fan(92,741,tt));break;
   case 'flip':s.p=tt<.5?5:tt<1.5?9:tt<2.4?8:1;s.rot=-.8*arc(range(tt,.45,1.55));s.jump=jump(.4,1.1,75)+jump(2.5,1,90);add(()=>burst(310,390,tt,2.55,1.2,false));break;
   case 'tie':s.p=tt<1.4?8:1;add(()=>{flag(93,607,'#b83627');flag(512,607,'#247e72')});break;
   case 'thinking':s.p=tt<2.7?8:12;add(()=>{if(tt<2.6)for(let i=0;i<3;i++)ellipse(395+i*23,269-i*25,8+i*2,8+i*2,'#fff0c5','#7b5733',2);else burst(405,260,tt,2.9,1.2,false)});break;
   case 'nap':s.p=tt<3.7?7:tt<4.65?5:0;s.sq=.065+.07*phase(.5,2.9);s.rot=.08*phase(.5,2.9)*(tt<3.7?1:0);s.jump=jump(3.65,1,80);add(()=>{if(tt<3.7)for(let i=0;i<3;i++)label(400+i*24,315-i*44-(tt*15%40),i%2?'Z':'z')});break;
   case 'drip':s.p=tt<1.4?0:tt<2.9?3:tt<3.6?8:12;add(()=>{if(tt<2.75)drop(427,391+240*range(tt,.3,2.75),12);if(tt>2&&tt<3.5)glove(427,644,19);burst(427,643,tt,2.86,.6,false)});break;
   case 'meltdown':s.p=tt<1?3:tt<4.5?4:tt<6.5?6:12;s.melt=tt<4.25?phase(.1,3.35):1-phase(4.7,6.7);s.chill=tt>5.1&&tt<6.8;add(()=>{if(tt>4.6&&tt<6.8)for(let i=0;i<5;i++)snow(200+i*52,500+sin(i*1.5+tt)*60,19);if(tt>5.7)burst(310,488,tt,5.7,1.3)});break;
   case 'frozen':s.p=tt<.9?8:tt<4?5:3;s.frozen=tt>1&&tt<3.8;s.chill=tt>=3.8;s.rot=tt>4?.022*f:0;add(()=>burst(310,490,tt,3.75,1.1));break;
   case 'shot':s.p=tt<1.2?8:tt<2.5?3:12;add(()=>{if(tt>1&&tt<2.1){ln(370,518,459,472,'#271d17',17);glove(459,472,23)}projectile(463,462,597,371,tt,1.2,.9);burst(580,371,tt,2.1,1.25)});break;
   case 'skate':s.p=tt<.85?8:tt<3.6?9:tt<4.5?5:2;s.x=310+155*sin(range(tt,.7,3.6)*pi*2);s.rot=tt<3.6?.16*sin(tt*4):-.8*arc(range(tt,3.6,4.45));s.jump=jump(3.35,.9,85);add(()=>{puddle(310,748,525,.85,'#a9e5eb');burst(s.x,701,tt,3.5,1.2)});break;
   case 'shield':s.p=tt<1.3?3:tt<3.8?12:5;add(()=>{if(tt>1.35&&tt<3.8){path('#8ed3e9a8','#d8ffff',6,()=>{c.moveTo(411,375);c.quadraticCurveTo(468,394,497,379);c.lineTo(491,519);c.quadraticCurveTo(468,572,453,578);c.quadraticCurveTo(411,544,407,513);c.closePath()});snow(453,469,31)}if(tt<2.85&&tt>1.8)tomato(600-100*range(tt,1.8,2.85),466,23);burst(453,470,tt,3.6,1.1)});break;
   case 'duel':s.p=tt<1.6?3:tt<2.7?12:tt<4.9?5:2;other.p=tt<1.3?7:tt<2.7?9:tt<4.9?5:2;other.flip=true;add(()=>{projectile(ox()-64,oy(),310,548,tt,1.3,1.25,true);projectile(px()+62,py(),310,548,tt,1.7,.85,false);if(tt>2.55&&tt<4.25)puff(310,550,98*arc(range(tt,2.55,4.25)),'#f3f2df',.9)});s.jump=other.jump=jump(4,1,55);break;
   case 'chase':s.p=tt<.7?3:tt<3.4?10:tt<4.5?5:2;other.p=tt<3.35?8:tt<4.3?5:11;let a=range(tt,.6,3.35);s.x=122+310*arc(a);other.x=462-245*arc(a);s.flip=a>.5;other.flip=a<.5;s.jump=tt<3.5?18*abs(f):0;other.rot=tt<3.35?0:-pi*.50*arc(range(tt,3.35,4.3));other.jump=jump(3.35,.95,100);if(tt>4.3)other.rot=0;add(()=>{for(let i=0;i<4;i++)puddle(142+i*94,750,95,.8);if(tt>4.1&&tt<4.9)puff(other.x,714,55*(1-range(tt,4.2,4.9)))});break;
   case 'revenge':s.p=tt<1.5?3:tt<3.8?12:tt<4.8?5:10;other.p=tt<1.6?4:tt<4.3?5:3;duoIce(1.6,.55);other.frozen=tt>2.15&&tt<4.3;s.x-=75*phase(4.7,6.8);s.flip=tt>4.8;add(()=>burst(465,565,tt,4.3,.85));break;
   case 'handshake':s.p=tt<1.3?0:tt<3.7?12:5;other.p=tt<1.3?0:tt<3.7?1:3;let meet=arc(range(tt,.3,5.4));s.x+=83*meet;other.x-=83*meet;warm(.27*arc(range(tt,2,5)));s.jump=other.jump=jump(3.6,.75,57);add(()=>{if(tt>1.2&&tt<3.7){let x=310;ln(s.x+38,py()+23,x,565,'#201b17',15);ln(other.x-38,oy()+23,x+7,565,'#201b17',15);glove(x-5,565,17);glove(x+12,565,17);if(tt>2.1)iceCube(x+9,591,59,61,.75)}});break;
   case 'puddle':s.p=tt<1.3?3:tt<5.8?4:12;s.melt=tt<4.8?phase(.9,2.9):1-phase(5.7,7.1);other.p=tt<1.5?9:tt<4.4?2:tt<5.6?5:11;other.x-=219*phase(3.1,4.4);other.rot=tt<4.9?0:pi*2*phase(4.9,5.65);other.jump=jump(4.9,.9,115);duoFire(.8,.85);add(()=>{if(tt>4.4&&tt<6.4)puddle(190,751,250,.93,'#96d3e3');burst(200,711,tt,4.37,1.1);burst(240,525,tt,6.8,.9,false)});break;
   case 'fakesleep':s.p=tt<2.7?8:tt<3.5?5:10;other.p=tt<2.75?0:4;s.x+=124*phase(.3,2.6)-250*phase(3.1,5.8);s.flip=tt>3.2;other.rot=tt<2.75?.17:0;s.jump=jump(2.7,.8,100);add(()=>{if(tt<2.75)label(487,397,'Z z');burst(395,477,tt,2.8,1,false)});break;
   case 'snack':s.p=tt<4.35?1:tt<5.3?5:2;other.p=tt<1.6?7:tt<4.35?0:tt<5.3?5:2;add(()=>{popcorn(310,728);cup(230,744);if(tt>1.6&&tt<3.1)for(let i=0;i<4;i++)kernel(310+i*7,663-70*arc((tt+i*.17)%1));if(tt>4.35&&tt<5.1){puff(310,605,76*arc(range(tt,4.35,5.1)),'#f0ddc1');for(let i=0;i<7;i++)kernel(310+cos(i*3)*100*range(tt,4.35,5.1),640-100*arc(range(tt,4.35,5.1)),8)}});break;
   case 'allies':s.p=tt<1.6?3:tt<4.4?12:tt<5.9?1:8;other.p=tt<1.6?8:tt<4.4?9:tt<5.9?10:3;add(()=>{for(let i=0;i<3;i++){let u=range(tt,.8+i*.35,2.8+i*.35);if(u>0&&u<1)tomato(310+(i-1)*74,275+u*325,17)}projectile(222,538,300,414,tt,2.05,1.15);projectile(397,538,310,414,tt,1.6,1.6,true);burst(310,414,tt,3.18,1.25,false)});break;
   case 'microphone':s.p=tt<1.2?12:tt<2.7?1:tt<4.2?5:2;other.rot=.09*arc(range(tt,2.4,3.3));other.x-=34*phase(2.65,3.45);add(()=>{if(tt<2.9){ln(s.x+74,py()+60,s.x+91,py()-34,'#38271d',9);ellipse(s.x+91,py()-39,16,24,'#896d59','#32241e');for(let i=0;i<3;i++)ln(s.x+79,py()-50+i*10,s.x+103,py()-50+i*10,'#ebd8ab',2);glove(s.x+74,py()+60,17)}burst(170,470,tt,4.2,1.2,false)});break;
   case 'salt':s.p=tt<1.4?0:tt<2.8?5:tt<4.2?8:2;other.jump=jump(.85,1.1,50);other.rot=.045*f;add(()=>{for(let i=0;i<8;i++){let u=range(tt,1.2+i*.05,2.35+i*.05);if(u>0&&tt<4.2){let v=1-phase(2.8+i*.05,3.6+i*.07);kernel(mix(465,140+i*9,u),mix(485,463,u)-105*arc(u)+(1-v)*260,8)}}});break;
   case 'caramel':s.p=tt<1.6?0:tt<3.15?3:12;other.rot=-.14*arc(range(tt,1.1,2.8));add(()=>{if(tt>1.6){let u=phase(1.6,2.55);drop(mix(410,174,u),421-66*arc(u),12,'#bb7535');if(u>=1){path('#b87b36','#673b24',2.5,()=>{c.moveTo(116,438);c.quadraticCurveTo(145,397,204,436);c.quadraticCurveTo(195,444,177,445);c.lineTo(174,458);c.quadraticCurveTo(166,468,158,441);c.lineTo(141,448);c.closePath()})}}burst(s.x,441,tt,4.2,1.25,false)});break;
   case 'cheese':s.p=tt<1.4?0:tt<2.7?8:tt<4?3:2;other.jump=jump(3.7,1,49);add(()=>{if(tt>1.3&&tt<2.7){let u=phase(1.3,2.55),x=mix(424,202,u),y=525-50*arc(u);path('#ffce4c','#83512a',3,()=>{c.moveTo(x-19,y+10);c.lineTo(x+23,y+10);c.lineTo(x+8,y-18);c.closePath()});ellipse(x+3,y+1,4,3,'#bd7c25')}});break;
   case 'tomato':s.p=tt<1.1?0:tt<2.1?3:tt<4.1?6:8;other.rot=.15*arc(range(tt,.7,2.1));s.jump=jump(1.9,.9,65);add(()=>{if(tt>1.1&&tt<2.1)tomato(mix(415,190,range(tt,1.1,2.1)),500-66*arc(range(tt,1.1,2.1)),21);if(tt>=2.1&&tt<4.1){ellipse(185,522,24,14,'#d3422b');for(let i=0;i<4;i++)drop(182+i*8,530+i*6,5,'#d84b33')}});break;
   case 'potato':s.p=tt<1.4?12:tt<3.7?9:tt<4.6?5:2;let skating=arc(range(tt,1.25,3.65));s.x+=135*skating;other.x-=135*skating;other.rot=-.25*sin(tt*3);s.rot=.3*sin(tt*3);other.jump=s.jump=jump(3.5,1,83);add(()=>{puddle(310,751,490,.86,'#b9e6ea');if(tt>3.6&&tt<4.5)puff(310,675,55*arc(range(tt,3.6,4.5)))});break;
   case 'corn':s.p=tt<1.5?3:tt<3.3?12:1;other.rot=.06*f;add(()=>{if(tt<2.8&&tt>.8)projectile(597,420,468,537,tt,.8,2,true);dupeSnow();if(tt>2.8&&tt<4.1)puff(other.x-9,555,42*arc(range(tt,2.8,4.1)),'#e9f3e8');function dupeSnow(){projectile(222,546,468,537,tt,2.2,.6)}});break;
   case 'nachos':s.p=tt<1.7?0:tt<2.45?8:tt<3.8?5:2;other.x-=112*arc(range(tt,.8,4.3));other.rot=-.1*arc(range(tt,1.5,2.5));add(()=>{if(tt>1.6&&tt<3.8){let u=arc(range(tt,1.6,3.8)),x=other.x-80*u,y=520;path('#eeb949','#8e572b',3,()=>{c.moveTo(x,y-23);c.lineTo(x-31,y+17);c.lineTo(x+32,y+17);c.closePath()});if(tt>2.4)drop(x,y+16,10)}});break;
   case 'soda':s.p=tt<2.6?4:tt<4.1?3:12;s.melt=.48*(1-phase(2.6,4.1));s.chill=tt>2.6;other.jump=jump(3.9,1,38);add(()=>{cup(438,745);if(tt>1.6&&tt<3.2){let u=phase(1.6,3.2);cube(mix(429,205,u),532-80*arc(u),36)}burst(164,530,tt,3.15,1.5)});break;
   case 'ticket':s.p=tt<1.3?0:tt<2.6?4:tt<4.9?6:12;warm(.45*arc(range(tt,1,4.9)));other.rot=-.065*abs(f);add(()=>{if(tt>1.8&&tt<4.3){round(319,479,104,58,7,'#e8bf74','#502c19',4);ln(333,490,333,525,'#8a5b26',2);ln(407,490,407,525,'#8a5b26',2);path('#ae2d24',null,0,()=>{c.rect(344,500,50,8)})}});break;
   case 'film':s.p=tt<1.5?0:tt<4.2?3:2;s.rot=.09*sin(tt*8)*arc(range(tt,1,4.3));other.rot=-.16*arc(range(tt,1.1,4.25));add(()=>{if(tt>1.1&&tt<4.5){c.save();c.translate(s.x,615);c.rotate(-.13);for(let j=0;j<3;j++){round(-107,-75+j*24,214,21,5,'#3a2d25','#d4b57c',2.5);for(let i=0;i<9;i++)round(-101+i*24,-72+j*24,13,5,1,'#f4d8a6',null,0)}c.restore()}});break;
   case 'lamp':s.p=tt<2?12:tt<4.3?4:10;s.melt=.54*arc(range(tt,1.4,5.4));s.x+=63*phase(.6,2.5)-160*phase(4.3,6);add(()=>{if(tt>1&&tt<4.8){c.save();c.globalCompositeOperation='destination-over';path('#fbd8893d',null,0,()=>{c.moveTo(447,465);c.lineTo(s.x-110,750);c.lineTo(s.x+130,750);c.closePath()});c.restore()}for(let i=0;i<3;i++)if(tt>2&&tt<4.3)drop(s.x+(i-1)*33,580+(tt*103+i*42)%142,8)});break;
   case 'hair':case 'fan':{
    let st=id==='fan'?2.4:1.25,en=id==='fan'?5.15:4.4,away=tt>=st&&tt<en;
    s.p=away?0:tt<st?8:12;s.noHair=away;s.jump=jump(st,.8,58);
    if(away)s.x=310-82*arc(range(tt,st,en));
    add(()=>{if(id==='fan')fan(96,747,tt);if(away&&available(ice[0])){let u=range(tt,st,en);c.save();c.translate(mix(310,521,arc(u)),285-135*arc(u));c.rotate(pi*2*u);c.drawImage(ice[0],181,20,152,132,-65,-56,130,113);c.restore()}burst(310,305,tt,en,.7,false)});break;
   }
   case 'fridge':s.p=tt<1.4?4:tt<4.1?10:3;s.melt=.3*(1-phase(1.2,2.5));s.x=mix(220,432,phase(1,2.4))-170*phase(4.1,5.4);s.size=415;s.alpha=tt>=2.45&&tt<4.1?0:1;s.frozen=tt>4.15&&tt<6.1;s.chill=tt>5.5;add(()=>{fridge(452,750,tt>1.4&&tt<2.45||tt>4.1&&tt<5.35,tt>2.45&&tt<4.1);burst(270,582,tt,6.1,1)});break;
   case 'mop':s.p=tt<1.3?3:tt<5?4:10;s.melt=tt<4.25?phase(.55,2.8):1-phase(4.25,5.1);other.x-=100*phase(2.6,4.2);s.x-=90*phase(5.1,7);add(()=>{if(tt>2.6&&tt<5.6){const x=other.x-65;ln(x+50,535,x-37,744,'#68452d',11);for(let i=0;i<8;i++)ln(x-37,742,x-70+i*10,756,'#ddd4b1',6)}});break;
   case 'stealice':s.p=tt<2.8?8:tt<3.6?12:10;other.rot=.12*arc(range(tt,3.1,4.4));s.x+=75*phase(.8,2.3)-200*phase(3.6,5.8);s.flip=tt>3.6;add(()=>{cup(395,743);if(tt>2&&tt<4.7){const u=phase(2,2.8);cube(mix(395,s.x+62,u),mix(654,py(),u),35)}});break;
   case 'umbrella':s.p=tt<1.3?3:tt<4?12:2;other.p=tt<1.3?7:tt<3.2?9:5;duoFire(1.3,1.8);add(()=>{if(tt>2.05&&tt<4.6)umbrella(176,633);if(tt>3.1&&tt<4.1)puff(265,490,62*arc(range(tt,3.1,4.1)),'#e3efe3');burst(445,520,tt,4.8,1,false)});break;
   case 'crumb':s.p=tt<1.2?0:tt<2.7?8:tt<4.15?5:12;add(()=>{for(let i=0;i<5;i++){let u=range(tt,1.3+i*.09,2.1+i*.09);if(u>0&&tt<4.15)ellipse(255+i*27,565+180*u,5+i%2*3,4,'#c58a49','#7d542f',2)}if(tt>3.5&&tt<4.15)glove(318,709+(1-phase(3.5,4.15))*20,23)});break;
   case 'snowman':s.p=tt<1.4?8:tt<3.9?12:tt<4.8?5:10;s.x-=85*phase(1.4,2.4);s.x+=130*phase(4.4,6.8);s.flip=false;add(()=>{if(tt>1.4){const u=phase(3.9,6.9),x=435+195*u;snowman(x,748-20*abs(f)*u,.12*sin(tt*12)*u);burst(435,665,tt,1.4,.9)}});break;
   case 'bell':s.p=tt<1.7?8:tt<2.6?12:tt<3.4?5:10;other.rot=-.16*arc(range(tt,2.6,5.6));s.x-=180*phase(3.4,5.8);s.flip=tt>3.4;add(()=>{path('#e1af50','#4c2a1a',3,()=>{c.moveTo(289,704);c.quadraticCurveTo(300,691,304,663);c.quadraticCurveTo(320,630,338,664);c.quadraticCurveTo(342,691,353,704);c.closePath()});ellipse(321,703,36,8,'#ba8133','#4c2a1a');if(tt>1.7&&tt<2.5){ln(273,664,253,650,'#ffefb3',4);ln(361,664,381,651,'#ffefb3',4)}});break;
   case 'rebound':s.p=tt<1.25?8:tt<2.6?12:tt<4.9?5:0;add(()=>{round(500,407,43,206,8,'#b5c8bd','#533c2c',5);projectile(417,482,520,482,tt,1.25,1.15);projectile(520,482,311,704,tt,2.4,.95);if(tt>3.3&&tt<4.9)iceCube(310,751,236,101,.83);burst(310,710,tt,4.9,.9)});break;
   case 'tears':s.p=tt<3.2?6:tt<4.05?9:tt<5?5:2;s.rot=-.8*arc(range(tt,3,4.1));s.jump=jump(3.15,.9,97);add(()=>{puddle(310,750,360*phase(.35,3.2),.85,'#a7d7df');if(tt<3.1)for(let i=0;i<8;i++)drop(160+i*42,410+(tt*145+i*47)%290,9,'#a1dcef')});break;
   case 'late':s.p=tt<.9?0:tt<4.6?2:8;other.rot=.07*abs(f)*(tt<1.2?1:0);other.p=tt<1.2?2:0;other.jump=tt<1.2?abs(f)*22:0;add(()=>{if(tt>2.8&&tt<4.6)burst(155,435,tt,2.8,1.8,false)});break;
   case 'hero':s.p=tt<1.3?3:tt<4.8?12:tt<5.8?5:0;s.size=382+76*arc(range(tt,1.3,4.8));other.p=tt<2.5?7:tt<4.8?5:2;s.chill=tt>1.3&&tt<4.8;other.x+=66*phase(2.3,3.7);add(()=>{if(tt>1.3&&tt<4.8){const x=s.x,y=FLOOR-135;path('#8ac7df55','#d9f8f7',4,()=>{c.moveTo(x-124,y-65);c.lineTo(x-104,y-170);c.lineTo(x-78,y-138);c.lineTo(x-57,y-193);c.lineTo(x-36,y-135);c.lineTo(x+98,y-108);c.lineTo(x+128,y+35);c.lineTo(x-128,y+35);c.closePath()});snow(x,y-20,30);glove(x-88,y-51,29);glove(x+86,y-51,29)}burst(s.x,580,tt,4.8,1.2)});break;
  }
  if(calm||safe){
   s.rot=0;s.jump=0;s.sq=0;s.x=310;s.size=580;s.p=id==='wrong'?6:id==='buzz'?5:id==='correct'||id==='final'?12:id==='close'?8:0;s.noHair=false;s.melt=0;s.alpha=1;s.frozen=false;s.chill=false;other=null;fx=[]
  }
  if(overrideHeat!==null&&!safe){
   s.melt=heat>55?cl((heat-55)/44):0;s.p=heat<15?3:heat<38?0:heat<70?4:6;s.frozen=heat<10;s.chill=heat<18;
  }
  if(other){
   shadow(other.x,other.y,other.size);
   if(other.kind==='pepper')drawOriginal(pepper[other.p],other.x,other.y,other.size,other.rot,other.flip,other.jump,other.sq,other.alpha);
   else drawCast(other.i,other.x,other.y,other.size,other.rot,other.flip,other.jump,other.sq);
   if(other.frozen)iceCube(other.x,other.y+2,other.size*.66,other.size*.94,.57)
  }
  drawScoop(s);
  for(const f of fx)f()
 }
 function play(key,opts={}){
  if(!byId[key])key='idle';
  id=key;t=0;cursor=0;poseAt=0;randomSeed=Math.random()*5;
  if(!opts.keepHeat){if(key==='wrong')targetHeat=cl(heat+24,0,100);else if(key==='correct'||key==='final')targetHeat=cl(heat-28,0,100);else if(dual.has(key)||key==='close')targetHeat=cl(heat+14,0,100);else targetHeat=30}
  if(opts.heat!==undefined){heat=cl(opts.heat,0,100);targetHeat=heat}
  render();callback(id);
 }
 function update(){
  if(closed||paused||document.hidden||!active||!show)return;
  heat=mix(heat,overrideHeat!==null?overrideHeat:targetHeat,.025);
  const sc=byId[id];
  if(calm){return}
  const before=t;t+=.1*speed;
  while(cursor<sc.cues.length&&sc.cues[cursor].at<=t){const cue=sc.cues[cursor++];if(cue.at>=before)sounds(cue.sound)}
  if(sc.duration&&t>=sc.duration){play('idle');return}
  if(!sc.duration&&t>54)t=0;
  render()
 }
 const timer=setInterval(update,100);
 // تحضير العرض بعد تحميل الصور، وبدون إعادة إنشاء مؤقتات عند تحديث الغرفة.
 Promise.all([...ice,...pepper,chars,mic,company].map(im=>im.complete?Promise.resolve():new Promise(resolve=>{im.addEventListener('load',resolve,{once:true});im.addEventListener('error',resolve,{once:true})}))).then(()=>{if(!closed)render()});
 return {
  play,render,stop(){closed=true;clearInterval(timer)},get mode(){return id},get time(){return t},
  get heat(){return heat},get temperature(){return overrideHeat},setHeat(v){overrideHeat=v===null?null:cl(v,0,100);if(v!==null){heat=targetHeat=overrideHeat;play('idle',{keepHeat:true})}else{targetHeat=30}render()},
  set pause(v){paused=!!v},set calm(v){if(calm!==!!v){calm=!!v;render()}},set safe(v){if(safe!==!!v){safe=!!v;if(safe&&id!=='idle')play('idle');else render()}},
  set visible(v){if(show!==!!v){show=!!v;render()}},set active(v){active=!!v},
  set speed(v){speed=cl(v,.25,2)},onChange(fn){callback=fn},get isDuel(){return dual.has(id)},get isPartner(){return dual.has(id)||Object.prototype.hasOwnProperty.call(others,id)}
 }
}
// مدير محلي: لا يرسل شيئًا إلى الشبكة. أولوية الأحداث على المقالب والتناوب مع بقية الممثلين.
let live=null;
const shuffle=list=>{const a=[...list];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const singles=stages.filter(x=>x.group==='حركات سكوب').map(x=>x.id);
const duels=stages.filter(x=>x.group==='فلفول وسكوب').map(x=>x.id);
const cast=stages.filter(x=>x.group==='فرقة المسرح').map(x=>x.id);
const rare=stages.filter(x=>x.group==='لقطات نادرة').map(x=>x.id);
function mount(el){
 let cv=document.createElement('canvas');cv.className='sc-stage';cv.width=W;cv.height=H;cv.setAttribute('aria-hidden','true');el.append(cv);
 let state=null,online=true,prev=null,wait=3,activeAge=0,roster='both',counter=0,duelBag=shuffle(duels),castBag=shuffle(cast),soloBag=shuffle(singles),rareBag=shuffle(rare),priority=false,first=true;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const a=actor(cv,id=>window.dispatchEvent(new CustomEvent('masrah-scoop-sfx',{detail:id})));
 function take(list,bag){if(!bag.length)bag.push(...shuffle(list));return bag.pop()}
 function layout(){
  let visible=roster==='both'||roster==='scoop';
  el.classList.toggle('sc-active',visible);
  el.classList.toggle('sc-suspend-ff',roster==='scoop'||roster==='classic'||visible&&a.isDuel);
  a.visible=visible;a.active=visible;
 }
 function setRoster(v){roster=v;layout()}
 a.onChange(mode=>{
  if(mode==='idle'){priority=false;wait=3+Math.random()*4}
  else activeAge=0;
  layout()
 });
 layout();
 function play(key,event=false){
  if(!state||state.stage?.actors===false)return;
  setRoster(dual.has(key)?'scoop':'both');priority=event;activeAge=0;a.play(key);
 }
 const blocked=()=>!online||!state||!!state.pausedAt||state.stage?.actors===false||document.hidden;
 const visual=()=>state&&(state.phase==='playing'||state.phase==='judging')&&[2,6,7].includes(state.currentRound?.kind);
 const timer=setInterval(()=>{
  a.pause=blocked();if(blocked())return;
  a.calm=!!state.stage?.calm||reduced.matches;
  a.safe=visual();
  if(a.mode!=='idle'){activeAge+=.25;return}
  if(state.over||visual()||state.phase==='intro'||state.phase==='judging'||state.phase==='results'||state.stage?.calm||reduced.matches)return;
  wait-=.25;if(wait>0)return;
  if(el.classList.contains("pj-on"))return;
  if(first){first=false;play('duel');return}
  counter++;
  // كل دورة لها فرصة لأبطال المسرح السابقين، ولا تتكرر المقالب حتى تنفد المجموعة.
  if(counter%6===0){setRoster('classic');wait=7;return}
  if(counter%6===3){setRoster('pepper');wait=7;return}
  const r=Math.random();
  if(r<.025)play('hero');
  else if(r<.13)play(take(rare,rareBag));
  else if(r<.5)play(take(duels,duelBag));
  else if(r<.83)play(take(cast,castBag));
  else play(take(singles,soloBag));
 },250);
 function watch(s,connected,clock=Date.now){
  state=s;online=!!connected;
  a.pause=blocked();a.calm=!!s.stage?.calm||reduced.matches;
  a.safe=visual();
  const q=s.currentRound||{},buzz=s.buzz||{},lead=Math.sign(s.teams.a.score-s.teams.b.score);
  const now={id:q.id,phase:s.phase,over:!!s.over,buzz:buzz.serverTimestamp,miss:q.lastMiss?.at,lead,encore:s.encore?.at};
  if(blocked()){if(!prev)prev=now;return}
  const round=prev?.id!==now.id,changed=prev?.phase!==now.phase,stamp=clock();
  let key=null;
  if(now.over&&!prev?.over)key=lead===0?'tie':'final';
  else if(s.phase==='results'&&(round||changed)){
   if(q.delta?.a>0||q.delta?.b>0)key=prev?.lead*lead<0?'flip':'correct';
   else if(q.delta?.a<0||q.delta?.b<0)key='wrong';else key='thinking'
  }else if(q.lastMiss?.at&&q.lastMiss.at!==prev?.miss&&stamp-q.lastMiss.at<3000)key='wrong';
  else if(buzz.winner&&buzz.serverTimestamp!==prev?.buzz&&stamp-buzz.serverTimestamp<3000)key='buzz';
  else if(s.phase==='intro'&&(round||changed))key='entrance';
  else if(s.phase==='playing'&&(round||prev?.phase==='intro')&&first&&!visual()){first=false;key='duel'}
  else if(s.phase==='playing'&&(round||prev?.phase==='intro')&&Math.abs(s.teams.a.score-s.teams.b.score)<=10&&q.number>1&&!visual())key='close';
  else if(s.encore?.at&&s.encore.at!==prev?.encore&&stamp-s.encore.at<3000&&!visual()&&s.phase==='playing')key=take(duels,duelBag);
  if(visual()){if(a.mode!=='idle')a.play('idle');setRoster('scoop')}
  else if(key){play(key,true)}
  prev=now;
 }
 return {watch,close(){clearInterval(timer);a.stop();cv.remove();el.classList.remove('sc-active','sc-suspend-ff')}}
}
function watch(el,s,online,clock){if(!live)live=mount(el);live.watch(s,online,clock||Date.now)}
function close(){live?.close();live=null}
return {actor,stages,watch,close};
})();
