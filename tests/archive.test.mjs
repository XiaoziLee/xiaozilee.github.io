import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const read = path => readFileSync(join('dist', path), 'utf8');
const page = url => read(url.endsWith('/') ? url + 'index.html' : url);
const readings = JSON.parse(read('readings.json'));
const search = JSON.parse(read('search.json'));
const archive = [
  '/2024/04/29/gm0429.html',
  '/2024/04/01/gm0401.html',
  '/2024/03/18/gm0318.html',
  '/2024/01/17/gm01172.html',
  '/2024/01/17/gm01171.html',
  '/2024/01/11/gm0112.html',
  '/2023/12/27/gm1227.html',
  '/2023/11/08/gm1108.html',
  '/2023/11/08/gm1115.html',
  '/notes/2023-11-07-markov/',
  '/notes/2023-11-06-cvnote/',
  '/2023/11/02/gm1102.html',
  '/2023/10/28/gm1026.html',
  '/2023/10/28/gm1019.html',
  '/2023/10/28/gm1009.html',
];

test('original permalinks, reading order, search and images', () => {
  const paths = readings.map(entry => entry.url);
  assert.deepEqual(paths.filter(url => archive.includes(url)), archive);
  assert.equal(new Set(paths).size, paths.length);
  for (const { url, title } of readings) {
    const html = page(url);
    assert.ok(html.includes('rel="canonical" href="https://xiaozilee.github.io' + url + '"'), url);
    assert.ok(html.includes('data-copy="' + url + '"'), url);
    assert.equal(search.find(item => item.url === url)?.title, title);
    for (const [, src] of html.matchAll(/<img\b[^>]*\bsrc="(\/assets\/[^"]+)"/g)) {
      assert.ok(existsSync(join('dist', decodeURIComponent(src))), src);
    }
  }
});

test('public archive stays read-only and each new discussion has its own thread', () => {
  for (const url of ['/', '/articles/', '/notes/', ...archive]) {
    const html = page(url);
    assert.doesNotMatch(html, /class="comments github-thread"|discussions\/new\?|href="\/(?:login|write)\/"/, url);
  }
  for (const { url } of search) {
    const number = url.match(/-?discussion-(\d+)(?:\.html|\/)$/)?.[1];
    if (!number) continue;
    const html = page(url);
    assert.match(html, /class="comments github-thread" id="comments"/);
    assert.ok(html.includes('href="https://github.com/XiaoziLee/xiaozilee.github.io/discussions/' + number + '"'));
  }
});

test('directory pages, initial page sizes and archive fallback', () => {
  for (const url of ['/', '/articles/', '/about/', '/notes/', '/login/', '/404.html']) {
    assert.match(page(url), /<!doctype html>/i);
  }
  for (const url of ['/', '/articles/']) {
    const html = page(url);
    const count = Number(html.match(/data-size="(\d+)"/)?.[1]);
    assert.ok(count > 0);
    assert.equal(Number(html.match(/data-total-count="(\d+)"/)?.[1]), readings.length);
    assert.equal([...html.matchAll(/<article class="reading\b/g)].length, Math.min(count, readings.length));
  }
  for (const { url } of readings) assert.ok(page('/articles/').includes('href="' + url + '"'));
});

test('section anchors and block math in the Markov notes', () => {
  const html = page('/notes/2023-11-07-markov/');
  for (const id of ['初始化', '递推', '终止']) assert.ok(html.includes('id="' + id + '"'));
  assert.ok(html.includes('data-math') && html.includes('/assets/blog/math/katex.min.js'));
  assert.equal(html.split('\\[').length - 1, 4);
});

test('RSS uses permanent absolute URLs and includes the newest entries', () => {
  const feed = read('/feed.xml');
  const links = [...feed.matchAll(/<guid>([^<]+)<\/guid>/g)].map(match => match[1]);
  assert.deepEqual(links, search.slice(0, 30).map(item => 'https://xiaozilee.github.io' + item.url));
  assert.doesNotMatch(feed, /(?:src|href)="\/assets\//);
});
