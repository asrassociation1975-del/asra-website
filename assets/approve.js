/* Membership application review page. The link in the email carries a one time token. */
(function(){
  var box=document.getElementById('apprBox');if(!box)return;
  var cfg=window.ASRA_SUPABASE||{},qs=new URLSearchParams(location.search),tok=qs.get('t')||'',pref=qs.get('a')||'';
  var URL_=(cfg.url||'')+'/functions/v1/desk-mail';
  function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}
  function call(body){return fetch(URL_,{method:'POST',headers:{'Content-Type':'application/json',apikey:cfg.anonKey,Authorization:'Bearer '+cfg.anonKey},body:JSON.stringify(body)}).then(function(r){return r.json().then(function(j){return j})})}
  function rows(r){var t=el('table','apprtbl');[['Name',r.name],['Email',r.email],['Company',r.company],['Title',r.title],['Role',r.role_type],['Lines of business',r.lines],['Cities',r.cities],['Note',r.note]].forEach(function(x){if(!x[1])return;var tr=el('tr'),a=el('th','',x[0]),b=el('td','',x[1]);b.style.whiteSpace='pre-wrap';tr.appendChild(a);tr.appendChild(b);t.appendChild(tr)});return t}
  function done(r,already){box.innerHTML='';box.appendChild(rows(r));var s=r.status,msg=s==='approved'?(already?'This application was already approved.':'Approved. '+r.name+' has been emailed an invitation to choose a password.'):s==='declined'?(already?'This application was already declined.':'Declined. Nothing was sent to the applicant.'):'';var p=el('p','apprmsg '+s,msg);p.setAttribute('role','status');box.appendChild(p)}
  if(!tok||!cfg.url){box.innerHTML='';box.appendChild(el('p','','This link is not valid.'));return}
  call({action:'joinview',token:tok}).then(function(j){
    if(!j||j.error){box.innerHTML='';box.appendChild(el('p','',(j&&j.error)||'This link is not valid.'));return}
    var r=j.request;if(r.status!=='pending'){done(r,true);return}
    box.innerHTML='';box.appendChild(rows(r));
    var row=el('div','apprbtns'),ok=el('button','btn apprgo','Approve and send invitation'),no=el('button','btn line','Decline');ok.type='button';no.type='button';
    function go(d){ok.disabled=no.disabled=true;(d==='approve'?ok:no).textContent='Working...';call({action:'joindecide',token:tok,decision:d}).then(function(x){if(!x||x.error){ok.disabled=no.disabled=false;ok.textContent='Approve and send invitation';no.textContent='Decline';box.appendChild(el('p','apprmsg declined',(x&&x.error)||'Something went wrong. Please try again.'));return}done(x.request,x.already)},function(){ok.disabled=no.disabled=false;ok.textContent='Approve and send invitation';no.textContent='Decline';box.appendChild(el('p','apprmsg declined','Could not reach the server. Please try again.'))})}
    ok.onclick=function(){go('approve')};no.onclick=function(){go('decline')};
    if(pref==='decline'){row.appendChild(no);row.appendChild(ok)}else{row.appendChild(ok);row.appendChild(no)}
    box.appendChild(row)},function(){box.innerHTML='';box.appendChild(el('p','','Could not load the application. Please try again.'))})
})();
