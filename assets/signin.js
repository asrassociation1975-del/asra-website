(function(){
function friendly(m){m=String(m||'');if(/rate limit|too many/i.test(m))return 'We could not send the email just now because too many were sent in the last hour. Please try again in an hour, or contact ASRA and we will send you an invite.';if(/already registered|already been registered/i.test(m))return 'That email already has an account. Sign in, or use Reset password if you do not know the password.';return m}

  var A=window.ASRAAuth,$=function(i){return document.getElementById(i)};
  var tabs={in:['tab-in','pane-in'],up:['tab-up','pane-up'],rs:['tab-rs','pane-rs']};
  function show(k){Object.keys(tabs).forEach(function(x){var on=x===k;$(tabs[x][0]).setAttribute('aria-selected',on);$(tabs[x][1]).hidden=!on})}
  Object.keys(tabs).forEach(function(k){$(tabs[k][0]).addEventListener('click',function(){show(k)})});
  if(/mode=signup/.test(location.search))show('up');
  var note=$('authNotice');
  if(!A.configured){note.hidden=false;note.textContent='Member sign in is not turned on yet. It will be switched on when the site launches. Nothing you type here is sent anywhere.'}
  function nextUrl(){try{var n=new URLSearchParams(location.search).get('next');if(n&&/^\/[a-z0-9][a-z0-9\-\/]*(\?[^\s]*)?$/i.test(n))return n}catch(e){}return '/members-home/'}
  function out(id,msg,bad){var o=$(id);o.className='out show';o.textContent=msg;o.style.borderColor=bad?'#9b2c2c':''}
  function guard(e,id){e.preventDefault();if(!A.configured){out(id,'Member sign in is not turned on yet.',true);return false}return true}
  $('pane-in').addEventListener('submit',function(e){
    if(!guard(e,'out-in'))return;
    A.client.auth.signInWithPassword({email:$('in_email').value.trim(),password:$('in_pw').value}).then(function(r){
      if(r.error)out('out-in','That email and password do not match. Check them and try again.',true);else location.href=nextUrl();
    });
  });
  $('pane-up').addEventListener('submit',function(e){
    if(!guard(e,'out-up'))return;
    var n=($('up_first').value.trim()+' '+$('up_last').value.trim()).trim(),em=$('up_email').value.trim(),pw=$('up_pw').value;
    if(!$('up_first').value.trim()||!$('up_last').value.trim()||!em||pw.length<8){out('out-up','Please enter your first name, last name, email and a password of at least 8 characters.',true);return}
    A.client.auth.signUp({email:em,password:pw,options:{data:{full_name:n,company:$('up_company').value.trim()},emailRedirectTo:location.origin+'/members-home/'}}).then(function(r){
      if(r.error)out('out-up',friendly(r.error.message),true);else out('out-up','Check your email to confirm your account, then sign in.');
    });
  });
  var hash0=location.hash;
  if(/error_code=otp_expired|error=access_denied/.test(location.hash)){show('rs');out('out-rs','That link has expired or was already used. Enter your email below and we will send you a new one.',true)}
  if(/type=(invite|recovery)/.test(location.hash)&&A.configured){
    $('pane-in').hidden=true;$('pane-up').hidden=true;$('pane-rs').hidden=true;$('pane-pw').hidden=false;
    document.querySelector('.tabs').hidden=true;
    A.ready.then(function(){return A.client.auth.getSession()}).then(function(r){var u=r.data&&r.data.session&&r.data.session.user;if(u&&u.email){$('pw_who').textContent='Your username is your email address, '+u.email+'.'}});
    $('pane-pw').addEventListener('submit',function(e){
      e.preventDefault();var pw=$('pw_new').value;
      if(pw.length<8){out('out-pw','Please use at least 8 characters.',true);return}
      A.ready.then(function(){return A.client.auth.getSession()}).then(function(r){
        if(!r.data.session){out('out-pw','This link has expired. Ask for a new invite or use Reset password.',true);return}
        A.client.auth.updateUser({password:pw}).then(function(x){
          if(x.error)out('out-pw',friendly(x.error.message),true);else{out('out-pw',/type=invite/.test(hash0)?'Password saved. Next, you will set up your profile.':'Password saved. Taking you to Members Home.');setTimeout(function(){location.href=/type=invite/.test(hash0)?'/members-home/?welcome=1':'/members-home/'},900)}
        });
      });
    });
  }
  $('pane-rs').addEventListener('submit',function(e){
    if(!guard(e,'out-rs'))return;
    A.client.auth.resetPasswordForEmail($('rs_email').value.trim(),{redirectTo:location.origin+'/signin/'}).then(function(r){
      if(r.error)out('out-rs',friendly(r.error.message),true);else out('out-rs','If that email has an account, a reset link is on its way.');
    });
  });
})();
