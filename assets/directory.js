(function(){
function init(box){
  var q=box.querySelector('#dq'),l=box.querySelector('#dl'),p=box.querySelector('#dp'),cnt=box.querySelector('#dcount');
  if(!q)return;
  function run(){
    var cards=[].slice.call(box.querySelectorAll('#dlist .co')),w=q.value.toLowerCase().split(/\s+/).filter(Boolean),n=0;
    cards.forEach(function(c){
      var ok=(!l.value||c.dataset.lines.split('|').indexOf(l.value)>=0)&&(!p.value||c.dataset.prods.split('|').indexOf(p.value)>=0)&&w.every(function(x){return c.dataset.hay.indexOf(x)>=0});
      c.hidden=!ok;if(ok)n++;
    });
    cnt.textContent=n+(n===1?' member':' members');
  }
  [q,l,p].forEach(function(e){e.addEventListener('input',run);e.addEventListener('change',run)});
  box.querySelector('#dirForm').addEventListener('submit',function(e){e.preventDefault()});
}
[].forEach.call(document.querySelectorAll('.dirpg'),init);
document.addEventListener('click',function(e){var a=e.target.closest('a[data-m]');if(a){var ev={event:'member_click',member:a.dataset.m,line:'',page:a.dataset.from,url:a.href};try{(window.dataLayer=window.dataLayer||[]).push(ev)}catch(x){}try{var c=window.ASRA_SUPABASE;if(c&&c.url)fetch(c.url+'/rest/v1/link_clicks',{method:'POST',keepalive:true,headers:{'Content-Type':'application/json',apikey:c.anonKey,Authorization:'Bearer '+c.anonKey,Prefer:'return=minimal'},body:JSON.stringify({member:ev.member,line:ev.line,page:ev.page,url:ev.url})})}catch(x){}}});
})();
