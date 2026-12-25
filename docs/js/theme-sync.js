// Shared appearance. The isolated editor preview never loads this script.
(() => {
  const root=document.documentElement;
  const notebook=document.currentScript.hasAttribute('data-notebook');
  const allowed=(document.currentScript.dataset.styles||root.dataset.styles).split(' ');
  const studio=location.hostname==='arm.amarantosy.com'&&location.pathname.startsWith('/studio');
  const shared=location.protocol==='https:'&&(studio||['amarantosy.com','note.amarantosy.com'].includes(location.hostname));
  const prefix='__Secure-ama-';
  const keys={style:notebook?'notebook.style':'home.style',mode:'mode',thread:'loom.thread'};
  const valid={style:allowed,mode:['dark','light'],thread:['0','1','2']};
  const state={};
  const readCookies=()=>{
    try{return shared?document.cookie.split(/; */):[]}catch{return []}
  };
  function read(list,key){
    const name=prefix+key+'=';
    const value=list.find(pair=>pair.startsWith(name))?.slice(name.length);
    return valid[key]?.includes(value)?value:undefined;
  }
  function persist(k,v){
    if(k==='mode'&&notebook){
      const dark=v==='dark';
      try{
        if(window.__md_get('__palette')?.color?.scheme===(dark?'slate':'default'))return;
        window.__md_set('__palette',{index:dark?1:0,color:{media:'none',scheme:dark?'slate':'default',primary:'indigo',accent:'indigo'}});
      }catch{}
    }else try{if(localStorage.getItem(keys[k])!==v)localStorage.setItem(keys[k],v)}catch{}
  }
  function local(k,v){
    if(!valid[k]?.includes(v))return;
    state[k]=v;
    persist(k,v);
    if(shared&&read(readCookies(),k)!==v){
      try{document.cookie=prefix+k+'='+v+'; Domain=amarantosy.com; Path=/; Max-Age=31536000; SameSite=Lax; Secure'}catch{}
    }
  }
  const initial=readCookies();
  for(const k of Object.keys(keys)){
    const data=read(initial,k);
    if(data){
      state[k]=data;persist(k,data);
      continue;
    }
    let old;
    try{
      if(k==='mode'&&notebook){
        const palette=window.__md_get('__palette');
        if(palette?.color)old=palette.color.scheme==='slate'?'dark':'light';
      }else old=localStorage.getItem(keys[k]);
    }catch{}
    if(!studio&&valid[k].includes(old))local(k,old);
  }
  if(state.style)root.dataset.style=state.style;
  if(state.thread)root.dataset.thread=state.thread;
  if(notebook&&!state.mode&&matchMedia('(prefers-color-scheme: dark)').matches)persist('mode','dark');
  function pull(){
    if(!shared||document.hidden)return;
    const cookies=readCookies(),delta={};
    for(const k of Object.keys(keys)){
      const v=read(cookies,k);
      if(v&&state[k]!==v){
        state[k]=delta[k]=v;
        persist(k,v);
      }
    }
    if(Object.keys(delta).length)window.dispatchEvent(new CustomEvent('appearance-change',{detail:delta}));
  }
  const endpoint='https://arm.amarantosy.com/studio/preferences';
  let active, loading=false, last=0, generation=0;
  const pending={};
  function save(k,v){
    if(!valid[k]?.includes(v))return;
    local(k,v);
    if(!shared||active===false)return;
    pending[k]=v;
    generation++;
    refresh(true);
  }
  function status(value){
    active=value;
    root.dataset.sync=value?'cloud':'local';
    window.dispatchEvent(new Event('appearance-status'));
  }
  async function request(values,seed=false){
    const controller=new AbortController();
    const timer=setTimeout(()=>controller.abort(),7500);
    try{
      const res=await fetch(endpoint,{
        redirect:'manual',credentials:'include',cache:'no-store',referrerPolicy:'no-referrer',
        signal:controller.signal,
        ...(values?{method:'POST',keepalive:true,headers:{'Content-Type':'text/plain'},
          body:JSON.stringify({values,seed})}:{})
      });
      if(!res.ok||!res.headers.get('content-type')?.includes('application/json'))throw Error();
      const json=await res.json();
      if(!json.values||typeof json.values!=='object')throw Error();
      return json.values;
    }finally{clearTimeout(timer)}
  }
  async function refresh(force=false){
    if(!shared||loading||(!force&&(document.hidden||Date.now()-last<2500)))return;
    loading=true;last=Date.now();
    try{
      const revision=generation;
      const before=readCookies();
      let remote;
      if(active&&Object.keys(pending).length){
        const delta={...pending};
        for(const k of Object.keys(delta))delete pending[k];
        remote=await request(delta);
      }else{
        remote=await request();
        const seed={};
        for(const k of Object.keys(keys)){
          if(!remote[k]&&state[k]&&!(k in pending))seed[k]=state[k];
        }
        if(Object.keys(seed).length)remote=await request(seed,true);
      }
      status(true);
      const changes={}, now=readCookies();
      if(revision===generation){
        for(const k of Object.keys(keys)){
          const v=remote[k];
          if(k in pending||!valid[k].includes(v)||state[k]===v||read(before,k)!==read(now,k))continue;
          local(k,v);
          changes[k]=v;
        }
        if(Object.keys(changes).length)window.dispatchEvent(new CustomEvent('appearance-change',{detail:changes}));
      }
    }catch{
      for(const k of Object.keys(pending))delete pending[k];
      status(false);
    }finally{
      loading=false;
      if(Object.keys(pending).length)refresh(true);
    }
  }
  window.amaPrefs={save,pull,state,refresh};
  if(!shared)return;
  function destination(a){
    return a.protocol==='https:'&&(['amarantosy.com','note.amarantosy.com'].includes(a.hostname)
      ||(a.hostname==='arm.amarantosy.com'&&a.pathname.startsWith('/studio')));
  }
  function start(){
    refresh(true);
    addEventListener('focus',()=>refresh());
    addEventListener('pageshow',e=>{if(e.persisted)refresh(true)});
    document.addEventListener('visibilitychange',()=>{
      if(!document.hidden)refresh(true);
    });
    setInterval(()=>{if(active||Date.now()-last>110000)refresh()},20000);
  }
  document.addEventListener('DOMContentLoaded',start,{once:true});
  // A first visit can show an unpublished-to-this-browser site default. Carry
  // the visible choice on the first crossing too, without changing either URL.
  function carry(e){
    const a=e.target.closest?.('a[href]');
    if(!a||a.hostname==location.hostname||!destination(a))return;
    const cookies=readCookies();
    if(!read(cookies,'style'))local('style',root.dataset.style);
    if(!read(cookies,'mode'))local('mode',notebook?(document.body.dataset.mdColorScheme==='slate'?'dark':'light'):root.dataset.mode);
  }
  document.addEventListener('click',carry,true);
  document.addEventListener('auxclick',carry,true);
  window.addEventListener('pageshow',pull);
  window.addEventListener('focus',pull);
  document.addEventListener('visibilitychange',pull);
  if(window.cookieStore?.addEventListener){
    cookieStore.addEventListener('change',e=>{
      if(e.changed.some(c=>c.name.startsWith(prefix)))pull();
    });
  }else setInterval(pull,1300);

  // Native document transitions do not span origins. Match the exit and
  // arrival with a short-lived site marker, without storing a path or query.
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const marker=prefix+'enter';
  const site=studio?'studio':notebook?'notes':'home';
  const motion=()=>!reduce.matches&&typeof root.animate==='function';
  function mark(name,age){
    try{document.cookie=marker+'='+name+'; Domain=amarantosy.com; Path=/; Max-Age='+age+'; SameSite=Lax; Secure'}catch{}
  }
  function shape(){
    if(root.dataset.style==='island')return 'inset(2% 43% 93% 43% round 80px)';
    if(['crt','pixel'].includes(root.dataset.style))return 'inset(50% 0)';
    if(['press','index','record','post','prints'].includes(root.dataset.style))return 'inset(0 100% 0 0)';
    return 'circle(0% at 50% 50%)';
  }
  const full=s=>s.startsWith('circle')?'circle(75% at 50% 50%)':'inset(0 0 0 0)';
  function enter(){
    if(!motion())return;
    const s=shape();
    root.animate([{clipPath:s,opacity:.52},{clipPath:full(s),opacity:1}],{
      duration:410,easing:s==='inset(50% 0)'?'steps(12,end)':'cubic-bezier(.2,.78,.18,1)'});
  }
  let leaving=false,exit;
  document.addEventListener('click',e=>{
    const a=e.target.closest?.('a[href]');
    if(e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||
       !a||a.hasAttribute('download')||(a.target&&a.target!=='_self')||
       a.origin===location.origin||!destination(a)||!motion())return;
    e.preventDefault();
    if(leaving)return;
    leaving=true;
    const href=a.href,s=shape();
    const target=a.hostname==='amarantosy.com'?'home':a.hostname==='note.amarantosy.com'?'notes':'studio';
    exit=root.animate([{clipPath:full(s)},{clipPath:s,opacity:.48}],{
      duration:165,easing:'cubic-bezier(.5,0,.8,.34)',fill:'forwards'});
    setTimeout(()=>{
      mark(target,12);
      location.assign(href);
      setTimeout(()=>{if(leaving){exit.cancel();leaving=false}},900);
    },155);
  });
  addEventListener('pageshow',e=>{
    exit?.cancel();leaving=false;
    if(e.persisted)enter()
  });
  const incoming=initial.includes(marker+'='+site);
  if(incoming)mark('',0);
  if(incoming||performance.getEntriesByType('navigation')[0]?.type==='back_forward'){
    document.addEventListener('DOMContentLoaded',enter,{once:true});
  }
})();
