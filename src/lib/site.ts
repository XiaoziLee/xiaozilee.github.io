import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

export const site = {
  title: 'XiaoziLee',
  description: 'XiaoziLee 的个人文章和碎碎念。',
  github: 'https://github.com/XiaoziLee',
  pageSize: 5,
};

const origin = import.meta.env.PUBLIC_PORTAL_ORIGIN?.trim() ?? '';
if (origin && origin !== 'self' && (!origin.startsWith('https://') || new URL(origin).origin !== origin)) {
  throw new Error('PUBLIC_PORTAL_ORIGIN 必须是 HTTPS 来源或 self');
}
export const portal = origin === 'self' ? '' : origin || null;
export const absolute = (path: string) => new URL(path, import.meta.env.SITE).href;
export const topicLink = (name: string) => '/articles/?topic=' + encodeURIComponent(name);
export const noteLink = (tag: string) => '/notes/?topic=' + encodeURIComponent(tag);

const css = readFileSync('public/assets/blog/site.css');
export const stylesheet = '/assets/blog/site.css?v=' + createHash('sha256').update(css).digest('hex').slice(0, 8);
