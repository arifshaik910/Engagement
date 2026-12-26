/* Wedding portrait ASCII wallpaper. Load portrait-data-image1.js before this file. */
(() => {
  'use strict';
  const D = window.PORTRAIT_DATA;
  if (!D || !Array.isArray(D.cells) || !D.cells.length) {
    console.error('Load portrait-data-image1.js before wallpaper-image1.js');
    return;
  }
  const canvas = document.getElementById('wallpaper');
  if (!canvas) { console.error('Missing canvas id="wallpaper"'); return; }
  const ctx = canvas.getContext('2d', {alpha:false});
  if (!ctx) return;
  const cols=D.cols, rows=D.rows, sw=D.srcW, sh=D.srcH;
  const cw=sw/cols, ch=sh/rows, ramp=D.ramp;
  const cells=D.cells, count=cells.length;
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
  const hash=n=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x);};
  const x=new Float32Array(count),y=new Float32Array(count);
  const glyph=new Uint8Array(count), lum=new Uint8Array(count);
  const rgb=new Uint8Array(count*3), start=new Float32Array(count), end=new Float32Array(count);
  const sxOff=new Float32Array(count),syOff=new Float32Array(count);
  const vx=new Float32Array(count),vy=new Float32Array(count);
  for(let i=0;i<count;i++){
    const c=cells[i];
    x[i]=(c[0]+.5)*cw; y[i]=(c[1]+.5)*ch;
    glyph[i]=clamp(c[2],0,ramp.length-1); lum[i]=clamp(c[3],0,255);
    rgb[i*3]=c[4];rgb[i*3+1]=c[5];rgb[i*3+2]=c[6];
    end[i]=.3+(c[1]/Math.max(1,rows-1))*4.5+(hash(i*1.3)-.5)*.3;
    start[i]=Math.max(0,end[i]-(.45+hash(i*2.7)*.75));
  }
  let w=1,h=1,dpr=1,fit=1,ox=0,oy=0,scale=1,panX=0,panY=0;
  let elapsedOverride=null,started=performance.now(),previous=started;
  const pointer={x:-1e5,y:-1e5,active:false};
  const ripples=[];
  function resize(){
    w=Math.max(1,innerWidth);h=Math.max(1,innerHeight);
    dpr=Math.min(devicePixelRatio||1,2);
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
    canvas.style.width=w+'px';canvas.style.height=h+'px';
    fit=Math.min(w/sw,h/sh)*.96;
  }
  resize();addEventListener('resize',resize);
  addEventListener('pointermove',e=>{pointer.x=e.clientX;pointer.y=e.clientY;pointer.active=true;},{passive:true});
  addEventListener('pointerleave',()=>pointer.active=false);
  addEventListener('blur',()=>pointer.active=false);
  addEventListener('pointerdown',e=>{
    pointer.x=e.clientX;pointer.y=e.clientY;pointer.active=true;
    ripples.push({x:e.clientX,y:e.clientY,t:performance.now()});
    if(ripples.length>6)ripples.shift();
  },{passive:true});
  // Photo colors are used by default. Add ?color=0 to switch to monochrome.
  const params=new URLSearchParams(location.search);
  const useColor=params.get('color')!=='0';
  const palette=Array.from({length:24},(_,i)=>{
    const v=Math.round(25+i*230/23);
    return `rgb(${v},${v},${Math.min(255,v+3)})`;
  });
  const colors=useColor?Array.from({length:count},(_,i)=>{
    const j=i*3;return `rgb(${rgb[j]},${rgb[j+1]},${rgb[j+2]})`;
  }):null;
  function frame(now){
    const dt=clamp((now-previous)/1000,.001,.05);previous=now;
    const t=elapsedOverride===null?(now-started)/1000:elapsedOverride;
    const zoom=smooth((t-7)/3.4);
    // Whole wedding photograph stays centered and uncropped through the reveal.
    // The final zoom focuses on the couple's joined hands, not the old single face.
    const focusX=sw*.51,focusY=sh*.58;
    scale=fit*(1+.32*zoom);
    const centerX=w*.5,centerY=h*.5;
    const baseX=(w-sw*fit)/2,baseY=(h-sh*fit)/2;
    ox=baseX*(1-zoom)+(centerX-focusX*scale)*zoom;
    oy=baseY*(1-zoom)+(centerY-focusY*scale)*zoom;
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.fillStyle='#000';ctx.fillRect(0,0,w,h);
    const fontSize=Math.max(4,ch*scale*1.18);
    ctx.font=`500 ${fontSize}px Consolas,Menlo,"Courier New",monospace`;
    ctx.textAlign='center';ctx.textBaseline='middle';
    for(let i=0;i<count;i++){
      if(t<start[i])continue;
      const progress=smooth((t-start[i])/Math.max(.01,end[i]-start[i]));
      let px=x[i],py=y[i];
      if(progress<1){
        py-= (90+hash(i*3.3)*170)*(1-progress);
        px+=(hash(i*4.1)-.5)*35*(1-progress);
      }
      const screenX=ox+px*scale,screenY=oy+py*scale;
      let fx=0,fy=0;
      if(pointer.active&&t>3){
        const dx=screenX-pointer.x,dy=screenY-pointer.y;
        const dist=Math.hypot(dx,dy);
        if(dist<75&&dist>1){const a=(1-dist/75)*150;fx+=dx/dist*a;fy+=dy/dist*a;}
      }
      for(const r of ripples){
        const age=(now-r.t)/1000;
        if(age<0||age>1.1)continue;
        const dx=screenX-r.x,dy=screenY-r.y,dist=Math.hypot(dx,dy);
        const radius=age*180;
        const a=Math.max(0,1-Math.abs(dist-radius)/22)*(1-age/1.1)*110;
        if(dist>1){fx+=dx/dist*a;fy+=dy/dist*a;}
      }
      vx[i]=(vx[i]+(fx-sxOff[i]*24)*dt)*Math.exp(-7*dt);
      vy[i]=(vy[i]+(fy-syOff[i]*24)*dt)*Math.exp(-7*dt);
      sxOff[i]=clamp(sxOff[i]+vx[i]*dt,-16,16);
      syOff[i]=clamp(syOff[i]+vy[i]*dt,-16,16);
      const xx=screenX+sxOff[i],yy=screenY+syOff[i];
      if(xx<-20||xx>w+20||yy<-20||yy>h+20)continue;
      const char=ramp[glyph[i]];
      if(!char||char===' ')continue;
      ctx.globalAlpha=progress;
      ctx.fillStyle=useColor?colors[i]:palette[clamp(Math.round(lum[i]*23/255),0,23)];
      ctx.fillText(char,xx,yy);
    }
    ctx.globalAlpha=1;
    while(ripples.length&&(now-ripples[0].t)>1100)ripples.shift();
    requestAnimationFrame(frame);
  }
  window.__WALLPAPER__={
    setElapsed(t){elapsedOverride=Number.isFinite(Number(t))?Math.max(0,Number(t)):0;},
    clearElapsed(){elapsedOverride=null;started=performance.now();},
    setCursor(px,py){pointer.x=px;pointer.y=py;pointer.active=true;},
    clearCursor(){pointer.active=false;},
    setBlink(){}, // Not supported: the wedding image has no eye-region annotations.
    getStats(){return {cells:count,scale,zoomProgress:smooth(((elapsedOverride??(performance.now()-started)/1000)-7)/3.4),color:useColor};}
  };
  if(params.has('_t'))window.__WALLPAPER__.setElapsed(Number(params.get('_t')));
  requestAnimationFrame(frame);
})();
