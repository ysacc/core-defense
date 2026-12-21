for (const section of document.querySelectorAll('[data-list-page-size]')) {
  const list = section.querySelector('ul');
  const items = Array.from(list.children);
  const size = Number(section.dataset.listPageSize);
  const pages = Math.ceil(items.length / size);
  if (pages <= 1) continue;

  let page = 1;
  const nav = section.querySelector('nav');
  const heading = document.getElementById(nav.getAttribute('aria-labelledby'));
  const [previous, next] = nav.querySelectorAll('button');
  const status = nav.querySelector('[role="status"]');
  function render() {
    items.forEach((item, index) => { item.hidden = Math.floor(index / size) + 1 !== page; });
    previous.disabled = page === 1;
    next.disabled = page === pages;
    status.textContent = 'Página ' + page + ' de ' + pages;
  }
  previous.onclick = () => { page--; render(); heading.focus(); };
  next.onclick = () => { page++; render(); heading.focus(); };
  render();
  nav.hidden = false;
}
