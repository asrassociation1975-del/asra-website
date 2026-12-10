/* A&H Model Laws: search and jump. */
(function(){
  var q=document.getElementById('mlQ');if(!q)return;
  var items=[].slice.call(document.querySelectorAll('.ml-item')),secs=[].slice.call(document.querySelectorAll('.ml-sec')),sum=document.getElementById('mlSum');
  q.addEventListener('input',function(){var v=q.value.trim().toLowerCase(),n=0;
    items.forEach(function(li){var on=!v||li.dataset.q.indexOf(v)>-1;li.hidden=!on;if(on)n++});
    secs.forEach(function(s){s.hidden=!s.querySelector('.ml-item:not([hidden])')});
    sum.textContent=n+(n===1?' model':' models')+(v?' match “'+q.value.trim()+'”.':'.')});
  document.getElementById('mlJump').addEventListener('change',function(){var t=document.getElementById(this.value);if(t)t.scrollIntoView({behavior:'smooth',block:'start'})});
})();
