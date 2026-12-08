/* ASRA Board Desk: sign in, roles, saved data and Gmail sending for the board only page.
   It lets the ASRA Command page run here by answering the same calls it made inside Claude.
   Uses the Supabase project in config.js. The saved data lives in the desk_docs table. */
(function(){
  "use strict";
  var cfg = window.ASRA_SUPABASE || {};
  var configured = !!(cfg.url && cfg.anonKey);
  var client = null, role = null, userEmail = "", ready = null, resolveDb = null, dbPromise = null;
  var cache = {}, listeners = {}, loaded = {}, chan = null, notifyTimer = {};
  var dbPromise = new Promise(function(res){ resolveDb = res; });

  function $(s, r){ return (r||document).querySelector(s); }
  function esc(s){ return String(s==null?"":s).replace(/[&<>"']/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); }
  function newId(){ var h=""; for (var i=0;i<20;i++) h += Math.floor(Math.random()*16).toString(16); return h; }

  /* ---------- sign in screen ---------- */
  var ov = document.createElement("div");
  ov.id = "deskGate";
  ov.innerHTML = '<div class="dg-box"><img class="dg-logo" src="/assets/logo.png" alt="ASRA"><h1>ASRA Board Desk</h1><p class="dg-sub">Board members only</p><div id="dgBody"></div></div>';
  var st = document.createElement("style");
  st.textContent = "#deskGate{position:fixed;inset:0;z-index:99999;background:#0b2a4a;display:flex;align-items:center;justify-content:center;padding:16px;font-family:Inter,system-ui,sans-serif}#deskGate[hidden]{display:none}.dg-box{background:#fff;color:#132639;border-radius:14px;padding:28px 26px;width:100%;max-width:400px;box-shadow:0 10px 40px rgba(0,0,0,.35)}.dg-logo{width:56px;height:56px;border-radius:50%;display:block;margin:0 auto 10px}.dg-box h1{font-size:22px;text-align:center;margin:0}.dg-sub{text-align:center;color:#5a6d80;margin:4px 0 18px}.dg-box label{display:block;font-weight:600;font-size:13px;margin:10px 0 4px}.dg-box input{width:100%;padding:10px;border:1px solid #c5d3e0;border-radius:8px;font:inherit}.dg-box button.dg-btn{width:100%;margin-top:16px;padding:11px;border:0;border-radius:8px;background:#0b78bd;color:#fff;font:inherit;font-weight:700;cursor:pointer}.dg-box button.dg-link{background:none;border:0;color:#0b78bd;cursor:pointer;font:inherit;margin-top:12px;display:block;width:100%;text-align:center}.dg-msg{margin-top:12px;font-size:13px;padding:9px 10px;border-radius:8px;background:#e6f1f9}.dg-msg.bad{background:#f8e3e0;color:#7a2118}#deskBar{position:fixed;left:0;right:0;bottom:0;z-index:9000;display:flex;flex-wrap:wrap;gap:8px;justify-content:flex-end;align-items:center;padding:8px 14px;background:#0b2a4a;border-top:3px solid #0b78bd;font-family:Inter,system-ui,sans-serif}body{padding-bottom:58px!important}#deskBar button{border:1px solid #fff;background:transparent;color:#fff;border-radius:6px;padding:7px 14px;font-weight:600;font-size:13px;cursor:pointer}#deskBar button:hover{background:rgba(255,255,255,.14)}#deskBar button.pri{background:#0b78bd;border-color:#0b78bd}#deskAdmin{position:fixed;inset:0;z-index:99998;background:rgba(10,25,40,.55);display:flex;align-items:center;justify-content:center;padding:14px;font-family:Inter,system-ui,sans-serif}#deskAdmin[hidden]{display:none}.da-box{background:#fff;color:#132639;border-radius:14px;padding:20px;width:100%;max-width:640px;max-height:90vh;overflow:auto}.da-box h2{margin:0 0 4px}.da-box table{width:100%;border-collapse:collapse;margin:10px 0}.da-box th,.da-box td{text-align:left;padding:7px 6px;border-bottom:1px solid #e0e8f0;font-size:14px}.da-box input,.da-box select{padding:8px;border:1px solid #c5d3e0;border-radius:8px;font:inherit}.da-box button{border:1px solid #0b78bd;background:#fff;color:#0b78bd;border-radius:8px;padding:6px 10px;font:inherit;cursor:pointer}.da-box button.pri{background:#0b78bd;color:#fff}.da-box .row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}.da-box .hint{color:#5a6d80;font-size:13px}";
  document.head.appendChild(st);
  document.documentElement.appendChild(ov);

  function gate(html){ $("#dgBody").innerHTML = html; }
  function msg(t, bad){ var m = $("#dgMsg"); if (m){ m.textContent = t; m.className = "dg-msg"+(bad?" bad":""); m.hidden = !t; } }
  function showSignIn(note){
    gate('<form id="dgForm"><label for="dgE">Email</label><input id="dgE" type="email" autocomplete="username" required><label for="dgP">Password</label><input id="dgP" type="password" autocomplete="current-password" required><button class="dg-btn" type="submit">Sign in</button><button class="dg-link" type="button" id="dgForgot">Forgot your password?</button><div class="dg-msg" id="dgMsg" hidden></div></form>');
    if (note) msg(note);
    $("#dgForm").onsubmit = function(e){
      e.preventDefault(); msg("Signing in...");
      client.auth.signInWithPassword({ email:$("#dgE").value.trim(), password:$("#dgP").value }).then(function(r){
        if (r.error) msg("That email and password do not match. Check them and try again.", true);
      });
    };
    $("#dgForgot").onclick = function(){
      var em = $("#dgE").value.trim(); if (!em){ msg("Type your email above first.", true); return; }
      msg("Sending...");
      mail({ action:"reset", email:em }).then(function(){ msg("If that email is on the board list, a link to choose a new password is on its way."); }, function(){ msg("If that email is on the board list, a link to choose a new password is on its way."); });
    };
  }
  function showSetPassword(){
    gate('<form id="dgForm"><p>Choose a password to finish setting up your board account. Use at least 8 characters.</p><label for="dgN">Your first and last name</label><input id="dgN" autocomplete="name"><label for="dgP1">New password</label><input id="dgP1" type="password" autocomplete="new-password" minlength="8" required><label for="dgP2">Type it again</label><input id="dgP2" type="password" autocomplete="new-password" minlength="8" required><button class="dg-btn" type="submit">Save and continue</button><div class="dg-msg" id="dgMsg" hidden></div></form>');
    $("#dgForm").onsubmit = function(e){
      e.preventDefault();
      var a = $("#dgP1").value, b = $("#dgP2").value;
      if (a.length < 8){ msg("Use at least 8 characters.", true); return; }
      if (a !== b){ msg("The two passwords do not match.", true); return; }
      var upd = { password:a }; var n = $("#dgN").value.trim(); if (n && !/\S+\s+\S+/.test(n)){ msg("Please enter your first and last name.", true); return; } if (n) upd.data = { full_name:n };
      client.auth.updateUser(upd).then(function(r){
        if (r.error){ msg(r.error.message, true); return; }
        history.replaceState(null, "", location.pathname); afterSignIn();
      });
    };
  }
  function showNoAccess(){
    gate('<p>This email is not on the ASRA board list, or the access has been paused. Ask the Master Admin to invite you.</p><button class="dg-btn" id="dgOut" type="button">Sign out</button>');
    $("#dgOut").onclick = function(){ client.auth.signOut(); };
  }

  /* ---------- mail function ---------- */
  function mail(body){
    return client.functions.invoke("desk-mail", { body:body }).then(function(r){
      if (r.error){
        var m = r.error.message || "The mail service did not answer.";
        try { if (r.error.context && r.error.context.json) return r.error.context.json().then(function(j){ throw new Error((j && j.error) || m); }); } catch(e){ if (e.message !== m) throw e; }
        throw new Error(m);
      }
      if (r.data && r.data.error) throw new Error(r.data.error);
      return r.data || {};
    });
  }

  /* ---------- saved data, shaped like the calls ASRA Command already makes ---------- */
  function snapOf(col){
    var m = cache[col] || {};
    return { docs: Object.keys(m).map(function(id){ var d = m[id]; return { id:id, data:function(){ return JSON.parse(JSON.stringify(d)); } }; }) };
  }
  function notify(col){
    clearTimeout(notifyTimer[col]);
    notifyTimer[col] = setTimeout(function(){ (listeners[col]||[]).forEach(function(f){ try { f.ok(snapOf(col)); } catch(e){ console.error(e); } }); }, 0);
  }
  function loadCol(col){
    if (loaded[col]) return loaded[col];
    cache[col] = cache[col] || {};
    var from = 0, size = 1000;
    function page(){
      return client.from("desk_docs").select("id,data").eq("collection", col).order("id").range(from, from+size-1).then(function(r){
        if (r.error) throw r.error;
        (r.data||[]).forEach(function(x){ cache[col][x.id] = x.data || {}; });
        if ((r.data||[]).length === size){ from += size; return page(); }
      });
    }
    loaded[col] = page().then(function(){ return true; });
    return loaded[col];
  }
  function startRealtime(){
    if (chan) return;
    chan = client.channel("desk-docs").on("postgres_changes", { event:"*", schema:"public", table:"desk_docs" }, function(p){
      var n = p.new || {}, o = p.old || {};
      if (p.eventType === "DELETE"){ if (cache[o.collection]){ delete cache[o.collection][o.id]; notify(o.collection); } }
      else if (cache[n.collection]){ cache[n.collection][n.id] = n.data || {}; notify(n.collection); }
    }).subscribe();
  }
  function writeErr(e){ var err = new Error((e && e.message) || "Could not save"); err.code = e && e.code; return err; }
  function docRef(col, id){
    return {
      id: id,
      get: function(){ return loadCol(col).then(function(){ var d = cache[col][id]; return { id:id, exists: d!==undefined, data:function(){ return d===undefined ? undefined : JSON.parse(JSON.stringify(d)); } }; }); },
      set: function(data, opts){
        cache[col] = cache[col] || {};
        var next = (opts && opts.merge) ? Object.assign({}, cache[col][id]||{}, data) : JSON.parse(JSON.stringify(data));
        cache[col][id] = next; notify(col);
        return client.from("desk_docs").upsert({ collection:col, id:id, data:next, updated_at:new Date().toISOString() }, { onConflict:"collection,id" }).then(function(r){ if (r.error) throw writeErr(r.error); });
      },
      update: function(patch){
        cache[col] = cache[col] || {};
        var next = Object.assign({}, cache[col][id]||{}, JSON.parse(JSON.stringify(patch)));
        cache[col][id] = next; notify(col);
        return client.from("desk_docs").upsert({ collection:col, id:id, data:next, updated_at:new Date().toISOString() }, { onConflict:"collection,id" }).then(function(r){ if (r.error) throw writeErr(r.error); });
      },
      delete: function(){
        if (cache[col]) delete cache[col][id]; notify(col);
        return client.from("desk_docs").delete().eq("collection", col).eq("id", id).then(function(r){ if (r.error) throw writeErr(r.error); });
      }
    };
  }
  var DB = {
    collection: function(col){
      return {
        doc: function(id){ return docRef(col, id || newId()); },
        add: function(data){ var ref = docRef(col, newId()); return ref.set(data).then(function(){ return ref; }); },
        get: function(){ return loadCol(col).then(function(){ return snapOf(col); }); },
        onSnapshot: function(ok, bad){
          (listeners[col] = listeners[col] || []).push({ ok:ok, bad:bad });
          loadCol(col).then(function(){ startRealtime(); notify(col); }, function(e){ if (bad) bad(e); });
          return function(){ listeners[col] = (listeners[col]||[]).filter(function(f){ return f.ok !== ok; }); };
        }
      };
    }
  };

  /* ---------- the pieces of the Claude page runtime that ASRA Command asks for ---------- */
  var inflight = 0, busyEl = null;
  function busy(d){
    inflight += d;
    if (!busyEl){ var st = document.createElement("style"); st.textContent = "@keyframes dbspin{to{transform:rotate(360deg)}}#deskBusy{position:fixed;left:14px;bottom:64px;z-index:9100;background:#0b2a4a;color:#fff;border-radius:999px;padding:8px 16px;box-shadow:0 6px 20px rgba(0,0,0,.35);font:600 13px Inter,system-ui,sans-serif;display:none;align-items:center;gap:10px}#deskBusy i{width:14px;height:14px;border:3px solid rgba(255,255,255,.35);border-top-color:#fff;border-radius:50%;display:inline-block;animation:dbspin .8s linear infinite}"; document.head.appendChild(st);
      busyEl = document.createElement("div"); busyEl.id = "deskBusy"; busyEl.setAttribute("role","status"); busyEl.setAttribute("aria-live","polite"); busyEl.innerHTML = "<i></i><span>Working...</span>"; document.body.appendChild(busyEl); }
    busyEl.style.display = inflight > 0 ? "flex" : "none";
  }
  window.ASRADeskMail = function(b){
    var quiet = b && b.bulk; if (!quiet) busy(1);
    var p = mail(b); var done = function(){ if (!quiet) busy(-1); };
    p.then(done, done); return p;
  };
  function sendVia(name, p){
    if (name === "outlook_send_mail"){
      return mail({ action:"send", to:p.to||[], cc:p.cc||[], bcc:p.bcc||[], subject:p.subject||"", html:p.body||"" }).then(function(){ return { payload:{} }; }, function(e){ var x = new Error(e.message); x.code = "tool_error"; throw x; });
    }
    var x = new Error(name === "outlook_create_draft" ? "Saving drafts is not available on the website. Use Send now." : "This lookup is not available on the website.");
    x.code = "tool_error"; return Promise.reject(x);
  }
  window.claude = {
    hot: { ready: function(f){ f(); } },
    use: function(what){
      if (what === "db") return dbPromise;
      if (what === "user") return dbPromise.then(function(){ return { isOwner:function(){ return role === "admin"; }, can:function(){ return role === "admin"; } }; });
      if (what === "mcp") return Promise.resolve({ callTool:function(server, name, p){ return sendVia(name, p||{}); } });
      if (what === "downloads") return Promise.resolve({ save:function(o){
        var url = URL.createObjectURL(o.data); var a = document.createElement("a"); a.href = url; a.download = o.filename; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function(){ URL.revokeObjectURL(url); }, 4000); return Promise.resolve();
      } });
      return Promise.resolve(null);
    }
  };


  /* ---------- one time import of the file saved from ASRA Command (Master Admin only) ---------- */
  var IMPORT_COLS = ["contacts","contactTriage","emailSends","events","mergeLog","people","registrations","settings"];
  function openImport(){
    ov.hidden = false;
    gate('<div><p>Choose the file you saved from ASRA Command with the Export for Board Desk button. It is named ASRA Board Desk Export.json.</p><input id="dgFile" type="file" accept=".json,application/json"><div class="dg-msg" id="dgMsg" hidden></div><div id="dgImpGo"></div><button class="dg-btn" id="dgImpX" type="button" style="margin-top:10px">Close</button></div>');
    $("#dgImpX").onclick = function(){ ov.hidden = true; };
    $("#dgFile").onchange = function(){
      var f = this.files && this.files[0]; if (!f) return;
      msg("Reading the file...");
      var r = new FileReader();
      r.onload = function(){
        var data;
        try { data = JSON.parse(r.result); } catch(e){ msg("That file could not be read. Use the file saved by the Export for Board Desk button.", true); return; }
        if (!data || data.format !== "asra-command-export" || !data.collections){ msg("That is not an ASRA Command export file.", true); return; }
        var rows = [], counts = [];
        IMPORT_COLS.forEach(function(c){
          var col = data.collections[c] || {}, ids = Object.keys(col);
          counts.push(c + ": " + ids.length);
          ids.forEach(function(id){ rows.push({ collection:c, id:id, data:col[id] || {} }); });
        });
        if (!rows.length){ msg("The file has no records.", true); return; }
        msg("Found " + rows.length + " records (" + counts.join(", ") + "). Importing replaces any record with the same ID and leaves everything else alone.");
        $("#dgImpGo").innerHTML = '<button class="dg-btn" id="dgImpRun" type="button" style="margin-top:10px">Import ' + rows.length + ' records</button>';
        $("#dgImpRun").onclick = function(){
          var btn = this; btn.disabled = true;
          var done = 0, size = 200, now = new Date().toISOString();
          function next(){
            if (done >= rows.length){
              msg("Done. " + done + " records saved. Reload the page to see them.", false);
              $("#dgImpGo").innerHTML = '<button class="dg-btn" id="dgImpReload" type="button" style="margin-top:10px">Reload now</button>';
              $("#dgImpReload").onclick = function(){ location.reload(); };
              return;
            }
            var chunk = rows.slice(done, done + size).map(function(x){ return { collection:x.collection, id:x.id, data:x.data, updated_at:now }; });
            client.from("desk_docs").upsert(chunk, { onConflict:"collection,id" }).then(function(res){
              if (res.error){ msg("Stopped after " + done + " of " + rows.length + " records: " + res.error.message, true); btn.disabled = false; return; }
              done += chunk.length; msg("Saved " + done + " of " + rows.length + "...");
              next();
            });
          }
          next();
        };
      };
      r.readAsText(f);
    };
  }

  /* ---------- board bar and admin panel ---------- */
  function addBar(){
    if ($("#deskBar")) return;
    var bar = document.createElement("div"); bar.id = "deskBar";
    var html = "";
    if (role === "admin") html += '<button class="pri" type="button" id="dbAdmin">Board access</button>';
    if (role === "admin") html += '<button type="button" id="dbBackup">Back up data</button>';
    if (role === "admin") html += '<button type="button" id="dbImp">Import data</button>';
    html += '<button type="button" id="dbPw">Change password</button>';
    html += '<button type="button" id="dbOut">Sign out</button>';
    bar.innerHTML = html; document.body.appendChild(bar);
    function pad(){ document.body.style.paddingBottom = (bar.offsetHeight + 24) + 'px'; } pad(); window.addEventListener('resize', pad); setTimeout(pad, 600);
    $("#dbOut").onclick = function(){ client.auth.signOut(); };
    $("#dbPw").onclick = function(){ ov.hidden = false; showSetPassword(); };
    if (role === "admin") $("#dbImp").onclick = openImport;
    if (role === "admin") $("#dbAdmin").onclick = openAdmin;
  }
  function openAdmin(){
    var box = $("#deskAdmin");
    if (!box){ box = document.createElement("div"); box.id = "deskAdmin"; document.body.appendChild(box); box.onmousedown = function(e){ if (e.target === box) box.hidden = true; }; }
    box.hidden = false;
    box.innerHTML = '<div class="da-box"><div class="row" style="justify-content:space-between"><h2>Board access</h2><button type="button" id="daClose">Close</button></div><p class="hint">Invite a board member by email. They get a link, choose their own password and can then view and download. Only you can change anything.</p><div class="row"><input id="daEmail" type="email" placeholder="board member email" style="flex:1;min-width:200px"><input id="daName" placeholder="name (optional)"><button class="pri" type="button" id="daInvite">Send invite</button></div><div class="hint" id="daMsg" role="status"></div><table><thead><tr><th>Person</th><th>Role</th><th>Status</th><th></th></tr></thead><tbody id="daRows"><tr><td colspan="4">Loading...</td></tr></tbody></table><hr><h3 style="margin:8px 0 4px">Import saved data</h3><p class="hint">Choose the data file made from the Claude version. It adds or replaces records by id.</p><div class="row"><input type="file" id="daFile" accept=".json"><button type="button" id="daImport">Import</button></div></div>';
    $("#daClose").onclick = function(){ box.hidden = true; };
    function say(t, bad){ var m = $("#daMsg"); m.textContent = t; m.style.color = bad ? "#b03a2e" : "#5a6d80"; }
    function refresh(){
      mail({ action:"list" }).then(function(d){
        var rows = (d.members||[]).sort(function(a,b){ return String(a.email).localeCompare(String(b.email)); }).map(function(m){
          var self = String(m.email).toLowerCase() === userEmail.toLowerCase();
          return '<tr><td>'+esc(m.name||"")+'<br><span class="hint">'+esc(m.email)+'</span></td><td>'+esc(m.role === "admin" ? "Master Admin" : "Board member")+'</td><td>'+esc(m.status)+'</td><td>'+(self ? "" : '<button type="button" data-a="'+(m.status==="paused"?"resume":"pause")+'" data-e="'+esc(m.email)+'">'+(m.status==="paused"?"Resume":"Pause")+'</button> <button type="button" data-a="'+(m.can_email?"noemail":"canemail")+'" data-e="'+esc(m.email)+'">'+(m.can_email?"Stop email":"Allow email")+'</button> <button type="button" data-a="resend" data-e="'+esc(m.email)+'">Resend invite</button> <button type="button" data-a="remove" data-e="'+esc(m.email)+'">Remove</button>')+'</td></tr>';
        }).join("");
        $("#daRows").innerHTML = rows || '<tr><td colspan="4">No one yet.</td></tr>';
      }, function(e){ $("#daRows").innerHTML = '<tr><td colspan="4">Could not load: '+esc(e.message)+'</td></tr>'; });
    }
    $("#daRows").onclick = function(e){
      var b = e.target.closest("button[data-a]"); if (!b) return;
      var a = b.getAttribute("data-a"), em = b.getAttribute("data-e");
      if (a === "remove" && !confirm("Remove "+em+" from the board list? They will no longer be able to sign in.")) return;
      say("Working...");
      mail({ action:a, email:em }).then(function(){ say(a === "resend" ? "Invite sent again." : "Done."); refresh(); }, function(er){ say(er.message, true); });
    };
    $("#daInvite").onclick = function(){
      var em = $("#daEmail").value.trim(); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)){ say("Type a valid email address.", true); return; }
      say("Sending invite...");
      mail({ action:"invite", email:em, name:$("#daName").value.trim() }).then(function(){ say("Invite sent to "+em+"."); $("#daEmail").value = ""; $("#daName").value = ""; refresh(); }, function(er){ say(er.message, true); });
    };

    $("#daImport").onclick = function(){
      var f = $("#daFile").files[0]; if (!f){ say("Choose the data file first.", true); return; }
      var rd = new FileReader();
      rd.onload = function(){
        var j; try { j = JSON.parse(rd.result); } catch(e){ say("That file is not a data file.", true); return; }
        var rows = []; Object.keys(j).forEach(function(col){ (j[col]||[]).forEach(function(d){ rows.push({ collection:col, id:d.id, data:d.data, updated_at:new Date().toISOString() }); }); });
        if (!rows.length){ say("The file has no records.", true); return; }
        say("Importing "+rows.length+" records...");
        var i = 0;
        (function next(){
          if (i >= rows.length){ say("Imported "+rows.length+" records. Reloading..."); setTimeout(function(){ location.reload(); }, 900); return; }
          client.from("desk_docs").upsert(rows.slice(i, i+400), { onConflict:"collection,id" }).then(function(r){ if (r.error){ say("Stopped: "+r.error.message, true); return; } i += 400; say("Imported "+Math.min(i, rows.length)+" of "+rows.length+"..."); next(); });
        })();
      };
      rd.readAsText(f);
    };
    refresh();
  }

  /* ---------- start up ---------- */
  var booted = false;
  function afterSignIn(){
    client.rpc("desk_role").then(function(r){
      role = r && r.data || null;
      if (!role){ showNoAccess(); return; }
      Promise.all([client.auth.getUser(), client.rpc("desk_can_email")]).then(function(rs){
        var u = (rs[0].data && rs[0].data.user) || {};
        userEmail = u.email || "";
        var nm = (u.user_metadata && (u.user_metadata.full_name || u.user_metadata.name)) || userEmail.split("@")[0];
        window.ASRA_DESK = { role: role, email: userEmail, name: nm, canEmail: !!(rs[1] && rs[1].data), client: client, mail: mail };
        try { window.dispatchEvent(new CustomEvent("asra-desk-ready")); } catch(e){}
      });
      ov.hidden = true; addBar();
      if (!booted){ booted = true; resolveDb(DB); }
    });
  }
  function boot(){
    if (!configured){ gate('<div class="dg-msg">The board desk is not turned on yet. It will be switched on when the site launches.</div>'); return; }
    var s = document.createElement("script"); s.src = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";
    s.onload = function(){
      client = window.supabase.createClient(cfg.url, cfg.anonKey);
      window.ASRA_DESK_CLIENT = client;
      var hashType = (location.hash.match(/type=(invite|recovery)/)||[])[1] || "";
      client.auth.onAuthStateChange(function(ev, sess){
        if (ev === "PASSWORD_RECOVERY" || (ev === "SIGNED_IN" && hashType)){ ov.hidden = false; showSetPassword(); return; }
        if (ev === "SIGNED_OUT"){ location.reload(); return; }
        if (ev === "SIGNED_IN" && sess && !booted){ afterSignIn(); }
      });
      client.auth.getSession().then(function(r){
        if (hashType){ showSetPassword(); return; }
        if (r.data.session) afterSignIn(); else showSignIn();
      });
    };
    s.onerror = function(){ gate('<div class="dg-msg bad">The sign in service could not be reached. Check your connection and reload.</div>'); };
    document.head.appendChild(s);
  }
  boot();
})();
