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

  // One button shuttles between threads. Reuse the public preference when available.
  const shuttle=document.querySelector('.shuttle');
  let thread=0;
  try { thread=[0,1,2][window.amaPrefs?.state.thread ?? localStorage.getItem('loom.thread')]||0; } catch {}
  function dress(){
    root.dataset.thread=String(thread);
    if(shuttle)shuttle.setAttribute('aria-label','切换织锦配色，当前'+['莓果','海盐','柿橙'][thread]);
  }
  dress();
  window.addEventListener('appearance-change',({detail})=>{
    if(detail.thread!==undefined){thread=Number(detail.thread);dress()}
  });
  if(shuttle)shuttle.onclick=()=>{
    thread=(thread+1)%3;
    dress();
    if(!reduced.matches)shuttle.animate([{rotate:'-8deg'},{rotate:'8deg'},{rotate:'0deg'}],{duration:360});
    if(window.amaPrefs)window.amaPrefs.save('thread',String(thread));
    else try{localStorage.setItem('loom.thread',thread)}catch{}
  };
})();

// Page coordinates are measured in CSS pixels at the cat's feet. Only the
// small sprite moves. It never receives or cancels pointer events.
(() => {
  const root=document.documentElement;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const strip=document.querySelector('.night-walk');
  const canvas=strip?.querySelector('canvas') || document.createElement('canvas');
  const ctx=canvas.getContext('2d');
  canvas.width=64;canvas.height=49;
  canvas.className='roaming-cat';
  canvas.setAttribute('aria-hidden','true');
  const stamp=document.createElement('canvas');
  stamp.width=52;stamp.height=38;
  const pen=stamp.getContext('2d');
  const ink='#030303',clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
  const rand=(lo,hi)=>lo+Math.random()*(hi-lo);
  const article=!strip;
  const blocked='a,button,input,textarea,select,summary,pre,code,video,iframe,[contenteditable],[role="button"],[role="slider"],[popover],dialog,label';
  let unit=3,wide=0,tall=0,x=0,y=0,face=1,stride=0,clock=0,blink=2;
  let state='idle',age=0,duration=1,base,goal,flight,stops=0,nextNap=18;
  let mouse=null,bat=0,heart=-5,scrollY0=0,layoutDirty=false;
  let active=false,raf=0,last=0,resizeFrame=0,manual=false;
  const edge=()=>22*unit;
  const floor=()=>tall-5;
  const withinX=v=>clamp(v,edge(),wide-edge());
  const withinY=v=>clamp(v,30*unit,floor());
  const moving=()=>['walk','crouch','jump','land'].includes(state);
  function pose(name,seconds){
    state=name;age=0;duration=seconds;
    canvas.dataset.action=name;
  }
  function box(x,y,w,h,color=ink){
    pen.fillStyle=color;
    pen.fillRect(Math.round(x),Math.round(y),w,h);
  }
  function dot(x,y,w,h,color='#fff'){
    ctx.fillStyle=color;
    ctx.fillRect(Math.round(x),Math.round(y),w,h);
  }
  function draw(){
    const walking=state==='walk', jumping=state==='jump';
    const sleeping=state==='sleep', grooming=state==='wash', stretching=state==='stretch';
    const seated=state==='sit'||grooming||state==='paw';
    const phase=clamp(age/duration,0,1);
    const pulse=Math.sin(Math.PI*phase);
    const curl=sleeping?clamp(age*2.6,0,1):stretching?1-phase:0;
    const fold=state==='crouch'?phase:state==='land'?pulse:0;
    const reach=stretching?pulse:0;
    const tuck=jumping?pulse:0;
    const bob=walking?Math.round(Math.sin(stride*2)*.75):0;
    const breath=Math.round(Math.sin(clock*(sleeping?2.4:3.4))*.64);
    const alert=mouse&&clock-mouse.time<2.6&&!sleeping;
    const lookX=alert?clamp(face*(mouse.x-x)/unit/17,-1,1):walking?.7:0;
    const lookY=alert?clamp((mouse.y-y+16*unit)/unit/14,-1,1):0;
    const pat=clock-heart<.85;
    const lick=grooming?Math.max(0,Math.sin(age*10)):0;
    const swat=state==='paw'?Math.sin(Math.PI*phase)**2:0;
    const back=Math.round(15+bob+5*curl+4*fold-3*reach+breath*curl);
    const hx=Math.round(26+(seated?-3:0)+lookX*1.4+2*reach);
    const hy=Math.round(5+bob+(seated?-1:0)+8*curl+4*fold+3*reach+lookY+2*lick+(walking?0:breath));
    pen.clearRect(0,0,52,38);
    // Bend the tail from the rump. At rest it wraps around the paws.
    for(let i=0;i<16;i++){
      const t=i/15;
      const sweep=Math.sin(t*3.8+clock*2.6)*t*3;
      const down=seated||sleeping;
      const tailX=down?15-10*Math.sin(3*t):14-10*Math.sin(t*1.85)+sweep;
      const tailY=down?22+6*Math.sin(t*1.7)+t*breath:back+4-i*.9+4*tuck*t+2*Math.sin(clock*2)*t;
      box(tailX,tailY,3,3);
    }
    // Diagonal leg pairs alternate extension. Fold all four under the body in flight.
    if(seated){
      box(13,21,14,10);box(15,16,12,14);box(23,20,10,11);
      box(19,29,6,2);box(30,29,5,2);
    }else if(curl>.6){
      box(13,25,24,6);box(35,28,6,3);
    }else{
      for(let i=0;i<4;i++){
        const a=stride+[Math.PI,0,0,Math.PI][i];
        const leg=[15,19,28,31][i];
        const dx=Math.round((walking?Math.sin(a)*3:i%2?1:-1)+(i<2?-3:5)*(tuck+reach));
        const lift=Math.round((walking?Math.max(0,Math.cos(a))*3:0)+tuck*5);
        box(leg,22,3,5);box(leg+Math.round(dx/2),25-lift/2,3,5-lift/2);
        box(leg+dx,29-lift,4,2);
      }
    }
    box(12,back+2,21,9);box(14,back,17,12);box(17,back-1,12,9);
    if(stretching)box(22,19,10,8);
    for(let i=0;i<6;i++){
      box(hx,hy+i,i+1,1);box(hx+16-i,hy+i,i+1,1);
    }
    box(hx,hy+5,17,11);box(hx-1,hy+8,19,6);box(hx+2,hy+15,13,3);
    const pawX=hx+9+Math.round(8*swat);
    const pawY=22-Math.round(swat*7+lick*2);
    if(swat||grooming){
      for(let j=0;j<9;j++)box(29+(pawX-29)*j/8,25+(pawY-25)*j/8,3,3);
      box(pawX,pawY,4,4);
    }
    // One-cell rim keeps a black silhouette legible over the black matrix.
    ctx.clearRect(0,0,64,49);
    ctx.save();ctx.translate(32,43);ctx.scale(face,1);
    pen.globalCompositeOperation='source-in';box(0,0,52,38,'#e5e5e5');
    for(const [dx,dy] of [[-1,0],[1,0],[0,-1],[0,1]])ctx.drawImage(stamp,-25+dx,-32+dy);
    box(0,0,52,38,ink);pen.globalCompositeOperation='source-over';
    const closed=sleeping||stretching||grooming||pat||(clock>blink&&clock<blink+.13);
    for(const left of [hx+3,hx+11]){
      if(closed){
        box(left,hy+11,4,1,'white');
        if(!sleeping){box(left+1,hy+10,2,1,'white')}
      }else{
        box(left,hy+8,4,5,'white');box(left+1,hy+7,2,7,'white');
        box(left+1+Math.round(lookX),hy+9+Math.round(lookY),2,3);
      }
    }
    box(hx+1,hy+4,1,2,'#989898');box(hx+15,hy+4,1,2,'#989898');
    box(17,back+1,4,1,'#666');box(hx+8,hy+14,2,1,'#bbb');
    if(swat||grooming){box(pawX,pawY+1,3,1,'#ccc');box(pawX+1,pawY,1,1,'#eee')}
    ctx.drawImage(stamp,-25,-32);ctx.restore();
    if(sleeping){
      for(let i=0;i<2;i++){
        const p=(clock*.56+i*.5)%1;
        const u=31+face*(14+6*p),v=23-17*p;
        ctx.globalAlpha=Math.sin(p*Math.PI);
        dot(u,v,3,1);dot(u+1,v+1,1,1);dot(u,v+2,3,1);
      }
      ctx.globalAlpha=1;
    }
    if(pat){
      const u=30+face*8,v=9-(clock-heart)*8;
      dot(u,v,2,1);dot(u+3,v,2,1);dot(u,v+1,5,1);dot(u+1,v+2,3,1);dot(u+2,v+3,1,1);
    }
    canvas.style.transform='translate3d('+Math.round(x-32*unit)+'px,'+Math.round(y-43*unit)+'px,0)';
  }

  // Rows, card tops and the ink line of a heading are all walkable surfaces.
  // Measure when choosing a route, not on every animation frame.
  const headings='.hero h1,.cover h1,article h1,article h2,article h3,.recent h2,.section-notes h2';
  const cards='.piece,.item,.subjects a,.entry,.md-typeset pre,.md-typeset blockquote,article .admonition';
  const avoid='.work,.actions,.console,.model,.item strong,.subjects a,.note-name,.random,.pager,.md-header,.md-tabs,.byline,.md-typeset p,.md-typeset li';
  function inkTop(l,px){
    if(!l.glyphs?.length)return l.y;
    // Keep both pairs of paws above ascenders, even for mixed-case type.
    const under=l.glyphs.filter(g=>g.right>px-10*unit&&g.left<px+10*unit);
    return under.length?Math.round(Math.min(...under.map(g=>g.top))):l.y;
  }
  function terrain(){
    const ledges=[],cover=[];
    const add=(el,r,kind,top,glyphs)=>{
      if(r.width<12*unit||top<28*unit||top>floor()+1||r.right<edge()||r.left>wide-edge())return;
      const pad=Math.min(10*unit,r.width*.28);
      const lo=withinX(r.left+pad),hi=withinX(r.right-pad);
      if(lo<=hi)ledges.push({el,lo,hi,y:Math.round(top),kind,glyphs});
    };
    const view=el=>{
      const r=el.getBoundingClientRect();
      return r.height&&r.width&&r.bottom>0&&r.top<tall?r:null;
    };
    for(const el of document.querySelectorAll(headings)){
      const r=view(el);if(!r)continue;
      const range=document.createRange();range.selectNodeContents(el);
      const text=range.getBoundingClientRect();
      const font=parseFloat(getComputedStyle(el).fontSize);
      const top=text.top+Math.max(0,(Math.min(text.height,font*1.4)-.76*font)/2);
      const glyphs=[];
      if(!article){
        const style=getComputedStyle(el);
        ctx.font=style.fontWeight+' '+style.fontSize+' '+style.fontFamily;
        for(const letter of el.querySelectorAll('i')){
          if(!letter.firstChild)continue;
          range.selectNodeContents(letter.firstChild);
          const r=range.getBoundingClientRect(),m=ctx.measureText(letter.textContent);
          if(m.fontBoundingBoxAscent&&m.actualBoundingBoxAscent)
            glyphs.push({left:r.left,right:r.right,top:r.top+m.fontBoundingBoxAscent-m.actualBoundingBoxAscent});
        }
      }
      add(el,text,'text',top,glyphs);
      cover.push({el,left:text.left,right:text.right,top:text.top,bottom:text.bottom});
    }
    for(const el of document.querySelectorAll(cards)){
      const r=view(el);if(r)add(el,r,'card',r.top);
    }
    for(const el of document.querySelectorAll(avoid)){
      const r=view(el);if(r)cover.push(r);
    }
    ledges.push({el:null,kind:'floor',lo:edge(),hi:wide-edge(),y:floor()});
    function cost(px,py,source){
      let n=0;
      for(const r of cover){
        if(source.el===r.el)continue;
        const overlap=Math.min(px+edge(),r.right)-Math.max(px-edge(),r.left);
        const height=Math.min(py-2,r.bottom)-Math.max(py-27*unit,r.top);
        if(height>0&&overlap>0)n+=overlap*height/(unit*unit);
      }
      return n;
    }
    return {ledges,cost};
  }
  function choose(kind,nearX,nearY){
    const {ledges,cost}=terrain();
    let best,score=Infinity;
    for(const l of ledges){
      const dx=l.hi-l.lo;
      const samples=[l.lo,l.hi,l.lo+dx*.5,l.lo+dx*Math.random()];
      if(nearX!=null)samples.push(clamp(nearX,l.lo,l.hi));
      for(const px of samples){
        const py=inkTop(l,px);
        const dist=Math.hypot(px-x,py-y);
        const risk=cost(px,py,l);
        let rank=risk*(article?1.6:.65)+Math.random()*65;
        if(nearX!=null)rank+=Math.hypot(px-nearX,l.y-nearY)*2.4;
        else{
          if(kind && kind!==l.kind)rank+=kind==='floor'?180:340;
          if(base&&base.el===l.el)rank+=300;
          if(dist<unit*32)rank+=155;
          if(dist>wide*.55)rank+=dist*.19;
          if(mouse&&clock-mouse.time<1&&Math.hypot(px-mouse.x,l.y-mouse.y)<edge())rank+=100;
        }
        if(rank<score){score=rank;best={...l,x:px,y:py,risk}}
      }
    }
    return best;
  }
  function rest(at){
    base=at;x=at.x;y=at.y;
    canvas.dataset.surface=at.kind;
    canvas.classList.toggle('passing',at.risk>300);
  }
  function launch(at,called=false){
    if(!at)return;
    goal=at;manual=called;
    if(Math.abs(at.x-x)>3)face=Math.sign(at.x-x);
    if(reduce.matches){
      rest(at);pose('idle',1);draw();return;
    }
    const dx=Math.abs(at.x-x);
    if((Math.abs(at.y-y)<5 || (base?.el===at.el&&at.kind==='text')) && dx>8 && (base?.el===at.el||dx<wide*.38)){
      pose('walk',dx/(unit*(called?68:37)));
    }else pose('crouch',.15);
    flight={x,y};
  }
  function chooseNext(){
    if(clock>=nextNap && !manual){
      nextNap=clock+rand(32,54);
      if(base.risk>250){
        const bed=choose('floor');
        if(bed.risk<base.risk){nextNap=clock+1;launch(bed);return}
      }
      pose('sleep',rand(5.5,8));
      return;
    }
    // Sometimes cross the current ledge before jumping to another height.
    if(base.hi-base.lo>unit*36&&stops%3===1&&base.kind!=='ground'){
      const end=x<(base.lo+base.hi)/2?base.hi:base.lo;
      const dx=Math.min(Math.abs(x-end),unit*rand(42,77));
      const px=x+Math.sign(end-x)*dx;
      const risk=terrain().cost(px,inkTop(base,px),base);
      if(risk<240){launch({...base,x:px,y:inkTop(base,px),risk});return}
    }
    const kind=['card','text','floor','card','text','card','floor'][stops%7];
    launch(choose(kind));
  }
  function arrived(){
    rest(goal);stops++;pose('land',.17);
  }
  function step(dt){
    clock+=dt;age+=dt;
    if(clock>blink+.13)blink=clock+rand(1.8,4.3);
    const t=Math.min(1,age/duration);
    if(state==='walk'){
      const pos=flight.x+(goal.x-flight.x)*t;
      stride+=Math.abs(pos-x)*Math.PI/(8*unit);x=pos;
      y+=clamp(inkTop(goal,x)-y,-unit*2,unit*2);
      if(t>=1)arrived();
    }else if(state==='crouch'&&t>=1){
      const apex=Math.min(flight.y,goal.y)-Math.min(24*unit,Math.max(0,Math.min(flight.y,goal.y)-28*unit));
      const up=Math.sqrt(flight.y-apex),down=Math.sqrt(goal.y-apex);
      const total=up+down;
      flight.v=2*up*total;
      flight.g=total*total;
      pose('jump',clamp(Math.max(total/32,Math.abs(goal.x-flight.x)/(unit*340)),.39,1.15));
    }else if(state==='jump'){
      x=flight.x+(goal.x-flight.x)*t;
      y=flight.y-flight.v*t+flight.g*t*t;
      if(t>=1)arrived();
    }else if(t>=1){
      switch(state){
        case 'land':
          if(manual){manual=false;pose('sit',1.35)}
          else if(stops%4===2)pose('wash',1.85);
          else pose(Math.random()<.55?'sit':'idle',rand(.8,1.7));
          break;
        case 'sleep':pose('stretch',1.12);break;
        case 'paw':case 'stretch':case 'wash':pose('idle',.62);break;
        default:chooseNext();
      }
    }
    draw();
  }
  function frame(now){
    raf=requestAnimationFrame(frame);
    if(now-last<31)return;
    const dt=Math.min(.07,(now-last)/1000);last=now;
    if(layoutDirty){layoutDirty=false;adjust()}
    step(dt);
  }
  function adjust(){
    const delta=window.scrollY-scrollY0;
    scrollY0=window.scrollY;
    if(moving()){
      if(goal.el){
        goal.y=withinY(goal.y-delta);
        if(state==='jump'){
          // Replan from the current pose on scroll, without teleporting the cat.
          flight={x,y};pose('crouch',.06);
        }
      }
      return;
    }
    if(base.el){
      if(delta && base.el.isConnected && y-delta>=28*unit && y-delta<=floor()){
        y-=delta;base.y-=delta;
        base.glyphs?.forEach(g=>g.top-=delta);
        return;
      }
      const anchor=terrain().ledges.find(l=>l.el===base.el);
      if(anchor&&Math.abs(anchor.y-y+delta)<32) {
        base={...base,...anchor};y=inkTop(anchor,x);
      }else launch(choose('floor'));
    }
  }
  function place(){
    canvas.hidden=false;
    wide=document.documentElement.clientWidth;tall=innerHeight;
    unit=wide<670||tall<490||article?2:3;
    canvas.style.width=64*unit+'px';canvas.style.height=49*unit+'px';
    scrollY0=window.scrollY;
    x=wide*.25;y=tall*.25;
    base=null;mouse=null;manual=false;
    rest(choose(article?'floor':'text'));
    pose('idle',1.25);draw();
  }
  function sync(){
    const on=root.dataset.style==='crt'&&!document.hidden;
    cancelAnimationFrame(raf);
    if(!on){
      active=false;canvas.remove();mouse=null;
      return;
    }
    if(!active){
      active=true;document.body.append(canvas);
      clock=0;blink=2;nextNap=rand(15,22);heart=-5;bat=0;stops=0;
    }
    place();
    if(!reduce.matches){last=performance.now();raf=requestAnimationFrame(frame)}
  }
  function scroll(){
    if(!active)return;
    if(reduce.matches){canvas.hidden=!!base.el && Math.abs(window.scrollY-scrollY0)>12;return}
    layoutDirty=true;
  }
  function resize(){
    if(!active||resizeFrame)return;
    resizeFrame=requestAnimationFrame(()=>{resizeFrame=0;if(active)place()});
  }
  function call(px,py){
    if(!active)return;
    scrollY0=window.scrollY;
    canvas.hidden=false;
    const near=choose(null,px,py);
    if(Math.hypot(near.x-px,near.y-py)<unit*22)launch(near,true);
    else{
      const dest={el:null,x:withinX(px),y:withinY(py),lo:edge(),hi:wide-edge(),kind:'ground'};
      dest.risk=terrain().cost(dest.x,dest.y,dest);
      launch(dest,true);
    }
  }
  function pet(){
    if(reduce.matches)return;
    heart=clock;bat=clock+1.5;
    if(state==='sleep')pose('stretch',.9);
    else if(!moving())pose('paw',.78);
  }
  document.addEventListener('pointermove',e=>{
    if(!active||reduce.matches||e.pointerType!=='mouse'||e.buttons)return;
    mouse={x:e.clientX,y:e.clientY,time:clock};
    if(moving()||state==='sleep'||state==='stretch'||state==='paw')return;
    const dx=mouse.x-x,dy=mouse.y-y+15*unit,d=Math.hypot(dx,dy);
    if(d<unit*80&&Math.abs(dx)>unit*8)face=Math.sign(dx);
    if(clock>bat&&d<unit*23){
      bat=clock+2.4;pose('paw',.66);
    }else if(clock>bat&&d<unit*68&&d>unit*31&&Math.abs(dy)<unit*13&&base.hi-base.lo>unit*40){
      const target=clamp(mouse.x-face*unit*16,base.lo,base.hi);
      if(Math.abs(x-target)>unit*12){
        bat=clock+3.5;launch({...base,x:target,y:inkTop(base,target)},true);
      }
    }
  },{passive:true});
  document.addEventListener('pointerleave',()=>mouse=null);
  document.addEventListener('click',e=>{
    if(document.querySelector('dialog[open],#__search:checked,#__drawer:checked'))return;
    if(!active||e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    if(e.target!==strip&&(e.target.closest(blocked)||!getSelection()?.isCollapsed))return;
    if(!e.detail){if(e.target===strip)call(wide*.5,tall*.5);return}
    if(Math.abs(e.clientX-x)<edge()&&Math.abs(e.clientY-y+14*unit)<unit*15)pet();
    else call(e.clientX,e.clientY);
  });
  if(strip)strip.onkeydown=e=>{
    if(!active||!['ArrowLeft','ArrowRight','ArrowDown','ArrowUp'].includes(e.key))return;
    e.preventDefault();
    if(e.key==='ArrowLeft'||e.key==='ArrowRight')call(e.key==='ArrowLeft'?0:wide,y);
    else call(x,y+(e.key==='ArrowDown'?1:-1)*tall*.31);
  };
  window.addEventListener('resize',resize);
  window.addEventListener('scroll',scroll,{passive:true});
  window.addEventListener('notebook-style',resize);
  document.addEventListener('visibilitychange',sync);
  reduce.addEventListener('change',sync);
  new MutationObserver(sync).observe(root,{attributes:true,attributeFilter:['data-style']});
  sync();
})();
