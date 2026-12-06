/* Adds a microphone button beside every note box so text can be dictated. */
(function(){
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) return;
  var css = document.createElement("style");
  css.textContent = ".dmic{display:inline-flex;align-items:center;gap:6px;margin:6px 0 0;padding:5px 10px;border:1px solid #1f4e79;border-radius:999px;background:#fff;color:#1f4e79;font:600 13px inherit;cursor:pointer}.dmic svg{width:15px;height:15px;fill:currentColor}.dmic.on{background:#b03a2e;border-color:#b03a2e;color:#fff}.dmic-i{margin-left:6px;margin-top:0}";
  document.head.appendChild(css);
  var cur = null;
  function stop(){ if (cur){ try{ cur.rec.stop(); }catch(e){} } }
  function want(el){
    if (el.dataset.mic || el.readOnly || el.disabled || el.type==="password") return false;
    if (el.tagName==="TEXTAREA") return el.id!=="seSig" && el.id!=="seAddrList";
    return el.tagName==="INPUT" && (el.id==="fNote" || el.hasAttribute("data-regnote") || el.getAttribute("data-rf")==="notes");
  }
  function attach(el){
    el.dataset.mic = "1";
    var b = document.createElement("button"); b.type = "button"; b.className = "dmic"+(el.tagName==="INPUT"?" dmic-i":"");
    b.setAttribute("aria-label","Dictate with the microphone");
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 14a3 3 0 0 0 3-3V5a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.93V21h2v-3.07A7 7 0 0 0 19 11h-2z"/></svg><span>Dictate</span>';
    el.insertAdjacentElement("afterend", b);
    b.onclick = function(){
      if (cur && cur.btn===b){ stop(); return; }
      stop();
      var rec = new SR(); rec.lang = "en-US"; rec.continuous = true; rec.interimResults = false;
      var base = el.value;
      rec.onresult = function(ev){
        var t = ""; for (var i=ev.resultIndex;i<ev.results.length;i++){ if (ev.results[i].isFinal) t += ev.results[i][0].transcript; }
        if (!t) return; t = t.trim();
        el.value = (el.value && !/\s$/.test(el.value) ? el.value+" " : el.value) + t;
        el.dispatchEvent(new Event("input",{bubbles:true})); el.dispatchEvent(new Event("change",{bubbles:true}));
      };
      rec.onerror = function(e){ if (e.error==="not-allowed" || e.error==="service-not-allowed") alert("Allow microphone access for this site in your browser to dictate."); };
      rec.onend = function(){ b.classList.remove("on"); b.querySelector("span").textContent = "Dictate"; if (cur && cur.btn===b) cur = null; };
      cur = { rec:rec, btn:b }; b.classList.add("on"); b.querySelector("span").textContent = "Stop";
      try{ rec.start(); }catch(e){ b.classList.remove("on"); cur = null; }
    };
  }
  function scan(){ document.querySelectorAll("textarea,input").forEach(function(el){ if (want(el)) attach(el); }); }
  new MutationObserver(function(){ clearTimeout(scan.t); scan.t = setTimeout(scan, 80); }).observe(document.documentElement,{childList:true,subtree:true});
  scan();
})();
