/* Board member welcome: banner plus a short fireworks show, once per sign in. */
(function(){
  var A=window.ASRAAuth;if(!A||!A.client||!A.user)return;
  var u=A.user,key='asraVip:'+u.id+':'+(u.last_sign_in_at||'');
  try{if(localStorage.getItem(key))return}catch(e){}
  A.client.rpc('desk_role').then(function(r){
    if(!r||r.error||!r.data)return;
    try{localStorage.setItem(key,'1')}catch(e){}
    A.client.from('member_profiles').select('display_name').eq('user_id',u.id).maybeSingle().then(function(p){
      var nm=(p&&p.data&&p.data.display_name)||(u.user_metadata&&(u.user_metadata.first_name||u.user_metadata.full_name))||'';
      show(String(nm).trim().split(/\s+/)[0]||'');
    },function(){show('')});
  },function(){});
  function show(first){
    var calm=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
    var st=document.createElement('style');
    st.textContent='#vipWrap{position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;background:rgba(6,20,40,.55);transition:opacity .6s;cursor:pointer}#vipWrap canvas{position:absolute;inset:0;width:100%;height:100%}#vipCard{position:relative;max-width:min(92vw,520px);padding:26px 30px;border-radius:18px;background:#0e2f56;color:#fff;text-align:center;box-shadow:0 20px 60px rgba(0,0,0,.45);border:2px solid #d4af37;font-family:inherit}#vipCard b{display:block;font-size:clamp(24px,5vw,34px);line-height:1.15;color:#f3d77a}#vipCard span{display:block;margin-top:8px;font-size:17px;color:#d6eaf8}#vipCard small{display:block;margin-top:14px;font-size:13px;color:#9fb3c8}';
    document.head.appendChild(st);
    var w=document.createElement('div');w.id='vipWrap';w.setAttribute('role','dialog');w.setAttribute('aria-label','Welcome, VIP board member');
    var cv=document.createElement('canvas');w.appendChild(cv);
    var c=document.createElement('div');c.id='vipCard';
    var b=document.createElement('b');b.textContent='Welcome, VIP board member'+(first?', '+first:'')+'!';
    var s=document.createElement('span');s.textContent='Thank you for everything you do for ASRA.';
    var sm=document.createElement('small');sm.textContent='Tap anywhere to continue';
    c.appendChild(b);c.appendChild(s);c.appendChild(sm);w.appendChild(c);document.body.appendChild(w);
    var done=false;function close(){if(done)return;done=true;w.style.opacity='0';setTimeout(function(){w.remove();st.remove()},650)}
    w.addEventListener('click',close);document.addEventListener('keydown',function k(e){if(e.key==='Escape'){close();document.removeEventListener('keydown',k)}});
    setTimeout(close,calm?4000:5200);
    if(calm)return;
    var x=cv.getContext('2d'),dpr=Math.min(window.devicePixelRatio||1,2),W,H;
    function size(){W=cv.clientWidth;H=cv.clientHeight;cv.width=W*dpr;cv.height=H*dpr;x.setTransform(dpr,0,0,dpr,0,0)}size();window.addEventListener('resize',size);
    var cols=['#f3d77a','#d4af37','#ffffff','#7cc4f0','#0b78bd','#d6eaf8'],rk=[],pt=[],t0=performance.now(),last=t0,launched=0;
    function launch(){rk.push({x:W*(.15+Math.random()*.7),y:H,vx:(Math.random()-.5)*1.2,vy:-(H*.0105+Math.random()*H*.004),ty:H*(.15+Math.random()*.3),c:cols[Math.floor(Math.random()*cols.length)]})}
    function burst(r){var n=60+Math.floor(Math.random()*30);for(var i=0;i<n;i++){var a=Math.PI*2*i/n,sp=1.5+Math.random()*3.2;pt.push({x:r.x,y:r.y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,l:1,c:Math.random()<.7?r.c:cols[Math.floor(Math.random()*cols.length)]})}}
    function fr(now){if(done&&!pt.length&&!rk.length)return;var dt=Math.min(2,(now-last)/16.7);last=now;
      if(!done&&now-t0<3800&&launched<(now-t0)/320){launch();launched++}
      x.globalCompositeOperation='destination-out';x.fillStyle='rgba(0,0,0,.22)';x.fillRect(0,0,W,H);x.globalCompositeOperation='lighter';
      for(var i=rk.length-1;i>=0;i--){var r=rk[i];r.x+=r.vx*dt;r.y+=r.vy*dt;r.vy+=.05*dt;x.fillStyle=r.c;x.beginPath();x.arc(r.x,r.y,2.4,0,7);x.fill();if(r.y<=r.ty||r.vy>=0){burst(r);rk.splice(i,1)}}
      for(var j=pt.length-1;j>=0;j--){var p=pt[j];p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=.045*dt;p.vx*=.985;p.vy*=.985;p.l-=.012*dt;if(p.l<=0){pt.splice(j,1);continue}x.globalAlpha=p.l;x.fillStyle=p.c;x.beginPath();x.arc(p.x,p.y,2,0,7);x.fill()}
      x.globalAlpha=1;if(w.isConnected)requestAnimationFrame(fr)}
    requestAnimationFrame(fr);
  }
})();
