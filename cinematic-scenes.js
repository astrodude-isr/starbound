(() => {
  const canvas = document.querySelector('#scene-animation');
  const ctx = canvas.getContext('2d', {alpha:false});
  const overlay = document.querySelector('#action-cutscene');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const duration = 5800;
  const PI = Math.PI, TAU = PI * 2;
  let frame = 0, started = 0, scene = 'travel', hue = 205, guardian = null, rocketPaint = null;
  const launchArt=new Image();
  const launchParts={};
  // Clip the supplied illustration into independently moving pieces.
  const partPaths={
    left:'M 433 443 Q 416 475 401 510 Q 385 543 384 616 L 373 824 Q 369 859 382 881 L 391 905 Q 421 923 454 901 L 465 868 L 459 510 Q 451 478 433 443 Z',
    right:'M 590 443 Q 612 480 626 513 Q 643 553 643 619 L 656 828 Q 660 860 644 882 L 635 905 Q 603 921 573 901 L 562 868 L 566 510 Q 578 475 590 443 Z',
    stage:'M 456 461 L 570 461 L 570 817 Q 574 846 555 864 L 552 893 Q 516 922 474 895 L 469 862 Q 451 848 454 815 Z',
    fairLeft:'M 512 22 Q 473 50 451 119 Q 445 141 446 178 L 446 434 Q 447 455 461 469 L 512 469 Z',
    fairRight:'M 512 22 Q 551 50 573 119 Q 579 141 578 178 L 578 434 Q 577 455 563 469 L 512 469 Z'
  };
  launchArt.onload=()=>{
    for(const [name,path] of Object.entries(partPaths)){
      const layer=document.createElement('canvas');
      layer.width=1024;layer.height=930;
      const paint=layer.getContext('2d');
      paint.clip(new Path2D(path));paint.drawImage(launchArt,0,0);
      launchParts[name]=layer;
    }
  };
  launchArt.src='mars-launch.png';
  const clamp = (v,a=0,b=1) => Math.max(a,Math.min(b,v));
  const smooth = v => { v=clamp(v); return v*v*(3-2*v); };
  const mix = (a,b,t) => a+(b-a)*t;
  const hash = (x,y) => {
    const n=Math.sin(x*127.1+y*311.7+19.3)*43758.5453;
    return n-Math.floor(n);
  };
  function noise(x,y) {
    const ix=Math.floor(x), iy=Math.floor(y), fx=smooth(x-ix), fy=smooth(y-iy);
    return mix(mix(hash(ix,iy),hash(ix+1,iy),fx),mix(hash(ix,iy+1),hash(ix+1,iy+1),fx),fy);
  }
  function fbm(x,y) {
    return noise(x,y)*.55+noise(x*2.1+7,y*2.1)*.27+noise(x*4.3,y*4.3+9)*.13+noise(x*8.7,y*8.7)*.05;
  }
  function poly(points,color,stroke) {
    ctx.beginPath();
    points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
    ctx.closePath(); ctx.fillStyle=color; ctx.fill();
    if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=.7;ctx.stroke();}
  }
  function glow(x,y,r,color) {
    if(r<=0)return;
    const g=ctx.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color);g.addColorStop(1,'transparent');
    ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);
  }
  function ellipse(x,y,rx,ry,color) {
    ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,TAU);ctx.fillStyle=color;ctx.fill();
  }
  function ring(x,y,r,color,rotation=0) {
    ctx.save();ctx.translate(x,y);ctx.rotate(rotation);
    ctx.beginPath();ctx.arc(0,0,r,0,TAU);ctx.strokeStyle=color;
    ctx.lineWidth=1.5;ctx.setLineDash([25,7,3,9]);ctx.stroke();ctx.restore();
  }
  function colorHue(hex) {
    if(!/^#[\da-f]{6}$/i.test(hex||''))return 205;
    const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);
    const [r,g,b]=rgb, max=Math.max(...rgb), min=Math.min(...rgb), d=max-min;
    if(d<.04)return 205;
    return ((max===r?(g-b)/d:max===g?(b-r)/d+2:(r-g)/d+4)*60+360)%360;
  }
  function kind(title,label) {
    const s=(title+' '+label).toUpperCase();
    if(/WARP|TRANSIT/.test(s))return 'warp';
    if(/PLANETFALL|LANDING/.test(s))return 'landing';
    if(/LAUNCH SEQUENCE/.test(s))return 'launch';
    if(/ORBIT|DEPARTURE|EXTRACTION/.test(s))return 'departure';
    if(/AIRLOCK|BOARDING/.test(s))return 'dock';
    if(/CONTACT|ALIEN ENCOUNTER/.test(s))return 'contact';
    if(/RESONANCE|SIGNAL|MEMORY ECHO/.test(s))return 'signal';
    if(/ASTEROID DRIFT|DEBRIS FIELD/.test(s))return 'asteroids';
    if(/VICTORY|GUARDIAN|REMEMBER/.test(s))return 'victory';
    if(/REPAIRED|INSTALLED|FLIGHT RESUMED/.test(s))return 'repair';
    if(/ARTIFACT|DISCOVERY|RECOVERED|ARMORY/.test(s))return 'discovery';
    return 'travel';
  }

  // Paint reusable sky and planet textures once for the current world.
  let skyImage, planetImage, textureHue=-1;
  function textures(h) {
    h=Math.round(h/10)*10%360;
    if(textureHue===h)return;
    textureHue=h;
    skyImage=document.createElement('canvas');skyImage.width=560;skyImage.height=336;
    let c=skyImage.getContext('2d'), img=c.createImageData(560,336);
    for(let y=0;y<336;y++)for(let x=0;x<560;x++){
      const u=x/560,v=y/336;
      const band=Math.exp(-Math.pow((v-.48+Math.sin(u*4.2)*.24)/.25,2));
      const cloud=fbm(u*5+12,v*5+4), dust=fbm(u*17,v*17);
      const a=band*cloud*cloud, i=(y*560+x)*4;
      img.data[i]=5+a*74+dust*4;
      img.data[i+1]=8+a*49+dust*5;
      img.data[i+2]=19+a*112+dust*9;
      img.data[i+3]=255;
    }
    c.putImageData(img,0,0);
    planetImage=document.createElement('canvas');planetImage.width=planetImage.height=360;
    c=planetImage.getContext('2d');img=c.createImageData(360,360);
    for(let y=0;y<360;y++)for(let x=0;x<360;x++){
      const nx=(x-179.5)/177,ny=(y-179.5)/177,d=nx*nx+ny*ny;
      if(d>1)continue;
      const nz=Math.sqrt(1-d),lon=Math.atan2(nx,nz),lat=Math.asin(ny);
      const land=fbm(lon*3.2+15,lat*4.1+7);
      const cloud=smooth((fbm(lon*8+34,lat*10+3)-.49)*5);
      const light=clamp(-nx*.48-ny*.55+nz*.65,.06,1);
      const rim=Math.pow(1-nz,3)*.6, i=(y*360+x)*4;
      const ground=land>.49, base=ground?[55+land*72,70+land*65,57+land*55]:[22,63+land*26,105+land*48];
      const tint=h/360, rgb=[.5+.5*Math.cos(TAU*(tint-.0)),.5+.5*Math.cos(TAU*(tint-.33)),.5+.5*Math.cos(TAU*(tint-.67))];
      for(let k=0;k<3;k++)img.data[i+k]=clamp((base[k]*.72+rgb[k]*50+cloud*75)*light+rim*(k===2?110:55),0,255);
      img.data[i+3]=255;
    }
    c.putImageData(img,0,0);
  }
  const stars=Array.from({length:300},(_,i)=>({
    x:hash(i,1),y:hash(i,2),z:.2+hash(i,3)*.8,r:.5+hash(i,4)*1.5
  }));
  function space(t,speed=1) {
    ctx.drawImage(skyImage,-35+Math.sin(t*.3)*15,-18,1070,636);
    for(const s of stars){
      const x=((s.x*1080-t*speed*85*s.z)%1080+1080)%1080-40;
      const y=s.y*600, r=s.r*s.z;
      ctx.fillStyle='rgba(207,226,255,'+(.35+s.z*.55)+')';
      if(speed>3)ctx.fillRect(x,y,r*speed*1.5,r*.65);
      else {ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill();}
    }
  }
  function world(x,y,r) {
    glow(x,y,r*1.18,'rgba(96,178,255,.23)');
    ctx.drawImage(planetImage,x-r,y-r,r*2,r*2);
    ctx.save();ctx.strokeStyle='rgba(115,195,255,.65)';ctx.lineWidth=Math.max(1,r*.012);
    ctx.beginPath();ctx.arc(x,y,r*.985,PI*1.03,PI*1.9);ctx.stroke();ctx.restore();
  }

  // A small shaded 3D mesh gives the craft a changing silhouette as the camera moves.
  const faces=[];
  function face(v,c,edge=false){faces.push({v,c,edge});}
  const cross=(x,w,h)=>Array.from({length:8},(_,i)=>{
    const a=TAU*i/8;return [x,Math.cos(a)*h,Math.sin(a)*w];
  });
  const sections=[cross(-1.65,.42,.35),cross(-.8,.65,.49),cross(.55,.51,.42),cross(1.65,.25,.23),cross(2.2,.025,.025)];
  for(let j=0;j<sections.length-1;j++)for(let i=0;i<8;i++){
    const n=(i+1)%8;
    face([sections[j][i],sections[j][n],sections[j+1][n],sections[j+1][i]],j===2?'#b38b48':i===0||i===7?'#51545d':'#252934',true);
  }
  for(const side of [-1,1]){
    const wing=[[-1.35,0,side*.35],[-1.8,-.12,side*1.65],[-.65,.05,side*1.4],[.48,.03,side*.42]];
    face(wing,'#c79c52',true);
    face([wing[1],wing[2],[-.7,-.09,side*1.35]],'#60482d');
    face([[-1.5,.04,side*1.55],[-1.8,.36,side*1.65],[-.95,.07,side*1.35]],'#dcb66a',true);
  }
  const glass=[[-.55,.43,-.32],[-.55,.43,.32],[.25,.72,.26],[.8,.4,0],[.25,.72,-.26]];
  face(glass,'#52a6bd',true);
  face([glass[0],glass[4],glass[3],[-.7,.43,0]],'#39758d');
  function craft(x,y,size,yaw,pitch,roll,t,withBoosters=true) {
    if(window.StarboundRocket){
      ctx.save();ctx.translate(x,y);ctx.rotate(PI/2+pitch*.25+roll*.15);
      const scale=size*3.85/52;ctx.scale(scale,scale);
      const flame=ctx.createLinearGradient(0,22,0,47+Math.sin(t*30)*3);
      flame.addColorStop(0,'#fff9d8');flame.addColorStop(.3,'#ffbd55');
      flame.addColorStop(1,'#fa642200');
      for(const dx of (withBoosters?[-9,0,9]:[0])){
        poly([[dx-2.6,22],[dx,47+Math.sin(t*30+dx)*3],[dx+2.6,22]],flame);
      }
      if(window.StarboundRocket.draw(ctx,rocketPaint,withBoosters)){ctx.restore();return;}
      ctx.restore();
    }
    const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch),cr=Math.cos(roll),sr=Math.sin(roll);
    function rotate(v){
      let [a,b,c]=v;
      [b,c]=[b*cr-c*sr,b*sr+c*cr];
      [a,b]=[a*cp-b*sp,a*sp+b*cp];
      return [a*cy+c*sy,b,-a*sy+c*cy];
    }
    function project(v){const [a,b,c]=v, f=8/(8-c);return [x+a*size*f,y-b*size*f,c];}
    const tail=project(rotate([-1.65,0,0])), trail=project(rotate([-4.5-Math.sin(t*31)*.3,0,0]));
    glow(tail[0],tail[1],size*.85,'rgba(78,181,255,.55)');
    const flame=ctx.createLinearGradient(trail[0],trail[1],tail[0],tail[1]);
    flame.addColorStop(0,'rgba(70,162,255,0)');flame.addColorStop(.7,'rgba(80,201,255,.7)');flame.addColorStop(1,'#e3ffff');
    poly([[tail[0],tail[1]-size*.19],[trail[0],trail[1]],[tail[0],tail[1]+size*.19]],flame);
    const sorted=faces.map(f=>{
      const v=f.v.map(rotate), a=v[0],b=v[1],c=v[2];
      const u=b.map((q,i)=>q-a[i]),w=c.map((q,i)=>q-a[i]);
      const n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];
      const len=Math.hypot(...n)||1, light=.52+.48*Math.abs((n[1]*.7+n[2]*.5-n[0]*.3)/len);
      const rgb=[1,3,5].map(i=>Math.round(parseInt(f.c.slice(i,i+2),16)*light));
      return {v:v.map(project),z:v.reduce((sum,q)=>sum+q[2],0)/v.length,color:'rgb('+rgb.join(',')+')',edge:f.edge};
    }).sort((a,b)=>a.z-b.z);
    for(const f of sorted)poly(f.v,f.color,f.edge?'rgba(246,208,133,.4)':null);
    const glint=project(rotate([.18,.69,.1]));
    glow(glint[0],glint[1],size*.23,'rgba(183,240,255,.65)');
  }

  // Cache the landscape geometry so the camera can move smoothly on phones.
  const heights=new Map();
  function groundHeight(x,z) {
    const key=x+','+z;
    if(!heights.has(key))heights.set(key,(fbm(x*.12,z*.12)-.45)*3.2);
    return heights.get(key);
  }
  function terrain(t,descending) {
    const horizon=220, camera=descending?mix(12,5,t):mix(5,12,t);
    const color=textureHue;
    const sky=ctx.createLinearGradient(0,0,0,420);
    sky.addColorStop(0,'#081126');sky.addColorStop(.53,'hsl('+color+',48%,29%)');
    sky.addColorStop(.7,'hsl('+((color+28)%360)+',49%,52%)');sky.addColorStop(1,'#192534');
    ctx.fillStyle=sky;ctx.fillRect(0,0,1000,600);
    glow(770,175,115,'rgba(255,207,140,.46)');
    ellipse(770,175,18,18,'#ffe4b0');
    for(let layer=0;layer<3;layer++){
      ctx.beginPath();ctx.moveTo(0,600);ctx.lineTo(0,horizon+25+layer*17);
      for(let x=0;x<=1020;x+=12){
        const y=horizon+25+layer*17-(fbm(x*.006+layer*11+t*.13,layer*4)*65);
        ctx.lineTo(x,y);
      }
      ctx.lineTo(1000,600);ctx.closePath();
      ctx.fillStyle='hsl('+color+',28%,'+(32-layer*6)+'%)';ctx.fill();
    }
    const project=(x,z)=>{
      const depth=z+9, height=groundHeight(x,z);
      const f=550/depth;
      return [500+(x-t*2)*f,horizon+(camera-height)*f,height];
    };
    for(let z=76;z>=0;z-=4)for(let x=-56;x<56;x+=4){
      const a=project(x,z),b=project(x+4,z),c=project(x+4,z+4),d=project(x,z+4);
      const h=clamp(25+a[2]*6+hash(x,z)*4,12,45);
      poly([a,b,c,d],'hsl('+color+',30%,'+h+'%)');
      poly([a,c,d],'hsl('+color+',29%,'+(h-2)+'%)');
    }
  }

  let marsTexture;
  function mars(x,y,r) {
    if(!marsTexture){
      marsTexture=document.createElement('canvas');marsTexture.width=marsTexture.height=240;
      const c=marsTexture.getContext('2d'), im=c.createImageData(240,240);
      for(let j=0;j<240;j++)for(let i=0;i<240;i++){
        const nx=(i-119.5)/118,ny=(j-119.5)/118,d=nx*nx+ny*ny;
        if(d>1)continue;
        const z=Math.sqrt(1-d), n=fbm(Math.atan2(nx,z)*5+12,Math.asin(ny)*7+3);
        const light=clamp(-nx*.45-ny*.4+z*.7,.09,1), k=(j*240+i)*4;
        im.data[k]=(120+n*115)*light;im.data[k+1]=(43+n*69)*light;
        im.data[k+2]=(25+n*38)*light;im.data[k+3]=255;
      }
      c.putImageData(im,0,0);
    }
    glow(x,y,r*1.12,'rgba(221,105,60,.25)');
    ctx.drawImage(marsTexture,x-r,y-r,r*2,r*2);
  }
  function launchPlume(x,y,raw,amount=1) {
    if(amount<=0)return;
    ctx.save();ctx.globalAlpha*=amount;
    const length=155+Math.sin(raw*95+x)*18;
    glow(x,y+28,70,'rgba(255,129,33,.55)');
    const fire=ctx.createLinearGradient(0,y,0,y+length);
    fire.addColorStop(0,'#fffbe0');fire.addColorStop(.28,'#ffd46e');
    fire.addColorStop(.7,'rgba(255,101,25,.8)');fire.addColorStop(1,'rgba(255,66,10,0)');
    poly([[x-18,y],[x+18,y],[x+12,y+length*.48],[x,y+length],[x-12,y+length*.48]],fire);
    for(let i=0;i<34;i++){
      const p=(hash(i,x)+raw*2.8)%1;
      ctx.fillStyle='rgba(255,218,132,'+(1-p)+')';
      ctx.fillRect(x+(hash(i,7)-.5)*35*p,y+p*length,2,3);
    }
    ctx.restore();
  }
  function launchSequence(raw,t) {
    space(raw,1.2+raw*2);
    mars(785-35*t,180,120+12*t);
    if(!launchParts.stage){
      craft(500,290,42,-.35,.1,0,raw*8);
      return;
    }
    const boosters=smooth((raw-.28)/.25), fairing=smooth((raw-.53)/.25);
    const stageDrop=smooth((raw-.75)/.23), escape=smooth((raw-.72)/.28);
    // The illustrated stages share the same coordinate system before separation.
    ctx.save();ctx.translate(500,mix(72,52,t));ctx.scale(.31,.31);ctx.translate(-512,0);
    ctx.save();ctx.translate(0,stageDrop*690);
    launchPlume(512,902,raw,1-stageDrop);
    ctx.drawImage(launchParts.stage,0,0);ctx.restore();
    for(const [name,x,side] of [['left',420,-1],['right',608,1]]){
      ctx.save();ctx.translate(x+side*boosters*440,760+boosters*410);
      ctx.rotate(side*boosters*.85);ctx.translate(-x,-760);
      launchPlume(x,900,raw,1-boosters);
      ctx.drawImage(launchParts[name],0,0);ctx.restore();
    }
    ctx.restore();
    // The ship is visible behind the two opening fairing halves.
    if(fairing>0){
      ctx.save();ctx.globalAlpha=clamp(fairing*5);
      ctx.translate(500+escape*115,158-escape*105);
      ctx.rotate(-PI/2+escape*.55);
      craft(0,0,15+escape*5,-.25,.06,0,raw*8,false);ctx.restore();
    }
    ctx.save();ctx.translate(500,mix(72,52,t));ctx.scale(.31,.31);ctx.translate(-512,0);
    for(const [name,side] of [['fairLeft',-1],['fairRight',1]]){
      ctx.save();ctx.translate(512+side*fairing*370,469+fairing*120);
      ctx.rotate(side*fairing*.65);ctx.translate(-512,-469);
      ctx.drawImage(launchParts[name],0,0);ctx.restore();
    }
    ctx.restore();
    // Begin with the supplied Mars artwork, then transition into the staged shot.
    const artFade=1-smooth((raw-.13)/.14);
    if(artFade>0&&launchArt.complete&&launchArt.naturalWidth){
      ctx.save();ctx.globalAlpha=artFade;
      ctx.translate(500,300);ctx.scale(1+raw*.2,1+raw*.2);ctx.translate(-500,-300);
      const s=600/1536, left=500-512*s, right=500+512*s;
      ctx.save();ctx.translate(left,0);ctx.scale(-1,1);
      ctx.drawImage(launchArt,0,0,280,1536,0,0,left,600);ctx.restore();
      ctx.save();ctx.translate(1000,0);ctx.scale(-1,1);
      ctx.drawImage(launchArt,700,0,324,1536,0,0,1000-right,600);ctx.restore();
      ctx.drawImage(launchArt,left,0,1024*s,600);ctx.restore();
    }
    const phase=raw<.28?'MARS ASCENT':raw<.53?'BOOSTER SEPARATION':raw<.78?'FAIRING SEPARATION':'SHIP DEPLOYED';
    ctx.save();ctx.fillStyle='rgba(4,9,19,.72)';ctx.fillRect(410,32,180,24);
    ctx.font='10px monospace';ctx.textAlign='center';ctx.fillStyle='#f1ce83';
    ctx.fillText(phase,500,48);ctx.restore();
  }
  function guardianVictory(raw,t) {
    const color=/^#[\da-f]{6}$/i.test(guardian?.color||'')?guardian.color:'#f2c46e';
    const reveal=smooth(raw/.25), fracture=smooth((raw-.25)/.35);
    const dissolve=smooth((raw-.57)/.36), reward=smooth((raw-.67)/.22);
    terrain(.25+t*.65,true);
    // The camera pushes toward the sentinel, then pulls back as its core opens.
    const zoom=1+Math.sin(clamp(raw/.82)*PI)*.25;
    ctx.save();ctx.translate(500,295);ctx.scale(zoom,zoom);ctx.translate(-500,-295);
    ellipse(500,393,92*(1-dissolve*.6),16,'rgba(0,0,0,.38)');
    glow(500,299,115+fracture*35,color+'55');
    const outline=[[0,-77],[49,-40],[61,25],[36,60],[-36,60],[-61,25],[-49,-40]];
    const facets=outline.map((a,i)=>[a,outline[(i+1)%outline.length],[0,-4]]);
    ctx.save();ctx.translate(500,318+(1-reveal)*22);
    ctx.rotate(Math.sin(raw*17)*fracture*(1-dissolve)*.025);
    ctx.save();ctx.globalAlpha=1-dissolve;
    const pattern=guardian?.pattern||'ring';
    const crest=pattern==='frost'||pattern==='beam'?32:19;
    for(const side of [-1,1]){
      poly([[side*28,-40],[side*52,-54-crest],[side*56,-20],[side*43,-9]],'#353541',color);
      poly([[side*49,-16],[side*77,-28],[side*66,15],[side*53,29]],'#292c38',color);
    }
    ctx.restore();
    for(let i=0;i<facets.length;i++){
      const a=(i+.5)*TAU/facets.length-PI/2;
      ctx.save();
      ctx.translate(Math.cos(a)*dissolve*(65+hash(i,1)*50),
        Math.sin(a)*dissolve*65+dissolve*dissolve*32);
      ctx.rotate((hash(i,4)-.5)*dissolve*2);
      ctx.globalAlpha=1-dissolve*.86;
      const g=ctx.createLinearGradient(-35,-65,45,65);
      g.addColorStop(0,'#667080');g.addColorStop(.45,'#34242e');g.addColorStop(1,'#171b29');
      poly(facets[i],g,color);
      if(fracture>0){
        ctx.globalAlpha=fracture*(1-dissolve);
        ctx.strokeStyle='#fff0cd';ctx.lineWidth=1+fracture*2;
        ctx.beginPath();ctx.moveTo(...facets[i][0]);ctx.lineTo(0,-4);ctx.stroke();
      }
      ctx.restore();
    }
    if(dissolve<.95){
      ctx.globalAlpha=1-dissolve;
      glow(0,-4,26+fracture*28,color);
      ellipse(0,-4,9+fracture*5,9+fracture*5,'#fff2cf');
      ellipse(-17,-30,5,7,color);ellipse(17,-30,5,7,color);
    }
    ctx.restore();
    const burst=clamp((raw-.34)/.6);
    for(let i=0;i<150;i++){
      const a=hash(i,41)*TAU, r=(20+hash(i,42)*205)*burst;
      const x=500+Math.cos(a)*r, y=310+Math.sin(a)*r*.68+burst*burst*30;
      const alpha=burst*(1-burst)*2.5;
      if(alpha<=0)continue;
      ctx.fillStyle='rgba(255,220,159,'+Math.min(1,alpha)+')';
      ctx.fillRect(x,y,1+hash(i,43)*3,1+hash(i,44)*3);
    }
    if(fracture>0){
      const wave=clamp((raw-.43)/.5);
      ctx.save();ctx.globalAlpha=1-wave;
      ring(500,310,20+wave*230,color,raw*2);ctx.restore();
    }
    if(reward>0){
      const y=302-Math.sin(reward*PI/2)*35;
      glow(500,y,58*reward,'rgba(255,201,95,.65)');
      ctx.save();ctx.globalAlpha=reward;
      poly([[500,y-18],[512,y],[500,y+18],[488,y]],'#f8ce78','#fff3c9');
      ctx.restore();
    }
    ctx.restore();
  }
  function draw(raw) {
    const rect=canvas.getBoundingClientRect();
    const dpr=Math.min(devicePixelRatio||1,1.6);
    const w=Math.max(1,Math.round(rect.width*dpr)),h=Math.max(1,Math.round(rect.height*dpr));
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
    const scale=Math.max(w/1000,h/600), visible=w/scale;
    const t=smooth(raw), shot=smooth((raw-.18)/.64);
    const focus=500;
    ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#050914';ctx.fillRect(0,0,w,h);
    ctx.setTransform(scale,0,0,scale,-Math.max(0,(1000-visible)/2)*scale,(h-600*scale)/2);
    textures(hue);
    if(scene==='launch'){
      launchSequence(raw,t);
    } else if(scene==='victory'){
      guardianVictory(raw,t);
    } else if(scene==='landing'||scene==='departure'){
      const p=scene==='landing'?t:1-t;
      terrain(p,scene==='landing');
      const size=mix(20,61,p), x=mix(360,515,p), y=mix(130,350,p);
      ellipse(x+15,430,70*p,10*p,'rgba(0,0,0,.24)');
      craft(x,y,size,mix(-.55,.22,p),mix(-.3,.06,p),Math.sin(raw*PI)*.12,raw*8);
      if(p>.62)for(let i=0;i<28;i++){
        const q=(raw*1.8+hash(i,8))%1, spread=(hash(i,9)-.5)*190*q;
        ellipse(x+spread,410-q*15,2+q*5,1+q*2,'rgba(192,164,127,'+(.22*(1-q))+')');
      }
    } else if(scene==='warp'){
      space(raw,4+Math.sin(raw*PI)*24);
      glow(500,286,180,'rgba(89,169,255,.45)');
      for(let i=0;i<110;i++){
        const a=hash(i,31)*TAU, p=(hash(i,32)+raw*1.8)%1;
        const r=18+p*p*650, end=r+12+p*60*Math.sin(raw*PI);
        ctx.beginPath();ctx.moveTo(500+Math.cos(a)*r,286+Math.sin(a)*r*.6);
        ctx.lineTo(500+Math.cos(a)*end,286+Math.sin(a)*end*.6);
        ctx.strokeStyle='rgba(174,224,255,'+(.55*(1-p))+')';ctx.lineWidth=1+p*2;ctx.stroke();
      }
      for(let i=0;i<22;i++){
        const p=(i/22+raw*.65)%1, r=15+Math.pow(p,2)*670;
        ring(500,286,r,'rgba(112,194,255,'+(.5*(1-p))+')',raw*3+i);
      }
      craft(500,310,28+Math.sin(raw*PI)*10,-.4,.03,raw*.2,raw*9);
    } else {
      space(raw,scene==='travel'?1.5:.35);
      if(scene==='dock'||scene==='repair'){
        ctx.save();ctx.translate(710-50*t,260);ctx.rotate(-.08);
        poly([[-100,-115],[100,-150],[260,-80],[260,85],[90,145],[-110,95],[-145,0]],'#252a39','#bc995b');
        for(let i=0;i<5;i++){
          const x=-95+i*55;
          poly([[x,-82],[x+28,-92],[x+28,85],[x,80]],'#3c4859','#70818b');
          glow(x+12,-62,20,'rgba(105,214,255,.45)');
        }
        ctx.restore();
        craft(mix(280,515,shot),mix(330,265,shot),46,-.2,0,0,raw*8);
        ring(570,265,25+45*(1-shot),'rgba(255,206,121,.8)',raw*3);
      } else if(scene==='contact'||scene==='discovery'){
        terrain(t,true);
        if(scene==='discovery'){
          const y=265+Math.sin(raw*TAU*2)*7;
          glow(500,y,95,'rgba(85,219,255,.5)');
          poly([[500,y-48],[530,y-7],[515,y+35],[488,y+38],[470,y-6]],'#448fac','#c2f5ff');
          poly([[500,y-48],[505,y],[488,y+38],[470,y-6]],'#8fddeb');
          poly([[500,y-48],[530,y-7],[505,y]],'#c4f5ff');
          poly([[505,y],[530,y-7],[515,y+35],[488,y+38]],'#36749e');
          glow(500,y-38,17,'rgba(210,255,255,.75)');
          ring(500,y,60+Math.sin(raw*TAU*2)*9,'rgba(133,240,255,.75)',raw*5);
        }else{
          const y=260+Math.sin(raw*TAU*2)*3;
          glow(500,y,100,'rgba(108,240,191,.3)');
          const skin=ctx.createRadialGradient(485,y-20,2,500,y,58);
          skin.addColorStop(0,'#b2e9c3');skin.addColorStop(.55,'#66a68e');skin.addColorStop(1,'#294f50');
          ellipse(500,y+65,37,56,'#47766a');ellipse(500,y,51,43,skin);
          ellipse(480,y,11,18,'#152c36');ellipse(520,y,11,18,'#152c36');
          ellipse(477,y-6,3,5,'#9bf8e1');ellipse(517,y-6,3,5,'#9bf8e1');
          ring(500,y,70+Math.sin(raw*TAU*2)*7,'rgba(133,255,200,.7)',raw*3);
        }
      }else if(scene==='signal'){
        glow(500,270,135,'rgba(255,184,72,.65)');
        ellipse(500,270,40,40,'#ffe2a3');
        for(let i=0;i<4;i++)ring(500,270,52+((i*40+raw*90)%165),'rgba(255,193,92,.65)',raw*3+i);
        craft(315+40*t,340,31,-.3,.05,0,raw*8);
      }else if(scene==='asteroids'){
        for(let i=0;i<26;i++){
          const x=((hash(i,1)*1200-raw*(130+hash(i,2)*170))%1200+1200)%1200-100;
          const y=hash(i,3)*500+20,r=8+hash(i,4)*32;
          const pts=Array.from({length:7},(_,j)=>{
            const a=j*TAU/7+raw*.4, k=r*(.7+hash(i,j)*.4);
            return [x+Math.cos(a)*k,y+Math.sin(a)*k];
          });
          poly(pts,'#393942','#776c5d');
        }
        craft(410,285+Math.sin(raw*TAU)*10,38,-.3,0,.12,raw*8);
      }else{
        world(720-80*t,245,150+35*t);
        if(scene==='victory')for(let i=0;i<38;i++){
          const a=hash(i,5)*TAU,r=80+((hash(i,6)*230+raw*100)%230);
          glow(510+Math.cos(a)*r,260+Math.sin(a)*r*.6,5,'rgba(255,213,122,.8)');
        }
        const close=smooth((raw-.55)/.32);
        craft(280+170*t+close*20,310-22*Math.sin(t*PI),43+close*13,mix(-.65,.3,t),.02,.06*Math.sin(raw*PI),raw*8);
      }
    }
    // Frame the action and fade cleanly into and out of each shot.
    const vignette=ctx.createRadialGradient(500,280,170,500,280,590);
    vignette.addColorStop(0,'transparent');vignette.addColorStop(1,'rgba(0,3,12,.55)');
    ctx.fillStyle=vignette;ctx.fillRect(0,0,1000,600);
    const shade=ctx.createLinearGradient(0,360,0,600);
    shade.addColorStop(0,'transparent');shade.addColorStop(1,'rgba(2,4,12,.94)');
    ctx.fillStyle=shade;ctx.fillRect(0,360,1000,240);
    const fade=Math.max(1-smooth(raw/.12),smooth((raw-.9)/.1));
    ctx.fillStyle='rgba(2,4,10,'+(fade*.8)+')';ctx.fillRect(0,0,1000,600);
  }
  function tick(now){
    if(overlay.classList.contains('hidden'))return;
    const p=clamp((now-started)/(scene==='launch'?9000:duration));
    draw(reduced.matches ? (scene==='launch' ? .95 : .75) : p);
    if(p<1)frame=requestAnimationFrame(tick);
  }
  window.StarboundScenes={
    get duration(){return scene==='launch'?9000:duration;},
    start(title,label,context={}){
      cancelAnimationFrame(frame);
      scene=kind(title,label);hue=colorHue(context.color);guardian=context.guardian||null;
      rocketPaint=context.rocket||null;started=performance.now();
      draw(reduced.matches ? (scene==='launch' ? .95 : .75) : 0);frame=requestAnimationFrame(tick);
    },
    stop(){cancelAnimationFrame(frame);}
  };
})();
