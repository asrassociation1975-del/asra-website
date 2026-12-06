/* Member Directory: signed in members search other members' profiles. */
(function(){
  var A=window.ASRAAuth,$=function(i){return document.getElementById(i)};
  var res=$('dirRes');if(!res)return;
  function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}
  var rows=[],L=null;
  function tags(s){return(s||'').split(',').map(function(x){return x.trim()}).filter(Boolean)}
  function blob(d){return [d.display_name,d.company,d.role_title,d.bio,d.expertise,(d.member_types||[]).join(' '),(d.products||[]).join(' '),(d.skills||[]).join(' ')].join(' ').toLowerCase()}
  function checked(k){return Array.prototype.map.call(document.querySelectorAll('#dirFilters input[data-k="'+k+'"]:checked'),function(c){return c.value})}
  function has(arr,need){return need.every(function(n){return(arr||[]).indexOf(n)>-1})}
  function render(){
    var q=$('dirQ').value.trim().toLowerCase().split(/\s+/).filter(Boolean),t=checked('types'),p=checked('products'),s=checked('skills');
    var out=rows.filter(function(d){var b=d._b;return q.every(function(w){return b.indexOf(w)>-1})&&has(d.member_types,t)&&has(d.products,p)&&has(d.skills,s)});
    $('dirCount').textContent=out.length+(out.length===1?' member':' members')+(rows.length!==out.length?' match, out of '+rows.length:' listed');
    res.innerHTML='';
    out.forEach(function(d){
      var b=el('button','dircard');b.type='button';b.appendChild(el('h3','',d.display_name||'Member'));
      var sub=[d.role_title,d.company].filter(Boolean).join(' at ');if(sub)b.appendChild(el('div','dsub',sub));
      var chips=el('div','dchips');(d.member_types||[]).concat((d.products||[]).slice(0,4),(d.skills||[]).slice(0,3)).forEach(function(x){chips.appendChild(el('span','dchip',x))});if(chips.childNodes.length)b.appendChild(chips);
      b.onclick=function(){window.ASRAProfile.view(d.user_id,d.display_name)};res.appendChild(b)});
    if(!out.length)res.appendChild(el('p','hint','No members match. Try fewer words or clear a filter.'))}
  function filters(){
    var box=$('dirFilters');box.innerHTML='';
    [['I am a','types'],['Products','products'],['Skills','skills']].forEach(function(g){
      var d=el('details','pgroup');d.appendChild(el('summary','',g[0]));var grid=el('div','pgrid');
      L[g[1]].forEach(function(n){var l=el('label','pchk'),c=document.createElement('input');c.type='checkbox';c.value=n;c.setAttribute('data-k',g[1]);c.addEventListener('change',render);l.appendChild(c);l.appendChild(document.createTextNode(' '+n));grid.appendChild(l)});
      d.appendChild(grid);box.appendChild(d)})}
  function start(){
    if(!A||!A.configured||!A.user){res.innerHTML='';res.appendChild(el('p','','Please sign in to search the Member Directory.'));$('dirCount').textContent='';return}
    A.loadProfile(function(){
      L=window.ASRAProfile.lists;filters();
      window.ASRAProfile.all().then(function(r){
        if(r.error){res.innerHTML='';res.appendChild(el('p','hint','The directory could not be loaded. '+r.error.message));return}
        rows=(r.data||[]).map(function(d){d._b=blob(d);return d});render()})})}
  $('dirQ').addEventListener('input',render);
  $('dirClear').addEventListener('click',function(){$('dirQ').value='';document.querySelectorAll('#dirFilters input:checked').forEach(function(c){c.checked=false});render()});
  if(A)A.onChange(function(){start()});else start();
})();
