(() => {
  const art=new Image(), sprites=new Map();
  // Silhouettes from the supplied Mars launch illustration.
  const core='M 512 22 Q 473 50 451 119 Q 445 141 446 178 L 446 434 Q 447 455 461 469 L 456 469 L 454 815 Q 451 848 469 862 L 474 895 Q 516 922 552 893 L 555 864 Q 574 846 570 817 L 570 469 L 563 469 Q 577 455 578 434 L 578 178 Q 579 141 573 119 Q 551 50 512 22 Z';
  const boosters=[
    'M 433 443 Q 416 475 401 510 Q 385 543 384 616 L 373 824 Q 369 859 382 881 L 391 905 Q 421 923 454 901 L 465 868 L 459 510 Q 451 478 433 443 Z',
    'M 590 443 Q 612 480 626 513 Q 643 553 643 619 L 656 828 Q 660 860 644 882 L 635 905 Q 603 921 573 901 L 562 868 L 566 510 Q 578 475 590 443 Z'
  ];
  function sprite(paint,withBoosters){
    if(!art.complete||!art.naturalWidth)return null;
    const gold=!paint||paint.hull==='#15171a';
    const key=(withBoosters?'full':'core')+':'+(gold?'gold':paint.trim);
    if(sprites.has(key))return sprites.get(key);
    const image=document.createElement('canvas');image.width=300;image.height=910;
    const c=image.getContext('2d');
    c.translate(-365,-18);
    for(const path of [core,...(withBoosters?boosters:[])]){
      c.save();c.clip(new Path2D(path));c.drawImage(art,0,0);c.restore();
    }
    c.setTransform(1,0,0,1,0,0);
    if(!gold){
      c.globalCompositeOperation='source-atop';c.globalAlpha=.27;
      c.fillStyle=paint.trim||'#b8dfff';c.fillRect(0,0,300,910);
      c.globalAlpha=1;c.globalCompositeOperation='source-over';
    }
    sprites.set(key,image);return image;
  }
  window.StarboundRocket={
    // Draw nose-up around the origin. The caller controls rotation and scale.
    draw(ctx,paint=null,withBoosters=true){
      const image=sprite(paint,withBoosters);if(!image)return false;
      ctx.save();ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
      ctx.drawImage(image,-15,-28,30,52);ctx.restore();return true;
    }
  };
  art.src='mars-launch.png';
})();
