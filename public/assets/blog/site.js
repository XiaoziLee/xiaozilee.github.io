'use strict';
const $ = (selector, node = document) => node.querySelector(selector);
const all = (selector, node = document) => Array.from(node.querySelectorAll(selector));

const mode = $('[data-theme-toggle]');
const root = document.documentElement;
function labelTheme() {
  const label = root.dataset.theme === 'dark' ? '切换为浅色' : '切换为深色';
  mode.setAttribute('aria-label', label);
  mode.title = label;
}
labelTheme();
mode.addEventListener('click', () => {
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem('lee-theme', root.dataset.theme); } catch {}
  labelTheme();
});

let toastTimer;
function notify(message) {
  clearTimeout(toastTimer);
  const toast = $('.toast');
  toast.textContent = message;
  toast.classList.add('show');
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2000);
}
for (const button of all('[data-copy]')) {
  button.addEventListener('click', async () => {
    const link = new URL(button.dataset.copy, location.href).href;
    try {
      await navigator.clipboard.writeText(link);
      notify('已复制链接');
    } catch {
      window.prompt('复制这条链接', link);
    }
  });
}

// The short-note timeline has tag filters but no article pages.
const filters = all('[data-filter]');
if (filters.length && !$('[data-catalog]')) {
  function applyFilter() {
    const topic = new URLSearchParams(location.search).get('topic');
    const selected = filters.find(button => button.dataset.filter === topic) || filters[0];
    filters.forEach(button => button.setAttribute('aria-pressed', String(button === selected)));
    for (const item of all('[data-item]')) {
      item.hidden = !!selected.dataset.filter && !item.dataset.topics.split('|').includes(selected.dataset.filter);
    }
  }
  for (const button of filters) {
    button.addEventListener('click', () => {
      const url = new URL(location.href);
      const topic = button.dataset.filter;
      if (topic) url.searchParams.set('topic', topic);
      else url.searchParams.delete('topic');
      if (url.href !== location.href) history.pushState(null, '', url);
      applyFilter();
    });
  }
  addEventListener('popstate', applyFilter);
  applyFilter();
}

// Same-site referrers preserve the exact archive, including topic, year and page.
const returnLink = $('[data-back-to-list]');
if (returnLink && document.referrer) {
  const from = new URL(document.referrer);
  const archive = new URL(returnLink.href).pathname;
  const home = new URL($('.brand').href).pathname;
  if (from.origin === location.origin && [archive, home].includes(from.pathname)) {
    returnLink.href = from.pathname + from.search + (from.pathname === home ? '#recent' : '');
    returnLink.textContent = from.pathname === home ? '← 返回首页' : '← 返回文章列表';
  }
}

const modal = $('#search');
const query = $('input', modal);
const list = $('.hits', modal);
const statusText = $('.search-state', modal);
let index;
function showResults() {
  if (!index) return;
  const input = query.value.trim().toLowerCase();
  const tokens = input.split(/\s+/);
  const matches = index.filter(item => tokens.every(token => item.haystack.includes(token)));
  const visible = input ? matches : matches.slice(0, 5);
  statusText.textContent = !input ? '最近更新' : matches.length ? '找到 ' + matches.length + ' 条结果' : '没找到相关内容，试试“联邦学习”或“计算机视觉”';
  list.replaceChildren();
  for (const item of visible) {
    const link = document.createElement('a');
    link.href = item.url;
    const meta = document.createElement('span');
    meta.textContent = item.type + (item.date ? '  ·  ' + item.date : '');
    const heading = document.createElement('b');
    heading.textContent = item.title;
    const note = document.createElement('small');
    const start = Math.max(0, item.text.toLowerCase().indexOf(tokens[0]) - 16);
    note.textContent = (start ? '…' : '') + item.text.substring(start, start + 110);
    link.append(meta, heading, note);
    link.addEventListener('click', () => modal.close());
    list.append(link);
  }
  list.scrollTop = 0;
}
async function openSearch() {
  if (modal.open) return;
  modal.showModal();
  query.value = '';
  query.focus();
  if (!index) {
    statusText.textContent = '正在读取本站内容…';
    try {
      const response = await fetch(modal.dataset.index);
      if (!response.ok) throw new Error();
      index = (await response.json()).map(item => ({
        ...item, haystack: [item.title, item.tags, item.text, item.type, item.date].join(' ').toLowerCase()
      }));
    } catch {
      statusText.textContent = '搜索索引暂时无法读取，请刷新后再试';
      return;
    }
  }
  showResults();
}
$('[data-open-search]').addEventListener('click', openSearch);
query.addEventListener('input', showResults);
modal.addEventListener('keydown', event => {
  if (event.isComposing) return;
  const links = all('a', list);
  const current = links.indexOf(document.activeElement);
  if (event.key === 'Enter' && event.target === query) links[0]?.click();
  if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
  event.preventDefault();
  const next = current + (event.key === 'ArrowDown' ? 1 : -1);
  (links[next] || query).focus();
});
document.addEventListener('keydown', event => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k' && !$('#viewer').open) {
    event.preventDefault();
    if (modal.open) modal.close();
    else openSearch();
  }
});
for (const dialog of all('dialog')) {
  $('[data-dismiss]', dialog).addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close();
  });
}

const viewer = $('#viewer');
const large = $('img', viewer);
for (const img of all('.prose img:not(.hero-art), .note-text img')) {
  if (img.closest('a')) continue;
  img.tabIndex = 0;
  img.setAttribute('role', 'button');
  img.setAttribute('aria-label', '放大图片 ' + img.alt);
  img.setAttribute('aria-haspopup', 'dialog');
  function openImage() {
    large.src = img.currentSrc || img.src;
    large.alt = img.alt;
    viewer.classList.remove('actual');
    viewer.showModal();
    viewer.scrollTo(0, 0);
  }
  img.addEventListener('click', openImage);
  img.addEventListener('keydown', event => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      openImage();
    }
  });
}
large.addEventListener('click', event => {
  const rect = large.getBoundingClientRect();
  const x = (event.clientX - rect.left) / rect.width;
  const y = (event.clientY - rect.top) / rect.height;
  viewer.classList.toggle('actual');
  viewer.scrollLeft = x * large.clientWidth - viewer.clientWidth / 2;
  viewer.scrollTop = y * large.clientHeight - viewer.clientHeight / 2;
});
if ($('[data-math]') && window.renderMathInElement) {
  renderMathInElement($('[data-math]'), {
    output: 'mathml',
    throwOnError: false,
    delimiters: [
      {left: '\\[', right: '\\]', display: true},
      {left: '\\(', right: '\\)', display: false},
      {left: '$', right: '$', display: false}
    ]
  });
}
