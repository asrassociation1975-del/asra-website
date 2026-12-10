/* Member Directory: signed in members search other members' profiles. */
(function(){
  var A=window.ASRAAuth,$=function(i){return document.getElementById(i)};
  var res=$('dirRes');if(!res)return;
  function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}
  var rows=[],L=null,P=null,letter='';
  function last(d){var p=String(d.display_name||'').trim().split(/\s+/);return(p[p.length-1]||'').toLowerCase()}
  function az(){var bar=$('dirAZ');if(!bar)return;bar.innerHTML='';var present={};rows.forEach(function(d){var c=(last(d)[0]||'').toUpperCase();if(c)present[c]=1});
    function btn(t,v){var b=el('button','azb'+(letter===v?' on':''),t);b.type='button';b.setAttribute('aria-pressed',letter===v?'true':'false');if(v&&!present[v])b.disabled=true;b.onclick=function(){letter=v;az();render()};bar.appendChild(b)}
    btn('All','');'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').forEach(function(c){btn(c,c)})}
  function tags(s){return(s||'').split(',').map(function(x){return x.trim()}).filter(Boolean)}
  function blob(d){return [d.display_name,d.company,d.website,d.role_title,d.bio,d.expertise,(d.member_types||[]).join(' '),(d.products||[]).join(' '),(d.skills||[]).join(' '),(d.open_to||[]).join(' ')].join(' ').toLowerCase()}
  function checked(k){return Array.prototype.map.call(document.querySelectorAll('#dirFilters input[data-k="'+k+'"]:checked'),function(c){return c.value})}
  function has(arr,need){return need.every(function(n){return(arr||[]).indexOf(n)>-1})}
  function render(){
    var q=$('dirQ').value.trim().toLowerCase().split(/\s+/).filter(Boolean),t=checked('types'),p=checked('products'),s=checked('skills'),o=checked('open_to');
    var out=rows.filter(function(d){var b=d._b;return(!letter||(last(d)[0]||'').toUpperCase()===letter)&&q.every(function(w){return b.indexOf(w)>-1})&&has(d.member_types,t)&&has(d.products,p)&&has(d.skills,s)&&has(d.open_to,o)});
    $('dirCount').textContent=out.length+(out.length===1?' member':' members')+(rows.length!==out.length?' match, out of '+rows.length:' listed');
    out.sort(function(a,b){return last(a).localeCompare(last(b))||String(a.display_name).localeCompare(String(b.display_name))});
    res.innerHTML='';
    out.forEach(function(d){
      var b=el('div','dircard');b.setAttribute('tabindex','0');b.setAttribute('role','button');b.setAttribute('aria-label','Open profile for '+(d.display_name||'member'));
      var top=el('div','dtop'),dav=el('div','dav');dav.appendChild(P.avatar(d.avatar_url,d.display_name,52));var ob=P.badges&&P.badges(d.open_to);if(ob)dav.appendChild(ob);top.appendChild(dav);var tx=el('div','dtx');tx.appendChild(el('h3','',d.display_name||'Member'));top.appendChild(tx);b.appendChild(top);
      function link(t,href,cls){var a=el('a',cls||'',t);a.href=href;a.target='_blank';a.rel='noopener';if(cls==='cowl')a.title='Opens the company website';a.addEventListener('click',function(e){e.stopPropagation()});return a}
      if(d.role_title||d.company){var sub=el('div','dsub');if(d.role_title)sub.appendChild(document.createTextNode(d.role_title+(d.company?' at ':'')));
        if(d.company){var ws=P.safeSite(d.website);if(ws)sub.appendChild(link(d.company,ws,'cowl'));else sub.appendChild(document.createTextNode(d.company))}tx.appendChild(sub)}
      if(d.ah_years!=null&&d.ah_years!==''){var yy=+d.ah_years;tx.appendChild(el('div','dyrs',yy===1?'1 year of A&H experience':yy+' years of A&H experience'))}
      var ct=el('div','dcontact'),li=P.safeLinkedIn(d.linkedin),any=false;
      function add(node){if(any)ct.appendChild(document.createTextNode('  \u00b7  '));ct.appendChild(node);any=true}
      if(d.email)add(link(d.email,'mailto:'+d.email));
      if(d.phone)add(document.createTextNode(d.phone));
      if(li)add(link('LinkedIn',li));
      if(any)b.appendChild(ct);
      var thin=!(d.company||d.role_title||d.bio||d.expertise||(d.member_types||[]).length||(d.products||[]).length||(d.skills||[]).length);
      var mine=window.ASRAAuth&&window.ASRAAuth.user&&window.ASRAAuth.user.id===d.user_id;
      if(thin&&mine){var ml=el('a','dmore','Add your company and role');ml.href='#';ml.style.fontWeight='700';ml.style.color='#0b6aa8';ml.addEventListener('click',function(e){e.preventDefault();e.stopPropagation();P.edit()});b.appendChild(ml)}
      else b.appendChild(el('div','dmore',thin?'Profile not completed yet':'Open this profile for products and skills'));
      function open(){P.view(d.user_id,d.display_name)}
      b.addEventListener('click',open);b.addEventListener('keydown',function(e){if((e.key==='Enter'||e.key===' ')&&e.target===b){e.preventDefault();open()}});
      res.appendChild(b)});
    if(!out.length)res.appendChild(el('p','hint','No members match. Try fewer words or clear a filter.'))}
  function filters(){
    var box=$('dirFilters');box.innerHTML='';
    [['Open to','open_to'],['Professional type','types'],['Products','products'],['Skills','skills']].forEach(function(g){
      var d=el('details','pgroup');d.appendChild(el('summary','',g[0]));var grid=el('div','pgrid');
      L[g[1]].forEach(function(n){var l=el('label','pchk'),c=document.createElement('input');c.type='checkbox';c.value=n;c.setAttribute('data-k',g[1]);c.addEventListener('change',render);l.appendChild(c);l.appendChild(document.createTextNode(' '+n));grid.appendChild(l)});
      d.appendChild(grid);box.appendChild(d)})}
  function start(){
    if(!A||!A.configured||!A.user){res.innerHTML='';res.appendChild(el('p','','Please sign in to search the Member Directory.'));$('dirCount').textContent='';return}
    A.loadProfile(function(){
      P=window.ASRAProfile;L=P.lists;filters();
      window.ASRAProfile.all().then(function(r){
        if(r.error){res.innerHTML='';res.appendChild(el('p','hint','The directory could not be loaded. '+r.error.message));return}
        rows=(r.data||[]).map(function(d){d._b=blob(d);return d});az();render()})})}
  $('dirQ').addEventListener('input',render);
  $('dirClear').addEventListener('click',function(){$('dirQ').value='';letter='';az();document.querySelectorAll('#dirFilters input:checked').forEach(function(c){c.checked=false});render()});
  if(A)A.onChange(function(){start()});else start();
})();
