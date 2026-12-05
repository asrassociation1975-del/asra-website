/* Insurance associations directory: filter, open all, close all. */
(function(){
  var q=document.getElementById('aFind'),cnt=document.getElementById('aCount');
  var secs=[].slice.call(document.querySelectorAll('.assoc details.asec'));
  function all(open){secs.forEach(function(d){if(!d.hidden)d.open=open})}
  document.getElementById('aOpen').addEventListener('click',function(){all(true)});
  document.getElementById('aClose').addEventListener('click',function(){all(false)});
  var saved=null;
  function run(){
    var t=(q.value||'').trim().toLowerCase();
    if(!t){
      secs.forEach(function(d){d.hidden=false;[].forEach.call(d.querySelectorAll('li'),function(li){li.hidden=false});if(saved)d.open=saved.get(d)});
      saved=null;cnt.textContent='';return}
    if(!saved){saved=new Map();secs.forEach(function(d){saved.set(d,d.open)})}
    var total=0;
    secs.forEach(function(d){
      var n=0;
      [].forEach.call(d.querySelectorAll('li'),function(li){var m=li.textContent.toLowerCase().indexOf(t)>=0;li.hidden=!m;if(m)n++});
      d.hidden=n===0;if(n){d.open=true}
      if(d.id!=='start-here')total+=n;
    });
    cnt.textContent=total+(total===1?' organization matches':' organizations match')+' (not counting the Start here group)';
  }
  q.addEventListener('input',run);
  if(location.hash){var t=document.getElementById(location.hash.slice(1));if(t&&t.tagName==='DETAILS')t.open=true}
  window.addEventListener('hashchange',function(){var t=document.getElementById(location.hash.slice(1));if(t&&t.tagName==='DETAILS')t.open=true});
})();
