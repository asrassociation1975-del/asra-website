/* Encourages signed in members to finish their profile: a window after sign in, and a banner on member pages. */
(function(){
  var A=window.ASRAAuth;if(!A||!A.configured)return;
  var P=location.pathname;
  if(/^\/(signin|board-desk)\//.test(P)||/[?&]welcome=1/.test(location.search))return;
  var BANNER=/^\/(forum|members-home|resources\/member-directory)\//.test(P);
  function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}
  var st=document.createElement('style');
  st.textContent='.pnbar{background:#fff7e0;border:1px solid #e6c36a;border-radius:10px;margin:14px auto;padding:12px 16px;max-width:1100px;display:flex;flex-wrap:wrap;gap:10px 16px;align-items:center;color:#4a3800;font-size:.95rem}.pnbar strong{color:#3a2c00}.pnbar button{margin-left:auto}.pnwin{position:fixed;inset:0;z-index:9500;background:rgba(10,25,40,.55);display:flex;align-items:center;justify-content:center;padding:16px}.pnbox{background:#fff;border-radius:12px;max-width:460px;width:100%;padding:22px 24px;box-shadow:0 12px 40px rgba(0,0,0,.3)}.pnbox h2{margin:0 0 8px;font-size:1.3rem;color:#0b2f57}.pnbox p{margin:0 0 10px}.pnrow{display:flex;gap:10px;justify-content:flex-end;flex-wrap:wrap;margin-top:14px}';
  document.head.appendChild(st);
  function run(u){
    if(!u)return;
    A.client.from('member_profiles').select('display_name,company,role_title,avatar_url').eq('user_id',u.id).maybeSingle().then(function(r){
      var d=(r&&r.data)||{},miss=[];
      if(!/\S+\s+\S+/.test((d.display_name||'').trim()))miss.push('last name');
      if(!(d.company||'').trim())miss.push('company');
      if(!(d.role_title||'').trim())miss.push('role');
      if(!d.avatar_url)miss.push('photo');
      if(!miss.length)return;
      var list=miss.length>1?miss.slice(0,-1).join(', ')+' and '+miss[miss.length-1]:miss[0];
      function finish(){A.loadProfile(function(){window.ASRAProfile.edit()})}
      if(BANNER&&!document.getElementById('pnBar')){
        var bar=el('div','pnbar');bar.id='pnBar';bar.setAttribute('role','region');bar.setAttribute('aria-label','Finish your profile');
        var t=el('span','');t.appendChild(el('strong','','Your member profile is missing your '+list+'. '));t.appendChild(document.createTextNode('Finish it so other members can find you.'));
        var b=el('button','btn','Finish my profile');b.type='button';b.onclick=finish;bar.appendChild(t);bar.appendChild(b);
        var host=document.querySelector('main')||document.querySelector('.wrap')||document.body;host.insertBefore(bar,host.firstChild)}
      var k='asraNudge:'+u.id,s={};try{s=JSON.parse(localStorage.getItem(k)||'{}')}catch(e){}
      var n=+s.n||0,last=+s.t||0;
      if(n>=3||Date.now()-last<12*3600*1000||document.querySelector('.rmodal'))return;
      try{localStorage.setItem(k,JSON.stringify({n:n+1,t:Date.now()}))}catch(e){}
      var ov=el('div','pnwin'),box=el('div','pnbox');ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');ov.setAttribute('aria-label','Finish your profile');
      box.appendChild(el('h2','','Finish your member profile'));
      box.appendChild(el('p','','Take two minutes to finish your profile so other members can find you. It is missing your '+list+'.'));
      var row=el('div','pnrow'),later=el('button','btn line','Later'),go=el('button','btn','Finish my profile');later.type='button';go.type='button';
      row.appendChild(later);row.appendChild(go);box.appendChild(row);ov.appendChild(box);document.body.appendChild(ov);
      function close(){ov.remove();document.removeEventListener('keydown',esc)}
      function esc(e){if(e.key==='Escape')close()}
      document.addEventListener('keydown',esc);later.onclick=close;ov.addEventListener('mousedown',function(e){if(e.target===ov)close()});
      go.onclick=function(){close();finish()};go.focus()
    },function(){})}
  var done=false;A.onChange(function(u){if(done||!u)return;done=true;setTimeout(function(){run(u)},1200)});
})();
