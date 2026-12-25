// The landscape is drawn directly at sprite resolution, including its silhouettes.
(() => {
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const sky = document.createElement('canvas');
  sky.className = 'island-sky';
  sky.setAttribute('aria-hidden','true');
  const ctx = sky.getContext('2d');
  let tick, frame = 0, scene, signature = '';
  const dark = () => root.dataset.mode === 'dark' || document.body.dataset.mdColorScheme === 'slate';
  const pixel = () => root.dataset.style === 'pixel';
  function landscape(w,h,night) {
    let seed = 151;
    const rand = n => (seed = seed * 16807 % 2147483647) % n;
    const line = Math.floor(h*.52);
    const sun = Math.floor(w*.755), sy = Math.floor(h*.26);
    const still = document.createElement('canvas');
    still.width = w; still.height = h;
    const c = still.getContext('2d');
    const dot = (x,y,a,b,color) => { c.fillStyle=color; c.fillRect(Math.floor(x),Math.floor(y),a,b); };
    const colors = night ? ['#171739','#292264','#453979','#8565ab','#f09897','#403f86','#182448'] :
      ['#60b8f5','#83d5fa','#afe7fa','#ffe7c1','#ffb380','#53b7d1','#305f98'];
    const gradient=c.createLinearGradient(0,0,0,h);
    [0,.19,.32,.46,.519,.52,1].forEach((y,i)=>gradient.addColorStop(y,colors[i]));
    for(let y=0;y<h;y+=3) dot(0,y,w,3,gradient);
    const r=Math.round(Math.min(w*.15,h*.118));
    for(let n=3;n>=0;n--){
      const radius=r+n*6;
      for(let y=-radius;y<=radius;y++){
        const x=Math.round(Math.sqrt(radius*radius-y*y));
        dot(sun-x,sy+y,2*x,1,n?'#fff0bc24':night?'#fff7db':'#fff5ad');
      }
    }
    if(night)for(let i=0;i<23;i++){
      const x=rand(r*2)-r,y=rand(r*2)-r;
      if(x*x+y*y<(r-4)**2) dot(sun+x,sy+y,rand(5)+1,2,'#eadcca');
    }
    const cloud = night ? ['#b77ab3','#755799','#593f89'] : ['#fffefa','#ffead9','#ffd4cc'];
    for(let i=0;i<Math.ceil(w/26);i++){
      const x=rand(w+40)-20, y=i%3===0 ? rand(Math.floor(h*.15)) : line-7-rand(Math.floor(h*.19));
      const len=rand(32)+16;
      dot(x,y,len,2,cloud[2]);
      for(let j=0;j<len;j+=3){
        const lift=Math.round(Math.sin(j/len*Math.PI)*6)+rand(3);
        dot(x+j,y-lift,4,lift+1,cloud[1]);
        dot(x+j,y-lift,4,Math.min(3,lift),cloud[0]);
      }
      dot(x-8,y+3,rand(19)+2,1,cloud[1]);
    }
    for(let i=0;i<w*2;i++){
      const y=rand(h-line),x=rand(w);
      dot(x,y+line,rand(9)+1,1,Math.abs(x-sun)<12+y*.21?'#fff1b7be':'#bcefff4a');
    }
    const pine=(x,y,size,base,tips)=>{
      dot(x,y-size,1,size,base);
      for(let j=2;j<size-1;j++){
        const width=Math.floor((j+2)/5)+(j%4===0?1:0);
        dot(x-width,y-size+j,1+width*2,1,base);
        if(j%4===0)dot(x-width,y-size+j,2,1,tips);
      }
    };
    const hills=night ? ['#685394','#423e7d','#2c316a','#192455','#101b3b'] :
      ['#989aca','#668ac3','#3489a6','#226d83','#204d69'];
    for(let k=0;k<4;k++){
      let noise=0;
      for(let x=0;x<w;x++){
        noise=Math.max(-5,Math.min(5,noise+rand(3)-1));
        const edge=Math.abs(x/w-.56)*2;
        const ridge=10*Math.sin(x*.045+k*4)+4*Math.sin(x*.13+k*2);
        const height=Math.round((edge*edge*.19+.11-.055*k)*h+ridge+noise);
        if(height<=0)continue;
        const base=line+k*4;
        dot(x,base-height,1,height+1,hills[k]);
        if(k<2 && height>h*.19) dot(x,base-height,1,rand(5)+1,night?'#9e89b0':'#ffdfd0');
        if(k>1 && rand(4)===0)pine(x,base-height+2,rand(9)+4,hills[k],hills[k-1]);
        if(x%5===0)dot(x,base+1,rand(4)+1,rand(4)+1,hills[k]+'99');
      }
    }
    for(let x=0;x<w;x++){
      const border=Math.abs(x/w-.5)*2;
      const y=Math.floor(h*(.95-.275*border**4)+Math.sin(x*.075)*4+rand(3));
      dot(x,y,1,h-y,hills[4]);
      if(rand(5)===0) pine(x,y+3,rand(17)+5+Math.floor(border**8*h*.25),hills[4],hills[3]);
      if(rand(4)===0)dot(x,y+rand(12),2,1,night?'#c894ed':'#fbd291');
    }
    const sparks=Array.from({length:Math.ceil(w/7)},()=>[rand(w),rand(line),rand(50)]);
    return t=>{
      ctx.drawImage(still,0,0);
      for(const [x,y,n] of sparks){
        const phase=(t+n)%49;
        if(phase<6||night){
          ctx.fillStyle=phase<6?'#fffbd5':'#ffffff80';
          ctx.fillRect(x,y,1,1);
          if(phase<2){ctx.fillRect(x-1,y,3,1);ctx.fillRect(x,y-2,1,5);}
        }
        const offset=n%20;
        ctx.fillStyle='#ffefc482';
        ctx.fillRect((x+Math.floor(t/2))%w,line+offset,2+(n%6),1);
      }
    };
  }
  function paint(){
    clearInterval(tick);
    if(!pixel() || document.hidden){sky.remove();return;}
    if(!sky.isConnected)document.body.prepend(sky);
    const unit=Math.max(3,Math.round(innerWidth/360));
    const w=Math.max(1,Math.ceil(innerWidth/unit)),h=Math.max(32,Math.ceil(innerHeight/unit));
    const key=[w,h,dark()].join();
    if(key!==signature){
      signature=key;
      sky.width=w;sky.height=h;
      scene=landscape(w,h,dark());
    }
    scene(frame);
    if(!reduced.matches) tick=setInterval(()=>scene(++frame),145);
  }
  const changes = new MutationObserver(paint);
  changes.observe(root,{attributes:true,attributeFilter:['data-style','data-mode']});
  changes.observe(document.body,{attributes:true,attributeFilter:['data-md-color-scheme']});
  document.addEventListener('visibilitychange',paint);
  reduced.addEventListener('change',paint);
  window.addEventListener('resize',paint);
  paint();

  // One button shuttles between threads. Keep the choice for this site.
  const shuttle=document.querySelector('.shuttle');
  let thread=0;
  try { thread=[0,1,2][localStorage.getItem('loom.thread')]||0; } catch {}
  function dress(){
    root.dataset.thread=String(thread);
    if(shuttle)shuttle.setAttribute('aria-label','切换织锦配色，当前'+['莓果','海盐','柿橙'][thread]);
  }
  dress();
  if(shuttle)shuttle.onclick=()=>{
    thread=(thread+1)%3;
    dress();
    if(!reduced.matches)shuttle.animate([{rotate:'-8deg'},{rotate:'8deg'},{rotate:'0deg'}],{duration:360});
    try{localStorage.setItem('loom.thread',thread)}catch{}
  };
})();

// A single monochrome sprite plane. A stride uses distance travelled so the feet
// stay in contact with the display when the cat changes speed.
(() => {
  const strip=document.querySelector('.night-walk');
  if(!strip)return;
  const root=document.documentElement, reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const canvas=strip.querySelector('canvas'), ctx=canvas.getContext('2d');
  const sprite=document.createElement('canvas');
  sprite.width=48;sprite.height=34;
  const pen=sprite.getContext('2d');
  const ink='#040404', rim='#dadada';
  let width=0,height=0, x=0,y=0,tx=0,ty=0,face=1,pace=0,clock=0,wait=0;
  let shown=false,timer,last,hop=-9,hurry=false,blink=1.4,prints=[],lastStep=0;
  const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
  const mid=()=>Math.floor(height*.54);
  function target(u,v,called){
    tx=clamp(Math.round(u*width),22,width-22);
    ty=clamp(Math.round(v*height),17,height-11);
    hurry=called;
    wait=0;
    if(reduce.matches){face=Math.sign(tx-x)||face;x=tx;y=ty;draw(false)}
  }
  function resize(){
    if(!strip.offsetWidth)return;
    const size=strip.clientWidth<620?3:strip.clientWidth<1100?4:5;
    const ratio=width?x/width:.32;
    width=canvas.width=Math.max(48,Math.floor(strip.clientWidth/size));
    height=canvas.height=Math.max(34,Math.floor(strip.clientHeight/size));
    x=clamp(Math.round(width*ratio),22,width-22);y=mid();
    target(.82,.56,false);
    prints=[];
    draw(false);
  }
  function box(x,y,w,h,color=ink){
    pen.fillStyle=color;pen.fillRect(Math.round(x),Math.round(y),w,h);
  }
  function draw(walk){
    ctx.clearRect(0,0,width,height);
    const jump=reduce.matches?0:Math.max(0,Math.sin(Math.PI*clamp((clock-hop)/.56,0,1)));
    const bounce=walk?Math.round(Math.sin(pace*2)*.75):0;
    const eye=clock>blink && clock<blink+.12;
    pen.clearRect(0,0,48,34);
    // Tail, hind and fore legs are independent, with the near pair out of phase.
    for(let i=0;i<15;i++){
      const curl=Math.round(Math.sin(i*.31+clock*2)*i*.23);
      box(13-Math.min(i,8)+curl,18-i,3,3);
    }
    for(let i=0;i<4;i++){
      const phase=pace+[Math.PI,0,0,Math.PI][i];
      const dx=walk?Math.round(Math.sin(phase)*3):(i%2?1:-1);
      const lift=walk?Math.round(Math.max(0,Math.cos(phase))*3):0;
      const leg=[14,17,26,29][i];
      box(leg,22,3,4);
      box(leg+Math.round(dx/2),24,3,4-lift);
      box(leg+dx,27-lift,4,2);
    }
    box(11,16+bounce,22,8);box(13,14+bounce,18,12);box(15,13+bounce,15,13);
    const head=bounce+(walk?0:Math.round(Math.sin(clock*2)*.6));
    // Stepped ear tips, cheeks and a pair of white eyes.
    for(let i=0;i<6;i++){
      box(25,4+i+head,i+1,1);box(41-i,4+i+head,i+1,1);
    }
    box(25,9+head,17,11);box(24,12+head,19,6);box(27,19+head,13,3);
    for(const mark of prints){
      ctx.fillStyle='rgba(255,255,255,'+Math.max(0,.36-(clock-mark.t)*.16)+')';
      ctx.fillRect(mark.x,mark.y,2,1);
      ctx.fillRect(mark.x+1,mark.y-1,1,1);
    }
    const cx=Math.round(x),cy=Math.round(y-6*jump);
    ctx.save();
    ctx.translate(cx,cy);ctx.scale(face,1);
    // Tint a copy, then dilate it by exactly one screen cell for the outline.
    pen.globalCompositeOperation='source-in';box(0,0,48,34,rim);
    for(const [dx,dy] of [[-1,0],[1,0],[0,-1],[0,1]]) ctx.drawImage(sprite,-24+dx,-17+dy);
    box(0,0,48,34,ink);
    pen.globalCompositeOperation='source-over';
    for(const left of [28,36]){
      if(eye)box(left,15+head,4,1,'white');
      else{
        box(left,12+head,4,5,'white');
        box(left+1,11+head,2,7,'white');
        box(left+(walk?2:1),13+head,2,3);
      }
    }
    box(26,8+head,1,2,'#8e8e8e');box(40,8+head,1,2,'#8e8e8e');
    box(16,15+bounce,5,1,'#5d5d5d');
    if(!walk)box(33,18+head,2,1,'#aaa');
    ctx.drawImage(sprite,-24,-17);
    ctx.restore();
    if(hurry){
      ctx.fillStyle='#eee';ctx.fillRect(tx-2,ty,5,1);ctx.fillRect(tx,ty-2,1,5);
    }
  }
  function frame(){
    const now=performance.now(),dt=Math.min(.1,(now-last)/1000);
    last=now;clock+=dt;
    if(clock>blink+.12)blink=clock+1.6+Math.random()*3;
    if(wait>0){
      wait-=dt;
      if(wait<=0){
        target(x>width/2?.12+Math.random()*.28:.6+Math.random()*.3,.4+Math.random()*.3,false);
      }
      draw(false);
      return;
    }
    const dx=tx-x,dy=ty-y,d=Math.hypot(dx,dy);
    if(d<.5){
      wait=1.2+Math.random()*1.5;
      if(hurry)hop=clock;
      hurry=false;
      draw(false);
      return;
    }
    if(Math.abs(dx)>.5)face=Math.sign(dx);
    const step=Math.min(d,(hurry?39:16)*dt);
    x+=dx*step/d;y+=dy*step/d;
    pace+=step*Math.PI/8;
    if(pace-lastStep>Math.PI){
      lastStep=pace;
      prints.push({x:Math.round(x-12*face),y:Math.round(y+12),t:clock});
    }
    prints=prints.filter(p=>clock-p.t<2.3);
    draw(true);
  }
  function sync(){
    clearInterval(timer);
    if(!shown||document.hidden||root.dataset.style!=='crt')return;
    resize();
    if(!reduce.matches){last=performance.now();timer=setInterval(frame,50)}
  }
  strip.onclick=e=>{
    const r=strip.getBoundingClientRect();
    if(!e.detail)return target(x>width/2?.24:.76,.52,true);
    const u=(e.clientX-r.left)/r.width,v=(e.clientY-r.top)/r.height;
    if(Math.abs(u*width-x)<20&&Math.abs(v*height-y)<14){
      hop=clock;face*=-1;wait=1.2;hurry=false;draw(false);
    }else target(u,v,true);
  };
  strip.onkeydown=e=>{
    if(['ArrowLeft','ArrowRight'].includes(e.key)){
      e.preventDefault();target(e.key==='ArrowLeft'?0:1,.54,true);
    }
  };
  new ResizeObserver(sync).observe(strip);
  new IntersectionObserver(([entry])=>{shown=entry.isIntersecting;sync()}).observe(strip);
  document.addEventListener('visibilitychange',sync);
  reduce.addEventListener('change',sync);
})();
