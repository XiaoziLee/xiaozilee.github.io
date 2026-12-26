import { execFileSync } from 'node:child_process';
import { writeFile, mkdir, rename } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const owner = 56348924;
const repository = 711204922;
const announcements = 'DIC_kwDOKmQgOs4DObcA';
const query = `query Blog($cursor: String) {
 repository(owner: "XiaoziLee", name: "xiaozilee.github.io") {
   databaseId owner{ ... on User { databaseId } }
   discussions(first:25,after:$cursor,categoryId:"DIC_kwDOKmQgOs4DObcA",orderBy:{field:CREATED_AT,direction:ASC}){
     pageInfo{hasNextPage endCursor}
     nodes{ number title body createdAt url category{id slug} author{ __typename ... on User {databaseId} }
       comments(last:5){ totalCount nodes{ url createdAt bodyText isMinimized author{login ... on User { databaseId }} replies(first:1){totalCount} } }
     }
   }
 }
}`;

async function page(cursor) {
  const token = process.env.GH_TOKEN;
  let response;
  if (token) {
    const res = await fetch('https://api.github.com/graphql', {
      method: 'POST',
      redirect: 'error',
      headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json', 'User-Agent': 'XiaoziLee-blog' },
      body: JSON.stringify({ query, variables: { cursor } }),
      signal: AbortSignal.timeout(30000),
    });
    if (!res.ok) throw new Error('GitHub Discussions HTTP ' + res.status);
    response = await res.json();
  } else {
    const args = ['api', 'graphql', '-f', 'query=' + query];
    if (cursor) args.push('-f', 'cursor=' + cursor);
    response = JSON.parse(execFileSync('gh', args, { encoding: 'utf8', maxBuffer: 16 * 1024 ** 2 }));
  }
  const repo = response.data?.repository;
  if (response.errors?.length || repo?.databaseId !== repository || repo.owner?.databaseId !== owner) {
    throw new Error('Unable to verify the repository and retrieve its discussions.');
  }
  return repo.discussions;
}

// Only the authenticated GitHub author's own announcements can enter the
// article collection. Comments are kept separate and rendered as plain text.
export function publication(item) {
  if (item.category.id !== announcements || item.author?.__typename !== 'User' ||
      item.author.databaseId !== owner || !Number.isSafeInteger(item.number) || item.number < 1) return null;

  const raw = item.body.replaceAll('\r\n','\n').trim();
  const form = raw.match(/^#{2,4} +内容类型[ \t]*\n+\s*(碎碎念|文章)[ \t]*\n+(?:#{2,4} +话题[ \t]*\n+([\s\S]*?)\n+)?#{2,4} +正文[ \t]*\n+([\s\S]+)$/);
  // The plain Markdown editor is also usable on GitHub clients without forms.
  const shortTitle = item.title.trim().match(/^(碎碎念|文章)(?:\s*[｜|:：]\s*(.+))?$/);
  if (!form && !shortTitle) return null;
  const note = (form?.[1] || shortTitle[1]) === '碎碎念';
  const label = (shortTitle?.[2] || item.title).trim();
  const untitled = note && label === '碎碎念';
  const tagsText = form?.[2]?.trim() || '';
  const tags = !tagsText || /^_.*_$/.test(tagsText) ? [] :
    [...new Set(tagsText.split(/[\s,，、|]+/).map(t => t.replace(/^#/,'')).filter(Boolean))].slice(0,12);
  const body = (form?.[3] || raw).trim().replace(/<img\b[^>]*\bsrc="(https:\/\/github\.com\/user-attachments\/assets\/[a-f0-9-]+)"[^>]*>/gi,
    (_,src) => '![图片](' + src + ')');
  if (!body) return null;
  const day = new Date(Date.parse(item.createdAt) + 8 * 3600000).toISOString().slice(0,10);
  const discussion = {
    number: item.number, count: item.comments.totalCount,
    comments: item.comments.nodes.filter(c => c.author && !c.isMinimized && c.bodyText.trim()).map(c => ({
      login: c.author.login, owner: c.author.databaseId === owner, created: c.createdAt,
      body: c.bodyText.trim().length > 600 ? c.bodyText.trim().slice(0,600).toWellFormed() + '…' : c.bodyText.trim(),
      replies: c.replies.totalCount,
    })),
  };
  const meta = { title: untitled ? '碎碎念 · ' + day : label,
    layout: note ? 'thought' : 'single', date: item.createdAt, untitled, tags, discussion };
  if (!note) meta.topic = tags[0] || '随笔';
  const folder = note ? '_notes' : '_posts';
  return { key: folder + '/' + day + '-discussion-' + item.number + '.md',
    markdown: '---\n' + JSON.stringify(meta) + '\n---\n' + body + '\n' };
}

export async function sync(read = page) {
  const entries = {};
  let cursor = null;
  do {
    const { nodes, pageInfo } = await read(cursor);
    for (const item of nodes) {
      const post = publication(item);
      if (post) entries[post.key] = post.markdown;
    }
    cursor = pageInfo.hasNextPage ? pageInfo.endCursor : null;
  } while (cursor);
  return entries;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const entries = await sync();
  await mkdir('.content', { recursive: true });
  await writeFile('.content/next.json',JSON.stringify(entries));
  await rename('.content/next.json','.content/discussions.json');
  console.log('Synced owner publications:',Object.keys(entries).length);
}
