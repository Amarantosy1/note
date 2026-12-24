(() => {
  const notes = [...document.querySelectorAll('.notebook .entry')];
  if (!notes.length) return;
  const random = document.querySelector('.random');
  const choose = () => random.href = notes[Math.floor(Math.random() * notes.length)].href;
  choose();
  window.addEventListener('pageshow', choose);

  const pager = document.querySelector('.pager');
  const [prev, next] = pager.querySelectorAll('button');
  const heading = document.querySelector('#recent-heading');
  const size = 8;
  const pages = Math.ceil(notes.length / size);
  function render() {
    const page = Math.min(pages, Math.max(1, Number(location.hash.match(/^#page-(\d+)$/)?.[1] || 1)));
    notes.forEach((note, i) => note.hidden = Math.floor(i / size) !== page - 1);
    pager.hidden = pages <= 1;
    pager.querySelector('span').textContent = page + ' / ' + pages;
    prev.disabled = page === 1;
    next.disabled = page === pages;
    prev.onclick = () => location.hash = 'page-' + (page - 1);
    next.onclick = () => location.hash = 'page-' + (page + 1);
  }
  render();
  window.addEventListener('hashchange', () => {
    render();
    heading.focus({preventScroll: true});
    heading.scrollIntoView({block: 'start'});
  });
})();
