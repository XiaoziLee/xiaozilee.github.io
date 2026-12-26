(() => {
  'use strict';
  const section = document.querySelector('[data-catalog]');
  if (!section) return;
  const home = section.dataset.catalog === 'home';
  const results = section.querySelector('[data-results]');
  const paging = section.querySelector('.pagination');
  const nav = paging.querySelector('nav');
  const status = paging.querySelector('[role=status]');
  const limit = Number(paging.dataset.size);
  const total = section.querySelector('[data-total]');
  const yearSelect = section.querySelector('[data-year]');
  const topics = [...section.querySelectorAll('[data-filter]')];
  const model = results.querySelector('.reading')?.cloneNode(true);
  const title = document.title;
  let catalog, requestId = 0;

  function node(tag, label, cls) {
    const el = document.createElement(tag);
    if (label) el.textContent = label;
    if (cls) el.className = cls;
    return el;
  }

  function state(url) {
    const params = url.searchParams;
    const topic = topics.find(btn => btn.dataset.filter === params.get('topic'))?.dataset.filter || '';
    const year = params.get('year') || url.hash.match(/^#year-(\d{4})$/)?.[1];
    const validYear = yearSelect && [...yearSelect.options].some(o => o.value === year);
    const page = Number(params.get('page'));
    return {topic, year: validYear ? year : '', page: Number.isSafeInteger(page) && page > 0 ? page : 1};
  }

  function address({page, topic, year}) {
    const url = new URL(location.href);
    if (url.hash.startsWith('#year-')) url.hash = '';
    for (const [key, value] of Object.entries({topic, year, page: page > 1 ? page : ''})) {
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }
    return url;
  }

  function drawPager(active, count) {
    nav.replaceChildren();
    nav.hidden = count < 2;
    if (nav.hidden) return;
    const link = (n, text, cls, rel) => {
      const enabled = n >= 1 && n <= count && n !== active.page;
      const element = node(enabled ? 'a' : 'span', text, cls);
      if (enabled) element.href = address({...active, page:n}).href;
      if (rel) {
        if (enabled) element.rel = rel;
        else element.setAttribute('aria-disabled','true');
      } else {
        element.setAttribute('aria-label', '第 ' + n + ' 页');
        if (!enabled) element.setAttribute('aria-current','page');
      }
      return element;
    };
    const numbers = node('div', '', 'page-numbers');
    const first = Math.max(1, Math.min(active.page - 2, count - 4));
    for (let n = first; n <= Math.min(count, first + 4); n++) {
      numbers.append(link(n, String(n), 'page-number'));
    }
    nav.append(link(active.page - 1, '← 上一页', 'page-prev','prev'), numbers,
      link(active.page + 1, '下一页 →', 'page-next','next'));
  }

  function drawRows(items) {
    const fragment = document.createDocumentFragment();
    let lastYear, group = fragment;
    for (const item of items) {
      const year = item.date.slice(0,4);
      if (!home && year !== lastYear) {
        group = node('section', '', 'year');
        group.id = 'year-' + year;
        group.append(node('h2', year));
        fragment.append(group);
        lastYear = year;
      }
      const row = model.cloneNode(true);
      const time = row.querySelector('time');
      time.dateTime = item.date;
      time.textContent = (home ? item.date : item.date.slice(5)).replaceAll('-', '.');
      row.dataset.topics = item.topic;
      const link = row.querySelector('h3 a');
      link.href = item.url;
      link.textContent = item.title;
      if (!home) {
        row.querySelector('p').textContent = item.summary;
        const tag = row.querySelector('.topic');
        tag.href = address({page:1, topic:item.topic}).href;
        tag.textContent = '#' + item.topic;
      }
      group.append(row);
    }
    if (!items.length) fragment.append(node('p','这个年份下没有该主题的文章。','no-readings'));
    results.replaceChildren(fragment);
  }

  // The first five entries are real HTML. Request only the lightweight catalogue
  // on the first page change or filter, independently of the full-text search.
  async function update(url, action = 'load') {
    const id = ++requestId;
    const active = state(url);
    let count = Number(paging.dataset.totalCount);
    const needsData = active.page > 1 || active.year || active.topic || catalog;
    if (needsData) {
      status.textContent = '正在读取文章列表…';
      results.setAttribute('aria-busy','true');
      try {
        if (!catalog) {
          catalog = fetch(paging.dataset.source).then(res => {
            if (!res.ok) throw new Error();
            return res.json();
          });
        }
        const all = await catalog;
        if (id !== requestId) return;
        const matches = all.filter(entry => (!active.topic || entry.topic === active.topic)
          && (!active.year || entry.date.startsWith(active.year + '-')));
        count = matches.length;
        active.page = Math.min(active.page, Math.ceil(count/limit) || 1);
        const start = (active.page - 1) * limit;
        drawRows(matches.slice(start, start+limit));
      } catch {
        if (id !== requestId) return;
        catalog = null;
        const retry = node('button','重新加载');
        retry.type = 'button';
        retry.onclick = () => update(url, action);
        status.replaceChildren('文章列表加载失败。',retry);
        return;
      } finally {
        if (id === requestId) results.removeAttribute('aria-busy');
      }
    }
    const target = address(active);
    if (target.href !== location.href) {
      history[action === 'click' ? 'pushState' : 'replaceState'](null, '', target);
    }
    if (yearSelect) yearSelect.value = active.year;
    topics.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.filter === active.topic)));
    if (total) total.textContent = count + ' 篇';
    const pages = Math.ceil(count/limit);
    drawPager(active,pages);
    status.textContent = '';
    document.title = active.page > 1 ? '第 ' + active.page + ' 页 · ' + title : title;
    if (action === 'click') {
      if (section.getBoundingClientRect().top < 0) section.scrollIntoView({block:'start'});
      if (nav.contains(document.activeElement) || document.activeElement === document.body) {
        section.focus({preventScroll:true});
      }
    } else if (action === 'load' && home && (active.page > 1 || url.hash === '#recent')) {
      section.scrollIntoView({block:'start'});
    }
  }

  nav.addEventListener('click', event => {
    const a = event.target.closest('a');
    if (!a || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    update(new URL(a.href), 'click');
  });
  function filter(option) {
    update(address({...state(new URL(location.href)), ...option, page:1}), 'click');
  }
  topics.forEach(button => button.addEventListener('click', () => filter({topic:button.dataset.filter})));
  yearSelect?.addEventListener('change', () => filter({year:yearSelect.value}));
  window.addEventListener('popstate', () => update(new URL(location.href), 'history'));
  update(new URL(location.href));
})();
