import { entries } from '../lib/catalog';
import { absolute, site } from '../lib/site';

const escape = (text: string) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

export function GET() {
  const items = entries.slice(0, 30).map(entry => {
    const link = escape(absolute(entry.url));
    const html = entry.html.replace(/(src|href)="\/(?!\/)/g, '$1="' + absolute('/'));
    return `<item>
      <title>${escape(entry.title)}</title>
      <link>${link}</link>
      <guid>${link}</guid>
      <pubDate>${new Date(entry.instant).toUTCString()}</pubDate>
      <description>${escape(html)}</description>
    </item>`;
  });
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escape(site.title)}</title>
    <link>${absolute('/')}</link>
    <language>zh-CN</language>
    <description>${escape(site.description)}</description>
    <atom:link href="${absolute('/feed.xml')}" rel="self" type="application/rss+xml"/>
    ${items.join('\n    ')}
  </channel>
</rss>`;
  return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
}
