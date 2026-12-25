(() => {
  const notes = [...document.querySelectorAll('.notebook .entry')];
  if (!notes.length) return;
  const random = document.querySelector('.random');
  const pager = document.querySelector('.pager');
  const [prev, next] = pager.querySelectorAll('button');
  const heading = document.querySelector('#recent-heading');
  const subjectLinks = [...document.querySelectorAll('.subjects a')];
  const reset = document.querySelector('.clear-filter');
  const month = document.querySelector('.month');
  const style = () => document.documentElement.dataset.style;
  const date = note => note.querySelector('time').dateTime;
  const size = 8;
  let section = '';
  let filtered = notes;
  let page = 1;
  for (const key of new Set(notes.map(note => date(note).slice(0,7)))) {
    month.add(new Option(key.replace('-', ' 年 ') + ' 月', key));
  }
  function choose() {
    if (filtered.length) random.href = filtered[Math.floor(Math.random() * filtered.length)].href;
  }
  function render() {
    const active = subjectLinks.find(link => link.dataset.section === section);
    for (const link of subjectLinks) {
      if (link === active) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    }
    heading.textContent = active ? active.querySelector('span').textContent : '最近更新';
    reset.hidden = !active;
    month.hidden = style() !== 'time';
    filtered = notes.filter(note => (!section || note.dataset.section === section) && date(note).startsWith(month.value));
    const pages = Math.ceil(filtered.length / size);
    page = Math.min(pages, Math.max(1, Number(location.hash.match(/^#page-(\d+)$/)?.[1] || 1)));
    notes.forEach(note => note.hidden = true);
    const visible = filtered.slice((page - 1)*size, page*size);
    visible.forEach(note => {
      note.hidden = false;
    });
    heading.dispatchEvent(new CustomEvent("notes-render", {detail:visible}));
    pager.hidden = pages <= 1;
    pager.querySelector('span').textContent = page + ' / ' + pages;
    prev.disabled = page === 1;
    next.disabled = page === pages;
    choose();
  }
  function firstPage() {
    if (/^#page-/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search);
    render();
  }
  // The file browser opens a directory in place. Standard links remain available in other layouts.
  for (const link of subjectLinks) {
    link.onclick = event => {
      if (style() !== 'blue' || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      section = link.dataset.section;
      firstPage();
    };
  }
  reset.onclick = () => { section = ''; firstPage(); };
  month.onchange = firstPage;
  prev.onclick = () => location.hash = 'page-' + (page - 1);
  next.onclick = () => location.hash = 'page-' + (page + 1);
  window.addEventListener('pageshow',choose);
  window.addEventListener('notebook-style',() => {
    const hadFilter = section || month.value;
    section = '';
    month.value = '';
    if (hadFilter) firstPage();
    else render();
  });
  window.addEventListener('hashchange', () => {
    render();
    heading.focus({preventScroll: true});
    heading.scrollIntoView({block: 'start'});
  });
  render();
})();
