(function(){
  var A=window.ASRAAuth,$=function(i){return document.getElementById(i)};
  function name(u){return (u.user_metadata&&u.user_metadata.full_name)||u.email}
  function fmt(d){return new Date(d).toLocaleDateString('en-US',{year:'numeric',month:'short',day:'numeric'})}
  function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}
  function load(){
    if(!A.client)return;
    A.client.from('forum_posts').select('*').order('created_at',{ascending:false}).then(function(r){
      var box=$('newposts');box.innerHTML='';
      (r.data||[]).forEach(function(p){
        var s=el('section','thread');s.appendChild(el('h2','',p.title));
        s.appendChild(el('p','meta',p.author_name+' · '+fmt(p.created_at)));s.appendChild(el('p','',p.body));
        var rb=el('div','');s.appendChild(rb);box.appendChild(s);
        A.client.from('forum_replies').select('*').eq('post_id',p.id).order('created_at').then(function(q){
          (q.data||[]).forEach(function(x){var d=el('div','reply');d.appendChild(el('p','meta',x.author_name+' · '+fmt(x.created_at)));d.appendChild(el('p','',x.body));rb.appendChild(d)});
          if(A.user){
            var f=el('form','f');var ta=el('textarea');ta.placeholder='Write a reply';ta.required=true;var b=el('button','btn','Reply');b.type='submit';
            f.appendChild(ta);f.appendChild(b);
            f.addEventListener('submit',function(e){e.preventDefault();if(!ta.value.trim())return;
              A.client.from('forum_replies').insert({post_id:p.id,body:ta.value.trim(),author_id:A.user.id,author_name:name(A.user)}).then(load)});
            rb.appendChild(f);
          }
        });
      });
    });
  }
  A.onChange(function(u){
    $('gate').hidden=!!u;$('joinbox').hidden=!!u;$('postForm').hidden=!u;
    var w=$('who');w.hidden=!u;if(u){w.textContent='Signed in as '+name(u)}
    load();
  });
  $('postForm').addEventListener('submit',function(e){
    e.preventDefault();var t=$('p_title').value.trim(),b=$('p_body').value.trim();
    if(!t||!b||!A.user)return;
    A.client.from('forum_posts').insert({title:t,body:b,author_id:A.user.id,author_name:name(A.user)}).then(function(r){
      var o=$('postOut');o.className='out show';
      if(r.error){o.textContent='Your post could not be saved: '+r.error.message}else{o.textContent='Posted.';$('p_title').value='';$('p_body').value='';load()}
    });
  });
})();
