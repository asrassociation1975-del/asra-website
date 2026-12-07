/* ASRA pro rata calculator. Runs in the browser only. Nothing is saved or sent. */
(function(){
  var $=function(i){return document.getElementById(i)};
  if(!$('prForm'))return;
  var DAY=86400000,S={prem:'',eff:'',exp:'',expTouched:false,cancel:'',method:'pro',sr:'10',comm:'',min:'',term:'12',addPrem:'',addDate:'',newExp:''};
  function pad(n){return String(n).padStart(2,'0')}
  function iso(d){return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())}
  function parse(v){var m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(v||'');if(!m)return null;var y=+m[1],mo=+m[2],d=+m[3],dt=new Date(Date.UTC(y,mo-1,d));
    if(dt.getUTCFullYear()!==y||dt.getUTCMonth()!==mo-1||dt.getUTCDate()!==d)return null;return{y:y,m:mo,d:d,t:dt.getTime()}}
  function days(a,b){return Math.round((b.t-a.t)/DAY)}
  function num(v){var n=parseFloat(String(v==null?'':v).replace(/[$,\s%]/g,''));return isNaN(n)?null:n}
  function plusMonths(v,n){var p=parse(v);if(!p)return'';var t=(p.m-1)+n,y=p.y+Math.floor(t/12),m=((t%12)+12)%12,last=new Date(Date.UTC(y,m+1,0)).getUTCDate();return y+'-'+pad(m+1)+'-'+pad(Math.min(p.d,last))}
  function termExp(){return S.term==='custom'?S.exp:plusMonths(S.eff,+S.term)}
  function money(n){return n.toLocaleString('en-US',{style:'currency',currency:'USD'})}
  function dayw(n){return Number(n).toLocaleString('en-US')+(Number(n)===1?' day':' days')}
  function long(p){return new Date(p.t).toLocaleDateString('en-US',{weekday:'long',year:'numeric',month:'long',day:'numeric',timeZone:'UTC'})}
  function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
  function kpi(l,v,n,c){return '<div class="kpi"><div class="label">'+esc(l)+'</div><div class="value '+(c||'')+'">'+v+'</div>'+(n?'<div class="note">'+esc(n)+'</div>':'')+'</div>'}
  function calcData(s){
    var prem=num(s.prem),eff=parse(s.eff),exp=parse(s.exp),can=parse(s.cancel),add=parse(s.addDate),addPrem=num(s.addPrem),comm=num(s.comm),sr=num(s.sr);
    var o={termOk:false,cancel:null,added:null,msg:''},c=null;
    if(!eff||!exp){o.msg='Enter the effective and expiration dates to begin.';return o}
    var term=days(eff,exp);if(term<=0){o.msg='The expiration date must come after the effective date.';return o}
    o.termOk=true;o.term=term;
    if(prem!==null&&prem>=0){o.perDay=prem/term;
      if(can){var raw=days(eff,can),used=Math.min(Math.max(raw,0),term),rem=term-used,earned=prem*used/term,un=prem-earned,
        isShort=s.method==='short',isCar=s.method==='carrier',mn=num(s.min),mnp=mn===null?0:Math.min(Math.max(mn,0),100),
        rate=isShort?Math.min(Math.max(sr===null?0:sr,0),100):0,pen=used>0?un*rate/100:0,ref=un-pen,adj=0,bad='';
        if(isCar&&used>0&&used<term){var ef=Math.min(Math.max(sr===null?0:sr,0),100),proEarned=used/term*100;
          if(ef<proEarned-1e-9)bad='The carrier earned factor ('+ef+'%) is less than the pro rata earned share ('+proEarned.toFixed(2)+'%). Check the percentage.';
          else{ref=prem*(1-ef/100);pen=un-ref;rate=ef}}
        if(!bad&&mnp>0){var cap=prem*(1-mnp/100);if(ref>cap){adj=ref-cap;ref=Math.max(cap,0)}}
        if(bad)o.cmsg=bad;else{
        c=comm!==null&&comm>0?{pct:comm,back:ref*comm/100,total:prem*comm/100,earned:prem*comm/100-ref*comm/100}:null;
        o.cancel={raw:raw,used:used,remaining:rem,earned:earned,unearned:un,penalty:pen,refund:ref,rate:rate,short:isShort||isCar,car:isCar,minAdj:adj,minPct:mnp,factor:prem>0?ref/prem:0,comm:c,before:raw<0,after:raw>term,flat:used===0}}}}
    if(add&&addPrem!==null&&addPrem>=0){var r2=days(add,exp),rm=Math.min(Math.max(r2,0),term);
      o.added={raw:r2,remaining:rm,charge:addPrem*rm/term,annual:addPrem,before:days(eff,add)<0,after:r2<0}}
    var ne=parse(s.newExp);
    if(ne&&prem!==null&&prem>=0){var ex=days(exp,ne),nt=term+ex;
      o.ext={days:ex,charge:ex>0?prem*ex/term:0,perDay:prem/term,newTerm:nt,newTotal:ex>0?prem+prem*ex/term:prem,bad:ex<=0}}
    return o}
  function html(r){
    if(!r.termOk)return '<div class="prmuted">'+esc(r.msg)+'</div>';
    var c=r.cancel,h='<div class="prmuted" style="margin-bottom:8px">Term: <strong>'+dayw(r.term)+'</strong>'+(r.perDay!==undefined?' &middot; Premium per day: <strong>'+money(r.perDay)+'</strong>':'')+'</div>';
    if(r.cmsg)return h+'<div class="prwarn">'+esc(r.cmsg)+'</div>';
    if(!c)return h+'<div class="prmuted">Enter the premium and the cancellation date to see the return.</div>';
    h+='<div class="kpi-grid">'+kpi('Days in force',dayw(c.used),c.before?'Cancelled before the policy starts':(c.after?'Cancelled after expiration':'Effective date to cancellation date'))
      +kpi('Days remaining',dayw(c.remaining),'Cancellation date to expiration')
      +kpi('Earned premium',money(c.earned),(c.used/r.term*100).toFixed(2)+'% of the term used')
      +kpi('Unearned premium',money(c.unearned),'Pro rata, before any short rate charge')
      +(c.short?kpi('Short rate charge',money(c.penalty),c.flat?'No short rate charge on a same day cancellation':(c.car?'Carrier earned factor of '+c.rate+'% instead of the pro rata share':c.rate+'% of the unearned premium kept by the carrier'),'neg'):'')
      +(c.minAdj>0?kpi('Minimum earned adjustment',money(c.minAdj),'Held back to meet the '+c.minPct+'% minimum earned premium','neg'):'')
      +kpi(c.short?'Return premium (short rate)':'Return premium (pro rata)',money(c.refund),'Amount owed back to the customer','pos')
      +(c.comm?kpi('Total term commission',money(c.comm.total),c.comm.pct+'% of the term premium')+kpi('Earned commission',money(c.comm.earned),'Commission the agency keeps')+kpi('Unearned commission',money(c.comm.back),c.comm.pct+'% commission on the return premium','neg'):'')+'</div>';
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
    if(r.cancel&&can){var c=r.cancel;L.push('Full term premium: '+money(num(s.prem)));L.push('Cancellation date: '+long(can));L.push('Days in force: '+c.used+', days remaining: '+c.remaining);
      L.push('Earned premium: '+money(c.earned));L.push('Unearned premium: '+money(c.unearned));
      if(c.short)L.push((c.car?'Carrier earned factor ('+c.rate+'%) adjustment: ':'Short rate charge ('+c.rate+'%): ')+money(c.penalty));
      if(c.minAdj>0)L.push('Minimum earned adjustment ('+c.minPct+'%): '+money(c.minAdj));
      L.push('Return premium'+(c.short?' (short rate)':' (pro rata)')+': '+money(c.refund));
      if(c.comm){L.push('Total term commission ('+c.comm.pct+'%): '+money(c.comm.total));L.push('Earned commission: '+money(c.comm.earned));L.push('Unearned commission: '+money(c.comm.back))}}
    if(r.added)L.push('Added coverage for the rest of the term: '+money(r.added.charge)+' ('+r.added.remaining+' of '+r.term+' days)');
    if(r.ext&&!r.ext.bad)L.push('Extended term: '+r.ext.days+' added days to '+long(parse(s.newExp))+', extension premium '+money(r.ext.charge)+', new total premium '+money(r.ext.newTotal));
    L.push('For convenience and entertainment only. Not a replacement for company approved tools. Check every calculation against approved tools. The American Special Risks Association has no responsibility for these results.');
    return L.join('\n')}
  var map={prPrem:'prem',prEff:'eff',prExp:'exp',prCan:'cancel',prMethod:'method',prSr:'sr',prComm:'comm',prMin:'min',prTermSel:'term',prAddPrem:'addPrem',prAddDate:'addDate',prNewExp:'newExp'};
  function calc(){var r=calcData(S);wheel(r);if(spun&&!r.cancel){spun=false}$('prRes').innerHTML=spun?'':prompt(r);$('prTop').innerHTML=spun?html(r)+'<div class="prtopbtn"><button type="button" class="btn line" id="prCopy2">Copy summary</button></div>':'';$('prAddRes').innerHTML=addHtml(r);$('prExtRes').innerHTML=extHtml(r);$('prSrWrap').hidden=S.method==='pro';$('prSrLabel').textContent=S.method==='carrier'?'Carrier earned premium factor, %':'Short rate charge, % of unearned';$('prSrHint').textContent=S.method==='carrier'?'The share of premium the carrier says is earned. It cannot be lower than the pro rata share.':'Many carriers keep 10%. Use the rate your carrier states.';return r}
  var spun=false,spinning=false;
  function prompt(r){return r.cancel?'<div class="prready">Everything is in. Press <strong>Spin the wheel to calculate</strong>.</div>':(r.termOk?'<div class="prmuted">Enter the premium and the cancellation date, then spin the wheel.</div>':'<div class="prmuted">'+esc(r.msg)+'</div>')}
  function fill(){Object.keys(map).forEach(function(id){$(id).value=S[map[id]]})}
  function reset(){spun=false;S={prem:'',eff:'',exp:'',expTouched:false,cancel:iso(new Date()),method:'pro',sr:'10',comm:'',min:'',term:'12',addPrem:'',addDate:'',newExp:''};fill();calc()}
  Object.keys(map).forEach(function(id){var el=$(id),k=map[id];
    el.addEventListener('input',function(){S[k]=el.value;if(['prAddPrem','prAddDate','prNewExp'].indexOf(id)<0&&!spinning)spun=false;
      if(id==='prEff'&&S.term!=='custom'){S.exp=termExp();$('prExp').value=S.exp}
      if(id==='prExp'&&S.exp&&S.term!=='custom'){S.term='custom';$('prTermSel').value='custom'}
      calc()});
    el.addEventListener('change',function(){S[k]=el.value;if(['prAddPrem','prAddDate','prNewExp'].indexOf(id)<0&&!spinning)spun=false;if(id==='prTermSel'&&S.term!=='custom'&&S.eff){S.exp=termExp();$('prExp').value=S.exp}calc()})});
  document.querySelectorAll('[data-today]').forEach(function(b){b.addEventListener('click',function(){var el=$(b.getAttribute('data-today'));el.value=iso(new Date());el.dispatchEvent(new Event('input'))})});
  function copySummary(b){var t=text(S,calc());b=$(b.id)||b;
    function ok(){b.textContent='Copied'}function bad(){b.textContent='Select the numbers and copy them'}
    try{navigator.clipboard.writeText(t).then(ok,bad)}catch(e){bad()}setTimeout(function(){var n=$(b.id);if(n)n.textContent='Copy summary'},2500)}
  $('prCopy').addEventListener('click',function(){copySummary($('prCopy'))});
  $('prTop').addEventListener('click',function(e){if(e.target&&e.target.id==='prCopy2')copySummary(e.target)});
  $('prClear').addEventListener('click',reset);
  /* ---------- the wheel ---------- */
  var NS='http://www.w3.org/2000/svg',rot=0,hadResult=false,lastMode='';
  function sv(tag,at,par){var e=document.createElementNS(NS,tag);for(var k in at)e.setAttribute(k,at[k]);par.appendChild(e);return e}
  function pt(r,a){var t=(a-90)*Math.PI/180;return[300+r*Math.cos(t),300+r*Math.sin(t)]}
  function tk(par,r1,r2,a,col,w){var p1=pt(r1,a),p2=pt(r2,a);sv('line',{x1:p1[0],y1:p1[1],x2:p2[0],y2:p2[1],stroke:col,'stroke-width':w},par)}
  function rt(par,r,a,v,size,wt,col){var p=pt(r,a),t=sv('text',{x:p[0],y:p[1],'text-anchor':'middle','dominant-baseline':'central',transform:'rotate('+a+' '+p[0]+' '+p[1]+')','font-size':size,'font-weight':wt||'normal',fill:col||'#554b2d'},par);t.textContent=v}
  function angleFor(f){return 20+320*f}
  var pwOk=!!$('pwSvg');
  if(pwOk){
    var mk=$('pwMarks'),inn=$('pwInner'),MON=['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'],i;
    [234,217,196,181,165].forEach(function(r){sv('circle',{cx:300,cy:300,r:r,fill:'none',stroke:'#aa9557','stroke-width':.7},mk)});
    for(i=0;i<=1000;i++)tk(mk,i%100===0?219:i%50===0?227:238,244,angleFor(i/1000),'#796b3c',i%100===0?1.5:i%50===0?1:.35);
    for(i=0;i<=100;i++){var a=angleFor(i/100);if(i%5===0)rt(mk,208,a,i+'%',i%10===0?13:9,i%10===0?'bold':'normal');tk(mk,181,196,a,'#927d43',i%10===0?1.1:.4);if(i%10===0)rt(mk,173,a,(100-i)+'%',10,'normal')}
    for(i=0;i<60;i++)tk(inn,135,145,i*6,'#b8a974',i%5===0?1:.5);
    rt(mk,223,0,'RETURN',11,'bold');rt(mk,186,0,'EARNED',9,'bold')}
  var drawKey='',rot2=0,MONS=['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
  function drawDate(r){
    var g=$('pwDate');if(!g)return;
    var eff=parse(S.eff),term=r&&r.termOk?r.term:0;
    if(!eff||!term){eff=parse(new Date().getFullYear()+'-01-01');term=365}
    var key=eff.t+'|'+term;if(key===drawKey)return;drawKey=key;
    g.style.transition='none';g.style.transform='rotate(0deg)';rot2=0;
    while(g.firstChild)g.removeChild(g.firstChild);
    var rpd=360/term,t0=new Date(eff.t),y=t0.getUTCFullYear(),m=t0.getUTCMonth(),b=[{d:0,m:m,y:y,first:false}],d,i;
    for(;;){m++;if(m>11){m=0;y++}d=Math.round((Date.UTC(y,m,1)-eff.t)/DAY);if(d>=term)break;b.push({d:d,m:m,y:y,first:true})}
    b.push({d:term,end:true});
    if(term<=800)for(d=0;d<term;d++)tk(g,274,279,d*rpd,'#a89d7c',.45);
    b.forEach(function(x){if(x.end||!x.first)return;tk(g,260,279,x.d*rpd,'#7a6d44',x.m===0?1.6:1.1)});
    tk(g,254,280,0,'#284c42',2);
    if(term<=120){for(d=0;d<term;d+=7){var p=new Date(eff.t+d*DAY);rt(g,266,d*rpd,(p.getUTCMonth()+1)+'/'+p.getUTCDate(),8,'bold')}}
    else if(term<=800){for(i=0;i<b.length-1;i++){if((b[i+1].d-b[i].d)*rpd>=11)rt(g,266,(b[i].d+b[i+1].d)/2*rpd,MONS[b[i].m],10,'bold')}
      b.forEach(function(x){if(x.first&&x.m===0)rt(g,285,x.d*rpd,String(x.y),7.5,'bold','#6b5d33')})}
    else{b.forEach(function(x){if(x.first&&x.m===0)rt(g,266,x.d*rpd,String(x.y),10,'bold')})}}
  function readText(){var c=parse(S.cancel);if(!c)return;var dt=new Date(c.t);
    $('pwRead').textContent=MONS[dt.getUTCMonth()]+' '+dt.getUTCDate();
    $('pwCanLbl').textContent='CANCEL DATE';$('pwCan').textContent=dt.toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'})}
  function clearRead(){$('pwRead').textContent='READ';$('pwCanLbl').textContent='';$('pwCan').textContent=''}
  function wheel(r){
    if(!pwOk)return;drawDate(r);var c=r&&r.cancel,mode=S.method==='pro'?'PRO RATA RETURN':'SHORT RATE RETURN';
    $('pwMode').textContent=mode;
    if(!spinning&&(!spun||!c)){$('pwValue').textContent='—';clearRead()}
    var ok=!!c&&!spinning;$('prSpin').disabled=!ok;$('prSpin2').disabled=!ok;
    if(!spinning&&!spun)$('pwBanner').textContent=c?'Ready. Spin the wheel to calculate.':'Fill in the details below, then spin the wheel.';
    $('pwBanner').className='pwbanner'+(c&&!spun&&!spinning?' ready':'')}
  /* ---------- spin, sound and celebration ---------- */
  var soundOn=true,AC=null;
  function ctx(){if(!AC){try{AC=new (window.AudioContext||window.webkitAudioContext)()}catch(e){AC=false}}if(AC&&AC.state==='suspended'){try{AC.resume()}catch(e){}}return AC}
  function blip(c,at,freq,dur,type,vol){var o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.value=freq;
    g.gain.setValueAtTime(0.0001,at);g.gain.exponentialRampToValueAtTime(vol,at+0.004);g.gain.exponentialRampToValueAtTime(0.0001,at+dur);
    o.connect(g);g.connect(c.destination);o.start(at);o.stop(at+dur+0.02)}
  var SPINMS=2800,EXP=3.4;
  function ease(t){return 1-Math.pow(1-t,EXP)}
  function inv(p){return 1-Math.pow(1-p,1/EXP)}
  function sounds(c,total){
    var now=c.currentTime+0.03,step=9,n=Math.floor(total/step),last=-1,k,tt;
    for(k=1;k<=n;k++){tt=inv(k*step/total)*SPINMS/1000;if(tt-last<0.028)continue;last=tt;
      blip(c,now+tt,1300+(k%2)*180,0.035,'square',0.05+0.05*(tt/(SPINMS/1000)))}
    var f=now+SPINMS/1000+0.04;
    [523.25,659.25,783.99,1046.5].forEach(function(fr,i){blip(c,f+i*0.11,fr,0.5,'triangle',0.16);blip(c,f+i*0.11,fr*2,0.3,'sine',0.05)});
    blip(c,f+0.5,1318.5,0.9,'triangle',0.12)}
  function confetti(){
    var box=$('prConf');if(!box||(window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches))return;box.innerHTML='';
    var cols=['#f2b705','#d94f4f','#1f8a70','#0878b8','#8e5bd6','#ffffff'],i,w=box.offsetWidth,h=box.offsetHeight;
    for(i=0;i<110;i++){var e=document.createElement('i'),x=w/2,y=h*0.45,ang=Math.random()*Math.PI*2,sp=140+Math.random()*320,dx=Math.cos(ang)*sp,dy=Math.sin(ang)*sp-120;
      e.style.cssText='left:'+x+'px;top:'+y+'px;background:'+cols[i%cols.length]+';width:'+(6+Math.random()*7)+'px;height:'+(9+Math.random()*9)+'px';box.appendChild(e);
      e.animate([{transform:'translate(0,0) rotate(0)',opacity:1},{transform:'translate('+dx+'px,'+(dy+380)+'px) rotate('+(Math.random()*900-450)+'deg)',opacity:0}],{duration:1800+Math.random()*1000,easing:'cubic-bezier(.15,.6,.4,1)',delay:Math.random()*150,fill:'forwards'})}
    setTimeout(function(){box.innerHTML=''},3200)}
  function spin(){
    if(spinning)return;var r=calcData(S),c=r.cancel;if(!c)return;
    var stage=$('prStage'),reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches;
    try{stage.scrollIntoView({behavior:reduce?'auto':'smooth',block:'center'})}catch(e){}
    spinning=true;spun=false;wheel(r);$('prTop').innerHTML='';$('prRes').innerHTML='<div class="prready">The wheel is spinning...</div>';
    var f=Math.max(0,Math.min(1,c.factor)),mode=S.method==='pro'?'PRO RATA RETURN':'SHORT RATE RETURN',
      target=((360-angleFor(f))%360+360)%360,cur=((rot%360)+360)%360,delta=(target-cur+360)%360,total=360*4+delta,from=rot,disk=$('pwDisk'),g2=$('pwDate'),a2=Math.max(0,Math.min(r.term,c.used))*360/r.term,cur2=((rot2%360)+360)%360,total2=-(360*3+((cur2+a2)%360)),from2=rot2;
    disk.style.transition='none';g2.style.transition='none';clearRead();stage.classList.add('spinning');$('pwBanner').className='pwbanner go';$('pwBanner').textContent='Spinning the wheel...';
    var ac=soundOn?ctx():null;if(ac)sounds(ac,total);
    function done(){rot=from+total;disk.style.transform='rotate('+rot+'deg)';rot2=from2+total2;g2.style.transform='rotate('+rot2+'deg)';readText();stage.classList.remove('spinning');stage.classList.add('won');
      spinning=false;spun=true;$('pwValue').textContent=(f*100).toFixed(2)+'%';
      $('pwBanner').className='pwbanner win';var wb=$('pwBanner');wb.textContent='';var fp=document.createElement('span');fp.className='pwfull';fp.textContent='Full term premium: '+money(num(S.prem));wb.appendChild(fp);var mn=document.createElement('span');mn.className='pwmain';mn.textContent='Return premium: '+money(c.refund)+' ('+(f*100).toFixed(2)+'% of the term premium)';wb.appendChild(mn);
      $('prSpin').disabled=false;$('prSpin2').disabled=false;confetti();calc();
      var res=$('prTop');res.classList.remove('pop');void res.offsetWidth;res.classList.add('pop');
      setTimeout(function(){stage.classList.remove('won')},2600)}
    if(reduce){done();return}
    var t0=null;
    function frame(ts){if(t0===null)t0=ts;var p=Math.min(1,(ts-t0)/SPINMS),e=ease(p);disk.style.transform='rotate('+(from+total*e)+'deg)';g2.style.transform='rotate('+(from2+total2*e)+'deg)';
      if(p<1){if(Math.floor(ts/70)!==Math.floor((ts-16)/70)){var g=Math.random();$('pwValue').textContent=(p<0.9?(g*100).toFixed(2):(f*100+(g-.5)*(1-p)*60).toFixed(2))+'%'}requestAnimationFrame(frame)}else done()}
    requestAnimationFrame(frame)}
  $('prSpin').addEventListener('click',spin);$('prSpin2').addEventListener('click',spin);
  $('prSound').addEventListener('click',function(){soundOn=!soundOn;this.textContent=soundOn?'Sound on':'Sound off';this.setAttribute('aria-pressed',soundOn?'true':'false');if(soundOn)ctx()});
  reset();
})();
