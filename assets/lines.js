(function(){
function openFor(id){var e=id&&document.getElementById(id);if(e){var d=e.closest?e.closest('details'):null;if(e.tagName==='DETAILS')e.open=true;else if(d)d.open=true}}
document.addEventListener('click',function(e){
  var g=e.target.closest('button[data-g]');
  if(g){var w=g.closest('.who'),k=g.dataset.g;[].forEach.call(w.querySelectorAll('button[data-g]'),function(x){x.setAttribute('aria-pressed',x===g?'true':'false')});[].forEach.call(w.querySelectorAll('.whog'),function(d){d.hidden=!(k==='all'||d.dataset.grp===k)});w.classList.toggle('single',k!=='all');return}
  var b=e.target.closest('[data-expand]');
  if(b){var sc=b.closest('section');[].forEach.call(sc.querySelectorAll('details.prod'),function(d){d.open=b.dataset.expand==='all'})}
  var a=e.target.closest('a[data-m]');
  if(a){var ev={event:'member_click',member:a.dataset.m,line:a.dataset.line||'',page:a.dataset.from||'',url:a.href};
    try{(window.dataLayer=window.dataLayer||[]).push(ev)}catch(x){}
    try{var c=window.ASRA_SUPABASE;if(c&&c.url){var body=JSON.stringify({member:ev.member,line:ev.line,page:ev.page,url:ev.url});
      if(navigator.sendBeacon){}
      fetch(c.url+'/rest/v1/link_clicks',{method:'POST',keepalive:true,headers:{'Content-Type':'application/json',apikey:c.anonKey,Authorization:'Bearer '+c.anonKey,Prefer:'return=minimal'},body:body})}}catch(x){}}
});
if(location.hash)openFor(location.hash.slice(1));
window.addEventListener('hashchange',function(){openFor(location.hash.slice(1))});
/* request information form */
[].forEach.call(document.querySelectorAll('form.reqform'),function(form){
  var out=form.querySelector('.out');
  function showKind(){var k=form.querySelector('input[name=kind]:checked');[].forEach.call(form.querySelectorAll('.memgrp'),function(g){var on=k&&g.dataset.kind===k.value;g.hidden=!on;if(!on)[].forEach.call(g.querySelectorAll('input'),function(i){i.checked=false})})}
  form.addEventListener('change',function(e){if(e.target.name==='kind')showKind()});
  form.addEventListener('reset',function(){setTimeout(showKind,0)});
  form.addEventListener('submit',function(ev){
    ev.preventDefault();
    function v(c){return form.querySelector(c).value.trim()}
    if(form.querySelector('.hp').value)return;
    out.className='out show';
    if(!v('.r_name')||!v('.r_email')||!v('.r_msg')){out.textContent='Please fill in the fields marked with an asterisk.';return}
    if(!form.querySelector('.r_ok').checked){out.textContent='Please tick the consent box so we know which members may receive your request.';return}
    var kindEl=form.querySelector('input[name=kind]:checked');
    if(!kindEl){out.textContent='Please choose whether you are looking for a broker or an insurance company.';return}
    var mem=[].map.call(form.querySelectorAll('input[name=mem]:checked'),function(i){return i.value});
    if(!mem.length){out.textContent=kindEl.value==='broker'?'Please choose a broker.':'Please choose at least one insurance company.';return}
    var body='Name: '+v('.r_name')+'\nWork email: '+v('.r_email')+'\nCompany: '+v('.r_co')+'\nLine of business: '+v('.r_line')+'\nLooking for: '+(kindEl.value==='broker'?'A broker or assistance provider':'An insurance company or administrator')+'\nMembers chosen: '+mem.join('; ')+'\nConsent to share with chosen members: yes\n\n'+v('.r_msg');
    var subject='Request for information: '+v('.r_line');
    var endpoint=window.ASRA_FORM_ENDPOINT||'';
    function draft(msg){out.innerHTML='';var p=document.createElement('p');p.innerHTML=msg;var pre=document.createElement('pre');pre.textContent='Subject: '+subject+'\n\n'+body;out.appendChild(p);out.appendChild(pre)}
    if(!endpoint){draft('<strong>Sending is switched on when the site launches.</strong> Nothing has been sent.');return}
    var btn=form.querySelector('button[type=submit]');btn.disabled=true;out.textContent='Sending...';
    fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({_subject:subject,email:v('.r_email'),message:body})})
      .then(function(r){btn.disabled=false;if(r.ok){out.textContent='Thank you. Your request was received.';form.reset()}else draft('<strong>We could not send your request.</strong> Please try again later.')})
      .catch(function(){btn.disabled=false;draft('<strong>We could not send your request.</strong> Please try again later.')});
  });
});
})();
