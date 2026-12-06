/* ASRA pro rata and short rate return premium calculator. Runs in the browser only. Nothing is sent anywhere. */
(function(){
  var $=function(i){return document.getElementById(i)};
  var f=$('prForm');if(!f)return;
  var DAY=86400000;
  function pd(s){if(!s)return null;var p=s.split('-');if(p.length!==3)return null;var d=Date.UTC(+p[0],+p[1]-1,+p[2]);return isNaN(d)?null:d}
  function fmt(t){var d=new Date(t);return ('0'+(d.getUTCMonth()+1)).slice(-2)+'/'+('0'+d.getUTCDate()).slice(-2)+'/'+d.getUTCFullYear()}
  function iso(t){var d=new Date(t);return d.getUTCFullYear()+'-'+('0'+(d.getUTCMonth()+1)).slice(-2)+'-'+('0'+d.getUTCDate()).slice(-2)}
  function addMonths(t,n){var d=new Date(t),y=d.getUTCFullYear(),m=d.getUTCMonth()+n,day=d.getUTCDate();
    var last=new Date(Date.UTC(y,m+1,0)).getUTCDate();return Date.UTC(y,m,Math.min(day,last))}
  function money(n){return n.toLocaleString('en-US',{style:'currency',currency:'USD'})}
  function pct(n){return (Math.round(n*10000)/100).toFixed(2)+'%'}
  var term=$('pr_term'),expW=$('pr_exp_wrap'),exp=$('pr_exp'),eff=$('pr_eff'),can=$('pr_can'),prem=$('pr_prem'),meth=$('pr_method'),penW=$('pr_pen_wrap'),pen=$('pr_pen'),minp=$('pr_min'),out=$('prOut'),copy=$('prCopy');
  var last='';
  function expiry(){
    var e=pd(eff.value);if(e===null)return null;
    if(term.value==='custom')return pd(exp.value);
    return addMonths(e,+term.value)}
  function sync(){
    expW.hidden=term.value!=='custom';
    penW.hidden=meth.value!=='short';
    var x=expiry();$('pr_expshow').textContent=(term.value!=='custom'&&x!==null)?'Expiration date: '+fmt(x):''}
  function calc(){
    sync();var msg=function(t){out.className='out show';out.textContent=t;copy.hidden=true;last=''};
    var e=pd(eff.value),c=pd(can.value),x=expiry(),p=parseFloat(String(prem.value).replace(/[$,\s]/g,''));
    if(e===null||c===null||x===null||isNaN(p)){return msg('Enter the effective date, expiration, cancellation date and total premium to see the result.')}
    if(x<=e){return msg('The expiration date must be after the effective date.')}
    if(p<0){return msg('Premium cannot be negative.')}
    var termDays=Math.round((x-e)/DAY),inForce=Math.round((c-e)/DAY),flat=false,full=false;
    if(inForce<=0){inForce=0;flat=true}
    if(c>=x){inForce=termDays;full=true}
    var prEarnedPct=inForce/termDays,prEarned=p*prEarnedPct,prReturn=p-prEarned;
    var minPct=Math.max(0,Math.min(100,parseFloat(minp.value)||0))/100,penPct=Math.max(0,Math.min(100,parseFloat(pen.value)||0))/100;
    var shortOn=meth.value==='short',earned=prEarned,ret=prReturn,penalty=0;
    if(shortOn&&!full){penalty=prReturn*penPct;ret=prReturn-penalty;earned=p-ret}
    var minApplied=false;if(earned<p*minPct){earned=p*minPct;ret=p-earned;minApplied=true}
    var rows=[['Policy term',fmt(e)+' to '+fmt(x)+' ('+termDays+' days)'],['Cancellation date',fmt(c)],['Days in force',inForce+' of '+termDays],['Days remaining',String(termDays-inForce)],
      ['Pro rata earned',pct(prEarnedPct)],['Method',shortOn?'Short rate, '+(penPct*100).toFixed(0)+'% of unearned premium withheld':'Pro rata'],
      ['Total premium',money(p)]];
    if(shortOn&&!full)rows.push(['Pro rata return',money(prReturn)],['Short rate penalty withheld',money(penalty)]);
    if(minApplied)rows.push(['Minimum earned premium applied',money(p*minPct)]);
    rows.push(['Earned premium',money(earned)],['Return premium',money(ret)]);
    var h='<table class="prtab"><tbody>';rows.forEach(function(r,i){var big=i>=rows.length-2;h+='<tr'+(big?' class="big"':'')+'><th scope="row">'+r[0]+'</th><td>'+r[1]+'</td></tr>'});h+='</tbody></table>';
    if(flat)h+='<p class="hint">The cancellation date is on or before the effective date, so this is a flat cancellation with nothing earned (before any minimum earned premium).</p>';
    if(full)h+='<p class="hint">The cancellation date is on or after the expiration date, so the full premium is earned.</p>';
    out.className='out show';out.innerHTML=h;
    last=rows.map(function(r){return r[0]+': '+r[1]}).join('\n');copy.hidden=false;copy.textContent='Copy results'}
  term.addEventListener('change',function(){if(term.value==='custom'&&!exp.value&&eff.value){exp.value=iso(addMonths(pd(eff.value),12))}calc()});
  ['input','change'].forEach(function(ev){[eff,exp,can,prem,meth,pen,minp].forEach(function(i){i.addEventListener(ev,calc)})});
  f.addEventListener('submit',function(e){e.preventDefault();calc()});
  f.addEventListener('reset',function(){setTimeout(function(){out.className='out';out.textContent='';copy.hidden=true;last='';sync()},0)});
  copy.addEventListener('click',function(){try{navigator.clipboard.writeText(last).then(function(){copy.textContent='Copied'},function(){copy.textContent='Select the results and copy them'})}catch(e){copy.textContent='Select the results and copy them'}});
  sync();
})();
