/* ASRA pro rata calculator. Runs in the browser only. Nothing is saved or sent. */
(function(){
  var $=function(i){return document.getElementById(i)};
  if(!$('prForm'))return;
  var DAY=86400000,S={prem:'',eff:'',exp:'',expTouched:false,cancel:'',method:'pro',sr:'10',comm:'',addPrem:'',addDate:'',newExp:''};
  function pad(n){return String(n).padStart(2,'0')}
  function iso(d){return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())}
  function parse(v){var m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(v||'');if(!m)return null;var y=+m[1],mo=+m[2],d=+m[3],dt=new Date(Date.UTC(y,mo-1,d));
    if(dt.getUTCFullYear()!==y||dt.getUTCMonth()!==mo-1||dt.getUTCDate()!==d)return null;return{y:y,m:mo,d:d,t:dt.getTime()}}
  function days(a,b){return Math.round((b.t-a.t)/DAY)}
  function num(v){var n=parseFloat(String(v==null?'':v).replace(/[$,\s%]/g,''));return isNaN(n)?null:n}
  function plusYear(v){var p=parse(v);if(!p)return'';var d=(p.m===2&&p.d===29)?28:p.d;return(p.y+1)+'-'+pad(p.m)+'-'+pad(d)}
  function money(n){return n.toLocaleString('en-US',{style:'currency',currency:'USD'})}
  function dayw(n){return Number(n).toLocaleString('en-US')+(Number(n)===1?' day':' days')}
  function long(p){return new Date(p.t).toLocaleDateString('en-US',{weekday:'long',year:'numeric',month:'long',day:'numeric',timeZone:'UTC'})}
  function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
  function kpi(l,v,n,c){return '<div class="kpi"><div class="label">'+esc(l)+'</div><div class="value '+(c||'')+'">'+v+'</div>'+(n?'<div class="note">'+esc(n)+'</div>':'')+'</div>'}
  function calcData(s){
    var prem=num(s.prem),eff=parse(s.eff),exp=parse(s.exp),can=parse(s.cancel),add=parse(s.addDate),addPrem=num(s.addPrem),comm=num(s.comm),sr=num(s.sr);
    var o={termOk:false,cancel:null,added:null,msg:''};
    if(!eff||!exp){o.msg='Enter the effective and expiration dates to begin.';return o}
    var term=days(eff,exp);if(term<=0){o.msg='The expiration date must come after the effective date.';return o}
    o.termOk=true;o.term=term;
    if(prem!==null&&prem>=0){o.perDay=prem/term;
      if(can){var raw=days(eff,can),used=Math.min(Math.max(raw,0),term),rem=term-used,earned=prem*used/term,un=prem-earned,
        rate=s.method==='short'?Math.min(Math.max(sr===null?0:sr,0),100):0,pen=un*rate/100,ref=un-pen,
        c=comm!==null&&comm>0?{pct:comm,back:ref*comm/100}:null;
        o.cancel={raw:raw,used:used,remaining:rem,earned:earned,unearned:un,penalty:pen,refund:ref,rate:rate,short:s.method==='short',comm:c,before:raw<0,after:raw>term}}}
    if(add&&addPrem!==null&&addPrem>=0){var r2=days(add,exp),rm=Math.min(Math.max(r2,0),term);
      o.added={raw:r2,remaining:rm,charge:addPrem*rm/term,annual:addPrem,before:days(eff,add)<0,after:r2<0}}
    var ne=parse(s.newExp);
    if(ne&&prem!==null&&prem>=0){var ex=days(exp,ne),nt=term+ex;
      o.ext={days:ex,charge:ex>0?prem*ex/term:0,perDay:prem/term,newTerm:nt,newTotal:ex>0?prem+prem*ex/term:prem,bad:ex<=0}}
    return o}
  function html(r){
    if(!r.termOk)return '<div class="prmuted">'+esc(r.msg)+'</div>';
    var c=r.cancel,h='<div class="prmuted" style="margin-bottom:8px">Term: <strong>'+dayw(r.term)+'</strong>'+(r.perDay!==undefined?' &middot; Premium per day: <strong>'+money(r.perDay)+'</strong>':'')+'</div>';
    if(!c)return h+'<div class="prmuted">Enter the premium and the cancellation date to see the return.</div>';
    h+='<div class="kpi-grid">'+kpi('Days in force',dayw(c.used),c.before?'Cancelled before the policy starts':(c.after?'Cancelled after expiration':'Effective date to cancellation date'))
      +kpi('Days remaining',dayw(c.remaining),'Cancellation date to expiration')
      +kpi('Earned premium',money(c.earned),(c.used/r.term*100).toFixed(2)+'% of the term used')
      +kpi('Unearned premium',money(c.unearned),'Pro rata, before any short rate charge')
      +(c.short?kpi('Short rate charge',money(c.penalty),c.rate+'% of the unearned premium kept by the carrier','neg'):'')
      +kpi(c.short?'Return premium (short rate)':'Return premium (pro rata)',money(c.refund),'Amount owed back to the customer','pos')
      +(c.comm?kpi('Commission to return',money(c.comm.back),c.comm.pct+'% of the return premium','neg'):'')+'</div>';
    if(c.before)h+='<div class="prwarn">The cancellation date is before the effective date, so the whole premium comes back.</div>';
    if(c.after)h+='<div class="prwarn">The cancellation date is after the expiration date, so nothing is left to return.</div>';
    return h}
  function addHtml(r){
    if(!r.termOk)return '<div class="prmuted">Enter the policy dates above first.</div>';
    var a=r.added;if(!a)return '<div class="prmuted">Enter the premium for the added coverage and the date it starts.</div>';
    var h='<div class="kpi-grid">'+kpi('Days remaining in the term',dayw(a.remaining),'Start date to expiration')+kpi('Additional premium',money(a.charge),'Pro rata share of '+money(a.annual)+' for the rest of the term','pos')+'</div>';
    if(a.before)h+='<div class="prwarn">The start date is before the effective date, so the full term premium applies.</div>';
    if(a.after)h+='<div class="prwarn">The start date is after the expiration date, so there is nothing to charge.</div>';
    return h}
  function extHtml(r){
    if(!r.termOk)return '<div class="prmuted">Enter the policy dates above first.</div>';
    var e=r.ext;if(r.perDay===undefined)return '<div class="prmuted">Enter the term premium above, then the new expiration date.</div>';
    if(!e)return '<div class="prmuted">Enter the new expiration date.</div>';
    if(e.bad)return '<div class="prwarn">The new expiration date must be after the original expiration date.</div>';
    return '<div class="kpi-grid">'+kpi('Days added',dayw(e.days),'Original expiration to new expiration')+kpi('Premium per day',money(e.perDay),'Term premium divided by the original term')
      +kpi('Extension premium',money(e.charge),'Pro rata charge for the added days','pos')+kpi('New total term',dayw(e.newTerm),'Effective date to new expiration')+kpi('New total premium',money(e.newTotal),'Original term premium plus the extension')+'</div>'}
  function text(s,r){
    var L=['Pro rata calculation'],eff=parse(s.eff),exp=parse(s.exp),can=parse(s.cancel);
    if(r.termOk&&eff&&exp)L.push('Term: '+long(eff)+' to '+long(exp)+' ('+dayw(r.term)+')');
    if(r.cancel&&can){var c=r.cancel;L.push('Premium: '+money(num(s.prem)));L.push('Cancellation date: '+long(can));L.push('Days in force: '+c.used+', days remaining: '+c.remaining);
      L.push('Earned premium: '+money(c.earned));L.push('Unearned premium: '+money(c.unearned));
      if(c.short)L.push('Short rate charge ('+c.rate+'%): '+money(c.penalty));
      L.push('Return premium'+(c.short?' (short rate)':' (pro rata)')+': '+money(c.refund));
      if(c.comm)L.push('Commission to return ('+c.comm.pct+'%): '+money(c.comm.back))}
    if(r.added)L.push('Added coverage for the rest of the term: '+money(r.added.charge)+' ('+r.added.remaining+' of '+r.term+' days)');
    if(r.ext&&!r.ext.bad)L.push('Extended term: '+r.ext.days+' added days to '+long(parse(s.newExp))+', extension premium '+money(r.ext.charge)+', new total premium '+money(r.ext.newTotal));
    return L.join('\n')}
  var map={prPrem:'prem',prEff:'eff',prExp:'exp',prCan:'cancel',prMethod:'method',prSr:'sr',prComm:'comm',prAddPrem:'addPrem',prAddDate:'addDate',prNewExp:'newExp'};
  function calc(){var r=calcData(S);$('prRes').innerHTML=html(r);$('prAddRes').innerHTML=addHtml(r);$('prExtRes').innerHTML=extHtml(r);$('prSrWrap').hidden=S.method!=='short';return r}
  function fill(){Object.keys(map).forEach(function(id){$(id).value=S[map[id]]})}
  function reset(){S={prem:'',eff:'',exp:'',expTouched:false,cancel:iso(new Date()),method:'pro',sr:'10',comm:'',addPrem:'',addDate:'',newExp:''};fill();calc()}
  Object.keys(map).forEach(function(id){var el=$(id),k=map[id];
    el.addEventListener('input',function(){S[k]=el.value;
      if(id==='prEff'&&!S.expTouched){S.exp=plusYear(S.eff);$('prExp').value=S.exp}
      if(id==='prExp')S.expTouched=!!S.exp;calc()});
    el.addEventListener('change',function(){S[k]=el.value;calc()})});
  document.querySelectorAll('[data-today]').forEach(function(b){b.addEventListener('click',function(){var el=$(b.getAttribute('data-today'));el.value=iso(new Date());el.dispatchEvent(new Event('input'))})});
  $('prCopy').addEventListener('click',function(){var t=text(S,calc()),b=$('prCopy');
    function ok(){b.textContent='Copied'}function bad(){b.textContent='Select the numbers and copy them'}
    try{navigator.clipboard.writeText(t).then(ok,bad)}catch(e){bad()}setTimeout(function(){b.textContent='Copy summary'},2500)});
  $('prClear').addEventListener('click',reset);
  var sb=$('prSugBtn');if(sb)sb.addEventListener('click',function(){var d=$('prSuggest');d.open=true;d.scrollIntoView({behavior:'smooth',block:'start'});setTimeout(function(){var f=$('s_name');if(f)f.focus({preventScroll:true})},400)});
  reset();
})();
