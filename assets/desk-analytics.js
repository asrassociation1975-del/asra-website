/* ASRA Board Desk, Website Analytics tab. Reads the analytics_summary function (board members only). Setup: supabase/analytics.sql. Google Analytics numbers come from the desk-ga Edge Function (supabase/functions/desk-ga, setup in README.txt). */
(function(){
"use strict";
var D=null,root=null,days=30,busy=false;
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
function n(x){return Number(x||0).toLocaleString("en-US");}
function fdt(iso){var d=new Date(iso);return isNaN(d)?"":d.toLocaleString("en-US",{month:"numeric",day:"numeric",year:"numeric",hour:"numeric",minute:"2-digit"});}
function tile(l,v,s){return '<div class="ch-tile"><div class="l">'+esc(l)+'</div><div class="n">'+n(v)+'</div>'+(s?'<div class="s">'+esc(s)+'</div>':'')+'</div>';}
function pageLink(p){return '<a href="'+esc(p)+'" target="_blank" rel="noopener">'+esc(p)+'</a>';}
function table(head,rows){
  if(!rows.length)return '<p class="sub" style="margin:8px 0 0">Nothing recorded for this period yet.</p>';
  return '<div class="table-wrap" style="max-height:420px;overflow:auto"><table class="data"><thead><tr>'+head.map(function(h,i){return '<th'+(i&&h.num?' class="num-col"':'')+'>'+esc(h.t)+'</th>';}).join("")+'</tr></thead><tbody>'+rows.join("")+'</tbody></table></div>';
}
function sec(title,sub,body,open){return '<details class="card charts-card"'+(open===false?'':' open')+'><summary class="ch-sum"><span class="ch-title">'+esc(title)+'</span><span class="ch-sub">'+esc(sub||"")+'</span></summary>'+body+'</details>';}
function chart(daily){
  if(!daily.length)return "";
  var W=900,H=190,pl=34,pb=24,pt=10,max=1;daily.forEach(function(x){if(x.views>max)max=x.views;});
  var bw=(W-pl)/daily.length,g='';
  daily.forEach(function(x,i){
    var h=(H-pb-pt)*x.views/max,hv=(H-pb-pt)*x.visitors/max,xx=pl+i*bw;
    g+='<g><title>'+esc(x.d)+': '+x.views+' views, '+x.visitors+' visitors</title><rect x="'+(xx+1)+'" y="'+(H-pb-h)+'" width="'+Math.max(bw-2,1)+'" height="'+h+'" fill="#9ec5e6"/><rect x="'+(xx+1)+'" y="'+(H-pb-hv)+'" width="'+Math.max(bw-2,1)+'" height="'+hv+'" fill="#1F4E82"/></g>';
  });
  var step=Math.max(1,Math.ceil(daily.length/8)),lab='';
  daily.forEach(function(x,i){if(i%step===0)lab+='<text x="'+(pl+i*bw)+'" y="'+(H-6)+'" font-size="11" fill="currentColor" opacity=".7">'+esc(x.d.slice(5))+'</text>';});
  return '<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Views and visitors per day" style="width:100%;height:auto;max-height:230px"><text x="0" y="'+(pt+8)+'" font-size="11" fill="currentColor" opacity=".7">'+max+'</text><line x1="'+pl+'" x2="'+W+'" y1="'+(H-pb)+'" y2="'+(H-pb)+'" stroke="currentColor" opacity=".25"/>'+g+lab+'</svg><p class="sub" style="margin:4px 0 0"><span style="color:#9ec5e6">&#9632;</span> Views &nbsp; <span style="color:#1F4E82">&#9632;</span> Visitors</p>';
}
function secs(x){x=Math.round(x||0);return x<60?x+" sec":Math.floor(x/60)+" min "+(x%60)+" sec";}
var KIND={outbound:"Clicked out",download:"Download",contact:"Email or phone",search:"Searched",filter:"Filtered",form:"Sent a form",tour:"Took the tour"};
function actions(e){
  if(e===undefined)return "";
  if(e===null)return '<div class="card"><p class="sub" style="margin:0">Action tracking (clicks, downloads, searches, time on page) is not switched on in Supabase yet. Run supabase/analytics-events.sql once.</p></div>';
  var t=e.totals||{},h='<div class="ch-tiles">'+tile("Clicks to other sites",t.outbound,"Member company and event links")+tile("Downloads",t.downloads)+tile("Searches",t.searches,"Words typed in search boxes")+tile("Forms sent",t.forms)+'<div class="ch-tile"><div class="l">Average time on a page</div><div class="n">'+esc(secs(t.avg_secs))+'</div><div class="s">While the page is on screen</div></div>'+'<div class="ch-tile"><div class="l">Average scroll</div><div class="n">'+n(t.avg_scroll)+'%</div><div class="s">How far down people read</div></div></div>';
  h+=sec("Clicks to other websites","Which outside sites people went to from ASRA, such as member companies and event pages",table([{t:"Website"},{t:"Clicks",num:1},{t:"Visitors",num:1},{t:"Last clicked from"}],(e.outbound||[]).map(function(m){return '<tr><td>'+esc(m.site)+'</td><td class="num-col">'+n(m.clicks)+'</td><td class="num-col">'+n(m.visitors)+'</td><td>'+pageLink(m.last_from)+'</td></tr>';})));
  h+=sec("Time on page and scroll","Average time with the page on screen, and how far down people scrolled",table([{t:"Page"},{t:"Visits",num:1},{t:"Average time",num:1},{t:"Average scroll",num:1}],(e.engagement||[]).map(function(m){return '<tr><td>'+pageLink(m.page)+'</td><td class="num-col">'+n(m.visits)+'</td><td class="num-col">'+esc(secs(m.avg_secs))+'</td><td class="num-col">'+n(m.avg_scroll)+'%</td></tr>';})));
  h+=sec("What people searched for","Words typed into search and filter boxes on the site",table([{t:"Search"},{t:"Times",num:1},{t:"Page"}],(e.searches||[]).map(function(m){return '<tr><td>'+esc(m.term)+'</td><td class="num-col">'+n(m.times)+'</td><td>'+pageLink(m.page)+'</td></tr>';})),false);
  h+=sec("Filters used","Menu choices on pages such as the events and A&H data pages",table([{t:"Page"},{t:"Choice"},{t:"Times",num:1}],(e.filters||[]).map(function(m){return '<tr><td>'+pageLink(m.page)+'</td><td>'+esc(m.choice)+'</td><td class="num-col">'+n(m.times)+'</td></tr>';})),false);
  h+=sec("Downloads","Files and data downloads",table([{t:"Item"},{t:"Downloads",num:1},{t:"Visitors",num:1}],(e.downloads||[]).map(function(m){return '<tr><td>'+esc(m.item)+'</td><td class="num-col">'+n(m.clicks)+'</td><td class="num-col">'+n(m.visitors)+'</td></tr>';})),false);
  h+=sec("Email and phone clicks","Email addresses and phone numbers people clicked",table([{t:"Address or number"},{t:"Clicks",num:1},{t:"Last clicked from"}],(e.contacts||[]).map(function(m){return '<tr><td>'+esc(m.target)+'</td><td class="num-col">'+n(m.clicks)+'</td><td>'+pageLink(m.last_from)+'</td></tr>';})),false);
  h+=sec("Forms sent","Which forms were sent. What people typed is never recorded"+(e.tours?". The site tour was started "+n(e.tours)+" times":""),table([{t:"Form"},{t:"Page"},{t:"Sent",num:1}],(e.forms||[]).map(function(m){return '<tr><td>'+esc(m.form)+'</td><td>'+pageLink(m.page)+'</td><td class="num-col">'+n(m.submits)+'</td></tr>';})),false);
  h+=sec("Recent member actions","Latest 50 actions by signed in members",table([{t:"When"},{t:"Member"},{t:"Action"},{t:"What"},{t:"Page"}],(e.member_actions||[]).map(function(m){return '<tr><td>'+esc(fdt(m.at))+'</td><td>'+esc(m.email)+'</td><td>'+esc(KIND[m.kind]||m.kind)+'</td><td>'+esc(m.what)+'</td><td>'+pageLink(m.path)+'</td></tr>';})),false);
  return h;
}
var GA,gaSeq=0;
function fsec(t){return t?fdt(t):"";}
function gaHtml(){
  var head='<h3 style="margin:0 0 6px">Google Analytics</h3>';
  if(GA===undefined)return '<div class="card">'+head+'<p class="sub" style="margin:0">Loading Google Analytics...</p></div>';
  if(!GA||GA.error){
    var m=!GA?"Google Analytics data could not be loaded right now.":GA.error==="setup"?"Google Analytics is not connected yet. "+(GA.message||""):GA.error==="Board members only."?"Only board members can see Google Analytics numbers.":"Google Analytics data could not be loaded right now. "+(GA.message||"");
    return '<div class="card">'+head+'<p style="margin:0">'+esc(m)+'</p><p class="sub" style="margin:6px 0 0">The rest of this tab is not affected. Setup steps are in README.txt in the website project.</p></div>';
  }
  var t=GA.totals||{},per=t.sessions?(t.views/t.sessions).toFixed(1):"0";
  var h='<div class="card" style="margin-bottom:0">'+head+'<p class="sub" style="margin:0 0 8px">Numbers from Google for the same period, refreshed every 15 minutes'+(GA.fetched_at?" (last updated "+esc(fsec(GA.fetched_at))+")":"")+'. They will not match ASRA&rsquo;s own counts above, and that is expected: ad blockers and some browsers block Google but not our counter; Google and ASRA screen out bots in different ways; Google counts users and sessions by its own rules; the &ldquo;Do not count my visits&rdquo; box below only affects ASRA&rsquo;s counts; and Google&rsquo;s reports can run a day or two behind. Both skip visitors who send Do Not Track or Global Privacy Control.</p>';
  if(GA.stale)h+='<p class="sub" style="margin:0 0 8px;color:#b3261e">Google could not be reached just now, so these are the last saved numbers. '+esc(GA.stale)+'</p>';
  h+='<div class="ch-tiles">'+tile("Users",t.users,"Counted by Google")+tile("New users",t.new_users)+tile("Sessions",t.sessions,"Visits")+tile("Page views",t.views)+'<div class="ch-tile"><div class="l">Views per session</div><div class="n">'+per+'</div></div></div></div>';
  h+=sec("Google: top pages","Top 25 by page views",table([{t:"Page"},{t:"Views",num:1},{t:"Users",num:1}],(GA.pages||[]).map(function(m){return '<tr><td>'+pageLink(m.path)+'</td><td class="num-col">'+n(m.views)+'</td><td class="num-col">'+n(m.users)+'</td></tr>';})),false);
  h+=sec("Google: where visitors came from","Source and medium, top 15 by sessions",table([{t:"Source and medium"},{t:"Sessions",num:1},{t:"Users",num:1}],(GA.sources||[]).map(function(m){return '<tr><td>'+esc(m.source)+'</td><td class="num-col">'+n(m.sessions)+'</td><td class="num-col">'+n(m.users)+'</td></tr>';})),false);
  h+=sec("Google: countries","Top 15 by users",table([{t:"Country"},{t:"Users",num:1},{t:"Sessions",num:1}],(GA.countries||[]).map(function(m){return '<tr><td>'+esc(m.country)+'</td><td class="num-col">'+n(m.users)+'</td><td class="num-col">'+n(m.sessions)+'</td></tr>';})),false);
  h+=sec("Google: devices","Desktop, mobile and tablet",table([{t:"Device"},{t:"Users",num:1},{t:"Sessions",num:1}],(GA.devices||[]).map(function(m){return '<tr><td>'+esc(m.device?m.device.charAt(0).toUpperCase()+m.device.slice(1):"")+'</td><td class="num-col">'+n(m.users)+'</td><td class="num-col">'+n(m.sessions)+'</td></tr>';})),false);
  return h;
}
function paintGA(){var b=document.getElementById("gaBox");if(b)b.innerHTML=gaHtml();}
function loadGA(){
  var my=++gaSeq;GA=undefined;paintGA();
  var done=function(v){if(my!==gaSeq)return;GA=v;paintGA();};
  try{
    D.client.functions.invoke("desk-ga",{body:{days:days}}).then(function(r){
      if(r&&r.data)return done(r.data);
      var ctx=r&&r.error&&r.error.context;
      if(ctx&&ctx.json)return ctx.json().then(done,function(){done(null);});
      done(null);
    },function(){done(null);});
  }catch(e){done(null);}
}
var EV;
function render(d,err){
  if(!root)return;
  var ctl='<div class="ch-controls"><label for="anDays" style="font-weight:600">Period</label><select id="anDays">'+[[7,"Last 7 days"],[30,"Last 30 days"],[90,"Last 90 days"],[365,"Last 12 months"]].map(function(o){return '<option value="'+o[0]+'"'+(o[0]===days?' selected':'')+'>'+o[1]+'</option>';}).join("")+'</select><button type="button" class="btn secondary small" id="anRefresh">Refresh</button></div>';
  if(err){root.innerHTML='<div class="ch-wrap">'+ctl+'<div class="card"><p>'+esc(err)+'</p><p class="sub">If this is the first time, the analytics setup in Supabase may not have been run yet.</p></div></div>';bind();return;}
  if(!d){root.innerHTML='<div class="ch-wrap">'+ctl+'<p class="sub">Loading...</p></div>';bind();return;}
  var t=d.totals||{},ret=Math.max((t.visitors||0)-(d.new_visitors||0),0),per=t.visitors?(t.views/t.visitors).toFixed(1):"0";
  var h='<div class="ch-wrap">'+ctl;
  h+='<div class="ch-tiles">'+tile("Page views",t.views)+tile("Visitors",t.visitors,"Unique browsers")+tile("New visitors",d.new_visitors,"First visit in this period")+tile("Returning",ret)+tile("Signed in members",t.members)+'<div class="ch-tile"><div class="l">Views per visitor</div><div class="n">'+per+'</div></div></div>';
  h+=actions(EV);
  var CL="https://clarity.microsoft.com/projects/view/zsjfrkamss/";
  h+='<div class="card"><h3 style="margin:0 0 6px">Microsoft Clarity</h3><p class="sub" style="margin:0 0 10px">Session recordings, heatmaps and AI summaries of how visitors use the site. Clarity is installed on every public page and runs alongside the counts above. Visitors who send Do Not Track or Global Privacy Control are not recorded. Data can take up to two hours to appear after changes.</p><div style="display:flex;flex-wrap:wrap;gap:8px"><a class="btn secondary small" href="'+CL+'dashboard" target="_blank" rel="noopener">Dashboard</a><a class="btn secondary small" href="'+CL+'recordings" target="_blank" rel="noopener">Recordings</a><a class="btn secondary small" href="'+CL+'heatmaps" target="_blank" rel="noopener">Heatmaps</a></div><p class="sub" style="margin:8px 0 0">Sign in to Clarity with the ASRAssociation Microsoft account.</p></div>';
  h+='<div id="gaBox">'+gaHtml()+'</div>';
  h+=sec("Views per day","Eastern time",chart(d.daily||[]));
  h+=sec("Members who visited","Signed in members only; guests cannot be named",table([{t:"Member email"},{t:"Page views",num:1},{t:"Pages",num:1},{t:"Last seen"}],(d.members||[]).map(function(m){return '<tr><td>'+esc(m.email)+'</td><td class="num-col">'+n(m.views)+'</td><td class="num-col">'+n(m.pages)+'</td><td>'+esc(fdt(m.last_seen))+'</td></tr>';})));
  h+=sec("Recent member activity","Latest 40 views by signed in members",table([{t:"When"},{t:"Member"},{t:"Page"}],(d.recent||[]).map(function(m){return '<tr><td>'+esc(fdt(m.viewed_at))+'</td><td>'+esc(m.email)+'</td><td>'+pageLink(m.path)+'</td></tr>';})),false);
  h+=sec("Top pages","Top 25",table([{t:"Page"},{t:"Views",num:1},{t:"Visitors",num:1}],(d.pages||[]).map(function(m){return '<tr><td>'+pageLink(m.path)+'</td><td class="num-col">'+n(m.views)+'</td><td class="num-col">'+n(m.visitors)+'</td></tr>';})));
  h+=sec("Where visitors came from","Other websites and campaign tags; visits within asrassociation.com are left out",table([{t:"Source"},{t:"Views",num:1},{t:"Visitors",num:1}],(d.sources||[]).map(function(m){return '<tr><td>'+esc(m.source)+'</td><td class="num-col">'+n(m.views)+'</td><td class="num-col">'+n(m.visitors)+'</td></tr>';})));
  h+=sec("Devices","",table([{t:"Device"},{t:"Views",num:1}],(d.devices||[]).map(function(m){return '<tr><td>'+esc(m.device)+'</td><td class="num-col">'+n(m.views)+'</td></tr>';})),false);
  h+=sec("Where visitors are (by time zone)","A rough guide to location. We do not store IP addresses",table([{t:"Time zone"},{t:"Views",num:1},{t:"Visitors",num:1}],(d.regions||[]).map(function(m){return '<tr><td>'+esc(m.tz)+'</td><td class="num-col">'+n(m.views)+'</td><td class="num-col">'+n(m.visitors)+'</td></tr>';})),false);
  var off=false;try{off=!!localStorage.getItem("asra_notrack");}catch(e){}
  h+='<div class="card"><label style="display:flex;gap:8px;align-items:flex-start"><input type="checkbox" id="anSkip"'+(off?' checked':'')+'><span>Do not count my visits from this browser. Use this on every computer you use so your own browsing does not inflate the numbers.</span></label><p class="sub" style="margin:8px 0 0">Clicks, downloads, searches and time on page are recorded the same way. What people type into forms is never recorded. Counts leave out the Board Desk itself, search engine robots, and anyone whose browser sends Do Not Track or Global Privacy Control. Numbers began when tracking was switched on.</p></div></div>';
  root.innerHTML=h;bind();
}
function bind(){
  var s=document.getElementById("anDays");if(s)s.onchange=function(){days=+s.value;load();};
  var r=document.getElementById("anRefresh");if(r)r.onclick=load;
  var k=document.getElementById("anSkip");if(k)k.onchange=function(){try{if(k.checked)localStorage.setItem("asra_notrack","1");else localStorage.removeItem("asra_notrack");}catch(e){}};
}
function load(){
  if(busy||!D)return;busy=true;render(null);
  loadGA();
  Promise.all([D.client.rpc("analytics_summary",{days:days}),D.client.rpc("analytics_events",{days:days}).then(function(x){return x},function(){return {error:1}})]).then(function(rs){busy=false;var r=rs[0];EV=rs[1]&&!rs[1].error?rs[1].data:null;if(r.error)render(null,"Could not load analytics: "+r.error.message);else render(r.data);},function(e){busy=false;render(null,"Could not load analytics.");});
}
function show(){
  if(!root)return;
  if(!D&&window.ASRA_DESK)D=window.ASRA_DESK;
  if(!D){root.innerHTML='<p class="sub" style="padding:12px">Signing in...</p>';window.addEventListener("asra-desk-ready",function h(){window.removeEventListener("asra-desk-ready",h);show();});return;}
  load();
}
function init(){root=document.getElementById("anRoot");}
window.ASRA_ANALYTICS={show:show};
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
})();
