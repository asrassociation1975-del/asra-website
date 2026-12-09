/* A&H Industry Data explorer for signed in ASRA members.
   Data: assets/data/ah-industry-data.json (premiums, claims, loss ratios and market share by product line and company).
   Charts use Chart.js. Downloads load their library only when a member asks for that format. */
(function(){
  'use strict';
  var V='/assets/vendor/';
  var LIBS={chart:V+'chart-4.6.3.min.js',xlsx:V+'xlsx-0.18.5.min.js',jspdf:V+'jspdf-4.2.1.min.js',autotable:V+'jspdf-autotable-5.0.9.min.js',pptx:V+'pptxgen-4.0.1.min.js',docx:V+'docx-9.16.2.min.js'};
  var SOURCE='Figures from insurers’ 2025 Accident and Health Policy Experience Exhibit filings, as compiled by the NAIC. Company detail covers the largest carriers in each product line. Totals include every carrier that filed.';
  var C={navy:'#0b2f57',blue:'#0878b8',gold:'#f0a81e',teal:'#2a9d8f',plum:'#6a4c93',rust:'#c8553d',gray:'#8a9aa8',sky:'#7fb8dc'};
  var MKT_COLORS={Individual:C.blue,Group:C.navy,Other:C.gold};
  var D=null,charts={},st={m:'All',l:'All',co:'',q:'',metric:'p',sort:'p',dir:-1,shown:25};
  var $=function(id){return document.getElementById(id)};
  var loaded={};
  function load(src){if(loaded[src])return loaded[src];loaded[src]=new Promise(function(ok,no){var s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=function(){delete loaded[src];no(new Error('Could not load '+src))};document.head.appendChild(s)});return loaded[src]}

  /* ---------- formatting ---------- */
  function money(n){var a=Math.abs(n),s=n<0?'-':'';if(a>=1e12)return s+'$'+(a/1e12).toFixed(2)+'T';if(a>=1e9)return s+'$'+(a/1e9).toFixed(1)+'B';if(a>=1e6)return s+'$'+(a/1e6).toFixed(1)+'M';if(a>=1e3)return s+'$'+(a/1e3).toFixed(0)+'K';return s+'$'+Math.round(a)}
  function full(n){return '$'+Math.round(n).toLocaleString('en-US')}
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
  function lineNames(){var s={};D.lines.forEach(function(x){if(st.m==='All'||x.m===st.m)s[x.l]=1});return Object.keys(s).sort(function(a,b){return a.localeCompare(b)})}
  function byLine(lines){var m={};lines.forEach(function(x){var o=m[x.l]||(m[x.l]={l:x.l,p:0,c:0,lv:0});o.p+=x.t[0];o.c+=x.t[0]*x.t[1]/100;o.lv+=x.t[3]});return Object.keys(m).map(function(k){var o=m[k];o.lr=o.p?o.c/o.p*100:0;return o}).sort(function(a,b){return b.p-a.p})}
  function byMarket(lines){var m={};lines.forEach(function(x){m[x.m]=(m[x.m]||0)+x.t[0]});return m}
  function describe(){var a=[];a.push(st.m==='All'?'All markets':st.m+' market');a.push(st.l==='All'?'all product lines':st.l);if(st.co)a.push(st.co);if(st.q&&!st.co)a.push('companies matching “'+st.q+'”');return a.join(', ')}
  var METRIC={p:'Earned premium',lr:'Loss ratio',lv:'Covered lives',pol:'Policies or certificates',c:'Incurred claims'};

  /* ---------- UI ---------- */
  function setChips(){[].forEach.call(document.querySelectorAll('#ahdMkt .ahd-chip'),function(b){b.setAttribute('aria-pressed',b.dataset.m===st.m?'true':'false')})}
  function fillLines(){var sel=$('ahdLine'),names=lineNames();if(st.l!=='All'&&names.indexOf(st.l)<0)st.l='All';sel.innerHTML='<option value="All">All product lines</option>'+names.map(function(n){return '<option'+(n===st.l?' selected':'')+'>'+esc(n)+'</option>'}).join('')}
  function fillCos(){var s={};D.lines.forEach(function(x){x.r.forEach(function(r){s[r[1]]=1})});$('ahdCoList').innerHTML=Object.keys(s).sort().map(function(n){return '<option value="'+esc(n)+'">'}).join('')}

  function render(){
    setChips();fillLines();
    var lines=selLines(),tot=totals(lines),cos=companies(lines,tot);
    var list=cos;
    if(st.co)list=cos.filter(function(o){return o.name===st.co});
    else if(st.q){var q=st.q.toLowerCase();list=cos.filter(function(o){return o.name.toLowerCase().indexOf(q)>-1||String(o.naic)===st.q.trim()})}
    st._lines=lines;st._tot=tot;st._cos=cos;st._list=list;
    $('ahdSum').textContent='Showing '+describe()+'. '+cos.length+' companies listed across '+lines.length+' product line '+(lines.length===1?'table':'tables')+'.';
    kpis(tot,lines);
    profile(cos);
    drawCharts(lines,tot,cos);
    table(list);
  }
  function kpis(t,lines){
    var k=[['Earned premium',money(t.p),full(t.p)],['Incurred claims',money(t.c),full(t.c)],['Loss ratio',pct(t.lr),'Incurred claims divided by earned premium'],['Covered lives',short(t.lv),num(t.lv)+(lines.length>1?' (added across lines)':'')],['Policies or certificates',short(t.pol),num(t.pol)]];
    $('ahdKpis').innerHTML=k.map(function(x){return '<div class="ahd-kpi"><span>'+x[0]+'</span><b>'+x[1]+'</b><small>'+esc(x[2])+'</small></div>'}).join('');
  }
  function profile(cos){
    var box=$('ahdProf');if(!st.co){box.hidden=true;box.innerHTML='';return}
    var o=cos.filter(function(c){return c.name===st.co})[0];
    if(!o){box.hidden=false;box.innerHTML='<button type="button" class="ahd-reset ahd-x" id="ahdProfX">Clear company</button><h2>'+esc(st.co)+'</h2><p>This company is not listed in the current market and product line. Try All markets and All product lines.</p>';$('ahdProfX').onclick=function(){setCo('')};return}
    var rows=o.lines.slice().sort(function(a,b){return b.p-a.p});
    box.hidden=false;
    box.innerHTML='<button type="button" class="ahd-reset ahd-x" id="ahdProfX">Clear company</button><h2>'+esc(o.name)+'</h2><p class="ahd-note">NAIC group or company code '+o.naic+'. Listed in '+o.n+' product line '+(o.n===1?'table':'tables')+' for this selection.</p>'+
      '<div class="ahd-kpis"><div class="ahd-kpi"><span>Earned premium</span><b>'+money(o.p)+'</b><small>'+full(o.p)+'</small></div><div class="ahd-kpi"><span>Loss ratio</span><b>'+pct(o.lr)+'</b></div><div class="ahd-kpi"><span>Share of selection</span><b>'+pct(o.share)+'</b></div><div class="ahd-kpi"><span>Covered lives</span><b>'+short(o.lv)+'</b><small>'+num(o.lv)+'</small></div></div>'+
      '<div class="ahd-tw"><table class="ahd-t"><thead><tr><th>Market</th><th>Product line</th><th>Rank</th><th>Earned premium</th><th>Loss ratio</th><th>Share of line</th><th>Covered lives</th></tr></thead><tbody>'+
      rows.map(function(r){return '<tr><td>'+r.m+'</td><td>'+esc(r.l)+'</td><td>'+r.rank+'</td><td>'+full(r.p)+'</td><td'+(r.lr>100?' class="ahd-hi"':'')+'>'+pct(r.lr)+'</td><td>'+pct(r.share)+'</td><td>'+num(r.lv)+'</td></tr>'}).join('')+'</tbody></table></div>';
    $('ahdProfX').onclick=function(){setCo('')};
  }

  /* ---------- charts ---------- */
  function logTick(v){var l=Math.log10(v);return Math.abs(l-Math.round(l))<1e-9?(v>=1?v.toLocaleString('en-US'):String(+v.toPrecision(1))):''}
  var white={id:'ahdWhite',beforeDraw:function(c){var x=c.ctx;x.save();x.globalCompositeOperation='destination-over';x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.restore()}};
  function mk(id,cfg){if(charts[id])charts[id].destroy();cfg.plugins=(cfg.plugins||[]).concat([white]);cfg.options=Object.assign({responsive:true,maintainAspectRatio:false,animation:{duration:350}},cfg.options||{});charts[id]=new Chart($(id),cfg);return charts[id]}
  function drawCharts(lines,tot,cos){
    Chart.defaults.font.family="'PT Sans',system-ui,sans-serif";Chart.defaults.color='#3b4a57';
    var tm=st.m==='All'?'All markets':st.m,tr=D.trend.filter(function(t){return t[0]===tm});
    $('ahdTrendT').textContent='Five year trend, '+tm.toLowerCase();
    mk('cTrend',{type:'bar',data:{labels:tr.map(function(t){return t[1]}),datasets:[{type:'bar',label:'Earned premium',data:tr.map(function(t){return t[2]/1e9}),backgroundColor:C.blue,borderRadius:6,yAxisID:'y',order:2},{type:'line',label:'Loss ratio',data:tr.map(function(t){return t[5]}),borderColor:C.gold,backgroundColor:C.gold,tension:.3,pointRadius:4,yAxisID:'y2',order:1}]},
      options:{plugins:{tooltip:{callbacks:{label:function(c){return c.dataset.yAxisID==='y2'?' Loss ratio '+pct(c.raw):' Earned premium $'+c.raw.toFixed(1)+'B'}}}},scales:{y:{title:{display:true,text:'Earned premium ($ billions)'},beginAtZero:true},y2:{position:'right',title:{display:true,text:'Loss ratio %'},grid:{display:false},min:60,max:100}}}});
    var bl=byLine(st.m==='All'?D.lines:D.lines.filter(function(x){return x.m===st.m}));
    $('cLinesBox').style.height=Math.max(300,bl.length*24+60)+'px';
    mk('cLines',{type:'bar',data:{labels:bl.map(function(o){return o.l}),datasets:[{label:'Earned premium',data:bl.map(function(o){return o.p/1e9}),backgroundColor:bl.map(function(o){return st.l==='All'||o.l===st.l?C.navy:'#c7d6e3'}),borderRadius:4}]},
      options:{indexAxis:'y',onClick:function(e,els){if(els.length){var l=bl[els[0].index].l;st.l=st.l===l?'All':l;st.shown=25;render()}},onHover:function(e,els){e.native.target.style.cursor=els.length?'pointer':'default'},plugins:{legend:{display:false},tooltip:{callbacks:{label:function(c){var o=bl[c.dataIndex];return ' '+money(o.p)+' earned, loss ratio '+pct(o.lr)}}}},scales:{x:{type:'logarithmic',ticks:{callback:logTick},title:{display:true,text:'Earned premium ($ billions, log scale)'}},y:{ticks:{autoSkip:false,font:{size:11}}}}}});
    var bm=byMarket(st.l==='All'?D.lines:D.lines.filter(function(x){return x.l===st.l})),mks=Object.keys(bm);
    mk('cMix',{type:'doughnut',data:{labels:mks,datasets:[{data:mks.map(function(k){return bm[k]/1e9}),backgroundColor:mks.map(function(k){return MKT_COLORS[k]}),borderColor:'#fff',borderWidth:2}]},options:{cutout:'58%',plugins:{legend:{position:'bottom'},tooltip:{callbacks:{label:function(c){var s=mks.reduce(function(a,k){return a+bm[k]},0);return ' '+c.label+': $'+c.raw.toFixed(1)+'B ('+pct(bm[c.label]/s*100)+')'}}}}}});
    $('cMixT').textContent='Premium by market, '+(st.l==='All'?'all product lines':st.l);
    var key=st.metric,top=cos.slice().filter(function(o){return key!=='lr'||o.p>=1e6}).sort(function(a,b){return b[key]-a[key]}).slice(0,10);
    $('cTopT').textContent='Top 10 companies by '+METRIC[key].toLowerCase()+(key==='lr'?' (at least $1M earned)':'');
    mk('cTop',{type:'bar',data:{labels:top.map(function(o){return o.name}),datasets:[{label:METRIC[key],data:top.map(function(o){return key==='p'||key==='c'?o[key]/1e6:o[key]}),backgroundColor:top.map(function(o){return o.name===st.co?C.gold:C.teal}),borderRadius:4}]},
      options:{indexAxis:'y',onClick:function(e,els){if(els.length)setCo(top[els[0].index].name)},onHover:function(e,els){e.native.target.style.cursor=els.length?'pointer':'default'},plugins:{legend:{display:false},tooltip:{callbacks:{label:function(c){var o=top[c.dataIndex];return ' '+money(o.p)+' earned, loss ratio '+pct(o.lr)+', '+short(o.lv)+' lives'}}}},scales:{x:{title:{display:true,text:key==='p'||key==='c'?METRIC[key]+' ($ millions)':key==='lr'?'Loss ratio %':METRIC[key]}},y:{ticks:{autoSkip:false,font:{size:11}}}}}});
    var lrl=byLine(lines).slice(0,24);
    mk('cLR',{type:'bar',data:{labels:lrl.map(function(o){return o.l}),datasets:[{label:'Loss ratio',data:lrl.map(function(o){return +o.lr.toFixed(1)}),backgroundColor:lrl.map(function(o){return o.lr>100?C.rust:o.lr>85?C.gold:C.teal}),borderRadius:4}]},
      options:{plugins:{legend:{display:false},tooltip:{callbacks:{label:function(c){return ' Loss ratio '+pct(c.raw)}}}},scales:{y:{title:{display:true,text:'Loss ratio %'},beginAtZero:true},x:{ticks:{autoSkip:false,maxRotation:60,minRotation:35,font:{size:10}}}}}});
    var sc=cos.filter(function(o){return o.p>=1e6}).sort(function(a,b){return b.p-a.p}).slice(0,60);
    mk('cScat',{type:'bubble',data:{datasets:[{label:'Companies',data:sc.map(function(o){return{x:o.p/1e6,y:Math.max(-50,Math.min(250,o.lr)),r:Math.max(3,Math.min(18,Math.sqrt(o.lv)/120)),o:o}}),backgroundColor:sc.map(function(o){return o.name===st.co?'rgba(240,168,30,.9)':'rgba(8,120,184,.45)'}),borderColor:C.blue}]},
      options:{onClick:function(e,els){if(els.length)setCo(sc[els[0].index].name)},onHover:function(e,els){e.native.target.style.cursor=els.length?'pointer':'default'},plugins:{legend:{display:false},tooltip:{callbacks:{label:function(c){var o=c.raw.o;return ' '+o.name+': '+money(o.p)+', loss ratio '+pct(o.lr)}}}},scales:{x:{type:'logarithmic',ticks:{callback:logTick},title:{display:true,text:'Earned premium ($ millions, log scale)'}},y:{title:{display:true,text:'Loss ratio % (shown between -50 and 250)'}}}}});
  }

  /* ---------- table ---------- */
  var COLS=[['#','i'],['Company','name'],['Code','naic'],['Lines','n'],['Earned premium','p'],['Incurred claims','c'],['Loss ratio','lr'],['Policies','pol'],['Covered lives','lv'],['Share','share']];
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
  function imgs(jpg){return [['cTrend',$('ahdTrendT').textContent],['cLines','Earned premium by product line'],['cMix',$('cMixT').textContent],['cTop',$('cTopT').textContent],['cLR','Loss ratio by product line'],['cScat','Premium and loss ratio by company']].map(function(x){var c=charts[x[0]];return {t:x[1],src:jpg?c.toBase64Image('image/jpeg',.85):c.toBase64Image('image/png',1),w:c.width,h:c.height}})}
  function kpiRows(){var t=st._tot,o=st.co&&st._cos.filter(function(c){return c.name===st.co})[0];if(o)return [[o.name+' earned premium',full(o.p)],[o.name+' incurred claims',full(o.c)],[o.name+' loss ratio',pct(o.lr)],[o.name+' share of selection',pct(o.share)],[o.name+' covered lives',num(o.lv)],['Selection earned premium',full(t.p)],['Selection loss ratio',pct(t.lr)]];return [['Earned premium',full(t.p)],['Incurred claims',full(t.c)],['Loss ratio',pct(t.lr)],['Covered lives',num(t.lv)],['Policies or certificates',num(t.pol)]]}
  function topRows(n){return sorted(st._list).slice(0,n).map(function(o,i){return [i+1,o.name,o.naic,o.n,full(o.p),pct(o.lr),num(o.lv),pct(o.share)]})}
  var TOPHEAD=['#','Company','Code','Lines','Earned premium','Loss ratio','Covered lives','Share'];
  var today=new Date().toLocaleDateString('en-US',{year:'numeric',month:'long',day:'numeric'});

  function toExcel(){busy('Building the Excel file');return load(LIBS.xlsx).then(function(){
    var wb=XLSX.utils.book_new();
    var s1=[['ASRA A&H Industry Data, 2025'],['Selection',describe()],['Created',today],[],['Measure','Value']].concat(kpiRows()).concat([[],['Source',SOURCE]]);
    XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(s1),'Summary');
    var co=[['Company','Code','Product lines','Earned premium','Incurred claims','Loss ratio %','Policies or certificates','Covered lives','Share of selection %']].concat(sorted(st._list).map(function(o){return [o.name,o.naic,o.n,Math.round(o.p),Math.round(o.c),+o.lr.toFixed(2),o.pol,o.lv,+o.share.toFixed(2)]}));
    var w2=XLSX.utils.aoa_to_sheet(co);w2['!cols']=[{wch:42},{wch:8},{wch:8},{wch:16},{wch:16},{wch:10},{wch:14},{wch:14},{wch:12}];XLSX.utils.book_append_sheet(wb,w2,'Companies');
    var det=[['Market','Product line','Rank in line','Company','Code','Earned premium','Loss ratio %','Policies or certificates','Covered lives','Share of line %']];
    st._list.forEach(function(o){o.lines.forEach(function(r){det.push([r.m,r.l,r.rank,o.name,o.naic,r.p,r.lr,r.pol,r.lv,+r.share.toFixed(2)])})});
    det=[det[0]].concat(det.slice(1).sort(function(a,b){return a[0].localeCompare(b[0])||a[1].localeCompare(b[1])||a[2]-b[2]}));
    var w3=XLSX.utils.aoa_to_sheet(det);w3['!cols']=[{wch:11},{wch:34},{wch:8},{wch:42},{wch:8},{wch:16},{wch:10},{wch:14},{wch:14},{wch:10}];XLSX.utils.book_append_sheet(wb,w3,'Company by line');
    var ln=[['Market','Product line','Earned premium','Incurred claims','Loss ratio %','Policies or certificates','Covered lives','Companies listed']].concat(st._lines.map(function(x){return [x.m,x.l,x.t[0],Math.round(x.t[0]*x.t[1]/100),x.t[1],x.t[2],x.t[3],x.r.length]}));
    var w4=XLSX.utils.aoa_to_sheet(ln);w4['!cols']=[{wch:11},{wch:34},{wch:16},{wch:16},{wch:10},{wch:14},{wch:14},{wch:10}];XLSX.utils.book_append_sheet(wb,w4,'Product lines');
    var tr=[['Market','Year','Earned premium','Incurred claims','Change in contract reserves','Loss ratio %']].concat(D.trend.map(function(t){return t.slice()}));
    XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(tr),'Five year trend');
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
    $('ahdMetric').onchange=function(){st.metric=this.value;if(this.value!=='lr'){st.sort=this.value;st.dir=-1}render()};
    var co=$('ahdCo'),t;
    co.oninput=function(){clearTimeout(t);t=setTimeout(function(){var v=co.value.trim();var all=Object.create(null);D.lines.forEach(function(x){x.r.forEach(function(r){all[r[1]]=1})});if(all[v]){setCo(v)}else{st.co='';st.q=v;st.shown=25;render()}},220)};
    $('ahdReset').onclick=function(){st.m='All';st.l='All';st.co='';st.q='';st.metric='p';st.sort='p';st.dir=-1;st.shown=25;co.value='';$('ahdMetric').value='p';render()};
    $('ahdTbl').addEventListener('click',function(e){var th=e.target.closest('th');if(th){var k=th.dataset.k;if(k==='i')return;if(st.sort===k)st.dir=-st.dir;else{st.sort=k;st.dir=(k==='name'?1:-1)}table(st._list);return}var a=e.target.closest('a.ahd-co');if(a)setCo(a.dataset.co)});
    $('ahdTbl').addEventListener('keydown',function(e){if(e.key==='Enter'&&e.target.tagName==='TH')e.target.click()});
    $('ahdMore25').onclick=function(){st.shown+=25;table(st._list)};
    $('ahdMoreAll').onclick=function(){st.shown=1e9;table(st._list)};
    $('dlX').onclick=function(){run(toExcel)};$('dlP').onclick=function(){run(toPdf)};$('dlW').onclick=function(){run(toWord)};$('dlS').onclick=function(){run(toPpt)};
  }
  var started=false;
  function start(){if(started)return;started=true;
    Promise.all([load(LIBS.chart),fetch('/assets/data/ah-industry-data.json?v=2025a').then(function(r){if(!r.ok)throw new Error('data');return r.json()})]).then(function(r){D=r[1];fillCos();wire();$('ahdApp').hidden=false;$('ahdLoad').hidden=true;render()}).catch(function(){$('ahdLoad').textContent='The data could not be loaded. Please refresh the page.'})}
  function check(){if(document.documentElement.classList.contains('is-member'))start()}
  new MutationObserver(check).observe(document.documentElement,{attributes:true,attributeFilter:['class']});
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',check);else check();
})();
