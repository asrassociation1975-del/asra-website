/* Regulatory section for signed in ASRA members.
   Data: assets/data/regulatory.json (rules and proposals, NAIC state pages, short term medical status)
   and assets/data/eligibility.json (group and blanket eligibility, A&H surplus lines). */
(function(){
  'use strict';
  var $=function(id){return document.getElementById(id)};
  var D=null,E=null,st={k:'all',topic:'all',jur:'all',q:''};
  var TOPICS={assoc:'Association and trust groups',mkt:'Marketing and lead generation',stm:'Short term medical',supp:'Supplemental health',travel:'Travel'};
  var STATUS={model:['ok','Current NAIC model adopted'],previous:['mid','Older version of the model'],related:['rel','Related law or guidance'],none:['no','No current activity found']};
  var STLDI={available:['ok','Short term plans available'],unavailable:['mid','Allowed but none sold'],prohibited:['bad','Prohibited by state law']};
  var DISC='Other groups approved by the regulator',ANYG='Any bona fide group (no fixed list)',GLIFE='Any group eligible for group life';
  var LIFE=['Employer','Labor union','Association','Multiple employer or union trust','Creditor (debtor groups)','Credit union'];
  function gstatus(e,t,kind){
    if(e.none||!e.g.length)return ['no','No information found'];
    if(e.g.some(function(g){return g[0]===t}))return ['ok','Listed'];
    if(e.g.some(function(g){return g[0]===ANYG}))return ['ok','Any group'];
    if(kind==='g'&&LIFE.indexOf(t)>-1&&e.g.some(function(g){return g[0]===GLIFE}))return ['rel','Via group life'];
    if(e.g.some(function(g){return g[0]===DISC}))return ['mid','Discretionary'];
    return ['bad','Not listed'];
  }
  function groupTypes(kind){var s={};Object.keys(E.D).forEach(function(k){var e=E.D[k][kind];if(e)e.g.forEach(function(g){if(g[0]!==DISC&&g[0]!==ANYG&&g[0]!==GLIFE)s[g[0]]=1})});return Object.keys(s).sort()}
  var SLP={permitted:['ok','Specifically allowed'],no_exclusion:['rel','No A&H exclusion found'],limited:['mid','Limited'],excluded:['bad','Closed to A&H'],unknown:['no','No information found']};
  function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
  function when(d){var p=String(d).split('-');return new Date(+p[0],(+p[1]||1)-1,+p[2]||1)}
  function fmt(d){var p=String(d).split('-');if(p.length===3)return when(d).toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric'});if(p.length===2)return when(d).toLocaleDateString('en-US',{month:'long',year:'numeric'});return p[0]}
  var threads={};
  function regUrl(id){return 'https://www.asrassociation.com/regulatory/#'+id}
  function threadNote(u){var t=threads[u];if(!t)return 'Opens a conversation in the Member Collaboration Forum.';var n=+t.replies||0;return n?(n+(n===1?' member comment':' member comments')):'Be the next to comment.'}
  function loadThreads(){var A=window.ASRAAuth;if(!A||!A.configured||!A.client||!A.onChange)return;
    A.onChange(function(u){if(!u)return;A.client.rpc('news_threads').then(function(r){threads={};((r&&r.data)||[]).forEach(function(t){threads[t.article_url]=t});
      if(!$('vNew').hidden)renderNew();if(!$('vState').hidden)renderState()},function(){})})}
  function isNew(d){if(String(d).length<7)return false;var c=new Date();c.setHours(0,0,0,0);c.setDate(c.getDate()-30);var t=when(d);return t>=c&&t<=new Date()}
  function jname(j){return j==='US'?'Federal':j==='NAIC'?'NAIC':(D.names[j]||j)}
  function link(t,u){return '<a href="'+esc(u)+'" target="_blank" rel="noopener">'+esc(t)+'</a>'}
  function stateKeys(){return Object.keys(D.names).sort(function(a,b){var ta=/^(AS|GU|MP|PR|VI)$/.test(a),tb=/^(AS|GU|MP|PR|VI)$/.test(b);if(ta!==tb)return ta?1:-1;return D.names[a].localeCompare(D.names[b])})}

  /* ---------- rules and proposals ---------- */
  function itemHtml(x){
    return '<article class="reg-item '+x.k+'" id="'+esc(x.id)+'"><div class="reg-meta">'+
      '<span class="reg-badge '+x.k+'">'+(x.k==='adopted'?'New rule':'Proposal')+'</span>'+(isNew(x.d)?'<span class="reg-badge new">ASRA ALERT</span>':'')+
      '<span>'+esc(x.sub)+'</span><span>&middot;</span><span>'+esc(jname(x.j))+'</span><span>&middot;</span><span>'+esc(fmt(x.d))+'</span></div>'+
      '<h3>'+esc(x.h)+'</h3><p>'+esc(x.s)+'</p><div class="reg-meta">'+x.t.map(function(t){return '<span class="reg-tag">'+esc(TOPICS[t])+'</span>'}).join('')+'</div>'+
      '<p class="reg-from"><strong>Sources:</strong></p><ul class="reg-srcs">'+x.src.map(function(s){return '<li>'+link(s[0],s[1])+'</li>'}).join('')+'</ul>'+
      '<p class="reg-act"><a class="reg-disc" data-u="'+esc(regUrl(x.id))+'" href="/forum/?article='+encodeURIComponent(regUrl(x.id))+'" target="_blank" rel="noopener">'+(threads[regUrl(x.id)]?'Join the discussion':'Start a discussion')+'</a><span class="reg-mem">'+threadNote(regUrl(x.id))+'</span></p></article>';
  }
  function renderNew(){
    var q=st.q.toLowerCase();
    var list=D.items.filter(function(x){
      if(st.k!=='all'&&x.k!==st.k)return false;
      if(st.topic!=='all'&&x.t.indexOf(st.topic)<0)return false;
      if(st.jur!=='all'&&x.j!==st.jur)return false;
      if(q&&(x.h+' '+x.s+' '+x.sub+' '+jname(x.j)).toLowerCase().indexOf(q)<0)return false;
      return true}).sort(function(a,b){return when(b.d)-when(a.d)});
    var nA=list.filter(function(x){return x.k==='adopted'}).length;
    $('newSum').textContent=list.length+' '+(list.length===1?'item':'items')+': '+nA+' new '+(nA===1?'rule':'rules')+' and '+(list.length-nA)+' '+((list.length-nA)===1?'proposal':'proposals')+', newest first.';
    $('newList').innerHTML=list.length?list.map(itemHtml).join(''):'<div class="reg-empty">Nothing matches these filters. Try All, or clear the search.</div>';
    [].forEach.call(document.querySelectorAll('.reg-chip[data-k]'),function(b){b.setAttribute('aria-pressed',String(b.dataset.k===st.k))});
  }
  function fillNewFilters(){
    $('fTopic').innerHTML='<option value="all">All topics</option>'+Object.keys(TOPICS).sort(function(a,b){return TOPICS[a].localeCompare(TOPICS[b])}).map(function(k){return '<option value="'+k+'">'+esc(TOPICS[k])+'</option>'}).join('');
    var js={};D.items.forEach(function(x){js[x.j]=1});
    var keys=Object.keys(js).filter(function(j){return j!=='US'&&j!=='NAIC'}).sort(function(a,b){return jname(a).localeCompare(jname(b))});
    $('fJur').innerHTML='<option value="all">Everywhere</option>'+(js.US?'<option value="US">Federal</option>':'')+(js.NAIC?'<option value="NAIC">NAIC</option>':'')+'<optgroup label="States">'+keys.map(function(j){return '<option value="'+j+'">'+esc(jname(j))+'</option>'}).join('')+'</optgroup>';
  }

  /* ---------- by state ---------- */
  var NAICCARDS=[['adv','A&H advertising rules'],['utpa','Lead generators and unfair trade practices'],['stoploss','Stop loss'],['ms170','Supplementary health minimum standards (act)'],['ms171','Supplementary health minimum standards (regulation)'],['travel','Travel insurance']];
  function naicCard(k,key,title){
    var m=D.naic.models[key],r=D.naic.st[k]&&D.naic.st[k][key];
    if(!r)return '';
    var s=STATUS[r.s],h='<div class="reg-card"><h3>'+esc(title)+'</h3><span class="reg-pill '+s[0]+'">'+s[1]+'</span>';
    if(r.m)h+='<p class="reg-cite"><strong>Current model:</strong> '+esc(r.m)+'</p>';
    if(r.p)h+='<p class="reg-cite"><strong>Older version:</strong> '+esc(r.p)+'</p>';
    if(r.r)h+='<p class="reg-cite"><strong>Related:</strong> '+esc(r.r)+'</p>';
    h+='<p class="reg-from">Source: '+link('NAIC state page, '+m.title+', '+m.edition,m.url)+'</p></div>';
    return h;
  }
  function stldiCard(k){
    var v=D.stldi[k];if(!v)return '';
    var s=STLDI[v];
    return '<div class="reg-card"><h3>Short term medical</h3><span class="reg-pill '+s[0]+'">'+s[1]+'</span><p>Federal agencies are not prioritizing enforcement of the 2024 four month limit while they write a new rule, so state law decides what can be sold.</p><p class="reg-from">Source: '+link('KFF, Examining Short Term Limited Duration Health Plans in 2026 (status as of November 2026)',D.stldiSrc)+'</p></div>';
  }
  function eligCards(k){
    if(!E)return '<div class="reg-card"><h3>Group and blanket eligibility</h3><p>Loading.</p></div>';
    var j=E.D[k];if(!j)return '';
    function card(kind,title){
      var e=j[kind];if(!e)return '';
      var h='<div class="reg-card"><h3>'+title+'</h3>';
      if(e.none||!e.g.length)h+='<span class="reg-pill no">No eligible group list found</span><p>No statute or rule listing eligible groups was located. Contact the insurance department.</p>';
      else h+='<ul class="reg-groups">'+e.g.map(function(g){return '<li>'+esc(E.TYPES[g[0]]||g[0])+(g[1]?' <small>'+esc(g[1])+'</small>':'')+'</li>'}).join('')+'</ul>';
      if(e.n)h+='<p class="reg-from">'+esc(e.n)+'</p>';
      return h+'<p class="reg-from">Source: '+link(e.cite,e.url)+'</p></div>';
    }
    var h=card('g','Group A&amp;H eligible groups')+card('b','Blanket A&amp;H eligible groups');
    var s=E.SL[k];
    if(s){var p=SLP[s.status];h+='<div class="reg-card"><h3>Surplus lines for A&amp;H</h3><span class="reg-pill '+p[0]+'">'+p[1]+'</span>'+(s.note?'<p>'+esc(s.note)+'</p>':'')+'<p class="reg-from">Source: '+(s.url?link(s.cite,s.url):esc(s.cite))+'</p></div>'}
    return h;
  }
  function renderState(){
    var k=$('fState').value,mine=D.items.filter(function(x){return x.j===k}).sort(function(a,b){return when(b.d)-when(a.d)});
    var cards=[];
    NAICCARDS.forEach(function(c){cards.push([c[1],naicCard(k,c[0],c[1])])});
    cards.push(['Short term medical',stldiCard(k)]);
    cards.push(['Group and blanket eligibility',eligCards(k)]);
    cards.sort(function(a,b){return a[0].localeCompare(b[0])});
    $('stateOut').innerHTML='<div class="reg-state"><h2>'+esc(D.names[k])+'</h2>'+
      '<h3 class="reg-sub">Rules and proposals for '+esc(D.names[k])+'</h3>'+(mine.length?'<div class="reg-list">'+mine.map(itemHtml).join('')+'</div>':'<div class="reg-empty">No state specific rules or proposals are in the tracker yet. Federal and NAIC items still apply; see Rules and proposals.</div>')+
      '<h3 class="reg-sub">Where '+esc(D.names[k])+' stands</h3><div class="reg-grid">'+cards.map(function(c){return c[1]}).join('')+'</div></div>';
    try{history.replaceState(null,'','#state-'+k)}catch(e){}
  }

  /* ---------- compare ---------- */
  var CMP=[['adv','A&H advertising rules'],['elig_b','Blanket A&H eligible groups'],['elig_g','Group A&H eligible groups'],['utpa','Lead generators and unfair trade practices'],['stldi','Short term medical'],['stoploss','Stop loss'],['ms170','Supplementary health minimum standards (act)'],['ms171','Supplementary health minimum standards (regulation)'],['sl','Surplus lines for A&H'],['travel','Travel insurance']];
  function renderCompare(){
    var key=$('fCmp').value,q=$('fCmpQ').value.trim().toLowerCase(),rows=[],count={};
    var gtw=$('fGTw'),isG=(key==='elig_g'||key==='elig_b');gtw.hidden=!isG||!E||E.missing;
    if(isG&&E&&!E.missing){var kind=key==='elig_g'?'g':'b',cur=$('fGT').value,types=groupTypes(kind);
      if($('fGT').dataset.kind!==kind){$('fGT').innerHTML=types.map(function(t){return '<option>'+esc(t)+'</option>'}).join('');$('fGT').dataset.kind=kind;$('fGT').value=types.indexOf(cur)>-1?cur:(kind==='b'?'Sports team or athletic organization':'Association')}}
    stateKeys().forEach(function(k){
      var name=D.names[k];if(q&&name.toLowerCase().indexOf(q)<0)return;
      var pill,cell;
      if(key==='stldi'){var v=D.stldi[k];if(!v)return;var s=STLDI[v];pill=s;cell=link('KFF, November 2026',D.stldiSrc)}
      else if(key==='sl'||key==='elig_g'||key==='elig_b'){
        if(!E){pill=['no','Loading'];cell=''}
        else if(key==='sl'){var x=E.SL[k];if(!x)return;pill=SLP[x.status];cell=(x.url?link(x.cite,x.url):esc(x.cite))+(x.note?'<small>'+esc(x.note)+'</small>':'')}
        else{var kind=key==='elig_g'?'g':'b',e=E.D[k]&&E.D[k][kind];if(!e)return;var gt=$('fGT').value;pill=gstatus(e,gt,kind);
          var hit=e.g.filter(function(g){return g[0]===gt||(pill[1]==='Any group'&&g[0]===ANYG)})[0];
          cell=link(e.cite,e.url)+(hit&&hit[1]?'<small>'+esc(hit[1])+'</small>':'')+(pill[1]==='No information found'?'<small>No statute or rule listing eligible groups was located. Contact the insurance department.</small>':'')}
      }else{var r=D.naic.st[k]&&D.naic.st[k][key];if(!r)return;pill=STATUS[r.s];var m=D.naic.models[key];
        cell=esc([r.m,r.p,r.r].filter(Boolean).join(' ')||'No citation listed')+'<small>'+link('NAIC state page, '+m.edition,m.url)+'</small>'}
      count[pill[1]]=(count[pill[1]]||0)+1;
      rows.push('<tr><td><a href="#state-'+k+'" data-st="'+k+'">'+esc(name)+'</a></td><td><span class="reg-pill '+pill[0]+'">'+esc(pill[1])+'</span></td><td>'+cell+'</td></tr>');
    });
    $('cmpBody').innerHTML=rows.join('')||'<tr><td colspan="3">No states match.</td></tr>';
    $('cmpSum').textContent=(key==='elig_g'||key==='elig_b'?'Who can hold a '+(key==='elig_g'?'group':'blanket')+' policy for: '+$('fGT').value+'. ':'')+Object.keys(count).sort().map(function(k){return k+': '+count[k]}).join(' · ');
  }

  /* ---------- eligibility tab: same views as the A&H Eligible Groups Finder ---------- */
  var EV={line:'g',view:'type',type:{g:'Association',b:'Sports team or athletic organization'},f:'all',q:'',st:'AL',slf:'all'};
  function eligGroupList(e){
    if(e.none||!e.g.length)return '<span class="reg-pill no">No information found</span><p>No statute or rule listing eligible groups was located. Contact the insurance department.</p>';
    var items=e.g.slice().sort(function(a,b){return (a[0]===DISC)-(b[0]===DISC)});
    return '<ul class="reg-groups">'+items.map(function(g){return '<li>'+esc(g[0])+(g[1]?' <small>'+esc(g[1])+'</small>':'')+'</li>'}).join('')+'</ul>';
  }
  function eligBody(){
    var line=EV.line,h='';
    if(EV.view==='state'){
      var opts=stateKeys().filter(function(x){return E.D[x]}).map(function(x){return '<option value="'+x+'"'+(x===EV.st?' selected':'')+'>'+esc(D.names[x])+'</option>'}).join('');
      var e=E.D[EV.st][line];
      h+='<div class="reg-bar"><div class="reg-f"><label for="eSt">State</label><select id="eSt">'+opts+'</select></div></div>';
      h+='<div class="reg-card reg-card-wide"><h3>'+esc(D.names[EV.st])+': who may hold a '+(line==='g'?'group':'blanket')+' A&amp;H policy</h3>'+eligGroupList(e)+(e.n?'<p class="reg-from">'+esc(e.n)+'</p>':'')+'<p class="reg-from">Source: '+link(e.cite,e.url)+'</p></div>';
      return h;
    }
    if(EV.view==='sl'){
      var cnt={},rows=[],q=EV.q.toLowerCase();
      stateKeys().forEach(function(k){var x=E.SL[k];if(!x)return;var p=SLP[x.status];cnt[x.status]=(cnt[x.status]||0)+1;
        var open=x.status==='permitted'||x.status==='no_exclusion';
        if(EV.slf==='open'&&!open)return;if(EV.slf==='closed'&&open)return;if(EV.slf.indexOf('st:')===0&&x.status!==EV.slf.slice(3))return;
        if(q&&D.names[k].toLowerCase().indexOf(q)<0)return;
        rows.push('<tr><td>'+esc(D.names[k])+'</td><td><span class="reg-pill '+p[0]+'">'+p[1]+'</span></td><td>'+(x.url?link(x.cite,x.url):esc(x.cite))+(x.note?'<small>'+esc(x.note)+'</small>':'')+'</td></tr>')});
      var tiles=[['st:permitted','permitted','specifically allowed'],['st:no_exclusion','no_exclusion','no A&H exclusion found'],['st:limited','limited','limited'],['st:excluded','excluded','closed to A&H'],['st:unknown','unknown','no information found']];
      h+='<div class="reg-bar"><div class="reg-f"><span class="reg-lbl">Show</span><div class="reg-chips"><button type="button" class="reg-chip" data-slf="all" aria-pressed="'+(EV.slf==='all')+'">All</button><button type="button" class="reg-chip" data-slf="open" aria-pressed="'+(EV.slf==='open')+'">Where A&amp;H is available</button><button type="button" class="reg-chip" data-slf="closed" aria-pressed="'+(EV.slf==='closed')+'">Closed or limited</button></div></div><div class="reg-f reg-grow"><label for="eQ">Find a state</label><input id="eQ" type="search" value="'+esc(EV.q)+'" placeholder="Type a name" autocomplete="off"></div></div>';
      h+='<div class="reg-tiles">'+tiles.map(function(t){return '<button type="button" class="reg-tile" data-slf="'+t[0]+'" aria-pressed="'+(EV.slf===t[0])+'"><b>'+(cnt[t[1]]||0)+'</b><span>'+t[2]+'</span></button>'}).join('')+'</div>';
      h+='<div class="reg-tw"><table class="reg-t"><thead><tr><th scope="col">State</th><th scope="col">Status</th><th scope="col">Authority and notes</th></tr></thead><tbody>'+(rows.join('')||'<tr><td colspan="3">No states match this filter.</td></tr>')+'</tbody></table></div>';
      return h;
    }
    /* by group type */
    var types=groupTypes(line),t=EV.type[line];if(types.indexOf(t)<0)t=EV.type[line]=types[0];
    var q2=EV.q.toLowerCase(),n={Listed:0,Discretionary:0,none:0},rows2=[];
    stateKeys().forEach(function(k){var e=E.D[k]&&E.D[k][line];if(!e)return;var p=gstatus(e,t,line);
      if(p[1]==='Listed')n.Listed++;if(p[1]==='Discretionary')n.Discretionary++;if(p[1]==='No information found')n.none++;
      var f=EV.f;
      if(f==='yes'&&['Listed','Any group','Via group life'].indexOf(p[1])<0)return;
      if(f==='listed'&&p[1]!=='Listed')return;if(f==='disc'&&p[1]!=='Discretionary')return;if(f==='none'&&p[1]!=='No information found')return;
      if(q2&&D.names[k].toLowerCase().indexOf(q2)<0)return;
      var hit=e.g.filter(function(g){return g[0]===t||(p[1]==='Any group'&&g[0]===ANYG)})[0];
      rows2.push('<tr><td><a href="#" data-est="'+k+'">'+esc(D.names[k])+'</a></td><td><span class="reg-pill '+p[0]+'">'+p[1]+'</span>'+(hit&&hit[1]?'<small>'+esc(hit[1])+'</small>':'')+'</td><td>'+(p[1]==='No information found'?'No statute located. <a href="https://content.naic.org/state-insurance-departments" target="_blank" rel="noopener">Contact the insurance department</a>':link(e.cite,e.url))+'</td></tr>')});
    h+='<div class="reg-bar"><div class="reg-f reg-grow"><label for="eType">Group type</label><select id="eType">'+types.map(function(x){return '<option'+(x===t?' selected':'')+'>'+esc(x)+'</option>'}).join('')+'</select></div>'+
      '<div class="reg-f"><span class="reg-lbl">Show</span><div class="reg-chips">'+[['all','All states'],['yes','Where eligible'],['listed','Listed by name'],['disc','Regulator approval only'],['none','No information']].map(function(c){return '<button type="button" class="reg-chip" data-ef="'+c[0]+'" aria-pressed="'+(EV.f===c[0])+'">'+c[1]+'</button>'}).join('')+'</div></div>'+
      '<div class="reg-f"><label for="eQ">Find a state</label><input id="eQ" type="search" value="'+esc(EV.q)+'" placeholder="Type a name" autocomplete="off"></div></div>';
    h+='<div class="reg-tiles"><button type="button" class="reg-tile" data-ef="listed" aria-pressed="'+(EV.f==='listed')+'"><b>'+n.Listed+'</b><span>named in '+(line==='g'?'group':'blanket')+' A&amp;H law</span></button><button type="button" class="reg-tile" data-ef="disc" aria-pressed="'+(EV.f==='disc')+'"><b>'+n.Discretionary+'</b><span>regulator approval only</span></button><button type="button" class="reg-tile" data-ef="none" aria-pressed="'+(EV.f==='none')+'"><b>'+n.none+'</b><span>no information found</span></button></div>';
    h+='<p class="reg-sum">'+rows2.length+' of '+stateKeys().filter(function(k){return E.D[k]}).length+' jurisdictions shown for <strong>'+esc(t)+'</strong>. Click a state to see its full list.</p>';
    h+='<div class="reg-tw"><table class="reg-t"><thead><tr><th scope="col">State</th><th scope="col">Status</th><th scope="col">Citation</th></tr></thead><tbody>'+(rows2.join('')||'<tr><td colspan="3">No states match this filter.</td></tr>')+'</tbody></table></div>';
    h+='<p class="reg-from"><strong>Listed:</strong> named in the code. <strong>Any group:</strong> the code accepts any bona fide group. <strong>Via group life:</strong> eligible through the group life sections. <strong>Discretionary:</strong> only with regulator approval. <strong>Not listed:</strong> not named and no catch all. <strong>No information found:</strong> contact the department.</p>';
    return h;
  }
  function renderElig(){
    if(!E){$('eligOut').innerHTML='<p class="reg-sum">Loading the eligibility data.</p>';return}
    if(E.missing){$('eligOut').innerHTML='<div class="reg-empty">The group and blanket eligibility data could not be loaded. Refresh the page to try again.</div>';return}
    var top='<div class="reg-bar"><div class="reg-f"><span class="reg-lbl">Line</span><div class="reg-chips">'+
      [['g','Group A&amp;H'],['b','Blanket A&amp;H'],['sl','A&amp;H surplus lines']].map(function(c){var on=c[0]==='sl'?EV.view==='sl':(EV.view!=='sl'&&EV.line===c[0]);return '<button type="button" class="reg-chip" data-eline="'+c[0]+'" aria-pressed="'+on+'">'+c[1]+'</button>'}).join('')+'</div></div>'+
      (EV.view==='sl'?'':'<div class="reg-f"><span class="reg-lbl">View</span><div class="reg-chips"><button type="button" class="reg-chip" data-eview="type" aria-pressed="'+(EV.view==='type')+'">By group type</button><button type="button" class="reg-chip" data-eview="state" aria-pressed="'+(EV.view==='state')+'">By state</button></div></div>')+'</div>';
    var focus=document.activeElement&&document.activeElement.id==='eQ';
    $('eligOut').innerHTML=top+eligBody()+'<p class="reg-from">Statutes and rules read on public code sites in '+esc(E.reviewed||'September 2026')+'. Not covered: bulletins and department interpretations, extraterritorial and out of state group rules, ACA and ERISA overlays, and rate or form filing requirements.</p>';
    if(focus&&$('eQ')){var i=$('eQ');i.focus();i.setSelectionRange(i.value.length,i.value.length)}
  }
  function wireElig(){
    var o=$('eligOut');
    o.addEventListener('click',function(e){var b=e.target.closest('button,a[data-est]');if(!b)return;
      if(b.dataset.eline){if(b.dataset.eline==='sl'){EV.view='sl'}else{EV.line=b.dataset.eline;if(EV.view==='sl')EV.view='type'}EV.q='';renderElig();return}
      if(b.dataset.eview){EV.view=b.dataset.eview;renderElig();return}
      if(b.dataset.ef){EV.f=(EV.f===b.dataset.ef&&b.classList.contains('reg-tile'))?'all':b.dataset.ef;renderElig();return}
      if(b.dataset.slf){EV.slf=(EV.slf===b.dataset.slf&&b.classList.contains('reg-tile'))?'all':b.dataset.slf;renderElig();return}
      if(b.dataset.est){e.preventDefault();EV.st=b.dataset.est;EV.view='state';renderElig();o.scrollIntoView({block:'start'})}});
    o.addEventListener('change',function(e){if(e.target.id==='eType'){EV.type[EV.line]=e.target.value;renderElig()}if(e.target.id==='eSt'){EV.st=e.target.value;renderElig()}});
    o.addEventListener('input',function(e){if(e.target.id==='eQ'){EV.q=e.target.value;renderElig()}});
  }

  /* ---------- tabs and wiring ---------- */
  var TABS=[['tNew','vNew'],['tState','vState'],['tCompare','vCompare'],['tElig','vElig'],['tAbout','vAbout']];
  function tab(id){TABS.forEach(function(t){var on=t[0]===id;$(t[0]).setAttribute('aria-selected',String(on));$(t[1]).hidden=!on});
    if(id==='tState')renderState();if(id==='tCompare')renderCompare();if(id==='tElig')renderElig()}
  function wire(){
    TABS.forEach(function(t){$(t[0]).onclick=function(){tab(t[0])}});
    wireElig();
    [].forEach.call(document.querySelectorAll('.reg-chip[data-k]'),function(b){b.onclick=function(){st.k=b.dataset.k;renderNew()}});
    $('fTopic').onchange=function(){st.topic=this.value;renderNew()};
    $('fJur').onchange=function(){st.jur=this.value;renderNew()};
    $('fQ').oninput=function(){st.q=this.value.trim();renderNew()};
    var sk=stateKeys();
    $('fState').innerHTML='<optgroup label="States and D.C.">'+sk.filter(function(k){return !/^(AS|GU|MP|PR|VI)$/.test(k)}).map(function(k){return '<option value="'+k+'">'+esc(D.names[k])+'</option>'}).join('')+'</optgroup><optgroup label="U.S. territories">'+sk.filter(function(k){return /^(AS|GU|MP|PR|VI)$/.test(k)}).map(function(k){return '<option value="'+k+'">'+esc(D.names[k])+'</option>'}).join('')+'</optgroup>';
    $('fState').onchange=renderState;
    $('fCmp').innerHTML=CMP.map(function(c){return '<option value="'+c[0]+'">'+esc(c[1])+'</option>'}).join('');
    $('fCmp').value='travel';
    $('fCmp').onchange=renderCompare;$('fCmpQ').oninput=renderCompare;$('fGT').onchange=renderCompare;
    $('cmpBody').addEventListener('click',function(e){var a=e.target.closest('a[data-st]');if(!a)return;e.preventDefault();$('fState').value=a.dataset.st;tab('tState');window.scrollTo({top:0})});
  }
  function route(){
    var h=location.hash.slice(1);
    if(/^state-[A-Z]{2}$/.test(h)){$('fState').value=h.slice(6);tab('tState');return}
    if(h==='eligibility'){tab('tElig');return}
    if(h==='compare'){tab('tCompare');return}
    var cm=h.match(/^compare-([a-z0-9_]+)$/);if(cm){$('fCmp').value=cm[1];tab('tCompare');return}
    if(h){var el=document.getElementById(h);if(el&&el.classList.contains('reg-item')){tab('tNew');el.scrollIntoView({block:'start'});el.style.boxShadow='0 0 0 3px #c8553d';}}
  }
  function start(){
    Promise.all([fetch('/assets/data/regulatory.json?v=20261209a').then(function(r){if(!r.ok)throw 0;return r.json()})]).then(function(r){
      D=r[0];$('regUpd').textContent=fmt(D.updated);
      fillNewFilters();wire();loadThreads();window.addEventListener('hashchange',route);$('regApp').hidden=false;$('regLoad').hidden=true;renderNew();route();
      fetch('/assets/data/eligibility.json?v=20261209b').then(function(x){if(!x.ok)throw 0;return x.json()}).then(function(j){E=j;
        if(!$('vState').hidden)renderState();if(!$('vCompare').hidden)renderCompare();if(!$('vElig').hidden)renderElig()}).catch(function(){E={D:{},SL:{},TYPES:{},missing:true};if(!$('vElig').hidden)renderElig();if(!$('vState').hidden)renderState();if(!$('vCompare').hidden)renderCompare()});
    }).catch(function(){$('regLoad').textContent='The regulatory data could not be loaded. Refresh the page to try again.'});
  }
  function wait(n){if(document.documentElement.classList.contains('is-member'))return start();if(n>60)return;setTimeout(function(){wait(n+1)},250)}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',function(){wait(0)});else wait(0);
})();
