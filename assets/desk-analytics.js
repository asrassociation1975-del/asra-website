/* ASRA Board Desk, Website Analytics tab. Reads the analytics_summary function (board members only). Setup: supabase/analytics.sql. */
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
function render(d,err){
  if(!root)return;
  var ctl='<div class="ch-controls"><label for="anDays" style="font-weight:600">Period</label><select id="anDays">'+[[7,"Last 7 days"],[30,"Last 30 days"],[90,"Last 90 days"],[365,"Last 12 months"]].map(function(o){return '<option value="'+o[0]+'"'+(o[0]===days?' selected':'')+'>'+o[1]+'</option>';}).join("")+'</select><button type="button" class="btn secondary small" id="anRefresh">Refresh</button></div>';
  if(err){root.innerHTML='<div class="ch-wrap">'+ctl+'<div class="card"><p>'+esc(err)+'</p><p class="sub">If this is the first time, the analytics setup in Supabase may not have been run yet.</p></div></div>';bind();return;}
  if(!d){root.innerHTML='<div class="ch-wrap">'+ctl+'<p class="sub">Loading...</p></div>';bind();return;}
  var t=d.totals||{},ret=Math.max((t.visitors||0)-(d.new_visitors||0),0),per=t.visitors?(t.views/t.visitors).toFixed(1):"0";
  var h='<div class="ch-wrap">'+ctl;
  h+='<div class="ch-tiles">'+tile("Page views",t.views)+tile("Visitors",t.visitors,"Unique browsers")+tile("New visitors",d.new_visitors,"First visit in this period")+tile("Returning",ret)+tile("Signed in members",t.members)+'<div class="ch-tile"><div class="l">Views per visitor</div><div class="n">'+per+'</div></div></div>';
  h+=sec("Views per day","Eastern time",chart(d.daily||[]));
  h+=sec("Members who visited","Signed in members only; guests cannot be named",table([{t:"Member email"},{t:"Page views",num:1},{t:"Pages",num:1},{t:"Last seen"}],(d.members||[]).map(function(m){return '<tr><td>'+esc(m.email)+'</td><td class="num-col">'+n(m.views)+'</td><td class="num-col">'+n(m.pages)+'</td><td>'+esc(fdt(m.last_seen))+'</td></tr>';})));
  h+=sec("Recent member activity","Latest 40 views by signed in members",table([{t:"When"},{t:"Member"},{t:"Page"}],(d.recent||[]).map(function(m){return '<tr><td>'+esc(fdt(m.viewed_at))+'</td><td>'+esc(m.email)+'</td><td>'+pageLink(m.path)+'</td></tr>';})),false);
  h+=sec("Top pages","Top 25",table([{t:"Page"},{t:"Views",num:1},{t:"Visitors",num:1}],(d.pages||[]).map(function(m){return '<tr><td>'+pageLink(m.path)+'</td><td class="num-col">'+n(m.views)+'</td><td class="num-col">'+n(m.visitors)+'</td></tr>';})));
  h+=sec("Where visitors came from","Other websites and campaign tags; visits within asrassociation.com are left out",table([{t:"Source"},{t:"Views",num:1},{t:"Visitors",num:1}],(d.sources||[]).map(function(m){return '<tr><td>'+esc(m.source)+'</td><td class="num-col">'+n(m.views)+'</td><td class="num-col">'+n(m.visitors)+'</td></tr>';})));
  h+=sec("Devices","",table([{t:"Device"},{t:"Views",num:1}],(d.devices||[]).map(function(m){return '<tr><td>'+esc(m.device)+'</td><td class="num-col">'+n(m.views)+'</td></tr>';})),false);
  h+=sec("Where visitors are (by time zone)","A rough guide to location. We do not store IP addresses",table([{t:"Time zone"},{t:"Views",num:1},{t:"Visitors",num:1}],(d.regions||[]).map(function(m){return '<tr><td>'+esc(m.tz)+'</td><td class="num-col">'+n(m.views)+'</td><td class="num-col">'+n(m.visitors)+'</td></tr>';})),false);
  var off=false;try{off=!!localStorage.getItem("asra_notrack");}catch(e){}
  h+='<div class="card"><label style="display:flex;gap:8px;align-items:flex-start"><input type="checkbox" id="anSkip"'+(off?' checked':'')+'><span>Do not count my visits from this browser. Use this on every computer you use so your own browsing does not inflate the numbers.</span></label><p class="sub" style="margin:8px 0 0">Counts leave out the Board Desk itself, search engine robots, and anyone whose browser sends Do Not Track or Global Privacy Control. Numbers began when tracking was switched on.</p></div></div>';
  root.innerHTML=h;bind();
}
function bind(){
  var s=document.getElementById("anDays");if(s)s.onchange=function(){days=+s.value;load();};
  var r=document.getElementById("anRefresh");if(r)r.onclick=load;
  var k=document.getElementById("anSkip");if(k)k.onchange=function(){try{if(k.checked)localStorage.setItem("asra_notrack","1");else localStorage.removeItem("asra_notrack");}catch(e){}};
}
function load(){
  if(busy||!D)return;busy=true;render(null);
  D.client.rpc("analytics_summary",{days:days}).then(function(r){busy=false;if(r.error)render(null,"Could not load analytics: "+r.error.message);else render(r.data);},function(e){busy=false;render(null,"Could not load analytics.");});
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
