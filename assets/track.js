/* ASRA visit counter. Records page views (supabase/analytics.sql) and actions on the page (supabase/analytics-events.sql)
   in our own Supabase tables. No advertising cookies, no third party tools, no IP addresses, and never what anyone types
   into a form, only that a form was sent. Skips the Board Desk, robots, Do Not Track and Global Privacy Control,
   and any browser where the board chose "Do not count my visits" (localStorage asra_notrack). */
(function(){
  try{
    if(!/(^|\.)asrassociation\.com$/.test(location.hostname))return;
    var p=location.pathname;if(/^\/(board-desk|approve)(\/|$)/.test(p))return;
    if(localStorage.getItem('asra_notrack'))return;
    if(navigator.doNotTrack==='1'||window.doNotTrack==='1'||navigator.globalPrivacyControl)return;
    if(navigator.webdriver||/bot|crawl|spider|slurp|headless|lighthouse|preview|monitor|pingdom|facebookexternalhit/i.test(navigator.userAgent||''))return;
    var cfg=window.ASRA_SUPABASE;if(!cfg)return;
    var now=Date.now();
    var vid=localStorage.getItem('asra_vid');
    if(!vid){vid=(window.crypto&&crypto.randomUUID)?crypto.randomUUID():(Math.random().toString(36).slice(2)+now.toString(36));localStorage.setItem('asra_vid',vid)}
    function who(){try{for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(/^sb-.*-auth-token$/.test(k)){var s=JSON.parse(localStorage.getItem(k));var u=s&&(s.user||(s.currentSession&&s.currentSession.user));if(u&&u.email)return u.email}}}catch(e){}return null}
    function post(table,row){try{fetch(cfg.url+'/rest/v1/'+table,{method:'POST',keepalive:true,headers:{'apikey':cfg.anonKey,'Content-Type':'application/json','Prefer':'return=minimal'},body:JSON.stringify(row)}).catch(function(){})}catch(e){}}
    function cut(s,n){s=String(s==null?'':s).replace(/\s+/g,' ').trim();return s?s.slice(0,n):null}

    /* page view: once per page load, ignoring quick reloads of the same page */
    var last=sessionStorage.getItem('asra_lv');
    var dup=false;if(last){var l=last.split('|');if(l[0]===p&&now-(+l[1])<5000)dup=true}
    sessionStorage.setItem('asra_lv',p+'|'+now);
    if(!dup){
      var ref='';try{if(document.referrer){var r=new URL(document.referrer);ref=r.hostname.replace(/^www\./,'')}}catch(e){}
      try{var q=new URLSearchParams(location.search).get('utm_source');if(q)ref=('utm:'+q).slice(0,60)}catch(e){}
      var w=window.innerWidth||0;
      post('page_views',{path:p.slice(0,300),referrer:ref||null,visitor_id:vid,member_email:who(),device:w<768?'mobile':(w<1100?'tablet':'desktop'),tz:(Intl.DateTimeFormat().resolvedOptions().timeZone||'').slice(0,60)||null,lang:(navigator.language||'').slice(0,20)||null});
    }

    /* actions */
    function ev(kind,label,target,extra){var row={kind:kind,label:cut(label,200),target:cut(target,300),path:p.slice(0,300),visitor_id:vid,member_email:who()};if(extra)for(var k in extra)row[k]=extra[k];post('site_events',row)}
    var FILE=/\.(pdf|xlsx?|docx?|pptx?|csv|zip)(\?|#|$)/i;
    document.addEventListener('click',function(e){
      try{
        var t=e.target;if(!t||!t.closest)return;
        if(t.closest('#tourBtn,.tourbtn')){ev('tour','Take a Tour',null);return}
        var a=t.closest('a[href]');
        if(a){
          var h=a.getAttribute('href')||'',txt=a.textContent||a.getAttribute('aria-label')||'';
          if(/^mailto:/i.test(h)){ev('contact','Email',h.replace(/^mailto:/i,'').split('?')[0]);return}
          if(/^tel:/i.test(h)){ev('contact','Phone',h.replace(/^tel:/i,''));return}
          var u;try{u=new URL(h,location.href)}catch(x){return}
          if(FILE.test(u.pathname)){ev('download',txt||u.pathname.split('/').pop(),u.href);return}
          if(/^https?:$/.test(u.protocol)&&!/(^|\.)asrassociation\.com$/.test(u.hostname)){ev('outbound',txt,u.href);return}
          return;
        }
        var b=t.closest('button');
        if(b){var bt=cut(b.textContent||b.getAttribute('aria-label'),80)||'';
          if(/^(download|excel|pdf|powerpoint|word)\b/i.test(bt)){var h1=document.querySelector('h1');ev('download',(h1?cut(h1.textContent,60)+': ':'')+bt,null)}}
      }catch(x){}
    },true);
    /* search and filter boxes: the words typed into a search or filter box, and the choice made in a filter menu.
       Never fields inside a form that asks for email, a password or a phone number. */
    function privateForm(el){var f=el.closest&&el.closest('form');return !!(f&&f.querySelector('input[type=email],input[type=password],input[type=tel]'))}
    function nameOf(el){var lab=el.id&&document.querySelector('label[for="'+el.id+'"]');return cut((lab&&lab.textContent)||el.getAttribute('aria-label')||el.getAttribute('placeholder')||el.id||el.name,80)}
    document.addEventListener('change',function(e){
      try{
        var el=e.target;if(!el||privateForm(el))return;
        if(el.tagName==='SELECT'){var o=el.options[el.selectedIndex];if(!o||el.selectedIndex===0)return;ev('filter',(nameOf(el)||'Menu')+': '+cut(o.textContent,100),el.id||null);return}
        if(el.tagName==='INPUT'&&/^(search|text)$/i.test(el.type||'text')){
          var tag=(el.id||'')+' '+(el.name||'')+' '+(el.getAttribute('placeholder')||'')+' '+(el.getAttribute('aria-label')||'');
          if(!/search|filter|find|look|type a|carrier|company|keyword/i.test(tag))return;
          var v=cut(el.value,80);if(v&&v.length>1)ev('search',v,nameOf(el));
        }
      }catch(x){}
    },true);
    /* forms sent: only which form, never what was in it */
    document.addEventListener('submit',function(e){
      try{var f=e.target;var h=f.closest&&f.closest('section,main,div');var hd=h&&h.querySelector('h1,h2,h3,legend');ev('form',cut(f.getAttribute('aria-label')||f.id||(hd&&hd.textContent)||'Form',120),null)}catch(x){}
    },true);
    /* time on page (while the tab is in view) and how far down the page people scroll */
    var shown=document.visibilityState==='visible'?Date.now():0,spent=0,deep=0,sent=false;
    function depth(){var de=document.documentElement,b=document.body;var hgt=Math.max(de.scrollHeight,b?b.scrollHeight:0)-window.innerHeight;var d=hgt>0?Math.round((window.scrollY||de.scrollTop)/hgt*100):100;if(d>deep)deep=Math.min(100,Math.max(0,d))}
    window.addEventListener('scroll',function(){depth()},{passive:true});setTimeout(depth,1500);
    document.addEventListener('visibilitychange',function(){if(document.visibilityState==='visible'){shown=Date.now()}else{if(shown){spent+=Date.now()-shown;shown=0}flush()}});
    function flush(){if(sent)return;var s=Math.round((spent+(shown?Date.now()-shown:0))/1000);if(s<2)return;sent=true;ev('engage',null,null,{secs:Math.min(s,7200),scroll:deep})}
    window.addEventListener('pagehide',function(){if(shown){spent+=Date.now()-shown;shown=0}flush()});
  }catch(e){}
})();
