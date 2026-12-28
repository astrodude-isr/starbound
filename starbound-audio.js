(() => {
  // Synthesized effects stay available offline and require no audio downloads.
  const AudioContextClass=window.AudioContext||window.webkitAudioContext;
  let enabled=true,ctx,master,engine,low,high,noiseBuffer,flightActive=false;
  let lastPulse=0,lastClick=0;
  const voices=new Set(),sceneVoices=new Set();
  try{enabled=localStorage.getItem('starbound-sound')!=='off';}catch{}
  function init(){
    if(!AudioContextClass||ctx)return;
    try{
      ctx=new AudioContextClass();
      master=ctx.createGain();master.gain.value=0;
      const limiter=ctx.createDynamicsCompressor();
      limiter.threshold.value=-18;limiter.ratio.value=4;
      master.connect(limiter);limiter.connect(ctx.destination);
      noiseBuffer=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);
      const data=noiseBuffer.getChannelData(0);
      for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
      engine=ctx.createGain();engine.gain.value=0;
      const filter=ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=220;
      filter.connect(engine);engine.connect(master);
      low=ctx.createOscillator();low.type='sine';low.frequency.value=44;low.connect(filter);low.start();
      high=ctx.createOscillator();high.type='triangle';high.frequency.value=88;
      const overtone=ctx.createGain();overtone.gain.value=.22;
      high.connect(overtone);overtone.connect(filter);high.start();
      updateMaster();
    }catch{ctx=null;}
  }
  function updateMaster(){
    if(!ctx||!master)return;
    master.gain.setTargetAtTime(enabled&&!document.hidden ? .28 : 0,ctx.currentTime,.035);
    if(!enabled||document.hidden)stopEffects();
  }
  function unlock(){
    if(!enabled)return;
    init();
    if(ctx&&ctx.state!=='running')ctx.resume().catch(()=>{});
  }
  function register(source,gain,filter,group){
    const voice={source,gain,filter};
    voices.add(voice);if(group)sceneVoices.add(voice);
    source.onended=()=>{
      voices.delete(voice);sceneVoices.delete(voice);
      try{source.disconnect();gain.disconnect();filter?.disconnect();}catch{}
    };
  }
  function tone(from,to,seconds,volume=.2,type='sine',delay=0,group=false){
    if(!enabled||!ctx||ctx.state!=='running')return;
    const at=ctx.currentTime+delay,osc=ctx.createOscillator(),g=ctx.createGain();
    osc.type=type;osc.frequency.setValueAtTime(from,at);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20,to),at+seconds);
    g.gain.setValueAtTime(.0001,at);
    g.gain.exponentialRampToValueAtTime(Math.max(.0002,volume),at+Math.min(.025,seconds*.2));
    g.gain.exponentialRampToValueAtTime(.0001,at+seconds);
    osc.connect(g);g.connect(master);register(osc,g,null,group);
    osc.start(at);osc.stop(at+seconds+.02);
  }
  function noise(seconds,frequency,volume,delay=0,group=false){
    if(!enabled||!ctx||ctx.state!=='running')return;
    const at=ctx.currentTime+delay,src=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();
    src.buffer=noiseBuffer;f.type='lowpass';f.frequency.setValueAtTime(frequency,at);
    f.frequency.exponentialRampToValueAtTime(Math.max(60,frequency*.3),at+seconds);
    g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(volume,at+.025);
    g.gain.exponentialRampToValueAtTime(.0001,at+seconds);
    src.connect(f);f.connect(g);g.connect(master);register(src,g,f,group);
    src.start(at,0,seconds+.02);
  }
  function stopEffects(groupOnly=false){
    for(const v of [...(groupOnly?sceneVoices:voices)]){
      try{v.source.stop();}catch{}
    }
  }
  function effect(name){
    if(!enabled||!ctx)return;
    if(name==='click'){
      const now=performance.now();if(now-lastClick<55)return;lastClick=now;
      tone(620,850,.065,.13,'sine');
    }else if(name==='pulse'){
      const now=performance.now();if(now-lastPulse<105)return;lastPulse=now;
      tone(780,240,.13,.15,'triangle');noise(.07,2200,.055);
    }else if(name==='impact'){
      tone(100,42,.28,.3,'triangle');noise(.3,1000,.28);
    }else if(name==='upgrade'){
      [523,659,784,1047].forEach((n,i)=>tone(n,n*1.01,.28,.19,'sine',i*.095));
    }else if(name==='death'){
      tone(190,38,1.15,.32,'triangle');noise(.9,1200,.25);
    }
  }
  function cutscene(title,label){
    stopEffects(true);
    if(!enabled||!ctx)return;
    const s=(title+' '+label).toUpperCase();
    const group=true;
    if(/LAUNCH|DEPARTURE|ORBIT/.test(s)){
      noise(1.7,450,.28,0,group);tone(48,125,1.8,.24,'sine',0,group);
      tone(350,740,.55,.13,'triangle',1.4,group);
    }else if(/WARP|TRANSIT/.test(s)){
      tone(95,1100,1.25,.24,'sine',0,group);noise(1.3,2800,.18,0,group);
      tone(900,160,.55,.16,'triangle',1.15,group);
    }else if(/LANDING|PLANETFALL/.test(s)){
      tone(310,58,1.4,.23,'triangle',0,group);noise(1.3,700,.19,0,group);
      tone(75,48,.25,.24,'sine',1.3,group);
    }else if(/VICTORY|GUARDIAN|RECOVERED|DISCOVERY/.test(s)){
      noise(.55,1500,.17,0,group);
      [392,523,659,784].forEach((n,i)=>tone(n,n*1.005,.55,.17,'sine',i*.12,group));
    }else if(/SIGNAL|RESONANCE|CONTACT/.test(s)){
      [440,660,880].forEach((n,i)=>tone(n,n*.99,.38,.15,'sine',i*.18,group));
    }else{
      tone(210,440,.35,.14,'triangle',0,group);tone(660,590,.3,.11,'sine',.25,group);
    }
  }
  function flight(active,speed=0,boost=false){
    flightActive=active;
    if(!ctx||!engine)return;
    const now=ctx.currentTime, on=active&&enabled&&!document.hidden;
    const power=Math.max(0,Math.min(1,speed||0));
    engine.gain.setTargetAtTime(on?(.035+power*.045+(boost ? .035 : 0)):0,now,.12);
    low.frequency.setTargetAtTime(42+power*23+(boost?15:0),now,.15);
    high.frequency.setTargetAtTime(84+power*46+(boost?30:0),now,.15);
  }
  function toggle(){
    enabled=!enabled;
    try{localStorage.setItem('starbound-sound',enabled?'on':'off');}catch{}
    if(enabled)unlock();
    updateMaster();if(enabled)effect('click');
    return enabled;
  }
  for(const event of ['pointerdown','pointerup','touchend','keydown'])
    window.addEventListener(event,unlock,{capture:true,passive:true});
  document.addEventListener('visibilitychange',()=>{
    updateMaster();if(document.hidden)flight(false);
  });
  document.addEventListener('click',e=>{
    if(e.target.closest('button, [role="button"]')&&!e.target.closest('#sound-toggle'))effect('click');
  },true);
  window.StarboundAudio={effect,cutscene,flight,toggle,stopScene:()=>stopEffects(true),get enabled(){return enabled;}};
})();
