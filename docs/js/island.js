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

  let catalog;
  function notesIndex(){
    if(!catalog){
      const base=home?'https://note.amarantosy.com/':location.origin+'/';
      catalog=fetch(base+'search.json',{credentials:'omit',referrerPolicy:'no-referrer'}).then(async res=>{
        if(!res.ok)throw Error();
        const {items}=await res.json();
        return items.flatMap(entry=>{
          const url=new URL(entry.location,base);
          if(!entry.location||url.origin+'/'!==base||url.username||url.password)return [];
          const clean=s=>String(s||'').replace(/<[^>]*>/g,' ').replace(/&amp;/g,'&').replace(/&quot;/g,'"').trim();
          const path=(entry.path||[]).map(clean);
          const title=clean(entry.title)||path.at(-1);
          if(!title)return [];
          return [{url:url.href,title:url.hash&&path.length?path[0]+' · '+title:title,
            kind:url.hash?'章节':'笔记',full:[title,...path,clean(entry.text)].join(' ').normalize('NFKC').toLowerCase()}];
        });
      }).catch(err=>{catalog=null;throw err});
    }
    return catalog;
  }

  function mount() {
    const controller = new AbortController();
    const on = (node, event, handler, options) =>
      node?.addEventListener(event, handler, {...options,signal:controller.signal});
    const wrap = document.createElement('div');
    wrap.className='live-island';
    wrap.setAttribute('role','navigation');
    wrap.setAttribute('aria-label','灵动岛');
    wrap.innerHTML = `
      <div class="isle-core">
        <div class="isle-head">
        <button type="button" class="isle-toggle" aria-controls="isle-body" aria-expanded="false" aria-label="展开灵动岛">
          <span class="isle-icon"><morph-cat aria-hidden="true"></morph-cat></span>
          <span class="isle-label"></span>
          <span class="isle-meter" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span>
        </button>
        <div class="isle-tools" inert></div>
        </div>
        <div id="isle-body" inert>
          <div class="isle-find">
            <input class="isle-query" type="text" inputmode="search" autocomplete="off" aria-label="搜索项目与笔记" placeholder="搜索项目与笔记">
            <kbd class="isle-key"></kbd>
          </div>
          <div class="isle-themes" role="group" aria-label="选择主题" hidden></div>
          <div class="isle-list isle-results" aria-label="搜索结果" aria-live="polite" hidden></div>
          <div class="isle-content">
          <div class="isle-tabs"></div>
          <div class="isle-list"></div>
          <div class="isle-actions"></div>
          </div>
        </div>
      </div>
      <button type="button" class="isle-orb" title="返回顶部" aria-label="返回顶部" inert><span></span></button>`;
    const shade=document.createElement('div');
    shade.className='isle-shade';
    shade.setAttribute('aria-hidden','true');
    document.body.prepend(wrap,shade);
    root.setAttribute('data-docked','');
    const $ = s => wrap.querySelector(s);
    const core = $('.isle-core'), toggle = $('.isle-toggle'), label = $('.isle-label');
    const tabs = $('.isle-tabs'), list = $('.isle-content .isle-list'), actions = $('.isle-actions');
    const body = $('#isle-body'), orb = $('.isle-orb');
    const sections = all('article.md-typeset :is(h2,h3,h4)[id]');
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
    const search = $('.isle-query'), themes = $('.isle-themes'), tools = $('.isle-tools');
    const content = $('.isle-content'), results = $('.isle-results');
    const shapes = {
      sun:'<circle cx="12" cy="12" r="4"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/>',
      moon:'<path d="M21 13.2A9 9 0 0 1 10.8 3 9 9 0 1 0 21 13.2Z"/>',
      palette:'<path d="M12 2a10 10 0 1 0 0 20c2 0 3-1.6 2-3.2s-.1-3.5 2.1-3.5H18c5.8 0 5-13.3-6-13.3Z"/><path stroke-width="3.2" d="M6.9 11h.01M10 7.3h.01M15 7.7h.01M18 11.3h.01"/>',
      studio:'<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M3 9h18M10 9v11"/>',
      login:'<circle cx="12" cy="12" r="9.5"/><circle cx="12" cy="9.5" r="3"/><path d="M5.6 19c2.5-5 10.3-5 12.8 0"/>',
      search:'<circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5"/>',
      clear:'<path d="M6 6l12 12M6 18 18 6"/>',
      menu:'<path d="M3 6h18M3 12h18M3 18h18"/>'
    };
    function icon(id) {
      return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+shapes[id]+'</svg>';
    }
    function describe(node,id,title){
      node.innerHTML=icon(id);
      node.title=title;
      node.setAttribute('aria-label',title);
    }
    const mode=action('',()=>{
      if(home)document.querySelector('#theme').click();
      else document.getElementById(dark()?'__palette_0':'__palette_1')?.click();
    });
    const dark=()=>root.dataset.mode==='dark'||document.body.dataset.mdColorScheme==='slate';
    const paintMode=()=>describe(mode,dark()?'sun':'moon',dark()?'切换到浅色模式':'切换到深色模式');
    const modeObserver=new MutationObserver(paintMode);
    modeObserver.observe(home?root:document.body,{attributes:true,attributeFilter:['data-mode','data-md-color-scheme']});
    paintMode();
    const palette=action('',()=>view(themes.hidden?'themes':'nav'));
    palette.className='isle-palette';
    describe(palette,'palette','切换主题');
    const account=link('', 'https://arm.amarantosy.com/studio/');
    account.className='isle-account';
    function paintAccount(){
      const signed=root.dataset.sync==='cloud';
      describe(account,signed?'studio':'login',signed?'Studio':'登录 Studio');
      if(signed)account.append('Studio');
    }
    on(window,'appearance-status',paintAccount);
    paintAccount();
    if(!preview){
      if(!home){
        const drawer=action('',()=>{close();document.querySelector('.md-header label[for="__drawer"]')?.click()});
        describe(drawer,'menu','打开导航栏');
        drawer.className='isle-drawer';
        tools.append(drawer);
      }
      tools.append(palette,mode,account);
    }
    const swatch={
      island:'#8dffea',crt:'#19191b',pixel:'#66d7ff',post:'#f34a3c',loom:'#ce729d',cinema:'#e5ff48',
      index:'#d94a25',lamp:'#ffad41',meadow:'#87ce68',prints:'#ffc876',record:'#a99afc',paper:'#f6ecd4',
      forest:'#40704c',blue:'#3575ff',lilac:'#dcacfb',press:'#9b9b9b',orbit:'#80c1ed',time:'#1fc5a9'
    };
    for(const source of all('#style-list button[data-choice]')){
      const key=source.dataset.choice;
      const b=action(text(source),()=>{
        if(key==='island')view('nav');
        else source.click();
      });
      b.style.setProperty('--chip',swatch[key]||'#aaa');
      b.dataset.skin=key;
      b.setAttribute('aria-pressed',String(key==='island'));
      themes.append(b);
    }
    const clear=action('',()=>{view('nav');search.focus({preventScroll:true})});
    describe(clear,'clear','清空搜索');
    clear.className='isle-clear';
    $('.isle-find').insertAdjacentHTML('afterbegin',icon('search'));
    $('.isle-find').append(clear);
    let nextQuery=0,selected=-1;
    function view(name){
      const browsing=name==='nav';
      themes.hidden=name!=='themes';
      palette.setAttribute('aria-pressed',String(!themes.hidden));
      results.hidden=name!=='results';
      content.hidden=!browsing;
      if(results.hidden){
        nextQuery++;
        search.value='';
        results.replaceChildren();
        selected=-1;
      }
      clear.hidden=results.hidden;
      $('.isle-key').hidden=!results.hidden;
      if(browsing&&opened)render();
      const pane=browsing?content:themes.hidden?results:themes;
      if(opened&&motion.matches)pane.animate([{opacity:.3,translate:'0 -4px'},{}],{duration:200,easing:'ease-out'});
    }
    const norm=s=>s.normalize('NFKC').toLowerCase().replace(/\s+/g,' ').trim();
    async function query(){
      const value=norm(search.value);
      if(!value){view('nav');return}
      const seq=++nextQuery;
      if(results.hidden)view('results');
      const own=all('.works .work,.picks .item').map(row=>({
        title:text(row.querySelector('strong')),url:row.href,kind:row.matches('.work')?'项目':'笔记',row
      }));
      let indexed=[];
      let failed=false;
      if(!preview){
        if(!catalog)results.textContent='正在加载笔记…';
        try{indexed=await notesIndex()}catch{failed=true}
      }
      if(seq!==nextQuery||!opened)return;
      const words=value.split(' ');
      const ranked=[];
      const seen=new Set();
      for(const hit of [...own,...indexed]){
        if(hit.url&&seen.has(hit.url))continue;
        const title=norm(hit.title);
        const haystack=hit.full||title;
        if(!words.every(w=>haystack.includes(w)))continue;
        ranked.push({hit,score:(title===value?10:title.startsWith(value)?6:title.includes(value)?4:0)+(hit.row?2:0)});
        if(hit.url)seen.add(hit.url);
      }
      ranked.sort((a,b)=>b.score-a.score);
      selected=-1;
      results.replaceChildren();
      for(const {hit} of ranked.slice(0,60)){
        const node=hit.url?link('',hit.url):action('',()=>jump(hit.row));
        const kind=document.createElement('span'), title=document.createElement('strong');
        kind.textContent=hit.kind;
        title.textContent=hit.title;
        node.title=hit.title;
        node.append(kind,title);
        results.append(node);
      }
      if(failed)results.append('笔记暂时无法加载，请重新搜索');
      else if(!ranked.length)results.textContent='没有匹配的结果';
      results.scrollTop=0;
    }
    on(search,'focus',()=>{if(!themes.hidden)view('nav')});
    on(search,'input',query);
    on(search,'keydown',e=>{
      if(e.isComposing||results.hidden)return;
      const rows=results.children;
      if(!rows.length)return;
      if(e.key==='Enter'){
        e.preventDefault();rows[Math.max(0,selected)]?.click();
      }else if(e.key==='ArrowDown'||e.key==='ArrowUp'){
        e.preventDefault();
        rows[selected]?.removeAttribute('aria-current');
        selected=(selected<0?(e.key==='ArrowUp'?rows.length-1:0):(selected+(e.key==='ArrowDown'?1:-1)+rows.length)%rows.length);
        rows[selected].setAttribute('aria-current','true');
        rows[selected].scrollIntoView({block:'nearest'});
      }
    });

    search.placeholder=preview?'搜索选集':home?'搜索项目与笔记':'搜索笔记和章节';
    search.setAttribute('aria-label',search.placeholder);
    $('.isle-key').textContent=/Mac|iPhone|iPad/.test(navigator.platform)?'⌘ K':'Ctrl K';
    function groups(){
      if(home)return [
        ['项目',all('.works .work')],['笔记',all('.picks .item')]
      ];
      if(notebook)return [
        ['本页笔记',all('.entries .entry:not([hidden])')],['分类',all('.subjects a')]
      ];
      return [['目录',sections],['篇目',all('.section-notes .entry')],['分类',all('.md-tabs__link').slice(1)]];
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
          if(row.matches('h3,h4'))item.className='isle-indent';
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
          actions.append(link('GitHub',document.querySelector('.github').href));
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
    let approach,depart,ignored=false,keyboard=false,hoverOpen=false,flight;
    function stopTimers(){
      clearTimeout(approach);clearTimeout(depart);approach=depart=0;
    }
    // Keep the previous measured height while a pane, query or tab changes.
    // Measure the inner layer so the animation can't feed the observer back.
    let height=0;
    const fit=new ResizeObserver(()=>{
      if(!opened)return;
      const next=body.offsetTop+body.offsetHeight;
      const old=height;
      height=next;
      if(!old||old===next||!motion.matches||Math.abs(next-old)<3)return;
      const from=flight?.playState==='running'?core.getBoundingClientRect().height:old;
      flight?.cancel();
      flight=core.animate([{height:from+'px'},{height:next+'px'}],
        {duration:280,easing:'cubic-bezier(.23,.85,.22,1)'});
    });
    fit.observe(body);
    function change(value,automatic=false){
      stopTimers();
      if(opened===value)return;
      const h=core.getBoundingClientRect().height;
      flight?.cancel();
      opened=value;
      height=0;
      hoverOpen=automatic;
      toggle.setAttribute('aria-expanded',String(value));
      toggle.setAttribute('aria-label',value?'收起灵动岛':'展开灵动岛');
      if(value)view('nav');
      else{
        nextQuery++;
        if(body.contains(document.activeElement))document.activeElement.blur();
      }
      body.inert=tools.inert=!value;
      wrap.classList.toggle('expanded',value);
      progress();
      restore();
      if(motion.matches){
        const end=core.offsetHeight;
        const frames=value?
          [{height:h+'px',offset:0},{height:h+'px',offset:.14},{height:end+4+'px',offset:.79},{height:end+'px'}]:
          [{height:h+'px'},{height:end+'px'}];
        if(value)frames[1].easing='cubic-bezier(.16,.84,.28,1)';
        flight=core.animate(frames,{duration:value?440:260,easing:value?'linear':'cubic-bezier(.4,0,.18,1)'});
      }
    }
    function close(){
      stopTimers();
      if(opened){ignored=true;change(false)}
    }
    function leave(){
      clearTimeout(approach);approach=0;
      if(!opened||depart||pointer!=null||keyboard)return;
      depart=setTimeout(()=>{
        depart=0;
        if(!keyboard&&pointer==null&&!core.matches(':hover'))change(false);
      },225);
    }
    function proximity(e){
      if(e.pointerType!=='mouse'||e.buttons||pointer!=null)return;
      if(!opened&&e.clientY>110){ignored=false;stopTimers();return}
      if(document.querySelector('dialog[open],#__drawer:checked,#__search:checked,#style-list:popover-open'))return;
      keyboard=false;
      const rect=core.getBoundingClientRect();
      const x=Math.max(0,rect.left-e.clientX,e.clientX-rect.right);
      const y=Math.max(0,rect.top-e.clientY,e.clientY-rect.bottom);
      if(orb.contains(e.target)||x>(opened?16:23)||y>(opened?15:20)){
        ignored=false;leave();return;
      }
      clearTimeout(depart);depart=0;
      if(!opened&&!ignored&&!approach){
        approach=setTimeout(()=>change(true,true),65);
      }
    }
    on(document,'pointermove',proximity,{passive:true});
    on(core,'pointerleave',e=>{if(e.pointerType==='mouse')leave()});
    on(document.documentElement,'pointerleave',e=>{if(e.pointerType==='mouse')leave()});
    on(wrap,'pointerdown',e=>{
      keyboard=e.pointerType!=='mouse';
      stopTimers();
      if(!toggle.contains(e.target))hoverOpen=false;
    },{capture:true});
    on(toggle,'click',e=>{
      if(hoverOpen&&e.detail){hoverOpen=false;return}
      if(opened)close();else{ignored=false;change(true)}
    });
    on(orb,'click',top);
    on(document,'pointerdown',e=>{if(!wrap.contains(e.target))close()},{capture:true});
    on(document,'focusin',e=>{if(!wrap.contains(e.target))close()});
    on(document,'keydown',e=>{
      if(e.isComposing||document.querySelector('dialog[open],#__drawer:checked,#__search:checked'))return;
      const typing=e.target.closest?.('input,textarea,[contenteditable=true]');
      if(((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k')||(!typing&&e.key==='/'&&!e.metaKey&&!e.ctrlKey&&!e.altKey)){
        e.stopImmediatePropagation();e.preventDefault();
        keyboard=true;hoverOpen=false;
        if(!opened)change(true);
        if(!themes.hidden)view('nav');
        search.focus({preventScroll:true});search.select();return;
      }
      if(!opened)return;
      if(wrap.contains(e.target)){keyboard=true;hoverOpen=false;stopTimers()}
      if(e.key==='Escape'){
        e.stopImmediatePropagation();e.preventDefault();
        if(!themes.hidden||!results.hidden){view('nav');toggle.focus({preventScroll:true})}
        else {close();toggle.focus({preventScroll:true})}
      }
    },{capture:true});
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
    on(window,'blur',close);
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
      stopTimers();flight?.cancel();modeObserver.disconnect();fit.disconnect();
      root.removeAttribute('data-docked');
      clearTimeout(timeout);clearInterval(timer);
      cancelAnimationFrame(raf);resize.disconnect();
      if(wrap.contains(document.activeElement))document.querySelector('.style-trigger')?.focus({preventScroll:true});
      wrap.remove();shade.remove();teardown=null;
    };
  }
  function sync(){
    if(root.dataset.style==='island'){if(!teardown)mount()}
    else teardown?.();
  }
  new MutationObserver(sync).observe(root,{attributes:true,attributeFilter:['data-style']});
  sync();
})();
