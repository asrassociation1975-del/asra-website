(function(){
  var q=document.getElementById('confq');if(!q)return;
  var cards=[].slice.call(document.querySelectorAll('#confs .conf')),cnt=document.getElementById('confcount');
  q.addEventListener('input',function(){
    var v=q.value.trim().toLowerCase(),n=0;
    cards.forEach(function(c){var m=!v||c.textContent.toLowerCase().indexOf(v)>-1;c.hidden=!m;if(m)n++});
    cnt.textContent=v?(n+' of '+cards.length+' events match'):(cards.length+' events, listed A to Z');
  });
})();
