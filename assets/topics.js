
(function(){
  function tcase(s){return String(s).replace(/[A-Za-z][A-Za-z']*/g,function(x){return (x.length>1&&x===x.toUpperCase())?x:x.charAt(0).toUpperCase()+x.slice(1)})}
  function cn(n){return n+(n===1?' company':' companies')}
var D=JSON.parse(document.getElementById('topicData').textContent);
var q=document.getElementById('topicQ'),out=document.getElementById('topicOut'),all=document.getElementById('topicAll');
var stop={a:1,an:1,the:1,and:1,for:1,of:1,in:1,to:1,insurance:1,coverage:1,i:1,need:1,my:1,with:1,on:1,or:1};
function stem(w){return w.replace(/(ing|es|s)$/,'')}
function toks(s){return s.toLowerCase().replace(/&/g,' and ').replace(/[^a-z0-9 ]+/g,' ').split(/\s+/).filter(function(w){return w&&!stop[w]}).map(stem).filter(Boolean)}
function esc(s){return s.replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function has(h,t){return h.toLowerCase().replace(/[^a-z0-9 ]+/g,' ').split(/\s+/).map(stem).some(function(w){return w===t||(t.length>3&&w.indexOf(t)===0)})}
function run(){
  var v=q.value.trim();
  if(!v){out.hidden=true;all.hidden=false;return}
  var t=toks(v);if(!t.length){out.hidden=true;all.hidden=false;return}
  var tr=[],cr=[];
  D.topics.forEach(function(tp){
    var sc=0;t.forEach(function(w){if(has(tp.n,w))sc+=3;tp.p.forEach(function(p){if(has(p,w))sc+=2})});
    if(sc)tr.push([sc,tp]);
  });
  Object.keys(D.companies).forEach(function(n){
    var c=D.companies[n],sc=0,why=[];
    t.forEach(function(w){
      if(has(n,w))sc+=4;
      c.cn.forEach(function(k){if(has(k,w)){sc+=3}});
      c.o.forEach(function(o){if(has(o,w)){sc+=2;if(why.length<3&&why.indexOf(o)<0)why.push(o)}});
      c.v.forEach(function(o){if(has(o,w))sc+=1});
    });
    if(sc)cr.push([sc,n,c,why]);
  });
  tr.sort(function(a,b){return b[0]-a[0]});cr.sort(function(a,b){return b[0]-a[0]||(a[1]<b[1]?-1:1)});
  var h='';
  if(tr.length){h+='<h2>Topics</h2><ul class="tl">'+tr.slice(0,8).map(function(x){return'<li><a href="/topics/'+x[1].s+'/">'+tcase(esc(x[1].n))+'</a> <span>'+cn(x[1].c.length)+'</span></li>'}).join('')+'</ul>'}
  if(cr.length){h+='<h2>Member companies</h2><div class="companies">'+cr.slice(0,24).map(function(x){var c=x[2];return'<article class="co"><h3><a href="/members/'+c.s+'/">'+esc(x[1])+'</a></h3><p class="ctype">'+c.g+'</p>'+(x[3].length?'<p>Lists: '+esc(x[3].join(', '))+'</p>':'')+'<p class="chips">'+c.cn.slice(0,4).map(function(k,i){return'<a href="/topics/'+c.k[i]+'/">'+esc(k)+'</a>'}).join('')+'</p></article>'}).join('')+'</div>'}
  if(!h)h='<p>No match yet. Try a simpler word, such as student, camp, travel, stop loss, sports or pet.</p>';
  out.innerHTML=h;out.hidden=false;all.hidden=true;
}
q.addEventListener('input',run);
document.getElementById('topicForm').addEventListener('submit',function(e){e.preventDefault();run()});
var m=location.search.match(/[?&]q=([^&]*)/);if(m){q.value=decodeURIComponent(m[1].replace(/\+/g,' '));run()}
})();
