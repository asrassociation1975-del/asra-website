/* ASRA Event Photo Gallery. Photos are listed in the page's <script id="galData"> block, newest event first.
   To add photos: put a large .webp and a small "-sm.webp" in /assets/gallery/ and add an entry to galData. */
(function(){
  "use strict";
  var data=[];try{data=JSON.parse(document.getElementById('galData').textContent)}catch(e){}
  var stage=document.getElementById('galStage'),track=document.getElementById('galTrack'),chips=document.getElementById('galChips');
  if(!stage||!track||!data.length)return;
  var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  var TILTS=[-4,3,-2,5,-3,2,-5,4];
  var cur='All',list=[],setW=0,x=0,speed=0,target=reduce?0:28,paused=reduce,hovering=false,last=0,drag=null,nudge=0;
  function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}

  /* event chips, newest first as listed */
  var events=[];data.forEach(function(p){if(events.indexOf(p.event)<0)events.push(p.event)});
  function drawChips(){
    var h='<button type="button" class="gal-chip" data-ev="All" aria-pressed="'+(cur==='All')+'">All events <span>('+data.length+')</span></button>';
    events.forEach(function(ev){var n=data.filter(function(p){return p.event===ev}).length;h+='<button type="button" class="gal-chip" data-ev="'+esc(ev)+'" aria-pressed="'+(cur===ev)+'">'+esc(ev)+' <span>('+n+')</span></button>'});
    chips.innerHTML=h;
    [].forEach.call(chips.querySelectorAll('.gal-chip'),function(b){b.onclick=function(){cur=b.getAttribute('data-ev');drawChips();build()}});
  }

  function printHTML(p,i,clone){
    return '<div class="gal-hang" style="--tilt:'+TILTS[i%TILTS.length]+'deg"'+(clone?' aria-hidden="true"':'')+'><span class="gal-pin"></span>'+
      '<button type="button" class="gal-print" data-i="'+i+'"'+(clone?' tabindex="-1"':'')+' aria-label="Enlarge photo: '+esc(p.alt)+'">'+
      '<img src="'+esc(p.sm)+'" alt="'+(clone?'':esc(p.alt))+'" loading="lazy" width="226" height="226" style="object-position:'+esc(p.focus||'50% 35%')+'">'+
      '<span class="cap">'+esc(p.caption)+'</span><span class="ev">'+esc(p.event)+'</span></button></div>';
  }
  function build(){
    list=data.filter(function(p){return cur==='All'||p.event===cur});
    var one=list.map(function(p,i){return printHTML(p,i,false)}).join('');
    track.innerHTML=one;
    /* repeat the set until it is well over twice the stage width, so the line loops with no gap */
    var w=track.scrollWidth||1,copies=1;
    while(w*copies<stage.clientWidth*2+w&&copies<30)copies++;
    var h=one;for(var c=1;c<copies;c++)h+=list.map(function(p,i){return printHTML(p,i,true)}).join('');
    track.innerHTML=h;
    setW=copies>1?(track.children[list.length].offsetLeft-track.children[0].offsetLeft):w;x=0;apply();
    [].forEach.call(track.querySelectorAll('.gal-print'),function(b){b.onclick=function(e){if(drag&&drag.moved)return;open(+b.getAttribute('data-i'))}});
  }
  function apply(){if(setW){while(x<=-setW)x+=setW;while(x>0)x-=setW}track.style.transform='translate3d('+x+'px,0,0)'}
  function tick(t){
    var dt=last?Math.min((t-last)/1000,.05):0;last=t;
    var goal=(paused||hovering||drag||lb.classList.contains('open'))?0:target;
    speed+=(goal-speed)*Math.min(1,dt*3);
    if(nudge){var step=nudge*Math.min(1,dt*7);x-=step;nudge-=step;if(Math.abs(nudge)<.5)nudge=0}
    if(!drag)x-=speed*dt;
    apply();requestAnimationFrame(tick);
  }
  stage.addEventListener('mouseenter',function(){hovering=true});
  stage.addEventListener('mouseleave',function(){hovering=false});
  stage.addEventListener('focusin',function(){hovering=true});
  stage.addEventListener('focusout',function(){hovering=false});

  /* drag or swipe the line */
  stage.addEventListener('pointerdown',function(e){if(e.button)return;drag={sx:e.clientX,x0:x,moved:false,id:e.pointerId}});
  window.addEventListener('pointermove',function(e){if(!drag)return;var d=e.clientX-drag.sx;if(Math.abs(d)>6){drag.moved=true;track.classList.add('dragging')}if(drag.moved){x=drag.x0+d;apply()}});
  window.addEventListener('pointerup',function(){if(!drag)return;var m=drag.moved;track.classList.remove('dragging');setTimeout(function(){drag=null},m?60:0);if(!m)drag=null});

  /* controls */
  function itemW(){var h=track.querySelector('.gal-hang');return h?h.getBoundingClientRect().width+34:280}
  document.getElementById('galPrev').onclick=function(){nudge-=itemW()};
  document.getElementById('galNext').onclick=function(){nudge+=itemW()};
  var pb=document.getElementById('galPause');
  function setPause(v){paused=v;pb.textContent=v?'Play':'Pause';pb.setAttribute('aria-pressed',String(v))}
  pb.onclick=function(){setPause(!paused)};setPause(paused);

  /* lightbox with a camera flash */
  var lb=document.getElementById('galLb'),lbImg=document.getElementById('galLbImg'),lbCap=document.getElementById('galLbCap'),lbMeta=document.getElementById('galLbMeta'),lbStrip=document.getElementById('galLbStrip'),at=0,opener=null;
  function show(i){
    at=(i+list.length)%list.length;var p=list[at];
    lbImg.src=p.src;lbImg.alt=p.alt;lbCap.textContent=p.caption;
    lbMeta.textContent=p.event+'  \u00b7  Photo '+(at+1)+' of '+list.length;
    [].forEach.call(lbStrip.children,function(b,k){b.setAttribute('aria-current',String(k===at))});
    var f=lb.querySelector('figure');f.style.animation='none';void f.offsetWidth;f.style.animation='';
  }
  function open(i){
    opener=document.activeElement;
    lbStrip.innerHTML=list.map(function(p,k){return '<button type="button" aria-label="Show photo '+(k+1)+'"><img src="'+esc(p.sm)+'" alt=""></button>'}).join('');
    [].forEach.call(lbStrip.children,function(b,k){b.onclick=function(){show(k)}});
    lb.classList.remove('open');void lb.offsetWidth;lb.classList.add('open');lb.setAttribute('aria-hidden','false');
    document.body.style.overflow='hidden';show(i);document.getElementById('galLbX').focus();
  }
  function close(){lb.classList.remove('open');lb.setAttribute('aria-hidden','true');document.body.style.overflow='';if(opener&&opener.focus)opener.focus()}
  document.getElementById('galLbX').onclick=close;
  document.getElementById('galLbPrev').onclick=function(){show(at-1)};
  document.getElementById('galLbNext').onclick=function(){show(at+1)};
  lb.addEventListener('click',function(e){if(e.target===lb)close()});
  document.addEventListener('keydown',function(e){if(!lb.classList.contains('open'))return;if(e.key==='Escape')close();else if(e.key==='ArrowLeft')show(at-1);else if(e.key==='ArrowRight')show(at+1)});
  var sx=null;lb.addEventListener('touchstart',function(e){sx=e.touches[0].clientX},{passive:true});
  lb.addEventListener('touchend',function(e){if(sx==null)return;var d=e.changedTouches[0].clientX-sx;if(Math.abs(d)>50)show(at+(d<0?1:-1));sx=null});

  drawChips();build();
  var rt;window.addEventListener('resize',function(){clearTimeout(rt);rt=setTimeout(build,200)});
  window.addEventListener('load',function(){setW=0;build()});
  requestAnimationFrame(tick);
})();
