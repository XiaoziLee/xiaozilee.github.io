import { entries } from '../lib/catalog';
import { plainText } from '../lib/markdown';

export function GET() {
  return Response.json(entries.map(entry => ({
    type: entry.thought ? '碎碎念' : '文章',
    title: entry.title,
    url: entry.url,
    date: entry.date.replaceAll('-', '.'),
    text: entry.summary + ' ' + plainText(entry.html),
    tags: [...entry.tags, entry.thought ? '' : entry.topic].join(' '),
  })));
}
