// مسرح 30 • البروجكتر لا يقرأ بطاقات الأسئلة ولا يكتب في الغرفة.
window.Projector=(()=>{
'use strict';
const groups=[
['المسرح','استعداد|دخول العم|جرس مفاجئ|أحسنت!|وش هالإجابة؟|تقارب النقاط|قلبوا النتيجة|النهاية'],
['غرفة التشغيل','تلميع العدسة|فحص الشريط|حرارة زائدة|عطل وإصلاح|غفوة الموظف|شريط يتأرجح|عجلات الطوارئ|هواء مضغوط|الطماطم المرتدّة'],
['سينما العم','سقطة فلفول|بركة سكوب|زمان يا مسرح|فيلم بالمقلوب|إرجاع اللقطة|مهرجان النجوم'],
['مع فلفول','الشريط يحترق|لا تلمس البكرات|وحش الظلال|فضيحة فلفول'],
['مع سكوب','مهندس التبريد|حرارة العدسة|شريط متجمّد|فيلم الأشباح'],
['الثلاثي','إصلاح الكارثة|سينما خاصة|سرقة البكرة|حفلة البكرات'],
['فرقة المسرح','خلاف مع المدير|ملح في الماكينة|كراميل لاصق|غبار الجبن|عدسة بالطماطم|حمولة البطاطس|ذرة تحت الضوء|زينة الناتشوز|نافورة الصودا|مفتش التذاكر|مساعد العم|تحدي المصباح'],
['نوادر','البكرة الهاربة|شخير على الإيقاع|نظارتي وين؟|عرض الظل|وشاح الشتاء|المطرقة السحرية|شريط بلا نهاية|قلب من فيلم|صورة محرجة|الشريط الشقي|دوخة البكرات|وحش باليد|العرض الأخير']
];
const scenes=groups.flatMap(([group,titles],g)=>titles.split('|').map(title=>({title,group,g})));
scenes.forEach((s,i)=>{s.id=i;s.duration=i===0?0:i===59?10:i===7?6:i<8?3.6:s.g===5?7.6:6});
const {sin,cos,PI,abs,min,max}=Math,cl=x=>min(1,max(0,x)),smooth=x=>cl(x)**2*(3-2*cl(x)),jump=x=>4*cl(x)*(1-cl(x));
let imgs;
function load(){
 if(imgs)return imgs;
 imgs={};
 for(const prefix of ['pj','ff','sc'])for(let i=0;i<12;i++)read(prefix+i,prefix+String(i).padStart(2,'0'));
 for(const key of ['mascot','company344','characters'])read(key,key);
 function read(key,file){let a=new Image();imgs[key]=a;let url=file+'.webp';a.src=window.projectorFiles?.[url]||'./'+url}
 return imgs
}
// نبضات ميكانيكية مع اضمحلال قصير، جميعها تمر عبر مخرج المؤثرات.
function sound(ctx,out,k){
 if(!out||ctx?.state!=='running')return;
 const specs={tick:[96,52,.065,1,.035],start:[125,580,.23,2,.045],stop:[330,62,.28,1,.06],gear:[450,302,.058,4,.03],snap:[1150,81,.09,2,.065],back:[760,170,.35,3,.035],squeak:[610,1240,.13,2,.03],clink:[1550,1240,.25,2,.033],steam:[2500,430,.55,1,.065],jam:[138,55,.18,3,.06],roll:[240,95,.09,6,.03],wipe:[4200,1500,.19,2,.045],laugh:[235,111,.15,4,.07],snore:[85,58,.59,1,.05],light:[880,1390,.18,1,.03],hit:[130,46,.24,1,.085]};
 const [a,b,d,n,level]=specs[k]||specs.tick;
 for(let j=0;j<n;j++){
  let start=ctx.currentTime+j*(d*.83+.026),amp=ctx.createGain(),src,filter;
  if(['steam','wipe','snap'].includes(k)){
   src=ctx.createBufferSource();const buf=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*d),ctx.sampleRate),data=buf.getChannelData(0);
   for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
   src.buffer=buf;filter=ctx.createBiquadFilter();filter.type='bandpass';filter.frequency.setValueAtTime(a,start);filter.frequency.exponentialRampToValueAtTime(b,start+d);src.connect(filter);filter.connect(amp)
  }else{
   src=ctx.createOscillator();src.type=['light','clink'].includes(k)?'sine':'triangle';src.frequency.setValueAtTime(a+j*9,start);src.frequency.exponentialRampToValueAtTime(b,start+d);src.connect(amp)
  }
  amp.connect(out);amp.gain.setValueAtTime(.0001,start);amp.gain.exponentialRampToValueAtTime(level,start+.008);amp.gain.exponentialRampToValueAtTime(.0001,start+d);
  src.onended=()=>{src.disconnect();filter?.disconnect();amp.disconnect()};src.start(start);src.stop(start+d+.01)
 }
}
const hubs=[
 [183,125,287,92,313,327],[176,123,282,89,310,322],[164,121,259,89,305,327],[176,126,279,94,301,330],
 [191,109,290,98,305,315],[137,152,236,99,298,323],[173,125,281,96,307,326],[180,108,284,96,306,321],
 [174,123,275,90,301,321],[128,137,231,89,273,322],[159,143,262,92,282,331],[179,124,282,89,310,327]
];
function actor(canvas,emit=()=>{},change=()=>{}){
 const pictures=load(),c=canvas.getContext('2d'),ink='#2c1913',cream='#fff2c8',gold='#ffcd63';
 let id=0,t=0,angle=0,heat=20,rate=1,lamp=null,paused=false,still=false,gone=false,frame=0,events=[],last=0;
 const visible=a=>a?.naturalWidth>0;
 function path(fill,stroke,w,draw){c.beginPath();draw();if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke()}}
 function dot(x,y,r,color,h=r,edge=null){path(color,edge,2,()=>c.ellipse(x,y,max(.1,r),max(.1,h),0,0,PI*2))}
 function line(x,y,X,Y,w,col){path(null,col,w,()=>{c.moveTo(x,y);c.lineTo(X,Y)})}
 function box(x,y,w,h,col,border=ink){c.fillStyle=col;c.fillRect(x,y,w,h);c.strokeStyle=border;c.lineWidth=4;c.strokeRect(x,y,w,h)}
 function text(str,x,y,size=32,col=cream){c.save();c.direction='rtl';c.fillStyle=col;c.textAlign='center';c.font='bold '+size+'px Kufi, Arial, sans-serif';c.fillText(str,x,y);c.restore()}
 function star(x,y,r,col=gold){path(col,ink,1.5,()=>{for(let j=0;j<8;j++){let a=PI*j/4,l=j%2?r*.29:r;c[j?'lineTo':'moveTo'](x+l*cos(a),y+l*sin(a))}c.closePath()})}
 function film(x,y,X,Y,bend=50,color='#493d37'){
  let px=x,py=y;
  for(let i=1;i<=32;i++){let u=i/32,nx=x+(X-x)*u,ny=y+(Y-y)*u+sin(u*PI*2)*bend;
   line(px,py,nx,ny,15,ink);line(px,py,nx,ny,10,color);if(i%2===0)dot(nx,ny,2,cream);px=nx;py=ny}
 }
 function steam(x,y,r=1){for(let i=0;i<9;i++){let u=(t*.73+i/9)%1;c.save();c.globalAlpha=(1-u)*.82;dot(x+sin(i*4+u)*32*r,y-120*u*r,(9+18*u)*r,'#f1ebd9',16*r,'#a89c87');c.restore()}}
 function spark(x,y,u){if(u<0||u>1)return;for(let j=0;j<10;j++)star(x+cos(j*2.4)*(25+105*u),y+sin(j*2.4)*(20+102*u)+u*u*45,16*(1-u)+1,j%2?gold:cream)}
 function ice(x,y,w,h){c.save();c.globalAlpha=.53;box(x-w/2,y-h,w,h,'#80d9ec','#d1faff');c.restore();line(x-w*.4,y-h+22,x-w*.4,y-27,6,'#d9f9ff');star(x+w*.3,y-h+34,17,'#f2ffff')}
 function reel(x,y,r,theta){c.save();c.translate(x,y);c.rotate(theta);dot(0,0,r,'#b79f83',r,ink);dot(0,0,r*.85,'#776856',r*.85,ink);for(let j=0;j<6;j++){c.rotate(PI/3);dot(r*.57,0,r*.18,ink,r*.22)}dot(0,0,r*.2,cream,r*.2,ink);c.restore()}
 function friend(key,x,y,w,rot=0,mirror=false){
  let a=pictures[key],sx=0,sy=0,sw=512,sh=512;
  if(typeof key==='number'){
   a=pictures[key===0?'mascot':key>=8?'company344':'characters'];if(!visible(a))return;
   let j=[1,0,1,2,4,6,5,3,0,1,2,3][key],n=key>=8?2:3;
   sw=a.naturalWidth/n;sh=a.naturalHeight/(key===0?2:n);sx=j%n*sw;sy=Math.floor(j/n)*sh
  }
  if(!visible(a))return;
  c.save();c.translate(x,y-w*.5);c.rotate(rot);c.scale(mirror?-1:1,1);c.drawImage(a,sx,sy,sw,sh,-w/2,-w/2,w,w);c.restore()
 }
 function projector(p,x,y,w,rot,lit,jammed){
  const im=pictures['pj'+p];if(!visible(im))return;
  const [ax,ay,bx,by,lx,ly]=hubs[p];
  c.save();c.translate(x,y);c.scale(w/512,w/512);c.rotate(rot);c.translate(-256,-490);
  // نفصل الشعاع الأصلي عن العدسة، ثم نرسم الضوء داخل حدود الجناح.
  if(p===9){c.save();c.beginPath();c.moveTo(0,0);for(const [i,j] of [[512,0],[512,180],[307,273],[297,280],[300,350],[288,359],[353,395],[512,418],[512,512],[0,512]])c.lineTo(i,j);c.closePath();c.clip();c.drawImage(im,0,0);c.restore()}else c.drawImage(im,0,0);
  if(!jammed&&![5,8].includes(p)){
   for(const [xx,yy,ang] of [[ax,ay,angle],[bx,by,angle*1.23]]){
    c.save();c.translate(xx,yy);c.scale(.71,1);c.beginPath();c.arc(0,0,39,0,2*PI);c.clip();c.rotate(ang);c.scale(1/.71,1);c.drawImage(im,-xx,-yy);c.restore()
   }
   if([0,1,2].includes(p)){line(ax+19,ay-43,bx-20,by-43,4,ink);for(let j=0;j<4;j++){let u=((j+angle*.6)%4+4)%4/4;dot(ax+19+(bx-ax-39)*u,ay-43+(by-ay)*u,1.5,'#d4bd9d')}}
  }
  if(p===0){
   let blink=t%3.7<.16&&t>.1;
   if(blink)for(let X of [285,331]){dot(X,211,10,'#dfaa80',6);line(X-9,212,X+8,211,3,ink)}
   for(let X of [284,331]){dot(X,215,17,'#f8f6d21c',15,'#4a352a');line(X-6,210,X-1,204,2,'#fff5de')}
   c.drawImage(im,261,234,99,23,261,234+1.7*sin(5*t),99,23);
   if(id===8||id===51){let h=sin(t*8);line(197,275,300+20*h,321,22,ink);dot(300+20*h,320,25,cream,22,ink);line(284+20*h,316,307+20*h,325,4,'#c8ae86')}
  }
  if(p===2){let X=183+41*cos(angle),Y=315+52*sin(angle);line(183,315,X,Y,11,ink);line(183,315,X,Y,6,'#c68c42');dot(X,Y,12,cream,14,ink)}
  if(lit){let glow=c.createRadialGradient(lx,ly,2,lx,ly,49);glow.addColorStop(0,'#ffffdc');glow.addColorStop(.42,'#ffe897c9');glow.addColorStop(1,'#ffc94700');dot(lx,ly,50,glow)}
  c.restore();return [x+(lx-256)*w/512,y+(ly-490)*w/512]
 }
 function cinema(lens,clip,u){
  let [x,y]=lens,xx=253,yy=72,ww=360,hh=252;
  const color=id===39?'#fc673e':'#ffe18a';
  const g=c.createLinearGradient(x,y,xx+ww/2,yy+hh);g.addColorStop(0,color+'b0');g.addColorStop(1,color+'18');
  path(g,null,0,()=>{c.moveTo(x,y);c.lineTo(xx,yy+hh-30);c.lineTo(xx+ww,yy+hh-30);c.closePath()});
  for(let i=0;i<18;i++){const v=(t*.27+i*.147)%1;dot(x+(xx+ww*(.5+.45*sin(i*83))-x)*v,y+(yy+hh-y)*v,1.6,cream)}
  box(xx-5,yy-5,ww+10,hh+10,'#a26d38');box(xx,yy,ww,hh,'#261916');
  for(let i=0;i<16;i++)for(let dy of [6,hh-13]){c.fillStyle='#f6ce8b';c.fillRect(xx+8+i*22,yy+dy,13,7)}
  c.save();c.beginPath();c.rect(xx+7,yy+20,ww-14,hh-40);c.clip();c.translate(xx+ww/2,yy+hh/2);
  if(clip===20)c.rotate(PI);
  box(-178,-110,356,220,'#ebd9b4');
  if(clip===21)u=1-u;
  c.filter='grayscale(1) sepia(.25)';
  if(clip===7){for(let i of [-1,1])star(i*139,0,14);text('النهاية',0,19,52,ink)}
  else if([25,30,50,58].includes(clip)){
   c.save();c.filter='brightness(0)';friend(clip===50?'pj0':'ff4',0,111,203+20*sin(4*t),.07*sin(t*7));c.restore();
   if(clip===58)for(let d of [-1,1]){line(d*44,-20,d*85,-53,24,ink);for(let j=0;j<3;j++)line(d*85,-53,d*(67+j*21),-80+sin(j+t*6)*9,9,ink)}
  }else if(clip===18){friend('sc4',0,100,200-100*u);dot(0,83,122*u,'#bd9660',13)}
  else if(clip===19){friend('pj1',-85,91,150);friend('sc1',24,88,120);friend('ff1',119,92,94)}
  else if(clip===22){friend('pj11',0,104,220);spark(0,0,u)}
  else{friend(u<.38?'ff8':u<.76?'ff5':'ff11',-67+138*u,92-57*jump(u),169,u<.76?2*PI*smooth((u-.36)/.4):0);dot(22,88,97,'#b39d76',6)}
  c.filter='none';line(-139+13*sin(t),-110,-141,110,1.5,'#fff2d7aa');c.restore()
 }
 function render(){
  c.clearRect(0,0,640,740);c.lineCap='round';c.lineJoin='round';
  let s=scenes[id],u=t/(s.duration||12),z=sin(t*11),step=(start,end)=>smooth((u-start)/(end-start)),mid=(a,b)=>u>=a&&u<b;
  let guest=s.g>=3&&s.g<=6||id===55,tri=s.g===5,clip=[7,17,18,19,20,21,22,25,26,30,32,50,55,58,59].includes(id);
  let lit=lamp??(clip&&mid(.15,.87)||[2,3,14,28,39,41,46].includes(id)&&mid(.2,.84));
  let x=guest?164:320,y=684,w=guest?355:590,p=0,r=0,bad=false,steamOn=heat>=76,blink=0,extra=[],gX=479,gY=679,gW=300,gR=0,ff=7,sc=8;
  let m=step(.2,.53),n=step(.54,.89),bounce=jump((u-.28)/.43),wave=sin(u*PI);
  let after=f=>extra.push(f);
  if(id===0)p=heat>=82?6:heat>60?4:0;
  if(id===1){p=u<.5?2:1;x-=395*(1-step(0,.45));y-=14*abs(z)*(1-step(.36,.5))}
  if(id===2){p=u<.45?6:4;y-=88*jump(u/.47);r=-.1*bounce}
  if(id===3){p=u<.3?1:11;y-=63*bounce;after(()=>spark(x,310,(u-.26)*1.6))}
  if(id===4)p=u<.35?4:u<.66?3:10;
  if(id===5){p=u<.7?4:6;steamOn=u>.52}
  if(id===6){p=u<.47?5:u<.7?4:11;r=.17*bounce;y-=46*bounce}
  if(id===7)p=u<.18?11:u<.87?9:1;
  if(id===9)p=4;
  if(id===10){p=u<.3?2:u<.75?6:4;steamOn=mid(.21,.81)}
  if(id===11){p=u<.15?2:u<.36?5:u<.63?8:u<.85?4:1;bad=mid(.15,.85);r=.12*bounce;steamOn=mid(.1,.38)}
  if([12,48].includes(id)){p=u<.75?7:6;y-=56*jump((u-.75)/.24);r=.045*sin(t*2)}
  if(id===13){p=8;r=.27*sin(6*u)*wave;y-=124*wave;after(()=>film(317,16,x,y-w*.6,15*z))}
  if(id===14){p=2;x+=122*sin(u*2*PI);y-=49;after(()=>{for(let d of [-1,1])reel(x+d*75,655,49,angle*2)})}
  if(id===15){p=2;after(()=>{for(let j=0;j<4;j++)line(377+(90*t%115),426+j*24,467+(90*t%115),416+j*24,4,cream)})}
  if(id===16){p=u<.5?3:10;x=240;w=446;after(()=>{let X=621-275*wave;film(205,530,X,533,34*wave);dot(X,528,25,'#df4128',23,ink);star(X,508,10,'#548c4b')})}
  if(s.g===2)p=u<.15?2:u<.88?9:10;
  if(id===23){ff=u<.35?9:u<.62?5:6;p=u<.3?0:3;x+=80*bounce;after(()=>{film(x+24,528,gX,574,30);if(u<.5)dot(gX-85,555,15+5*z,'#ff8b31');else film(gX-90,535,gX+82,598,28)})}
  if(id===24){p=u<.35?2:u<.66?5:8;ff=u<.38?1:5;gX-=94*bounce;after(()=>{if(u>.34)film(x-79,436,gX+72,570,64*sin(t*4))})}
  if([25,26,30,32,55].includes(id)){p=u<.2?2:9;ff=u<.48?7:5;sc=u<.47?8:5;gY-=54*bounce;gX+=38*n}
  if(id===26&&mid(.42,.86)){after(()=>{let hand=jump((u-.42)/.44);line(gX-18,534,gX-53-155*hand,520-85*hand,21,ink);dot(gX-53-155*hand,520-85*hand,24,cream,30,ink)})}
  if(id===32)after(()=>{for(let j=0;j<2;j++){let X=317+j*195;box(X-23,616,46,55,'#be4230');for(let i=0;i<6;i++)dot(X-16+i*6,616-6*abs(sin(i+t*4)),7,cream,7,ink)}});
  if(id===27){p=u<.41?6:5;steamOn=u<.4;sc=u<.43?11:3;bad=u>.43;after(()=>{if(u>.43)ice(x,450,190,123);else dot(gX-280*m,487-110*bounce,18,'#b5eff8')})}
  if(id===28){p=u<.45?9:6;sc=u<.3?0:4;gW-=91*m*(1-n);after(()=>{if(u<.5)line(210,575,gX,541,16,'#ffde7ba1');else{for(let i=0;i<4;i++)line(328,588,328+44*cos(t*9+i*1.57),588+44*sin(t*9+i*1.57),17,'#83c2bf');dot(328,588,11,gold)}})}
  if(id===29){p=u<.55?4:3;sc=u<.46?11:3;after(()=>{film(178,564,421,580,15,'#87cfe6');if(u>.45)spark(306,562,n)})}
  if(id===31){p=u<.3?4:u<.55?1:8;ff=u<.4?9:5;sc=u<.4?11:3;after(()=>{if(u>.5)film(69,510,586,630,62);else{dot(305,485,20,'#ef8b31');dot(365,485,21,'#adebff')}})}
  if(id===33){p=3;ff=u<.7?1:5;sc=u<.65?10:9;x+=71*bounce;gR=1.1*jump((u-.62)/.37);after(()=>{reel(339+70*bounce,411,42,angle);dot(425,671,151,'#a3e1ea',13)})}
  if(id===34){p=u<.8?2:8;ff=u<.8?10:5;sc=u<.8?1:5;gY-=44*abs(sin(t*5));after(()=>{spark(409,432,(t%1));if(u>.79)film(83,530,560,550,43)})}
  if(s.g===6){
   let i=id-35;p=u<.25?1:u<.63?[3,5,8,4,6,5,9,4,6,3,8,9][i]:[1,4,3,0,3,10,10,10,5,4,1,11][i];
   gR=.13*sin(6*u);gY-=43*bounce;gX-=54*bounce;
   after(()=>{
    if(i===0){line(254,558,328,493+24*z,12,ink);dot(330,494+24*z,19,cream);if(u>.64)star(311,435,23)}
    if([1,3,6,8].includes(i))for(let j=0;j<11;j++){let v=cl((u-.09-j*.012)*2.3);dot(gX+(x-gX)*v+36*sin(j),561-v*(i===1?159:0)-128*jump(v)+21*cos(j),i===3?6:11,i===8?'#c2eef8':i===3?'#eaa737':cream)}
    if([2,7,10].includes(i))film(x,571,gX+58,520,31+23*bounce,i===2?'#b16426':'#6a5b4d');
    if(i===4){dot(gX-(gX-x-41)*m,570-88*jump(m),24,'#d84227',21,ink);if(m>.93)line(x+51,570,545,467,22,'#ff422663')}
    if(i===5)for(let j=0;j<3;j++)reel(gX-84+j*64-106*m,469+170*m-22*jump(n),33,angle+j);
    if(i===9){box(277,480,88,57,'#ffe1a7');text('٢ ؟',320,520,27,ink)}
    if(i===11||i===6){line(203,575,gX-28,554,32,'#ffda685e');star(gX,500,34+14*z)}
   })
  }
  if(id===47){p=u<.3?5:3;x=191+136*m;w=394;after(()=>reel(243+312*m,412+210*m-60*bounce,56,angle*3))}
  if(id===49){p=u<.68?4:1;after(()=>{if(u<.68){for(let d of [-1,1])dot(330+21*d,256,19,'#c5eeff77',17,ink);line(327,254,336,254,3,ink)}})}
  if([50,58].includes(id))p=u<.64?9:5;
  if(id===51){p=0;after(()=>film(176,415,427,448,18))}
  if(id===52){p=u<.51?4:5;after(()=>{let Y=317+65*abs(z);line(197,520,118,Y,13,'#c9985a');box(87,Y-19,68,36,'#798082');if(u>.5)steam(156,336)})}
  if(id===53||id===56){p=u<.6?4:8;after(()=>{for(let i=0;i<4;i++)film(270,584,77+470*step(i*.12,i*.12+.42),428+i*49,52*sin(t*3+i))})}
  if(id===54){p=1;after(()=>{path(null,ink,12,()=>{c.moveTo(321,631);c.bezierCurveTo(28,422,253,393,321,498);c.bezierCurveTo(421,383,576,478,321,631)});star(321,537,29+7*z,'#e4604d')})}
  if(id===57){p=u<.61?2:5;r=.33*sin(t*9)*wave;after(()=>{for(let j=0;j<3;j++)star(303+117*cos(t*6+j*2.1),159+29*sin(t*6+j*2.1),15)})}
  if(id===59){p=u<.12?2:u<.83?9:11;after(()=>{if(u>.8)for(let j=0;j<25;j++)star(29+j*24,159+((u-.80)*2100+j*63)%480,9+j%7,j%2?gold:'#f47656')})}
  if(clip||lit&&lamp===true){w=guest?324:411;x=174;y=686}
  if(tri){w=280;x=113;gW=218}
  if(still){x=320;y=684;w=546;r=0;lit=false;guest=false;tri=false;steamOn=false;extra=[];p=[0,1,6,11,4,4,5,11][id]??(id===11?8:1)}
  if(!still&&p===0)y+=1.9*sin(t*2.4);
  if(!still&&p===10)r=.035*z;
  dot(x,684,w*.29,'#19090567',16);
  let lens=projector(p,x,y,w,r,lit,bad);
  if(lit&&lens&&(clip||lamp===true))cinema(lens,id===59?[17,18,19,22,7][min(4,Math.floor(u*6))]:id,cl((u-.16)/.67));
  if(guest){
   dot(gX,685,119,'#19090558',13);
   if(tri){friend('ff'+ff,323,gY,gW,gR,true);friend('sc'+sc,525,gY-9*abs(z),gW,-gR,true)}
   else friend(s.g===6?id-35:s.g===4?'sc'+sc:'ff'+ff,gX,gY,gW,gR,true)
  }
  if(steamOn){steam(x-79,y-w*.54);steam(x+80,y-w*.5,.7)}
  for(let f of extra)f()
 }
 const cues={1:'start gear light',2:'clink jam',3:'light laugh',4:'squeak laugh',5:'tick steam',6:'back stop clink',7:'start light stop',8:'wipe wipe',9:'gear tick',10:'gear steam stop',11:'jam snap gear start',12:'snore snore clink',13:'squeak back',14:'roll roll',15:'gear steam',16:'snap hit',23:'steam snap',24:'gear jam snap',27:'steam clink jam',28:'light steam',29:'gear snap',31:'gear steam jam',33:'roll hit',34:'gear clink jam',47:'snap roll',48:'snore snore jam',52:'hit jam',57:'roll stop',59:'start light gear laugh stop'};
 function play(key){
  id=+key;t=0;last=0;frame=0;let sc=scenes[id];
  events=(cues[id]||(sc.g===2?'start light stop':id?'gear clink laugh':'')).split(' ').filter(Boolean).map((name,i,arr)=>[sc.duration*(.08+.74*i/max(1,arr.length-1)),name]);
  if([2,4,5,6].includes(id))heat=min(99,heat+13);
  render();change(id)
 }
 function tick(){
  if(gone||paused||document.hidden||still)return;
  t+=.1;frame++;
  const jam=id===11&&t>.9&&t<5,reverse=id===6||id===21;
  const speed=jam?0:rate*(id===0?.19:id===2||id===24?1.7:.94)*(reverse?-1:1);
  angle+=speed*.37;
  heat=max(0,min(100,heat+(id===0?-.28:abs(speed)*.15)));
  if(id===0&&heat>=94&&t>1){play(11);return}
  while(events.length&&events[0][0]<=t)emit(events.shift()[1]);
  if(id&&frame%12===0&&abs(speed)>.2&&t<3.7)emit('tick');
  if(id&&t>=scenes[id].duration){
   if([11,27,10].includes(id))heat=24;
   if(heat>=94&&id!==7&&id!==11&&id<7){play(11);return}
   play(0);return
  }
  render()
 }
 const timer=setInterval(tick,100);
 Promise.all(Object.values(pictures).map(im=>im.complete?null:new Promise(ok=>{im.onload=im.onerror=ok}))).then(()=>{if(!gone)render()});
 return {play,tick,render,get id(){return id},get heat(){return heat},set heat(v){heat=+v;render()},set rate(v){rate=+v},set lamp(v){lamp=v;render()},set paused(v){paused=v},set still(v){if(still!==v){still=v;render()}},close(){gone=true;clearInterval(timer)}}
}
let live;
function mount(el){
 const cv=document.createElement('canvas');cv.width=640;cv.height=740;cv.className='pj-screen';cv.setAttribute('aria-hidden','true');el.append(cv);
 let current,connected,previous={},busy=false,wait=4,bag=[],rare=[],lastGroup=0,elapsed=0;
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 const blocked=()=>!connected||!current||current.pausedAt||current.stage?.actors===false||document.hidden;
 const quiet=()=>motion.matches||current.stage?.calm;
 const photo=()=>[2,6,7].includes(current.currentRound?.kind)&&['playing','judging'].includes(current.phase);
 function show(v){busy=v;el.classList.toggle('pj-on',v);cv.hidden=!v}
 const a=actor(cv,k=>{if(busy&&!blocked()&&!quiet()&&!photo())window.dispatchEvent(new CustomEvent('pj-sound',{detail:k}))},key=>{if(!key){show(false);wait=8+Math.random()*9}});
 show(false);a.paused=true;
 function begin(k){elapsed=0;show(true);a.paused=false;a.play(k)}
 function pick(){
  const r=Math.random();if(r<.018)return 59;
  const b=r<.16?rare:bag;
  if(!b.length)b.push(...scenes.filter(s=>b===rare?s.id>=47&&s.id<59:s.id>=8&&s.id<47).map(s=>s.id));
  return b.splice(Math.floor(Math.random()*b.length),1)[0]
 }
 function update(s,on,clock=Date.now){
  current=s;connected=on;
  const q=s.currentRound||{},buzz=s.buzz||{},now=clock(),lead=Math.sign(s.teams.a.score-s.teams.b.score);
  let next={round:q.id,phase:s.phase,lead,buzz:buzz.serverTimestamp,miss:q.lastMiss?.at,over:s.over};
  const fresh=q.id!==previous.round,changed=fresh||s.phase!==previous.phase;
  if(s.stage?.actors===false||photo()){show(false);a.paused=true;previous=next;return}
  a.paused=!!blocked()||!busy;a.still=!!quiet();
  if(blocked())return;
  if(s.over&&!previous.over)begin(7);
  else if(changed&&s.phase==='results')begin(previous.lead*lead<0?6:q.delta?.a>0||q.delta?.b>0?3:q.delta?.a<0||q.delta?.b<0?4:9);
  else if(next.miss&&next.miss!==previous.miss&&now-next.miss<2400)begin(4);
  else if(buzz.winner&&next.buzz!==previous.buzz&&now-next.buzz<2400)begin(2);
  else if(changed&&s.phase==='intro')begin(1);
  else if(changed&&s.phase==='playing'&&previous.phase==='intro'){
   if(q.number>1&&q.number%3===0&&abs(s.teams.a.score-s.teams.b.score)<=10)begin(5);
   else{show(false);wait=4+Math.random()*5}
  }
  previous=next
 }
 const timer=setInterval(()=>{
  if(!current)return;
  a.paused=!!blocked()||!busy;if(blocked())return;
  a.still=!!quiet();
  if(busy){elapsed+=.25;if(quiet()&&elapsed>=3.5)show(false);return}
  if(quiet()||photo()||current.over||!['playing','lobby'].includes(current.phase))return;
  wait-=.25;
  if(wait<=0){
   if(el.classList.contains('sc-suspend-ff')&&el.classList.contains('sc-active'))return;
   begin(lastGroup++?pick():26)
  }
 },250);
 return {update,close(){clearInterval(timer);a.close();cv.remove();el.classList.remove('pj-on')}}
}
return {scenes,actor,sound,watch(el,s,on,clock){if(!live)live=mount(el);live.update(s,on,clock)},close(){live?.close();live=null}}
})();
