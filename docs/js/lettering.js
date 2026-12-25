// Animate the cover by glyph. Leave headings in articles intact for anchors,
// math, selection, search and line wrapping.
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.documentElement;
  const cover = document.querySelector('.cover h1');
  const glyphs = [...document.querySelectorAll('.cover .words i')];
  const article = document.querySelector('.md-content__inner.md-typeset');
  const live = new Map();
  const ease = 'cubic-bezier(.19,.77,.24,1)';
  function animate(node,frames,duration,delay=0,easing=ease) {
    if(!node || reduce.matches || !node.animate)return;
    live.get(node)?.cancel();
    const a=node.animate(frames,{duration,delay,easing,fill:'backwards'});
    live.set(node,a);
    a.oncancel=a.onfinish=()=>{if(live.get(node)===a)live.delete(node)};
  }
  function stop(){for(const a of live.values())a.cancel();live.clear()}
  reduce.addEventListener('change',stop);
  const turn = side => 'perspective(18em) rotateX('+side+'deg)';
  // Long labels and article headings have a shorter version of the same gesture.
  function title(node,i=0){
    const delay=i*34;
    switch(root.dataset.style){
      case 'paper':return animate(node,[{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0 -5% 0 0)'}],480,delay);
      case 'forest':return animate(node,[{opacity:.15,translate:'0 -.54em',filter:'blur(3px)'},{opacity:1,translate:'0 0',filter:'blur(0)'}],540,delay);
      case 'blue':return animate(node,[{clipPath:'inset(0 99% 0 0)'},{clipPath:'inset(0 0 0 0)'}],340,delay,'steps(12)');
      case 'lilac':return animate(node,[{scale:'.9',opacity:0},{scale:'1.025',offset:.68},{scale:'1'}],470,delay);
      case 'press':return animate(node,[{translate:'0 -.36em',opacity:0},{translate:'0 .06em',offset:.74},{translate:'0 0'}],300,delay);
      case 'time':return animate(node,[{transform:turn(-70),opacity:0},{transform:turn(0),opacity:1}],490,delay);
      case 'crt':return animate(node,[{clipPath:'inset(0 0 98% 0)'},{clipPath:'inset(0 0 0 0)'}],370,delay,'steps(9)');
      case 'pixel':return animate(node,[{opacity:.15,translate:'0 10px'},{translate:'0 -3px',offset:.66},{translate:'0 0'}],350,delay,'steps(5)');
      case 'post':return animate(node,[{opacity:0,translate:'-.65em 0',rotate:'-2deg'},{opacity:1,translate:'0 0',rotate:'0deg'}],420,delay);
      case 'loom':return animate(node,[{opacity:0,translate:(i%2?'.4em':'-.4em')+' 0'},{opacity:1,translate:'0 0'}],440,delay);
    }
  }
  function wave(){
    if(reduce.matches)return;
    glyphs.forEach((el,i)=>{
      const side=i%2?1:-1;
      const play=(frames,ms,step,rank=i,easing)=>animate(el,frames,ms,rank*step,easing);
      switch(root.dataset.style){
        case 'paper':play([{clipPath:'inset(0 100% 0 0)',opacity:.2},{clipPath:'inset(0 -12% 0 0)',opacity:1}],320,67);break;
        case 'forest':play([{opacity:0,translate:'0 -.36em',filter:'blur(5px)'},{opacity:1,translate:'0 0',filter:'blur(0)'}],620,51,glyphs.length-i-1);break;
        case 'blue':play([{opacity:0},{opacity:1,color:'#85ffdf',offset:.1},{}],210,74);break;
        case 'lilac':play([{opacity:0,scale:'.3',rotate:side*14+'deg'},{scale:'1.13',offset:.62},{scale:'1',rotate:'0deg'}],550,56);break;
        case 'press':play([{transform:'scaleY(.06)',color:'var(--accent)'},{transform:'scaleY(1.1)',offset:.7},{transform:'scaleY(1)'}],350,56,Math.abs(i-3));break;
        case 'time':play([{opacity:0,transform:turn(-86)},{transform:turn(10),offset:.75},{transform:turn(0)}],590,59);break;
        case 'crt':play([{opacity:0,clipPath:'inset(0 0 100% 0)'},{opacity:1,clipPath:'inset(0 0 0 0)'}],380,45,i,'steps(9)');break;
        case 'pixel':play([{opacity:0,translate:'0 12px'},{translate:'0 -7px',offset:.6},{translate:'0 0'}],410,64,i,'steps(6)');break;
        case 'post':play([{opacity:0,scale:'1.4',rotate:'-13deg'},{scale:'.94',offset:.76},{scale:'1',rotate:'0deg'}],360,68);break;
        case 'loom':play([{opacity:0,translate:'0 '+side*.65+'em'},{translate:'0 0'}],530,43);break;
      }
    });
  }
  function greet(){
    stop();
    wave();
    title(article?.querySelector('h1'));
    document.querySelectorAll('.subjects a span').forEach((el,i)=>title(el,i));
  }
  window.addEventListener('notebook-style',greet);
  document.querySelector('#recent-heading')?.addEventListener('notes-render',e=>{
    title(e.target);
    e.detail.forEach((row,i)=>title(row.querySelector('.note-name'),i));
  });
  if(cover){
    const replay=()=>{if(!live.has(glyphs[0]))wave()};
    cover.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')replay()});
    cover.addEventListener('pointerup',e=>{if(e.pointerType==='touch')replay()});
    for(const cat of document.querySelectorAll('.perch,.postage'))cat.onclick=replay;
  }
  if(article && 'IntersectionObserver' in window){
    const observer=new IntersectionObserver(entries=>{
      for(const entry of entries)if(entry.isIntersecting){
        observer.unobserve(entry.target);
        title(entry.target);
      }
    });
    article.querySelectorAll(':scope > h2,.section-notes .note-name').forEach(el=>observer.observe(el));
  }
  greet();
})();
