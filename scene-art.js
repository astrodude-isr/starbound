(() => {
  const canvas = document.querySelector('#scene-animation');
  const ctx = canvas.getContext('2d');
  const overlay = document.querySelector('#action-cutscene');
  const duration = 4200;
  let frame = 0;
  let scene = 'travel';
  let started = 0;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const stars = Array.from({length: 180}, (_, i) => ({
    x: ((i * 173 + 37) % 997) / 997,
    y: ((i * 283 + 71) % 991) / 991,
    r: .5 + (i % 5) * .35,
    depth: .3 + (i % 9) / 10
  }));
  const ease = t => t * t * (3 - 2 * t);
  function kind(title, label) {
    const text = (title + ' ' + label).toUpperCase();
    if (/WARP|TRANSIT/.test(text)) return 'warp';
    if (/PLANETFALL|LANDING/.test(text)) return 'landing';
    if (/ORBIT|DEPARTURE|EXTRACTION|LAUNCH SEQUENCE/.test(text)) return 'departure';
    if (/AIRLOCK|BOARDING/.test(text)) return 'dock';
    if (/CONTACT|ALIEN ENCOUNTER/.test(text)) return 'contact';
    if (/RESONANCE|SIGNAL|MEMORY ECHO/.test(text)) return 'signal';
    if (/ASTEROID DRIFT|DEBRIS FIELD/.test(text)) return 'asteroids';
    if (/ARTIFACT|DISCOVERY|RECOVERED|ARMORY/.test(text)) return 'discovery';
    if (/VICTORY|GUARDIAN|REMEMBER/.test(text)) return 'victory';
    if (/REPAIRED|INSTALLED|FLIGHT RESUMED/.test(text)) return 'repair';
    return 'travel';
  }
  function ellipse(x, y, rx, ry, color) {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
  }
  function polygon(points, fill, stroke) {
    ctx.beginPath();
    points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.5; ctx.stroke(); }
  }
  function glow(x, y, radius, color) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
    g.addColorStop(0, color); g.addColorStop(1, 'transparent');
    ctx.fillStyle = g; ctx.fillRect(x-radius, y-radius, radius*2, radius*2);
  }
  function sky(t, speed = 1, tint = '#102034') {
    const g = ctx.createLinearGradient(0, 0, 900, 600);
    g.addColorStop(0, '#030711'); g.addColorStop(.55, tint); g.addColorStop(1, '#05060c');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 1000, 600);
    for (const s of stars) {
      const x = ((s.x * 1000 - t * 170 * speed * s.depth) % 1000 + 1000) % 1000;
      const y = s.y * 600;
      ctx.fillStyle = 'rgba(215,232,255,' + (.35 + s.depth * .45) + ')';
      if (speed > 3) ctx.fillRect(x, y, s.r * speed * 2, s.r * .65);
      else { ctx.beginPath(); ctx.arc(x, y, s.r, 0, Math.PI*2); ctx.fill(); }
    }
  }
  function planet(x, y, r, hue = 205) {
    glow(x, y, r * 1.22, 'hsla(' + hue + ',75%,58%,.35)');
    ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI*2); ctx.clip();
    const g = ctx.createRadialGradient(x-r*.5, y-r*.65, r*.05, x+r*.25, y+r*.35, r*1.5);
    g.addColorStop(0, 'hsl(' + hue + ',65%,67%)');
    g.addColorStop(.55, 'hsl(' + hue + ',55%,30%)'); g.addColorStop(1, '#070d1c');
    ctx.fillStyle = g; ctx.fillRect(x-r, y-r, r*2, r*2);
    ctx.strokeStyle = 'hsla(' + ((hue+35)%360) + ',65%,75%,.19)';
    for (let i=0; i<16; i++) {
      ctx.lineWidth = 3 + i%4 * 3; ctx.beginPath();
      ctx.moveTo(x-r*1.3, y-r+i*r/8);
      ctx.bezierCurveTo(x-r*.4,y-r*.9+i*r/8,x+r*.1,y-r*.55+i*r/8,x+r*1.2,y-r*.7+i*r/8); ctx.stroke();
    }
    ctx.restore();
  }
  function ship(x, y, angle, scale, t) {
    ctx.save(); ctx.translate(x,y); ctx.rotate(angle); ctx.scale(scale,scale);
    const flame = 35 + Math.sin(t*45)*8;
    glow(-38,0,48,'rgba(73,206,255,.5)');
    polygon([[-29,-9],[-35-flame,0],[-29,9]],'#4ebfff');
    polygon([[-29,-5],[-38-flame*.65,0],[-29,5]],'#d9ffff');
    polygon([[-18,-8],[-35,-27],[-8,-18],[10,-8]],'#a88040','#e3bf78');
    polygon([[-18,8],[-35,27],[-8,18],[10,8]],'#a88040','#e3bf78');
    polygon([[-32,-11],[-7,-17],[22,-10],[43,0],[22,10],[-7,17],[-32,11]],'#191c24','#e1b86c');
    polygon([[-9,-12],[10,-10],[24,0],[10,9],[-9,11]],'#39788e','#9eeaf4');
    ctx.restore();
  }
  function ground(t, rise, hue = 185) {
    const base = 470 - rise * 105;
    for (let layer=0; layer<3; layer++) {
      const y = base + layer*55;
      ctx.beginPath(); ctx.moveTo(0,600); ctx.lineTo(0,y);
      for (let x=0; x<=1020; x+=20) {
        const wave = Math.sin(x*.012 + layer*2 + t*.6)*25 + Math.sin(x*.029+layer)*12;
        ctx.lineTo(x,y+wave);
      }
      ctx.lineTo(1000,600); ctx.closePath();
      ctx.fillStyle = 'hsl(' + hue + ',35%,' + (22-layer*5) + '%)'; ctx.fill();
    }
  }
  function ring(x,y,r,t,color) {
    ctx.save(); ctx.translate(x,y); ctx.rotate(t*2);
    ctx.strokeStyle=color; ctx.lineWidth=2; ctx.setLineDash([12,8,2,8]);
    ctx.beginPath(); ctx.arc(0,0,r,0,Math.PI*2); ctx.stroke(); ctx.restore();
  }
  function crystal(x,y,t) {
    glow(x,y,85+Math.sin(t*9)*8,'rgba(95,223,255,.35)');
    polygon([[x,y-42],[x+21,y-5],[x+9,y+30],[x-12,y+30],[x-22,y-5]],'#429cb6','#c5faff');
    polygon([[x,y-42],[x+4,y],[x-12,y+30],[x-22,y-5]],'#8ceafa');
  }
  function draw(raw) {
    const rect = canvas.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
    const width = Math.max(1, Math.round(rect.width*dpr)), height = Math.max(1, Math.round(rect.height*dpr));
    if (canvas.width !== width || canvas.height !== height) { canvas.width=width; canvas.height=height; }
    ctx.setTransform(1,0,0,1,0,0); ctx.clearRect(0,0,width,height);
    const scale = Math.max(width/1000,height/600);
    const t = ease(raw), clock = raw * 4.2;
    const focus = scene==='landing' ? 160+530*t : scene==='departure' ? 690-530*t : scene==='travel' ? 160+350*t : scene==='dock' || scene==='repair' ? 140+335*t : 500;
    const visible = width/scale;
    const left = Math.max(0,Math.min(1000-visible,focus-visible/2));
    ctx.setTransform(scale,0,0,scale,-left*scale,(height-600*scale)/2);
    sky(clock, scene==='warp' ? 5+Math.sin(raw*Math.PI)*22 : scene==='travel' ? 2.5 : .7,
      scene==='landing' || scene==='departure' ? '#17364a' : '#101c32');
    if (scene==='landing' || scene==='departure') {
      const p = scene==='landing' ? t : 1-t;
      planet(780,100,110,190);
      ground(clock,p,185);
      ship(160+530*p,170+220*p,.3*(1-p),1.15-.3*p,clock);
      if (p>.7) glow(660,425,65*(p-.65),'rgba(255,205,119,.7)');
    } else if (scene==='warp') {
      for (let i=0;i<12;i++) ring(500,285,25+((i*54+raw*180)%650),clock+i,'rgba(99,201,255,.4)');
      glow(500,285,105,'rgba(151,220,255,.55)');
      ship(270+430*t,285,0,.9,clock);
    } else if (scene==='dock' || scene==='repair') {
      const x = 800-120*t;
      ctx.save(); ctx.translate(x,280);
      polygon([[-80,-110],[95,-145],[220,-75],[220,80],[95,145],[-80,105],[-115,0]],'#242735','#b09259');
      for(let i=0;i<4;i++) { ctx.fillStyle='#68888d'; ctx.fillRect(-70+i*48,-65,22,130); }
      ctx.restore(); ship(140+335*t,280,0,1.2,clock);
      ring(510,280,25+45*(1-t),clock,'#e3bd69');
    } else if (scene==='signal') {
      glow(500,270,145+Math.sin(clock*4)*15,'rgba(255,181,72,.65)');
      ellipse(500,270,44,44,'#ffe2a0');
      for(let i=0;i<4;i++) ring(500,270,55+((i*45+raw*95)%180),clock+i,'rgba(255,198,106,.55)');
      ship(180+190*t,330,0,.85,clock);
    } else if (scene==='asteroids') {
      for(let i=0;i<18;i++) {
        const x=((i*131-raw*(180+i%4*45))%1200+1200)%1200-100;
        const y=55+(i*83)%440, r=9+i%5*7;
        const points=Array.from({length:7},(_,j)=>{
          const a=j*Math.PI*2/7+clock*.12, d=r*(.75+((i+j*3)%5)/15);
          return [x+Math.cos(a)*d,y+Math.sin(a)*d];
        });
        polygon(points,'#35343c','#81745f');
      }
      ship(230+180*t,285+Math.sin(clock*2)*12,0,1,clock);
    } else if (scene==='discovery' || scene==='contact') {
      ground(clock,.35,215);
      if (scene==='discovery') {
        crystal(500,285-Math.sin(clock*3)*10,clock);
        ring(500,285,55+20*Math.sin(clock*4),clock,'#a0efff');
      } else {
        glow(520,280,125,'rgba(110,255,205,.28)');
        ellipse(520,335,45,62,'#477c71'); ellipse(520,255,58,49,'#7dbca8');
        ellipse(499,253,13,20,'#122b39'); ellipse(541,253,13,20,'#122b39');
        ring(520,270,75+Math.sin(clock*4)*9,clock,'#8bf3c3');
      }
    } else if (scene==='victory') {
      planet(500,320,180,265);
      for(let i=0;i<22;i++) {
        const a=i*2.4+clock*.25, r=80+((i*31+raw*200)%300);
        glow(500+Math.cos(a)*r,300+Math.sin(a)*r*.55,8,'rgba(255,205,100,.9)');
      }
      ship(150+600*t,180+30*Math.sin(t*4),0,.85,clock);
    } else {
      planet(840-220*t,260,110+60*t,205);
      ship(160+350*t,310-35*Math.sin(t*Math.PI),0,1,clock);
    }
    const shade=ctx.createLinearGradient(0,380,0,600);
    shade.addColorStop(0,'transparent'); shade.addColorStop(1,'rgba(2,4,10,.92)');
    ctx.fillStyle=shade; ctx.fillRect(0,380,1000,220);
  }
  function tick(now) {
    if (overlay.classList.contains('hidden')) return;
    const progress = Math.min(1,(now-started)/duration);
    draw(reduced.matches ? .75 : progress);
    if (progress<1) frame=requestAnimationFrame(tick);
  }
  window.StarboundScenes = {
    duration,
    start(title,label) {
      cancelAnimationFrame(frame);
      scene=kind(title,label); started=performance.now();
      draw(reduced.matches ? .75 : 0);
      frame=requestAnimationFrame(tick);
    },
    stop() { cancelAnimationFrame(frame); }
  };
})();
