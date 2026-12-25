// Public appearance preferences only. Studio previews never load this script.
(() => {
  const root=document.documentElement;
  const notebook=document.currentScript.hasAttribute('data-notebook');
  const allowed=(document.currentScript.dataset.styles||root.dataset.styles).split(' ');
  const shared=location.protocol==='https:'&&['amarantosy.com','note.amarantosy.com'].includes(location.hostname);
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
  function save(k,v){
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
    if(valid[k].includes(old))save(k,old);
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
  window.amaPrefs={save,pull,state};
  if(!shared)return;
  // A first visit can show an unpublished-to-this-browser site default. Carry
  // the visible choice on the first crossing too, without changing either URL.
  function carry(e){
    const a=e.target.closest('a[href]');
    if(!a||a.hostname==location.hostname||!['note.amarantosy.com','amarantosy.com'].includes(a.hostname))return;
    const cookies=readCookies();
    if(!read(cookies,'style'))save('style',root.dataset.style);
    if(!read(cookies,'mode'))save('mode',notebook?(document.body.dataset.mdColorScheme==='slate'?'dark':'light'):root.dataset.mode);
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
})();
