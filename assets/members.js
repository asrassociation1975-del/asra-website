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
})();
