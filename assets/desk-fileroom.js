/* ASRA Board Desk File Room. Shared folders, documents, notes, tags and a recent activity feed.
   Uses the signed in Supabase session from desk-shim.js (window.ASRA_DESK). Tables and rules: supabase/fileroom.sql. */
(function(){
"use strict";
var BUCKET="fileroom", MAX_MB=50, MAIL_LIMIT=18*1024*1024, NOTES="notes", UNS="unsorted";
var NOTE_TYPES=["Call","Email","Meeting","Note","Text"];
var START=["Bylaws and Other","Contact List","Events","Past Educational Events","Pictures","Receipts","Scans from Box","Taxes"];
var SUGGEST=["Agreements","Banquet Orders","Invoices","Menus","Minutes","Sponsor Materials"];
var RESTRICT_DEFAULT=["Receipts","Taxes"];
var RULES=[{folder:"Bylaws and Other",words:"bylaw, bylaws, amendment, articles"},{folder:"Contact List",words:"contact, roster, directory, mailing list"},{folder:"Events",words:"event, party, golf, banquet, agenda, rsvp"},{folder:"Past Educational Events",words:"webinar, presentation, seminar, educational, slides"},{folder:"Pictures",words:"photo, photos, picture, pictures, jpg, png"},{folder:"Receipts",words:"receipt, invoice, payment, deposit"},{folder:"Taxes",words:"tax, 990, 1099, irs, filing"}];
var KINDS=[["amount","Amount"],["date","Date"],["choice","Dropdown"],["text","Text"],["yesno","Yes or No"]];
var LIBS={jszip:"https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js",docx:"https://cdn.jsdelivr.net/npm/docx@8.5.0/build/index.umd.js",jspdf:"https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js"};
var D=null, sb=null, root=null, started=false, loadedAt=0, loadError="";
var FR={folders:[],access:{},tags:[],docs:[],events:[],set:{},open:{},filter:"All",secOpen:true,form:null,edit:null,setup:null,members:null};

function $(s,r){return (r||document).querySelector(s);}
function $$(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s));}
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
function rid(){return Math.random().toString(36).slice(2,8)+Date.now().toString(36);}
function pad(n){return (n<10?"0":"")+n;}
function fmtDate(iso){var d=new Date(iso);return isNaN(d)?"":pad(d.getMonth()+1)+"/"+pad(d.getDate())+"/"+d.getFullYear();}
function fmtDT(iso){var d=new Date(iso);if(isNaN(d))return"";var h=d.getHours(),ap=h>=12?"PM":"AM";h=h%12||12;return fmtDate(iso)+" "+h+":"+pad(d.getMinutes())+" "+ap;}
function isAdmin(){return D&&D.role==="admin";}
/* ---------- password gate for Restricted folders ---------- */
var LOCK_MS=15*60*1000;
function unlocked(){return FR.unlockAt&&(Date.now()-FR.unlockAt)<LOCK_MS;}
function isLocked(f){return !!(f&&f.restricted&&!unlocked());}
function lockedIds(){var o={};FR.folders.forEach(function(f){if(isLocked(f))o[f.id]=1;});return o;}
function anyRestricted(){return FR.folders.some(function(f){return f.restricted;});}
function touch(){if(unlocked())FR.unlockAt=Date.now();}
function lockNow(){FR.unlockAt=0;FR.folders.forEach(function(f){if(f.restricted)FR.open[f.id]=false;});render();toast("Restricted folders are locked.");}
function askPassword(f,after){
  var o=modal('<h3>Enter your password</h3><p class="fr-hint">'+esc(f.name)+' is a Restricted folder. Enter the password you use to sign in to the Board Desk to open it. It stays open for 15 minutes, then locks again.</p><form><label class="fr-l wide">Password<input type="password" name="pw" autocomplete="current-password"></label><p class="fr-msg bad" data-m hidden></p><div class="fr-formbtns"><button type="button" class="frb" data-x>Cancel</button><button type="submit" class="frb pri">Open folder</button></div></form>');
  var form=$("form",o),m=$("[data-m]",o),btn=$("[type=submit]",o);
  $("[name=pw]",o).focus();$("[data-x]",o).onclick=o.close;
  form.onsubmit=async function(e){
    e.preventDefault();var pw=form.elements.pw.value;
    function bad(t){m.textContent=t;m.hidden=false;btn.disabled=false;}
    if(!pw)return bad("Enter your password.");
    btn.disabled=true;m.hidden=true;
    try{
      var cfg=window.ASRA_SUPABASE||{};
      var chk=window.supabase.createClient(cfg.url,cfg.anonKey,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false,storageKey:"asra-fr-check"}});
      var r=await chk.auth.signInWithPassword({email:D.email,password:pw});
      if(r.error)return bad(/rate/i.test(r.error.message)?"Too many tries. Wait a few minutes and try again.":"That password is not right.");
      try{await chk.auth.signOut({scope:"local"});}catch(x){}
    }catch(x){return bad("Could not check the password. Try again.");}
    FR.unlockAt=Date.now();o.close();after&&after();
  };
}
function safeName(s){return String(s||"").replace(/[\\\/:*?"<>|_]+/g," ").replace(/\s+/g," ").trim()||"File";}
function pathName(s){return String(s||"file").replace(/[^A-Za-z0-9.]+/g,"-").replace(/^-+|-+$/g,"").slice(0,80)||"file";}
function money(v){var n=Number(String(v).replace(/[^0-9.\-]/g,""));return isNaN(n)?String(v):"$"+n.toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});}
function webUrl(u){u=String(u||"").trim();if(!u)return"";if(/^https?:\/\//i.test(u))return u;if(/^[a-z][a-z0-9+.\-]*:/i.test(u))return"";return "https://"+u;}
function linkify(t){return esc(t).replace(/(https?:\/\/[^\s<]+)/g,function(m){return '<a href="'+m+'" target="_blank" rel="noopener">'+m+'</a>';}).replace(/\n/g,"<br>");}
function human(n){n=Number(n)||0;return n<1024?n+" B":n<1048576?(n/1024).toFixed(0)+" KB":(n/1048576).toFixed(1)+" MB";}

/* ---------- messages ---------- */
function toast(msg,bad){
  var t=document.createElement("div");t.className="fr-toast"+(bad?" bad":"");t.setAttribute("role","status");t.textContent=msg;document.body.appendChild(t);
  setTimeout(function(){t.remove();},bad?7000:4000);
}
function fail(what,e){var m=(e&&e.message)||String(e||"");toast(what+" "+m,true);console.error(e);}
function logAct(action,detail,fid){
  return sb.from("fr_activity").insert({who_email:D.email,who_name:D.name,action:action,detail:detail,folder_id:fid||null}).then(function(r){if(r.error){toast("Saved, but the activity feed could not be updated.",true);}});
}

/* ---------- libraries loaded only when needed ---------- */
var libP={};
function lib(name){
  if(libP[name])return libP[name];
  libP[name]=new Promise(function(res,rej){var s=document.createElement("script");s.src=LIBS[name];s.onload=function(){res();};s.onerror=function(){delete libP[name];rej(new Error("A helper file could not be loaded. Check your connection."));};document.head.appendChild(s);});
  return libP[name];
}
function saveBlob(blob,name){var u=URL.createObjectURL(blob),a=document.createElement("a");a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(u);},5000);}

/* ---------- loading ---------- */
async function pageAll(make){
  var out=[],from=0,size=1000;
  for(;;){var r=await make().range(from,from+size-1);if(r.error)throw r.error;out=out.concat(r.data||[]);if((r.data||[]).length<size)break;from+=size;}
  return out;
}
async function loadAll(){
  var f=await sb.from("fr_folders").select("*");if(f.error)throw f.error;
  var t=await sb.from("fr_tags").select("*");if(t.error)throw t.error;
  var s=await sb.from("fr_settings").select("*");if(s.error)throw s.error;
  FR.folders=f.data||[];FR.tags=(t.data||[]).slice();FR.set={};(s.data||[]).forEach(function(x){FR.set[x.key]=x.value;});
  FR.docs=await pageAll(function(){return sb.from("fr_docs").select("*").order("created_at",{ascending:false});});
  FR.access={};
  if(isAdmin()){var a=await sb.from("fr_folder_access").select("*");if(a.error)throw a.error;(a.data||[]).forEach(function(x){(FR.access[x.folder_id]=FR.access[x.folder_id]||[]).push(String(x.email).toLowerCase());});}
  try{var db=await window.claude.use("db");var ev=await db.collection("events").get();FR.events=ev.docs.map(function(d){return {id:d.id,name:(d.data()||{}).name||d.id};}).sort(function(a,b){return a.name.localeCompare(b.name);});}catch(e){FR.events=[];}
  loadedAt=Date.now();
}
function reload(quiet){
  return loadAll().then(function(){loadError="";render();if(!quiet)toast("File Room refreshed.");},function(e){loadError=e.message||"Could not load";render();fail("The File Room could not load.",e);});
}

/* ---------- folders and ordering ---------- */
function fById(id){return FR.folders.filter(function(f){return f.id===id;})[0];}
function fByName(n){n=String(n).trim().toLowerCase();return FR.folders.filter(function(f){return f.name.toLowerCase()===n;})[0];}
function sorted(){
  var a=FR.folders.filter(function(f){return f.system===NOTES;}),m=FR.folders.filter(function(f){return !f.system;}).sort(function(x,y){return x.name.localeCompare(y.name,undefined,{sensitivity:"base"});}),u=FR.folders.filter(function(f){return f.system===UNS;});
  return a.concat(m,u);
}
function docsIn(fid){return FR.docs.filter(function(d){return d.folder_id===fid;});}
function counts(){var n=0,m=0,L=lockedIds();FR.docs.forEach(function(d){if(L[d.folder_id])return;if(d.kind==="note")m++;else n++;});return {docs:n,notes:m};}
function plural(n,w){return n+" "+w+(n===1?"":"s");}
function rules(){return (FR.set.rules&&FR.set.rules.list)||RULES;}
function infer(title){
  var t=" "+String(title||"").toLowerCase()+" ";
  var rs=rules();
  for(var i=0;i<rs.length;i++){var f=fByName(rs[i].folder);if(!f||f.system)continue;var ws=String(rs[i].words||"").split(",");for(var j=0;j<ws.length;j++){var w=ws[j].trim().toLowerCase();if(w&&t.indexOf(w)>=0)return f;}}
  return null;
}
function evName(id){var e=FR.events.filter(function(x){return x.id===id;})[0];return e?e.name:id;}
function tagList(){return FR.tags.slice().sort(function(a,b){return a.name.localeCompare(b.name,undefined,{sensitivity:"base"});});}

/* ---------- small form pieces ---------- */
function dateField(name,val){
  return '<span class="fr-date"><input type="text" name="'+esc(name)+'" value="'+esc(val||"")+'" placeholder="MM/DD/YYYY" maxlength="10" inputmode="numeric" data-fr-date> <button type="button" class="frb" data-fr="pickdate">Calendar</button><input type="date" class="fr-cal" tabindex="-1" aria-hidden="true" data-fr-cal></span>';
}
function tagInputs(vals){
  vals=vals||{};
  return tagList().map(function(t){
    var v=vals[t.id]==null?"":vals[t.id],n="tag:"+t.id,lab='<label class="fr-l">'+esc(t.name);
    if(t.kind==="date")return lab+dateField(n,v)+"</label>";
    if(t.kind==="amount")return lab+'<input name="'+n+'" value="'+esc(v)+'" inputmode="decimal" placeholder="0.00"></label>';
    if(t.kind==="yesno")return lab+'<select name="'+n+'"><option value=""></option><option'+(v==="No"?" selected":"")+'>No</option><option'+(v==="Yes"?" selected":"")+'>Yes</option></select></label>';
    if(t.kind==="choice"){var o=(t.options||[]).slice().sort(function(a,b){return String(a).localeCompare(String(b),undefined,{sensitivity:"base"});});if(v&&o.indexOf(v)<0)o.push(v);return lab+'<select name="'+n+'"><option value=""></option>'+o.map(function(x){return '<option'+(x===v?" selected":"")+'>'+esc(x)+'</option>';}).join("")+'</select></label>';}
    return lab+'<input name="'+n+'" value="'+esc(v)+'"></label>';
  }).join("");
}
function readTags(form){var out={};tagList().forEach(function(t){var el=form.elements["tag:"+t.id];if(el&&String(el.value).trim())out[t.id]=String(el.value).trim();});return out;}
function eventSelect(val){
  return '<label class="fr-l">Linked event (optional)<select name="event"><option value=""></option>'+FR.events.map(function(e){return '<option value="'+esc(e.id)+'"'+(e.id===val?" selected":"")+'>'+esc(e.name)+'</option>';}).join("")+'</select></label>';
}
function folderSelect(sel,blankLabel,skipNotes){
  var o=sorted().filter(function(f){return !(skipNotes&&f.system===NOTES);});
  var mid=o.filter(function(f){return f.system!==UNS;}),uns=o.filter(function(f){return f.system===UNS;});
  return '<select name="folder">'+(blankLabel?'<option value="">'+esc(blankLabel)+'</option>':"")+mid.concat(uns).map(function(f){return '<option value="'+esc(f.id)+'"'+(f.id===sel?" selected":"")+'>'+esc(f.name)+'</option>';}).join("")+'</select>';
}
function pills(d){
  var p=[];
  p.push('<span class="fr-pill">'+(d.storage_path?"File":"Link")+'</span>');
  tagList().forEach(function(t){var v=d.tags&&d.tags[t.id];if(v)p.push('<span class="fr-pill">'+esc(t.name)+": "+esc(t.kind==="amount"?money(v):v)+'</span>');});
  if(d.event_id)p.push('<span class="fr-pill">Event: '+esc(evName(d.event_id))+'</span>');
  if(d.storage_path&&d.file_size)p.push('<span class="fr-pill">'+esc(human(d.file_size))+'</span>');
  p.push('<span class="fr-pill">Added '+esc(fmtDate(d.created_at))+'</span>');
  return p.join("");
}

/* ---------- main render ---------- */
var ICON='<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M10 4H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-8l-2-2z"/></svg>';
function head(sum){
  return '<button type="button" class="fr-head" data-fr="toggle" aria-expanded="'+(FR.secOpen?"true":"false")+'"><span class="fr-ico">'+ICON+'</span><span class="fr-title">File Room</span><span class="fr-sum">'+esc(sum||"")+'</span><span class="fr-arrow" aria-hidden="true">&#9656;</span></button>';
}
function render(){
  if(!root)return;
  if(loadError){root.innerHTML='<div class="fr">'+head("Could not load")+'<div class="fr-body"'+(FR.secOpen?"":" hidden")+'><p class="fr-msg bad">The File Room could not load: '+esc(loadError)+'. If this is the first time, ask the Master Admin to run supabase/fileroom.sql.</p><p><button type="button" class="frb" data-fr="refresh">Try again</button></p></div></div>';return;}
  if(!FR.set.setup_done||FR.setup){renderSetup();return;}
  var c=counts();
  var bar='<div class="fr-bar"><button type="button" class="frb" data-fr="openall">Open all folders</button><button type="button" class="frb" data-fr="closeall">Close all folders</button><button type="button" class="frb pri" data-fr="adddoc">+ Add a document</button><button type="button" class="frb pri" data-fr="addfile">+ Add file</button>'+(isAdmin()?'<button type="button" class="frb pri" data-fr="newfolder">+ New folder</button>':"")+'<button type="button" class="frb" data-fr="activity">Recent activity</button><button type="button" class="frb" data-fr="zipall">Download all</button>'+(D.canEmail?'<button type="button" class="frb" data-fr="email">Email files</button>':"")+(isAdmin()?'<button type="button" class="frb" data-fr="tags">Tags</button><button type="button" class="frb" data-fr="setup">Folder setup</button>':"")+'<button type="button" class="frb" data-fr="refresh">Refresh</button>'+(anyRestricted()&&unlocked()?'<button type="button" class="frb" data-fr="locknow">Lock restricted folders</button>':"")+'</div>';
  var note='<p class="fr-hint">Board members can add and edit documents here. Folders marked Restricted show only to the people the Master Admin chose, and ask for your password before they open. Changes by other people appear when you press Refresh.</p>';
  var folders=sorted().map(folderHTML).join("");
  root.innerHTML='<div class="fr">'+head(plural(c.docs,"document")+", "+plural(c.notes,"note"))+'<div class="fr-body"'+(FR.secOpen?"":" hidden")+'>'+bar+note+'<div id="frTop">'+(FR.form&&FR.form.where==="top"?formHTML(FR.form):"")+'</div><div class="fr-folders">'+folders+'</div></div></div>';
}
function folderHTML(f){
  var lk=isLocked(f);
  var ds=lk?[]:docsIn(f.id),isN=f.system===NOTES,open=!lk&&!!FR.open[f.id];
  var cnt=lk?"Locked":(ds.length?String(ds.length):"empty");
  var restricted=f.restricted?'<span class="fr-pill lock">Restricted'+(lk?", password needed":"")+'</span>':"";
  if(lk)return '<details class="fr-f fr-locked" data-fid="'+esc(f.id)+'"><summary><span class="fr-fn">'+esc(f.name)+'</span><span class="fr-cnt">'+cnt+'</span>'+restricted+'</summary></details>';
  var tools=isN?"":'<div class="fr-tools"><button type="button" class="frb" data-fr="zip" data-fid="'+esc(f.id)+'">Download folder</button><button type="button" class="frb" data-fr="idxw" data-fid="'+esc(f.id)+'">Index as Word</button><button type="button" class="frb" data-fr="idxp" data-fid="'+esc(f.id)+'">Index as PDF</button></div>';
  var body="";
  if(isN){
    var types=["All"].concat(NOTE_TYPES);
    body+='<div class="fr-filters">'+types.map(function(t){return '<button type="button" class="frb'+(FR.filter===t?" on":"")+'" data-fr="filter" data-t="'+t+'">'+t+'</button>';}).join("")+'</div>';
    var ns=ds.filter(function(d){return FR.filter==="All"||d.note_type===FR.filter;}).sort(function(a,b){return String(b.created_at).localeCompare(String(a.created_at));});
    body+=ns.length?ns.map(noteHTML).join(""):'<p class="fr-empty">No notes here yet.</p>';
    body+=noteForm();
  } else {
    body+=ds.length?ds.sort(function(a,b){return String(b.created_at).localeCompare(String(a.created_at));}).map(rowHTML).join(""):'<p class="fr-empty">Nothing in this folder yet.</p>';
    body+='<div data-ff="'+esc(f.id)+'">'+(FR.form&&FR.form.where===f.id?formHTML(FR.form):"")+'</div>';
  }
  var btns='<div class="fr-fbtns">'+(isN?"":'<button type="button" class="frb pri" data-fr="addin" data-fid="'+esc(f.id)+'">+ Add a link or file</button>')+(isAdmin()&&!f.system?'<button type="button" class="frb" data-fr="rename" data-fid="'+esc(f.id)+'">Rename folder</button><button type="button" class="frb" data-fr="access" data-fid="'+esc(f.id)+'">Access</button><button type="button" class="frb danger" data-fr="delfolder" data-fid="'+esc(f.id)+'">Delete folder</button>':"")+'</div>';
  return '<details class="fr-f" data-fid="'+esc(f.id)+'"'+(open?" open":"")+'><summary><span class="fr-fn">'+esc(f.name)+'</span><span class="fr-cnt">'+cnt+'</span>'+restricted+'</summary><div class="fr-fbody">'+tools+body+btns+'</div></details>';
}
function canRemove(d){return isAdmin()||String(d.added_by_email).toLowerCase()===D.email.toLowerCase();}
function rowHTML(d){
  var link=d.storage_path?'<a class="fr-t" href="#" data-fr="open" data-id="'+esc(d.id)+'">'+esc(d.title||d.file_name)+'</a>':'<a class="fr-t" href="'+esc(webUrl(d.url))+'" target="_blank" rel="noopener">'+esc(d.title||d.url)+'</a>';
  return '<div class="fr-row" data-id="'+esc(d.id)+'"><div class="fr-main">'+link+(d.description?'<div class="fr-d">'+esc(d.description)+'</div>':"")+'<div class="fr-pills">'+pills(d)+'</div><div class="fr-by">Added by '+esc(d.added_by_name||d.added_by_email)+' on '+esc(fmtDate(d.created_at))+'</div></div><div class="fr-acts"><button type="button" class="frb" data-fr="edit" data-id="'+esc(d.id)+'">Edit</button>'+(canRemove(d)?'<button type="button" class="frb danger" data-fr="rm" data-id="'+esc(d.id)+'">Remove</button>':"")+'</div>'+(FR.edit===d.id?'<div class="fr-edit">'+editHTML(d)+'</div>':"")+'</div>';
}
function noteHTML(d){
  var t=d.note_type||"Note";
  return '<div class="fr-row" data-id="'+esc(d.id)+'"><div class="fr-main"><span class="fr-badge b'+esc(t)+'">'+esc(t)+'</span><div class="fr-d">'+linkify(d.description)+'</div><div class="fr-by">Added by '+esc(d.added_by_name||d.added_by_email)+' on '+esc(fmtDT(d.created_at))+'</div></div><div class="fr-acts"><button type="button" class="frb" data-fr="edit" data-id="'+esc(d.id)+'">Edit</button>'+(canRemove(d)?'<button type="button" class="frb danger" data-fr="rm" data-id="'+esc(d.id)+'">Remove</button>':"")+'</div>'+(FR.edit===d.id?'<div class="fr-edit">'+noteEditHTML(d)+'</div>':"")+'</div>';
}
function noteForm(){
  return '<form class="fr-form" data-fr-form="note"><label class="fr-l">Type<select name="type">'+NOTE_TYPES.map(function(t){return '<option'+(t==="Note"?" selected":"")+'>'+t+'</option>';}).join("")+'</select></label><label class="fr-l wide">Note or action<textarea name="text" rows="3" placeholder="What happened, or what should the board know?"></textarea></label><div class="fr-formbtns"><button type="submit" class="frb pri" data-close="0">Add note</button><button type="submit" class="frb" data-close="1">Add and close</button></div></form>';
}
function noteEditHTML(d){
  return '<form class="fr-form" data-fr-form="noteedit" data-id="'+esc(d.id)+'"><label class="fr-l">Type<select name="type">'+NOTE_TYPES.map(function(t){return '<option'+(t===d.note_type?" selected":"")+'>'+t+'</option>';}).join("")+'</select></label><label class="fr-l wide">Note or action<textarea name="text" rows="3">'+esc(d.description)+'</textarea></label><div class="fr-formbtns"><button type="submit" class="frb pri" data-close="0">Save</button><button type="submit" class="frb" data-close="1">Save and close</button><button type="button" class="frb" data-fr="canceledit">Cancel</button></div></form>';
}
function formHTML(f){
  var sel=f.folder||"";
  return '<form class="fr-form" data-fr-form="add" data-mode="'+esc(f.mode)+'"><label class="fr-l">Folder'+folderSelect(sel,f.where==="top"?"Let the title choose, or Unsorted":"",true)+'</label><span class="fr-sug" data-sug></span><label class="fr-l wide">What is it<input name="title" autocomplete="off"></label><label class="fr-l wide">Description<textarea name="desc" rows="2"></textarea></label>'+(f.mode==="file"?"":'<label class="fr-l wide">Link<input name="url" placeholder="https://" inputmode="url"></label>')+(f.mode==="link"?"":'<label class="fr-l wide">Choose a file to upload (up to '+MAX_MB+' MB)<input type="file" name="file"></label>')+tagInputs({})+eventSelect("")+'<div class="fr-formbtns"><button type="submit" class="frb pri" data-close="0">Add</button><button type="submit" class="frb" data-close="1">Add and close</button><button type="button" class="frb" data-fr="canceladd">Cancel</button></div></form>';
}
function editHTML(d){
  return '<form class="fr-form" data-fr-form="edit" data-id="'+esc(d.id)+'"><label class="fr-l">Folder'+folderSelect(d.folder_id,"",true)+'</label><label class="fr-l wide">What is it<input name="title" value="'+esc(d.title)+'"></label><label class="fr-l wide">Description<textarea name="desc" rows="2">'+esc(d.description)+'</textarea></label>'+(d.storage_path?'<p class="fr-hint">File: '+esc(d.file_name||"")+' ('+esc(human(d.file_size))+'). To replace the file, add the new one and remove this one.</p>':'<label class="fr-l wide">Link<input name="url" value="'+esc(d.url)+'" inputmode="url"></label>')+tagInputs(d.tags)+eventSelect(d.event_id||"")+'<div class="fr-formbtns"><button type="submit" class="frb pri" data-close="0">Save</button><button type="submit" class="frb" data-close="1">Save and close</button><button type="button" class="frb" data-fr="canceledit">Cancel</button></div></form>';
}

/* ---------- setup screen ---------- */
function initSetup(){
  var rows=[],have={};
  FR.folders.filter(function(f){return !f.system;}).forEach(function(f){have[f.name.toLowerCase()]=1;rows.push({id:f.id,name:f.name,orig:f.name,on:true,restricted:!!f.restricted});});
  var first=!FR.set.setup_done;
  (first?START:[]).forEach(function(n){if(!have[n.toLowerCase()]){have[n.toLowerCase()]=1;rows.push({name:n,on:true,restricted:RESTRICT_DEFAULT.indexOf(n)>=0});}});
  SUGGEST.forEach(function(n){if(!have[n.toLowerCase()]){have[n.toLowerCase()]=1;rows.push({name:n,on:false,restricted:false,suggest:true});}});
  FR.setup={rows:rows,rules:JSON.parse(JSON.stringify(rules())),first:first};
}
function setupRowsHTML(){
  return FR.setup.rows.map(function(r,i){
    return '<div class="fr-srow" data-i="'+i+'"><label class="fr-chk"><input type="checkbox" name="on" '+(r.on?"checked":"")+'> Use</label><input name="name" value="'+esc(r.name)+'" maxlength="40" aria-label="Folder name"><label class="fr-chk"><input type="checkbox" name="res" '+(r.restricted?"checked":"")+'> Restricted</label><button type="button" class="frb danger" data-fr="srm" data-i="'+i+'">Remove</button></div>';
  }).join("");
}
function setupRulesHTML(){
  var names=FR.setup.rows.filter(function(r){return r.on&&r.name.trim();}).map(function(r){return r.name.trim();}).sort(function(a,b){return a.localeCompare(b,undefined,{sensitivity:"base"});});
  return FR.setup.rules.map(function(r,i){
    var o=names.slice();if(r.folder&&o.indexOf(r.folder)<0)o.push(r.folder);
    return '<div class="fr-srow" data-r="'+i+'"><select name="rf">'+o.map(function(n){return '<option'+(n===r.folder?" selected":"")+'>'+esc(n)+'</option>';}).join("")+'</select><input name="rw" value="'+esc(r.words)+'" placeholder="words in a title, separated by commas" aria-label="Words"><button type="button" class="frb danger" data-fr="rrm" data-i="'+i+'">Remove</button></div>';
  }).join("");
}
function renderSetup(){
  if(!FR.setup)initSetup();
  if(!isAdmin()){root.innerHTML='<div class="fr">'+head("Setup needed")+'<div class="fr-body"'+(FR.secOpen?"":" hidden")+'><p class="fr-msg">The Master Admin is still choosing the folders for the File Room. Check back soon.</p><p><button type="button" class="frb" data-fr="refresh">Refresh</button></p></div></div>';return;}
  var first=FR.setup.first;
  root.innerHTML='<div class="fr">'+head(first?"Setup":"Folder setup")+'<div class="fr-body"'+(FR.secOpen?"":" hidden")+'><form class="fr-form setup" data-fr-form="setup"><h3>'+(first?"Which folders do you want to start with?":"Folders")+'</h3><p class="fr-hint">Tick the folders to use, rename any of them, or remove them. Restricted folders show only to the people you choose afterward with the Access button. Removing a folder moves its documents to Unsorted.</p>'
   +'<div class="fr-srow fixed"><span class="fr-fixed">Notes and Activity</span><span class="fr-hint">Fixed, always first</span></div><div id="frSrows">'+setupRowsHTML()+'</div><div class="fr-add"><button type="button" class="frb pri" data-fr="sadd">+ Add folder</button></div><div class="fr-srow fixed"><span class="fr-fixed">Unsorted</span><span class="fr-hint">Fixed, always last</span></div>'
   +'<h3>Suggest a folder from the title</h3><p class="fr-hint">When a document is added without a folder, these words in its title pick one. Anything that does not match goes to Unsorted.</p><div id="frRrows">'+setupRulesHTML()+'</div><div class="fr-add"><button type="button" class="frb pri" data-fr="radd">+ Add a word list</button></div>'
   +'<div class="fr-formbtns">'+(first?'<button type="submit" class="frb pri" data-close="1">Finish setup</button>':'<button type="submit" class="frb pri" data-close="0">Save</button><button type="submit" class="frb" data-close="1">Save and close</button><button type="button" class="frb" data-fr="setupcancel">Cancel</button>')+'</div></form></div></div>';
}
function collectSetup(){
  var f=$('form[data-fr-form="setup"]',root);if(!f)return;
  $$("#frSrows .fr-srow",f).forEach(function(el){var r=FR.setup.rows[+el.dataset.i];r.on=$('[name=on]',el).checked;r.name=$('[name=name]',el).value;r.restricted=$('[name=res]',el).checked;});
  FR.setup.rules=$$("#frRrows .fr-srow",f).map(function(el){return {folder:$('[name=rf]',el).value,words:$('[name=rw]',el).value};});
}
async function saveSetup(close){
  collectSetup();
  var rows=FR.setup.rows.filter(function(r){return r.on;}),seen={"notes and activity":1,"unsorted":1},msg="";
  rows.forEach(function(r){r.name=r.name.replace(/\s+/g," ").trim();var k=r.name.toLowerCase();if(!r.name)msg="Every folder needs a name.";else if(r.name.length>40)msg="Folder names can be up to 40 characters.";else if(seen[k])msg='There is already a folder named "'+r.name+'".';seen[k]=1;});
  if(msg){toast(msg,true);return;}
  var keepIds={};rows.forEach(function(r){if(r.id)keepIds[r.id]=1;});
  var removing=FR.folders.filter(function(f){return !f.system&&!keepIds[f.id];});
  var moved=0;removing.forEach(function(f){moved+=docsIn(f.id).length;});
  if(removing.length&&!confirm("Remove "+removing.map(function(f){return f.name;}).join(", ")+"?"+(moved?" The "+moved+" items in them will move to Unsorted.":""))){return;}
  try{
    var renames={};
    for(var i=0;i<removing.length;i++){
      var u=await sb.from("fr_docs").update({folder_id:UNS}).eq("folder_id",removing[i].id);if(u.error)throw u.error;
      var d=await sb.from("fr_folders").delete().eq("id",removing[i].id);if(d.error)throw d.error;
      await logAct("deleted folder",removing[i].name,null);
    }
    // rename first so a swap of names cannot collide
    for(var j=0;j<rows.length;j++){var r=rows[j];
      if(r.id){var cur=fById(r.id);var ch={};if(cur.name!==r.name){ch.name=r.name;renames[cur.name]=r.name;}if(!!cur.restricted!==!!r.restricted)ch.restricted=r.restricted;
        if(Object.keys(ch).length){var up=await sb.from("fr_folders").update(ch).eq("id",r.id);if(up.error)throw up.error;if(ch.name)await logAct("renamed folder",cur.name+" to "+r.name,r.id);}}
      else{var nid=rid();var ins=await sb.from("fr_folders").insert({id:nid,name:r.name,restricted:r.restricted});if(ins.error)throw ins.error;await logAct("added folder",r.name,nid);}
    }
    var names={};rows.forEach(function(r){names[r.name]=1;});
    var rl=FR.setup.rules.map(function(x){return {folder:renames[x.folder]||x.folder,words:x.words};}).filter(function(x){return names[x.folder]&&String(x.words).trim();});
    var s1=await sb.from("fr_settings").upsert({key:"rules",value:{list:rl}},{onConflict:"key"});if(s1.error)throw s1.error;
    var s2=await sb.from("fr_settings").upsert({key:"setup_done",value:true},{onConflict:"key"});if(s2.error)throw s2.error;
  }catch(e){fail("The folder setup did not save.",e);await reload(true);return;}
  var first=FR.setup.first;FR.setup=null;
  await reload(true);
  if(!close){initSetup();FR.setup.first=false;render();}
  toast(first?"Setup finished. Next, use the Access button on a Restricted folder to choose who can open it.":"Folder setup saved.");
}

/* ---------- dialogs ---------- */
function modal(html){
  var o=document.createElement("div");o.className="fr-modal";o.innerHTML='<div class="fr-mbox" role="dialog" aria-modal="true">'+html+'</div>';document.body.appendChild(o);
  function close(){o.remove();}
  o.addEventListener("mousedown",function(e){if(e.target===o)close();});
  o.addEventListener("keydown",function(e){if(e.key==="Escape")close();});
  o.close=close;return o;
}
function nameDialog(folder){
  var o=modal('<h3>'+(folder?"Rename folder":"New folder")+'</h3><form><label class="fr-l wide">Folder name<input name="n" maxlength="40" value="'+esc(folder?folder.name:"")+'" autocomplete="off"></label><p class="fr-msg bad" data-m hidden></p><div class="fr-formbtns"><button type="button" class="frb" data-x>Cancel</button><button type="submit" class="frb pri">Save</button></div></form>');
  var f=$("form",o),inp=$("[name=n]",o),m=$("[data-m]",o);inp.focus();inp.select();
  $("[data-x]",o).onclick=o.close;
  f.onsubmit=async function(e){
    e.preventDefault();var n=inp.value.replace(/\s+/g," ").trim();
    function bad(t){m.textContent=t;m.hidden=false;}
    if(!n)return bad("Type a folder name.");if(n.length>40)return bad("Folder names can be up to 40 characters.");
    var dup=FR.folders.some(function(x){return x.name.toLowerCase()===n.toLowerCase()&&(!folder||x.id!==folder.id);});
    if(dup)return bad('A folder named "'+n+'" already exists. Capital letters do not make a name different.');
    try{
      if(folder){
        var r=await sb.from("fr_folders").update({name:n}).eq("id",folder.id);if(r.error)throw r.error;
        var rl=rules().map(function(x){return x.folder===folder.name?{folder:n,words:x.words}:x;});
        await sb.from("fr_settings").upsert({key:"rules",value:{list:rl}},{onConflict:"key"});
        await logAct("renamed folder",folder.name+" to "+n,folder.id);
        toast("Renamed to "+n+". Everything in it came along.");
      }else{
        var id=rid();var r2=await sb.from("fr_folders").insert({id:id,name:n,restricted:false});if(r2.error)throw r2.error;
        await logAct("added folder",n,id);FR.open[id]=true;toast("Folder "+n+" added.");
      }
      o.close();await reload(true);
    }catch(er){bad(er.code==="23505"?'A folder named "'+n+'" already exists.':"That did not save: "+(er.message||er));}
  };
}
async function members(){
  if(FR.members)return FR.members;
  var r=await D.mail({action:"list"});
  FR.members=(r.members||[]).filter(function(m){return m.role!=="admin";}).sort(function(a,b){return String(a.name||a.email).localeCompare(String(b.name||b.email),undefined,{sensitivity:"base"});});
  return FR.members;
}
async function accessDialog(f){
  var ms;try{ms=await members();}catch(e){fail("The board list could not load.",e);return;}
  var cur=FR.access[f.id]||[];
  var o=modal('<h3>Access for '+esc(f.name)+'</h3><form><label class="fr-chk big"><input type="checkbox" name="res" '+(f.restricted?"checked":"")+'> Restricted: only the people ticked below, and you, can open this folder</label><div class="fr-people">'+(ms.length?ms.map(function(m,i){return '<label class="fr-chk"><input type="checkbox" name="p" value="'+esc(m.email)+'" '+(cur.indexOf(String(m.email).toLowerCase())>=0?"checked":"")+'> '+esc(m.name||m.email)+' <span class="fr-hint">'+esc(m.email)+'</span></label>';}).join(""):'<p class="fr-hint">No other board members yet. Invite people from Board access.</p>')+'</div><p class="fr-hint">Restricted folders are protected in the database and in file storage, not only hidden on screen. The ticks only apply while Restricted is on.</p><p class="fr-msg" data-m hidden></p><div class="fr-formbtns"><button type="submit" class="frb pri" data-close="0">Save</button><button type="submit" class="frb" data-close="1">Save and close</button><button type="button" class="frb" data-x>Cancel</button></div></form>');
  $("[data-x]",o).onclick=o.close;
  $("form",o).onsubmit=async function(e){
    e.preventDefault();var close=e.submitter&&e.submitter.dataset.close==="1",m=$("[data-m]",o);
    var res=$("[name=res]",o).checked,picks=$$("[name=p]:checked",o).map(function(x){return x.value;});
    try{
      var u=await sb.from("fr_folders").update({restricted:res}).eq("id",f.id);if(u.error)throw u.error;
      var d=await sb.from("fr_folder_access").delete().eq("folder_id",f.id);if(d.error)throw d.error;
      if(picks.length){var i=await sb.from("fr_folder_access").insert(picks.map(function(x){return {folder_id:f.id,email:x};}));if(i.error)throw i.error;}
      await logAct("changed access",f.name+(res?" is restricted to "+(picks.length?plural(picks.length,"person")+" plus the Master Admin":"the Master Admin only"):" is open to all board members"),f.id);
      await reload(true);toast("Access saved for "+f.name+".");
      if(close)o.close();else{m.textContent="Saved.";m.hidden=false;}
    }catch(er){m.textContent="That did not save: "+(er.message||er);m.className="fr-msg bad";m.hidden=false;}
  };
}
function tagDialog(){
  var rows=tagList().map(function(t){return {id:t.id,name:t.name,kind:t.kind,options:(t.options||[]).join("\n"),was:true};});
  var removed=[];
  var o=modal('<h3>Tags</h3><p class="fr-hint">Tags add fields to every document, such as Vendor, Amount or Date. Dropdown tags list their choices one per line.</p><form><div data-rows></div><div class="fr-add"><button type="button" class="frb pri" data-add>+ Add a tag</button></div><p class="fr-msg" data-m hidden></p><div class="fr-formbtns"><button type="submit" class="frb pri" data-close="0">Save</button><button type="submit" class="frb" data-close="1">Save and close</button><button type="button" class="frb" data-x>Cancel</button></div></form>');
  var host=$("[data-rows]",o);
  function draw(){host.innerHTML=rows.map(function(r,i){return '<div class="fr-trow" data-i="'+i+'"><input name="n" value="'+esc(r.name)+'" placeholder="Tag name" aria-label="Tag name"><select name="k" aria-label="Type">'+KINDS.map(function(k){return '<option value="'+k[0]+'"'+(k[0]===r.kind?" selected":"")+'>'+k[1]+'</option>';}).join("")+'</select><textarea name="o" rows="2" placeholder="Choices, one per line" '+(r.kind==="choice"?"":"hidden")+'>'+esc(r.options)+'</textarea><button type="button" class="frb danger" data-rm>Remove</button></div>';}).join("")||'<p class="fr-hint">No tags yet.</p>';}
  function grab(){$$(".fr-trow",host).forEach(function(el){var r=rows[+el.dataset.i];r.name=$("[name=n]",el).value;r.kind=$("[name=k]",el).value;r.options=$("[name=o]",el).value;});}
  draw();
  host.addEventListener("change",function(e){if(e.target.name==="k"){grab();draw();}});
  host.addEventListener("click",function(e){var b=e.target.closest("[data-rm]");if(!b)return;
    if(!b.dataset.armed){b.dataset.armed="1";b.textContent="Click again to remove";setTimeout(function(){if(b.isConnected){delete b.dataset.armed;b.textContent="Remove";}},4000);return;}
    grab();var i=+b.closest(".fr-trow").dataset.i;if(rows[i].was)removed.push(rows[i].id);rows.splice(i,1);draw();});
  $("[data-add]",o).onclick=function(){grab();rows.push({id:rid(),name:"",kind:"text",options:""});draw();var l=$$("[name=n]",host);l[l.length-1].focus();};
  $("[data-x]",o).onclick=o.close;
  $("form",o).onsubmit=async function(e){
    e.preventDefault();grab();var close=e.submitter&&e.submitter.dataset.close==="1",m=$("[data-m]",o);
    function bad(t){m.textContent=t;m.className="fr-msg bad";m.hidden=false;}
    var seen={};for(var i=0;i<rows.length;i++){var n=rows[i].name.trim();if(!n)return bad("Every tag needs a name.");if(seen[n.toLowerCase()])return bad('There are two tags named "'+n+'".');seen[n.toLowerCase()]=1;}
    try{
      for(var k=0;k<removed.length;k++){var d=await sb.from("fr_tags").delete().eq("id",removed[k]);if(d.error)throw d.error;}
      removed=[];
      if(rows.length){var up=await sb.from("fr_tags").upsert(rows.map(function(r){return {id:r.id,name:r.name.trim(),kind:r.kind,options:r.kind==="choice"?r.options.split(/\n|,/).map(function(x){return x.trim();}).filter(Boolean):[]};}),{onConflict:"id"});if(up.error)throw up.error;}
      rows.forEach(function(r){r.was=true;});
      await logAct("changed tags",rows.map(function(r){return r.name.trim();}).sort().join(", ")||"none",null);
      await reload(true);toast("Tags saved.");if(close)o.close();else{m.textContent="Saved.";m.className="fr-msg";m.hidden=false;}
    }catch(er){bad("That did not save: "+(er.message||er));}
  };
}
async function activityDialog(){
  var o=modal('<h3>Recent activity</h3><p class="fr-hint">The latest 100 changes you are allowed to see.</p><div data-list>Loading...</div><div class="fr-formbtns"><button type="button" class="frb" data-x>Close</button></div>');
  $("[data-x]",o).onclick=o.close;
  var r=await sb.from("fr_activity").select("*").order("ts",{ascending:false}).limit(100);
  var host=$("[data-list]",o);
  if(r.error){host.innerHTML='<p class="fr-msg bad">Could not load: '+esc(r.error.message)+'</p>';return;}
  var L=lockedIds();r.data=(r.data||[]).filter(function(a){return !(a.folder_id&&L[a.folder_id]);});host.innerHTML=(r.data||[]).length?'<ul class="fr-act">'+r.data.map(function(a){var f=a.folder_id&&fById(a.folder_id);return '<li><span class="fr-hint">'+esc(fmtDT(a.ts))+'</span> '+esc(a.who_name||a.who_email)+' '+esc(a.action)+(a.detail?': '+esc(a.detail):"")+(f&&a.action.indexOf("folder")<0?' <span class="fr-hint">in '+esc(f.name)+'</span>':"")+'</li>';}).join("")+'</ul>':'<p class="fr-empty">Nothing yet.</p>';
}

/* ---------- documents: add, edit, remove, open ---------- */
function docById(id){return FR.docs.filter(function(d){return d.id===id;})[0];}
async function addDoc(form,close){
  var f=form.elements, mode=form.dataset.mode, title=f.title.value.trim(), desc=f.desc.value.trim();
  var url=f.url?f.url.value.trim():"", file=f.file&&f.file.files[0]||null, fid=f.folder.value;
  if(!url&&!file){toast("Add a link or choose a file.",true);return;}
  if(url&&!webUrl(url)){toast("That link does not look right. Start it with https://",true);return;}
  if(file&&file.size>MAX_MB*1048576){toast("That file is "+human(file.size)+". The limit is "+MAX_MB+" MB. Use a link for larger files.",true);return;}
  if(!title)title=file?file.name.replace(/\.[^.]+$/,""):url.replace(/^https?:\/\/(www\.)?/i,"").slice(0,80);
  var folder=fid?fById(fid):infer(title)||fById(UNS);
  var btns=$$("button",form);btns.forEach(function(b){b.disabled=true;});
  var id=rid(),path=null;
  var row={id:id,folder_id:folder.id,kind:"doc",title:title,description:desc,url:url?webUrl(url):null,tags:readTags(form),event_id:f.event.value||null,added_by_email:D.email,added_by_name:D.name};
  try{
    if(file){path=id+"/"+pathName(file.name);row.storage_path=path;row.file_name=file.name;row.file_size=file.size;}
    var ins=await sb.from("fr_docs").insert(row).select().single();if(ins.error)throw ins.error;
    if(file){
      var up=await sb.storage.from(BUCKET).upload(path,file,{upsert:false,contentType:file.type||"application/octet-stream"});
      if(up.error){await sb.from("fr_docs").delete().eq("id",id);throw up.error;}
    }
    FR.docs.unshift(ins.data);FR.open[folder.id]=true;
    await logAct("added "+(file?"file":"link"),title,folder.id);
    toast('Added "'+title+'" to '+folder.name+'.'+(fid?'':(folder.system===UNS?' No folder matched, so it went to Unsorted.':' The title picked this folder.')));
    if(close)FR.form=null;
    render();
  }catch(e){btns.forEach(function(b){b.disabled=false;});fail("That did not save.",e);}
}
async function saveEdit(form,close){
  var d=docById(form.dataset.id),f=form.elements;if(!d)return;
  var ch={title:f.title.value.trim()||d.title,description:f.desc.value.trim(),folder_id:f.folder.value,tags:readTags(form),event_id:f.event.value||null,updated_at:new Date().toISOString()};
  if(f.url){var u=f.url.value.trim();if(!u||!webUrl(u)){toast("That link does not look right. Start it with https://",true);return;}ch.url=webUrl(u);}
  var r=await sb.from("fr_docs").update(ch).eq("id",d.id).select().single();
  if(r.error){fail("That did not save.",r.error);return;}
  Object.assign(d,r.data);if(ch.folder_id)FR.open[ch.folder_id]=true;
  await logAct("edited",d.title,d.folder_id);
  if(close)FR.edit=null;render();toast("Saved.");
}
async function saveNote(form,close,id){
  var t=form.elements.text.value.trim(),ty=form.elements.type.value;
  if(!t){toast("Type the note first.",true);return;}
  try{
    if(id){var r=await sb.from("fr_docs").update({description:t,note_type:ty,updated_at:new Date().toISOString()}).eq("id",id).select().single();if(r.error)throw r.error;Object.assign(docById(id),r.data);await logAct("edited a "+ty.toLowerCase(),t.slice(0,80),NOTES);if(close)FR.edit=null;toast("Saved.");}
    else{var row={id:rid(),folder_id:NOTES,kind:"note",note_type:ty,title:ty,description:t,tags:{},added_by_email:D.email,added_by_name:D.name};var i=await sb.from("fr_docs").insert(row).select().single();if(i.error)throw i.error;FR.docs.unshift(i.data);await logAct("added a "+ty.toLowerCase(),t.slice(0,80),NOTES);toast("Note added.");}
    render();
    if(!id&&!close){var n=$('[data-fid="'+NOTES+'"]',root);if(n)n.open=true;}
  }catch(e){fail("That did not save.",e);}
}
var rmTimers={};
async function removeDoc(btn,id){
  if(!btn.dataset.armed){btn.dataset.armed="1";btn.textContent="Click again to remove";clearTimeout(rmTimers[id]);rmTimers[id]=setTimeout(function(){if(btn.isConnected){delete btn.dataset.armed;btn.textContent="Remove";}},4000);return;}
  var d=docById(id);if(!d)return;btn.disabled=true;
  try{
    if(d.storage_path){var s=await sb.storage.from(BUCKET).remove([d.storage_path]);if(s.error)throw s.error;}
    var r=await sb.from("fr_docs").delete().eq("id",id);if(r.error)throw r.error;
    FR.docs=FR.docs.filter(function(x){return x.id!==id;});
    await logAct("removed",d.title||d.note_type||"item",d.folder_id);
    render();toast("Removed.");
  }catch(e){btn.disabled=false;fail("That could not be removed.",e);}
}
async function openFile(id){
  var d=docById(id);if(!d)return;var w=window.open("","_blank");
  var r=await sb.storage.from(BUCKET).createSignedUrl(d.storage_path,300);
  if(r.error){if(w)w.close();fail("That file could not be opened.",r.error);return;}
  if(w)w.location.href=r.data.signedUrl;else toast("Your browser blocked the new tab. Allow pop ups for this site and try again.",true);
}
async function deleteFolder(btn,f){
  if(!btn.dataset.armed){btn.dataset.armed="1";var n=docsIn(f.id).length;btn.textContent="Click again to delete"+(n?" ("+n+" move to Unsorted)":"");setTimeout(function(){if(btn.isConnected){delete btn.dataset.armed;btn.textContent="Delete folder";}},4000);return;}
  try{
    var u=await sb.from("fr_docs").update({folder_id:UNS}).eq("folder_id",f.id);if(u.error)throw u.error;
    var d=await sb.from("fr_folders").delete().eq("id",f.id);if(d.error)throw d.error;
    await logAct("deleted folder",f.name,null);await reload(true);toast("Folder "+f.name+" deleted. Its items are in Unsorted.");
  }catch(e){fail("That folder could not be deleted.",e);}
}

/* ---------- downloads ---------- */
function docsFor(fid){var L=lockedIds();return fid?(L[fid]?[]:docsIn(fid).filter(function(d){return d.kind!=="note";})):FR.docs.filter(function(d){return d.kind!=="note"&&!L[d.folder_id];});}
function indexRows(fid){
  var fs=fid?[fById(fid)]:sorted().filter(function(f){return f.system!==NOTES;});
  var out=[];
  fs.forEach(function(f){docsIn(f.id).filter(function(d){return d.kind!=="note";}).sort(function(a,b){return String(a.title).localeCompare(String(b.title),undefined,{sensitivity:"base"});}).forEach(function(d){out.push({folder:f.name,title:d.title||d.file_name||"",desc:d.description||"",where:d.storage_path?"File: "+(d.file_name||""):(d.url||""),by:d.added_by_name||d.added_by_email,date:fmtDate(d.created_at)});});});
  return out;
}
async function indexWord(fid){
  var rows=indexRows(fid);if(!rows.length){toast("Nothing to list yet.",true);return;}
  try{await lib("docx");var X=window.docx;
    var title="ASRA File Room Index"+(fid?" "+fById(fid).name:"");
    var W=[1800,2400,2600,1200,1360];
    function cell(t,w,b){return new X.TableCell({width:{size:w,type:X.WidthType.DXA},margin:{top:60,bottom:60,left:80,right:80},shading:b?{type:X.ShadingType.CLEAR,fill:"DCE7F3",color:"auto"}:undefined,children:[new X.Paragraph({children:[new X.TextRun({text:String(t||""),bold:!!b,size:18,font:"Arial"})]})]});}
    var hdr=new X.TableRow({tableHeader:true,children:["Folder","Title","Description or link","Added by","Date"].map(function(h,i){return cell(h,W[i],true);})});
    var body=rows.map(function(r){return new X.TableRow({children:[cell(r.folder,W[0]),cell(r.title,W[1]),cell((r.desc?r.desc+" ":"")+r.where,W[2]),cell(r.by,W[3]),cell(r.date,W[4])]});});
    var doc=new X.Document({sections:[{properties:{page:{size:{width:12240,height:15840,orientation:X.PageOrientation.LANDSCAPE}}},children:[new X.Paragraph({children:[new X.TextRun({text:title,bold:true,size:32,font:"Arial"})]}),new X.Paragraph({children:[new X.TextRun({text:"Printed "+fmtDate(new Date().toISOString())+" by "+D.name,size:20,font:"Arial"})],spacing:{after:200}}),new X.Table({width:{size:W.reduce(function(a,b){return a+b;},0),type:X.WidthType.DXA},columnWidths:W,rows:[hdr].concat(body)})]}]});
    var blob=await X.Packer.toBlob(doc);saveBlob(blob,safeName(title)+".docx");toast("Word index downloaded.");
  }catch(e){fail("The Word index could not be made.",e);}
}
async function indexPdf(fid){
  var rows=indexRows(fid);if(!rows.length){toast("Nothing to list yet.",true);return;}
  try{await lib("jspdf");var P=new window.jspdf.jsPDF({orientation:"landscape",unit:"pt",format:"letter"});
    var title="ASRA File Room Index"+(fid?" "+fById(fid).name:""),y=48;
    P.setFont("helvetica","bold");P.setFontSize(16);P.text(title,40,y);y+=18;P.setFont("helvetica","normal");P.setFontSize(9);P.text("Printed "+fmtDate(new Date().toISOString())+" by "+D.name,40,y);y+=22;
    var cols=[40,150,320,560,680];
    function line(r,b){P.setFont("helvetica",b?"bold":"normal");P.setFontSize(9);
      var cells=[r.folder,r.title,(r.desc?r.desc+" ":"")+r.where,r.by,r.date].map(function(t,i){return P.splitTextToSize(String(t||""),(cols[i+1]||740)-cols[i]-8);});
      var h=Math.max.apply(null,cells.map(function(c){return c.length;}))*11+6;
      if(y+h>570){P.addPage();y=48;}
      cells.forEach(function(c,i){P.text(c,cols[i],y);});
      P.setDrawColor(180);P.line(40,y+h-8,752,y+h-8);y+=h;}
    line({folder:"Folder",title:"Title",desc:"Description or link",where:"",by:"Added by",date:"Date"},true);
    rows.forEach(function(r){line(r,false);});
    P.save(safeName(title)+".pdf");toast("PDF index downloaded.");
  }catch(e){fail("The PDF index could not be made.",e);}
}
async function zipFolder(fid){
  var ds=docsFor(fid).filter(function(d){return d.storage_path;});
  var links=docsFor(fid).filter(function(d){return !d.storage_path;});
  if(!ds.length&&!links.length){toast("Nothing to download yet.",true);return;}
  toast("Preparing the download...");
  try{await lib("jszip");var Z=new window.JSZip(),used={};
    for(var i=0;i<ds.length;i++){
      var d=ds[i],f=fById(d.folder_id),r=await sb.storage.from(BUCKET).download(d.storage_path);if(r.error)throw r.error;
      var nm=safeName(d.file_name||d.title),p=(fid?"":safeName(f.name)+"/")+nm,k=p.toLowerCase(),n=1;
      while(used[k]){n++;var dot=nm.lastIndexOf(".");var alt=dot>0?nm.slice(0,dot)+" "+n+nm.slice(dot):nm+" "+n;p=(fid?"":safeName(f.name)+"/")+alt;k=p.toLowerCase();}
      used[k]=1;Z.file(p,r.data);
    }
    if(links.length){Z.file("Links.txt",links.map(function(d){return (fid?"":fById(d.folder_id).name+": ")+(d.title||"")+"\n"+d.url;}).join("\n\n"));}
    var blob=await Z.generateAsync({type:"blob"});
    saveBlob(blob,"ASRA File Room "+(fid?safeName(fById(fid).name):"All")+" "+fmtDate(new Date().toISOString()).replace(/\//g,"-")+".zip");toast("Download ready.");
  }catch(e){fail("The download did not finish.",e);}
}

/* ---------- email ---------- */
function emailDialog(){
  var L=lockedIds();var files=FR.docs.filter(function(d){return d.kind!=="note"&&!L[d.folder_id];}).sort(function(a,b){return String(a.title).localeCompare(String(b.title),undefined,{sensitivity:"base"});});
  if(!files.length){toast("Add a document first.",true);return;}
  var o=modal('<h3>Email files</h3><p class="fr-hint">Sent from the ASRA Gmail address. Files go as attachments up to '+human(MAIL_LIMIT)+' in total. Larger sets go as links that only signed in board members can open.</p><form><label class="fr-l wide">To (separate with commas)<input name="to" inputmode="email"></label><label class="fr-l wide">Subject<input name="subject"></label><label class="fr-l wide">Message<textarea name="body" rows="5"></textarea></label><div class="fr-people" data-files>'+files.map(function(d){var f=fById(d.folder_id);return '<label class="fr-chk"><input type="checkbox" name="d" value="'+esc(d.id)+'" data-size="'+(d.storage_path?d.file_size||0:0)+'"> '+esc(d.title||d.file_name)+' <span class="fr-hint">'+esc(f?f.name:"")+(d.storage_path?" · "+esc(human(d.file_size)):" · link")+'</span></label>';}).join("")+'</div><p class="fr-hint" data-tot>Nothing picked yet.</p><p class="fr-msg" data-m hidden></p><div class="fr-formbtns"><button type="submit" class="frb pri">Send</button><button type="button" class="frb" data-x>Cancel</button></div></form>');
  var f=$("form",o),tot=$("[data-tot]",o);
  function sum(){var n=0,c=0;$$("[name=d]:checked",o).forEach(function(x){n+=+x.dataset.size;c++;});tot.textContent=c?plural(c,"item")+", "+human(n)+(n>MAIL_LIMIT?". Too large to attach, so files will be sent as links.":" to attach."):"Nothing picked yet.";}
  o.addEventListener("change",sum);$("[data-x]",o).onclick=o.close;
  f.onsubmit=async function(e){
    e.preventDefault();var m=$("[data-m]",o);function bad(t){m.textContent=t;m.className="fr-msg bad";m.hidden=false;}
    var to=f.elements.to.value.split(/[,;\s]+/).filter(Boolean),ids=$$("[name=d]:checked",o).map(function(x){return x.value;});
    if(!to.length||to.some(function(a){return !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(a);}))return bad("Check the email addresses.");
    if(!f.elements.subject.value.trim())return bad("Add a subject.");
    var sz=0;ids.forEach(function(i){var d=docById(i);if(d&&d.storage_path)sz+=d.file_size||0;});
    var attach=sz<=MAIL_LIMIT;
    var btn=$("button[type=submit]",o);btn.disabled=true;btn.textContent="Sending...";
    try{
      var lines=[];
      if(!attach||ids.some(function(i){var d=docById(i);return d&&!d.storage_path;})){ids.forEach(function(i){var d=docById(i);if(d&&(!d.storage_path)) lines.push((d.title||"")+": "+d.url);else if(d&&!attach)lines.push((d.title||d.file_name)+": sign in to the Board Desk File Room to open "+d.file_name);});}
      var text=f.elements.body.value.trim()+(lines.length?"\n\n"+lines.join("\n"):"");
      var sig="\n\n"+D.name+"\nAmerican Special Risks Association";
      var html="<div style=\"font-family:Arial,sans-serif;font-size:14px\">"+linkify(text+sig)+"</div>";
      var paths=attach?ids.map(function(i){return docById(i);}).filter(function(d){return d&&d.storage_path;}).map(function(d){return {path:d.storage_path};}):[];
      var r=await D.mail({action:"send",to:to,subject:f.elements.subject.value.trim(),html:html,attachments:paths});
      if(r&&r.error)throw new Error(r.error);
      await logAct("emailed files",ids.length+" item(s) to "+to.length+" recipient(s)",null);
      toast("Email sent.");o.close();
    }catch(er){btn.disabled=false;btn.textContent="Send";bad("It did not send: "+(er.message||er));}
  };
}

/* ---------- events ---------- */
function bind(){
  root.addEventListener("toggle",function(e){var d=e.target;if(d.matches&&d.matches("details.fr-f"))FR.open[d.dataset.fid]=d.open;},true);
  root.addEventListener("input",function(e){
    var t=e.target;
    if(t.matches("[data-fr-date]")){var v=t.value.replace(/\D/g,"").slice(0,8);if(v.length>4)v=v.slice(0,2)+"/"+v.slice(2,4)+"/"+v.slice(4);else if(v.length>2)v=v.slice(0,2)+"/"+v.slice(2);t.value=v;}
    if(t.name==="title"){var form=t.form,s=$("[data-sug]",form);if(s&&form.dataset.frForm==="add"&&!form.elements.folder.value){var f=infer(t.value);s.textContent=t.value.trim()?(f?"Suggested folder: "+f.name:"No folder matches, so it will go to Unsorted."):"";}}
  });
  root.addEventListener("change",function(e){
    var t=e.target;
    if(t.matches("[data-fr-cal]")){var v=t.value;if(v){var p=v.split("-");t.parentNode.querySelector("[data-fr-date]").value=p[1]+"/"+p[2]+"/"+p[0];}}
    if(t.name==="folder"&&t.form&&t.form.dataset.frForm==="add"){var s=$("[data-sug]",t.form);if(s)s.textContent="";}
  });
  root.addEventListener("submit",function(e){
    var f=e.target;if(!f.dataset.frForm)return;e.preventDefault();
    var close=!!(e.submitter&&e.submitter.dataset.close==="1"),k=f.dataset.frForm;
    if(k==="add")addDoc(f,close);else if(k==="edit")saveEdit(f,close);else if(k==="note")saveNote(f,close,null);else if(k==="noteedit")saveNote(f,close,f.dataset.id);else if(k==="setup")saveSetup(close);
  });
  root.addEventListener("click",function(e){
    var sm=e.target.closest("details.fr-f > summary");
    if(sm){var dd=sm.parentNode,ff=fById(dd.dataset.fid);
      if(ff&&ff.restricted){
        if(isLocked(ff)){e.preventDefault();askPassword(ff,function(){FR.open[ff.id]=true;render();});return;}
        touch();}}
    var b=e.target.closest("[data-fr]");if(!b)return;
    var a=b.dataset.fr,fid=b.dataset.fid,id=b.dataset.id;
    if(a==="open"){e.preventDefault();openFile(id);return;}
    if(a==="toggle"){FR.secOpen=!FR.secOpen;render();return;}
    if(a==="refresh"){reload(false);return;}
    if(a==="locknow"){lockNow();return;}
    if(a==="openall"||a==="closeall"){FR.folders.forEach(function(f){FR.open[f.id]=a==="openall"&&!isLocked(f);});$$("details.fr-f",root).forEach(function(d){d.open=a==="openall"&&!d.classList.contains("fr-locked");});return;}
    if(a==="filter"){FR.filter=b.dataset.t;FR.open[NOTES]=true;render();return;}
    if(a==="adddoc"||a==="addfile"){FR.form={where:"top",mode:a==="addfile"?"file":"both",folder:""};FR.secOpen=true;render();var t=$("#frTop form [name=title]",root);if(t)t.focus();return;}
    if(a==="addin"){FR.form={where:fid,mode:"both",folder:fid};FR.open[fid]=true;render();var t2=$('[data-ff="'+fid+'"] [name=title]',root);if(t2)t2.focus();return;}
    if(a==="canceladd"){FR.form=null;render();return;}
    if(a==="edit"){FR.edit=id;var d=docById(id);if(d)FR.open[d.folder_id]=true;render();return;}
    if(a==="canceledit"){FR.edit=null;render();return;}
    if(a==="rm"){removeDoc(b,id);return;}
    if(a==="pickdate"){var c=b.parentNode.querySelector("[data-fr-cal]");try{c.showPicker();}catch(x){c.focus();c.click();}return;}
    if(a==="newfolder"){nameDialog(null);return;}
    if(a==="rename"){nameDialog(fById(fid));return;}
    if(a==="access"){accessDialog(fById(fid));return;}
    if(a==="delfolder"){deleteFolder(b,fById(fid));return;}
    if(a==="tags"){tagDialog();return;}
    if(a==="activity"){activityDialog();return;}
    if(a==="email"){emailDialog();return;}
    if(a==="zip"){zipFolder(fid);return;}
    if(a==="zipall"){zipFolder(null);return;}
    if(a==="idxw"){indexWord(fid);return;}
    if(a==="idxp"){indexPdf(fid);return;}
    if(a==="setup"){FR.setup=null;initSetup();FR.setup.first=false;render();return;}
    if(a==="setupcancel"){FR.setup=null;render();return;}
    if(a==="sadd"){collectSetup();FR.setup.rows.push({name:"",on:true,restricted:false});$("#frSrows",root).innerHTML=setupRowsHTML();var l=$$("#frSrows [name=name]",root);l[l.length-1].focus();return;}
    if(a==="srm"){collectSetup();FR.setup.rows.splice(+b.dataset.i,1);$("#frSrows",root).innerHTML=setupRowsHTML();$("#frRrows",root).innerHTML=setupRulesHTML();return;}
    if(a==="radd"){collectSetup();FR.setup.rules.push({folder:"",words:""});$("#frRrows",root).innerHTML=setupRulesHTML();return;}
    if(a==="rrm"){collectSetup();FR.setup.rules.splice(+b.dataset.i,1);$("#frRrows",root).innerHTML=setupRulesHTML();return;}
  });
}

/* ---------- styles ---------- */
function css(){
  if($("#frCss"))return;
  var s=document.createElement("style");s.id="frCss";
  s.textContent=':root{--fr-bd:#1F4E82;--fr-tint:#EEF4FB;--fr-head:#DCE7F3;--fr-ico:#3B78B8;--fr-fg:#14263d}@media(prefers-color-scheme:dark){:root{--fr-bd:#5B8FC9;--fr-tint:#16202d;--fr-head:#1d2b3d;--fr-ico:#7FB0E6;--fr-fg:#e6edf5}}:root[data-theme="dark"]{--fr-bd:#5B8FC9;--fr-tint:#16202d;--fr-head:#1d2b3d;--fr-ico:#7FB0E6;--fr-fg:#e6edf5}:root[data-theme="light"]{--fr-bd:#1F4E82;--fr-tint:#EEF4FB;--fr-head:#DCE7F3;--fr-ico:#3B78B8;--fr-fg:#14263d}'
  +'.fr{border:2px solid var(--fr-bd);border-radius:12px;background:var(--fr-tint);color:var(--fr-fg);overflow:hidden;margin:12px 0}.fr *{box-sizing:border-box}'
  +'.fr-head{display:flex;align-items:center;gap:10px;width:100%;padding:12px 14px;background:var(--fr-head);border:0;color:inherit;font:inherit;cursor:pointer;text-align:left}.fr-ico{color:var(--fr-ico);display:flex}.fr-title{font-weight:800;text-transform:uppercase;letter-spacing:.04em}.fr-sum{flex:1;opacity:.8;font-size:.9em}.fr-arrow{transition:transform .15s}.fr-head[aria-expanded=true] .fr-arrow{transform:rotate(90deg)}'
  +'.fr-body{padding:12px 14px}.fr-bar,.fr-tools,.fr-fbtns,.fr-formbtns,.fr-filters{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0}'
  +'.frb{border:1.5px solid var(--fr-bd);background:transparent;color:var(--fr-bd);border-radius:8px;padding:7px 12px;font:inherit;font-size:.9em;cursor:pointer;min-height:36px}.frb:hover{background:var(--fr-head)}.frb.pri{background:var(--fr-bd);color:#fff}.frb.on{background:var(--fr-head);font-weight:700}.frb.danger{color:#b3261e;border-color:#b3261e}.frb:disabled{opacity:.5;cursor:default}'
  +'.fr-f{border:1.5px solid var(--fr-bd);border-radius:8px;margin:8px 0;background:rgba(255,255,255,.4)}@media(prefers-color-scheme:dark){.fr-f{background:rgba(0,0,0,.2)}}.fr-f>summary{display:flex;align-items:center;gap:10px;padding:10px 12px;cursor:pointer;font-weight:700;list-style:none}.fr-f>summary::-webkit-details-marker{display:none}.fr-f>summary::before{content:"\\25B8";transition:transform .15s}.fr-f[open]>summary::before{transform:rotate(90deg)}.fr-fn{flex:1}.fr-cnt{font-weight:400;opacity:.75}.fr-fbody{padding:4px 12px 12px}'
  +'.fr-locked>summary{cursor:pointer}.fr-pill{display:inline-block;border:1px solid var(--fr-bd);border-radius:999px;padding:1px 9px;font-size:.78em;margin:2px 4px 2px 0}.fr-pill.lock{background:var(--fr-head);font-weight:600}.fr-pills{margin-top:4px}'
  +'.fr-row{display:flex;flex-wrap:wrap;gap:8px;justify-content:space-between;padding:10px 0;border-top:1px solid rgba(31,78,130,.25)}.fr-main{flex:1 1 260px;min-width:0}.fr-t{font-weight:700;color:var(--fr-bd);word-break:break-word}.fr-d{margin-top:2px;word-break:break-word}.fr-by{font-size:.8em;opacity:.75;margin-top:3px}.fr-acts{display:flex;gap:6px;align-items:flex-start;flex-wrap:wrap}.fr-edit{flex-basis:100%}'
  +'.fr-badge{display:inline-block;border-radius:6px;padding:1px 8px;font-size:.75em;font-weight:700;color:#fff;background:#3B78B8;margin-bottom:3px}.fr-badge.bCall{background:#2e7d32}.fr-badge.bEmail{background:#1F4E82}.fr-badge.bMeeting{background:#8e44ad}.fr-badge.bText{background:#b26a00}.fr-badge.bNote{background:#5f6b7a}'
  +'.fr-form{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px;margin:10px 0;padding:12px;border:1.5px dashed var(--fr-bd);border-radius:8px}.fr-form.setup{display:block}.fr-form .wide,.fr-form .fr-formbtns,.fr-form h3,.fr-form .fr-hint{grid-column:1/-1}'
  +'.fr-l{display:flex;flex-direction:column;gap:4px;font-size:.88em;font-weight:600}.fr input:not([type=checkbox]),.fr select,.fr textarea,.fr-mbox input:not([type=checkbox]),.fr-mbox select,.fr-mbox textarea{font:inherit;font-weight:400;padding:7px 9px;border:1.5px solid var(--fr-bd);border-radius:8px;background:var(--fr-tint);color:var(--fr-fg);width:100%;min-width:0}.fr-date{display:flex;gap:6px;align-items:center}.fr-date input[data-fr-date]{flex:1}.fr-cal{position:absolute;opacity:0;width:0;height:0;pointer-events:none}.fr-date{position:relative}'
  +'.fr-hint,.fr-empty{font-size:.85em;opacity:.75}.fr-msg.bad{color:#b3261e}.fr-sug{grid-column:1/-1;font-size:.85em;color:var(--fr-ico)}'
  +'.fr-srow{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:6px 0}.fr-srow input[name=name],.fr-srow input[name=rw]{flex:1 1 200px;width:auto}.fr-srow select{width:auto;min-width:160px}.fr-fixed{font-weight:700}.fr-chk{display:flex;gap:6px;align-items:center;font-size:.9em}.fr-chk.big{font-weight:600;margin:8px 0}.fr-people{max-height:240px;overflow:auto;border:1px solid rgba(31,78,130,.3);border-radius:8px;padding:8px;margin:8px 0}.fr-people .fr-chk{margin:4px 0}.fr-add{margin:8px 0}'
  +'.fr-trow{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0}.fr-trow input{flex:1 1 140px;width:auto}.fr-trow select{width:auto}.fr-trow textarea{flex:1 1 100%}.fr-act{list-style:none;padding:0;margin:8px 0;max-height:360px;overflow:auto}.fr-act li{padding:6px 0;border-top:1px solid rgba(31,78,130,.2)}'
  +'.fr-modal{position:fixed;inset:0;background:rgba(0,0,0,.5);z-index:9000;display:flex;align-items:center;justify-content:center;padding:12px}.fr-mbox{background:var(--fr-tint,#fff);color:var(--fr-fg,#14263d);border:2px solid var(--fr-bd);border-radius:12px;padding:16px;width:min(560px,100%);max-height:90vh;overflow:auto}.fr-mbox h3{margin-top:0}'
  +'.fr-toast{position:fixed;left:50%;bottom:20px;transform:translateX(-50%);background:#1F4E82;color:#fff;padding:10px 16px;border-radius:8px;z-index:9500;max-width:90vw;box-shadow:0 2px 10px rgba(0,0,0,.3)}.fr-toast.bad{background:#b3261e}';
  document.head.appendChild(s);
}

/* ---------- start ---------- */
setInterval(function(){
  if(FR&&FR.unlockAt&&!unlocked()&&root&&!FR.form&&!FR.edit&&!document.querySelector(".fr-modal")){FR.unlockAt=0;FR.folders.forEach(function(f){if(f.restricted)FR.open[f.id]=false;});render();}
},20000);
function show(){
  if(!root)return;
  if(!D&&window.ASRA_DESK){D=window.ASRA_DESK;sb=D.client;}
  if(!D){root.innerHTML='<p class="fr-hint" style="padding:12px">Signing in...</p>';window.addEventListener("asra-desk-ready",function h(){window.removeEventListener("asra-desk-ready",h);show();});return;}
  if(!started){started=true;bind();}
  reload(true);
}
function init(){root=document.getElementById("frRoot");if(!root)return;css();root.addEventListener("click",function(){},false);}
window.ASRA_FILEROOM={show:show};
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
})();
