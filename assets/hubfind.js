(function(){
var form=document.getElementById('hubForm');if(!form)return;
var needs=JSON.parse(document.getElementById('hubNeeds').textContent),q=document.getElementById('hubQ'),cnt=document.getElementById('hubCount'),best=document.getElementById('hubBest'),all=document.getElementById('hubAll');
var secs=[].slice.call(all.querySelectorAll('section.src'));
var stop={a:1,an:1,the:1,and:1,for:1,of:1,in:1,to:1,about:1,on:1,or:1,insurance:1,data:1,information:1,i:1,my:1,need:1};
function stem(w){return w.replace(/(ing|es|s)$/,'')}
function toks(s){return s.toLowerCase().replace(/[^a-z0-9 ]+/g,' ').split(/\s+/).filter(function(w){return w&&!stop[w]}).map(stem).filter(Boolean)}
var syn={claim:['cost','expenditure'],cost:['expenditure','spending'],licens:['producer','registry'],rule:['regulat','law'],law:['regulat'],rating:['financial strength'],ratings:['financial strength'],sport:['athlet','catastrophic'],school:['student'],student:['school'],trip:['travel'],sanction:['ofac'],regulation:['commissioner','legislat','law'],regulatory:['commissioner','legislat','law'],regulator:['commissioner','legislat'],pet:['veterinar','animal'],dog:['pet'],cat:['pet'],licensing:['producer','registry']};
function index(s){var h=s.querySelector('h2,h3').textContent.toLowerCase(),t=s.textContent.toLowerCase();return{h:h,t:t,n:toks(t)}}
var idx=secs.map(index);
function words(txt){return txt.toLowerCase().replace(/[^a-z0-9 ]+/g,' ').split(/\s+/).map(stem)}
function score(i,t){var sc=0,hw=words(idx[i].h),tw=words(idx[i].t);t.forEach(function(w){var alts=[w].concat(syn[w]||[]);alts.forEach(function(a,k){var wt=k?1:2;
  if(a.indexOf(' ')>0){if(idx[i].t.indexOf(a)>=0)sc+=wt}else{if(hw.some(function(x){return x===a||(a.length>3&&x.indexOf(a)===0)}))sc+=wt*3;var c=tw.filter(function(x){return x===a||(a.length>3&&x.indexOf(a)===0)}).length;if(c)sc+=wt*Math.min(c,3)}})});return sc}
function esc(s){return s.replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function render(title,ids){
  if(!ids.length){best.innerHTML='<p>No close match. Try a simpler word, or browse the full list below.</p>';cnt.textContent='';return}
  cnt.textContent=ids.length+(ids.length===1?' resource':' resources')+' for: '+title;
  best.innerHTML='<h2>Best resources for '+esc(title.toLowerCase())+'</h2><ol class="hubres">'+ids.map(function(id){var s=document.getElementById(id),a=s.querySelector('p a');
    var d=s.querySelector('p').textContent.replace(/\s+/g,' ');if(d.length>260)d=d.slice(0,257)+'...';
    return'<li><a href="'+esc(a?a.getAttribute('href'):'#'+id)+'" target="_blank" rel="noopener">'+esc(s.dataset.name)+'</a><span>'+esc(d)+'</span></li>'}).join('')+'</ol><p><button type="button" class="btn line" id="hubClear">Show the full list</button></p>';
  document.getElementById('hubClear').addEventListener('click',clear);
  secs.forEach(function(s){s.hidden=ids.indexOf(s.id)<0});grps();
}
function grps(){[].forEach.call(all.querySelectorAll('.hubgrp'),function(g){g.hidden=!g.querySelector('section.src:not([hidden])')})}
function clear(){q.value='';best.innerHTML='';cnt.textContent='';secs.forEach(function(s){s.hidden=false});grps();[].forEach.call(document.querySelectorAll('.chipb[data-need]'),function(b){b.setAttribute('aria-pressed','false')})}
form.addEventListener('submit',function(e){e.preventDefault();run()});q.addEventListener('input',run);
function run(){
  [].forEach.call(document.querySelectorAll('.chipb[data-need]'),function(b){b.setAttribute('aria-pressed','false')});
  var t=toks(q.value);if(!t.length){clear();return}
  var r=[];idx.forEach(function(x,i){var s=score(i,t);if(s)r.push([s,i])});r.sort(function(a,b){return b[0]-a[0]||(secs[a[1]].dataset.name<secs[b[1]].dataset.name?-1:1)});
  render(q.value.trim(),r.slice(0,12).map(function(x){return secs[x[1]].id}));
}
[].forEach.call(document.querySelectorAll('.chipb[data-need]'),function(b){b.addEventListener('click',function(){
  var n=needs[+b.dataset.need];q.value='';[].forEach.call(document.querySelectorAll('.chipb[data-need]'),function(x){x.setAttribute('aria-pressed',x===b?'true':'false')});render(n.n,n.r)})});
})();
