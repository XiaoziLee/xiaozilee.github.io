import { existsSync, readFileSync } from 'node:fs';
import { parse } from 'yaml';
import { z } from 'astro/zod';
import descriptions from '../../_data/reading.yml?raw';
import { markdown, plainText } from './markdown';

const metaSchema = z.object({
  title: z.string().trim().min(1),
  date: z.string().optional(),
  layout: z.enum(['single', 'thought']).optional(),
  tags: z.array(z.string()).default([]),
  topic: z.string().optional(),
  description: z.string().optional(),
  untitled: z.boolean().default(false),
  math: z.boolean().default(false),
  discussion: z.object({
    number: z.number().int().positive(),
    count: z.number().int().nonnegative(),
    comments: z.array(z.object({
      login: z.string(), owner: z.boolean(), created: z.string(),
      body: z.string(), replies: z.number().int().nonnegative(),
    })),
  }).optional(),
  draft: z.boolean().default(false),
  published: z.boolean().default(true),
});
const guide = z.record(z.string(), z.object({ topic: z.string(), summary: z.string() }))
  .parse(parse(descriptions));
// For equal timestamps, follow the order in the original reading list.
const order = new Map(Object.keys(guide).map((name, index) => [name, index]));

// Date-only entries and the editor's time stamps refer to the same local day.
function publication(value: string) {
  const iso = value.trim().replace(' ', 'T').replace(/ ?([+-]\d\d)(\d\d)$/, '$1:$2');
  const time = iso.includes('T') ? iso : iso + 'T00:00:00';
  const instant = Date.parse(/(?:[+-]\d{2}:\d{2}|Z)$/i.test(time) ? time : time + '+08:00');
  if (!Number.isFinite(instant)) throw new Error('无法识别发布日期 ' + value);
  const local = new Date(instant + 8 * 3600_000).toISOString().slice(0, 19);
  return { instant, date: local.slice(0, 10), clock: local.slice(11, 16), datetime: local + '+08:00' };
}

function parseEntry(path: string, raw: string) {
  const filename = path.split('/').pop()!;
  const isNote = path.includes('/_notes/');
  const name = filename.match(/^(\d{4}-\d{2}-\d{2})-(.+)\.md$/);
  const parts = raw.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
  if (!name || !parts) throw new Error('请检查文件名或文章头部 ' + path);
  const meta = metaSchema.parse(parse(parts[1]));
  const stamp = publication(meta.date ?? name[1]);
  if (meta.draft || !meta.published || stamp.instant > Date.now()) return [];
  const thought = isNote && meta.layout !== 'single';
  const slug = isNote ? filename.slice(0, -3) : name[2];
  const url = isNote ? '/notes/' + slug + '/' : '/' + stamp.date.replaceAll('-', '/') + '/' + slug + '.html';
  const html = markdown(raw.slice(parts[0].length), meta.math, !!guide[filename]);
  const summary = meta.description || guide[filename]?.summary || plainText(html).slice(0, 106);
  const topic = meta.topic || guide[filename]?.topic || '随笔';
  return [{ ...meta, ...stamp, filename, isNote, thought, slug, url, html, summary, topic }];
}

// Read only published Markdown directly inside these two directories. Nested
// local draft folders are deliberately outside the import patterns.
const source = import.meta.glob<string>(['../../_posts/*.md', '../../_notes/*.md'], {
  eager: true, query: '?raw', import: 'default',
});
const imported = '.content/discussions.json';
if (existsSync(imported)) {
  const posts = z.record(z.string(), z.string()).parse(JSON.parse(readFileSync(imported, 'utf8')));
  for (const [name, raw] of Object.entries(posts)) {
    if (!/^_(posts|notes)\/\d{4}-\d\d-\d\d-discussion-\d+\.md$/.test(name)) throw new Error('无效的公告文件名');
    source['./' + name] = raw;
  }
}
export const entries = Object.entries(source).flatMap(([path, raw]) => parseEntry(path, raw))
  .sort((a, b) => b.instant - a.instant ||
    (order.get(a.filename) ?? Infinity) - (order.get(b.filename) ?? Infinity) ||
    b.filename.localeCompare(a.filename));
export type Entry = typeof entries[number];
if (new Set(entries.map(entry => entry.url)).size !== entries.length) {
  throw new Error('多篇文章使用相同的链接');
}
export const readings = entries.filter(entry => !entry.thought);
export const thoughts = entries.filter(entry => entry.thought);
export const studies = readings.filter(entry => entry.isNote);
export const topics = [...new Set(readings.map(entry => entry.topic))];
export const years = [...new Set(readings.map(entry => entry.date.slice(0, 4)))];
