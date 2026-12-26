import assert from 'node:assert/strict';
import test from 'node:test';
import { parse } from 'yaml';
import { readFileSync } from 'node:fs';
import { publication, sync } from '../scripts/discussions.mjs';

const form = parse(readFileSync('.github/DISCUSSION_TEMPLATE/announcements.yml','utf8'));
const fixture = {
  number: 42, category: {id:'DIC_kwDOKmQgOs4DObcA'},
  author: {__typename:'User',databaseId:56348924}, createdAt:'2025-09-30T16:01:23Z',
  title:form.title, body:'### 内容类型\r\n\r\n碎碎念\r\n\r\n### 话题\r\n\r\n_No response_\r\n\r\n### 正文\r\n\r\n**正文**',
  comments:{totalCount:0,nodes:[]},
};
const meta = entry => parse(entry.markdown.split('\n')[1]);

test('only blog owner announcements can publish', () => {
  for (const author of [null,{__typename:'Bot',databaseId:56348924},{__typename:'User',databaseId:10}]) {
    assert.equal(publication({...fixture,author}),null);
  }
  assert.equal(publication({...fixture,category:{id:'other'}}),null);
  assert.equal(publication({...fixture,title:'Unrelated',body:'Discussion'}),null);
});

test('form, Shanghai date boundary and untitled short posts', () => {
  assert.deepEqual(form.body.filter(field=>field.id).map(field=>field.attributes.label),['内容类型','话题','正文']);
  const entry=publication(fixture);
  assert.equal(entry.key,'_notes/2025-10-01-discussion-42.md');
  assert.equal(meta(entry).untitled,true);
  assert.deepEqual(meta(entry).tags,[]);
  assert.ok(entry.markdown.endsWith('\n**正文**\n'));
  const noTags = fixture.body.replace('### 话题\r\n\r\n_No response_\r\n\r\n','');
  assert.equal(publication({...fixture,body:noTags}).markdown,entry.markdown);
});

test('article metadata, comment moderation, edits and pagination', async () => {
  const article={...fixture,number:43,title:'A: B',body:fixture.body.replace('碎碎念','文章').replace('_No response_','#AI 读书 AI'),
    comments:{totalCount:2,nodes:[
      {isMinimized:true,bodyText:'Hidden',author:{login:'reader'}},
      {isMinimized:false,createdAt:fixture.createdAt,bodyText:'<b>Hi</b>',author:{login:'reader',databaseId:20},replies:{totalCount:1}}
    ]}};
  const entry=publication(article);
  assert.equal(entry.key,'_posts/2025-10-01-discussion-43.md');
  assert.equal(publication({...article,title:'Edited'}).key,entry.key);
  const data=meta(entry);
  assert.equal(data.title,'A: B');
  assert.deepEqual(data.tags,['AI','读书']);
  assert.equal(data.discussion.comments.length,1);
  assert.equal(data.discussion.comments[0].owner,false);
  assert.equal(data.discussion.comments[0].body,'<b>Hi</b>');
  const result=await sync(async cursor=>cursor?
    {nodes:[article],pageInfo:{hasNextPage:false}}:
    {nodes:[fixture],pageInfo:{hasNextPage:true,endCursor:'next'}});
  assert.equal(Object.keys(result).length,2);
  assert.equal(result[entry.key],entry.markdown);
});

test('GitHub mobile editor without a category form', () => {
  const manual = publication({...fixture,title:'文章｜标题',body:'## 段落\n\n内容'});
  assert.equal(meta(manual).title,'标题');
  assert.equal(meta(manual).layout,'single');
  assert.ok(manual.markdown.endsWith('\n## 段落\n\n内容\n'));
});
