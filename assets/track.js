/* ASRA visit counter. Records one row per page view in our own Supabase table (see supabase/analytics.sql).
   No advertising cookies, no third party tools. Skips the Board Desk, robots, Do Not Track and Global Privacy Control,
   and any browser where the board chose "Do not count my visits" (localStorage asra_notrack). */
(function(){
  try{
    if(!/(^|\.)asrassociation\.com$/.test(location.hostname))return;
    var p=location.pathname;if(/^\/(board-desk|approve)(\/|$)/.test(p))return;
    if(localStorage.getItem('asra_notrack'))return;
    if(navigator.doNotTrack==='1'||window.doNotTrack==='1'||navigator.globalPrivacyControl)return;
    if(navigator.webdriver||/bot|crawl|spider|slurp|headless|lighthouse|preview|monitor|pingdom|facebookexternalhit/i.test(navigator.userAgent||''))return;
    var cfg=window.ASRA_SUPABASE;if(!cfg)return;
    var last=sessionStorage.getItem('asra_lv');var now=Date.now();
    if(last){var l=last.split('|');if(l[0]===p&&now-(+l[1])<5000)return}
    sessionStorage.setItem('asra_lv',p+'|'+now);
    var vid=localStorage.getItem('asra_vid');
    if(!vid){vid=(window.crypto&&crypto.randomUUID)?crypto.randomUUID():(Math.random().toString(36).slice(2)+now.toString(36));localStorage.setItem('asra_vid',vid)}
    var email=null;
    try{for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(/^sb-.*-auth-token$/.test(k)){var s=JSON.parse(localStorage.getItem(k));var u=s&&(s.user||(s.currentSession&&s.currentSession.user));if(u&&u.email){email=u.email;break}}}}catch(e){}
    var ref='';try{if(document.referrer){var r=new URL(document.referrer);ref=r.hostname.replace(/^www\./,'')}}catch(e){}
    try{var q=new URLSearchParams(location.search).get('utm_source');if(q)ref=('utm:'+q).slice(0,60)}catch(e){}
    var w=window.innerWidth||0;
    var row={path:p.slice(0,300),referrer:ref||null,visitor_id:vid,member_email:email,device:w<768?'mobile':(w<1100?'tablet':'desktop'),tz:(Intl.DateTimeFormat().resolvedOptions().timeZone||'').slice(0,60)||null,lang:(navigator.language||'').slice(0,20)||null};
    fetch(cfg.url+'/rest/v1/page_views',{method:'POST',keepalive:true,headers:{'apikey':cfg.anonKey,'Content-Type':'application/json','Prefer':'return=minimal'},body:JSON.stringify(row)}).catch(function(){});
  }catch(e){}
})();
