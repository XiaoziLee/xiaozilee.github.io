(() => {
  'use strict';
  const box=document.getElementById('comments');
  if(!box || window.top!==window.self)return;
  const $=s=>box.querySelector(s);
  const post=box.dataset.post;
  const params=new URLSearchParams(location.search);
  const returning=params.has('joined')||params.has('comment_error');
  if(returning)history.replaceState(null,'',location.pathname+location.hash);
  const service=box.dataset.portal||location.origin;
  const local=service===location.origin;
  const base=service+'/community/';
  const query='?post='+encodeURIComponent(post);
  const info=$('.comment-status'),list=$('.comment-list'),form=$('.comment-box'),message=$('textarea');
  const join=$('.join'),more=$('.load-more'),stats=document.querySelector('.reader-stats');
  const countLabel=document.querySelector('[data-views]');
  let before=0,enabled=false;
  const number=n=>n.toLocaleString('zh-CN');
  const node=(tag,text)=>{const e=document.createElement(tag);e.textContent=text;return e;};
  async function request(action,body,older=false) {
    const anonymous=action==='view';
    const response=await fetch(base+action+query+(older?'&before='+before:''),{
      method:body||anonymous?'POST':'GET',credentials:anonymous||!local?'omit':'same-origin',
      referrerPolicy:'strict-origin',cache:'no-store',signal:AbortSignal.timeout(12000),
      ...(body?{headers:{'Content-Type':'application/json','X-Lee-Comment':'1'},body:JSON.stringify(body)}:{})
    });
    const result=await response.json();
    if(!response.ok)throw new Error(result.error||'请求失败，请稍后重试。');
    return result;
  }
  function add(item){
    const li=document.createElement('li');
    const head=document.createElement('div');
    const name=node('a','@'+item.login);
    name.href='https://github.com/'+encodeURIComponent(item.login);
    name.rel='noopener nofollow ugc';name.target='_blank';
    head.append(name);
    if(item.owner)head.append(node('small','博主'));
    const date=new Date(item.created),time=node('time',date.toLocaleString('zh-CN',{hour12:false,dateStyle:'medium',timeStyle:'short'}));
    time.dateTime=date.toISOString();head.append(time);
    if(item.removable){
      const del=node('button','删除');del.type='button';
      del.onclick=async()=>{
        if(!confirm('确定删除这条评论吗？'))return;
        del.disabled=true;
        try{await request('remove',{id:item.id});await load();}catch(e){info.textContent=e.message;}
        finally{del.disabled=false;}
      };
      head.append(del);
    }
    li.append(head,node('p',item.body));
    list.append(li);
  }
  function showViews(n){countLabel.textContent=number(n)+' 次阅读';stats.hidden=false;}
  async function load(older=false){
    more.disabled=true;
    try{
      const thread=await request('thread',null,older);
      if(!older)list.replaceChildren();
      if(!older)showViews(thread.views);
      document.querySelector('[data-discuss]').textContent=number(thread.count)+' 条评论';
      $('[data-count]').textContent=number(thread.count);
      enabled=thread.loginEnabled;
      $('[data-account]').textContent=thread.account?'@'+thread.account:'';
      $('.signed-in').hidden=form.hidden=!thread.account;
      join.hidden=Boolean(thread.account);
      info.textContent=thread.count?'':'还没有评论。';
      for(const item of thread.items)add(item);
      before=thread.items.at(-1)?.id;
      more.hidden=!thread.more;
    }catch{
      info.textContent='评论暂时无法加载，请稍后再试。';
    }finally{more.disabled=false;}
  }
  $('.join form').onsubmit=e=>{
    if(enabled)return;
    e.preventDefault();info.textContent='这是本地预览。连接 GitHub 后即可登录评论。';
  };
  more.onclick=()=>load(true);
  form.onsubmit=async e=>{
    e.preventDefault();
    const send=form.querySelector('button'),body=message.value.trim();
    if(!body||send.disabled)return;
    send.disabled=true;
    try{await request('comment',{body});message.value='';await load();}
    catch(err){info.textContent=err.message;}
    finally{send.disabled=false;}
  };
  $('[data-logout]').onclick=async()=>{
    try{
      if(!(await fetch('/auth/logout',{method:'POST'})).ok)throw Error();
      location.reload();
    }catch{info.textContent='退出失败，请重试。';}
  };
  // Only a tab-local deduplication time is kept. Never send an ID with a page view.
  async function view(){
    if(document.visibilityState!=='visible')return;
    document.removeEventListener('visibilitychange',view);
    const key='lee:read:'+post;
    try{if(Date.now()-Number(sessionStorage.getItem(key))<1800000)return;}catch{}
    try{
      const result=await request('view');
      showViews(result.views);
      try{sessionStorage.setItem(key,String(Date.now()));}catch{}
    }catch{}
  }
  window.addEventListener('pageshow',e=>{if(e.persisted)location.reload();});
  load().then(()=>{
    if(returning){
      if(params.has('comment_error'))info.textContent='登录未完成，请重新使用 GitHub 登录。';
      box.scrollIntoView({block:'start'});
      return;
    }
    if(document.visibilityState==='visible')view();
    else document.addEventListener('visibilitychange',view);
  });
})();
