(function(){
  var q=document.getElementById('confq'),host=document.getElementById('confs');if(!q||!host)return;
  var selM=document.getElementById('confMonth'),selC=document.getElementById('confCat'),selW=document.getElementById('confCity'),rst=document.getElementById('confReset');
  var cards=[].slice.call(host.querySelectorAll('.conf')),cnt=document.getElementById('confcount'),mode='date';
  var bd=document.getElementById('confByDate'),bc=document.getElementById('confByCat');
  var MN=['January','February','March','April','May','June','July','August','September','October','November','December'];
  function monthKey(c){var s=c.getAttribute('data-start');return s?s.slice(0,7):'9999';}
  function monthLabel(k){return k==='9999'?'Dates not yet announced':MN[parseInt(k.slice(5),10)-1]+' '+k.slice(0,4);}
  function byDate(a,b){var x=a.getAttribute('data-start')||'9999',y=b.getAttribute('data-start')||'9999';if(x!==y)return x<y?-1:1;var n=a.querySelector('h4').textContent.toLowerCase(),m=b.querySelector('h4').textContent.toLowerCase();return n<m?-1:n>m?1:0;}
  function build(){
    var sorted=cards.slice().sort(byDate),groups=[],idx={};
    sorted.forEach(function(c){var k=mode==='date'?monthKey(c):c.getAttribute('data-cat'),g=idx[k];if(!g){g=idx[k]={k:k,label:mode==='date'?monthLabel(k):k,cards:[]};groups.push(g);}g.cards.push(c);});
    if(mode==='cat')groups.sort(function(a,b){return a.label.toLowerCase()<b.label.toLowerCase()?-1:a.label.toLowerCase()>b.label.toLowerCase()?1:0;});
    host.innerHTML='';
    groups.forEach(function(g){var h=document.createElement('h3');h.className='confgrp';h.textContent=g.label;var s=document.createElement('small');s.className='confn';h.appendChild(s);g._h=h;host.appendChild(h);g.cards.forEach(function(c){host.appendChild(c);});});
    host._g=groups;filter();
  }
  function filter(){
    var v=q.value.trim().toLowerCase(),n=0,fm=selM.value,fc=selC.value,fw=selW.value;
    cards.forEach(function(c){var m=!v||c.textContent.toLowerCase().indexOf(v)>-1||(c.getAttribute('data-cat')||'').toLowerCase().indexOf(v)>-1;if(m&&fm&&monthKey(c)!==fm)m=false;if(m&&fc&&c.getAttribute('data-cat')!==fc)m=false;if(m&&fw&&c.getAttribute('data-city')!==fw)m=false;c.hidden=!m;if(m)n++;});
    (host._g||[]).forEach(function(g){var k=g.cards.filter(function(c){return!c.hidden}).length;g._h.hidden=!k;g._h.querySelector('.confn').textContent=k?'('+k+(k===1?' event)':' events)'):'';});
    rst.hidden=!(v||fm||fc||fw);
    cnt.textContent=((v||fm||fc||fw)?(n+' of '+cards.length+' events match'):(cards.length+' events'))+', by '+(mode==='date'?'month and year, soonest first':'category');
  }
  function set(m){mode=m;bd.setAttribute('aria-pressed',m==='date'?'true':'false');bc.setAttribute('aria-pressed',m==='cat'?'true':'false');build();}
  cards.forEach(function(c){if(!c.querySelector('.catl')){var p=document.createElement('p');p.className='catl';p.textContent=c.getAttribute('data-cat')||'';var d=c.querySelector('.cd');if(d&&p.textContent)c.insertBefore(p,d);}});
  q.addEventListener('input',filter);bd.addEventListener('click',function(){set('date')});bc.addEventListener('click',function(){set('cat')});
  (function(){
    var mc={},cc={},wc={};cards.forEach(function(c){var k=monthKey(c),t=c.getAttribute('data-cat');mc[k]=(mc[k]||0)+1;cc[t]=(cc[t]||0)+1;var w=c.getAttribute('data-city');if(w)wc[w]=(wc[w]||0)+1;});
    Object.keys(wc).sort(function(a,b){a=a.toLowerCase();b=b.toLowerCase();return a<b?-1:a>b?1:0}).forEach(function(t){var o=document.createElement('option');o.value=t;o.textContent=t+' ('+wc[t]+')';selW.appendChild(o);});
    Object.keys(mc).sort().forEach(function(k){var o=document.createElement('option');o.value=k;o.textContent=monthLabel(k)+' ('+mc[k]+')';selM.appendChild(o);});
    Object.keys(cc).sort(function(a,b){a=a.toLowerCase();b=b.toLowerCase();return a<b?-1:a>b?1:0}).forEach(function(t){var o=document.createElement('option');o.value=t;o.textContent=t+' ('+cc[t]+')';selC.appendChild(o);});
  })();
  selM.addEventListener('change',filter);selC.addEventListener('change',filter);selW.addEventListener('change',filter);
  rst.addEventListener('click',function(){q.value='';selM.value='';selC.value='';selW.value='';filter();});
  build();
})();
