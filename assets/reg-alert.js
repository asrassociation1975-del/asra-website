/* ASRA ALERT ticker: shows Regulatory items dated within the last 30 days.
   Members only. Used on /regulatory/ and the Members Only Home page. */
(function(){
  'use strict';
  var DAYS=30;
  function when(d){var p=String(d).split('-');return new Date(+p[0],(+p[1]||1)-1,+p[2]||1)}
  function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
  function fmt(d){var p=String(d).split('-');return p.length===3?when(d).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}):p.length===2?when(d).toLocaleDateString('en-US',{month:'short',year:'numeric'}):p[0]}
  function run(){
    if(!document.documentElement.classList.contains('is-member'))return;
    fetch('/assets/data/regulatory.json?v=20261209a').then(function(r){return r.json()}).then(function(D){
      var cut=new Date();cut.setHours(0,0,0,0);cut.setDate(cut.getDate()-DAYS);
      var now=new Date();
      var items=D.items.filter(function(x){var t=when(x.d);return String(x.d).length>4&&t>=cut&&t<=now}).sort(function(a,b){return when(b.d)-when(a.d)});
      if(!items.length)return;
      var host=document.getElementById('regAlert');
      if(!host){host=document.createElement('div');var m=document.getElementById('main')||document.body;m.insertBefore(host,m.firstChild)}
      var line=items.map(function(x){var w=x.j==='US'?'Federal':x.j==='NAIC'?'NAIC':(D.names[x.j]||x.j);
        return '<a href="/regulatory/#'+esc(x.id)+'" target="_blank" rel="noopener"><b>'+(x.k==='proposed'?'PROPOSAL':'NEW RULE')+' &middot; '+esc(w)+'</b>'+esc(x.h)+' ('+esc(fmt(x.d))+')</a>'}).join('');
      host.innerHTML='<div class="reg-alert" role="region" aria-label="ASRA regulatory alerts"><div class="reg-alert-tag">ASRA ALERT</div><div class="reg-alert-track"><div class="reg-alert-run">'+line+'</div></div></div>';
      var runEl=host.querySelector('.reg-alert-run');
      runEl.style.setProperty('--dur',Math.max(25,items.length*14)+'s');
    }).catch(function(){});
  }
  function wait(n){if(document.documentElement.classList.contains('is-member'))return run();if(n>40)return;setTimeout(function(){wait(n+1)},250)}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',function(){wait(0)});else wait(0);
})();
