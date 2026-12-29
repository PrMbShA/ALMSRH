// مؤثرات أصلية قصيرة. تعمل على قناة المؤثرات الحالية ولا تنشئ قناة موسيقية.
window.ScoopSound=(()=>{
 function play(ctx,out,id,level=.62){
  if(!ctx||ctx.state!=='running'||!out||level<=0)return;
  const now=ctx.currentTime;
  function tone(f,g,d,vol=.08,type='sine',delay=0){
   const start=now+delay,o=ctx.createOscillator(),a=ctx.createGain();
   o.type=type;o.frequency.setValueAtTime(Math.max(35,f),start);
   o.frequency.exponentialRampToValueAtTime(Math.max(35,g),start+d);
   a.gain.setValueAtTime(.0001,start);a.gain.exponentialRampToValueAtTime(Math.max(.0002,vol*level),start+.012);
   a.gain.exponentialRampToValueAtTime(.0001,start+d);
   o.connect(a);a.connect(out);o.onended=()=>{o.disconnect();a.disconnect()};o.start(start);o.stop(start+d+.02);
  }
  function noise(d,vol,filter=1500,delay=0){
   const start=now+delay,a=ctx.createGain(),f=ctx.createBiquadFilter(),s=ctx.createBufferSource();
   const buf=ctx.createBuffer(1,Math.floor(ctx.sampleRate*d),ctx.sampleRate),b=buf.getChannelData(0);
   for(let i=0;i<b.length;i++)b[i]=(Math.random()*2-1)*Math.pow(1-i/b.length,1.5);
   s.buffer=buf;f.type='bandpass';f.frequency.value=filter;f.Q.value=.75;a.gain.value=vol*level;
   s.connect(f);f.connect(a);a.connect(out);s.onended=()=>{s.disconnect();f.disconnect();a.disconnect()};
   s.start(start);
  }
  switch(id){
   case 'drop':tone(780,185,.19,.15,'sine');tone(1250,410,.09,.05,'sine',.025);break;
   case 'melt':for(let i=0;i<4;i++)tone(620-i*80,130+i*15,.21,.10,'sine',i*.12);break;
   case 'ice':for(let i=0;i<4;i++)tone(1450+i*220,800+i*120,.23,.06,'triangle',i*.05);noise(.22,.09,3200);break;
   case 'crack':for(let i=0;i<5;i++)noise(.055,.15,2100+i*200,i*.048);tone(210,90,.18,.07,'triangle');break;
   case 'slide':tone(380,1550,.27,.08,'triangle');tone(1550,180,.36,.1,'sine',.28);noise(.25,.08,1100,.4);break;
   case 'snow':tone(980,390,.21,.09,'sine');noise(.16,.1,2800);tone(230,140,.11,.12,'sine',.18);break;
   case 'fire':noise(.32,.13,600);tone(85,235,.23,.09,'triangle');break;
   case 'steam':noise(.63,.18,2900);tone(1700,440,.42,.045,'sine');break;
   case 'laugh':for(let i=0;i<4;i++)tone(260+i*17,182+i*13,.12,.065,'triangle',i*.13);break;
   case 'cry':tone(380,155,.48,.085,'triangle');tone(340,105,.5,.07,'sine',.35);break;
   case 'gasp':tone(180,870,.16,.09,'triangle');tone(870,470,.11,.05,'sine',.16);break;
   case 'door':noise(.15,.10,390);tone(190,80,.2,.11,'triangle',.04);break;
   case 'cold':for(let i=0;i<6;i++)tone(380+i*25,140+i*14,.09,.045,'triangle',i*.07);break;
   case 'clap':noise(.08,.14,1700);noise(.08,.13,1300,.19);noise(.07,.15,1800,.38);break;
   case 'thud':noise(.23,.13,300);tone(150,45,.27,.13,'sine');break;
   case 'pop':tone(300,1280,.13,.11,'sine');noise(.07,.08,1300,.07);break;
   default:tone(600,300,.14,.08,'sine')
  }
 }
 return {play}
})();
