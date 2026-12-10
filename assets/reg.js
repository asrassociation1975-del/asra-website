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

  /* ---------- eligibility tab ---------- */
  function renderElig(){
    if(!E){$('eligOut').innerHTML='<p class="reg-sum">Loading the eligibility data.</p>';return}
    if(E.missing){$('eligOut').innerHTML='<div class="reg-empty">The group and blanket eligibility data is being added. Check back shortly.</div>';return}
    var k=$('fEligState')?$('fEligState').value:'AL';
    var opts=stateKeys().filter(function(x){return E.D[x]}).map(function(x){return '<option value="'+x+'"'+(x===k?' selected':'')+'>'+esc(D.names[x])+'</option>'}).join('');
    $('eligOut').innerHTML='<div class="reg-bar"><div class="reg-f"><label for="fEligState">State</label><select id="fEligState">'+opts+'</select></div></div><div class="reg-grid">'+eligCards(k)+'</div><p class="reg-from">Statutes and rules read on public code sites in '+esc(E.reviewed||'September 2026')+'. Not covered: bulletins and department interpretations, extraterritorial and out of state group rules, ACA and ERISA overlays, and rate or form filing requirements. Use Compare states to see one group type across every state.</p>';
    $('fEligState').onchange=renderElig;
  }

  /* ---------- tabs and wiring ---------- */
  var TABS=[['tNew','vNew'],['tState','vState'],['tCompare','vCompare'],['tElig','vElig'],['tAbout','vAbout']];
  function tab(id){TABS.forEach(function(t){var on=t[0]===id;$(t[0]).setAttribute('aria-selected',String(on));$(t[1]).hidden=!on});
    if(id==='tState')renderState();if(id==='tCompare')renderCompare();if(id==='tElig')renderElig()}
  function wire(){
    TABS.forEach(function(t){$(t[0]).onclick=function(){tab(t[0])}});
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
