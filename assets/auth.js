/* Shared sign in helper. Loads the Supabase library only when config.js is filled in. */
(function(){
  var cfg=window.ASRA_SUPABASE||{};
  var A=window.ASRAAuth={configured:!!(cfg.url&&cfg.anonKey),client:null,user:null,ready:null,listeners:[]};
  A.onChange=function(f){A.listeners.push(f);if(A.ready)A.ready.then(function(){f(A.user)})};
  function emit(){A.listeners.forEach(function(f){try{f(A.user)}catch(e){}})}
  function loadProfile(cb){if(window.ASRAProfile)return cb();var x=document.createElement('script');x.src='/assets/profile.js?v=20261210y';x.onload=cb;document.head.appendChild(x)}
  A.loadProfile=loadProfile;
  /* Member sign in lives directly under the logo: wrap the logo and the account box in one column. */
  function place(){
    var l=document.getElementById('signinLink');if(!l)return null;
    var acct=document.getElementById('acctBox');if(acct)return acct;
    var br=document.querySelector('header.top .brand');if(!br||!br.parentNode)return null;
    var col=br.parentNode.classList&&br.parentNode.classList.contains('brandcol')?br.parentNode:null;
    if(!col){col=document.createElement('div');col.className='brandcol';br.parentNode.insertBefore(col,br);col.appendChild(br)}
    acct=document.createElement('div');acct.id='acctBox';acct.className='acct';col.appendChild(acct);acct.appendChild(l);return acct}
  function init(){place()}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
  function paint(){
    var l=document.getElementById('signinLink');if(!l)return;
    var acct=place();
    var s2=document.getElementById('sideSignin');if(s2&&A.user){s2.textContent='Sign out';s2.setAttribute('href','#');s2.onclick=function(e){e.preventDefault();A.client.auth.signOut().then(function(){location.href='/'})}}
    if(A.user){l.textContent='Sign out';l.setAttribute('href','#');l.onclick=function(e){e.preventDefault();A.client.auth.signOut().then(function(){location.href='/'})}
      var pb=document.getElementById('profileBtn');
      if(!pb){pb=document.createElement('a');pb.id='profileBtn';pb.className='signin profilebtn';pb.href='#';pb.textContent='Update member profile';l.parentNode.insertBefore(pb,l);l.classList.add('acctend');pb.classList.add('acctstart')
        pb.onclick=function(e){e.preventDefault();loadProfile(function(){window.ASRAProfile.edit()})}}
    }else{var q=document.getElementById('profileBtn');if(q)q.remove();l.classList.remove('acctend')}
  }
  if(!A.configured){A.ready=Promise.resolve();return}
  A.ready=new Promise(function(res){
    var s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';
    s.onload=function(){
      A.client=window.supabase.createClient(cfg.url,cfg.anonKey);
      A.client.auth.getSession().then(function(r){A.user=r.data.session?r.data.session.user:null;paint();emit();res();A.welcomeCheck();if(A.user&&!window.__asraVip){window.__asraVip=1;var vx=document.createElement('script');vx.src='/assets/vip.js?v=20261210a';document.head.appendChild(vx)}if(A.user&&!window.__asraNudge){window.__asraNudge=1;var nx=document.createElement('script');nx.src='/assets/profile-nudge.js?v=20261208a';document.head.appendChild(nx)}});
      A.client.auth.onAuthStateChange(function(_e,sess){A.user=sess?sess.user:null;paint();emit()});
    };
    s.onerror=function(){A.configured=false;res()};
    A.welcomeCheck=function(){if(!/[?&]welcome=1/.test(location.search)||!A.user)return;history.replaceState(null,'',location.pathname);loadProfile(function(){window.ASRAProfile.edit({welcome:true})})};
    document.head.appendChild(s);
  });
})();
