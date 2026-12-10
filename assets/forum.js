/* ASRA Member Collaboration Forum: a social style feed with rich posts, photos, links, likes and collapsible reply chains.
   Works with Supabase (see supabase/schema.sql). Without it the feed is read only. */
(function(){
  var A=window.ASRAAuth,$=function(i){return document.getElementById(i)};
  var feed=$('feed');if(!feed)return;
  var DEMO=!!window.ASRA_FORUM_DEMO;
  var DAY=86400000;
  function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}
  function nameOf(u){return (u.user_metadata&&u.user_metadata.full_name)||u.email||'Member'}
  var LINKS={};try{fetch('/assets/memberlinks.json').then(function(r){return r.json()}).then(function(j){LINKS=j;if(typeof render==='function'&&msgs&&msgs.length)render()}).catch(function(){})}catch(e){}
  function cnorm(n){return String(n||'').toLowerCase().replace(/&/g,' and ').replace(/[^a-z0-9 ]/g,' ').split(/\s+/).filter(function(x){return x&&!/^(inc|llc|ltd|corp|corporation|co|company|the|lp|llp)$/.test(x)}).join('')}
  function companyOf(u){return ((u&&u.user_metadata&&u.user_metadata.company)||'').trim()}
  function nameEl(m){var A=window.ASRAAuth;
    if(!m.author_id||!A||!A.configured||!A.user||window.ASRA_FORUM_DEMO)return el('strong','',m.author_name);
    var b=el('button','fnlink',m.author_name);b.type='button';b.title='View profile';b.onmouseenter=b.onfocus=function(){A.loadProfile(function(){window.ASRAProfile.hover(b,m.author_id,m.author_name)})};b.onclick=function(){A.loadProfile(function(){window.ASRAProfile.view(m.author_id,m.author_name)})};return b}
  function coEl(name){if(!name)return null;var u=LINKS[cnorm(name)];var w=el('span','fco');w.appendChild(document.createTextNode(' \u00b7 '));
    if(u&&/^https?:\/\//.test(u)){var a=el('a','',name);a.href=u;a.target='_blank';a.rel='noopener';w.appendChild(a)}else w.appendChild(document.createTextNode(name));return w}
  function initials(n){var p=String(n).replace(/@.*/,'').split(/[\s._]+/).filter(Boolean);return ((p[0]||'?')[0]+(p[1]?p[1][0]:'')).toUpperCase()}
  function hue(n){var h=0;for(var i=0;i<n.length;i++)h=(h*31+n.charCodeAt(i))%360;return h}
  function ago(d){var s=(Date.now()-new Date(d).getTime())/1000;
    if(s<60)return 'Just now';if(s<3600)return Math.floor(s/60)+' min ago';if(s<86400)return Math.floor(s/3600)+' hr ago';
    if(s<86400*30)return Math.floor(s/86400)+' d ago';if(s<86400*365)return Math.floor(s/86400/30)+' mo ago';
    var y=Math.floor(s/86400/365);return y+(y===1?' year ago':' years ago')}

  /* ---------- safe HTML ---------- */
  var OK={B:1,STRONG:1,I:1,EM:1,U:1,UL:1,OL:1,LI:1,BR:1,P:1,DIV:1,A:1,IMG:1};
  function clean(node,out){
    Array.prototype.forEach.call(node.childNodes,function(n){
      if(n.nodeType===3){out.appendChild(document.createTextNode(n.nodeValue));return}
      if(n.nodeType!==1)return;
      var t=n.tagName;
      if(t==='SCRIPT'||t==='STYLE'||t==='IFRAME'||t==='OBJECT')return;
      if(!OK[t]){clean(n,out);return}
      var c=document.createElement(t.toLowerCase());
      if(t==='A'){var h=n.getAttribute('href')||'';if(!/^(https?:\/\/|mailto:)/i.test(h)){clean(n,out);return}
        c.setAttribute('href',h);c.setAttribute('target','_blank');c.setAttribute('rel','noopener noreferrer nofollow')}
      if(t==='IMG'){var s=n.getAttribute('src')||'';if(!/^(https:\/\/|data:image\/(png|jpeg|webp|gif);base64,)/i.test(s))return;
        c.setAttribute('src',s);c.setAttribute('alt',n.getAttribute('alt')||'Photo shared in the forum');c.setAttribute('loading','lazy')}
      clean(n,c);out.appendChild(c)});
    return out}
  function sanitize(html){var d=new DOMParser().parseFromString('<body>'+html+'</body>','text/html');return clean(d.body,document.createElement('div')).innerHTML}
  var URLRE=/\b((?:https?:\/\/|www\.)[^\s<]+[^\s<.,;:!?)\]'"])/gi;
  function linkify(root){
    var w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,null),list=[],n;
    while((n=w.nextNode())){if(!n.parentNode.closest('a')&&URLRE.test(n.nodeValue))list.push(n);URLRE.lastIndex=0}
    list.forEach(function(t){
      var f=document.createDocumentFragment(),s=t.nodeValue,last=0,m;URLRE.lastIndex=0;
      while((m=URLRE.exec(s))){f.appendChild(document.createTextNode(s.slice(last,m.index)));
        var a=el('a','',m[1]);a.href=/^www\./i.test(m[1])?'https://'+m[1]:m[1];a.target='_blank';a.rel='noopener noreferrer nofollow';f.appendChild(a);last=m.index+m[0].length}
      f.appendChild(document.createTextNode(s.slice(last)));t.parentNode.replaceChild(f,t)});
    return root}
  function show(html){var d=el('div','fbody');d.innerHTML=sanitize(html);return linkify(d)}
  function textOf(html){var d=document.createElement('div');d.innerHTML=sanitize(html);return d.textContent.trim()}

  /* ---------- seed (the original welcome thread) ---------- */
  var SEED=[
    {id:'seed1',parent_id:null,author_id:null,author_name:'asrassociation@outlook.com',created_at:new Date(Date.now()-380*DAY).toISOString(),
     body:'<p><strong>Hello fellow ASRA Members!</strong></p><p>Introducing our Member Forum – a dedicated space for industry professionals to connect, share insights, and collaborate. Engage in discussions, ask questions, and exchange ideas with fellow members to stay informed and strengthen your network. Join the conversation today!</p>'},
    {id:'seed2',parent_id:'seed1',author_id:null,author_name:'Kathleen Russo',created_at:new Date(Date.now()-379*DAY).toISOString(),
     body:'<p>Great feature Jamie! A wonderful way to share ideas, job openings, etc.</p>'},
    {id:'seed3',parent_id:'seed1',author_id:null,author_name:'asrassociation@outlook.com',created_at:new Date(Date.now()-379*DAY+3600000).toISOString(),
     body:'<p>Thanks Kathleen. It’s great to have a place where ASRA members can come and collaborate!</p>'}
  ];

  /* ---------- data layer ---------- */
  var me=null,msgs=[],likes={},store;
  var DEMOUSER={id:'demo-user',email:'member@example.com',user_metadata:{full_name:'You (preview)'}};
  if(DEMO){
    var mem={msgs:SEED.slice(),likes:{}};
    store={
      load:function(){return Promise.resolve({msgs:mem.msgs.slice(),likes:JSON.parse(JSON.stringify(mem.likes))})},
      add:function(m){m.author_id=me&&me.id;m.id='m'+Date.now()+Math.floor(Math.random()*1000);m.created_at=new Date().toISOString();mem.msgs.push(m);return Promise.resolve()},
      upd:function(id,body){mem.msgs.forEach(function(m){if(m.id===id){m.body=body;m.edited_at=new Date().toISOString()}});return Promise.resolve()},
      del:function(id){var kill={};kill[id]=1;var ch=true;while(ch){ch=false;mem.msgs.forEach(function(m){if(!kill[m.id]&&kill[m.parent_id]){kill[m.id]=1;ch=true}})}
        mem.msgs=mem.msgs.filter(function(m){return !kill[m.id]});return Promise.resolve()},
      like:function(id,uid,r){var a=mem.likes[id]||(mem.likes[id]=[]);var i=-1;a.forEach(function(x,k){if(x.u===uid)i=k});if(i<0)a.push({u:uid,r:r});else if(a[i].r===r)a.splice(i,1);else a[i].r=r;return Promise.resolve()},
      upload:function(blob){return new Promise(function(res){var r=new FileReader();r.onload=function(){res(r.result)};r.readAsDataURL(blob)})}
    };
  }else if(A&&A.configured){
    store={
      load:function(){return Promise.all([
        A.client.from('forum_messages').select('*').order('created_at'),
        A.client.from('forum_likes').select('*'),
        A.client.from('member_profiles_public').select('user_id,avatar_url,display_name').then(function(x){return x},function(){return{}})]).then(function(r){
          ((r[2]&&r[2].data)||[]).forEach(function(x){if(x.avatar_url)avmap[x.user_id]=x.avatar_url;if(x.display_name)nmmap[x.user_id]=x.display_name});
          var lk={};(r[1].data||[]).forEach(function(x){(lk[x.message_id]||(lk[x.message_id]=[])).push({u:x.user_id,r:x.reaction||'\ud83d\udc4d'})});
          return {msgs:r[0].data||[],likes:lk}})},
      add:function(m){var row={parent_id:m.parent_id,body:m.body,author_id:me.id,author_name:m.author_name};
        if(m.article_url){row.article_url=m.article_url;row.article_title=m.article_title||null;row.article_src=m.article_src||null;row.article_date=m.article_date||null}
        function go(r0){return A.client.from('forum_messages').insert(r0).then(function(r){if(r.error)throw r.error})}
        if(m.author_company){var withCo=Object.assign({author_company:m.author_company},row);return go(withCo).catch(function(){return go(row)})}
        return go(row)},
      upd:function(id,body){var at=new Date().toISOString();return A.client.from('forum_messages').update({body:body,edited_at:at}).eq('id',id).eq('author_id',me.id).select().then(function(r){if(r.error)throw r.error;if(!r.data||!r.data.length)throw new Error('not saved')})},
      del:function(id){return A.client.from('forum_messages').delete().eq('id',id)},
      like:function(id,uid,r){var q=A.client.from('forum_likes');
        return q.select('message_id,reaction').eq('message_id',id).eq('user_id',uid).then(function(x){
          var row=x.data&&x.data[0];
          if(!row)return A.client.from('forum_likes').insert({message_id:id,user_id:uid,reaction:r}).then(function(z){if(z.error)throw z.error});
          if((row.reaction||'\ud83d\udc4d')===r)return A.client.from('forum_likes').delete().eq('message_id',id).eq('user_id',uid).then(function(z){if(z.error)throw z.error});
          return A.client.from('forum_likes').update({reaction:r}).eq('message_id',id).eq('user_id',uid).then(function(z){if(z.error)throw z.error})})},
      upload:function(blob){var path=me.id+'/'+Date.now()+'.jpg';
        return A.client.storage.from('forum-images').upload(path,blob,{contentType:'image/jpeg'}).then(function(r){
          if(r.error)throw r.error;return A.client.storage.from('forum-images').getPublicUrl(path).data.publicUrl})}
    };
  }else{
    store={load:function(){return Promise.resolve({msgs:SEED.slice(),likes:{}})}};
  }

  /* ---------- rich editor ---------- */
  var EMOJI=['😀','😊','🙂','😉','😍','😂','🤔','🙌','👏','👍','🙏','🎉','🔥','💡','✅','❤️','⭐','📅','📍','💼','✈️','🤝','💬','📈'];
  function resize(file){return new Promise(function(res,rej){
    var img=new Image(),u=URL.createObjectURL(file);
    img.onload=function(){var m=1200,s=Math.min(1,m/Math.max(img.width,img.height)),c=document.createElement('canvas');
      c.width=Math.round(img.width*s);c.height=Math.round(img.height*s);var x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(img,0,0,c.width,c.height);
      URL.revokeObjectURL(u);c.toBlob(function(b){b?res(b):rej(new Error('Could not read that photo'))},'image/jpeg',.82)};
    img.onerror=function(){rej(new Error('Could not read that photo'))};img.src=u})}

  function editor(o){
    var wrap=el('div','fed'+(o.compact?' compact':'')),area=el('div','fedit'),saved=null;
    area.contentEditable='true';area.setAttribute('role','textbox');area.setAttribute('aria-multiline','true');
    area.setAttribute('aria-label',o.placeholder||'Write here');area.setAttribute('data-ph',o.placeholder||'');
    var tb=el('div','ftb'),note=el('div','fnote');note.setAttribute('role','status');
    function keep(){var s=getSelection();if(s.rangeCount&&area.contains(s.anchorNode))saved=s.getRangeAt(0).cloneRange()}
    function restore(){area.focus();if(saved){var s=getSelection();s.removeAllRanges();s.addRange(saved)}}
    function btn(label,title,fn,cls){var b=el('button','ftool'+(cls?' '+cls:''),label);b.type='button';b.title=title;b.setAttribute('aria-label',title);
      b.addEventListener('mousedown',function(e){e.preventDefault()});b.addEventListener('click',function(e){e.preventDefault();fn()});tb.appendChild(b);return b}
    function cmd(c){return function(){restore();document.execCommand(c,false,null);upd()}}
    btn('B','Bold',cmd('bold'),'b');btn('I','Italic',cmd('italic'),'i');btn('U','Underline',cmd('underline'),'u');
    btn('• List','Bulleted list',cmd('insertUnorderedList'));btn('1. List','Numbered list',cmd('insertOrderedList'));
    var lrow=el('div','flink');lrow.hidden=true;
    var li=el('input');li.type='url';li.placeholder='Paste a link, for example https://www.example.com';li.setAttribute('aria-label','Link address');
    var la=el('button','btn','Add link');la.type='button';var lc=el('button','btn line','Cancel');lc.type='button';
    lrow.appendChild(li);lrow.appendChild(la);lrow.appendChild(lc);
    btn('Link','Insert a link',function(){keep();lrow.hidden=false;li.value='';li.focus()});
    la.addEventListener('click',function(){var v=li.value.trim();if(!v)return;if(!/^(https?:\/\/|mailto:)/i.test(v))v='https://'+v;
      restore();var s=getSelection();
      if(s.isCollapsed){document.execCommand('insertHTML',false,'<a href="'+v.replace(/"/g,'&quot;')+'">'+v.replace(/</g,'&lt;')+'</a>&nbsp;')}
      else document.execCommand('createLink',false,v);
      lrow.hidden=true;upd()});
    lc.addEventListener('click',function(){lrow.hidden=true;restore()});
    li.addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();la.click()}if(e.key==='Escape')lc.click()});
    var ep=el('div','femoji');ep.hidden=true;
    EMOJI.forEach(function(e){var b=el('button','',e);b.type='button';b.setAttribute('aria-label','Insert '+e);
      b.addEventListener('mousedown',function(ev){ev.preventDefault()});
      b.addEventListener('click',function(){restore();document.execCommand('insertText',false,e);upd()});ep.appendChild(b)});
    btn('😊','Add an emoji',function(){keep();ep.hidden=!ep.hidden});
    var fi=el('input');fi.type='file';fi.accept='image/*';fi.hidden=true;
    if(store&&store.upload)btn('Photo','Add a photo',function(){keep();fi.click()});
    fi.addEventListener('change',function(){var f=fi.files[0];if(!f)return;note.textContent='Adding your photo…';
      resize(f).then(function(b){return store.upload(b)}).then(function(url){restore();
        document.execCommand('insertHTML',false,'<img src="'+url+'" alt="Photo shared in the forum"><br>');note.textContent='';upd()})
        .catch(function(e){note.textContent=(e&&e.message)||'The photo could not be added.'});fi.value=''});
    var foot=el('div','ffoot'),send=el('button','btn',o.submit||'Post');send.type='button';send.disabled=true;foot.appendChild(note);
    if(o.cancel){var cb=el('button','btn line','Cancel');cb.type='button';cb.addEventListener('click',o.cancel);foot.appendChild(cb)}
    foot.appendChild(send);
    function empty(){return !textOf(area.innerHTML)&&!area.querySelector('img')}
    function upd(){send.disabled=empty()}
    area.addEventListener('input',upd);area.addEventListener('keyup',keep);area.addEventListener('mouseup',keep);area.addEventListener('blur',keep);
    area.addEventListener('paste',function(e){var t=(e.clipboardData||window.clipboardData).getData('text/plain');e.preventDefault();document.execCommand('insertText',false,t)});
    send.addEventListener('click',function(){if(empty())return;send.disabled=true;o.onSubmit(sanitize(area.innerHTML),function(ok){if(ok){area.innerHTML='';}upd()})});
    wrap.appendChild(area);wrap.appendChild(tb);wrap.appendChild(lrow);wrap.appendChild(ep);wrap.appendChild(fi);wrap.appendChild(foot);
    return {el:wrap,area:area,html:function(){return sanitize(area.innerHTML)},set:function(h){area.innerHTML=sanitize(h);upd()},focus:function(){area.focus()}}}


  /* ---------- reactions ---------- */
  var ROW=['\ud83d\udc4d','\ud83d\udc4e','\u2764\ufe0f','\ud83d\ude02','\ud83d\ude2e','\ud83d\ude22','\ud83d\ude21','\ud83d\udc4f','\ud83c\udf89','\ud83d\udd25','\ud83d\ude4f','\ud83d\udcaf'];
  var MORE=[
    ['Faces','\ud83d\ude00 \ud83d\ude03 \ud83d\ude04 \ud83d\ude01 \ud83d\ude06 \ud83d\ude05 \ud83e\udd23 \ud83d\ude42 \ud83d\ude09 \ud83d\ude0a \ud83d\ude07 \ud83e\udd70 \ud83d\ude0d \ud83e\udd29 \ud83d\ude18 \ud83d\ude0b \ud83d\ude1c \ud83e\udd2a \ud83e\udd17 \ud83e\udd14 \ud83e\udd28 \ud83d\ude10 \ud83d\ude11 \ud83d\ude44 \ud83d\ude0f \ud83d\ude2c \ud83d\ude34 \ud83e\udd2f \ud83d\ude33 \ud83e\udd7a \ud83d\ude2d \ud83d\ude24 \ud83d\ude31 \ud83d\ude0e \ud83e\udd13 \ud83e\udd73 \ud83d\ude15 \ud83d\ude41 \ud83d\ude2b \ud83e\udd22 \ud83e\udd2c'],
    ['Hands','\ud83d\udc4c \u270c\ufe0f \ud83e\udd1e \ud83e\udd1f \ud83e\udd18 \ud83e\udd19 \ud83d\udc48 \ud83d\udc49 \ud83d\udc46 \ud83d\udc47 \u270a \ud83d\udc4a \ud83d\ude4c \ud83e\udd1d \ud83d\udcaa \ud83d\udc4b \u270d\ufe0f \ud83e\udef6'],
    ['Hearts and symbols','\ud83e\udde1 \ud83d\udc9b \ud83d\udc9a \ud83d\udc99 \ud83d\udc9c \ud83d\udda4 \ud83e\udd0d \ud83d\udc94 \ud83d\udc95 \u2705 \u274c \u2753 \u2757 \u2b50 \u2728 \u26a0\ufe0f \ud83d\udcaf'],
    ['Celebrate and more','\ud83c\udf8a \ud83c\udfc6 \ud83e\udd47 \ud83d\ude80 \ud83d\udca1 \ud83d\udc40 \ud83c\udf7b \u2615 \ud83c\udf1f \ud83d\udcc8 \ud83d\udcbc \ud83d\udcdd \ud83d\udd14 \ud83c\udf0e \u2708\ufe0f \ud83c\udf89']
  ];
  (function(){var css='.facts{position:relative}.fchips{display:inline-flex;gap:6px;flex-wrap:wrap}.fchip{border:1px solid var(--line,#d6dde5);background:#fff;border-radius:999px;padding:1px 9px;font:700 .85rem var(--body,inherit);cursor:pointer;color:var(--muted,#555)}.fchip.on{border-color:#0878b8;background:#e8f4fb;color:#0878b8}.fchip:hover,.fchip:focus-visible{border-color:#0878b8}'+
    '.fpop{position:absolute;left:0;top:calc(100% + 4px);z-index:40;background:#fff;border:1px solid var(--line,#d6dde5);border-radius:16px;box-shadow:0 8px 24px rgba(0,0,0,.2);padding:6px 8px;width:max-content;max-width:min(94vw,372px)}'+
    '.fpop .frow{display:flex;flex-wrap:wrap;gap:2px}.fpop button.fe{border:0;background:transparent;font-size:1.5rem;line-height:1;padding:4px;border-radius:10px;cursor:pointer;min-width:40px;min-height:40px}.fpop button.fe:hover,.fpop button.fe:focus-visible{background:#e8f4fb}.fpop button.fe.on{background:#cfe8f7}'+
    '.fpop .fmore{font:700 .85rem var(--body,inherit);color:#0878b8;background:transparent;border:0;cursor:pointer;padding:6px 8px}.fgrid{max-height:230px;overflow:auto;margin-top:4px;border-top:1px solid var(--line,#d6dde5);padding-top:4px}.fgrid h4{margin:8px 0 2px;font:700 .72rem var(--body,inherit);color:var(--muted,#555);text-transform:uppercase;letter-spacing:.05em}.fwho{flex-basis:100%;font-size:.85rem;color:var(--muted,#555)}';
    css+='.fart{border:1px solid #d3e0ec;border-left:5px solid #0878b8;background:#f4f9fd;border-radius:10px;padding:10px 14px;margin:0 0 10px}.fartag{display:inline-block;font:700 .72rem var(--body,inherit);letter-spacing:.05em;text-transform:uppercase;color:#fff;background:#0878b8;border-radius:999px;padding:2px 10px;margin-bottom:6px}.farth{display:block;font-weight:700;font-size:1.05rem;color:#0b2f57;text-decoration:none;line-height:1.3}.farth:hover{text-decoration:underline}.fartm{font-size:.85rem;color:var(--muted,#555);margin:3px 0 6px}.fartb{font-size:.88rem;font-weight:600;color:#0878b8;margin-right:12px}.ffilt{display:flex;gap:8px;margin:0 0 12px}.ffbtn{border:1.5px solid #0b2f57;background:#fff;color:#0b2f57;border-radius:999px;padding:6px 14px;font:600 .88rem var(--body,inherit);cursor:pointer}.ffbtn.on{background:#0b2f57;color:#fff}.fartnew{border:2px solid #0878b8;border-radius:12px;padding:14px 16px;margin:0 0 18px;background:#fff}.fartnew h2{margin:0 0 8px;font-size:1.2rem}.fhl{outline:3px solid #0878b8;outline-offset:4px;border-radius:12px}';
    var st=document.createElement('style');st.textContent=css;document.head.appendChild(st)})();
  function closePops(){var p=document.querySelectorAll('.fpop');for(var i=0;i<p.length;i++){var b=p[i].parentNode&&p[i].parentNode.querySelector('.fact[aria-expanded]');if(b)b.setAttribute('aria-expanded','false');p[i].remove()}}
  document.addEventListener('click',function(e){if(!e.target.closest||!e.target.closest('.fpop,.fact[aria-haspopup]'))closePops()});
  document.addEventListener('keydown',function(e){if(e.key==='Escape')closePops()});
  function pick(m,r){closePops();snap();store.like(m.id,me.id,r).then(refresh,function(){})}
  function togglePop(bar,btn,m,mine){
    if(bar.querySelector('.fpop')){closePops();return}
    closePops();var pop=el('div','fpop');pop.setAttribute('role','group');pop.setAttribute('aria-label','Choose a reaction');
    function eb(r){var b=el('button','fe'+(mine&&mine.r===r?' on':''),r);b.type='button';b.setAttribute('aria-label','React with '+r);b.addEventListener('click',function(){pick(m,r)});return b}
    var row=el('div','frow');ROW.forEach(function(r){row.appendChild(eb(r))});pop.appendChild(row);
    var more=el('button','fmore','More reactions');more.type='button';more.setAttribute('aria-expanded','false');
    var grid=null;more.addEventListener('click',function(){
      if(grid){grid.remove();grid=null;more.textContent='More reactions';more.setAttribute('aria-expanded','false');return}
      grid=el('div','fgrid');MORE.forEach(function(g){grid.appendChild(el('h4','',g[0]));var rw=el('div','frow');g[1].split(' ').forEach(function(r){rw.appendChild(eb(r))});grid.appendChild(rw)});
      pop.appendChild(grid);more.textContent='Fewer reactions';more.setAttribute('aria-expanded','true')});
    pop.appendChild(more);
    if(mine){var rm=el('button','fmore','Remove my reaction');rm.type='button';rm.addEventListener('click',function(){pick(m,mine.r)});pop.appendChild(rm)}
    bar.appendChild(pop);btn.setAttribute('aria-expanded','true')}
  function whoName(u){if(me&&u===me.id)return 'You';return nmmap[u]||authname[u]||'A member'}
  var authname={};
  function chips(bar,m,L,mine){
    msgs.forEach(function(x){if(x.author_id&&x.author_name)authname[x.author_id]=x.author_name});
    var by={},order=[];L.forEach(function(x){if(!by[x.r]){by[x.r]=[];order.push(x.r)}by[x.r].push(x.u)});
    order.sort(function(a,b){return by[b].length-by[a].length});
    var wrap=el('span','fchips'),panel=null,shown=null;
    order.forEach(function(r){var c=el('button','fchip'+(mine&&mine.r===r?' on':''),r+' '+by[r].length);c.type='button';
      c.setAttribute('aria-label',by[r].length+(by[r].length===1?' person reacted with ':' people reacted with ')+r+'. Show who');
      c.addEventListener('click',function(){
        if(panel){panel.remove();panel=null}
        if(shown===r){shown=null;return}
        shown=r;panel=el('div','fwho',r+'  '+by[r].map(whoName).join(', '));bar.appendChild(panel)});wrap.appendChild(c)});
    return wrap}
  /* ---------- feed ---------- */
  var open={},replying=null,editing=null,drafts={},eds={},flt='all',hl=null;
  var avmap={},nmmap={};
  function avatar(n,small,id){var a=el('span','fav'+(small?' sm':''),initials(n));a.style.background='hsl('+hue(n)+',45%,38%)';a.setAttribute('aria-hidden','true');
    var u=id&&avmap[id];if(u&&/^https:\/\/[^\s"'<>]+$/i.test(u)){a.textContent='';var i=el('img');i.src=u;i.alt='';i.loading='lazy';i.onerror=function(){i.remove();a.textContent=initials(n)};a.appendChild(i)}return a}
  function kids(id){return msgs.filter(function(m){return m.parent_id===id})}
  function count(id){var n=0;kids(id).forEach(function(k){n+=1+count(k.id)});return n}
  function gate(){var u=$('composer');u.scrollIntoView&&u.scrollIntoView({behavior:'smooth',block:'center'})}

  function actions(m,depth){
    var bar=el('div','facts'),L=likes[m.id]||[],mine=null;L.forEach(function(x){if(me&&x.u===me.id)mine=x});
    var lb=el('button','fact'+(mine?' on':''),mine?mine.r:'React');lb.type='button';lb.setAttribute('aria-haspopup','true');lb.setAttribute('aria-expanded','false');
    lb.setAttribute('aria-label',mine?('Your reaction is '+mine.r+'. Change or remove it'):'React to this post');if(mine)lb.style.fontSize='1.15rem';
    lb.addEventListener('click',function(){if(!me||!store.like){gate();return}togglePop(bar,lb,m,mine)});
    var hv=null;lb.addEventListener('mouseenter',function(){if(!window.matchMedia||!matchMedia('(hover:hover)').matches||!me||!store.like)return;hv=setTimeout(function(){if(!bar.querySelector('.fpop'))togglePop(bar,lb,m,mine)},350)});
    lb.addEventListener('mouseleave',function(){clearTimeout(hv)});
    bar.appendChild(lb);
    var rb=el('button','fact','Reply');rb.type='button';
    rb.addEventListener('click',function(){if(!me||!store.add){gate();return}snap();replying=(replying===m.id)?null:m.id;open[m.id]=true;if(depth>=2)open[m.parent_id]=true;render()});bar.appendChild(rb);
    if(L.length)bar.appendChild(chips(bar,m,L,mine));
    bar.appendChild(el('span','fstat',ago(m.created_at)));
    if(me&&m.author_id&&m.author_id===me.id&&store.upd){var eb=el('button','fact','Edit');eb.type='button';
      eb.addEventListener('click',function(){snap();editing=(editing===m.id)?null:m.id;render()});bar.appendChild(eb)}
    if(me&&m.author_id&&m.author_id===me.id&&store.del){var db=el('button','fact del','Delete');db.type='button';
      db.addEventListener('click',function(){if(!db.dataset.sure){db.dataset.sure='1';db.textContent='Tap again to delete';setTimeout(function(){db.dataset.sure='';db.textContent='Delete'},3500);return}
        store.del(m.id).then(refresh)});bar.appendChild(db)}
    if(m.edited_at){var ed=el('span','fedited','Edited');ed.title='Edited '+new Date(m.edited_at).toLocaleString('en-US');bar.appendChild(ed)}
    if(!(me&&m.author_id&&m.author_id===me.id)){var rp=el('button','fact rep','Report post');rp.type='button';rp.setAttribute('aria-haspopup','dialog');
      rp.addEventListener('click',function(){if(!me){gate();return}reportBox(m,rp)});bar.appendChild(rp)}
    return bar}

  /* ---------- report a post: sends the same way as the Contact Us form ---------- */
  var REASONS=['Harassment or personal attack','Inappropriate or offensive content','Other','Personal or confidential information','Spam or advertising','Something untrue or misleading'];
  function plain(h){var d=document.createElement('div');d.innerHTML=h||'';return (d.textContent||'').replace(/\s+/g,' ').trim()}
  function reportBox(m,opener){
    var bg=el('div','rmodal');var box=el('div','rbox');box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.setAttribute('aria-labelledby','rTitle');
    var h=el('h2','','Report this post');h.id='rTitle';box.appendChild(h);
    box.appendChild(el('p','hint','Tell the ASRA board why you are reporting this post by '+m.author_name+'. A board member will review it.'));
    var f1=el('div','field');var l1=el('label','','Why are you reporting this post? *');l1.setAttribute('for','rWhy');
    var sel=document.createElement('select');sel.id='rWhy';var o0=el('option','','Choose a reason');o0.value='';sel.appendChild(o0);
    REASONS.forEach(function(r){var o=el('option','',r);o.value=r;sel.appendChild(o)});f1.appendChild(l1);f1.appendChild(sel);box.appendChild(f1);
    var f2=el('div','field');var l2=el('label','','Tell us more *');l2.setAttribute('for','rMore');var ta=document.createElement('textarea');ta.id='rMore';f2.appendChild(l2);f2.appendChild(ta);box.appendChild(f2);
    var out=el('div','out');out.setAttribute('role','status');box.appendChild(out);
    var row=el('div','rrow');var send=el('button','btn','Send report');send.type='button';var cx=el('button','btn line','Cancel');cx.type='button';row.appendChild(send);row.appendChild(document.createTextNode(' '));row.appendChild(cx);box.appendChild(row);
    function close(){document.removeEventListener('keydown',key);bg.remove();if(opener&&opener.focus)opener.focus()}
    function key(e){if(e.key==='Escape')close()}
    document.addEventListener('keydown',key);cx.addEventListener('click',close);bg.addEventListener('click',function(e){if(e.target===bg)close()});
    send.addEventListener('click',function(){
      if(!sel.value||!ta.value.trim()){out.className='out show';out.textContent='Please choose a reason and tell us more.';return}
      var body='Reported by: '+nameOf(me)+'\nEmail: '+(me.email||'')+'\n\nPost by: '+m.author_name+'\nPosted: '+new Date(m.created_at).toLocaleString('en-US')+'\nPost ID: '+m.id+'\nPage: '+location.origin+'/forum/\n\nPost text:\n'+plain(m.body).slice(0,1500)+'\n\nReason: '+sel.value+'\n\nDetails:\n'+ta.value.trim();
      var subj='Forum post report';var ep=window.ASRA_FORM_ENDPOINT||'';
      function draft(msg){out.className='out show';out.innerHTML='';var p=el('div');p.innerHTML=msg+' You can also send it to <a href="mailto:ASRAssociation@Outlook.com" target="_blank" rel="noopener">ASRAssociation@Outlook.com</a>.';
        var pre=el('pre','','Subject: '+subj+'\n\n'+body);var b=el('button','btn','Copy message');b.type='button';
        b.addEventListener('click',function(){try{navigator.clipboard.writeText(pre.textContent).then(function(){b.textContent='Copied'},function(){b.textContent='Select the text and copy it'})}catch(e){b.textContent='Select the text and copy it'}});
        out.appendChild(p);out.appendChild(pre);out.appendChild(b)}
      if(!ep){draft('<strong>Sending is switched on when the site launches.</strong> Your report is ready to copy. Nothing has been sent.');return}
      send.disabled=true;out.className='out show';out.textContent='Sending...';
      fetch(ep,{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify({_subject:subj,message:body,email:me.email||''})})
        .then(function(r){send.disabled=false;if(r.ok){row.hidden=true;f1.hidden=true;f2.hidden=true;out.className='out show';out.textContent='Thank you. Your report was sent and a member of the ASRA board will review it.';var c2=el('button','btn','Close');c2.type='button';c2.addEventListener('click',close);box.appendChild(c2);c2.focus()}else draft('<strong>We could not send your report.</strong> Please copy it and email it instead.')})
        .catch(function(){send.disabled=false;draft('<strong>We could not send your report.</strong> Please copy it and email it instead.')})});
    bg.appendChild(box);document.body.appendChild(bg);sel.focus()}

  function replyBox(m,depth){
    var parent=depth>=2?m.parent_id:m.id;
    var box=el('div','freplybox');box.appendChild(avatar(nameOf(me),true,me.id));
    var ed=editor({compact:true,placeholder:'Write a reply…',submit:'Reply',cancel:function(){replying=null;delete drafts[m.id];render()},
      onSubmit:function(html,done){store.add({parent_id:parent,body:html,author_name:nameOf(me),author_company:companyOf(me)}).then(function(){replying=null;delete drafts[m.id];open[parent]=true;refresh()}).catch(function(){done(false)})}});
    if(drafts[m.id])ed.set(drafts[m.id]);eds[m.id]=ed;box.appendChild(ed.el);setTimeout(function(){if(replying===m.id)ed.focus()},0);return box}

  function editBox(m){
    var box=el('div','freplybox');
    var ed=editor({compact:true,placeholder:'Edit your post',submit:'Save',cancel:function(){editing=null;render()},
      onSubmit:function(html,done){store.upd(m.id,html).then(function(){editing=null;refresh()}).catch(function(){done(false);var n=el('p','fnote2','We could not save your change. Please try again.');box.appendChild(n)})}});
    ed.set(m.body);setTimeout(function(){ed.focus()},0);box.appendChild(ed.el);return box}

  var MO=['January','February','March','April','May','June','July','August','September','October','November','December'];
  function fdate(iso){if(!iso)return '';var p=String(iso).slice(0,10).split('-');return p.length===3?MO[+p[1]-1]+' '+(+p[2])+', '+p[0]:''}
  function artCard(a,tag){var c=el('div','fart');c.appendChild(el('span','fartag',tag||'News discussion'));
    var h=el('a','farth',a.article_title||'Insurance news article');if(/^https?:\/\//.test(a.article_url||'')){h.href=a.article_url;h.target='_blank';h.rel='noopener'}c.appendChild(h);
    var mt=[a.article_src,fdate(a.article_date)].filter(Boolean).join(' \u00b7 ');if(mt)c.appendChild(el('div','fartm',mt));
    var b=el('a','fartb','Open the original article');if(/^https?:\/\//.test(a.article_url||'')){b.href=a.article_url;b.target='_blank';b.rel='noopener';c.appendChild(b)}
    c.appendChild(document.createTextNode(' '));var n=el('a','fartb','See all insurance news');n.href='/news/';n.target='_blank';n.rel='noopener';c.appendChild(n);return c}
  function node(m,depth){
    var li=el('div',depth?'freply':'fpost');
    if(depth){li.appendChild(avatar(m.author_name,true,m.author_id))}
    var main=el('div',depth?'fmain':'');
    var head=el('div','fhead');if(!depth)head.appendChild(avatar(m.author_name,false,m.author_id));
    var who=el('div','fwho');var nm=el('div','fnm');nm.appendChild(nameEl(m));if(!depth&&m.author_company)nm.appendChild(coEl(m.author_company));who.appendChild(nm);if(!depth)who.appendChild(el('span','ftime',ago(m.created_at)));head.appendChild(who);
    var bubble=el('div',depth?'fbubble':'fcard');
    if(depth){bubble.appendChild(nameEl(m));if(m.author_company)bubble.appendChild(coEl(m.author_company));bubble.appendChild(editing===m.id?editBox(m):show(m.body))}
    else{main.appendChild(head);if(m.article_url)main.appendChild(artCard(m));main.appendChild(editing===m.id?editBox(m):show(m.body))}
    if(depth)main.appendChild(bubble);
    main.appendChild(actions(m,depth));
    var ch=kids(m.id),n=count(m.id);
    if(ch.length){
      var t=el('button','ftoggle',open[m.id]?'Hide replies':(n===1?'View 1 reply':'View all '+n+' replies'));t.type='button';t.setAttribute('aria-expanded',open[m.id]?'true':'false');
      t.addEventListener('click',function(){snap();open[m.id]=!open[m.id];render()});main.appendChild(t);
      if(open[m.id]){var chain=el('div','fchain');ch.forEach(function(k){chain.appendChild(node(k,Math.min(depth+1,2)))});main.appendChild(chain)}}
    if(replying===m.id&&me)main.appendChild(replyBox(m,depth));
    li.appendChild(main);return li}

  function snap(){Object.keys(eds).forEach(function(k){if(eds[k]&&eds[k].area.isConnected)drafts[k]=eds[k].html()});eds={}}
  function render(){
    feed.innerHTML='';
    var tops=msgs.filter(function(m){return !m.parent_id}).sort(function(a,b){return new Date(b.created_at)-new Date(a.created_at)});
    if(tops.some(function(m){return m.article_url})){var fb=el('div','ffilt');[['all','All posts'],['news','News discussions']].forEach(function(x){
      var b=el('button','ffbtn'+(flt===x[0]?' on':''),x[1]);b.type='button';b.setAttribute('aria-pressed',flt===x[0]?'true':'false');b.addEventListener('click',function(){snap();flt=x[0];render()});fb.appendChild(b)});feed.appendChild(fb)}
    if(flt==='news')tops=tops.filter(function(m){return m.article_url});
    if(!tops.length)feed.appendChild(el('p','fempty',flt==='news'?'No news discussions yet. Open Insurance News and choose Discuss with members on a story.':'No posts yet. Be the first to start a conversation.'));
    tops.forEach(function(m){var nd=node(m,0);nd.id='post-'+m.id;if(hl===m.id)nd.classList.add('fhl');feed.appendChild(nd)});
    if(hl){var t=$('post-'+hl);if(t){t.scrollIntoView({behavior:'smooth',block:'center'});hl=null}}
    var seedOnly=!(store.add);
    if(seedOnly)feed.appendChild(el('p','fnote2','Sign in to like and reply once the member forum is open.'));
  }
  function refresh(){snap();store.load().then(function(r){msgs=r.msgs;likes=r.likes;render()})}

  /* ---------- composer ---------- */
  var comp=$('composer'),mainEd=null;
  function paintComposer(){
    comp.innerHTML='';
    if(!me||!store.add){var g=el('div','fgate');
      g.appendChild(el('p','','You need to be registered to interact with the community.'));
      var a1=el('a','btn','Sign up');a1.href='/signin/?mode=signup';var a2=el('a','btn line','Member sign in');a2.href='/signin/';
      g.appendChild(a1);g.appendChild(document.createTextNode(' '));g.appendChild(a2);comp.appendChild(g);return}
    var row=el('div','fcomp');row.appendChild(avatar(nameOf(me),false,me.id));
    mainEd=editor({placeholder:'Share something with ASRA members. Ask a question, post a link or add a photo.',submit:'Post',
      onSubmit:function(html,done){store.add({parent_id:null,body:html,author_name:nameOf(me),author_company:companyOf(me)}).then(function(){mainEd.set('');refresh();done(true)}).catch(function(e){done(false);alert&&0})}});
    row.appendChild(mainEd.el);comp.appendChild(row)}

  var ARTQ=(function(){try{return new URLSearchParams(location.search).get('article')||''}catch(e){return ''}})();
  function artFlow(){
    if(!ARTQ)return;var url=ARTQ;ARTQ='';
    function insightsItem(){
      var m=String(url).match(/^https:\/\/www\.asrassociation\.com(\/insights\/[a-z0-9-]+\/)$/);if(!m)return Promise.resolve(null);
      return fetch('/insights/?v='+Date.now(),{cache:'no-store'}).then(function(r){return r.text()}).then(function(h){
        var doc=new DOMParser().parseFromString(h,'text/html'),link=doc.querySelector('article a[href="'+m[1]+'"]');if(!link)return null;
        var art=link.closest('article'),h2=art.querySelector('h2'),dt=art.querySelector('.date'),iso=null;
        if(dt){var q=new Date(dt.textContent.trim()+' 12:00:00');if(!isNaN(q))iso=q.getFullYear()+'-'+('0'+(q.getMonth()+1)).slice(-2)+'-'+('0'+q.getDate()).slice(-2)}
        return {u:url,h:(h2?h2.textContent:'').trim(),src:'ASRA Insights',d:iso}}).catch(function(){return null})}
    /* Regulatory items: https://www.asrassociation.com/regulatory/#<item id> */
    function regItem(){
      var m=String(url).match(/^https:\/\/www\.asrassociation\.com\/regulatory\/#([a-z0-9-]+)$/);if(!m)return Promise.resolve(null);
      return fetch('/assets/data/regulatory.json?v='+Date.now(),{cache:'no-store'}).then(function(r){return r.json()}).then(function(R){
        var x=(R.items||[]).filter(function(i){return i.id===m[1]})[0];if(!x)return null;
        return {u:url,h:x.h,src:'ASRA Regulatory',d:/^\d{4}-\d{2}-\d{2}$/.test(x.d)?x.d:null}}).catch(function(){return null})}
    fetch('/assets/news.json?v='+Date.now(),{cache:'no-store'}).then(function(r){return r.json()}).then(function(d){
      var f=(d.items||[]).filter(function(i){return i.u===url})[0];return f?f:insightsItem().then(function(x){return x||regItem()})}).then(function(it){
      var ex=msgs.filter(function(m){return m.article_url===url})[0];
      if(ex){flt='all';open[ex.id]=true;hl=ex.id;render();return}
      if(!it||!me||!store.add){if(!me)gate();return}
      var box=el('div','fartnew');box.appendChild(el('h2','',it.src==='ASRA Regulatory'?'Start a discussion about this regulatory update':'Start a discussion about this story'));
      box.appendChild(artCard({article_url:it.u,article_title:it.h,article_src:it.src,article_date:it.d},'Article'));
      var row=el('div','fcomp');row.appendChild(avatar(nameOf(me),false,me.id));
      var ed=editor({placeholder:'Add your thoughts for fellow members.',submit:'Start discussion',
        onSubmit:function(html,done){store.add({parent_id:null,body:html,author_name:nameOf(me),author_company:companyOf(me),article_url:it.u,article_title:it.h,article_src:it.src,article_date:it.d})
          .then(function(){box.remove();history.replaceState(null,'','/forum/');return store.load()}).catch(function(){return store.load()})
          .then(function(r){msgs=r.msgs;likes=r.likes;var t=msgs.filter(function(m){return m.article_url===url})[0];flt='all';if(t){hl=t.id;open[t.id]=true}render();done(!!t)})}});
      ed.set(it.src==='ASRA Regulatory'?'<p>How does this affect your business?</p>':'<p>What do you think about this story?</p>');row.appendChild(ed.el);box.appendChild(row);
      comp.parentNode.insertBefore(box,comp);box.scrollIntoView({behavior:'smooth',block:'start'});setTimeout(function(){ed.focus()},300)
    }).catch(function(){})}

  function start(u){me=u;var w=$('who');
    if(w){w.hidden=!u;if(u)w.textContent=(DEMO?'Preview mode, posts stay in this browser only. Signed in as ':'Signed in as ')+nameOf(u)}
    paintComposer();store.load().then(function(r){msgs=r.msgs;likes=r.likes;render();artFlow()})}

  if(DEMO){start(DEMOUSER)}
  else if(A){A.onChange(function(u){start(u)});if(!A.configured)start(null)}
  else start(null);
})();
