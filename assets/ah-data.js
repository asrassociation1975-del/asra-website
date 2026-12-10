/* A&H Industry Data explorer for signed in ASRA members.
   Data: assets/data/ah-industry-data.json (premiums, claims, loss ratios and market share by product line and company).
   Charts use Chart.js. Downloads load their library only when a member asks for that format. */
(function(){
  'use strict';
  var V='/assets/vendor/';
  var LIBS={chart:V+'chart-4.6.3.min.js',xlsx:V+'xlsx-0.18.5.min.js',jspdf:V+'jspdf-4.2.1.min.js',autotable:V+'jspdf-autotable-5.0.9.min.js',pptx:V+'pptxgen-4.0.1.min.js',docx:V+'docx-9.16.2.min.js'};
  var SOURCE='Figures from insurers’ 2025 Accident and Health Policy Experience Exhibit filings, as compiled by the NAIC. Company detail covers the largest carriers in each product line. Totals include every carrier that filed. Trend figures come from the NAIC report editions for 2009 through 2025: product line and company figures from each year\u2019s own edition, market totals from the newest edition that reports the year.';
  var C={navy:'#0b2f57',blue:'#0878b8',gold:'#f0a81e',teal:'#2a9d8f',plum:'#6a4c93',rust:'#c8553d',gray:'#8a9aa8',sky:'#7fb8dc'};
  var MKT_COLORS={Individual:C.blue,Group:C.navy,Other:C.gold};
  var D=null,charts={},st={m:'All',l:'All',co:'',q:'',metric:'p',sort:'p',dir:-1,shown:25};
  var $=function(id){return document.getElementById(id)};
  var loaded={};
  function load(src){if(loaded[src])return loaded[src];loaded[src]=new Promise(function(ok,no){var s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=function(){delete loaded[src];no(new Error('Could not load '+src))};document.head.appendChild(s)});return loaded[src]}

  /* ---------- formatting ---------- */
  function money(n){var a=Math.abs(n),s=n<0?'-':'';if(a>=1e12)return s+'$'+(a/1e12).toFixed(2)+'T';if(a>=1e9)return s+'$'+(a/1e9).toFixed(1)+'B';if(a>=1e6)return s+'$'+(a/1e6).toFixed(1)+'M';if(a>=1e3)return s+'$'+(a/1e3).toFixed(0)+'K';return s+'$'+Math.round(a)}
  function full(n){return (n<0?'-$':'$')+Math.abs(Math.round(n)).toLocaleString('en-US')}
  function num(n){return Math.round(n).toLocaleString('en-US')}
  function short(n){var a=Math.abs(n);if(a>=1e9)return (n/1e9).toFixed(2)+'B';if(a>=1e6)return (n/1e6).toFixed(1)+'M';if(a>=1e3)return (n/1e3).toFixed(0)+'K';return String(Math.round(n))}
  function pct(n){return (isFinite(n)?n.toFixed(1):'0.0')+'%'}
  function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}

  /* ---------- data shaping ---------- */
  function selLines(){return D.lines.filter(function(x){return (st.m==='All'||x.m===st.m)&&(st.l==='All'||x.l===st.l)})}
  function totals(lines){var p=0,cl=0,pol=0,lv=0;lines.forEach(function(x){p+=x.t[0];cl+=x.t[0]*x.t[1]/100;pol+=x.t[2];lv+=x.t[3]});return{p:p,c:cl,lr:p?cl/p*100:0,pol:pol,lv:lv}}
  function companies(lines,tot){
    var map={};
    lines.forEach(function(x){x.r.forEach(function(r){
      var k=r[1],o=map[k]||(map[k]={naic:r[0],name:r[1],p:0,c:0,pol:0,lv:0,lines:[]});
      o.p+=r[2];o.c+=r[2]*r[3]/100;o.pol+=r[4];o.lv+=r[5];o.lines.push({m:x.m,l:x.l,p:r[2],lr:r[3],pol:r[4],lv:r[5],share:x.t[0]?r[2]/x.t[0]*100:0,rank:x.r.indexOf(r)+1})})});
    return Object.keys(map).map(function(k){var o=map[k];o.lr=o.p?o.c/o.p*100:0;o.share=tot.p?o.p/tot.p*100:0;o.n=o.lines.length;return o});
  }
  /* Product lines in order of relevance to ASRA members (special risk first), in three groups. Any line not listed falls to the end of the last group. */
  var LINE_GROUPS=[['ASRA core',['Accident only or AD&D','Stop loss or excess loss','Specified or named disease','Other medical (non comprehensive)','Limited benefit','Student','Short term medical']],
    ['Related supplemental and benefits lines',['Disability income short term','Disability income long term','Other individual business','Other group care','Dental','Vision','Credit','Long term care']],
    ['Major medical and government programs',['Comprehensive major medical','Medicare supplement (Medigap)','Medicare Part D stand alone','Federal employee health benefit plans','TRICARE','Medicare','Medicaid',"Children's health insurance program"]]];
  var LINE_RANK={};LINE_GROUPS.forEach(function(g){g[1].forEach(function(l){LINE_RANK[l]=Object.keys(LINE_RANK).length})});
  function lineRank(l){return l in LINE_RANK?LINE_RANK[l]:999}
  var MKT_RANK={Group:0,Individual:1,Other:2};
  function lineNames(){var s={};D.lines.forEach(function(x){if(st.m==='All'||x.m===st.m)s[x.l]=1});return Object.keys(s).sort(function(a,b){return lineRank(a)-lineRank(b)||a.localeCompare(b)})}
  function byLine(lines){var m={};lines.forEach(function(x){var o=m[x.l]||(m[x.l]={l:x.l,p:0,c:0,lv:0});o.p+=x.t[0];o.c+=x.t[0]*x.t[1]/100;o.lv+=x.t[3]});return Object.keys(m).map(function(k){var o=m[k];o.lr=o.p?o.c/o.p*100:0;return o}).sort(function(a,b){return b.p-a.p})}
  function byMarket(lines){var m={};lines.forEach(function(x){m[x.m]=(m[x.m]||0)+x.t[0]});return m}
  function describe(){var a=[];a.push(st.m==='All'?'All markets':st.m+' market');a.push(st.l==='All'?'all product lines':st.l);if(st.co)a.push(st.co);if(st.q&&!st.co)a.push('companies matching “'+st.q+'”');return a.join(', ')}
  var METRIC={p:'Earned premium',lr:'Loss ratio',lv:'Covered lives',pol:'Policies or certificates',c:'Claims and reserve change'};

  /* ---------- UI ---------- */
  function setChips(){[].forEach.call(document.querySelectorAll('#ahdMkt .ahd-chip'),function(b){b.setAttribute('aria-pressed',b.dataset.m===st.m?'true':'false')})}
  function fillLines(){var sel=$('ahdLine'),names=lineNames();if(st.l!=='All'&&names.indexOf(st.l)<0)st.l='All';
    function opt(n){return '<option'+(n===st.l?' selected':'')+'>'+esc(n)+'</option>'}
    var h='<option value="All">All product lines</option>',used={};
    LINE_GROUPS.forEach(function(g,i){var inG=names.filter(function(n){return g[1].indexOf(n)>-1||(i===LINE_GROUPS.length-1&&!(n in LINE_RANK))});inG.forEach(function(n){used[n]=1});if(inG.length)h+='<optgroup label="'+esc(g[0])+'">'+inG.map(opt).join('')+'</optgroup>'});
    sel.innerHTML=h}
  function fillCos(){var s={};D.lines.forEach(function(x){x.r.forEach(function(r){s[r[1]]=1})});$('ahdCoList').innerHTML=Object.keys(s).sort().map(function(n){return '<option value="'+esc(n)+'">'}).join('')}

  function curCo(){return st.co?st._cos.filter(function(c){return c.name===st.co})[0]||null:null}
  function render(){
    setChips();fillLines();
    var lines=selLines(),tot=totals(lines),cos=companies(lines,tot);
    var list=cos;
    if(st.co)list=cos.filter(function(o){return o.name===st.co});
    else if(st.q){var q=st.q.toLowerCase();list=cos.filter(function(o){return o.name.toLowerCase().indexOf(q)>-1||String(o.naic)===st.q.trim()})}
    st._lines=lines;st._tot=tot;st._cos=cos;st._list=list;
    var o=curCo(),miss=!!st.co&&!o;
    $('ahdSum').textContent='Showing '+describe()+'. '+(o?o.name+' is listed in '+o.n+' product line '+(o.n===1?'table':'tables')+' for this selection.':miss?'':cos.length+' companies listed across '+lines.length+' product line '+(lines.length===1?'table':'tables')+'.');
    kpis(tot,lines,o,miss);
    profile(o,miss);
    drawCharts(lines,tot,list,o,miss);
    $('ahdTbl').closest('section').hidden=!!st.co;
    if(!st.co)table(list);
  }
  function kpis(t,lines,o,miss){
    var k;
    if(miss)k=[];
    else if(o)k=[['Earned premium',money(o.p),full(o.p)],['Claims and reserve change',money(o.c),full(o.c)],['Loss ratio',pct(o.lr),'Claims plus the change in contract reserves, divided by earned premium'],['Share of selection',pct(o.share),'Of '+money(t.p)+' earned in this selection'],['Covered lives',short(o.lv),num(o.lv)+(o.n>1?' (added across lines)':'')]];
    else k=[['Earned premium',money(t.p),full(t.p)],['Claims and reserve change',money(t.c),full(t.c)],['Loss ratio',pct(t.lr),'Claims plus the change in contract reserves, divided by earned premium'],['Covered lives',short(t.lv),num(t.lv)+(lines.length>1?' (added across lines)':'')],['Policies or certificates',short(t.pol),num(t.pol)]];
    $('ahdKpis').hidden=!k.length;
    $('ahdKpis').innerHTML=k.map(function(x){return '<div class="ahd-kpi"><span>'+x[0]+'</span><b>'+x[1]+'</b><small>'+esc(x[2])+'</small></div>'}).join('');
  }
  function profile(o,miss){
    var box=$('ahdProf');if(!st.co){box.hidden=true;box.innerHTML='';return}
    box.hidden=false;
    if(miss){box.innerHTML='<button type="button" class="ahd-reset ahd-x" id="ahdProfX">Clear company</button><h2>'+esc(st.co)+'</h2><p>This company is not listed in the current market and product line. Try All markets and All product lines.</p>';$('ahdProfX').onclick=function(){setCo('')};return}
    var rows=o.lines.slice().sort(function(a,b){return b.p-a.p});
    box.innerHTML='<button type="button" class="ahd-reset ahd-x" id="ahdProfX">Clear company</button><h2>'+esc(o.name)+'</h2><p class="ahd-note">NAIC group or company code '+o.naic+'. Rank and share are within each product line.</p>'+
      '<div class="ahd-tw"><table class="ahd-t"><thead><tr><th>Market</th><th>Product line</th><th>Rank</th><th>Earned premium</th><th>Loss ratio</th><th>Share of line</th><th>Covered lives</th></tr></thead><tbody>'+
      rows.map(function(r){return '<tr><td>'+r.m+'</td><td>'+esc(r.l)+'</td><td>'+r.rank+'</td><td>'+full(r.p)+'</td><td'+(r.lr>100?' class="ahd-hi"':'')+'>'+pct(r.lr)+'</td><td>'+pct(r.share)+'</td><td>'+num(r.lv)+'</td></tr>'}).join('')+'</tbody></table></div>';
    $('ahdProfX').onclick=function(){setCo('')};
  }


  /* ---------- history ---------- */
  var H=null,Hload=null;
  function loadHist(){if(!Hload)Hload=fetch('/assets/data/ah-industry-history.json?v=2025e').then(function(r){if(!r.ok)throw new Error('history');return r.json()}).then(function(j){H=j;return j});return Hload}
  /* one point per year: {y,p,lr,k,n}. p is null when the year has no figure for this selection.
     k and n: for a company, how many of the selected product lines list it that year, out of how many lines it appears in at all. */
  function history(lines,o){
    if(!H)return null;
    var n=H.y1-H.y0+1,out=[],i,src;
    function pt(a,i){var v=a&&a[i];return v&&v[0]!=null?v:null}
    if(!o&&st.l==='All'){src=[H.mkt[st.m==='All'?'All markets':st.m]]}
    else if(!o){src=lines.map(function(x){return H.line[x.m+'|'+x.l]})}
    else{src=lines.map(function(x){var c=H.co[x.m+'|'+x.l];return c&&c[o.naic]}).filter(Boolean)}
    for(i=0;i<n;i++){var p=0,cl=0,k=0,all=true;
      src.forEach(function(a){var v=pt(a,i);if(v){k++;p+=v[0];cl+=v[0]*(v[1]==null?0:v[1])/100}else all=false});
      /* a product line or market year counts only when every selected line reported; a company year counts when any selected line lists it */
      var ok=o?k>0:(k>0&&all);
      out.push({y:H.y0+i,p:ok?p:null,lr:ok&&p?cl/p*100:null,k:k,n:src.length})}
    while(out.length&&out[0].p==null)out.shift();
    while(out.length&&out[out.length-1].p==null)out.pop();
    return out;
  }
  function trendSubject(o){var a=[];a.push(st.m==='All'?'all markets':st.m.toLowerCase()+' market');if(st.l!=='All')a.push(st.l.charAt(0).toLowerCase()+st.l.slice(1));if(o)return o.name+', '+a.join(', ');return a.join(', ')}
  /* dashed line where the NAIC revised the exhibit (2021 data) */
  var breakLine={id:'ahdBreak',afterDatasetsDraw:function(c){var o=c.options.plugins.ahdBreak;if(!o||o.at==null)return;var x=c.scales.x,i=o.at,px=(x.getPixelForValue(i-1)+x.getPixelForValue(i))/2,a=c.chartArea,g=c.ctx;g.save();g.strokeStyle='#c8553d';g.setLineDash([5,4]);g.lineWidth=1.5;g.beginPath();g.moveTo(px,a.top);g.lineTo(px,a.bottom);g.stroke();g.setLineDash([]);g.fillStyle='#c8553d';g.font="600 11px 'PT Sans',sans-serif";g.textAlign='right';g.fillText('Exhibit revised',px-4,a.top+12);g.restore();if(o.blank){var bx=x.getPixelForValue(i),cy=(a.top+a.bottom)/2;g.save();g.translate(bx,cy);g.rotate(-Math.PI/2);g.textAlign='center';g.textBaseline='middle';g.fillStyle='#8a5a00';g.font="700 12px 'PT Sans',sans-serif";g.fillText('2021: COVID year, data left out',0,0);g.restore()}}};
  function drawTrend(lines,o,miss){
    var h=miss?[]:history(lines,o);
    if(h===null){card('cTrend',true);$('ahdTrendT').textContent='Trend over time';$('ahdTrendN').textContent='Loading the history.';loadHist().then(function(){render()}).catch(function(){$('ahdTrendN').textContent='The history could not be loaded. Refresh the page to try again.'});return}
    var span=st.span||0;if(span&&h.length>span)h=h.slice(h.length-span);
    var has=h.filter(function(x){return x.p!=null});
    [].forEach.call(document.querySelectorAll('#ahdSpan button'),function(b){b.setAttribute('aria-pressed',String((+b.dataset.s||0)===span))});
    if(!card('cTrend',has.length>1)){st._hist=null;return}
    $('ahdTrendT').textContent='Trend over time, '+trendSubject(o);
    var notes=['Earned premium and loss ratio, '+h[0].y+' to '+h[h.length-1].y+'.'];
    var gaps=h.filter(function(x){return x.p==null}).map(function(x){return x.y});
    if(gaps.indexOf(2021)>-1){notes.push('2021 is blank for product lines and companies. In the 2021 edition, dozens of carriers\u2019 product line figures fell 90 percent or more and returned to normal in 2022, matching the NAIC\u2019s warning about filings under the exhibit it revised that year, so those figures are left out. 2020 and 2021 were also the COVID pandemic years, when travel and routine medical care fell sharply, so results for those years may not reflect a normal market.');gaps=gaps.filter(function(y){return y!==2021})}
    if(gaps.length)notes.push('No figure for '+gaps.join(', ')+(o?' because the company was not among the carriers the NAIC listed for these lines that year.':'.'));
    if(o&&lines.length>1&&has.some(function(x){return x.k<x.n}))notes.push('Some years count fewer product lines than others, because the NAIC lists only the largest carriers in each line. Hover over a year to see how many lines it includes.');
    if(!o&&st.l==='All'&&st.m==='All')notes.push('All markets is individual, group and other business added together the same way every year.');
    var y21=-1;h.forEach(function(x,i){if(x.y===2021)y21=i});
    if(y21>0){if(h[y21].p!=null)notes.push('The NAIC revised the exhibit for 2021 data and cautions that 2021 and later may not compare closely with earlier years. Market totals for 2021 come from later editions.');
      if(st.l==='All'||st.l==='Limited benefit')notes.push('Vision became its own product line in 2021; before that, the NAIC definitions placed vision only policies under limited benefit.')}
    if(st.l==='Vision')notes.push('The NAIC first reported vision as its own product line for 2021 data.');
    if(!o&&st.l==='All'&&h[0].y<2009)notes.push('Years before 2009 come from the five year summary in the 2009 edition; the NAIC notes that 2006 to 2008 filings had more reporting anomalies.');
    $('ahdTrendN').textContent=notes.join(' ');
    var big=Math.max.apply(null,has.map(function(x){return x.p}))>=1e9,dv=big?1e9:1e6,u=big?'B':'M';
    var lrs=has.map(function(x){return x.lr}),lo=Math.floor(Math.min.apply(null,lrs)/5)*5-5,hi=Math.ceil(Math.max.apply(null,lrs)/5)*5+5;
    mk('cTrend',{type:'bar',plugins:[breakLine],data:{labels:h.map(function(x){return x.y}),datasets:[{type:'bar',label:'Earned premium',data:h.map(function(x){return x.p==null?null:x.p/dv}),backgroundColor:C.blue,borderRadius:4,yAxisID:'y',order:2},{type:'line',label:'Loss ratio',data:h.map(function(x){return x.lr==null?null:+x.lr.toFixed(1)}),borderColor:C.gold,backgroundColor:C.gold,tension:.3,pointRadius:h.length>12?3:4,spanGaps:false,yAxisID:'y2',order:1}]},
      options:{plugins:{ahdBreak:{at:y21>0?y21:null,blank:y21>0&&h[y21].p==null},tooltip:{callbacks:{label:function(c){return c.dataset.yAxisID==='y2'?' Loss ratio '+pct(c.raw):' Earned premium $'+c.raw.toFixed(c.raw>=100?0:1)+u},footer:function(it){var x=h[it[0].dataIndex];return o&&x.n>1?'Listed in '+x.k+' of '+x.n+' product lines this year':''}}}},scales:{x:{ticks:{autoSkip:true,maxRotation:0}},y:{title:{display:true,text:'Earned premium ($ '+(big?'billions':'millions')+')'},beginAtZero:true},y2:{position:'right',title:{display:true,text:'Loss ratio %'},grid:{display:false},min:Math.max(lo,-50),max:Math.min(hi,400)}}}});
    st._hist=h;st._histNote=notes.join(' ');
  }
  /* ---------- charts ---------- */
  /* Every chart follows the filters. A chart that would show a single bar or slice, or data the filters leave out, is hidden rather than shown with unrelated figures. */
  function logTick(v){var l=Math.log10(v);return Math.abs(l-Math.round(l))<1e-9?(v>=1?v.toLocaleString('en-US'):String(+v.toPrecision(1))):''}
  var white={id:'ahdWhite',beforeDraw:function(c){var x=c.ctx;x.save();x.globalCompositeOperation='destination-over';x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.restore()}};
  function mk(id,cfg){if(charts[id])charts[id].destroy();cfg.plugins=(cfg.plugins||[]).concat([white]);cfg.options=Object.assign({responsive:true,maintainAspectRatio:false,animation:{duration:350}},cfg.options||{});charts[id]=new Chart($(id),cfg);return charts[id]}
  function card(id,show){var s=$(id).closest('section');s.hidden=!show;if(!show&&charts[id]){charts[id].destroy();delete charts[id]}return show}
  function layout(){var run=[],cards=[].slice.call(document.querySelectorAll('.ahd-grid > .ahd-card'));
    cards.forEach(function(c){c.classList.remove('solo')});
    function flush(){if(run.length%2)run[run.length-1].classList.add('solo');run=[]}
    cards.forEach(function(c){if(c.hidden)return;if(c.classList.contains('wide'))flush();else run.push(c)});flush();
    document.querySelector('.ahd-grid').hidden=!cards.some(function(c){return !c.hidden})}
  function groupBy(rows,key){var m={};rows.forEach(function(r){var o=m[r[key]]||(m[r[key]]={k:r[key],p:0,c:0});o.p+=r.p;o.c+=r.c});return Object.keys(m).map(function(k){var o=m[k];o.lr=o.p?o.c/o.p*100:0;return o}).sort(function(a,b){return b.p-a.p})}
  function drawCharts(lines,tot,list,o,miss){
    Chart.defaults.font.family="'PT Sans',system-ui,sans-serif";Chart.defaults.color='#3b4a57';
    var who=o?o.name+', ':'';
    /* rows to chart: the company's lines when one is chosen, otherwise every product line table in the selection */
    var rows=miss?[]:o?o.lines.map(function(r){return {m:r.m,l:r.l,p:r.p,c:r.p*r.lr/100}}):lines.map(function(x){return {m:x.m,l:x.l,p:x.t[0],c:x.t[0]*x.t[1]/100}});
    var bl=groupBy(rows,'l'),bm=groupBy(rows,'m');

    /* trend over time: follows every filter. Market totals reach back to 2006; product line and company history starts with the 2009 edition. */
    drawTrend(lines,o,miss);

    /* market mix: only when every market is in view and more than one has premium */
    if(card('cMix',st.m==='All'&&bm.length>1)){
      $('cMixT').textContent=(o?o.name+' premium by market, ':'Premium by market, ')+(st.l==='All'?'all product lines':st.l);
      var ms=bm.reduce(function(a,x){return a+x.p},0);
      mk('cMix',{type:'doughnut',data:{labels:bm.map(function(x){return x.k}),datasets:[{data:bm.map(function(x){return x.p}),backgroundColor:bm.map(function(x){return MKT_COLORS[x.k]}),borderColor:'#fff',borderWidth:2}]},options:{cutout:'58%',plugins:{legend:{position:'bottom'},tooltip:{callbacks:{label:function(c){return ' '+c.label+': '+money(c.raw)+' ('+pct(c.raw/ms*100)+')'}}}}}});
    }

    /* premium by product line: only the lines in the selection, and only when there is more than one */
    if(card('cLines',bl.length>1)){
      var big=bl[0].p>=1e9,dv=big?1e9:1e6,unit=big?'billions':'millions';
      $('cLinesT').textContent=o?o.name+' earned premium by product line':'Earned premium by product line';
      $('cLinesBox').style.height=Math.max(260,bl.length*24+70)+'px';
      mk('cLines',{type:'bar',data:{labels:bl.map(function(x){return x.k}),datasets:[{label:'Earned premium',data:bl.map(function(x){return Math.max(x.p/dv,1e-3)}),backgroundColor:C.navy,borderRadius:4}]},
        options:{indexAxis:'y',onClick:function(e,els){if(els.length){st.l=bl[els[0].index].k;st.shown=25;$('ahdLine').value=st.l;render()}},onHover:function(e,els){e.native.target.style.cursor=els.length?'pointer':'default'},plugins:{legend:{display:false},tooltip:{callbacks:{label:function(c){var x=bl[c.dataIndex];return ' '+money(x.p)+' earned, loss ratio '+pct(x.lr)}}}},scales:{x:{type:'logarithmic',ticks:{callback:logTick},title:{display:true,text:'Earned premium ($ '+unit+', log scale)'}},y:{ticks:{autoSkip:false,font:{size:11}}}}}});
    }

    /* company charts: the companies in view; hidden once a single company is chosen */
    var key=st.metric,top=list.filter(function(x){return key!=='lr'||x.p>=1e6}).sort(function(a,b){return b[key]-a[key]}).slice(0,10);
    if(card('cTop',!st.co&&top.length>1)){
      $('cTopT').textContent='Top '+top.length+' companies by '+METRIC[key].toLowerCase()+(key==='lr'?' (at least $1M earned)':'');
      mk('cTop',{type:'bar',data:{labels:top.map(function(x){return x.name}),datasets:[{label:METRIC[key],data:top.map(function(x){return key==='p'||key==='c'?x[key]/1e6:x[key]}),backgroundColor:C.teal,borderRadius:4}]},
        options:{indexAxis:'y',onClick:function(e,els){if(els.length)setCo(top[els[0].index].name)},onHover:function(e,els){e.native.target.style.cursor=els.length?'pointer':'default'},plugins:{legend:{display:false},tooltip:{callbacks:{label:function(c){var x=top[c.dataIndex];return ' '+money(x.p)+' earned, loss ratio '+pct(x.lr)+', '+short(x.lv)+' lives'}}}},scales:{x:{title:{display:true,text:key==='p'||key==='c'?METRIC[key]+' ($ millions)':key==='lr'?'Loss ratio %':METRIC[key]}},y:{ticks:{autoSkip:false,font:{size:11}}}}}});
    }
    var sc=list.filter(function(x){return x.p>=1e6}).sort(function(a,b){return b.p-a.p}).slice(0,60);
    if(card('cScat',!st.co&&sc.length>1)){
      mk('cScat',{type:'bubble',data:{datasets:[{label:'Companies',data:sc.map(function(x){return{x:x.p/1e6,y:Math.max(-50,Math.min(250,x.lr)),r:Math.max(3,Math.min(18,Math.sqrt(x.lv)/120)),o:x}}),backgroundColor:'rgba(8,120,184,.45)',borderColor:C.blue}]},
        options:{onClick:function(e,els){if(els.length)setCo(sc[els[0].index].name)},onHover:function(e,els){e.native.target.style.cursor=els.length?'pointer':'default'},plugins:{legend:{display:false},tooltip:{callbacks:{label:function(c){var x=c.raw.o;return ' '+x.name+': '+money(x.p)+', loss ratio '+pct(x.lr)}}}},scales:{x:{type:'logarithmic',ticks:{callback:logTick},title:{display:true,text:'Earned premium ($ millions, log scale)'}},y:{title:{display:true,text:'Loss ratio % (shown between -50 and 250)'}}}}});
    }

    /* loss ratio by product line: same lines as above, only when there is more than one */
    var lrl=bl.slice(0,24);
    if(card('cLR',lrl.length>1)){
      $('cLRT').textContent=o?o.name+' loss ratio by product line':'Loss ratio by product line';
      mk('cLR',{type:'bar',data:{labels:lrl.map(function(x){return x.k}),datasets:[{label:'Loss ratio',data:lrl.map(function(x){return +x.lr.toFixed(1)}),backgroundColor:lrl.map(function(x){return x.lr>100?C.rust:x.lr>85?C.gold:C.teal}),borderRadius:4}]},
        options:{plugins:{legend:{display:false},tooltip:{callbacks:{label:function(c){return ' Loss ratio '+pct(c.raw)}}}},scales:{y:{title:{display:true,text:'Loss ratio %'},beginAtZero:true},x:{ticks:{autoSkip:false,maxRotation:60,minRotation:35,font:{size:10}}}}}});
    }
    layout();
  }

  /* ---------- table ---------- */
  var COLS=[['#','i'],['Company','name'],['Code','naic'],['Lines','n'],['Earned premium','p'],['Claims and reserve change','c'],['Loss ratio','lr'],['Policies','pol'],['Covered lives','lv'],['Share','share']];
  function sorted(list){var k=st.sort,d=st.dir;return list.slice().sort(function(a,b){var x=a[k],y=b[k];if(typeof x==='string')return d*x.localeCompare(y);return d*(x-y)})}
  function table(list){
    var rows=sorted(list),n=Math.min(st.shown,rows.length);
    $('ahdTblT').textContent='Companies ('+rows.length+')';
    var h='<thead><tr>'+COLS.map(function(c){var s=c[1]===st.sort?(st.dir<0?'descending':'ascending'):'none';return '<th scope="col" data-k="'+c[1]+'" aria-sort="'+s+'" tabindex="0">'+c[0]+'</th>'}).join('')+'</tr></thead><tbody>';
    for(var i=0;i<n;i++){var o=rows[i];h+='<tr><td>'+(i+1)+'</td><td><a class="ahd-co" data-co="'+esc(o.name)+'">'+esc(o.name)+'</a></td><td>'+o.naic+'</td><td>'+o.n+'</td><td>'+full(o.p)+'</td><td>'+full(o.c)+'</td><td'+(o.lr>100?' class="ahd-hi"':'')+'>'+pct(o.lr)+'</td><td>'+num(o.pol)+'</td><td>'+num(o.lv)+'</td><td>'+pct(o.share)+'</td></tr>'}
    if(!rows.length)h+='<tr><td colspan="10" style="text-align:center">No companies match. Clear the company box or widen the filters.</td></tr>';
    $('ahdTbl').innerHTML=h+'</tbody>';
    $('ahdMore').hidden=n>=rows.length;
  }
  function setCo(name){st.co=name;$('ahdCo').value=name;st.q='';st.shown=25;render();if(name)$('ahdProf').scrollIntoView({behavior:'smooth',block:'start'})}

  /* ---------- downloads ---------- */
  function busy(t){var b=$('ahdBusy');if(!t){b.hidden=true;[].forEach.call(document.querySelectorAll('.ahd-dl button'),function(x){x.disabled=false});return}b.textContent=t;b.hidden=false;[].forEach.call(document.querySelectorAll('.ahd-dl button'),function(x){x.disabled=true})}
  function fname(ext){var p=['ASRA A&H Industry Data 2025',st.m==='All'?'All markets':st.m,st.l==='All'?'All product lines':st.l];if(st.co)p.push(st.co);return p.join(' ').replace(/[\\/:*?"<>|]/g,' ').replace(/\s+/g,' ').trim()+'.'+ext}
  function save(blob,name){var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove()},1500)}
  function imgs(jpg){return ['cTrend','cMix','cLines','cTop','cScat','cLR'].filter(function(id){return charts[id]&&!$(id).closest('section').hidden}).map(function(id){var c=charts[id];return {t:$(id).closest('section').querySelector('h2').textContent,src:jpg?c.toBase64Image('image/jpeg',.85):c.toBase64Image('image/png',1),w:c.width,h:c.height}})}
  function kpiRows(){var t=st._tot,o=curCo();if(o)return [[o.name+' earned premium',full(o.p)],[o.name+' claims and reserve change',full(o.c)],[o.name+' loss ratio',pct(o.lr)],[o.name+' share of selection',pct(o.share)],[o.name+' covered lives',num(o.lv)],['Selection earned premium',full(t.p)],['Selection loss ratio',pct(t.lr)]];return [['Earned premium',full(t.p)],['Claims and reserve change',full(t.c)],['Loss ratio',pct(t.lr)],['Covered lives',num(t.lv)],['Policies or certificates',num(t.pol)]]}
  function topRows(n){return sorted(st._list).slice(0,n).map(function(o,i){return [i+1,o.name,o.naic,o.n,full(o.p),pct(o.lr),num(o.lv),pct(o.share)]})}
  var TOPHEAD=['#','Company','Code','Lines','Earned premium','Loss ratio','Covered lives','Share'];
  var today=new Date().toLocaleDateString('en-US',{year:'numeric',month:'long',day:'numeric'});

  function toExcel(){busy('Building the Excel file');return load(LIBS.xlsx).then(function(){
    var wb=XLSX.utils.book_new();
    var s1=[['ASRA A&H Industry Data, 2025'],['Selection',describe()],['Created',today],[],['Measure','Value']].concat(kpiRows()).concat([[],['Source',SOURCE]]);
    XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(s1),'Summary');
    var co=[['Company','Code','Product lines','Earned premium','Claims and reserve change','Loss ratio %','Policies or certificates','Covered lives','Share of selection %']].concat(sorted(st._list).map(function(o){return [o.name,o.naic,o.n,Math.round(o.p),Math.round(o.c),+o.lr.toFixed(2),o.pol,o.lv,+o.share.toFixed(2)]}));
    var w2=XLSX.utils.aoa_to_sheet(co);w2['!cols']=[{wch:42},{wch:8},{wch:8},{wch:16},{wch:16},{wch:10},{wch:14},{wch:14},{wch:12}];XLSX.utils.book_append_sheet(wb,w2,'Companies');
    var det=[['Market','Product line','Rank in line','Company','Code','Earned premium','Loss ratio %','Policies or certificates','Covered lives','Share of line %']];
    st._list.forEach(function(o){o.lines.forEach(function(r){det.push([r.m,r.l,r.rank,o.name,o.naic,r.p,r.lr,r.pol,r.lv,+r.share.toFixed(2)])})});
    det=[det[0]].concat(det.slice(1).sort(function(a,b){return a[0].localeCompare(b[0])||a[1].localeCompare(b[1])||a[2]-b[2]}));
    var w3=XLSX.utils.aoa_to_sheet(det);w3['!cols']=[{wch:11},{wch:34},{wch:8},{wch:42},{wch:8},{wch:16},{wch:10},{wch:14},{wch:14},{wch:10}];XLSX.utils.book_append_sheet(wb,w3,'Company by line');
    var ln=[['Market','Product line','Earned premium','Claims and reserve change','Loss ratio %','Policies or certificates','Covered lives','Companies listed']].concat(st._lines.slice().sort(function(a,b){return lineRank(a.l)-lineRank(b.l)||MKT_RANK[a.m]-MKT_RANK[b.m]}).map(function(x){return [x.m,x.l,x.t[0],Math.round(x.t[0]*x.t[1]/100),x.t[1],x.t[2],x.t[3],x.r.length]}));
    var w4=XLSX.utils.aoa_to_sheet(ln);w4['!cols']=[{wch:11},{wch:34},{wch:16},{wch:16},{wch:10},{wch:14},{wch:14},{wch:10}];XLSX.utils.book_append_sheet(wb,w4,'Product lines');
    if(st._hist&&st._hist.length){var co1=curCo(),tr=[['Trend over time, '+trendSubject(co1)],[st._histNote.replace('Hover over a year to see how many lines it includes.','The last column shows how many lines each year includes.')],[],['Year','Earned premium','Loss ratio %'].concat(co1?['Product lines listing the company']:[])].concat(st._hist.map(function(x){return [x.y,x.p==null?'No figure':Math.round(x.p),x.lr==null?'':+x.lr.toFixed(2)].concat(co1?[x.k+' of '+x.n]:[])}));
    var w5=XLSX.utils.aoa_to_sheet(tr);w5['!cols']=[{wch:10},{wch:18},{wch:12},{wch:16}];XLSX.utils.book_append_sheet(wb,w5,'Trend over time')}
    XLSX.writeFile(wb,fname('xlsx'));
  })}
  function toPdf(){busy('Building the PDF');return load(LIBS.jspdf).then(function(){return load(LIBS.autotable)}).then(function(){
    var J=window.jspdf.jsPDF,doc=new J({orientation:'landscape',unit:'pt',format:'letter'}),W=doc.internal.pageSize.getWidth(),H=doc.internal.pageSize.getHeight(),m=40;
    doc.setFillColor(11,47,87);doc.rect(0,0,W,70,'F');doc.setTextColor(255);doc.setFontSize(20);doc.text('ASRA A&H Industry Data, 2025',m,44);doc.setFontSize(10);doc.text(describe()+'  |  Created '+today,m,62);
    doc.setTextColor(22,32,42);
    doc.autoTable({startY:88,head:[['Measure','Value']],body:kpiRows(),theme:'grid',headStyles:{fillColor:[8,120,184]},margin:{left:m},tableWidth:300,styles:{fontSize:10}});
    var im=imgs(true),y=doc.lastAutoTable.finalY+20,cw=(W-m*2-20)/2;
    im.forEach(function(g,i){var hh=cw*g.h/g.w;if(hh>220)hh=220;var ww=hh*g.w/g.h;if(y+hh+20>H-30){doc.addPage();y=m}var x=i%2===0||ww>cw?m:m+cw+20;doc.setFontSize(11);doc.text(g.t,x,y);doc.addImage(g.src,'JPEG',x,y+6,ww,hh);if(i%2===1||ww>cw)y+=hh+30;else if(i===im.length-1)y+=hh+30});
    doc.addPage();doc.setFontSize(13);doc.text('Companies, '+describe(),m,m);
    doc.autoTable({startY:m+12,head:[TOPHEAD],body:topRows(200),theme:'striped',headStyles:{fillColor:[11,47,87]},styles:{fontSize:8},margin:{left:m,right:m}});
    var n=doc.getNumberOfPages();for(var p=1;p<=n;p++){doc.setPage(p);doc.setFontSize(7.5);doc.setTextColor(90);doc.text(doc.splitTextToSize(SOURCE,W-m*2),m,H-22)}
    doc.save(fname('pdf'));
  })}
  function toPpt(){busy('Building the PowerPoint');return load(LIBS.pptx).then(function(){
    var P=new PptxGenJS();P.layout='LAYOUT_WIDE';var foot={x:.4,y:7.05,w:12.5,h:.35,fontSize:8,color:'5A6A78'};
    var s=P.addSlide();s.background={color:'0B2F57'};s.addText('ASRA A&H Industry Data, 2025',{x:.6,y:2.3,w:12,h:1,fontSize:36,bold:true,color:'FFFFFF',fontFace:'Arial'});s.addText(describe(),{x:.6,y:3.3,w:12,h:.6,fontSize:18,color:'E3F1F9'});s.addText('Created '+today,{x:.6,y:3.9,w:12,h:.5,fontSize:14,color:'CFE3F3'});s.addText(SOURCE,Object.assign({},foot,{color:'CFE3F3'}));
    s=P.addSlide();s.addText('Key figures',{x:.5,y:.3,w:12,h:.6,fontSize:26,bold:true,color:'0B2F57'});
    kpiRows().slice(0,6).forEach(function(k,i){var x=.5+(i%3)*4.2,y=1.3+Math.floor(i/3)*2.2;s.addShape(P.ShapeType.roundRect,{x:x,y:y,w:3.9,h:1.8,fill:{color:'F1F7FB'},line:{color:'D3E2EC'},rectRadius:.1});s.addText(k[0],{x:x+.2,y:y+.15,w:3.5,h:.4,fontSize:13,color:'52606C',bold:true});s.addText(k[1],{x:x+.2,y:y+.65,w:3.5,h:.8,fontSize:24,bold:true,color:'0B2F57'})});
    s.addText(SOURCE,foot);
    imgs().forEach(function(g){var sl=P.addSlide();sl.addText(g.t,{x:.5,y:.3,w:12,h:.6,fontSize:22,bold:true,color:'0B2F57'});var maxW=12.3,maxH=5.9,w=maxW,h=w*g.h/g.w;if(h>maxH){h=maxH;w=h*g.w/g.h}sl.addImage({data:g.src,x:(13.33-w)/2,y:1.0,w:w,h:h});sl.addText(SOURCE,foot)});
    var rows=topRows(30);for(var i=0;i<rows.length;i+=15){var sl=P.addSlide();sl.addText('Companies'+(i?' (continued)':''),{x:.5,y:.3,w:12,h:.6,fontSize:22,bold:true,color:'0B2F57'});
      sl.addTable([TOPHEAD.map(function(h){return {text:h,options:{bold:true,color:'FFFFFF',fill:{color:'0B2F57'}}}})].concat(rows.slice(i,i+15).map(function(r){return r.map(String)})),{x:.4,y:1.0,w:12.5,fontSize:10,border:{type:'solid',color:'D3E2EC',pt:.5},colW:[.5,4.2,.9,.7,2,1.3,1.6,1.3]});sl.addText(SOURCE,foot)}
    if(!rows.length){var e=P.addSlide();e.addText('No companies match this selection.',{x:.5,y:3,w:12,h:1,fontSize:20})}
    return P.writeFile({fileName:fname('pptx')});
  })}
  function toWord(){busy('Building the Word file');return load(LIBS.docx).then(function(){
    var X=window.docx,im=imgs();
    function b64(src){var s=atob(src.split(',')[1]),a=new Uint8Array(s.length);for(var i=0;i<s.length;i++)a[i]=s.charCodeAt(i);return a}
    function cell(t,head,w){return new X.TableCell({width:{size:w,type:X.WidthType.DXA},shading:head?{fill:'0B2F57',type:X.ShadingType.CLEAR,color:'auto'}:undefined,margins:{top:60,bottom:60,left:90,right:90},children:[new X.Paragraph({children:[new X.TextRun({text:String(t),bold:!!head,color:head?'FFFFFF':undefined,size:18})]})]})}
    function tbl(head,rows,ws){var tot=ws.reduce(function(a,b){return a+b},0);return new X.Table({width:{size:tot,type:X.WidthType.DXA},columnWidths:ws,rows:[new X.TableRow({tableHeader:true,children:head.map(function(h,i){return cell(h,true,ws[i])})})].concat(rows.map(function(r){return new X.TableRow({children:r.map(function(c,i){return cell(c,false,ws[i])})})}))})}
    var kids=[new X.Paragraph({heading:X.HeadingLevel.TITLE,children:[new X.TextRun({text:'ASRA A&H Industry Data, 2025',font:'Arial',size:44,bold:true,color:'0B2F57'})]}),
      new X.Paragraph({spacing:{after:120},children:[new X.TextRun({text:describe()+'. Created '+today+'.',size:22,color:'52606C'})]}),
      new X.Paragraph({heading:X.HeadingLevel.HEADING_1,children:[new X.TextRun({text:'Key figures',font:'Arial',size:28,bold:true,color:'0B2F57'})]}),
      tbl(['Measure','Value'],kpiRows(),[4000,4000])];
    im.forEach(function(g){var w=620,h=Math.round(w*g.h/g.w);if(h>420){h=420;w=Math.round(h*g.w/g.h)}
      kids.push(new X.Paragraph({heading:X.HeadingLevel.HEADING_2,spacing:{before:240},keepNext:true,children:[new X.TextRun({text:g.t,font:'Arial',size:24,bold:true,color:'0B2F57'})]}));
      kids.push(new X.Paragraph({children:[new X.ImageRun({type:'png',data:b64(g.src),transformation:{width:w,height:h}})]}))});
    kids.push(new X.Paragraph({heading:X.HeadingLevel.HEADING_1,pageBreakBefore:true,children:[new X.TextRun({text:'Companies',font:'Arial',size:28,bold:true,color:'0B2F57'})]}));
    kids.push(tbl(TOPHEAD,topRows(100),[500,3300,800,700,1700,1000,1300,800]));
    kids.push(new X.Paragraph({spacing:{before:240},children:[new X.TextRun({text:SOURCE,size:16,color:'52606C'})]}));
    var d=new X.Document({styles:{default:{document:{run:{font:'Arial',size:20}}}},sections:[{properties:{page:{size:{width:12240,height:15840},margin:{top:1080,bottom:1080,left:1080,right:1080}}},children:kids}]});
    return X.Packer.toBlob(d).then(function(b){save(b,fname('docx'))});
  })}
  function run(fn){fn().catch(function(e){alert('Sorry, the download did not work. '+(e&&e.message||''))}).then(function(){busy(false)})}

  /* ---------- wiring ---------- */
  function wire(){
    [].forEach.call(document.querySelectorAll('#ahdMkt .ahd-chip'),function(b){b.onclick=function(){st.m=b.dataset.m;st.shown=25;render()}});
    $('ahdLine').onchange=function(){st.l=this.value;st.shown=25;render()};
    [].forEach.call(document.querySelectorAll('#ahdSpan button'),function(b){b.onclick=function(){st.span=+b.dataset.s||0;render()}});
    $('ahdMetric').onchange=function(){st.metric=this.value;if(this.value!=='lr'){st.sort=this.value;st.dir=-1}render()};
    var co=$('ahdCo'),t;
    co.oninput=function(){clearTimeout(t);t=setTimeout(function(){var v=co.value.trim();if(!v&&held)return;held='';var all=Object.create(null);D.lines.forEach(function(x){x.r.forEach(function(r){all[r[1]]=1})});if(all[v]){setCo(v)}else{st.co='';st.q=v;st.shown=25;render()}},220)};
    /* Opening the box again shows the whole list: park the current pick as the placeholder, put it back if nothing new is chosen. */
    var held='';
    function open(){if(co.value){held=co.value;co.placeholder=held;co.value=''}}
    co.addEventListener('mousedown',open);co.addEventListener('focus',open);
    co.addEventListener('blur',function(){setTimeout(function(){if(!co.value&&held){co.value=held}co.placeholder='Type a carrier or NAIC code';held=''},150)});
    co.addEventListener('keydown',function(e){if(e.key==='Escape'&&held){co.value=held;co.blur()}});
    $('ahdReset').onclick=function(){st.m='All';st.l='All';st.co='';st.q='';st.metric='p';st.sort='p';st.dir=-1;st.shown=25;st.span=0;held='';co.value='';co.placeholder='Type a carrier or NAIC code';$('ahdMetric').value='p';render()};
    $('ahdTbl').addEventListener('click',function(e){var th=e.target.closest('th');if(th){var k=th.dataset.k;if(k==='i')return;if(st.sort===k)st.dir=-st.dir;else{st.sort=k;st.dir=(k==='name'?1:-1)}table(st._list);return}var a=e.target.closest('a.ahd-co');if(a)setCo(a.dataset.co)});
    $('ahdTbl').addEventListener('keydown',function(e){if(e.key==='Enter'&&e.target.tagName==='TH')e.target.click()});
    $('ahdMore25').onclick=function(){st.shown+=25;table(st._list)};
    $('ahdMoreAll').onclick=function(){st.shown=1e9;table(st._list)};
    $('dlX').onclick=function(){run(toExcel)};$('dlP').onclick=function(){run(toPdf)};$('dlW').onclick=function(){run(toWord)};$('dlS').onclick=function(){run(toPpt)};
  }
  var started=false;
  function start(){if(started)return;started=true;
    Promise.all([load(LIBS.chart),fetch('/assets/data/ah-industry-data.json?v=2025a').then(function(r){if(!r.ok)throw new Error('data');return r.json()})]).then(function(r){D=r[1];fillCos();wire();loadHist().then(function(){render()}).catch(function(){});$('ahdApp').hidden=false;$('ahdLoad').hidden=true;render()}).catch(function(){$('ahdLoad').textContent='The data could not be loaded. Please refresh the page.'})}
  function check(){if(document.documentElement.classList.contains('is-member'))start()}
  new MutationObserver(check).observe(document.documentElement,{attributes:true,attributeFilter:['class']});
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',check);else check();
})();
