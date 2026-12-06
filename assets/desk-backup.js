/* ASRA Board Desk backup. Master Admin only. Downloads one file with every table (see supabase/backup.sql) and remembers the date. */
(function(){
"use strict";
var D=null,last=null,DUE_DAYS=30;
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
function fdt(iso){var d=new Date(iso);return isNaN(d)?"":d.toLocaleString("en-US",{month:"long",day:"numeric",year:"numeric",hour:"numeric",minute:"2-digit"});}
function daysAgo(iso){return Math.floor((Date.now()-new Date(iso).getTime())/86400000);}
function overdue(){return !last||!last.at||daysAgo(last.at)>=DUE_DAYS;}
function dstamp(){var d=new Date();return d.getFullYear()+"-"+("0"+(d.getMonth()+1)).slice(-2)+"-"+("0"+d.getDate()).slice(-2);}
function loadLast(){
  return D.client.from("desk_docs").select("data").eq("collection","settings").eq("id","lastBackup").maybeSingle().then(function(r){last=(r&&r.data&&r.data.data)||null;paintBtn();},function(){});
}
function paintBtn(){
  var b=document.getElementById("dbBackup");if(!b)return;
  var od=overdue();b.textContent=od?"Back up data (due)":"Back up data";
  b.style.background=od?"#b3261e":"";b.style.color=od?"#fff":"";
  b.title=last&&last.at?"Last backup: "+fdt(last.at):"No backup has been made yet";
}
function panel(){
  var o=document.getElementById("bkPanel");
  if(!o){o=document.createElement("div");o.id="bkPanel";o.style.cssText="position:fixed;inset:0;background:rgba(0,0,0,.5);z-index:9000;display:flex;align-items:center;justify-content:center;padding:12px";
    o.onmousedown=function(e){if(e.target===o)o.hidden=true;};document.body.appendChild(o);}
  o.hidden=false;
  var st=last&&last.at?"Last backup: <strong>"+esc(fdt(last.at))+"</strong> ("+daysAgo(last.at)+" days ago), "+Number(last.rows||0).toLocaleString("en-US")+" rows from "+Number(last.tables||0)+" tables.":"<strong>No backup has been made yet.</strong>";
  o.innerHTML='<div style="background:#fff;color:#14263d;border-radius:12px;padding:20px;width:min(560px,100%);max-height:90vh;overflow:auto;font:15px/1.5 system-ui,sans-serif"><h2 style="margin:0 0 8px">Back up the website data</h2><p style="margin:0 0 10px">'+st+(overdue()?' <span style="color:#b3261e;font-weight:600">A new backup is due.</span>':'')+'</p><p style="margin:0 0 10px">The download is one file with every table: contacts, event registrations, member profiles, join requests, forum posts and likes, File Room notes and folders, link clicks, website analytics, board access, and the list of sign in accounts. It also lists the uploaded files by name and size.</p><p style="margin:0 0 10px"><strong>Not included:</strong> the uploaded files themselves (File Room documents, forum photos, avatars), and passwords. Keep the downloaded file somewhere private, because it contains member names and emails. Back up about once a month, and before any big change.</p><p id="bkMsg" style="margin:0 0 10px;min-height:1.4em"></p><div style="display:flex;gap:8px;justify-content:flex-end"><button type="button" id="bkClose" style="padding:9px 14px;border:1px solid #9bb;border-radius:8px;background:#fff;cursor:pointer">Close</button><button type="button" id="bkGo" style="padding:9px 16px;border:0;border-radius:8px;background:#0878b8;color:#fff;font-weight:700;cursor:pointer">Download backup</button></div></div>';
  document.getElementById("bkClose").onclick=function(){o.hidden=true;};
  document.getElementById("bkGo").onclick=run;
}
function run(){
  var go=document.getElementById("bkGo"),msg=document.getElementById("bkMsg");
  go.disabled=true;msg.textContent="Gathering the data. This can take a few seconds...";
  D.client.rpc("backup_export").then(function(r){
    if(r.error){msg.style.color="#b3261e";msg.textContent="The backup could not be made: "+r.error.message+" (If this is the first time, the backup setup in Supabase may not have been run.)";go.disabled=false;return;}
    var data=r.data,tabs=data.tables||{},rows=0,nt=0;Object.keys(tabs).forEach(function(k){if(Array.isArray(tabs[k])){nt++;rows+=tabs[k].length;}});
    var blob=new Blob([JSON.stringify(data)],{type:"application/json"}),a=document.createElement("a");
    a.href=URL.createObjectURL(blob);a.download="ASRA backup "+dstamp()+".json";document.body.appendChild(a);a.click();
    setTimeout(function(){URL.revokeObjectURL(a.href);a.remove();},2000);
    var rec={at:new Date().toISOString(),by:D.email||"",tables:nt,rows:rows,bytes:blob.size};
    return D.client.from("desk_docs").upsert({collection:"settings",id:"lastBackup",data:rec,updated_at:rec.at},{onConflict:"collection,id"}).then(function(w){
      last=rec;paintBtn();
      msg.style.color="#1a7f37";msg.textContent="Done. Downloaded "+rows.toLocaleString("en-US")+" rows from "+nt+" tables ("+Math.max(1,Math.round(blob.size/1024)).toLocaleString("en-US")+" KB)."+(w&&w.error?" The backup date could not be saved.":"");go.disabled=false;
    });
  },function(e){msg.style.color="#b3261e";msg.textContent="The backup could not be made.";go.disabled=false;});
}
function start(){
  if(!window.ASRA_DESK)return;D=window.ASRA_DESK;
  if(D.role!=="admin")return;
  var n=0,t=setInterval(function(){var b=document.getElementById("dbBackup");if(b||++n>40){clearInterval(t);if(b){b.onclick=panel;loadLast();}}},250);
}
window.ASRA_BACKUP={open:function(){if(D)panel();}};
if(window.ASRA_DESK)start();else window.addEventListener("asra-desk-ready",start);
})();
