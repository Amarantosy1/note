// A single, persistent activity surface for the public sites and the editor artboard.
(() => {
  const root = document.documentElement;
  const home = !document.querySelector('.md-header');
  const notebook = document.querySelector('.notebook');
  const article = document.querySelector('article.md-typeset');
  const preview = location.pathname === '/studio/preview';
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const all = s => Array.from(document.querySelectorAll(s));
  let teardown;

  function mount() {
    const controller = new AbortController();
    const on = (node, event, handler, options) =>
      node?.addEventListener(event, handler, {...options,signal:controller.signal});
    const wrap = document.createElement('div');
    wrap.className = 'live-island';
    wrap.innerHTML = `
      <div class="isle-core">
        <button type="button" class="isle-toggle" aria-controls="isle-body" aria-expanded="false" aria-label="展开灵动岛">
          <span class="isle-icon"><morph-cat aria-hidden="true"></morph-cat></span>
          <span class="isle-label"></span>
          <span class="isle-meter" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span>
        </button>
        <div id="isle-body" inert>
          <div class="isle-tabs"></div>
          <div class="isle-list"></div>
          <div class="isle-actions"></div>
        </div>
      </div>
      <button type="button" class="isle-orb" title="返回顶部" aria-label="返回顶部" inert><span></span></button>`;
    document.body.append(wrap);
    const $ = s => wrap.querySelector(s);
    const core = $('.isle-core'), toggle = $('.isle-toggle'), label = $('.isle-label');
    const tabs = $('.isle-tabs'), list = $('.isle-list'), actions = $('.isle-actions');
    const body = $('#isle-body'), orb = $('.isle-orb');
    const sections = all('article.md-typeset :is(h2,h3)[id]');
    let opened = false, tab = 0, timeout, timer, raf, pointer, tracking, lastSection;
    const text = el => el?.textContent.replace(/¶/g,'').trim() || '';
    const clock = () => new Date().toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit',hour12:false});
    const current = () => {
      if (!article || scrollY < 85) return '';
      let current = text(article.querySelector('h1'));
      for (const section of sections) {
        if (section.getBoundingClientRect().top > innerHeight * .32) break;
        current = text(section);
      }
      return current;
    };
    function write(value) {
      if(label.textContent===value)return;
      label.textContent=value;
      label.title=value;
      if(motion.matches)label.animate([{opacity:0,translate:'0 5px',filter:'blur(3px)'},{}],{duration:235,easing:'ease-out'});
    }
    function restore() {
      clearTimeout(timeout);
      timeout=0;
      const title=opened?'':lastSection;
      wrap.classList.toggle('has-live',!!title);
      write(title||clock());
    }
    function flash(value,ms=1950) {
      if(opened||!value)return;
      clearTimeout(timeout);
      wrap.classList.add('has-live');
      write(value);
      timeout=setTimeout(restore,ms);
    }
    function progress() {
      raf=0;
      const y=Math.max(0,scrollY), max=root.scrollHeight-innerHeight;
      const ratio=max>0? Math.min(1,y/max):0;
      const split=!opened && y>Math.min(68,max*.2) && max>20;
      wrap.classList.toggle('split',split);
      orb.inert=!split;
      if(split){
        orb.style.setProperty('--done',ratio*360+'deg');
        orb.firstElementChild.textContent=Math.round(100*ratio)+'%';
      }
      if(article){
        const title=current();
        if(title!==lastSection){
          lastSection=title;
          if(!timeout&&!opened)restore();
        }
      }
    }
    function tick() {
      if(!raf)raf=requestAnimationFrame(progress);
    }
    function jump(el){
      close();
      el.scrollIntoView({block:'start',behavior:motion.matches?'smooth':'instant'});
      if(!el.matches('a,button,[tabindex]'))el.tabIndex=-1;
      el.focus({preventScroll:true});
    }
    function action(title,run) {
      const node=document.createElement('button');
      node.type='button';
      node.textContent=title;
      node.onclick=run;
      return node;
    }
    function link(name,url) {
      const a=document.createElement('a');
      a.textContent=name;
      a.href=url;
      if(preview)a.removeAttribute('href');
      return a;
    }
    function groups(){
      if(home)return [
        ['项目',all('.works .work')],['笔记',all('.picks .item')]
      ];
      if(notebook)return [
        ['本页笔记',all('.entries .entry:not([hidden])')],['分类',all('.subjects a')]
      ];
      return [['目录',sections],['篇目',all('.section-notes .entry')]];
    }
    function render(){
      tabs.replaceChildren();
      list.replaceChildren();
      actions.replaceChildren();
      const data=groups().filter(([,rows])=>rows.length);
      if(!data[tab])tab=0;
      data.forEach(([name,rows],i)=>{
        const b=action(name,()=>{tab=i;render();tabs.children[i].focus()});
        b.setAttribute('aria-pressed',String(i===tab));
        tabs.append(b);
        if(tab!==i)return;
        rows.forEach((row,index)=>{
          const title=row.matches('h2,h3')?text(row):text(row.querySelector('.note-name,strong,.subjects a span'))||text(row);
          const item=!row.href ? action(title,()=>jump(row)) : link(title,row.href);
          const ordinal=document.createElement('span');
          ordinal.textContent=String(index+1).padStart(2,'0');
          const nameNode=document.createElement('strong');
          nameNode.textContent=title;
          item.replaceChildren(ordinal,nameNode);
          if(row.tagName==='H3')item.className='isle-indent';
          if(row===sections.find(s=>text(s)===lastSection))item.setAttribute('aria-current','location');
          list.append(item);
        });
      });
      if(!data.length)list.textContent=text(document.querySelector('h1'))||'Amarantosy';
      list.scrollTop=0;
      const selected=list.querySelector('[aria-current]');
      if(selected)list.scrollTop=Math.max(0,selected.offsetTop-45);
      if(home){
        if(document.querySelector('.piece'))actions.append(action('精选项目',()=>jump(document.querySelector('.projects'))));
        if(document.querySelector('.item'))actions.append(action('笔记选读',()=>jump(document.querySelector('.picks'))));
        if(!preview){
          if(innerWidth<=480)actions.append(link('GitHub',document.querySelector('.github').href));
          actions.append(link('笔记本 ↗','https://note.amarantosy.com/'));
        }
      }else{
        if(notebook)actions.append(link('随机读一篇',document.querySelector('.random').href));
        else actions.append(link('笔记本','/'));
        actions.append(action('回到顶部',top));
        actions.append(link('个人主页 ↗','https://amarantosy.com/'));
      }
    }
    function top(){
      close();
      window.scrollTo({top:0,behavior:motion.matches?'smooth':'instant'});
    }
    function change(value){
      opened=value;
      toggle.setAttribute('aria-expanded',String(value));
      toggle.setAttribute('aria-label',value?'收起灵动岛':'展开灵动岛');
      if(value)render();
      body.inert=!value;
      wrap.classList.toggle('expanded',value);
      progress();
      restore();
    }
    function close(){if(opened)change(false)}
    on(toggle,'click',()=>change(!opened));
    on(orb,'click',top);
    on(document,'pointerdown',e=>{if(!wrap.contains(e.target))close()},{capture:true});
    on(document,'focusin',e=>{if(!wrap.contains(e.target))close()});
    on(document,'keydown',e=>{
      if(opened&&e.key==='Escape'){close();toggle.focus({preventScroll:true})}
    });
    on(toggle,'pointerdown',e=>{
      if(e.button!==0)return;
      pointer=e.clientY;
      toggle.setPointerCapture(e.pointerId);
    });
    on(toggle,'pointermove',e=>{
      if(pointer==null||!toggle.hasPointerCapture(e.pointerId))return;
      const delta=e.clientY-pointer;
      if(Math.abs(delta)<6&&!tracking)return;
      tracking=true;
      if(motion.matches)core.style.transform='translateY('+Math.max(-7,Math.min(18,delta*.32))+'px)';
    });
    on(toggle,'pointerup',e=>{
      if(tracking){
        if(Math.abs(e.clientY-pointer)>22)change(e.clientY>pointer);
        const skip=event=>{event.preventDefault();event.stopImmediatePropagation()};
        toggle.addEventListener('click',skip,{capture:true,once:true});
        setTimeout(()=>toggle.removeEventListener('click',skip,true),320);
      }
      tracking=false;pointer=null;core.style.transform='';
    });
    on(toggle,'pointercancel',()=>{tracking=false;pointer=null;core.style.transform=''});
    const inspect=e=>{
      const node=e.target.closest?.('.piece,.item,.entry,.subjects a');
      if(!node||node.contains(e.relatedTarget))return;
      flash(text(node.querySelector('strong,.note-name,.subjects a span'))||text(node));
    };
    on(document,'pointerover',e=>{if(e.pointerType==='mouse')inspect(e)});
    on(document,'focusin',inspect);
    function result(e) {
      const box=e.target.closest?.('.piece');
      if(!box)return;
      const output=box.querySelector('output');
      if(!output)return;
      const value=box.querySelector('.mass')?text(output)+' g':text(output);
      flash(text(box.querySelector('.work strong'))+'  ·  '+value);
    }
    on(document,'input',result);
    on(document,'click',result);
    on(document.querySelector('#recent-heading'),'notes-render',()=>flash(text(document.querySelector('#recent-heading'))+'  ·  '+text(document.querySelector('.pager span'))));
    on(window,'scroll',tick,{passive:true});
    on(window,'resize',tick);
    on(window,'pagehide',close);
    on(document,'visibilitychange',()=>{if(!document.hidden){progress();restore()}});
    const resize=new ResizeObserver(tick);
    resize.observe(document.body);
    timer=setInterval(()=>{if(!timeout&&!document.hidden)restore()},10000);
    progress();restore();
    teardown=()=>{
      controller.abort();
      clearTimeout(timeout);clearInterval(timer);
      cancelAnimationFrame(raf);resize.disconnect();
      wrap.remove();teardown=null;
    };
  }
  function sync(){
    if(root.dataset.style==='island'){if(!teardown)mount()}
    else teardown?.();
  }
  new MutationObserver(sync).observe(root,{attributes:true,attributeFilter:['data-style']});
  sync();
})();
