/* Members only gating. Shows items marked data-members once someone is signed in, and a sign in notice (data-guests) otherwise.
   Note: this hides content from visitors in the browser. For data that must stay private, keep it in Supabase behind row level security. */
(function(){
  var root=document.documentElement;
  function set(on){root.classList.toggle('is-member',!!on)}
  window.ASRA_setMember=set;
  if(window.ASRA_PREVIEW){set(true);return}
  var A=window.ASRAAuth;if(!A){set(false);return}
  set(false);
  A.onChange(function(u){set(!!u)});

  /* Member pages stay visible to everyone. When a visitor who is not signed in clicks one, show a sign in notice instead. */
  var LOCKED=['/bylaws/','/resources/ah-industry-data/','/forum/','/jobs/','/presentations/','/resources/data-resources-hub/','/resources/insurance-industry-associations/','/resources/insurance-regulators/','/resources/member-directory/','/resources/pro-rata-calculator/','/resources/serff-state-filings/','/regulatory/','/model-laws/','/resources/insurance-department-contacts/'];
  var mask=null,lastFocus=null;
  function build(){
    mask=document.createElement('div');mask.className='lockmask';mask.hidden=true;
    mask.innerHTML='<div class="lockbox" role="dialog" aria-modal="true" aria-labelledby="lockTitle"><h2 id="lockTitle">Members only</h2><p>This page requires sign in. Please sign in with your ASRA member account to continue.</p><div class="lockact"><a href="/signin/" target="_blank" rel="noopener" id="lockSignin">Sign in</a><button type="button" id="lockClose">Close</button></div></div>';
    document.body.appendChild(mask);
    mask.addEventListener('click',function(e){if(e.target===mask)hide()});
    mask.querySelector('#lockClose').addEventListener('click',hide);
    mask.querySelector('#lockSignin').addEventListener('click',function(){setTimeout(hide,50)});
    document.addEventListener('keydown',function(e){
      if(mask.hidden)return;
      if(e.key==='Escape'){hide();return}
      if(e.key==='Tab'){var f=mask.querySelectorAll('a,button');var a=f[0],b=f[f.length-1];
        if(e.shiftKey&&document.activeElement===a){e.preventDefault();b.focus()}
        else if(!e.shiftKey&&document.activeElement===b){e.preventDefault();a.focus()}}
    });
  }
  function show(){if(!mask)build();lastFocus=document.activeElement;mask.hidden=false;mask.querySelector('#lockSignin').focus()}
  function hide(){if(mask)mask.hidden=true;if(lastFocus&&lastFocus.focus)lastFocus.focus()}
  window.ASRA_showSignInNotice=show;
  document.addEventListener('click',function(e){
    if(root.classList.contains('is-member'))return;
    var a=e.target.closest&&e.target.closest('a[href]');if(!a)return;
    if(e.button||e.ctrlKey||e.metaKey||e.shiftKey)return;
    var u;try{u=new URL(a.getAttribute('href'),location.href)}catch(x){return}
    if(u.origin!==location.origin)return;
    var p=u.pathname;if(p.charAt(p.length-1)!=='/')p+='/';
    if(LOCKED.indexOf(p)<0)return;
    e.preventDefault();e.stopPropagation();show();
  },true);
})();
