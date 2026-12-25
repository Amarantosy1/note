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
